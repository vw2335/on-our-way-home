// Optional, one hand only. Video never enters the DOM or the saved walk.
// Only a smoothed palm position reaches the same water physics as the mouse.
(() => {
'use strict';
function mount(button,report,track){
  const label=button.querySelector('span');
  const events=new AbortController(),opt={signal:events.signal};
  let current=null,dead=false;
  function status(name,reason){
    if(dead)return;
    label.textContent=name==='loading'?'Cancel':name==='live'?'Camera off':'Use camera';
    button.dataset.state=name;
    button.setAttribute('aria-pressed',String(name==='live'));
    button.setAttribute('aria-label',name==='live'?'Turn off hand tracking and camera':
      name==='loading'?'Cancel camera setup':'Use camera for hand movement');
    button.title=name==='live'?'Turn off camera':name==='loading'?'Cancel camera setup':'Optional hand tracking. Video stays on this device.';
    report(name,reason);
  }
  function release(job){
    clearTimeout(job.timer);
    if(job.frame!=null)cancelAnimationFrame(job.frame);
    job.stream?.getTracks().forEach(t=>t.stop());
    if(job.video){job.video.pause();job.video.srcObject=null}
    try{job.model?.close()}catch{}
    job.model=null;job.stream=null;job.video=null;
  }
  function stop(reason){
    const old=current;
    current=null;
    if(old)release(old);
    status('off',reason);
  }
  const clip=v=>Math.max(-1,Math.min(1,v));
  function cameraFrame(job,now){
    if(job!==current)return;
    const v=job.video;
    if(now-job.last>=54&&v.readyState>=2&&job.time!==v.currentTime){
      const elapsed=Math.min(100,now-job.last);
      job.last=now;job.time=v.currentTime;
      try{
        const marks=job.model.detectForVideo(v,now).landmarks?.[0];
        if(marks?.length>=21){
          // A mirror feels natural. The palm, unlike a fingertip, is steady
          // even if individual fingers flex or leave the image.
          const palm=[0,5,9,13,17].map(i=>marks[i]);
          const x=clip((.5-palm.reduce((v,p)=>v+p.x,0)/5)*3.55);
          const y=clip((palm.reduce((v,p)=>v+p.y,0)/5-.52)*3.25);
          const delta=job.p?Math.hypot(x-job.p.x,y-job.p.y):1;
          const a=1-Math.exp(-elapsed/(delta>.15?59:112));
          if(!job.p)job.p={x,y};
          else if(delta>.021){job.p.x+=(x-job.p.x)*a;job.p.y+=(y-job.p.y)*a}
          job.seen=now;
          track(job.p.x,job.p.y);
        }else if(job.p&&now-job.seen>280){
          job.p=null;track(null,null);
        }
      }catch{stop('unavailable');return}
    }
    if(current===job)job.frame=requestAnimationFrame(t=>cameraFrame(job,t));
  }
  async function start(){
    if(dead)return;
    if(current){stop();return}
    if(!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){
      status('off','unavailable');return;
    }
    const job=current={last:-100,seen:0,p:null};
    status('loading');
    job.timer=setTimeout(()=>{if(current===job)stop('timeout')},24000);
    try{
      const stream=await navigator.mediaDevices.getUserMedia({
        audio:false,video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}}
      });
      if(job!==current){stream.getTracks().forEach(t=>t.stop());return}
      job.stream=stream;
      stream.getVideoTracks().forEach(t=>t.addEventListener('ended',()=>{
        if(current===job)stop('ended')
      },{once:true}));
      const video=job.video=document.createElement('video');
      video.muted=true;video.playsInline=true;video.autoplay=true;
      video.srcObject=stream;
      await video.play();
      if(job!==current)return;
      const model=await window.createWashHandModel();
      if(job!==current){model.close();return}
      job.model=model;clearTimeout(job.timer);
      status('live');job.frame=requestAnimationFrame(t=>cameraFrame(job,t));
    }catch(e){
      if(current===job)stop(e.name==='NotAllowedError'?'denied':'unavailable')
    }
  }
  status('off');
  button.onclick=e=>{if(e.detail)button.blur();start()};
  const hide=()=>{if(document.hidden&&current)stop()};
  document.addEventListener('visibilitychange',hide,opt);
  window.addEventListener('pagehide',()=>{if(current)stop()},opt);
  return {
    stop:()=>{if(current)stop()},
    close:()=>{dead=true;events.abort();button.onclick=null;stop()}
  };
}
window.WashHand={mount};
})();
