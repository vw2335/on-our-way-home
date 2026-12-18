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
// A listening action points at a person or a real object in the street.
// The same press can travel from the child's ear to Mom, the signal and back.
function unready(){return s.requested&&!s.listen.done}
const requestName=f=>f.long?'oneHold':'twoSqueezes';
const requestLine=f=>f.long?'“One long squeeze when you’re ready.”':'“Two little squeezes when you’re ready.”';
const prompts={ear:'ear',mom1:'mom',light:'light',mom2:'mom',answer:'hand'};
const labels={ear:'Cover my ear',mom1:'Lean toward Mom to hear her',light:'Look at the pedestrian signal',
  mom2:'Turn back to listen to Mom',answer:'Squeeze Mom’s hand'};
const shortcuts={ear:'Space',mom1:'ArrowRight',light:'ArrowUp',mom2:'ArrowRight',answer:'Space'};
function next(phase){
  const f=s.listen;
  Object.assign(f,{phase,since:s.age,prompt:prompts[phase]||'',latched:false,over:0,away:0,active:false,locks:0,repeatAt:0});
  f.keys.clear();
  s.goal.hidden=!['ear','mom1','light','mom2'].includes(phase);
  if(!s.goal.hidden){
    s.goal.setAttribute('aria-label',labels[phase]);
    s.goal.setAttribute('aria-keyshortcuts',shortcuts[phase]+' Enter');
  }
  if(phase==='ear'){murmur('lookUp');f.repeatAt=s.age+3.7}
  if(phase==='light')f.round=1;
  if(phase==='mom2'){f.round=2;murmur(requestName(f));f.repeatAt=s.age+3.5}
  if(phase==='answer'){
    offer();f.round=2;
    s.hand.setAttribute('aria-label',f.long?'Give Mom one long squeeze':'Give Mom two little squeezes');
    s.road.setAttribute('aria-label','Walk side by side instead. Hold the crosswalk');
  }
  if(phase==='done'){
    f.done=true;f.ptr=null;f.talking=0;f.helping=false;f.clarity=0;
    s.goal.hidden=s.hand.hidden=true;s.road.style.cursor='n-resize';
    s.area.focus({preventScroll:true});resetInput();
    s.road.setAttribute('aria-label',s.green?'Cross the street at your pace':'Wait on the curb for green');
  }
}
function murmur(name){
  const f=s.listen;
  f.voiceStart=s.age;f.voiceEnd=s.age+({lookUp:.92,greenMan:1.47,oneHold:1.76,twoSqueezes:1.58}[name]||1.6);
  s.ctx.sound.focus?.(f.clarity,.38);
  s.ctx.sound.voice?.(name,true);
}
function area(name){
  if(!s.view)return null;
  const v=s.view,sz=name==='hand'?v.size:v[name+'Size'];
  return {x:v[name+'X'],y:v[name+'Y'],w:v[name+'Width']||sz,h:v[name+'Height']||sz};
}
function inside(name,pad=0){
  const f=s.listen,b=area(name);
  if(!b||f.ptr==null)return false;
  if(f.point==null)return f.pressed===name;
  return Math.abs(f.point.x-b.x)*innerWidth/100<=b.w/2+pad&&Math.abs(f.point.y-b.y)*innerHeight/100<=b.h/2+pad;
}
function position(target,name){
  const b=area(name);if(!b)return;
  target.style.left=b.x+'%';target.style.top=b.y+'%';
  target.style.width=b.w+'px';target.style.height=b.h+'px';
}
function onAim(e){
  if(!s||!unready()||s.ctx.isPaused())return;
  const f=s.listen;
  if(f.ptr!==e.pointerId)return;
  f.point=Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)?{x:100*e.clientX/innerWidth,y:100*e.clientY/innerHeight}:null;
  if(f.phase==='answer'&&!f.palmDown&&inside('hand')){f.palmDown=true;squeeze()}
}
function beginAim(e,name){
  const f=s.listen;
  if(f.ptr!=null||s.ctx.isPaused())return;
  f.ptr=e.pointerId;f.pressed=name;f.latched=false;f.palmDown=false;f.miss=false;
  onAim(e);
  if(f.phase==='answer'&&name==='hand'&&!f.palmDown){f.palmDown=true;squeeze()}
  if(s.ctx.fullText&&name===f.prompt&&name!=='hand')f.latched=true;
}
function releaseAim(e){
  if(!s)return;
  const f=s.listen;
  if(f.ptr===e.pointerId){f.ptr=null;f.palmDown=false;f.point=null;f.pressed=null}
}
function clearAim(){
  if(!s)return;
  const f=s.listen;
  f.ptr=null;f.point=null;f.keys.clear();f.latched=false;f.palmDown=false;
}
function activateAim(){
  if(!s||!unready()||s.ctx.isPaused())return;
  const f=s.listen;
  if(f.phase==='answer'){
    if(f.long)f.latched=true;
    squeeze();
  }else if(f.prompt){f.latched=true;f.helped=true}
}
function listenKey(code){
  const f=s.listen;
  if(code==='Enter'){activateAim();return true}
  if(!['Space','ArrowRight','ArrowUp','KeyW','KeyD'].includes(code))return false;
  if(f.keys.has(code))return true;
  f.keys.add(code);
  if(f.phase==='answer'&&code==='Space')squeeze();
  else if(s.ctx.fullText&&shortcuts[f.phase]===code)f.latched=true;
  return true;
}
function squeeze(){
  if(s.listen.phase!=='answer'||s.ctx.isPaused())return;
  const f=s.listen;
  if(s.age-f.lastTap<.135)return;
  f.lastTap=s.age;f.taps++;s.pulseAt=s.age;
  const hz=s.ctx.memory.melody?.[(f.taps-1)%2]||([392,493.88][(f.taps-1)%2]);
  s.ctx.sound.musicalTone?.(hz,0,.84,.12,'glass');
  if(!f.long&&f.taps>=2)takeHand();
}
function hear(dt){
  const f=s.listen,a=s.age,sound=s.ctx.sound;
  if(f.phase==='start'){
    if(a-s.requestAt>=1.0)next('ear');return;
  }
  const phase=f.phase,age=a-f.since,calm=s.ctx.fullText;
  const here=inside(f.prompt,f.active?10:2);
  const toward=f.keys.has('ArrowRight')||f.keys.has('KeyD'),up=f.keys.has('ArrowUp')||f.keys.has('KeyW');
  const active=f.latched||here||(phase==='light'?up:phase==='mom1'||phase==='mom2'?toward:f.keys.has('Space'));
  f.active=active;
  if(active)f.away=0;else f.away+=dt;
  const before=f.over;
  // A momentary slip when the child turns does not lose the phrase.
  if(active)f.over+=dt;
  else if(f.away>.2&&phase!=='light'&&phase!=='answer'&&f.over>0){
    if(f.over>.28){
      f.lost++;f.recover=a;f.voiceEnd=a;
    }
    f.over=0;
  }
  if(phase==='ear'){
    f.lift=limit(f.over/.5);
    if(f.over>=.58){f.lift=1;next('mom1')}
  }else if(phase==='mom1'||phase==='mom2'){
    const first=phase==='mom1',at=f.over;
    f.helping=active&&(calm||f.lost>=2||age>8.5);
    if(f.helping)f.helped=true;
    const lead=f.helping?.22:.4;
    if(!f.locks&&active&&at>=lead){
      f.locks=1;
      murmur(first&&!f.part?'lookUp':first?'greenMan':requestName(f));
    }
    if(f.locks&&active&&a>=f.voiceEnd+.06){
      if(first&&!f.part){
        f.part=1;f.over=0;f.locks=0;
      }else{
        f.locks=0;
        next(first?'light':'answer');
      }
    }
    if(!active&&f.away>.2&&before>0&&f.over===0)f.locks=0;
  }else if(phase==='light'){
    // Checking red is useful, but only seeing green opens the next exchange.
    if(!active&&f.away>.2)f.over=0;
    f.greenSeen=s.green&&active?f.greenSeen+dt:0;
    if(f.greenSeen>=.64)next('mom2');
  }else if(phase==='answer'){
    const other=up||f.ptr!=null&&!f.palmDown&&!here&&f.pressed==='street'&&f.point&&
      Math.abs(f.point.x-50)<20&&f.point.y<55;
    f.side=other?f.side+dt:0;
    if(!active&&f.away>.12)f.over=0;
    if(f.long&&f.over>=1.04)takeHand();
    else if(f.side>1.02){s.offered=false;next('done');s.ctx.sound.voice?.('beside')}
  }
  if((phase==='ear'||phase==='mom1'||phase==='mom2')&&!active&&a>=f.repeatAt&&age>3.8&&age<12&&f.voiceEnd<a-.8){
    murmur(phase==='mom2'?requestName(f):f.part?'greenMan':'lookUp');f.repeatAt=a+4.2;
  }
  const focusing=(phase==='mom1'||phase==='mom2')&&active;
  const value=phase==='answer'?.96:focusing?1:phase==='ear'?.035+.18*f.lift:.18;
  f.clarity+=(value-f.clarity)*(1-Math.exp(-dt*(focusing?10:7)));
  sound.focus?.(f.clarity,.38);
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
     <button class="cr-goal" hidden></button>
     <button class="cr-hand" hidden aria-label="Take Mom’s hand" aria-keyshortcuts="Space Enter"></button>
     <div class="cr-bottom">
       <div class="cr-caption" role="status" aria-atomic="true"></div>
       <div class="cr-hint"></div>
       <button class="paper cr-leave" hidden>Walk on</button>
     </div>
   </div>`;
  const el=n=>root.querySelector('.cr-'+n);
  const listen={phase:'start',prompt:'',round:0,done:false,keys:new Set(),long:ctx.memory.trail?.length>1,
    helped:false,lost:0,clarity:0,voiceStart:-10,voiceEnd:-10,part:0,lift:0,toward:0,up:0,greenSeen:0,talking:0,
    lastTap:-10,taps:0,side:0,ptr:null,over:0,away:0,recover:-10};
  s={ctx,listen,age:0,seed,cycle:0,day:score(seed),at:0,green:false,progress:0,motion:0,phase:0,
    approach:0,requested:false,curbAt:null,call:el('call'),goal:el('goal'),held:new Set(),touch:null,auto:false,offered:false,joined:false,join:0,reach:0,turn:0,
    root,area:el('area'),road:el('road'),hand:el('hand'),words:el('caption'),hint:el('hint'),
    exit:el('leave'),pausedOnRoad:false,cover:0,joinedAt:-10,offeredAt:-10,brakeAt:-10,
    lastMove:-10,early:-10,pulseAt:-10,nextBeat:0,nextMix:0,pulse:0,controller:new AbortController(),
    mobile:matchMedia('(pointer:coarse), (max-width:680px)')};
  const opt={signal:s.controller.signal};
  s.area.focus({preventScroll:true});
  for(const target of [s.road,s.goal,s.hand]){
    target.onpointerdown=e=>{
      if(!s||!e.isPrimary||e.button!==0||ctx.isPaused())return;
      e.preventDefault();
      // Capture on the street, so the same finger can slide between actors.
      s.road.setPointerCapture(e.pointerId);
      if(unready()){
        beginAim(e,target===s.road?'street':s.listen.prompt);return;
      }
      if(target!==s.road||s.end!=null)return;
      if(s.approach>=1&&!s.green){s.early=s.age;s.redTouch=e.pointerId;return}
      s.touch=e.pointerId;
    };
    target.onpointermove=onAim;
    target.onpointerup=target.onpointercancel=target.onlostpointercapture=e=>{
      if(!s)return;
      releaseAim(e);
      if(s.touch===e.pointerId)s.touch=null;
      if(s.redTouch===e.pointerId)s.redTouch=null;
    };
    target.onclick=e=>{
      if(e.detail||!s||ctx.isPaused())return;
      if(unready()){if(target!==s.road)activateAim();return}
      if(target===s.road)toggle();
    };
  }
  s.call.onclick=requestLight;s.exit.onclick=finish;
  addEventListener('keyup',e=>{
    if(!s)return;
    s.held.delete(e.code);s.listen.keys.delete(e.code);
    if(e.code===s.redKey)s.redKey=null;
  },opt);
  const release=()=>{resetInput();clearAim()};
  addEventListener('blur',release,opt);
  document.addEventListener('visibilitychange',release,opt);
  document.addEventListener('focusin',e=>{if(e.target.closest('dialog'))release()},opt);
  caption();
}
function requestLight(){
  if(!s||s.ctx.isPaused()||s.approach<1||s.requested)return;
  s.requested=true;s.at=s.age;s.requestAt=s.age;
  s.call.hidden=true;s.area.focus({preventScroll:true});resetInput();
  s.road.setAttribute('aria-label','Listen at the curb');
  s.road.style.cursor='default';
  s.ctx.sound.note(0,true);
}
function toggle(){
  if(s.approach>=1&&!s.green){s.early=s.age;return}
  s.auto=!s.auto;
}
function offer(){
  if(s.offered)return;
  s.offered=true;s.offeredAt=s.age;s.hand.hidden=false;
}
function takeHand(){
  if(!s||s.ctx.isPaused()||!s.offered||s.joined||s.end!=null)return;
  s.joined=true;s.joinedAt=s.age;s.hand.hidden=true;
  next('done');s.ctx.sound.voice?.('steps');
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
    cues:s.ctx.fullText,lateStart:s.lateStart,lostVoice:s.listen.lost,listenHelp:s.listen.helped,heard:s.listen.round,
    answer:!s.joined?'beside':s.listen.long?'long':'twice'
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
  if(unready()){hear(dt);return}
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
    s.pausedOnRoad=true;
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
  const mobile=s.mobile.matches,t=s.age-s.at,red=!s.green,quiet=s.ctx.fullText;
  const f=s.listen,time=s.age-f.since,walk=mobile?'Hold the crosswalk to walk.':'Hold → to cross.';
  const cue=(words,key)=>mobile?words:words+'  ·  '+key;
  if(s.end!=null){
    line=s.cycle?'We crossed when I was ready.':s.pausedOnRoad?'When I stopped, Mom stopped too.':
      s.joined?'I felt our steps together.':'Mom matched my steps all the way across.';
  }else if(s.approach<1){
    line='I can hear the cars from here.';
    hint=mobile?'Hold the pavement to walk closer.':'Hold → to reach the curb.';
  }else if(!s.requested){
    line='I can ask for the next green.';
    hint=mobile?'Tap the yellow button.':'Press the yellow button or Space.';
  }else if(f.phase==='start'){
    line='Mom’s saying something.';
  }else if(f.phase==='ear'){
    line=f.active?'That’s a little quieter.':'I hear the cars louder than Mom.';
    hint=cue('Press and hold my ear to quiet the cars.','Space');
  }else if(f.phase==='mom1'){
    if(f.active&&!f.locks&&!quiet){
      line=f.part?'“Look up with me…”':'Her voice is getting clearer.';
      hint='Stay close to hear the rest.';
    }else if(f.active||quiet){
      mom=true;
      line=f.part?'“Is the little man green?”':'“Look up with me.”';
      hint=f.latched?'':'Stay close to hear the rest.';
    }else{
      line=s.age-f.recover<2.4?'I missed the last part.':f.part?'“Look up with me. Is the …”':'Now I can hear her a little.';
      hint=cue(mobile?'Keep a finger on Mom to listen.':'Press and hold Mom to listen.','→');
    }
  }else if(f.phase==='light'){
    line=f.active?(s.green?'There he is!':'He’s still red. I can wait.'):'“Is the little man green?”';
    mom=!f.active;
    hint=cue(s.green?'Press and hold the green figure.':'Hold the crossing light until green.','↑');
  }else if(f.phase==='mom2'){
    line=f.active&&!f.locks&&!quiet?'I’m listening.':f.active||quiet?requestLine(f):f.since<s.at&&!s.green?'The light changed before I was ready.':'Mom’s saying something else.';
    mom=f.active||quiet;
    hint=f.active?'Keep listening.':cue(mobile?'Rest your finger on Mom again.':'Press and hold Mom again.','→');
  }else if(f.phase==='answer'){
    line=requestLine(f);mom=true;
    if(f.long&&f.active)hint='Hold a little longer.';
    else if(!f.long&&f.taps===1)hint='One more squeeze.';
    else if(time>5.5&&time%10>5.5)hint=mobile?'Or hold the stripes to walk beside her.':'Or hold ↑ to walk beside her.';
    else hint=cue(f.long?'Hold Mom’s hand.':'Tap Mom’s hand twice.',f.long?'Hold Space':'Space twice');
  }else if(s.joined&&s.age-s.joinedAt<1.85){
    line='“One step at a time.”';mom=true;hint=s.green?walk:'Wait for green.';
  }else if(red){
    if(s.cycle&&t<2.9){line='“We can wait for the next light.”';mom=true}
    else line=s.joined?'I can feel Mom’s hand.':'She waits with me.';
    hint=quiet?'Red · Cars passing':'Wait for green.';
  }else if(!s.progress){
    line=s.joined?'We can go when I’m ready.':s.cycle?'Another green. Mom is still here.':'We can walk side by side.';
    hint=walk;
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
  const f=s.listen,hearing=unready(),listening=f.phase==='mom1'||f.phase==='mom2';
  const blendTo=(x,y,sec)=>q?y:x+limit(y-x,-dt/sec,dt/sec);
  f.toward=blendTo(f.toward,(listening&&f.active)||f.phase==='answer'?1:0,.46);
  f.up=blendTo(f.up,f.phase==='light'&&f.active?1:0,.38);
  f.talking=age<f.voiceEnd?(q?.8:.61+.33*Math.sin((age-f.voiceStart)*17)):0;
  s.cover=blendTo(s.cover,hearing?f.lift:0,.39);
  s.nearMom=blend(s.nearMom||0,f.helping&&listening||f.phase==='answer'&&f.helped,.7);
  s.turn=blend(s.turn,hearing||s.offered&&!s.joined,.43);
  if(f.phase==='answer'){
    s.pulse=f.active&&f.long?.55+.42*limit(f.over):Math.exp(-4.6*(age-s.pulseAt));
  }
  const street=limit((green?.37:.34)+.48*brake+(hearing?.23:0))*(.4+.6*s.approach);
  const level=(s.end!=null?.1:street)*(1-.51*s.cover)*(1-.41*f.clarity);
  if(age>=s.nextMix){
    ctx.streetSound(level);
    const room=hearing?(.96-.77*f.clarity)*(day.rush==='voices'?1.08:.96):level;
    ctx.sound.intersection?.(room,s.join,green?0:(pass(car2)-pass(car1))*(1-.77*s.cover));
    s.nextMix=age+.052;
  }
  const view=s.view=stops.corner(W,H,q?0:age,{...s,level,brake,car1,car2,q,redPhase});
  if(!s.call.hidden)position(s.call,'call');
  if(!s.goal.hidden)position(s.goal,f.prompt);
  if(!s.hand.hidden)position(s.hand,'hand');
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
