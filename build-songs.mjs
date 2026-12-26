// Rebuild after catalog/template changes: node build-songs.mjs
// At release only: node build-songs.mjs --publish-lg, then deploy the generated changes together.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
const read = path => readFileSync(path,'utf8');
const origin = 'https://nickymofficial.github.io/';
const escape = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
const json = data => JSON.stringify(data).replaceAll('<','\\u003c');
const home = read('index.html');
const publish = process.argv.includes('--publish-lg');
const released = home.includes('src="lg/release.js');
const verify = home.match(/<meta name="google-site-verification"[^>]*>/)?.[0];
if (!verify || home.includes('noindex')) throw Error('Check production verification and robots tags');
globalThis.window = {};
await import('./content.js');
const artist = window.ARTIST;
const catalog = [...artist.releases];
await import('./lg/release.js');
const extended = artist.releases;
const schema = /<script type="application\/ld\+json">(.*?)<\/script>/;
const identity = JSON.parse(home.match(schema)[1])['@graph'].filter(x=>['Person','WebSite'].includes(x['@type']));
const graph = nodes => '<script type="application/ld+json">'+json({'@context':'https://schema.org','@graph':nodes})+'</script>';
const recording = (song,base) => ({
  '@type':'MusicRecording','@id':base+song.id+'/',url:base+song.id+'/',
  name:song.title,byArtist:{'@type':'Person','@id':origin+'#artist',name:artist.name},
  image:origin+(song.fullCover||song.cover),sameAs:Object.values(song.links)
});
function metadata(html,{title,description,url,image}) {
  const tags = {title,description,url,image};
  return html.replace(/<title>.*?<\/title>/,()=>'<title>'+escape(title)+'</title>')
    .replace(/(<link rel="canonical" href=")[^"]+/, '$1'+url)
    .replace(/(<meta (?:name|property)="(?:og:|twitter:)?(title|description|image|url)" content=")[^"]+"/g,
      (_,start,key) => start+escape(tags[key])+'"');
}
function build(prefix,songs,template) {
  const base = origin+prefix;
  const rows = songs.map((song,i)=>{
    const title = escape(song.title);
    const label = !i && song.id==='lost-generations' ? title.slice(0,-1)+'<span class="accent">s</span>' : title;
    return '<a class="bar" href="/'+prefix+song.id+'/"><img alt="" src="'+escape(song.cover)+'"><b>'+label+'</b><span class="scene" aria-hidden="true"></span></a>';
  });
  const html = template.replace(schema,()=>graph([...identity,...songs.map(s=>recording(s,base))]))
    .replace(/<main>.*?<\/main>/s,()=>'<main><a id="hero" href="/'+prefix+songs[0].id+'/"></a><h2>My songs</h2><section>\n'+rows.join('\n')+'\n</section></main>')
    .replace(/(site|routes)\.js\?v=1\b/g,'$1.js?v=2');
  writeFileSync(prefix+'index.html',html);
  for(const song of songs) {
    const dir=prefix+song.id+'/';
    const page=metadata(html,{
      title:song.title+' — Nicky M',url:origin+dir,image:origin+(song.fullCover||song.cover),
      description:Object.keys(song.links).length
        ? 'Listen to '+song.title+' by Nicky M on your favorite streaming platform.'
        : 'Read the lyrics to '+song.title+' by Nicky M.'
    }).replace(verify,'').replace(schema,()=>graph([recording(song,base)]));
    mkdirSync(dir,{recursive:true});
    writeFileSync(dir+'index.html',page);
  }
}
const live = publish || released;
const songs = live ? extended : catalog;
let template = home;
if (publish && !released) {
  template = metadata(read('lg/index.html').replace('<meta name="robots" content="noindex,nofollow">',verify),{
    title:'Nicky M — Official Website | Music & Lyrics',url:origin,image:origin+extended[0].cover,
    description:'Discover Lost Generations and more songs by Nicky M. Read lyrics and find streaming links.'
  }).replace('lg/release.js?v=4','lg/release.js?v=5');
  if (template.includes('noindex') || !template.includes(verify)) throw Error('Unexpected LG template');
}
build('',songs,template);
if (!live) build('lg/',extended,read('lg/index.html'));
else {
  for(const path of ['',...extended.map(s=>s.id+'/')]){
    const url=origin+path;
    mkdirSync('lg/'+path,{recursive:true});
    writeFileSync('lg/'+path+'index.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url='+url+'"><link rel="canonical" href="'+url+'"><title>Nicky M</title></head><body><a href="'+url+'">Continue to Nicky M</a></body></html>\n');
  }
}
const urls = [origin,...songs.map(s=>origin+s.id+'/')];
writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>\n');
