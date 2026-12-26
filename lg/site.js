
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
  body:JSON.stringify({page:location.pathname.startsWith('/lg/')?'lg':'home',event,song,platform})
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
 const available=Object.keys(song.links).length>0;
 if(!available)lyrics=true;
 label(q('dialog h3'),song.title);
 if(!modal.open)countEvent('open',song.id);
 if(lyrics&&(!modal.open||q('#lyrics').getAttribute('aria-pressed')!=='true'))countEvent('lyrics',song.id);
 q('.switch').hidden=!available||!song.lyrics?.trim();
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
 if(!modal.open)modal.showModal();syncMotion();box.scrollTop=0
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
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const video=add(art,'video');
video.muted=true;video.loop=true;video.playsInline=true;
video.setAttribute('aria-hidden','true');
video.onplaying=()=>video.classList.add('playing');
video.onpause=video.onerror=()=>video.classList.remove('playing');
function syncMotion(){
 if(motion.matches||document.hidden||photo.open||modal.open){video.pause();return}
 if(!video.hasAttribute('src'))video.src=video.canPlayType('video/mp4; codecs="avc1.64001F"')?'lg/loop.mp4':'lg/loop.webm';
 video.play().catch(()=>{});
}
motion.addEventListener('change',syncMotion);
document.addEventListener('visibilitychange',syncMotion);
modal.addEventListener('close',syncMotion);
syncMotion();
function label(node,title){
 node.textContent=title;
 if(title===latest.title){node.textContent=title.slice(0,-1);add(node,'span','s').className='accent'}
}
const live=Object.keys(latest.links).length>0;
let info=add(hero,'span');info.className='details';
add(info,'em',live?'Latest release':'New single · 31 Dec 2026');
label(add(info,'strong'),latest.title);
add(info,'i',live?'Listen now ↗︎':'Read lyrics');

// Mirror the title-free top strip of the original artwork at native resolution.
(() => {
  const art = new Image();
  art.onload = () => {
    const tile = document.createElement('canvas');
    const strip = 448;
    tile.width = art.naturalWidth;
    tile.height = strip * 2;
    const ctx = tile.getContext('2d');
    if (!ctx) return;
    ctx.filter = "saturate(0.55) brightness(0.85) contrast(2.5)";
    ctx.drawImage(art, 0, 0);
    ctx.translate(0, tile.height);
    ctx.scale(1, -1);
    ctx.drawImage(art, 0, 0, tile.width, strip, 0, 0, tile.width, strip);
    tile.toBlob(blob => {
      if (!blob) return;
      const root = document.documentElement;
      root.style.setProperty('--paint', 'url("' + URL.createObjectURL(blob) + '")');
      root.classList.add('paint-ready');
    });
  };
  art.src = '/assets/full/lost-generations.webp';
})();

const designSwitch = document.getElementById('design-switch');
designSwitch.hidden = false;
designSwitch.addEventListener('click', () => {
  const previous = document.documentElement.classList.toggle('previous-design');
  designSwitch.textContent = previous ? 'Back to current design' : 'View previous design';
});
