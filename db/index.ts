import { neon } from '@neondatabase/serverless';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

type Row = Record<string, any>;
const schema = [
  'CREATE TABLE IF NOT EXISTS inventory (id TEXT PRIMARY KEY, payload TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, kind TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS records_user ON records(user_id, created_at)',
  'CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, password TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS photos (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, content_type TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, payload TEXT NOT NULL, expires BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS auth_attempts (id TEXT PRIMARY KEY, count INTEGER NOT NULL, expires BIGINT NOT NULL)',
];
export const storageReady = () => !!process.env.DATABASE_URL || !process.env.VERCEL;
export const dataDirectory = () => process.env.LOCAL_DATA_DIR || path.join(process.cwd(), '.data');
let initialized: Promise<void> | undefined;
let local: import('node:sqlite').DatabaseSync | undefined;
async function raw(sql: string, values: any[] = []): Promise<Row[]> {
  if (process.env.DATABASE_URL) {
    let index = 0;
    const query = sql.replace(/\?/g, () => '$' + ++index);
    return await neon(process.env.DATABASE_URL).query(query, values) as Row[];
  }
  if (process.env.VERCEL) throw new Error('Connect a database before saving.');
  if (!local) {
    await mkdir(dataDirectory(), { recursive: true });
    const { DatabaseSync } = await import('node:sqlite');
    local = new DatabaseSync(path.join(dataDirectory(), 'shop.sqlite'));
    local.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;');
  }
  const statement = local.prepare(sql);
  if (/^(SELECT|WITH)|RETURNING/i.test(sql)) return statement.all(...values) as Row[];
  statement.run(...values);
  return [];
}
async function ready() {
  if (!initialized) initialized = (async () => { for (const sql of schema) await raw(sql); })().catch(e => { initialized = undefined; throw e; });
  await initialized;
}
// Small parameterized query interface shared by local SQLite and hosted Postgres.
export const DB = {
  prepare(sql: string) {
    let values: any[] = [];
    return {
      bind(...args: any[]) { values = args; return this; },
      async all() { await ready(); return { results: await raw(sql, values) }; },
      async first() { return (await this.all()).results[0] || null; },
      async run() { await ready(); await raw(sql, values); },
    };
  },
};
