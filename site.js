
const A=window.ARTIST,q=s=>document.querySelector(s),modal=q('dialog');
const names={shazam:'Shazam',tidal:'TIDAL',pandora:'Pandora',amazonStore:'Amazon Store',itunes:'iTunes Store',anghami:'Anghami',spotify:'Spotify',appleMusic:'Apple Music',youtube:'YouTube',youtubeMusic:'YouTube Music',soundcloud:'SoundCloud',amazonMusic:'Amazon Music',deezer:'Deezer',instagram:'Instagram',tiktok:'TikTok'};
function add(parent,tag,text=''){let node=document.createElement(tag);node.textContent=text;parent.append(node);return node}
function link(parent,title,url){let a=add(parent,'a',title);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function img(parent,path,alt=''){let el=add(parent,'img');el.src=path;el.alt=alt}
q('h1').textContent=A.name;q('p').textContent=A.bio;q('#avatar').src=A.avatar;
for(const key of ['instagram','soundcloud','tiktok','spotify','youtubeMusic','youtube'])img(link(q('nav'),'',A.socials[key]),'assets/'+key.toLowerCase()+'.svg',names[key]);

function countEvent(event,song='',platform=''){
 if(location.origin!=='https://nickymofficial.github.io'||navigator.globalPrivacyControl===true||navigator.doNotTrack==='1')return;
 fetch('https://nickymofficial-github-io.nicky-m.workers.dev/collect',{
  method:'POST',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer',
  body:JSON.stringify({page:'home',event,song,platform})
 }).catch(()=>{});
}
countEvent('view');
function outbound(e){
 if(e.type==='auxclick'&&e.button!==1)return;
 const a=e.target.closest('a');
 if(!a)return;
 if(a.dataset.platform)countEvent('stream',a.dataset.song,a.dataset.platform);
 else if(a.closest('nav')){
  const key=Object.keys(A.socials).find(k=>new URL(A.socials[k]).href===a.href);
  if(key)countEvent('social','',key);
 }
}
document.addEventListener('click',outbound);
document.addEventListener('auxclick',outbound);
function show(song,lyrics=false){
 q('dialog h3').textContent=song.title;
 if(!modal.open)countEvent('open',song.id);
 if(lyrics&&(!modal.open||q('#lyrics').getAttribute('aria-pressed')!=='true'))countEvent('lyrics',song.id);
 q('.switch').hidden=!song.lyrics?.trim();
 q('#lyrics').setAttribute('aria-pressed',lyrics);
 q('#listen').setAttribute('aria-pressed',!lyrics);
 q('#lyrics').onclick=()=>show(song,true);
 q('#listen').onclick=()=>show(song,false);
 q('.cover img').dataset.full=song.fullCover||'';
 q('.cover img').src=song.cover;q('.cover').style.setProperty('--bg','url("'+song.cover+'")');
 let box=q('article');box.replaceChildren();
 box.classList.toggle('words',lyrics);
 if(lyrics){
   for(const stanza of song.lyrics.trim().split(/\n{2,}/)){
     const lines=stanza.split('\n');
     if(/^(Verse( \d+)?|Pre-Chorus|Chorus|Intro|Outro)$/.test(lines[0]))add(box,'h4',lines.shift());
     if(lines.length)add(box,'p',lines.join('\n'))
   }
 }
 else for(const [key,url] of Object.entries(song.links)){
 let a=link(box,'',url),icon=key==='amazonStore'?'amazonmusic':key.toLowerCase();
 a.dataset.song=song.id;a.dataset.platform=key;
 if(key==='anghami')add(a,'b','A');
 else img(a,'assets/'+icon+'.svg');
 add(a,'span',names[key]||key)
 }
 if(!modal.open)modal.showModal();box.scrollTop=0
}
modal.onclick=e=>{if(e.target===modal)modal.close()};
const photo=q('#photo');
function zoomable(button,title){
 button.classList.add('zoom');
 if(title)button.setAttribute('aria-label','Enlarge '+title+' artwork');
 button.onclick=e=>{
  e.stopPropagation();
  const full=q('#photo img');
  const thumb=button.querySelector('img');
  full.removeAttribute('src');
  full.onerror=()=>{full.onerror=null;full.src=thumb.src};
  full.src=thumb.dataset.full||thumb.src;
  full.alt=title||q('#song').textContent;
  photo.showModal();
  if(typeof syncMotion==='function')syncMotion();
 };
}
zoomable(q('header .zoom'),A.name);
zoomable(q('.cover .zoom'));
photo.onclick=()=>photo.close();
photo.onclose=()=>{if(typeof syncMotion==='function')syncMotion()};
const latest=A.releases[0],hero=q('#hero');
hero.style.setProperty('--art','url("'+latest.cover+'")');const art=add(hero,'span');art.className='art';img(art,latest.cover);
let info=add(hero,'span');info.className='details';add(info,'em','Latest release');add(info,'strong',latest.title);add(info,'i','Listen now ↗︎');
for(const song of A.releases){
 let row=add(q('section'),'button');row.className='bar';
 img(row,song.cover);add(row,'b',song.title);

}
