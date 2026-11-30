import { get, put } from '@vercel/blob';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { dataDirectory } from '../db';
export async function savePhoto(id: string, bytes: Uint8Array, contentType: string) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    await put('cars/' + id, Buffer.from(bytes), { access:'private', addRandomSuffix:false, contentType });
  } else {
    if (process.env.VERCEL) throw new Error('Connect a private Blob store.');
    await mkdir(path.join(dataDirectory(), 'photos'), {recursive:true});
    await writeFile(path.join(dataDirectory(), 'photos', id), bytes);
  }
}
export async function readPhoto(id: string): Promise<BodyInit | null> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const result = await get('cars/' + id, {access:'private'});
    return result?.statusCode === 200 ? result.stream : null;
  }
  if (process.env.VERCEL) throw new Error('Connect a private Blob store.');
  try { return new Uint8Array(await readFile(path.join(dataDirectory(), 'photos', id))); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error; }
}
