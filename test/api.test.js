import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
test('D1 import preserves draw and isolates participants',async()=>{
 const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'src/worker.js',compatibilityDate:'2026-11-30',d1Databases:['DB'],bindings:{ORGANISER_KEY:'test-only'}}));
 try{const db=await mf.getD1Database('DB');const schema=await readFile('migrations/0001.sql','utf8');for(const statement of schema.split(';').filter(s=>s.trim()))await db.prepare(statement).run();
 const request=(path,method='GET',data,token,key)=>mf.dispatchFetch('https://example.com/api/'+path,{method,headers:{Origin:'https://example.com','Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(key?{'X-Organiser-Key':key}:{})},...(data?{body:JSON.stringify(data)}:{})});
 const draw={people:[{id:'a',name:'Alice'},{id:'b',name:'Bob'},{id:'c',name:'Carol'}],assignments:{a:'b',b:'c',c:'a'}};
 assert.equal((await request('draws','POST',draw)).status,401);
 const result=await request('draws','POST',draw,null,'test-only');assert.equal(result.status,201);const pack=await result.json();const [a,b,c]=pack.links.map(p=>p.token);
 assert.equal((await request('me')).status,401);assert.equal((await request('me','GET',null,'f'.repeat(64))).status,401);
 assert.equal((await request('me','PUT',{ideas:'Books',recipient_id:'c'},b)).status,200);
 const recipient=await (await request('recipient','GET',null,a)).json();assert.equal(recipient.name,'Bob');assert.equal(recipient.wishlist.ideas,'Books');assert.equal(recipient.token_hash,undefined);
 assert.equal((await (await request('me','GET',null,c)).json()).wishlist.ideas,undefined);
 assert.equal((await request('admin','GET',null,a)).status,401);
 const backup=await (await request('admin','GET',null,pack.admin)).json();assert.deepEqual(JSON.parse(backup.snapshot),draw);
 assert.equal((await request('draws/'+pack.id,'PUT',draw,a)).status,404);
 const rows=await db.prepare('SELECT token_hash FROM participants').all();assert.ok(rows.results.every(r=>!pack.links.some(p=>p.token===r.token_hash)));
 const cross=await mf.dispatchFetch('https://example.com/api/me',{method:'PUT',headers:{Origin:'https://evil.example',Authorization:'Bearer '+a},body:'{}'});assert.equal(cross.status,403);
 }finally{await mf.dispose();}
});
