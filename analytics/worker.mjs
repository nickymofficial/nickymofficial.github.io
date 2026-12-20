const origin = "https://nickymofficial.github.io";
const songs = new Set(["dispersion","toxic","we-re-back-again","disaster","traitors","restart","get-out","lost-generations"]);
const platforms = new Set(["instagram","tiktok","spotify","youtube","youtubeMusic","soundcloud","appleMusic","amazonMusic","amazonStore","deezer","tidal","pandora","itunes","anghami","shazam"]);
const schema = "CREATE TABLE IF NOT EXISTS counts(day TEXT, page TEXT, event TEXT, song TEXT, platform TEXT, country TEXT, hits INTEGER NOT NULL, PRIMARY KEY(day,page,event,song,platform,country)) WITHOUT ROWID";
const headers = {"Access-Control-Allow-Origin":origin,"Cache-Control":"no-store"};
const issuer='https://token.actions.githubusercontent.com';
const repo='nickymofficial/nicky-m-stats';
const endpoint='https://nickymofficial-github-io.nicky-m.workers.dev/refresh';
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const unpack=s=>JSON.parse(new TextDecoder().decode(decode(s)));
async function allowed(req,month){
 const auth=req.headers.get('Authorization')||'';
 if(auth.length>10000||!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth))return false;
 const [h,p,sig]=auth.slice(7).split('.');
 const {alg,kid}=unpack(h),c=unpack(p),now=Date.now()/1000;
 if(alg!=='RS256'||!kid||c.iss!==issuer||c.aud!==endpoint+'/'+month||
    !Number.isFinite(c.exp)||c.exp<=now||!Number.isFinite(c.nbf)||c.nbf>now+15||
    c.repository!==repo||String(c.repository_id)!=='1504662233'||c.repository_visibility!=='private'||
    c.ref!=='refs/heads/main'||c.workflow_ref!==repo+'/.github/workflows/refresh.yml@refs/heads/main'||
    !['push','workflow_dispatch'].includes(c.event_name))return false;
 const response=await fetch(issuer+'/.well-known/jwks',{redirect:'manual',headers:{'User-Agent':'Nicky-M-Stats'}});
 if(!response.ok)throw Error('Signing keys unavailable');
 const jwk=(await response.json()).keys.find(k=>k.kid===kid&&k.kty==='RSA');
 if(!jwk)return false;
 const key=await crypto.subtle.importKey('jwk',{kty:'RSA',n:jwk.n,e:jwk.e},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 return crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(sig),new TextEncoder().encode(h+'.'+p));
}
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname;
  if(path==='/refresh'&&req.method==='POST'){
   if(Number(req.headers.get('Content-Length')??Infinity)>128)return new Response(null,{status:400});
   const {month}=await req.json().catch(()=>null)||{};
   if(typeof month!=='string'||!/^20\d\d-(0[1-9]|1[0-2])$/.test(month))return new Response(null,{status:400});
   try{
    if(!await allowed(req,month))return new Response('Unauthorized',{status:403});
   }catch{return new Response('Identity verification failed',{status:503})}
   try{
    const rows=await env.DB.prepare('SELECT day,page,event,song,platform,country,hits FROM counts WHERE day BETWEEN ? AND ? ORDER BY day,page,event,song,platform,country').bind(month+'-01',month+'-31').all();
    return Response.json(rows.results,{headers:{'Cache-Control':'private, no-store'}});
   }catch{return new Response('D1 query failed',{status:500})}
  }
  if(path==="/" && req.method==="GET"){
   await env.DB.prepare("SELECT 1").first();
   return Response.json({status:"ok"},{headers});
  }
  if(path!=="/collect" || req.method!=="POST" || req.headers.get("Origin")!==origin) return new Response(null,{status:404});
  const bad=()=>new Response(null,{status:400,headers});
  if(Number(req.headers.get("Content-Length")??Infinity)>512) return bad();
  const body=await req.json().catch(()=>null);
  if(!body) return bad();
  const {page,event,song="",platform=""}=body;
  if(!["home","lg"].includes(page)||!["view","open","lyrics","stream","social"].includes(event)) return bad();
  if(["open","lyrics","stream"].includes(event)?!songs.has(song):song!=="")return bad();
  if(["social","stream"].includes(event)?!platforms.has(platform):platform!=="")return bad();
  const country=req.cf?.country||"XX";
  const day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Kyiv",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  await env.DB.batch([env.DB.prepare(schema),env.DB.prepare("INSERT INTO counts VALUES(?,?,?,?,?,?,1) ON CONFLICT DO UPDATE SET hits=hits+1").bind(day,page,event,song,platform,country)]);
  return new Response(null,{status:204,headers});
 }
};
