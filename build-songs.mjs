// Run with node build-songs.mjs after changing the catalog or page templates.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
globalThis.window = {};
await import('./content.js');
const origin = 'https://nickymofficial.github.io/';
const escape = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
for (const prefix of ['', 'lg/']) {
  if (prefix) await import('./lg/release.js');
  const html = readFileSync(prefix+'index.html','utf8');
  for (const song of window.ARTIST.releases) {
    const dir = prefix+song.id+'/';
    const url = origin+dir;
    const title = escape(song.title+' — Nicky M');
    const description = escape(Object.keys(song.links).length
      ? 'Listen to '+song.title+' by Nicky M on your favorite streaming platform.'
      : 'Read the lyrics to '+song.title+' by Nicky M.');
    const tags = {title,description,url,image:origin+(song.fullCover||song.cover)};
    const page = html.replace(/<title>.*?<\/title>/, '<title>'+title+'</title>')
      .replace(/<meta name="google-site-verification"[^>]*>/,'')
      .replace(/<script type="application\/ld\+json">.*?<\/script>/,'')
      .replace(/(<link rel="canonical" href=")[^"]+/, '$1'+url)
      .replace(/(<meta (?:name|property)="(?:og:|twitter:)?(title|description|image|url)" content=")[^"]+"/g,
        (_,start,key) => start+tags[key]+'"');
    mkdirSync(dir,{recursive:true});
    writeFileSync(dir+'index.html',page);
  }
}
