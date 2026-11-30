import { DB } from '../../../../db';
import { getUser } from '../../../../lib/auth';
import { readPhoto } from '../../../../lib/photos';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function GET(req: Request, {params}: {params:Promise<{id:string}>}) {
  const {id} = await params;
  if(!/^[a-f0-9-]{36}$/.test(id)) return new Response('Not found',{status:404});
  try {
    const photo = await DB.prepare('SELECT * FROM photos WHERE id=?').bind(id).first();
    if(!photo) return new Response('Not found',{status:404});
    // Customer uploads stay private until a shop owner publishes them on a car.
    const inventory = (await DB.prepare('SELECT payload FROM inventory').all()).results;
    const published = inventory.some(row => { const car = JSON.parse(row.payload); return !car.deleted && car.image === '/api/image/'+id; });
    if(!published) {
      const user = await getUser();
      if(!user || (!user.owner && user.userId !== photo.user_id)) return new Response('Not found',{status:404});
    }
    const body = await readPhoto(id);
    if(!body) return new Response('Not found',{status:404});
    return new Response(body,{headers:{'Content-Type':photo.content_type,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
  } catch { return new Response('Photo could not load.',{status:503}); }
}
