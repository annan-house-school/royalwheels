// Exercise the actual production server, not mocks. No cloud credentials needed.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { DatabaseSync } from 'node:sqlite';
const dir = await mkdtemp(path.join(tmpdir(),'royal-wheels-test-'));
let child, origin, logs = '';
const password = 'test-only-long-password';
async function start(extra = {}) {
  const socket = net.createServer();
  await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve));
  const port = socket.address().port;
  await new Promise(resolve=>socket.close(resolve));
  origin = 'http://127.0.0.1:'+port;
  const env = {...process.env, NODE_ENV:'production', LOCAL_DATA_DIR:dir, OWNER_EMAIL:'owner@example.test', OWNER_PASSWORD:password, ...extra};
  delete env.DATABASE_URL; delete env.BLOB_READ_WRITE_TOKEN;
  if (!extra.VERCEL) delete env.VERCEL;
  child = spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{env,stdio:['ignore','pipe','pipe']});
  child.stdout.on('data',v=>logs+=v);child.stderr.on('data',v=>logs+=v);
  for(let i=0;i<100;i++) {
    if(child.exitCode !== null) throw Error(logs);
    try { const r=await fetch(origin+'/api/shop');if(r.ok)return; } catch {}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw Error('Server did not start. '+logs);
}
async function stop() {
  if(!child || child.exitCode !== null)return;
  const done = new Promise(resolve=>child.once('exit',resolve)); child.kill('SIGTERM'); await done;
}
async function get(cookie='',suffix='') {
  const r=await fetch(origin+'/api/shop'+suffix,{headers:{cookie}});assert.equal(r.status,200);return r.json();
}
async function post(url,body,cookie='',status=200,headers={}) {
  const r=await fetch(origin+url,{method:'POST',headers:{origin,'content-type':'application/json',cookie,...headers},body:JSON.stringify(body)});
  const result=await r.json();assert.equal(r.status,status,JSON.stringify(result));return {r,result};
}
const auth = (action,email,name) => ({action,email,password,name});
const cookie = r=>r.headers.get('set-cookie').split(';')[0];
try {
  await start();
  const home=await fetch(origin+'/');assert.equal(home.status,200);assert.match(await home.text(),/by Josiah/);
  assert.equal((await fetch(origin+'/cars/divo.jpg')).status,200);
  let data=await get();assert.equal(data.cars.length,18);assert.equal(data.user,null);
  const spoof=await fetch(origin+'/api/shop',{headers:{'oai-authenticated-user-id':'owner','oai-authenticated-user-email':'owner@example.test'}});assert.equal((await spoof.json()).owner,false);
  await post('/api/auth',auth('signup','bad@example.test','Bad'),'',403,{origin:'https://wrong.test'});
  await post('/api/auth',auth('signup','owner@example.test','Owner'),'',409);
  const signup=await post('/api/auth',auth('signup','alice@example.test','Alice'));
  assert.match(signup.r.headers.get('set-cookie'),/HttpOnly/i);assert.match(signup.r.headers.get('set-cookie'),/SameSite=lax/i);
  const alice=cookie(signup.r);
  await post('/api/shop',{action:'favorite',carId:'divo'},alice);
  data=await get(alice);assert.equal(data.records.length,1);assert.equal(data.owner,false);
  await post('/api/shop',{action:'car',car:{id:'divo',deleted:true}},alice,403);
  const request={kind:'rent',name:'Alice',contact:'alice@example.test',carId:'veyron',start:new Date(Date.now()+86400000).toISOString(),hours:2,deposit:1,total:1};
  await post('/api/shop',request,alice);data=await get(alice);
  const rental=data.records.find(r=>r.kind==='rent');assert.equal(rental.total,2083.34);assert.ok(rental.deposit>1);
  await post('/api/shop',{...request,carId:'divo'},alice,409);
  const bob=cookie((await post('/api/auth',auth('signup','bob@example.test','Bob'))).r);
  assert.equal((await get(bob,'?admin=1')).records.length,0);
  const fd=new FormData();const bytes=await readFile('public/cars/divo.jpg');fd.set('file',new File([bytes],'car.jpg',{type:'image/jpeg'}));
  const upload=await fetch(origin+'/api/upload',{method:'POST',headers:{origin,cookie:alice},body:fd});assert.equal(upload.status,200);const {url}=await upload.json();
  assert.equal((await fetch(origin+url)).status,404);
  assert.equal((await fetch(origin+url,{headers:{cookie:bob}})).status,404);
  const photo=await fetch(origin+url,{headers:{cookie:alice}});assert.equal(photo.status,200);assert.deepEqual(Buffer.from(await photo.arrayBuffer()),bytes);
  const owner=cookie((await post('/api/auth',auth('login','owner@example.test'))).r);
  assert.equal((await get(owner,'?admin=1')).records.length,2);
  const divo=data.cars.find(c=>c.id==='divo');await post('/api/shop',{action:'car',car:{...divo,image:url}},owner);
  assert.equal((await fetch(origin+url)).status,200);
  await stop();await start();assert.equal((await get(alice)).records.length,2);assert.equal((await fetch(origin+url)).status,200);
  const db=new DatabaseSync(path.join(dir,'shop.sqlite'));
  const account=db.prepare('SELECT password FROM accounts WHERE email=?').get('alice@example.test');assert.notEqual(account.password,password);assert.ok(account.password.includes(':'));
  assert.ok(!db.prepare('SELECT id FROM sessions').all().some(s=>alice.includes(s.id)));db.close();
  await post('/api/auth',{action:'logout'},alice);assert.equal((await get(alice)).user,null);
  const login=cookie((await post('/api/auth',auth('login','alice@example.test'))).r);assert.equal((await get(login)).records.length,2);
  for(let i=0;i<10;i++)await post('/api/auth',{...auth('login','locked@example.test'),password:'wrong-long-password'},'',401);
  await post('/api/auth',auth('login','locked@example.test'),'',429);
  await stop();await start({VERCEL:'1'});
  data=await get();assert.equal(data.cars.length,18);assert.equal(data.storageReady,false);
  await post('/api/auth',auth('signup','new@example.test','New'),'',503);
  await post('/api/shop',request,'',503);
  console.log('PASS: production page/photos, real accounts, header spoof rejection, CSRF, owner-only access, quotes, private uploads, persistence after restart, logout, login limits, safe Vercel setup state.');
} finally { await stop();await rm(dir,{recursive:true,force:true}); }
