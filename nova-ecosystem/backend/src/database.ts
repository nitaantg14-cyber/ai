import type { Pool, PoolClient } from 'pg';

export type TenantRole = 'app_user' | 'app_owner' | 'app_ai';

/**
 * Execute work in a transaction with an explicit database role and tenant context.
 * The role is selected from a fixed allowlist; the user id is always a query parameter.
 */
export async function withTenant<T>(
  pool: Pool,
  userId: string,
  role: TenantRole,
  work: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // SET LOCAL ROLE cannot be parameterized, so never interpolate a browser value.
    await client.query(`SET LOCAL ROLE ${role}`);
    await client.query(`SELECT set_config('app.user_id', $1, true)`, [userId]);
    await client.query(`SELECT set_config('app.role', $1, true)`, [role]);
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
