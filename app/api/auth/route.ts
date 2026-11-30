import {sameOrigin} from '../../../lib/same-origin';
import { DB, storageReady } from '../../../db';
import { checkPassword, digest, hashPassword, ownerEmail, signIn, signOut } from '../../../lib/auth';
import { timingSafeEqual } from 'node:crypto';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const reply = (value: unknown, status = 200) => Response.json(value, {status, headers: {'Cache-Control': 'no-store'}});
export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({error: 'Please use the shop page.'}, 403);
  if (!storageReady()) return reply({error: 'The shop needs to set up saves first. You can still view the cars.'}, 503);
  try {
    const body = await req.text();
    if (body.length > 5000) return reply({error:'That form is too big.'}, 413);
    const b = JSON.parse(body);
    if (b.action === 'logout') { await signOut(); return reply({ok:true}); }
    if (!['login', 'signup'].includes(b.action)) return reply({error:'Choose sign in or make an account.'}, 400);
    const email = String(b.email || '').trim().toLowerCase();
    const password = String(b.password || '');
    const name = String(b.name || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 180 || password.length < 12 || password.length > 128 || (b.action === 'signup' && (!name || name.length > 100))) return reply({error:'Check your email and name. Use a password with 12 to 128 letters or signs.'}, 400);
    // Persist the limit so it works across Vercel instances and cold starts.
    const key = digest(email);
    const now = Date.now();
    await DB.prepare('DELETE FROM auth_attempts WHERE expires<?').bind(now).run();
    const attempt = await DB.prepare('INSERT INTO auth_attempts (id,count,expires) VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=auth_attempts.count+1 RETURNING count').bind(key, now + 15*60000).first();
    if (Number(attempt?.count) > 10) return reply({error:'Too many tries. Please wait 15 minutes.'}, 429);
    const reserved = email === ownerEmail();
    if (b.action === 'signup') {
      if (reserved) return reply({error:'This email cannot be used for a new account.'}, 409);
      const id = crypto.randomUUID();
      const saved = await hashPassword(password);
      const row = await DB.prepare('INSERT INTO accounts (id,email,name,password) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id').bind(id, email, name, saved).first();
      if (!row) return reply({error:'This email cannot be used for a new account. Try sign in.'}, 409);
      await signIn({userId:id, email, displayName:name, owner:false});
    } else if (reserved) {
      const expected = process.env.OWNER_PASSWORD || '';
      const valid = expected.length >= 12 && timingSafeEqual(Buffer.from(digest(password)), Buffer.from(digest(expected)));
      if (!valid) return reply({error:'Email or password is not right.'}, 401);
      await signIn({userId:'shop-owner', email, displayName:'Shop owner', owner:true});
    } else {
      const row = await DB.prepare('SELECT * FROM accounts WHERE email=?').bind(email).first();
      // Use the same expensive hash check even when the email does not exist.
      const fallback = '00000000000000000000000000000000:' + '00'.repeat(64);
      const valid = await checkPassword(password, row?.password || fallback);
      if (!row || !valid) return reply({error:'Email or password is not right.'}, 401);
      await signIn({userId:row.id, email, displayName:row.name, owner:false});
    }
    await DB.prepare('DELETE FROM auth_attempts WHERE id=?').bind(key).run();
    return reply({ok:true});
  } catch {
    return reply({error:'We could not sign you in. Please try again.'}, 503);
  }
}
