(()=>{
const btn=document.createElement('button');
btn.id='fullscreen';btn.type='button';
(document.querySelector('header')||document.querySelector('#top')).prepend(btn);
const el=document.documentElement;
function refresh(){
 const full=!!(document.fullscreenElement||document.webkitFullscreenElement||el.classList.contains('expanded'));
 btn.title=full?'Exit fullscreen':'Fullscreen';
 btn.setAttribute('aria-label',btn.title);
 btn.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.5"><path d="'+(full?'M4 11h7V4M21 4v7h7M4 21h7v7M21 28v-7h7':'M5 13V5h8M19 5h8v8M5 19v8h8M19 27h8v-8')+'"/></svg>'
}
function expand(){
 el.classList.toggle('expanded');
 if(window.parent!==window)parent.postMessage('game-expand','*');
 refresh()
}
btn.onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(document.webkitFullscreenElement)document.webkitExitFullscreen();
 else if(el.requestFullscreen)await el.requestFullscreen();
 else if(el.webkitRequestFullscreen)el.webkitRequestFullscreen();
 else expand();
 }catch{expand()}
 refresh();btn.blur()
};
for(const e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,refresh);
refresh()
})();
