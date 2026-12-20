const origin = "https://nickymofficial.github.io";
const songs = new Set(["dispersion","toxic","we-re-back-again","disaster","traitors","restart","get-out","lost-generations"]);
const platforms = new Set(["instagram","tiktok","spotify","youtube","youtubeMusic","soundcloud","appleMusic","amazonMusic","amazonStore","deezer","tidal","pandora","itunes","anghami","yandexMusic"]);
const schema = "CREATE TABLE IF NOT EXISTS counts(day TEXT, page TEXT, event TEXT, song TEXT, platform TEXT, country TEXT, hits INTEGER NOT NULL, PRIMARY KEY(day,page,event,song,platform,country)) WITHOUT ROWID";
const headers = {"Access-Control-Allow-Origin":origin,"Cache-Control":"no-store"};
export default {
 async fetch(req,env){
  const path=new URL(req.url).pathname;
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
