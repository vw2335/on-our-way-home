// Sunday Wash. The camera returns to the glass so we can see Mom come back and join in.
(() => {
  'use strict';
  const {canvas,g,oval,at,limit,ease,tau,line,box,wash}=Ink;
  const {sin,cos,hypot,min,max}=Math;
  const duet=window.WashDuet;
  const lines={
    followFish:'“They’re following your finger.”',
    beat:'“I can tap it, too.”',
    watch:'“Let’s watch it come around again.”'
  };
  let s,callAt,replyAt;
  function enter(ctx){
    const {root,memory:m}=ctx;
    callAt=replyAt=Infinity;
    s={ctx,t:0,heldTime:0,camState:'off',camUntil:0,touches:[],noticed:null,fishAt:null,wave:null,revealAt:null,spoken:null,W:innerWidth,H:innerHeight,opened:0,spin:0,speed:0,lift:0,pull:0,
      last:-10,lastMove:-10,started:false,path:[],trail:[],waves:[],taps:0,
      ready:false,aim:null,echo:null,drag:null,beats:[],melody:[],dirty:false,shared:false,waited:false};
    // Draw from a separate stream only when a note sounds, never once per frame.
    s.variation=Ink.rng(ctx.seed^Math.imul((m.visits?.[0]||0)+1,0x9e3779b1));
    // Revisiting starts a new encounter. The game commits this draft only on Walk on.
    Object.assign(m,{shared:false,oneMore:false,waited:false,swirls:0,beats:[],melody:[],trail:[],trailTimes:[]});
    root.hidden=false;
    root.innerHTML='<div class="wash-caption" role="status" aria-atomic="true"><div class="text"></div><div class="hint"></div></div><button type="button" class="wash-walk" hidden>Walk on <span aria-hidden="true">→</span></button>';
    if(window.WashHand){
      const btn=s.camButton=document.createElement('button');
      btn.className='wash-camera';btn.type='button';
      btn.innerHTML='<svg viewBox="0 0 28 25" aria-hidden="true"><path d="M2 7L7 7L9 3L18 3L20 7L26 7L26 22L2 22Z"/><circle cx="14" cy="14" r="5.4"/></svg><span>Use camera</span>';
      root.append(btn);s.device=WashHand.mount(btn,deviceState,palm);
    }
    s.words=root.querySelector('.text');s.hint=root.querySelector('.hint');
    s.walk=root.querySelector('.wash-walk');s.walk.onclick=walk;
    s.touch=matchMedia('(pointer:coarse), (max-width:680px)').matches;
    showWords();
    for(const [name,handler] of listeners)canvas.addEventListener(name,handler);
  }
  function walk(){
    if(!s||s.walk.hidden||s.ctx.isPaused())return;
    s.ctx.memory.laundry=true;
    s.ctx.done();
  }
  function showWords(){
    const {t,touch}=s;
    let text='',hint='',mom=false;
    if(s.spoken){
      if(t-s.spokeAt<4.4){mom=true;text=lines[s.spoken]}
      else if(s.echo?.done)hint=touch?'Touch the glass to play again.':'Follow the sock again, or press Space.';
    }else if(t<callAt){
      if(s.fishAt===null){
        text='I know just when that sock will come back.';
        hint=touch?'Follow the yellow sock with your finger.':'Follow the yellow sock with your mouse.';
      }else if(s.revealAt===null||(!s.ctx.quiet&&t-s.revealAt<.9)){
        text='My sock has fins!';
        hint=touch?'Move your finger.':'Move your mouse. The fish will follow.';
      }else{
        text='A whale in the wash!';
        hint=s.started?'':'Move with the yellow fish, or press Space.';
      }
    }
    if(s.camButton)s.camButton.hidden=!takingTurn()&&s.camState==='off';
    if(s.camState==='loading'){
      text='';hint='Starting camera… Video stays on this device.';
    }else if(s.camState==='live'&&takingTurn()){
      text='';hint=!s.palm?'Show an open hand.':!s.handMoved?'Wave slowly to the sock.':'Move your hand. The fish will follow.';
    }else if(t<s.camUntil){
      hint=s.camMessage;text='';
    }
    if(s.words.textContent!==text)s.words.textContent=text;
    if(s.hint.textContent!==hint)s.hint.textContent=hint;
    s.words.classList.toggle('mom',mom);
    if(s.speaker!==mom){
      s.speaker=mom;
      s.words.setAttribute('data-speaker',mom?'Mom':'Me');
    }
    // From the first audible answer onwards the exit belongs to the player.
    // No subsequent phrase or caption can revoke or reposition it.
    if(!s.ready&&s.echo&&t>=s.echo.at+(s.echo.demo?1.12:s.echo.lead+.04)){
      s.ready=true;s.walk.hidden=false;
    }
  }
  function startTurn(){
    if(s.t>=callAt)s.ctx.memory.oneMore=true;
  }
  function ripple(x,y,reply=false){
    s.waves.push({x,y,t:s.t,reply});
    if(s.waves.length>16)s.waves.shift();
  }
  function play(x,y,noteY=y,noteX=x){
    if(s.t-s.last<.13)return;
    const {sound}=s.ctx;
    if(s.fishAt!==null)s.wave??=s.t;
    s.fishAt??=s.t;s.noticed??=s.t;
    s.started=true;s.dirty=true;
    // Preserve the player's intervals within a phrase. A long rest starts a new one.
    const stroke=!!s.drag?.tracing;
    if((!stroke&&s.t-s.last>1.85)||(s.echo&&s.last<s.echo.at)){
      s.beats=[];s.melody=[];s.touches=[];
    }
    while(!stroke&&(s.beats.length>=12||s.beats.length>1&&s.beats.at(-1)+s.t-s.last>5.6)){
      s.beats.shift();s.melody.shift();s.touches.shift();
      const first=s.beats[0];s.beats=s.beats.map(v=>v-first);
    }
    s.beats.push(s.beats.length?s.beats.at(-1)+(s.t-s.last):0);
    s.last=s.t;s.taps++;
    const prior=s.touches.at(-1);
    const motion=stroke&&prior?{dx:(noteX-prior[0])*s.W,dy:(noteY-prior[1])*s.H,
      previous:s.melody.at(-1),random:s.variation}:null;
    const hz=duet.pitch(noteY,s.H,camera(s.W,s.H),motion);
    s.touches.push([noteX,noteY]);s.melody.push(hz);ripple(x,y);duet.pluck(sound,hz,s.beats.length-1);
  }
  // A tap and Space both send a curved current along the sock's orbit.
  function arc(x,y){
    const {W,H,t}=s,{cx,cy,q:z}=camera(W,H);
    const a=s.angle??-1.6,noteY=y,noteX=x;
    // The first contact always catches the moving sock, even if it just passed.
    if(!s.started||x==null){const p=ClothSea.place(a,0,s.opened,s.cloth??0);x=(cx+p.x*z)/W;y=(cy+p.y*z)/H}
    const points=[];
    for(let j=0;j<=30;j++){
      const k=j/30,angle=a+k*2.08;
      const u=(cx+cos(angle)*232*z)/W,v=(cy+sin(angle)*178*z)/H;
      const blend=ease(k*3);
      points.push([x+(u-x)*blend,y+(v-y)*blend]);
    }
    s.arc=null;
    play(...points[0],noteY,noteX);
    if(!s.path.length||s.echo||s.beats.length===1)s.tapPath=points;
    s.speed=.28;s.lastMove=t;
    startTurn();
  }
  function coord(e){
    const b=canvas.getBoundingClientRect();
    return [limit((e.clientX-b.left)/b.width),limit((e.clientY-b.top)/b.height)];
  }
  function takingTurn(){
    return s.t<callAt||!!s.echo?.done;
  }
  function onGlass(x,y){
    if(y>.792||y<.055)return false;
    const {W,H}=s,C=camera(W,H);
    return hypot(x*W-C.cx,y*H-C.cy)<(C.k>.5?C.R*.99:360*C.q);
  }
  function nearSock(x,y){
    const {W,H}=s,C=camera(W,H);
    const {x:sx,y:sy}=ClothSea.place(s.angle,0,s.opened,s.cloth??0);
    return hypot((x*W-C.cx)/C.q-sx,(y*H-C.cy)/C.q-sy)<128;
  }
  function startMotion(e,x,y,hover){
    s.hoverStart=null;
    s.drag={id:e.pointerId,x,y,hover,dist:0,sinceCall:0,sinceBeat:0,points:[[x,y,s.t]],tracing:false};
    if(hover){
      play(x,y);s.lastMove=s.t;startTurn();
      s.tapPath=[[x,y],[x,y]];
    }else{
      canvas.setPointerCapture(e.pointerId);
      arc(x,y);
    }
  }
  function deviceState(name,why){
    if(!s)return;
    s.camState=name;s.palm=null;s.camUntil=0;s.handMoved=false;s.handStart=null;
    if(name==='loading'){stopMotion();s.setupBegan=s.t+s.heldTime}
    if(name==='live'&&callAt===Infinity)s.handUntil=s.t+5;
    if(name==='off'){
      if(s.drag?.id===-20)stopMotion();
      if(why){
        s.camUntil=s.t+3;
        s.camMessage=(why==='denied'?'Camera access was off.':'Camera unavailable.')+(s.touch?' Use your finger.':' Use your mouse.');
      }
    }
  }
  function palm(u,v){
    if(!s||s.ctx.isPaused()||s.camState!=='live')return;
    if(u===null||!takingTurn()){
      s.palm=null;if(s.drag?.id===-20)stopMotion();return;
    }
    const {W,H}=s,C=camera(W,H);
    const radius=max(1,hypot(u,v));
    const x=(C.cx+u*257*C.q/radius)/W,y=(C.cy+v*205*C.q/radius)/H;
    const prior=s.palm;
    s.palm={x,y,origin:prior?.origin??[u,v]};
    if(!prior||!s.handMoved&&hypot(u-prior.origin[0],v-prior.origin[1])<.105)return;
    if(!s.drag){
      if(hypot((x-prior.x)*W,(y-prior.y)*H)<min(W,H)*.005)return;
      s.handMoved=true;s.handStart??=s.t;
      startMotion({pointerId:-20},prior.x,prior.y,true);
    }
    if(s.drag.id===-20)dragTo(x,y);
  }
  function handMark(C){
    if(!s.palm||!takingTurn())return;
    const {x,y}=s.palm;
    at(x*s.W,y*s.H,limit(C.q*.72,.55,1.08),()=>{
      // A little chalk hand follows the player's palm in mirror space.
      Ink.path('M-8 14Q-14 8 -20 -1Q-20 -7 -15 -4L-10 1L-14 -14Q-14 -20 -9 -17L-5 -7L-6 -21Q-4 -26 0 -22L2 -8L4 -19Q7 -23 10 -18L9 -5L13 -11Q17 -14 18 -9L14 7L9 15Z','#fff1d5ed','#142535',2.5);
      line(-8,12,9,13,'#b35d34',2);
    });
  }
  function down(e){
    if(!s||s.ctx.isPaused()||!takingTurn()||e.button!==0||!e.isPrimary)return;
    const [x,y]=coord(e);
    if(!onGlass(x,y)||s.drag&&!s.drag.hover)return;
    s.device?.stop();
    if(s.drag?.hover&&s.drag.tracing){s.drag.hover=false;canvas.setPointerCapture(e.pointerId);return}
    startMotion(e,x,y,false);
  }
  function stopMotion(){
    if(s)s.hoverStart=null;
    if(!s?.drag)return;
    const id=s.drag.id;s.drag=null;
    if(id!==-20&&canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);
  }
  // Each retained vertex carries its own timestamp, including rests inside a stroke.
  function sample(points,count=48){
    if(points.length<=count)return points.slice();
    const last=points.length-1;
    const result=Array.from({length:count},(_,i)=>points[Math.round(i*last/(count-1))]);
    // A high-rate pointer or palm can easily fill the sample buffer.
    // Reserve both sides of the longest rest, including its original time.
    const rest=duet.pauseIn(points);
    if(rest){
      const i=rest.i,j=i===0?0:i===last-1?count-2:limit(Math.round(i*(count-1)/last),1,count-3);
      result[j]=points[i];result[j+1]=points[i+1];
    }
    return result;
  }
  function move(e){
    if(!s||s.ctx.isPaused()||!takingTurn()||s.camState!=='off'||e.isPrimary===false)return;
    const [x,y]=coord(e);
    if(!onGlass(x,y)){s.hoverStart=null;if(s.drag?.id===e.pointerId)stopMotion();return}
    if(!s.drag){
      if(e.pointerType!=='mouse'||e.buttons)return;
      if(nearSock(x,y)){startMotion(e,x,y,true);return}
      // Following the sock is optional. A deliberate sweep anywhere on the
      // glass plays too. Ignore single entries and the path to Walk on.
      const p=s.hoverStart;
      if(!p||s.t-p.t>.48){s.hoverStart={x,y,t:s.t};return}
      if(hypot((x-p.x)*s.W,(y-p.y)*s.H)<min(s.W,s.H)*.024)return;
      startMotion(e,p.x,p.y,true);
    }
    if(s.drag.id!==e.pointerId)return;
    dragTo(x,y);
  }
  function dragTo(x,y){
    const d=s.drag,{W,H,t,ctx}=s,m=ctx.memory;
    const dx=(x-d.x)*W,dy=(y-d.y)*H,dist=hypot(dx,dy),unit=min(W,H);
    if(dist<unit*.004)return;
    const cam=camera(W,H),rx=d.x*W-cam.cx,ry=d.y*H-cam.cy;
    const turn=(rx*dy-ry*dx)/max(rx*rx+ry*ry,(.2*unit)**2);
    s.speed=limit(s.speed*.68+turn*1.4,-.85,1.2);
    if(t-d.points.at(-1)[2]>.28)d.points.push([d.x,d.y,t-.045]);
    d.x=x;d.y=y;d.dist+=dist;d.sinceBeat+=dist;d.points.push([x,y,t]);
    if(d.points.length>192)d.points=sample(d.points,97);
    if(t>=callAt){d.sinceCall+=dist;if(d.sinceCall>.065*unit)startTurn()}
    if(!d.tracing&&d.dist>.023*unit){
      d.tracing=true;m.swirls++;s.wave??=t;s.currentAt=t;
      s.trail=[{x:d.points[0][0],y:d.points[0][1],t}];s.arc=null;
    }
    if(!d.tracing)return;
    s.lastMove=t;
    s.trail.push({x,y,t});
    if(s.trail.length>100)s.trail.shift();
    s.path=sample(d.points);s.tapPath=null;s.dirty=true;
    // Common timing for pointer, touch and camera. Slow arcs can ring at
    // short distances, while faster motion is capped at five notes/second.
    const gap=t-s.last;
    if(gap>=.195&&(d.sinceBeat>=.057*unit||gap>=.38&&d.sinceBeat>=.024*unit)){
      play(x,y);d.sinceBeat=0;
    }
  }
  function up(e){
    if(!s||s.drag?.id!==e.pointerId)return;
    stopMotion();
  }
  function away(e){if(s)s.hoverStart=null;if(s?.drag?.hover)up(e)}
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],
    ['pointercancel',up],['lostpointercapture',up],['pointerleave',away]];
  function key(code){
    if(!s||s.ctx.isPaused())return false;
    if(['Space','ArrowUp','KeyW'].includes(code)){if(takingTurn()){s.device?.stop();arc()}}
    else if(code==='Enter'||(!s.walk.hidden&&['ArrowRight','KeyD'].includes(code)))walk();
    else return false;
    return true;
  }
  function restAtEnd(){
    // The camera's pullback isn't the child's pause.
    return (s.echo?s.t:min(s.t,callAt))-(s.tapPath?s.last:s.lastMove);
  }
  function answer(W,H){
    const {t,ctx}=s,m=ctx.memory;
    if(t<replyAt)return;
    const drawing=!!s.drag?.tracing;
    if(!s.spoken){
      s.spoken=m.swirls?'followFish':s.started?'beat':'watch';
      s.spokeAt=t;
      if(!s.started)s.waited=m.waited=true;
      ctx.sound.voice?.(s.spoken);
    }
    const original=s.tapPath||s.path;
    // The first reply includes anything drawn before Mom arrived. Later phrases are
    // independent. The reply owns a snapshot, so the hand can keep moving.
    const fresh=s.dirty&&original.length>1&&s.beats.length;
    if(!s.echo||s.echo.done&&fresh&&!drawing&&t-s.lastMove>1.05&&t-s.echo.end>.72){
      const demo=!fresh;
      if(demo&&s.started&&s.drag)return;
      const traced=!demo&&original===s.path;
      const points=traced?original.map(p=>p.slice(0,2)):[];
      const strokeTimes=traced?original.map(p=>p[2]-original[0][2]):[];
      const beats=demo?[]:s.beats.slice();
      const first=!s.echo;
      s.echo={at:t,path:points,strokeTimes,aspect:W/H,traced,touches:s.touches.slice(),tail:restAtEnd(),
        beats,next:0,demo,done:false,duration:3.25};
      if(!demo)duet.compose(s.echo,s.melody,first,ctx.sound);
      s.dirty=false;
    }
    const e=s.echo;
    if(e.done)return;
    const age=t-e.at;
    if(!e.demo)duet.play(e,t,ctx.sound);
    else e.progress=ctx.quiet?1:limit(age/e.duration);
    if(!e.demo&&!e.remembered&&age>=e.lead){
      e.remembered=true;
      s.shared=m.shared=true;m.waited=false;m.beats=e.beats.slice();m.melody=e.melody.slice();
      m.trail=e.traced?e.path.slice():[];m.trailTimes=e.traced?e.strokeTimes.slice():[];
    }else if(e.demo){
      s.waited=true;
      if(!s.started)m.waited=true;
    }
    if(age<e.duration)return;
    e.done=true;e.end=t;
  }
  function scale(W,H){return min(H/840,max(W/1030,H/1470))}
  function camera(W,H){
    const k=s.ctx.quiet?Number(s.t>=callAt):ease((s.t-callAt)/1.52);
    const z=scale(W,H),R=min(H*.304,W*.416);
    const cx=W*.5,cy=H*.46+(min(.468*H,.665*H-R*.90)-H*.46)*k;
    const q=z+(R/398-z)*k;
    const r=R+(hypot(W,H)*.78-R)*(1-k)**2;
    return {k,z,R,cx,cy,q,r,foot:H*.79};
  }
  function glass(W,H,z,t){
    const k=s.opened;
    if(k>=1)return;
    const cx=W*.5,cy=H*.46,r=329*z+(hypot(W,H)*.77-329*z)*k;
    g.save();
    g.beginPath();g.rect(0,0,W,H);g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,tau);
    g.fillStyle='#182b37';g.fill('evenodd');
    for(const [offset,width,color] of [[44,80,'#71898b'],[39,48,'#93aba6'],[35,5,'#bed1c7'],[16,20,'#314853'],[6,5,'#d9e3ca'],[0,7,'#102838']]){
      oval(cx,cy,r+offset*z,r+offset*z,null,color,width*z);
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8+.19;
      const x=cx+(r+55*z)*cos(a),y=cy+(r+55*z)*sin(a);
      oval(x,y,7*z,7*z,'#44575d','#bfcec2',1.6*z);
      line(x-4*z,y+2*z,x+4*z,y-2*z,'#132e38',2*z);
    }
    g.globalAlpha=(1-k)*.42;
    g.strokeStyle='#e3f3d7';g.lineWidth=6*z;g.beginPath();
    g.arc(cx,cy,r-21*z,3.42,4.74+.06*sin(t));g.stroke();g.restore();
  }
  // The steel fronts of machines 03–05 reappear around the same moving sea.
  function shop(W,H,C){
    const {cx,cy,R:r,foot}=C;
    box(0,0,W,H,'#777b75');
    const width=r*2.59,top=cy-r*1.23,bottom=foot-H*.05;
    for(let j=-Math.ceil(W/width);j<=Math.ceil(W/width);j++){
      const x=cx+j*width,l=x-width/2;
      box(l+3,0,width-6,bottom,wash(0,bottom,'#a9aca3','#eeeade','#c8c8bd'));
      box(l+7,0,4,bottom,'#f4f1e0');
      if(top>r*.31){
        box(l+6,top-r*.31,width-12,r*.27,'#444b47');
        Ink.text(String(4+j).padStart(2,'0'),l+.25*r,top-r*.105,r*.18,'#fbf7e9');
        for(let i=0;i<4;i++)box(x+r*(.48+.11*i),top-r*.19,r*.07,r*.07,'#e9e7d8');
        oval(x+r*1.05,top-r*.158,.098*r,.098*r,'#e2e2d2','#4d544d',1.6);
      }
      oval(x,cy,r*1.16,r*1.16,'#a1a59e','#282f2c',r*.016);
      oval(x,cy,r*1.105,r*1.105,'#d6d8cc','#f8f4dd',r*.011);
      oval(x,cy,r*1.045,r*1.045,'#59635e','#252b29',r*.017);
      if(j){
        oval(x,cy,r,r,'#797f77');
        g.beginPath();g.arc(x,cy,r*.88,.53,2.63);
        g.lineWidth=r*.018;g.strokeStyle='#dedfd3';g.stroke();
      }
      for(let i=0;i<3;i++)box(l+r*.18,bottom-(.19-.04*i)*r,.37*r,.018*r,'#686b63');
    }
    if(top-r*.31>H*.15){
      const h=min(H*.064,W*.126),y=top-r*.42-h;
      box(0,y,W,h,'#191c1a');
      Ink.text('S U N D A Y    W A S H',cx,y+h*.69,h*.49,'#f5f1df','Georgia','normal');
      box(0,y+h+4,W,2,'#363a36');
    }
    box(0,bottom,W,H*.025,'#454943');
    box(0,bottom+H*.025,W,H*.093,'#c9c9bd');
    line(0,bottom+H*.029,W,bottom+H*.029,'#f0ecdd',3);
    for(let j=-5;j<6;j++)line(cx+j*H*.33,bottom+H*.028,cx+j*H*.38,bottom+H*.115,'#787a71',1.5);
    box(0,foot+H*.063,W,H*.15,'#444942');
    box(0,foot+H*.063,W,H*.006,'#f1ecdb');
    box(0,foot+H*.072,W,H*.009,'#999d91');
  }
  function exchange(W,H,C){
    const e=s.echo;if(!e)return;
    if(!e.demo){duet.reflect(e,C,W,H,s.t,s.ctx.quiet);return}
    // A watcher sees Mom quietly follow the turning sock, without invented notes.
    const a=s.angle;
    const pos=ClothSea.place(a,0,s.opened,s.cloth??0);
    e.tip=[C.cx+pos.x*C.q,C.cy+pos.y*C.q];
  }
  // The near hand carries Mom’s bag. Her free hand taps the glass in time with the reply.
  function reach(x,y,q,dir,k,fx,fy,mother){
    const a=mother?135:81;
    const arm=mother?'#1a1d1a':'#f3eedb';
    const dx=dir*fx,dy=fy;
    const tip=[x+q*dx,y+q*dy];
    if(k<=0)return tip;
    at(x,y,q,()=>{
      const ex=dir*(16+5*k),ey=-a+30-13*k;
      for(const [width,color] of [[mother?17:13,'#171916'],[mother?13:9,arm]]){
        g.beginPath();g.moveTo(0,-a);g.lineTo(ex,ey);g.lineTo(dx,dy);
        g.lineWidth=width;g.strokeStyle=color;g.stroke();
      }
      line(ex-dir*2,ey+5,dx-dir*3,dy+5,mother?'#ede9d9':'#393c39',1.1);
      oval(dx,dy,6,5,'#fff2d4','#181c19',1.5);
      line(dx,dy,dx+dir*8,dy-6,'#151916',5);
      line(dx,dy,dx+dir*8,dy-6,'#fff2d4',2.6);
    });
    return [tip[0]+8*dir*q,tip[1]-6*q];
  }
  function people(W,H,C,time){
    const {t,ctx,echo:e}=s,{cx,foot,R}=C;
    const still=ctx.quiet;
    const body=min(H*.00174,W*.00259);
    const kidX=cx-R*.73;
    const returned=still?Number(t>=callAt):ease((t-callAt+.05)/1.83);
    const stopX=cx+R*.78;
    const startX=W+body*58;
    const mx=startX+(stopX-startX)*returned;
    const motion=still?0:min(1,returned*10,(1-returned)*9);
    const phase=(startX-mx)*Math.PI/(61*body);
    const base=foot;
    const active=e&&!e.done;
    const lift=e?ease((t-e.at)/1.48):0;
    const lower=e?ease((t-e.at-e.duration+1.75)/1.65):0;
    const raised=still?Number(active):lift*(1-lower);
    const showing=s.started&&(!e||s.dirty);
    // As Mom reaches in, the child lets their own hand fall. Both follow
    // the scene clock rather than jumping to each successive note.
    const q=still?Number(showing):showing?ease((t-callAt)/.94):
      e&&!e.demo?1-ease((t-e.at-.26)/1.42):0;
    oval(kidX-6,base+1,body*38,body*5,'#20251f5c');
    oval(mx-5,foot+1,body*44,body*5,'#20251f5c');
    const finger=reach(kidX,base,body,1,q,7+q*27,-48-47*q,false);
    at(kidX,base,body,()=>window.walker(g,'kid',0,0,1,0,0,time,true));
    let target=e?.tip??[cx,C.cy];
    if(e&&!still){
      const weight=1-Math.exp(-3.4*max(0,t-(e.lastHand??t)));
      e.hand=e.hand?e.hand.map((v,i)=>v+(target[i]-v)*weight):target.slice();
      e.lastHand=t;target=e.hand;
    }
    const press=still?0:sin(Math.PI*limit((t-(e?.ping??-9))/.74));
    const tip=reach(mx,foot,body,-1,raised,
      7+raised*(36+15*limit((cx-target[0])/R,-1,1)+1.5*press),
      -84-raised*(55+limit((C.cy-target[1])/R,-1,1)*24+2*press),true);
    at(mx,foot,body,()=>window.walker(g,'mom',0,0,-1,phase,motion,time,returned>.96));
    if(q>.5)oval(...finger,2.8*body,2.8*body,'#d6eee6','#37565b',.84*body);
    if(raised>.35){
      g.save();g.globalAlpha*=ease((raised-.35)/.65);
      oval(...tip,3.2*body,2.9*body,'#f5d297','#403b31',.9*body);
      oval(tip[0]-body,tip[1]-.7*body,1.7*body,1.5*body,'#fff2cc');
      g.restore();
    }
  }
  // Contact produces little eddies instead of a line to trace. The only
  // lasting path is the one Mom plays back on the glass.
  function discovery(t,quiet){
    // Let a still mouse or palm continue the same first gesture when it
    // moves again. The return to the shop still closes it on schedule.
    if(s.echo&&s.drag?.hover&&t-s.lastMove>.72)stopMotion();
    if(s.handStart!==null&&s.echo?.done&&t-s.handStart>=5.4)s.device?.stop();
    if(s.fishAt===null&&t>=4.6)s.fishAt=4.6;
    if(s.fishAt===null)return 0;
    // The child's turn has a definite end, including when the pointer never
    // rests. The drum keeps moving while the phrase passes into Mom's hands.
    s.opened=quiet?1:ease((t-s.fishAt)/1.48);
    const due=s.fishAt+1.38;
    if(t<due)return 0;
    s.revealAt??=due;
    if(callAt===Infinity&&t>=max(6.4,due+4.08,s.handUntil??0)){
      callAt=t;replyAt=t+1.62;stopMotion();s.device?.stop();
    }
    return quiet?1:ease((t-due)/.83);
  }
  function draw(W,H,t,dt){
    if(!s)return;
    if(s.camState==='loading'&&!s.ready&&t-s.setupBegan<=6)s.heldTime+=max(0,t-s.heldTime-s.t);
    t-=s.heldTime;
    const elapsed=max(0,t-s.t);
    dt=limit(dt??elapsed,0,.1);s.t=t;s.W=W;s.H=H;
    const {quiet}=s.ctx,z=scale(W,H);
    const whale=discovery(t,quiet);
    answer(W,H);showWords();
    const e=s.echo;
    const duetLevel=!e||e.demo?0:e.done?1-ease((t-e.end)/2.2):quiet?1:ease((t-e.at)/1.4);
    // The drum has its own motor. Only Mom's hands and the musical reply
    // follow the slower phrase. Keep swimming through the rest at its end.
    const time=quiet?3:t;
    const cloth=s.cloth=quiet?Number(t>=callAt):ease((t-callAt+.1)/1.6);
    s.spin+=s.speed*dt;s.speed*=Math.exp(-dt*2.22);
    s.angle=quiet?-1.48:time*.58-1.65+s.spin;
    if(s.fishAt!==null)s.turnStart??=s.angle;
    const points=s.trail.filter(p=>t-p.t<1.15).map(p=>[p.x,p.y]);
    const alpha=quiet?0:limit((1.15-t+s.lastMove)/.83)*ease((t-(s.currentAt??-1))/.36);
    const C=camera(W,H),{cx,cy,k,r,q}=C;
    const flow=points.map(([x,y])=>({x:(x*W-cx)/q,y:(y*H-cy)/q,strength:alpha*.48}));
    const target=flow.at(-1),smooth=1-Math.exp(-dt*4.6);
    s.pull+=((target?limit(target.x/325,-1,1)*alpha:0)-s.pull)*smooth;
    s.lift+=((target?limit(target.y/320,-1,1)*alpha:0)-s.lift)*smooth;
    s.waves=s.waves.filter(p=>t-p.t<1.18);
    const age=t-max(s.waves.at(-1)?.t??-5,s.echo?.ping??-5),pulse=quiet?0:Math.exp(-age*3.2);
    // The feet, pavement and steel rim move as one as the camera pulls back.
    const dolly=paint=>at(cx,cy,r/C.R,()=>{g.translate(-cx,-cy);paint()});
    if(k)dolly(()=>shop(W,H,C));
    g.save();
    if(k){g.beginPath();g.arc(cx,cy,r,0,tau);g.clip()}
    g.save();g.translate(cx,cy);g.scale(q/z,q/z);g.translate(-.5*W,-.46*H);
    const ageFish=s.fishAt===null?-1:quiet?9:t-s.fishAt;
    const fold=s.revealAt===null?0:quiet?1:ease((t-s.revealAt-1.49)/2.17);
    window.into(0,W,H,time,5,0,0,0,pulse*(1-.96*duetLevel),flow,{open:s.opened,ageFish,fold,angle:s.angle,startAngle:s.turnStart,whale,duetLevel,cloth,still:quiet,accent:pulse,shoal:s.opened*.55*(1-.75*cloth),
      spin:quiet?0:s.spin,pull:quiet?0:s.pull,lift:quiet?0:s.lift,narrow:k>.5||W/z<830});
    g.restore();
    if(!k)glass(W,H,z,time);

    exchange(W,H,C);handMark(C);
    for(const p of s.waves){
      const age=t-p.t,rad=(quiet?42:12+age*139)*q;
      g.save();g.globalAlpha*=limit(1-age/1.18);
      oval(p.x*W,p.y*H,rad,rad*.79,null,'#dafff0',2.7*z);g.restore();
    }
    if(s.dirty)duet.childRest(s,C,W,H,restAtEnd());
    g.restore();
    if(k){
      if(k<.999)oval(cx,cy,r,r,null,'#f0eddd',max(1,6*z));
      dolly(()=>people(W,H,C,time));
    }
  }
  function leave(){
    if(!s)return;
    s.device?.close();
    s.ctx.sound.voice?.('stop');
    for(const [name,handler] of listeners)canvas.removeEventListener(name,handler);
    stopMotion();
    s.ctx.root.replaceChildren();s.ctx.root.hidden=true;s=null;
  }
  function pause(){if(s){s.device?.stop();stopMotion()}}
  window.Laundry={enter,draw,key,pause,leave};
})();
