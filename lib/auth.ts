import { cookies } from 'next/headers';
import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { DB } from '../db';
const scrypt = promisify(scryptCallback);
export const cookieName = 'rw_session';
export type ShopUser = { userId: string; displayName: string; email: string; owner: boolean };
export const ownerEmail = () => (process.env.OWNER_EMAIL || '').trim().toLowerCase();
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64) as Buffer;
  return salt + ':' + hash.toString('hex');
}
export async function checkPassword(password: string, saved: string) {
  const [salt, hex] = saved.split(':');
  if (!salt || !hex) return false;
  const hash = await scrypt(password, salt, 64) as Buffer;
  const expected = Buffer.from(hex, 'hex');
  return hash.length === expected.length && timingSafeEqual(hash, expected);
}
export async function getUser(): Promise<ShopUser | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const row = await DB.prepare('SELECT payload FROM sessions WHERE id=? AND expires>?').bind(digest(token), Date.now()).first();
  if (!row) return null;
  const user = JSON.parse(row.payload) as ShopUser;
  // Changing the configured owner revokes the previous owner's access.
  if (user.owner && (user.email !== ownerEmail() || !process.env.OWNER_PASSWORD)) return null;
  return user;
}
export async function signIn(user: ShopUser) {
  const token = randomBytes(32).toString('hex');
  const jar = await cookies();
  const old = jar.get(cookieName)?.value;
  if (old) await DB.prepare('DELETE FROM sessions WHERE id=?').bind(digest(old)).run();
  await DB.prepare('DELETE FROM sessions WHERE expires<?').bind(Date.now()).run();
  await DB.prepare('INSERT INTO sessions (id,payload,expires) VALUES (?,?,?)').bind(digest(token), JSON.stringify(user), Date.now() + 14 * 86400000).run();
  jar.set(cookieName, token, { httpOnly: true, sameSite: 'lax', secure: !!process.env.VERCEL, path: '/', maxAge: 14 * 86400 });
}
export async function signOut() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) await DB.prepare('DELETE FROM sessions WHERE id=?').bind(digest(token)).run();
  jar.delete(cookieName);
}
