import type { Server as HttpServer } from 'node:http';
import type { Duplex } from 'node:stream';
import type { IncomingMessage } from 'node:http';
import { jwtVerify } from 'jose';
import { createClient, type RedisClientType } from 'redis';
import { WebSocket, WebSocketServer } from 'ws';

export interface RealtimeEvent {
  type: string;
  audience: 'user' | 'owner';
  userId?: string;
  payload: unknown;
}

interface ClientState {
  socket: WebSocket;
  authenticated: boolean;
  userId?: string;
  role?: 'user' | 'owner';
}

interface RealtimeOptions {
  jwtSecret: string;
  redisUrl?: string;
}

/**
 * Authenticated WebSocket + Redis pub/sub reference.
 * The first message must be { type: 'auth', token }. Tokens are never accepted in URLs.
 */
export class RealtimeHub {
  private readonly wss = new WebSocketServer({ noServer: true });
  private readonly clients = new Map<WebSocket, ClientState>();
  private publisher?: RedisClientType;
  private subscriber?: RedisClientType;
  private readonly upgradeHandler: (request: IncomingMessage, socket: Duplex, head: Buffer) => void;

  constructor(private readonly options: RealtimeOptions) {
    this.upgradeHandler = (request, socket, head) => this.handleUpgrade(request, socket, head);
    this.wss.on('connection', (socket) => this.handleConnection(socket));
  }

  async start(server: HttpServer): Promise<void> {
    server.on('upgrade', this.upgradeHandler);
    if (!this.options.redisUrl) return;
    try {
      this.publisher = createClient({ url: this.options.redisUrl });
      this.subscriber = createClient({ url: this.options.redisUrl });
      this.publisher.on('error', (error) => console.error('Redis publisher', error));
      this.subscriber.on('error', (error) => console.error('Redis subscriber', error));
      await Promise.all([this.publisher.connect(), this.subscriber.connect()]);
      await this.subscriber.subscribe('nova.events', (message) => {
        try { this.fanout(JSON.parse(message) as RealtimeEvent); } catch { /* Ignore malformed pub/sub events. */ }
      });
      console.log('Realtime Redis pub/sub connected');
    } catch (error) {
      console.error('Redis unavailable; realtime will use local fanout only', error);
      await this.closeRedis();
    }
  }

  private handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer): void {
    const pathname = new URL(request.url || '/', 'http://localhost').pathname;
    if (pathname !== '/ws') { socket.destroy(); return; }
    this.wss.handleUpgrade(request, socket, head, (ws) => {
      this.wss.emit('connection', ws, request);
    });
  }

  private handleConnection(socket: WebSocket): void {
    const client: ClientState = { socket, authenticated: false };
    this.clients.set(socket, client);
    const authTimer = setTimeout(() => {
      if (!client.authenticated) socket.close(1008, 'Authentication required');
    }, 10_000);
    socket.on('message', async (data) => {
      if (client.authenticated) {
        if (data.toString() === 'ping') socket.send('pong');
        return;
      }
      try {
        const message = JSON.parse(data.toString()) as { type?: string; token?: string };
        if (message.type !== 'auth' || !message.token) throw new Error('Expected auth token');
        const { payload } = await jwtVerify(message.token, new TextEncoder().encode(this.options.jwtSecret));
        if (typeof payload.sub !== 'string' || (payload.role !== 'user' && payload.role !== 'owner')) throw new Error('Invalid token claims');
        client.authenticated = true;
        client.userId = payload.sub;
        client.role = payload.role;
        clearTimeout(authTimer);
        socket.send(JSON.stringify({ type: 'authenticated', audience: client.role }));
      } catch {
        clearTimeout(authTimer);
        socket.close(1008, 'Invalid authentication token');
      }
    });
    socket.on('close', () => { clearTimeout(authTimer); this.clients.delete(socket); });
    socket.on('error', () => { clearTimeout(authTimer); this.clients.delete(socket); });
  }

  async publish(event: RealtimeEvent): Promise<void> {
    if (this.publisher?.isOpen) await this.publisher.publish('nova.events', JSON.stringify(event));
    else this.fanout(event);
  }

  private fanout(event: RealtimeEvent): void {
    for (const client of this.clients.values()) {
      if (!client.authenticated || client.socket.readyState !== WebSocket.OPEN) continue;
      const allowed = event.audience === 'owner'
        ? client.role === 'owner'
        : client.role === 'user' && client.userId === event.userId;
      if (allowed) client.socket.send(JSON.stringify(event));
    }
  }

  private async closeRedis(): Promise<void> {
    await Promise.allSettled([this.publisher?.quit(), this.subscriber?.unsubscribe(), this.subscriber?.quit()]);
    this.publisher = undefined;
    this.subscriber = undefined;
  }

  async close(server?: HttpServer): Promise<void> {
    if (server) server.off('upgrade', this.upgradeHandler);
    for (const client of this.clients.values()) client.socket.close(1001, 'Server shutting down');
    this.clients.clear();
    this.wss.close();
    await this.closeRedis();
  }
}
