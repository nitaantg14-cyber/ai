import { createServer } from 'node:http';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { jwtVerify } from 'jose';
import { Pool } from 'pg';
import { z } from 'zod';
import { canSendDraft } from './ai/aditi-router.js';
import { withTenant } from './database.js';
import { RealtimeHub } from './realtime/index.js';

interface AuthContext {
  sub: string;
  role: 'user' | 'owner';
}

class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

const app = express();
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
const jwtSecret = new TextEncoder().encode(process.env.JWT_SECRET || 'development-only-change-me-please');
const realtime = new RealtimeHub({ jwtSecret: process.env.JWT_SECRET || 'development-only-change-me-please', redisUrl: process.env.REDIS_URL });

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === '1' ? 1 : false);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' } }));
app.use(cors({ origin: process.env.CORS_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false }));

function authContext(res: Response): AuthContext {
  const context = res.locals.auth as AuthContext | undefined;
  if (!context) throw new HttpError(401, 'Authentication required');
  return context;
}

async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) { res.status(401).json({ error: 'Bearer token required' }); return; }
    const { payload } = await jwtVerify(header.slice(7), jwtSecret);
    if (typeof payload.sub !== 'string' || (payload.role !== 'user' && payload.role !== 'owner')) {
      res.status(401).json({ error: 'Invalid token claims' }); return;
    }
    res.locals.auth = { sub: payload.sub, role: payload.role } satisfies AuthContext;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireOwner(req: Request, res: Response, next: NextFunction): void {
  const auth = authContext(res);
  if (auth.role !== 'owner') { res.status(403).json({ error: 'Owner role required' }); return; }
  if (!ownerNetworkAllowed(req)) { res.status(403).json({ error: 'Owner network policy rejected this request' }); return; }
  next();
}

function ipv4ToNumber(ip: string): number | null {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return parts.reduce((value, part) => (value * 256) + part, 0) >>> 0;
}

/** Small IPv4 CIDR check for the reference. Edge/ZTNA controls remain required in production. */
function ownerNetworkAllowed(req: Request): boolean {
  const configured = (process.env.OWNER_ALLOWED_CIDRS || '').split(',').map((value) => value.trim()).filter(Boolean);
  if (!configured.length) return true;
  const rawIp = req.ip || req.socket.remoteAddress || '';
  const ip = rawIp.startsWith('::ffff:') ? rawIp.slice(7) : rawIp;
  const ipNumber = ipv4ToNumber(ip);
  if (ipNumber === null) return false;
  return configured.some((cidr) => {
    const [network, prefixText] = cidr.split('/');
    const networkNumber = ipv4ToNumber(network);
    const prefix = Number(prefixText);
    if (networkNumber === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return false;
    const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    return (ipNumber & mask) >>> 0 === (networkNumber & mask) >>> 0;
  });
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'nova-reference-api', realtime: process.env.REDIS_URL ? 'redis-configured' : 'local-fanout' });
});

const transactionSchema = z.object({
  type: z.enum(['income', 'expense', 'savings', 'transfer']),
  amountMinor: z.number().int().positive().max(9_000_000_000_000_000),
  currency: z.string().regex(/^[A-Z]{3}$/).default('INR'),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(160),
  account: z.string().trim().max(80).optional(),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

app.get('/api/nova/transactions', authenticate, async (_req, res) => {
  const auth = authContext(res);
  const result = await withTenant(pool, auth.sub, 'app_user', (client) => client.query(
    `SELECT id, type, amount_minor AS "amountMinor", currency, category, description, account, occurred_on AS "occurredOn"
     FROM transactions WHERE user_id = $1 ORDER BY occurred_on DESC, created_at DESC`, [auth.sub],
  ));
  res.json(result.rows);
});

app.post('/api/nova/transactions', authenticate, async (req, res) => {
  const auth = authContext(res);
  if (auth.role !== 'user') throw new HttpError(403, 'Nova user role required');
  const input = transactionSchema.parse(req.body);
  const result = await withTenant(pool, auth.sub, 'app_user', (client) => client.query(
    `INSERT INTO transactions (user_id, type, amount_minor, currency, category, description, account, occurred_on)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id, type, amount_minor AS "amountMinor", currency, category, description, account, occurred_on AS "occurredOn"`,
    [auth.sub, input.type, input.amountMinor, input.currency, input.category, input.description, input.account || null, input.occurredOn],
  ));
  await realtime.publish({ type: 'transaction.created', audience: 'user', userId: auth.sub, payload: { id: result.rows[0].id } });
  res.status(201).json(result.rows[0]);
});

app.get('/api/admin/support', authenticate, requireOwner, async (_req, res) => {
  const auth = authContext(res);
  const result = await withTenant(pool, auth.sub, 'app_owner', (client) => client.query(
    `SELECT t.id, t.user_id AS "userId", t.subject, t.category, t.priority, t.status, t.created_at AS "createdAt",
            d.id AS "draftId", d.body AS "draft", d.status AS "draftStatus", d.model_version AS "modelVersion"
     FROM support_tickets t LEFT JOIN ai_drafts d ON d.ticket_id = t.id AND d.status = 'pending'
     ORDER BY CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, t.created_at DESC`,
  ));
  res.json(result.rows);
});

app.post('/api/admin/support/:id/approve', authenticate, requireOwner, async (req, res) => {
  const auth = authContext(res);
  const ticketId = req.params.id;
  const draft = await withTenant(pool, auth.sub, 'app_owner', async (client) => {
    const updated = await client.query(
      `UPDATE ai_drafts SET status = 'approved', approved_by = $1, approved_at = now(), rejected_at = NULL
       WHERE ticket_id = $2 AND status = 'pending' RETURNING *`, [auth.sub, ticketId],
    );
    if (!updated.rowCount) throw new HttpError(409, 'No pending draft is available for approval');
    const approved = updated.rows[0];
    if (!canSendDraft({ status: approved.status, approvedBy: approved.approved_by }, auth.sub)) throw new HttpError(403, 'Owner approval identity mismatch');
    await client.query(`UPDATE support_tickets SET status = 'pending', updated_at = now() WHERE id = $1`, [ticketId]);
    await client.query(
      `INSERT INTO audit_log (actor_user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'support.draft.approved', 'support_ticket', $2, $3::jsonb)`,
      [auth.sub, ticketId, JSON.stringify({ draftId: approved.id })],
    );
    return approved;
  });
  await realtime.publish({ type: 'admin.draft.approved', audience: 'owner', payload: { ticketId, draftId: draft.id } });
  res.json({ id: draft.id, status: draft.status, approvedBy: draft.approved_by, autoSend: false });
});

const statusSchema = z.object({ status: z.enum(['active', 'suspended', 'banned']) });
app.patch('/api/admin/users/:id/status', authenticate, requireOwner, async (req, res) => {
  const auth = authContext(res);
  const { status } = statusSchema.parse(req.body);
  const userId = req.params.id;
  const result = await withTenant(pool, auth.sub, 'app_owner', async (client) => {
    const updated = await client.query(`UPDATE users SET status = $1, updated_at = now() WHERE id = $2 RETURNING id, status`, [status, userId]);
    if (!updated.rowCount) throw new HttpError(404, 'User not found');
    await client.query(
      `INSERT INTO audit_log (actor_user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, 'user.status.changed', 'user', $2, $3::jsonb)`, [auth.sub, userId, JSON.stringify({ status })],
    );
    return updated.rows[0];
  });
  await realtime.publish({ type: 'admin.user.status_changed', audience: 'owner', payload: result });
  res.json(result);
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof z.ZodError) { res.status(400).json({ error: 'Validation failed', issues: error.issues }); return; }
  if (error instanceof HttpError) { res.status(error.status).json({ error: error.message }); return; }
  console.error(error);
  res.status(500).json({ error: 'Internal server error' });
});

const server = createServer(app);
await realtime.start(server);
const port = Number(process.env.PORT || 8787);
server.listen(port, '0.0.0.0', () => console.log(`NOVA reference API listening on 0.0.0.0:${port}`));

async function shutdown(): Promise<void> {
  server.close();
  await realtime.close(server);
  await pool.end();
}
process.on('SIGTERM', () => { void shutdown(); });
process.on('SIGINT', () => { void shutdown(); });
