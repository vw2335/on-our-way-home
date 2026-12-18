// The street has its own timing. The child's first step always belongs to the player.
(() => {
'use strict';
const {limit,ease,rng}=Ink;
const walkKeys=new Set(['ArrowRight','ArrowUp','KeyD','KeyW']);
let s;
function score(seed,cycle=0){
  const random=rng(Math.imul((seed^0xa155d41)>>>0,0x9e3779b1) ^ Math.imul(cycle+1,0x85ebca6b));
  return { red:(cycle?6.4:8.8)+random()*1.1, green:15+random()*2,
    rush:random()>.5?'brakes':'voices', late:.47+random()*.7, 
    colour:random()>.5?'#ab4536':'#c45c37' };
}
// Two listening turns, with the signal still running. Ink is the child's
// attention. The moving ring is Mom's voice in the stream of other voices.
function unready(){return s.requested&&!s.listen.done}
function openTurn(round){
  const f=s.listen;
  Object.assign(f,{round,start:s.age,phase:'follow',fill:0,contact:false,assist:0,armed:false,
    replay:s.age+3.22,lastSpoken:s.age,repeats:0,pointer:null,keys:new Set(),x:round===1?-.61:.61,
    center:round===1?.62:-.62,helping:false,hasFound:false,source:'',mouseAt:null});
  resetInput();
  s.road.setAttribute('aria-label','Listen for Mom. Move left or right to keep the white dot in the gold ring.');
  s.road.style.cursor='ew-resize';
  s.ctx.sound.focus?.(0,f.center);
  s.ctx.sound.voice?.(round===1?'listenLight':'ready',true);
}
function placeDot(e){
  const f=s.listen;
  if(f.phase!=='follow'||!f.span||s.ctx.isPaused()||e.isPrimary===false)return;
  if(e.type==='pointermove'&&e.pointerType==='touch'&&f.pointer!==e.pointerId)return;
  if(!Number.isFinite(e.clientX))return;
  if(f.mouseAt==null||Math.abs(e.clientX-f.mouseAt)>1.2)f.movedAt=s.age;
  f.x=limit((e.clientX/innerWidth-.5)*f.width/f.span,-1,1);
  f.armed=true;f.source=e.pointerType==='touch'?'touch':'mouse';
  f.mouseAt=e.clientX;
}
function freeDot(){
  if(!s?.listen)return;
  const f=s.listen;
  f.keys?.clear();f.pointer=null;f.armed=false;f.contact=false;f.assist=0;
}
function listenKey(code){
  if(!['ArrowRight','ArrowLeft','ArrowUp','KeyA','KeyD','KeyW','Enter','Space'].includes(code))return false;
  const f=s.listen;
  if(f.phase==='follow'){
    f.keys.add(code);f.source='keyboard';
    if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code))f.armed=true;
  }
  return true;
}
function hear(dt,W,H){
  const f=s.listen,{sound,quiet,fullText}=s.ctx,age=s.age;
  const calm=quiet||fullText;
  f.width=W;f.span=Math.min(W*.397,H*.424);f.radius=Math.min(.178,Math.max(.11,37/f.span));
  if(f.done||!s.requested)return;
  if(f.phase==='start'&&age-s.requestAt>=1.75)openTurn(1);
  if(f.phase==='between'&&s.green&&age-s.at>.52)openTurn(2);
  if(f.phase==='clear'){
    f.clarity=1;
    if(age-f.solved<(f.round===1?2.33:2.46))return;
    if(f.round===1){f.phase='between';f.clarity=.32;return}
    f.phase='done';f.done=true;f.clarity=0;
    s.road.style.cursor='n-resize';
    resetInput();
    if(s.joined){s.joinedAt=age;s.ctx.sound.voice?.('steps')}
    s.road.setAttribute('aria-label',s.green?'Cross the street at your pace':'Wait on the curb for green');
    return;
  }
  if(f.phase!=='follow')return;
  const during=age-f.start,easy=fullText||during>9.5;
  const direction=+(f.keys.has('ArrowRight')||f.keys.has('KeyD'))-+(f.keys.has('ArrowLeft')||f.keys.has('KeyA'));
  const support=f.keys.has('Space')||f.keys.has('Enter')||(easy&&f.pointer!=null&&(f.helping||!f.contact)&&age-(f.movedAt??age)>.75);
  f.assist=support?f.assist+dt:0;
  f.helping=f.assist>.38;
  if(direction)f.x=limit(f.x+direction*dt*1.08,-1,1);
  // The next syllable advances when the previous one is audible. With no
  // contact it only wavers locally, so a missed syllable never runs away.
  const step=f.round===1?-1:1;
  const drift=calm?0:Math.sin(during*2.36+s.seed%41)*.048+
    (f.round===2?.072*Math.sin(5.43*during+1):.02*Math.cos(4.1*during));
  f.center=step*(-.62+(calm?0:1.24*f.fill))+drift;
  if(f.helping){
    f.x+=(f.center-f.x)*(1-Math.exp(-dt*9));f.armed=true;
    f.helped=true;
  }
  const dx=Math.abs(f.x-f.center);
  const radius=f.radius*(easy?1.22:1);
  const inside=f.armed&&dx<=radius;
  if(!inside&&f.contact&&age-f.contactAt>.12)f.lost++;
  if(inside&&!f.contact)f.contactAt=age;
  f.contact=inside;
  if(inside){
    f.hasFound=true;
    f.fill=limit(f.fill+dt/(f.round===1?2.32:2.78)*(f.helping?.77:1));
  }
  const wanted=inside?.49+.43*f.fill:f.armed?.27*limit(1-dx/.55):0;
  f.clarity+=(wanted-f.clarity)*(1-Math.exp(-dt*7.5));
  sound.focus?.(f.clarity,f.center);
  if(f.fill>=1){
    f.phase='clear';f.clarity=1;f.solved=age;f.armed=false;
    f.keys.clear();f.pointer=null;f.helping=false;
    if(f.round===2)offer();
    sound.focus?.(1,0);sound.voice?.(f.round===1?'listenLight':'ready');
    s.road.setAttribute('aria-label',f.round===1?'Watch the light with me':'When you’re ready, squeeze my hand');
    resetInput();
  }else if((age>=f.replay&&f.repeats<3&&f.fill<.68)||
           (inside&&age-f.lastSpoken>2.65&&age-f.contactAt<.26&&f.fill<.32)){
    sound.voice?.(f.round===1?'listenLight':'ready',true);
    f.replay=age+4.55;f.lastSpoken=age;f.repeats++;
  }
}
function drawListening(W,H){
  const f=s.listen;
  if(f.phase!=='follow'&&f.phase!=='clear')return;
  const {g,oval,line,at}=Ink;
  const {sin,cos,PI,min,max}=Math, on=f.phase==='follow';
  const calm=s.ctx.quiet||s.ctx.fullText,t=calm?0:s.age;
  const a=calm?(on?1:0):on?ease((s.age-f.start)/.34):1-ease((s.age-f.solved-.02)/.6);
  if(a<=0)return;
  const span=f.span,rad=span*f.radius;
  const y=H*(W/H<.8?.737:.775);
  const navy='#152737',cream='#fff5d4',gold='#ffc559';
  // A little line of sound printed across the paving, in the same colors
  // and with the same paired brush strokes as the trails in the washer.
  const wave=u=>rad*(.11*sin(7*u+t*1.5)+.072*cos(3.7*u-t*1.9));
  at(W/2,y,1,()=>{
    g.save();g.globalAlpha*=a;
    for(let j=0;j<3;j++){
      g.beginPath();
      for(let k=0;k<=120;k++){
        const u=k/60-1;
        const frag=Math.pow(1-Math.abs(u),.36)*sin(35*u+t*(j+1))*sin(8*u+j+t*1.2);
        g.lineTo(span*u,wave(u)+frag*rad*(.29+.09*j));
      }
      g.strokeStyle=[navy,'#f4d9ab9b',gold][j];g.lineWidth=j===0?4.4:j===1?1.4:1.95;g.stroke();
    }
    for(let i=-22;i<=22;i++){
      const u=i/22,x=span*u;
      const h=(.097+.38*(1-Math.abs(u))*Math.abs(sin(12*u+1.6*t)*cos(7*u-t)))*rad;
      line(x,wave(u)-h,x,wave(u)+h,Math.abs(u-f.center)<.19?gold:navy,1.7);
    }
    const x=f.center*span,Y=wave(f.center),r=rad*((s.age-f.start>9.5||s.ctx.fullText)?1.22:1);
    oval(x,Y,r+2.4,r+2.4,navy);
    oval(x,Y,r-2,r-2,f.contact?'#765032':'#26394a',gold,3);
    if(!f.contact)for(let i=0;i<4;i++){
      const v=i*PI/2+.31,amp=r*(1.25+.075*sin(t*4.2));
      line(x+cos(v)*amp,Y+sin(v)*amp,x+cos(v)*(amp+r*.13),Y+sin(v)*(amp+r*.13),gold,2.6);
    }
    if(f.fill>0){
      g.beginPath();g.arc(x,Y,r-7,-PI/2,-PI/2+PI*2*f.fill);g.lineWidth=4.6;g.strokeStyle=cream;g.stroke();
    }
    const X=f.x*span,D=wave(f.x);
    oval(X,D,rad*.315,rad*.31,cream,navy,2.4);
    if(!f.hasFound&&!calm){
      const d=X<x?1:-1,start=X+d*rad*(.81+.11*sin(t*3));
      line(start,D-rad*.13,start+d*rad*.16,D,cream,2.6);line(start,D+rad*.13,start+d*rad*.16,D,cream,2.6);
    }
    g.restore();
  });
}
function resetInput(){
  if(!s)return;
  s.held.clear();s.touch=null;s.auto=false;
}
function enter(ctx){
  leave();
  const {root,seed}=ctx;
  root.hidden=false;
  root.innerHTML=`
   <div class="cr-area" tabindex="-1" role="group" aria-label="A pedestrian crossing">
     <button class="cr-road" aria-label="Hold to walk to the curb"></button>
     <button class="cr-call" hidden aria-label="Press the yellow crossing button" aria-keyshortcuts="Space Enter"></button>
     <button class="cr-hand" hidden aria-label="Take Mom’s hand" aria-keyshortcuts="Space"></button>
     <div class="cr-bottom">
       <div class="cr-caption" role="status" aria-atomic="true"></div>
       <div class="cr-hint"></div>
       <button class="paper cr-leave" hidden>Walk on</button>
     </div>
   </div>`;
  const el=n=>root.querySelector('.cr-'+n);
  s={ctx,listen:{phase:'start',round:0,done:false,helped:false,lost:0,clarity:0},age:0,seed,cycle:0,day:score(seed),at:0,green:false,progress:0,motion:0,phase:0,
    approach:0,requested:false,curbAt:null,call:el('call'),held:new Set(),touch:null,auto:false,offered:false,joined:false,join:0,reach:0,turn:0,
    root,area:el('area'),road:el('road'),hand:el('hand'),words:el('caption'),hint:el('hint'),
    exit:el('leave'),pausedOnRoad:false,cover:0,joinedAt:-10,offeredAt:-10,brakeAt:-10,
    lastMove:-10,early:-10,pulseAt:-10,nextBeat:0,nextMix:0,pulse:0,controller:new AbortController(),
    mobile:matchMedia('(pointer:coarse), (max-width:680px)')};
  const opt={signal:s.controller.signal};
  s.area.focus({preventScroll:true});
  s.road.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||ctx.isPaused())return;
    e.preventDefault();s.road.setPointerCapture(e.pointerId);
    if(unready()){
      if(s.listen.phase==='follow'){s.listen.pointer=e.pointerId;placeDot(e)}
      return;
    }
    if(s.approach>=1&&!s.green){s.early=s.age;s.redTouch=e.pointerId;return}
    s.touch=e.pointerId;
  };
  s.road.onpointermove=placeDot;
  s.road.onpointerleave=e=>{if(s&&s.listen.pointer==null&&s.listen.source==='mouse')s.listen.armed=false};
  s.road.onpointerup=s.road.onpointercancel=s.road.onlostpointercapture=e=>{
    if(s?.listen.pointer===e.pointerId){
      s.listen.pointer=null;
      if(e.pointerType!=='mouse')s.listen.armed=false;
    }
    if(s&&s.touch===e.pointerId)s.touch=null;
    if(s&&s.redTouch===e.pointerId)s.redTouch=null;
  };
  s.road.onclick=e=>{if(!e.detail&&s&&!ctx.isPaused()){
    if(unready()){if(s.listen.phase==='follow')s.listen.keys.add('Space');return}
    toggle()
  }};
  s.call.onclick=requestLight;
  s.hand.onclick=takeHand;
  s.exit.onclick=finish;
  addEventListener('keyup',e=>{
    s?.held.delete(e.code);s?.listen.keys?.delete(e.code);
    if(s&&e.code===s.redKey)s.redKey=null;
  },opt);
  const release=()=>{resetInput();freeDot()};
  addEventListener('blur',release,opt);
  document.addEventListener('visibilitychange',release,opt);
  document.addEventListener('focusin',e=>{if(e.target.closest('dialog'))release()},opt);
  caption();
}
function requestLight(){
  if(!s||s.ctx.isPaused()||s.approach<1||s.requested)return;
  s.requested=true;s.at=s.age;s.requestAt=s.age;
  s.call.hidden=true;s.area.focus({preventScroll:true});resetInput();
  s.road.setAttribute('aria-label','Wait for the crossing light');
  s.ctx.sound.note(0,true);
}
function toggle(){
  if(s.approach>=1&&!s.green){s.early=s.age;return}
  s.auto=!s.auto;
}
function offer(){
  if(s.offered)return;
  s.offered=true;s.offeredAt=s.age;
  s.hand.hidden=false;

}
function takeHand(){
  if(!s||s.ctx.isPaused()||!s.offered||s.joined||s.end!=null)return;
  s.joined=true;s.joinedAt=s.age;s.hand.hidden=true;
  s.area.focus({preventScroll:true});
  if(!unready())s.ctx.sound.voice?.('steps');
  s.beats=s.ctx.memory.shared&&s.ctx.memory.beats?.length?s.ctx.memory.beats.slice():[0,.52];
  s.nextBeat=0;
}
function key(code){
  if(!s||s.ctx.isPaused())return false;
  if(s.end!=null){
    if(!s.exit.hidden&&(walkKeys.has(code)||code==='Enter'||code==='Space'))finish();
    return true;
  }
  if((code==='Space'||code==='Enter')&&s.approach===1&&!s.requested){requestLight();return true}
  if(code==='Space'&&!s.joined&&s.offered){takeHand();return true}
  if(unready())return listenKey(code);
  if(walkKeys.has(code)){
    if(s.approach>=1&&!s.green){s.early=s.age;s.redKey=code}
    else s.held.add(code);
    return true;
  }
  if(code==='Enter'){toggle();return true}
  if(code==='Space')return true;
  return false;
}
function finish(){
  if(!s||s.end==null||s.exit.hidden||s.ctx.isPaused())return;
  s.ctx.memory.crossing={
    mode:s.joined?'hand':'beside',waited:s.cycle,paused:s.pausedOnRoad,noise:s.day.rush,
    sharedBeat:!!(s.joined&&s.ctx.memory.shared&&s.ctx.memory.beats?.length),reached:true,
    cues:s.ctx.fullText,lateStart:s.lateStart,lostVoice:s.listen.lost,listenHelp:s.listen.helped,heard:s.listen.round
  };
  s.ctx.done();
}
function signal(){
  const t=s.age-s.at;
  if(!s.requested||s.progress>0)return; // Keep vehicles stopped until everyone is on the pavement.
  if(!s.green&&t>=s.day.red){
    s.green=true;s.at=s.age;if(!unready())s.road.setAttribute('aria-label','Cross the street at your pace');
    s.ctx.sound.signal?.();s.early=-10;
    if(!unready()&&s.age-s.joinedAt>1.9)s.ctx.sound.voice?.('green');
    resetInput();
  }else if(s.green&&t>=s.day.green){
    s.green=false;s.at=s.age;s.cycle++;
    s.day=score(s.seed,s.cycle);
    resetInput();if(!unready()){
      s.road.setAttribute('aria-label','Wait on the curb for green');
      if(s.age-s.joinedAt>1.9)s.ctx.sound.voice?.('wait');
    }
  }
}
function update(dt,W,H){
  if(s.end!=null){s.exit.hidden=s.age-s.end<1.25;s.motion=0;s.pulse=0;return}
  signal();
  const t=s.age-s.at,day=s.day;
  if(unready()){hear(dt,W,H);return}
  const active=!!(s.touch!=null||s.held.size||s.auto);
  if(s.approach<1){
    s.motion+=(Number(active)-s.motion)*(1-Math.exp(-13*dt));
    if(active){
      const was=s.approach,step=Math.floor(s.phase/Math.PI);
      s.approach=limit(was+dt/2.65);s.phase+=(s.approach-was)*Math.PI*5;
      if(Math.floor(s.phase/Math.PI)!==step)s.ctx.sound.step(false);
      if(s.approach>=1){
        s.curbAt=s.age;s.call.hidden=false;s.motion=0;resetInput();
        s.road.setAttribute('aria-label','Find the yellow button beside me');
      }
    }
    return;
  }
  const move=s.green&&active;
  const was=s.progress;
  if(move){
    if(!was)s.lateStart=t>day.green*.6;
    s.progress=limit(s.progress+dt/6.5);
    s.lastMove=s.age;
    const step=Math.floor(s.phase/Math.PI);
    s.phase+=(s.progress-was)*Math.PI*10;
    if(Math.floor(s.phase/Math.PI)!==step)s.ctx.sound.step(false);
    if(s.progress>=1){
      s.end=s.age;s.road.hidden=s.hand.hidden=true;s.area.focus({preventScroll:true});
      resetInput();s.ctx.sound.voice?.('stop');
    }
  }
  if(!move&&was>0&&s.age-s.lastMove>.55){
    s.pausedOnRoad=true;offer();
  }
  s.motion+=(Number(!!move)-s.motion)*(1-Math.exp(-16*dt));
  if(s.joined&&s.nextBeat<s.beats.length&&s.age-s.joinedAt>=s.beats[s.nextBeat]+.35){
    const i=s.nextBeat++,hz=s.ctx.memory.melody?.[i];
    if(hz&&s.ctx.sound.musicalTone)s.ctx.sound.musicalTone(hz*.5,0,1.3,.161,'warm');
    else s.ctx.sound.note(i,true);
    s.pulseAt=s.age;
  }
  s.pulse=Math.exp(-4.9*(s.age-s.pulseAt));
}
function caption(){
  let line='',hint='',mom=false;
  const mobile=s.mobile.matches, t=s.age-s.at,red=!s.green,quiet=s.ctx.fullText;
  const walk=mobile?'Hold the crosswalk to cross.':'Hold → to cross.';
  const hand=mobile?'Tap Mom’s hand if you like.':'Space to take Mom’s hand.';
  if(s.end!=null){
    line=s.cycle?'We crossed when I was ready.':s.pausedOnRoad?'When I stopped, Mom stopped too.':
      s.joined?'I felt our steps together.':'Mom matched my steps all the way across.';
  }else if(s.approach<1){
    line='I can hear the cars from here.';
    hint=mobile?'Hold the pavement to walk closer.':'Hold → to reach the curb.';
  }else if(!s.requested){
    line='I can ask for the next green.';
    hint=mobile?'Tap the yellow button.':'Press the yellow button or Space.';
  }else if(unready()){
    const f=s.listen,typed=f.source==='keyboard';
    if(f.phase==='start'){
      line='Mom’s saying something.';hint='Listen…';
    }else if(f.phase==='between'){
      line='I’m watching for green.';hint='Wait for the crossing sound.';
    }else if(f.phase==='clear'){
      line=f.round===1?'“Watch the light with me.”':'“When you’re ready, squeeze my hand.”';mom=true;
    }else{
      const whole=f.round===1?'“Watch the light with me.”':'“When you’re ready, squeeze my hand.”';
      if(quiet){line=whole;mom=true}
      else if(f.fill>.48){line=f.round===1?'“Watch the … with me.”':'“When you’re ready … my hand.”';mom=true}
      else if(f.fill>.13){line=f.round===1?'“… the … me.”':'“… ready … hand.”';mom=true}
      else line=f.round===1?'All the voices run together.':s.green?'Green. I still can’t hear Mom.':'I missed the light. Mom’s still here.';
      if(f.helping)hint='Mom comes closer. Keep holding.';
      else if((s.age-f.start>9.5&&!f.contact&&(s.age-f.start-9.5)%7<4)||quiet)hint=mobile?'Hold still on the pavement for help.':'Hold Space to listen together.';
      else if(f.hasFound)hint=typed?'Follow the ring with ← →.':'Keep the white dot in the gold ring.';
      else hint=mobile?'Slide the white dot into the gold ring.':'Move the white dot into the gold ring.  ← →';
    }
  }else if(s.joined&&s.age-s.joinedAt<1.85){
    line='“One step at a time.”';mom=true;hint=s.green?walk:'Wait for green.';
  }else if(red){
    if(s.cycle&&t<2.9){line='“We can wait for the next light.”';mom=true}
    else if(s.joined)line='I can feel Mom’s hand through the noise.';
    else if(s.offered&&s.age-s.offeredAt<2.3){line='“When you’re ready, squeeze my hand.”';mom=true}
    else if(!s.cycle&&t<2.4)line='I’m listening for the crossing sound.';
    else line=s.day.rush==='brakes'?'The brakes are louder than Mom.':'Which voice is Mom’s?';
    hint=s.offered&&!s.joined?hand:quiet?'Red · Cars passing':'Wait for green.';
  }else if(!s.progress){
    if(s.joined)line='The light’s green. We can go when I’m ready.';
    else if(s.age-s.offeredAt<4.8)line='Mom’s hand is right here.';
    else line=s.cycle?'Another green. Mom is still here.':'I can hear Mom now.';
    hint=!s.joined?hand+'  '+walk:walk;
  }else if(s.age-s.lastMove>.55){
    line=s.joined?'Mom stops with me.':'Mom waits beside me.';hint=walk;
  }else if(s.progress<.83){
    line=s.joined?(s.ctx.memory.shared?'There’s our rhythm again.':'One step. Then another.'):'Mom walks beside me.';
    hint=mobile?'Lift to stop.':'Release → to stop.';
  }else line='Almost there.';
  if(s.green&&!s.progress&&(s.redKey||s.redTouch!=null))hint=mobile?'Lift, then hold the crosswalk.':'Release and hold → again to start.';
  if(quiet&&s.green&&s.end==null&&!unready())hint=hint?'Green · '+hint:'Green';
  if(s.words.textContent!==line)s.words.textContent=line;
  s.words.classList.toggle('mom',mom);
  if(s.hint.textContent!==hint)s.hint.textContent=hint;
}
function draw(W,H,age,dt){
  if(!s||s.ctx.isPaused())return;
  s.age=age;update(dt,W,H);
  const {green,day,progress:p,ctx}=s,q=ctx.quiet,t=age-s.at;
  const redPhase=green?1:s.requested?t/day.red:0;
  // Cars already in the intersection continue across when the button is pressed.
  const idle=(s.requested?s.requestAt:age)%7.4/7.4;
  const rolling=(offset,duration)=>(((idle+offset)%1)+(s.requested?t/7.4:0))/duration;
  const car1=green?1:s.cycle?(redPhase-.046)/.58:rolling(0,.68);
  const car2=green?1:s.cycle?(redPhase-.244)/.674:rolling(.56,.8);
  const pass=u=>Math.exp(-((u-.5)**2)/.036);
  const noiseAt=green?t-day.late:-10;
  const brake=green?Math.exp(-((noiseAt-.2)**2)/.43):Math.max(pass(car1),pass(car2));
  if(s.requested&&!green&&!s.cycle&&t>=2.4&&s.brakeAt<0){ctx.sound.brake?.(day.rush);s.brakeAt=age}
  const blend=(old,to,duration)=>q?Number(!!to):old+limit(+!!to-old,-dt/duration,dt/duration);
  s.reach=blend(s.reach,s.offered,.55);s.join=blend(s.join,s.joined,.48);
  const hearing=s.listen.phase==='follow',clear=s.listen.phase==='clear';
  const overlapping=hearing&&s.listen.clarity<.67;
  s.cover=blend(s.cover,overlapping&&!s.joined&&p<.95,.35);
  s.nearMom=blend(s.nearMom||0,s.listen.helping||clear&&s.listen.helped,.72);
  s.turn=blend(s.turn,(s.cover>.42||s.offered||hearing||clear)&&(!s.joined||s.age-s.lastMove>.42),.5);
  const room=hearing?(.94-.63*s.listen.clarity):clear?.145:1;
  const level=(s.end!=null ? .10 : (green ? .41 : .35)+.54*brake+(overlapping&&!green?.18:0))*(s.cycle>1 ? .68 : .4+.6*s.approach);
  if(age>=s.nextMix){
    ctx.streetSound(hearing?room:level*room);
    ctx.sound.intersection?.((hearing?room:level*room)*(day.rush==='voices'?1.16:.91),s.join,green?0:pass(car2)-pass(car1));
    s.nextMix=age+.06;
  }
  const view=stops.corner(W,H,q?0:age,{...s,level,brake,car1,car2,q,redPhase});
  drawListening(W,H);
  if(!s.call.hidden){
    s.call.style.left=view.callX+'%';s.call.style.top=view.callY+'%';
    s.call.style.width=s.call.style.height=view.callSize+'px';
  }
  if(!s.hand.hidden){
    s.hand.style.left=view.handX+'%';s.hand.style.top=view.handY+'%';
    s.hand.style.width=s.hand.style.height=view.size+'px';
  }
  caption();
}
function leave(){
  if(!s)return;
  const {ctx,root}=s;
  s.controller.abort();ctx.sound.voice?.('stop');ctx.sound.focus?.(0);ctx.streetSound(0);ctx.sound.intersection?.(0,0,0);
  root.replaceChildren();root.hidden=true;s=null;
}
window.Crossing={enter,leave,key,draw};
})();
