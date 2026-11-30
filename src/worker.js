const headers={'Content-Type':'application/json','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
export function validateDraw(data){
 const ps=data?.people, a=data?.assignments;
 if(!Array.isArray(ps)||ps.length<2||ps.length>200||!a||typeof a!=='object'||Array.isArray(a))throw Error('A complete existing draw is required. Setup-only exports cannot be imported.');
 const ids=new Set();for(const p of ps){if(typeof p.id!=='string'||!p.id||p.id.length>100||typeof p.name!=='string'||!p.name.trim()||p.name.length>60||ids.has(p.id))throw Error('Invalid participants');ids.add(p.id);}
 if(Object.keys(a).length!==ps.length||new Set(Object.values(a)).size!==ps.length||ps.some(p=>!Object.hasOwn(a,p.id)||a[p.id]===p.id||!ids.has(a[p.id])))throw Error('Assignments must give everyone one unique recipient.');
 return ps;
}
export function validateWishlist(data){const fields=['ideas','interests','avoid','sizes','links'];const out={};for(const f of fields){if(data[f]!==undefined&&typeof data[f]!=='string')throw Error('Invalid wishlist');out[f]=(data[f]||'').trim();if(out[f].length>2000)throw Error('Each answer must be under 2,000 characters');}return out;}
export default {async fetch(req,env){
 const url=new URL(req.url);if(!url.pathname.startsWith('/api/')){const r=await env.ASSETS.fetch(req);const h=new Headers(r.headers);h.set('Referrer-Policy','no-referrer');h.set('X-Content-Type-Options','nosniff');h.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");return new Response(r.body,{status:r.status,headers:h});}
 try{
 if(req.method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({error:'Same-origin requests only'},403);
 if(Number(req.headers.get('Content-Length'))>100000)return json({error:'Request too large'},413);
 const body=async()=>{const t=await req.text();if(t.length>100000)throw Error('Request too large');return JSON.parse(t);};
 if(url.pathname==='/api/draws'&&req.method==='POST'){
 // Keep creation private to the organiser, even on a public Worker.
 if(!env.ORGANISER_KEY)return json({error:'Organiser access has not been configured'},503);
 if(req.headers.get('X-Organiser-Key')!==env.ORGANISER_KEY)return json({error:'Organiser key required'},401);
 const data=await body(),ps=validateDraw(data),id=crypto.randomUUID(),admin=token();
 const links=[];const stmts=[env.DB.prepare('INSERT INTO draws(id,year,admin_hash,snapshot) VALUES(?,?,?,?)').bind(id,2026,await hash(admin),JSON.stringify(data))];
 for(const p of ps){const t=token();links.push({name:p.name,token:t});stmts.push(env.DB.prepare('INSERT INTO participants(draw_id,id,name,recipient_id,token_hash) VALUES(?,?,?,?,?)').bind(id,p.id,p.name,data.assignments[p.id],await hash(t)));}
 await env.DB.batch(stmts);return json({id,admin,links},201);
 }
 const auth=req.headers.get('Authorization')||'';const t=auth.startsWith('Bearer ')?auth.slice(7):'';
 if(!/^[a-f0-9]{64}$/.test(t))return json({error:'Private link required'},401);
 const digest=await hash(t);
 if(url.pathname==='/api/admin'&&req.method==='GET'){
 const d=await env.DB.prepare('SELECT id,year,snapshot FROM draws WHERE admin_hash=?').bind(digest).first();if(!d)return json({error:'Invalid organiser link'},401);return json(d);
 }
 const p=await env.DB.prepare('SELECT * FROM participants WHERE token_hash=?').bind(digest).first();if(!p)return json({error:'Invalid private link'},401);
 if(url.pathname==='/api/me'&&req.method==='GET')return json({name:p.name,wishlist:JSON.parse(p.wishlist)});
 if(url.pathname==='/api/recipient'&&req.method==='GET'){
 const r=await env.DB.prepare('SELECT name,wishlist FROM participants WHERE draw_id=? AND id=?').bind(p.draw_id,p.recipient_id).first();return json({name:r.name,wishlist:JSON.parse(r.wishlist)});
 }
 if(url.pathname==='/api/me'&&req.method==='PUT'){
 const w=validateWishlist(await body());await env.DB.prepare('UPDATE participants SET wishlist=?,updated_at=CURRENT_TIMESTAMP WHERE token_hash=?').bind(JSON.stringify(w),digest).run();return json({saved:true});
 }
 return json({error:'Not found'},404);
 }catch(e){if(e instanceof SyntaxError||/Invalid|Assignments|existing draw|Each answer|Request too large/.test(e.message))return json({error:e.message},400);console.error('Request failed');return json({error:'Unable to complete request. Please try again.'},500);}
}};
