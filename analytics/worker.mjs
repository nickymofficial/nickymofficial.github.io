const origin = "https://nickymofficial.github.io";
const songs = new Set(["dispersion","toxic","we-re-back-again","disaster","traitors","restart","get-out","lost-generations"]);
const platforms = new Set(["instagram","tiktok","spotify","youtube","youtubeMusic","soundcloud","appleMusic","amazonMusic","amazonStore","deezer","tidal","pandora","itunes","anghami","shazam"]);
const schema = "CREATE TABLE IF NOT EXISTS counts(day TEXT, page TEXT, event TEXT, song TEXT, platform TEXT, country TEXT, hits INTEGER NOT NULL, PRIMARY KEY(day,page,event,song,platform,country)) WITHOUT ROWID";
const headers = {"Access-Control-Allow-Origin":origin,"Cache-Control":"no-store"};
async function exportStats(env,head,month){
 let stage='setup';
 try {
 if(!env.STATS_GITHUB_TOKEN)return new Response(null,{status:503});
 if(!env.DB || typeof env.DB.prepare!=="function")return new Response("D1 binding missing",{status:500});
 const base='https://api.github.com/repos/nickymofficial/nicky-m-stats';
 const headers={Authorization:'Bearer '+env.STATS_GITHUB_TOKEN,'User-Agent':'Nicky-M-Stats',Accept:'application/vnd.github+json'};
 stage='repository fetch';
 const repo=await fetch(base,{headers,redirect:'manual'});
 if(!repo.ok){stage+=' HTTP '+repo.status;throw Error('Stats repository unavailable');}
 stage='repository metadata';
 const meta=await repo.json();
 if(meta.private!==true||String(meta.id)!=='1504662233')throw Error('Private repository required');
 stage='reference fetch';
 const ref=await fetch(base+'/git/ref/heads/main',{headers,redirect:'manual'});
 if(!ref.ok){stage+=' HTTP '+ref.status;throw Error('Cannot verify repository reference');}
 stage='reference validation';
 if((await ref.json()).object.sha!==head)return new Response(null,{status:403});
 stage='database schema';
 await env.DB.prepare(schema).run();
 for(const m of [month]){
  stage='database query';
  const rows=await env.DB.prepare("SELECT day,page,event,song,platform,country,hits FROM counts WHERE day BETWEEN ? AND ? ORDER BY day,page,event,song,platform,country").bind(m+'-01',m+'-31').all();
  stage='report encoding';
  const content=btoa(Array.from(new TextEncoder().encode(JSON.stringify(rows.results,null,1)),b=>String.fromCharCode(b)).join(""));
  const url=base+'/contents/reports/'+m+'.json';
  stage='previous report fetch';
  const prev=await fetch(url,{headers,redirect:'manual'});
  if(!prev.ok&&prev.status!==404){stage+=' HTTP '+prev.status;throw Error('Cannot read previous report');}
  stage='previous report parsing';
  const old=prev.ok?await prev.json():{};
  if(old.content?.replace(/\s/g,'')===content)continue;
  stage='report write';
  const write=await fetch(url,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},redirect:'manual',body:JSON.stringify({message:'Update music analytics '+m,content,sha:old.sha})});
  if(!write.ok){stage+=' HTTP '+write.status;throw Error('Export failed '+write.status);}
 }
 return new Response(null,{status:204});
 } catch(err) { console.error('Export stage',stage,err); return new Response('Export failed at '+stage+' ('+(err instanceof TypeError?'TypeError':err instanceof SyntaxError?'SyntaxError':'Error')+')',{status:500}); }
}
export default {

 async fetch(req,env){
  const path=new URL(req.url).pathname;
  if(path==="/refresh" && req.method==="POST"){
   if(Number(req.headers.get("Content-Length")??Infinity)>128)return new Response(null,{status:400});
   const {head,month}=await req.json().catch(()=>null)||{};
   if(typeof head!=="string"||!/^[a-f0-9]{40}$/.test(head)||typeof month!=="string"||!/^20[0-9]{2}-(0[1-9]|1[0-2])$/.test(month))return new Response(null,{status:400});
   try {
    return await exportStats(env,head,month);
   } catch (err) {
    console.error("Analytics export failed", err);
    const msg=String(err?.message||"");
    const safe=/^(Stats repository unavailable|Private repository required|Cannot verify repository reference|Cannot read previous report|Export failed [0-9]+)$/.test(msg)?msg:msg.includes("D1")?"D1 database error":err instanceof TypeError?"Unexpected TypeError":err instanceof SyntaxError?"Unexpected SyntaxError":"Unexpected export error";
    return new Response(safe,{status:500});
   }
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
