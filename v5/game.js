(() => {
'use strict';
const {canvas,g,box,line,oval,path,at,texture,ease,limit,dark,paper,tau}=Ink;
const {sin,cos,PI,abs,min,max}=Math,$=id=>document.getElementById(id);
const audio=window.ambient,touch=matchMedia('(pointer:coarse), (max-width:680px)');
const stopsOnWalk=[
  {x:1400,name:'Sunday Wash',scene:Laundry,root:$('seaUI'),hint:'That yellow sock keeps coming back.'},
  {x:2890,name:'The crossing',scene:Crossing,root:$('crossingUI'),hint:'The crossing. I need to watch the light.'},
  {x:4340,name:'Field Market',scene:Market,root:$('marketUI'),hint:'Just one thing on the list. Sunrise Oats.'}
];
const inkIcons=[
  '<circle cx="23" cy="23" r="20" fill="#19536a"/><path d="M13 9l12 2-2 13 9 2q6 7-2 10L13 32z" fill="#ffc453"/><path d="M14 13l10 2M13 16l10 2" stroke="#112f44"/>',
  '<circle cx="23" cy="23" r="20" fill="#ffcf7a" stroke="#172634" stroke-width="3"/><path d="M10 15l13 9 10-11M23 5v5m0 26v5M5 23h5m26 0h5" stroke="#172634" stroke-width="2.5" fill="none"/>',
  '<path d="M7 2h32v42H7z" stroke="#172634" fill="#fff2ce" stroke-width="2"/><circle cx="23" cy="24" r="11" fill="#febf43"/><path d="M8 24q15-6 30 3v16H8z" fill="#b2422c"/><path d="M8 35l30-6v14H8z" fill="#204558"/><path d="M13 8h20" stroke="#963e2c" stroke-width="3"/>'
];
const keys=new Map(),pad=[...document.querySelectorAll('#pad button')];
let W,H,G,scale,state='title',paused=false,muted=true,quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
let clock=0,cam=0,kid,mom,memory=Journey.read(),scene=null,age=0,arrival=0,lastAudio=0;
let fullText=false,firstWalk=true,watching=0,near=-1,enteredAt=0,postStop=-1,walkway=0,prevBeat=-1,homeTime=0;
const approach=(a,b,s,d)=>a+(b-a)*(1-Math.exp(-s*d));
function resize(){
  const zoom=min(devicePixelRatio||1,1.65,2300/innerWidth);
  canvas.width=Math.round(innerWidth*zoom);canvas.height=Math.round(innerHeight*zoom);
  scale=min(canvas.height/840,canvas.width/576);
  W=canvas.width/scale;H=canvas.height/scale;
  G=H-(touch.matches?min(247,H*.287):H*.215);
  if(H>1000)G=H*.73;
  if(state==='street')cam=kid.x-W*.34;
}
resize();addEventListener('resize',resize);
function resetKeys(){keys.clear();for(const b of pad)b.classList.remove('pressed')}
function controls(){
  const inPlay=state==='street'||state==='scene';
  $('title').hidden=state!=='title';$('ending').hidden=state!=='end';
  $('pad').hidden=state!=='street'||!touch.matches;
  $('words').hidden=state!=='street';
  $('places').hidden=!(state==='street'&&memory?.passed.some(Boolean));
  document.body.dataset.state=inPlay?'play':state;
  document.body.dataset.scene=scene?['laundry','crossing','market'][scene.id]:'';
  const name=state==='title'?'How to play':'Pause';
  $('about').setAttribute('aria-label',name);$('about').title=name;
  $('skip').hidden=!scene;$('reset').hidden=state==='title';
  $('back').textContent=state==='title'?'Got it':'Continue';
  $('continueWalk').hidden=state!=='title'||!memory||memory.home;
  document.documentElement.dataset.quiet=String(quiet);
}
touch.addEventListener('change',()=>{resize();controls()});
function say(text='',tip='',momText=false){
  if($('speech').textContent!==text)$('speech').textContent=text;
  if($('tip').textContent!==tip)$('tip').textContent=tip;
  $('speech').classList.toggle('mom',momText);
}
let heardOpening=false,soundChosen=false;
function playOpening(){
 if(heardOpening)return;
 heardOpening=true;
 audio.prewalk().then(ok=>{if(!ok)heardOpening=false});
}
function chooseSound(on){
 soundChosen=true;
 if(on&&state==='title')playOpening();
 syncSound(on);
}
function syncSound(on) {
  muted=!on;$('audioOn').checked=on;
  $('soundBtn').querySelector('use').setAttribute('href',on?'#sound':'#silent');
  const name=on?'Mute sound':state==='title'?'Listen to Mom and me':'Turn on sound';
  $('soundBtn').classList.toggle('listen',!on&&state==='title'&&!soundChosen);
  $('soundBtn').setAttribute('aria-label',name);$('soundBtn').title=name;
  audio.mute(muted);
  if(on&&!paused){audio.volume($('volume').valueAsNumber/100);audio.start()}
}
// The title illustration doubles as the listening surface. Tapping it
// never starts the walk or reverses a deliberate mute.
document.addEventListener('click',e=>{
  if(state!=='title'||paused||heardOpening||soundChosen||e.target.closest('button,dialog,header'))return;
  chooseSound(true);
});
function showDialog(id){
  if(paused)return;
  paused=true;resetKeys();audio.pause(true);$(id).showModal();
}
function resume(){paused=false;resetKeys();if(state!=='title'||!muted)audio.start()}
for(const id of ['pause','mapDialog','fork'])$(id).addEventListener('close',resume);
$('softer').onchange=e=>audio.soften(e.target.checked);
$('fullText').onchange=e=>{fullText=e.target.checked};
$('motion').checked=quiet;$('motion').onchange=e=>{quiet=e.target.checked;controls()};
// Pointer use of the toolbar should leave Space available to the story.
// Preserve native focus for people using Tab and keyboard activation.
document.querySelector('header').addEventListener('click',e=>{
  if(e.detail>0)e.target.closest('button')?.blur();
},true);
$('soundBtn').onclick=()=>chooseSound(muted);
$('audioOn').onchange=e=>chooseSound(e.target.checked);
$('volume').oninput=e=>{audio.volume(e.target.valueAsNumber/100);if(muted&&Number(e.target.value)>0)chooseSound(true)};
$('about').onclick=()=>showDialog('pause');
$('back').onclick=()=>$('pause').close();
$('skip').onclick=()=>{$('pause').close();leave(true)};
$('reset').onclick=()=>{$('pause').close();start(memory?.seed)};
$('closeMap').onclick=()=>$('mapDialog').close();
$('againHere').onclick=()=>{if(near>=0)enter(near)};
$('start').onclick=()=>start();
$('continueWalk').onclick=()=>{$('pause').close();start(memory.seed,true)};
$('places').onclick=openMap;
function chooseRoute(route){
  memory.route=route;memory.position=kid.x;
  Journey.save(memory);enteredAt=clock;walkway=0;
  $('fork').close();
}
$('toRiver').onclick=()=>chooseRoute('river');
$('toMarket').onclick=()=>chooseRoute('market');
$('fork').oncancel=e=>{
  // Esc steps back from the fork so the player can turn around.
  kid.x=2970;kid.v=0;cam=kid.x-W*.34;enteredAt=clock;
};
function openMap(){
  if(state!=='street'||!memory.passed.some(Boolean))return;
  const buttons=stopsOnWalk.map((o,i)=>{
    const btn=document.createElement('button');
    btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 46 46">'+inkIcons[i]+'</svg><span>'+o.name+'<small></small></span>';
    btn.querySelector('small').textContent=Journey.memoryLine(memory,i);
    btn.disabled=!memory.passed[i];
    btn.onclick=()=>{$('mapDialog').close();enter(i)};
    return btn;
  });
  $('landmarks').replaceChildren(...buttons);showDialog('mapDialog');
}
function start(seed,resuming=false){
  const first=state==='title';
  if(scene){scene.module.leave();scene=null}
  if(state==='end')Finale.leave();
  if(!resuming)memory=Journey.fresh(seed);
  firstWalk=!Journey.hasFinished();
  watching=0;resetKeys();state='street';age=0;near=-1;postStop=-1;walkway=0;prevBeat=-1;
  const x=limit(memory.position,55,5390);
  kid={x,y:0,vy:0,v:0,walk:0,dir:1,cycle:0};
  mom={x:x+(memory.passed[2]||memory.route?-112:memory.passed[0]?106:181),walk:0,cycle:2.8,dir:1,turn:0,still:0};
  if(first){
    if(!soundChosen&&!heardOpening&&!resuming)playOpening();
    syncSound(soundChosen?!muted:true);
  }
  cam=x-W*.34;enteredAt=clock;audio.start();lastAudio=0;
  $('againHere').hidden=true;controls();say();
  Journey.save(memory);
}
function enter(i){
  if(scene||state!=='street')return;
  if(!memory.passed[i]&&Math.abs(kid.x-stopsOnWalk[i].x)<230){memory.position=kid.x;Journey.save(memory)}
  const {root,scene:module}=stopsOnWalk[i];
  resetKeys();kid.v=0;kid.y=kid.vy=0;
  scene={id:i,module,root,draft:JSON.parse(JSON.stringify(memory))};
  const current=scene,m=scene.draft;
  state='scene';age=0;scene.instant=abs(kid.x-stopsOnWalk[i].x)>450;arrival=quiet||scene.instant?1:0;
  controls();audio.sweep();
  root.hidden=false;root.style.opacity=String(arrival);
  module.enter({root,memory:m,seed:m.seed,get quiet(){return quiet},get fullText(){return fullText},get clearLabels(){return $('clearLabels').checked},sound:audio,
    say,isPaused:()=>paused,done:()=>{if(scene===current)leave(false)},
    streetSound:t=>audio.street(t),pulse:t=>Journey.pulse(m.beats,t)});
}
function leave(skipped){
  if(!scene)return;
  const {id,module,root,draft}=scene;
  module.leave();root.hidden=true;root.replaceChildren();scene=null;
  if(!skipped){
    memory=draft;
  }
  Journey.record(memory,id,skipped);
  resetKeys();near=-1;postStop=id;walkway=0;prevBeat=-1;age=0;
  memory.position=kid.x;Journey.save(memory);audio.sweep();
  if(!skipped&&id===2&&memory.market?.reachedQuiet)audio.voice('beside');
  state='street';enteredAt=clock;$('againHere').hidden=true;controls();say();
}
function finish(){
  state='end';resetKeys();memory.home=true;Journey.save(memory);
  homeTime=0;audio.street(0);audio.mix(clock,0,0,0);controls();
  Finale.enter({root:$('ending'),memory,get quiet(){return quiet},isPaused:()=>paused,sound:audio,
    restart:()=>start()});
}
const mapKey=k=>({KeyA:'ArrowLeft',KeyD:'ArrowRight',KeyW:'Space',ArrowUp:'Space'}[k]||k);
function down(k,source){
  if(state!=='street'||paused||keys.has(source))return;
  keys.set(source,k);
  if(k==='Space'&&kid.y===0){kid.vy=-476;audio.step(false)}
}
addEventListener('keydown',e=>{
  if(paused||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented)return;
  if(e.code==='Escape'){e.preventDefault();showDialog('pause');return}
  if(e.target.matches('input,select,textarea')||e.target.closest('button')&&['Enter','Space'].includes(e.code)){
    if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault();return
  }
  if(state==='scene'){
    if(!e.repeat&&scene.module.key(e.code))e.preventDefault();
    return;
  }
  if(state==='end'){if(!e.repeat&&Finale.key(e.code))e.preventDefault();return}
  if(state==='title'){
    if(!e.repeat&&['Space','Enter'].includes(e.code)){e.preventDefault();start()}
    return;
  }
  if(e.code==='KeyM'){openMap();return}
  if(e.code==='Enter'&&!$('againHere').hidden){enter(near);return}
  const k=mapKey(e.code);
  if(!['ArrowLeft','ArrowRight','Space'].includes(k))return;
  e.preventDefault();if(!e.repeat)down(k,e.code)
});
addEventListener('keyup',e=>keys.delete(e.code));
for(const b of pad){
  const k=b.dataset.key,source='pad:'+k;
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');down(k,source)};
  b.onpointerup=b.onlostpointercapture=b.onpointercancel=()=>{keys.delete(source);b.classList.remove('pressed')};
  b.onclick=e=>{if(e.detail===0){down(k,source);setTimeout(()=>keys.delete(source),320)}}
}
canvas.addEventListener('pointerdown',e=>{
 if(state!=='street'||e.button!==0||!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);
 down(e.clientX<innerWidth*.32?'ArrowLeft':'ArrowRight','walk');
});
for(const event of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(event,()=>keys.delete('walk'));
addEventListener('blur',resetKeys);
document.addEventListener('visibilitychange',()=>{
  if(state==='title'&&!paused&&!muted){
    if(document.hidden)audio.pause(true);else audio.start();
  }else if(document.hidden&&state!=='title'&&!paused)showDialog('pause');
});
function checkpoint(){
  if(memory&&state==='street'){memory.position=kid.x;Journey.save(memory)}
}
addEventListener('pagehide',checkpoint);
function stride(a,dist,dt){
  a.walk=approach(a.walk,limit(abs(dist)/dt/90),16,dt);
  const old=a.cycle;
  a.cycle+=abs(dist)*PI/(a===mom?61:54);
  if(Math.floor(old/PI)!==Math.floor(a.cycle/PI)&&(a===mom||kid.y===0))audio.step(a===mom)
}
function walk(dt){
  const held=[...keys.values()],axis=+held.includes('ArrowRight')-held.includes('ArrowLeft');
  const before=kid.x;
  const landmark=stopsOnWalk.find((o,i)=>!memory.passed[i]&&o.x>kid.x&&!(i===2&&memory.route==='river'));
  const close=landmark&&axis>0?ease((430-(landmark.x-kid.x))/265):0;
  kid.v=approach(kid.v,axis*(211-107*close),13,dt);
  if(abs(kid.v)<.2)kid.v=0;
  if(axis)kid.dir=axis;
  kid.x=limit(kid.x+kid.v*dt,0,5400);walkway+=abs(kid.x-before);
  if(kid.vy||kid.y<0){
    kid.vy+=1160*dt;kid.y+=kid.vy*dt;
    if(kid.y>=0){kid.y=kid.vy=0;audio.step(false)}
  }
  stride(kid,kid.x-before,dt);
  if(memory.passed[1]&&!memory.passed[2]&&!memory.route&&kid.x>=3100){
    if(firstWalk){memory.route='market';memory.position=kid.x;Journey.save(memory)}
    else {kid.v=0;showDialog('fork');return}
  }
  const river=memory.route==='river',pier=river&&kid.x>3850&&kid.x<4560;
  if(river&&kid.x>3860&&!memory.passed[2]){
    memory.passed[2]=true;memory.position=kid.x;Journey.save(memory);
  }
  watching=approach(watching,pier&&!axis&&abs(kid.v)<12?1:0,3.4,dt);
  if(watching>.82&&!memory.watched){memory.watched=true;memory.position=kid.x;Journey.save(memory);audio.sweep()}
  near=stopsOnWalk.findIndex((o,i)=>!(river&&i===2)&&abs(kid.x-o.x)<227);
  if(near>=0&&!memory.passed[near]&&kid.x>=stopsOnWalk[near].x-78&&kid.y===0){
    enter(near);return;
  }
  const visit=near>=0&&memory.passed[near]&&!(near===1&&kid.dir>0&&kid.x>3020)&&(postStop!==near||walkway>272||kid.dir<0);
  $('againHere').hidden=!visit;
  if(visit)$('againHere').textContent='Revisit '+(near===1?'the crossing':stopsOnWalk[near].name);
  const time=clock-enteredAt,first=!memory.passed[0],leads=memory.passed[2]||!!memory.route;
  const step=leads?'Show Mom the way.':first?'Follow Mom.':(memory.oneMore||memory.shared||memory.waited)?'“I’ll walk at your pace.”':'Walk together.';
  const hint=touch.matches?'Hold the arrows to walk. Tap ↑ to jump.':'Hold ← or → to walk · Space to jump';
  if(pier&&watching>.7)say(memory.laundry?'“There’s our whale again.”':'“I see a whale under the boat.”','Hold → to head home',true);
  else if(pier)say('A little paper boat!','Stop walking to watch it.');
  else if(leads&&kid.x>4910)say('Our door. Number 17.',!axis?'Hold → to go inside':'');
  else if(postStop===2&&memory.market?.reachedQuiet&&time<3.7)say('“I’ll walk beside you.”','Hold → to walk',true);
  else if(memory.route&&kid.x>=3060&&kid.x<3710)say(river?'Let’s take the river path.':'Let’s get oats on the way.','Hold → to lead Mom');
  else if(near>=0&&!memory.passed[near])say(stopsOnWalk[near].hint);
  else if(visit)say('Shall we look again?','',true);
  else if(time<3.6||walkway<103)say(step,first?hint:'Hold → to walk',!!((memory.oneMore||memory.shared||memory.waited)&&!first&&!leads));
  else if(!axis&&first&&abs(mom.x-kid.x)>min(295,W*.42))say('“I’ll wait here.”',hint,true);
  else if(!axis&&abs(kid.v)<1)say(step,hint);
  else say();
  // The distance between the two walkers is part of the story.
  const lead=leads?(memory.market?.paid?-76:-108):first?min(316,W*.44):memory.shared||memory.oneMore||memory.waited?85:112;
  let dest=kid.x+lead;
  if(!leads&&landmark&&landmark.x-kid.x<430)dest=Math.min(dest,landmark.x+64);
  if(!axis&&(memory.shared||memory.oneMore||memory.waited)&&!leads)dest=Math.min(mom.x,dest);
  if(kid.dir<0&&!leads)dest=min(dest,mom.x);
  const dist=limit(dest-mom.x,-dt*250,dt*(first?182:264));
  mom.x+=dist;mom.still=abs(dist)<.05?mom.still+dt:0;
  const face=dist<-.1||mom.still>.12&&mom.x>kid.x+40?-1:1;
  if(face!==mom.dir){mom.turn=.21;mom.dir=face}
  mom.turn=max(0,mom.turn-dt);stride(mom,dist,dt);
  cam=approach(cam,kid.x-W*(leads?.48:.34),5.3,dt);
  if(kid.x>=5395){finish();return}
}
function street(){
  const now=quiet?0:clock;
  town(W,H,G,cam,now,false,memory.route==='river',quiet?Number(watching>.8):watching,
    quiet||!memory.shared?0:Journey.pulse(memory.beats,clock-enteredAt));
  for(const [i,spot] of stopsOnWalk.entries()){
    const center=spot.x-cam;
    if((i===2&&memory.route==='river')||!memory.visits[i]||center<-250||center>W+230)continue;
    if(i>0)stops.afterglow(i,center,G);
    else at(center,G-189,1,()=>{
      g.rotate(now*.73);
      path('M-15 -60L16 -60L9 -12L35 -5Q49 4 38 16Q31 26 -5 19L-21 12Z','#e5b441',dark,3);
      box(-14,-51,28,4,dark);box(-14,-43,27,4,dark)
    });
  }
  if(near>=0&&!memory.passed[near]){
    const h=G-[189,230,255][near],v=stopsOnWalk[near].x-cam;
    for(let j=0;j<5;j++){
      const a=j*1.89,dist=near===2?95:146;
      at(v+cos(a)*dist,h+sin(a)*(near===2?29:dist*.7),(14+sin(now*3)*3)/13,()=>path('M0 -9L2 -2L7 0L2 2L0 9L-2 2L-8 0L-2 -2Z',paper,dark,1.1));
    }
  }
  person('mom',mom.x-cam,0,mom.dir,mom.cycle,mom.walk,mom.walk<.1&&mom.x>kid.x);
  person('kid',kid.x-cam,kid.y,kid.dir,kid.cycle,kid.walk,near>=0&&kid.walk<.5);
  if(memory.market?.paid){
    at(kid.x-cam+kid.dir*19,G+kid.y-62,.233,()=>stops.packet(0,true),-.07*kid.dir);
  }
  if(memory.shared&&memory.beats.length&&state==='street'&&!quiet){
    const t=clock-enteredAt,beat=Journey.pulse(memory.beats,t);
    if(beat>.08)oval(mom.x-cam,G-194,4+7*beat,4+7*beat,'#ffcb61',dark,1.4);
    if(beat>.1&&beat>prevBeat+.22&&t<Journey.period(memory.beats)){
      let index=0;while(index+1<memory.beats.length&&memory.beats[index+1]<=t)index++;
      audio.note(index,true);
    }
    prevBeat=beat;
  }
}
function person(kind,x,y,dir,cycle,motion,look,z=1){
  oval(x-4,G+1,kind==='mom'?49:36,5,'#10111075');
  at(x,G+y,z,()=>walker(g,kind,0,0,dir,cycle,motion,quiet?0:clock,look));
}
function draw(dt){
  g.setTransform(scale,0,0,scale,0,0);g.lineJoin='round';g.lineCap='round';
  if(state==='title'){
    town(W,H,G,0,quiet?0:clock,true);
    const thin=W/H<1.1,z=min(1.41,W/529);
    person('mom',W*(thin?.68:.754),0,-1,.1,0,true,z);
    person('kid',W*(thin?.32:.59),0,1,.1,0,true,z);
  }else if(state==='end'){
    homeTime+=dt;Finale.draw(W,H,homeTime,dt);audio.end(homeTime)
  }else if(state==='street')street();
  else {
    const {module,id,root}=scene;age+=dt;
    arrival=quiet||scene.instant?1:ease(age/.78);
    if(arrival<1){
      street();g.save();
      const cx=(stopsOnWalk[id].x-cam)*(1-arrival)+W*.5*arrival;
      const cy=(G-[189,230,255][id])*(1-arrival)+H*.48*arrival;
      const size=arrival*Math.hypot(W,H)*.75;
      g.beginPath();for(let j=0;j<256;j++){
        const a=tau*j/256,r=size*(1+.02*sin(9*a+clock)+.008*cos(93*a));
        g.lineTo(cx+r*cos(a),cy+r*sin(a))
      }
      g.closePath();g.clip();
    }
    root.style.opacity=String(ease((arrival-.5)*2));
    module.draw(W,H,age,dt);
    if(arrival<1)g.restore();
  }
  texture();
}
let last=performance.now();
function frame(now){
  const dt=min((now-last)/1000,.10);last=now;
  if(!paused&&dt>0){
    clock+=dt;
    if(state==='street')walk(dt);
    if(state!=='title'&&state!=='end'&&clock>lastAudio){
      audio.mix(clock,scene?1:0,scene?.id??0,scene?age:0);lastAudio=clock+.07;
    }
    draw(dt)
  }
  requestAnimationFrame(frame)
}
syncSound(false);controls();requestAnimationFrame(frame);
audio.prewalk().then(ok=>{
 if(ok){heardOpening=true;if(!soundChosen&&state==='title')syncSound(true)}
});
})();
