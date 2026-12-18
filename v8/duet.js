// Sunday Wash. One line on the glass, played back in two registers.
(() => {
  'use strict';
  const {g,at,oval,limit,ease}=Ink;
  const {sin,cos,hypot,min,max,PI}=Math;
  const scale=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99,880];
  function pitch(y,H,C){
    const height=limit(.5+(C.cy-y*H)/(C.q*555));
    return scale[Math.round(height*(scale.length-1))];
  }
  function pluck(sound,hz,i){
    sound.duck?.(1.55);
    if(!sound.musicalTone){sound.note?.(i);return}
    sound.musicalTone(hz,0,1.28,.153+.011*min(i,4),'glass');
  }
  // Keep the original times untouched for the walk home. Slow the response
  // uniformly. Only a short stroke needs extra time for its longer sections.
  function compose(e,hz,first,sound){
    const tempo=1.55;
    e.lead=first?1.84:1.18;
    e.response=e.beats.map(beat=>beat*tempo);
    const raw=e.strokeTimes??[];
    const span=(raw.at(-1)??0)*tempo;
    e.follow=max(5.4,span,e.response.at(-1)+.88);
    if(e.traced&&raw.length>1){
      const dist=[0];
      for(let i=1;i<e.path.length;i++){
        const [x,y]=e.path[i],[u,v]=e.path[i-1];
        dist.push(dist.at(-1)+hypot((x-u)*(e.aspect||1),y-v));
      }
      const length=dist.at(-1)||1;
      // Time spent standing still is kept. Fast strokes gain a little room
      // per unit of distance, never a shortcut through a slow section.
      e.arrival=raw.map((v,i)=>v*tempo+(e.follow-span)*dist[i]/length);
    }
    e.coda=max(e.lead+e.follow-1.14,e.lead+e.response.at(-1)+.64);
    e.duration=e.coda+3.78;
    e.melody=hz.slice();e.score=[];e.nextTone=0;
    const add=(at,hz,dur,gain,kind)=>e.score.push({at,hz,dur,gain,kind});
    for(let i=0;i<hz.length;i++){
      const swell=sin(PI*(i+.45)/(hz.length+.15));
      const t=e.lead+e.response[i];
      add(t,hz[i]*.5,2.15,.148+.06*swell,'warm');
      add(t+.34,hz[i],1.66,.082+.036*swell,'glass');
    }
    const tail=hz.at(-1);
    add(e.coda,tail*.5,2.92,.132,'warm');
    add(e.coda+.45,tail*.75,2.56,.070,'air');
    add(e.coda+1.06,tail,2.43,.083,'glass');
    add(e.coda+1.69,tail*.5,1.94,.073,'air');
    e.score.sort((a,b)=>a.at-b.at);
    sound.duck?.(e.duration+.15);
  }
  function play(e,t,sound){
    const age=t-e.at;
    // Schedule only the next few frames. Pause, mute and scene changes don't
    // leave a long queue of notes on the audio clock.
    while(e.nextTone<e.score.length&&e.score[e.nextTone].at<=age+.065){
      const n=e.score[e.nextTone++];
      if(age<n.at+.18)sound.musicalTone?.(n.hz,max(0,n.at-age),n.dur,n.gain,n.kind);
    }
    while(e.next<e.response.length&&age>=e.lead+e.response[e.next]){
      if(!sound.musicalTone)sound.note?.(e.next,true);
      e.ping=e.at+e.lead+e.response[e.next++];
    }
  }
  // Fit the glass once, retaining the height, aspect ratio and direction
  // of the child's drawing. A tap leaves a print, never an invented stroke.
  function fit(e,C,W,H){
    if(!e.traced)return (e.touches||[]).map(([u,v])=>{
      const x=(u-.5)*W/C.R,y=(v-.46)*H/C.R;
      const q=.68/max(1,hypot(x,y));
      return [x*q,y*q];
    });
    const xs=e.path.map(p=>p[0]*(e.aspect||W/H)),ys=e.path.map(p=>p[1]);
    const x=(min(...xs)+max(...xs))/2,y=(min(...ys)+max(...ys))/2;
    const r=max(.03,...xs.map((u,i)=>hypot(u-x,ys[i]-y)));
    const z=min(.69/r,5.6);
    return xs.map((u,i)=>[(u-x)*z,(ys[i]-y)*z]);
  }
  function location(points,times,t){
    if(!points.length)return [0,0];
    if(t<=0||points.length===1)return points[0];
    if(t>=times.at(-1))return points.at(-1);
    let j=1;
    while(j<times.length-1&&times[j]<t)j++;
    const f=limit((t-times[j-1])/max(.0001,times[j]-times[j-1]));
    return points[j-1].map((v,i)=>v+(points[j][i]-v)*f);
  }
  function wetLine(points,width,ink,alpha){
    if(points.length<2||alpha<.002)return;
    g.save();g.globalAlpha*=alpha;g.beginPath();
    for(const p of points)g.lineTo(...p);
    g.lineWidth=width;g.strokeStyle=ink;g.stroke();g.restore();
  }
  function ripple(p,age,strength){
    if(!p||age<0||age>3.35)return;
    const u=age/3.35,k=sin(PI*Math.sqrt(u))**2;
    const r=.022+.29*(1-(1-u)**2);
    g.save();g.globalAlpha*=strength*k;
    for(const j of [-1,1]){
      g.beginPath();g.ellipse(p[0],p[1],r,r*.46,-.1,j<0?.17:3.47,j<0?2.63:6.05);
      g.strokeStyle=j<0?'#fff0c7':'#d6ede0';g.lineWidth=.0065-.003*u;g.stroke();
    }
    g.restore();
  }
  // Soften the small jumps between hardware samples without changing the
  // clock. The hand still comes to rest wherever the child paused.
  function smoothLine(e,points){
    const n=max(90,min(480,Math.ceil(e.follow*32)));
    const time=e.arrival??points.map((_,i)=>e.follow*i/max(1,points.length-1));
    return Array.from({length:n+1},(_,i)=>{
      const t=e.follow*i/n,w=min(.1,t,e.follow-t);
      const a=location(points,time,t-w),b=location(points,time,t),c=location(points,time,t+w);
      return b.map((v,j)=>.6*v+.2*(a[j]+c[j]));
    });
  }
  function reflect(e,C,W,H,t,quiet){
    const age=t-e.at,elapsed=age-e.lead;
    if(e.layout!==W+'x'+H){
      e.layout=W+'x'+H;e.prints=fit(e,C,W,H);
      if(e.traced)e.line=smoothLine(e,e.prints);
    }
    const fade=quiet?Number(!e.done):ease(age/1.06)*(1-ease((age-e.duration+1.92)/2.35));
    if(fade<=0)return;
    at(C.cx,C.cy,C.R,()=>{
      g.globalAlpha*=fade;
      let tip;
      if(e.traced){
        const n=e.line.length-1;
        const pos=quiet?n:limit(elapsed/e.follow)*n;
        const end=Math.floor(pos),last=e.line[end],next=e.line[min(end+1,n)];
        tip=last.map((v,i)=>v+(next[i]-v)*(pos-end));
        // The same narrow line first catches cool light, then warms wherever
        // her finger has passed. A few dry spots let the ink show through.
        const visible=e.line.slice(0,end+1);visible.push(tip);
        wetLine(e.line,.012,'#b1ddd4',.39);
        wetLine(e.line,.004,'#edf0d6',.47);
        wetLine(visible,.012,'#f2bd77',.62);
        wetLine(visible,.0055,'#fff0c9',.87);
        for(let j=2;j<end-1;j+=11){
          const [x,y]=e.line[j];
          oval(x+.004*sin(j*.7),y+.006*cos(j),.003+.002*sin(j),.0038,'#ffefc9');
        }
        if(!quiet)ripple(tip,elapsed-e.follow,.47);
      }else{
        const points=e.prints;
        tip=quiet?points.at(-1):location(points,e.response,elapsed);
        for(let i=0;i<points.length;i++){
          const dt=elapsed-e.response[i];
          if(!quiet)ripple(points[i],dt,.63);
          if(quiet||dt>=0&&dt<1.6){
            g.save();g.globalAlpha*=quiet?.7:1-ease(dt/1.6);
            oval(...points[i],.016,.013,'#fce1af');g.restore();
          }
        }
        if(!quiet)ripple(tip,age-e.coda,.36);
      }
      tip??=[0,0];e.tip=[C.cx+tip[0]*C.R,C.cy+tip[1]*C.R];
      const contact=quiet?1:ease((elapsed+.28)/.6)*(1-ease((elapsed-e.follow)/1.2));
      if(contact>0){
        g.save();g.globalAlpha*=contact;
        oval(...tip,.017,.014,'#fff2cc');
        oval(tip[0]-.006,tip[1]-.006,.006,.005,'#fffdf0');
        g.restore();
      }
    });
  }
  window.WashDuet={pitch,pluck,compose,play,reflect};
})();
