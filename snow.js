
{
 const snow=document.getElementById('snow');
 const count=Math.max(13,Math.min(38,Math.round(innerWidth*innerHeight/28000)));
 for(let i=0;i<count;i++){
   const flake=document.createElement('span');
   const size=[8,18,11,29,14,21,10,34][i%8]+Math.random()*2;
   const depth=size/36,duration=38-21*depth;
   const arm=['M0 0V-14 M-4 -10L0 -6L4 -10 M-3 -13L0 -10L3 -13','M0 0V-14 M-4 -11L0 -7L4 -11 M0 -5L4.33 -2.5','M0 0V-14 M-3 -12L0 -9L3 -12 M-3 -7L0 -4L3 -7'][i%3];
   flake.innerHTML='<svg viewBox="-16 -16 32 32" fill="none" stroke="white" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+Array.from({length:6},(_,j)=>'<path transform="rotate('+j*60+')" d="'+arm+'"/>').join('')+'</svg>';
   flake.style.cssText=`
     left:${(i+Math.random())*100/count}%;
     width:${size}px;aspect-ratio:1;
     opacity:${.43+depth*.22};
     --drift:${9+Math.random()*24}px;
     animation-duration:${duration}s;
     animation-delay:-${Math.random()*duration}s;`;
   snow.append(flake);
 }
}
