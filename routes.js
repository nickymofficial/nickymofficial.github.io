(() => {
 const root = location.pathname.startsWith('/lg/') ? '/lg/' : '/';
 const homeTitle = root === '/' ? 'Nicky M — Official Website | Music & Lyrics' : 'Lost Generations — Nicky M';
 const path = song => root + song.id + '/';
 const current = () => A.releases.find(song => path(song) === location.pathname);
 const copy = q('#copy-link');
 let timer;
 copy.onclick = async () => {
   const url = location.origin + location.pathname;
   try {
     await navigator.clipboard.writeText(url);
     copy.textContent = 'Copied!';
     clearTimeout(timer);
     timer = setTimeout(() => copy.textContent = 'Copy link', 1800);
   } catch {
     window.prompt('Copy song link', url);
   }
 };
 function render() {
   const song = current();
   if (photo.open) photo.close();
   document.title = song ? song.title + ' — Nicky M' : homeTitle;
   if (song) {
     copy.textContent = 'Copy link';
     show(song);
   } else if (modal.open) modal.close();
 }
 function openSong(song) {
   history.pushState({songPopup:true}, '', path(song));
   render();
 }
 document.querySelectorAll('#hero, section .bar').forEach(link => {
   link.onclick = event => {
     if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
     const song = A.releases.find(item => path(item) === link.pathname);
     if (!song) return;
     event.preventDefault();
     openSong(song);
   };
 });
 modal.addEventListener('close', () => {
   if (!modal.open && current()) history.back();
 });
 window.addEventListener('popstate', render);
 // Give direct visits a local Back destination, including after reload.
 if (current() && !history.state?.songPopup) {
   const destination = location.href;
   history.replaceState(null, '', root);
   history.pushState({songPopup:true}, '', destination);
 }
 render();
})();
