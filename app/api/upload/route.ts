import {sameOrigin} from '../../../lib/same-origin';
import { getUser } from '../../../lib/auth';
import { savePhoto } from '../../../lib/photos';
import { DB } from '../../../db';
export const runtime = 'nodejs';
export async function POST(req: Request) {
  if(!sameOrigin(req)) return Response.json({error:'Please use the shop page.'},{status:403});
  try {
    const user = await getUser();
    if(!user) return Response.json({error:'Please sign in.'},{status:401});
    if(Number(req.headers.get('content-length') || 0) > 4.2 * 1024 * 1024) return Response.json({error:'Use a photo under 4 MB.'},{status:413});
    const data = await req.formData();
    const f = data.get('file');
    if(!(f instanceof File) || f.size > 4*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(f.type)) return Response.json({error:'Use a JPG, PNG, or WebP photo under 4 MB.'},{status:400});
    const bytes = new Uint8Array(await f.arrayBuffer());
    const valid = (f.type === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) || (f.type === 'image/png' && Buffer.from(bytes.slice(0,8)).equals(Buffer.from([137,80,78,71,13,10,26,10]))) || (f.type === 'image/webp' && Buffer.from(bytes.slice(0,4)).toString() === 'RIFF' && Buffer.from(bytes.slice(8,12)).toString() === 'WEBP');
    if(!valid) return Response.json({error:'Please choose a valid photo.'},{status:400});
    const id = crypto.randomUUID();
    await savePhoto(id, bytes, f.type);
    await DB.prepare('INSERT INTO photos (id,user_id,content_type) VALUES (?,?,?)').bind(id,user.userId,f.type).run();
    return Response.json({url:'/api/image/'+id});
  } catch { return Response.json({error:'Photo could not upload. The shop may need to set up photo saves.'},{status:503}); }
}
