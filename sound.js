// The crossing shares the wind buffer and the global mute / pause envelope.
(()=>{
const music=new Audio('mesmerize.mp3');
 music.preload='auto';music.loop=true;music.volume=0;
 function score(active){
  if(!active){music.pause();return}
  if(music.paused)music.play().catch(()=>{});
 }
 let ctx,master,noise,air,body,breeze,hiss,tires;
let muted=true,paused=true,volume=.45,street=0;
let endingAt=null,endFrom=.31,room=null;
const voices=new Map();
const opening=new Audio('voices/prewalk.wav');
opening.preload='auto';opening.volume=0;
let openingActive=false,openingRun=0;
opening.onended=()=>{
 if(!openingActive)return;
 openingActive=false;opening.volume=0;
 music.volume=.31*volume;
};
// The first bars of Mesmerize are quiet and swell under Mom's final line.
// Follow the clip clock so pausing, staying on the title or starting the walk
// doesn't reset the balance. The last spoken sound ends at 8.28 s.
function openingMix(){
 if(!openingActive)return;
 const t=opening.currentTime||0;
 const smooth=x=>{x=Ink.limit(x);return x*x*(3-2*x)};
 music.volume=(.58-.27*smooth((t-3.8)/4.6))*volume;
 opening.volume=.245*(1-.14*smooth((t-7.1)/1.05))*(1-smooth((t-8.06)/.56))*volume;
}
function prewalk(autoplay=false){
 if(opening.ended)return Promise.resolve(false);
 // Browsers may require a gesture. Start both tracks in the same activation,
 // or leave both silent until the speaker or Start walking is pressed.
 if(autoplay){paused=false;muted=false}
 openingActive=true;openingMix();
 if(muted||paused)return Promise.resolve(true);
 const run=++openingRun;
 score(true);
 return opening.play().then(()=>true).catch(()=>{
   if(run===openingRun&&!paused&&!muted){
     openingActive=false;
     if(autoplay){paused=muted=true;score(false)}
     else music.volume=.31*volume;
   }
   return false;
 });
}
let speech=null,speechId=0,shopGain=null,shopLevel=0,shopLoop=null;
let soften=false,duckUntil=0,voiceTrack=null,focusAmount=0,focusX=0;
let paperNow=null,lastTear=-1,tearIndex=0;
const paperClips=new Map();
function duck(seconds){if(ctx&&!paused&&!muted)duckUntil=Math.max(duckUntil,ctx.currentTime+seconds)}
// The child's short glass attack and the felt, slightly detuned answer
// share one key. Keep the high partials short, even on sustained notes.
function musicalTone(hz,delay,length,level,kind){
 if(!ctx||muted||paused||!Number.isFinite(hz))return;
 // Leave the same headroom for tightly spaced taps while lifting
 // the answer above the music bed on small speakers.
 level*=1.22;
 const a=ctx.currentTime+delay;
 const glass=kind==='glass',warm=kind==='warm';
 const parts=glass?[[1,.77,1],[2.003,.14,.42],[3.006,.064,.19],[4.03,.021,.13]]:
   warm?[[1,.66,1],[1.0025,.15,.94],[2,.158,.76],[3,.045,.42]]:
   [[.998,.42,.95],[1.002,.45,1],[2,.089,.83]];
 const pan=ctx.createStereoPanner?.();
 if(pan){pan.pan.value=glass?-.26:warm?.27:0;pan.connect(master)}
 let live=parts.length;
 for(const [ratio,gain,len] of parts){
   const osc=ctx.createOscillator(),v=ctx.createGain();
   const d=Math.max(.07,length*len),attack=Math.min(d*.24,glass?.011:warm?.065:.19);
   osc.frequency.value=hz*ratio;
   v.gain.setValueAtTime(0,a);v.gain.linearRampToValueAtTime(level*gain,a+attack);
   v.gain.exponentialRampToValueAtTime(Math.max(.00008,level*gain*.23),a+d*.47);
   v.gain.exponentialRampToValueAtTime(.00005,a+d);
   osc.connect(v);v.connect(pan||master);osc.start(a);osc.stop(a+d+.008);
   osc.onended=()=>{osc.disconnect();v.disconnect();if(!--live)pan?.disconnect()};
 }
}
// A folded carton. A low tap, closely spaced creases, then brittle little
// snaps across the printed surface. Cache four paper textures per sample rate.
function carton(rate,variant){
 const random=Ink.rng((variant+1)*0x4bb13),n=Math.round(rate*(.146+.009*variant));
 const x=new Float32Array(n),tau=Math.PI*2;
 for(let j=0;j<30;j++){
   const a=j===0?0:Math.floor((.004+.127*random()**1.4)*rate);
   const span=Math.round((.003+.019*random())*rate),level=.45+.55*random();
   const mid=1450+random()*2310,body=285+random()*635;
   let prev=0,slow=0;
   for(let k=0;k<span&&k+a<n;k++){
     const t=k/rate,d=k/span,flock=random()*2-1;
     slow=.32*slow+.68*flock;
     const edge=slow-prev;prev=slow;
     const scrape=.47*slow+.54*edge+.25*Math.sin(tau*t*(mid+530*d));
     const env=Math.min(1,t/.00065)*Math.pow(1-d,1.45)*Math.min(1,(n-k-a)/(.008*rate));
     x[a+k]+=level*env*(scrape+.36*Math.sin(tau*body*t));
   }
 }
 let peak=0;
 for(let i=0;i<n;i++){x[i]=Math.tanh(1.18*x[i]);peak=Math.max(peak,Math.abs(x[i]))}
 for(let i=0;i<n;i++)x[i]=x[i]*.76/peak;
 return x;
}
function crinkle(index,pan){
 if(!ctx||muted||paused||shopLevel<=0)return;
 const variant=(Math.abs(index)+tearIndex++)%4,now=ctx.currentTime;
 if(!paperClips.has(variant)){
   const x=carton(ctx.sampleRate,variant),clip=ctx.createBuffer(1,x.length,ctx.sampleRate);
   clip.getChannelData(0).set(x);paperClips.set(variant,clip);
 }
 const src=ctx.createBufferSource(),env=ctx.createGain(),tone=filter(soften?1600:7050,.74);
 const p=ctx.createStereoPanner?.();if(p)p.pan.value=.65*Ink.limit(pan||0,-1,1);
 // Rapid sweeps replace the previous scrape with a short crossfade.
 // The shop loop and any speech stay connected at their original gain.
 if(paperNow){
   const prev=paperNow.env.gain;
   prev.cancelScheduledValues(now);prev.setTargetAtTime(0,now,.0035);
 }
 const level=(soften?.18:1)*(.48+.44*Ink.limit((now-lastTear)/.144));
 lastTear=now;src.buffer=paperClips.get(variant);
 src.playbackRate.value=.94+.034*variant;
 env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(level,now+.002);
 src.connect(tone);tone.connect(env);if(p){env.connect(p);p.connect(master)}else env.connect(master);
 paperNow={src,env};src.onended=()=>{
   src.disconnect();tone.disconnect();env.disconnect();p?.disconnect();
   if(paperNow?.src===src)paperNow=null;
 };
 src.start();
}
function focus(value,x=0){
 focusAmount=Ink.limit(value);focusX=Ink.limit(x,-1,1);
 if(!voiceTrack)return;
 const {tone,gain,pan}=voiceTrack;
 ramp(tone.frequency,650+4350*focusAmount,.064);
 ramp(gain.gain,.31+focusAmount*1.33,.058);
 if(pan)ramp(pan.pan,.54*focusX,.075);
}
function loadVoice(name){
 if(!ctx)return Promise.resolve(null);
 if(!voices.has(name)){
  const clip=fetch('voices/'+name+'.wav').then(r=>{
    if(!r.ok)throw new Error('Unable to load local audio');
    return r.arrayBuffer()
  }).then(data=>ctx.decodeAudioData(data)).catch(()=>{voices.delete(name);return null});
  voices.set(name,clip)
 }
 return voices.get(name)
}
function stopSpeech(){
 speechId++;voiceTrack=null;
 if(speech){speech.stop();speech.disconnect();speech=null}
}
function voice(name,masked=false){
 stopSpeech();
 if(!ctx||paused||muted||name==='stop')return;
 const id=speechId;
 loadVoice(name).then(buffer=>{
  if(id!==speechId||muted||!buffer)return;
  const src=ctx.createBufferSource();src.buffer=buffer;
  const gain=ctx.createGain();gain.gain.value=name==='green'?.53:['followFish','watch','beat'].includes(name)?1.22:1.72;
  let tone,pan;
  if(masked){
    tone=filter(650+4350*focusAmount);pan=ctx.createStereoPanner?.();
    gain.gain.value=.31+1.33*focusAmount;src.connect(tone);tone.connect(gain);
    if(pan){pan.pan.value=.54*focusX;gain.connect(pan);pan.connect(master)}else gain.connect(master);
    voiceTrack={tone,gain,pan};
  }else{src.connect(gain);gain.connect(master)}
  speech=src;
  src.onended=()=>{if(speech===src){speech=null;voiceTrack=null}src.disconnect();tone?.disconnect();pan?.disconnect();gain.disconnect()};
  src.start();
 })
}
function shop(level){
 shopLevel=Ink.limit(level);
 if(!ctx)return;
 if(shopGain)ramp(shopGain.gain,shopLevel*1.35,.14);
 if(!shopLoop&&shopLevel>0&&!muted){
  shopLoop='pending';
  loadVoice('shop').then(buffer=>{
   if(!buffer){shopLoop=null;return}
   shopLoop=ctx.createBufferSource();shopLoop.buffer=buffer;shopLoop.loop=true;
   shopGain=ctx.createGain();shopGain.gain.value=0;shopLoop.connect(shopGain);shopGain.connect(master);
   shopLoop.start();ramp(shopGain.gain,shopLevel*1.35,.2)
  })
 }
}
// Voices on the sidewalk and passing traffic are separate layers. Engines
// stay audible while the sound of Mom's nearby voice becomes more distinct.
let crowdGain=null,engine=null,stereo=null,crowdPending=false,crowdLevel=0,roadLevel=0;
function intersection(level,hand=0,pass=0){
 crowdLevel=Ink.limit(level)*(1-.42*hand);
 roadLevel=Math.abs(pass);
 if(!ctx)return;
 if(crowdGain)ramp(crowdGain.gain,1.64*crowdLevel,.21);
 else if(crowdLevel&&!muted&&!crowdPending){
   crowdPending=true;
   loadVoice('sidewalk').then(buffer=>{
     crowdPending=false;
     if(!buffer)return;
     const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;
     crowdGain=ctx.createGain();crowdGain.gain.value=0;
     src.connect(crowdGain);crowdGain.connect(master);src.start();ramp(crowdGain.gain,1.64*crowdLevel);
   });
 }
 if(!engine&&level){
   engine=ctx.createGain();engine.gain.value=0;
   stereo=ctx.createStereoPanner?.();
   if(stereo){engine.connect(stereo);stereo.connect(master)}else engine.connect(master);
   engine.notes=[62,125,192].map((hz,i)=>{
     const osc=ctx.createOscillator(),voice=ctx.createGain();
     osc.frequency.value=hz;voice.gain.value=[.42,.19,.058][i];
     osc.connect(voice);voice.connect(engine);osc.start();return osc;
   });
 }
 if(engine){
   ramp(engine.gain,.35*roadLevel+.035*level,.135);
   engine.notes.forEach((o,i)=>ramp(o.frequency,(i+1)*(64+20*roadLevel),.16));
   if(stereo)ramp(stereo.pan,.66*pass,.18);
 }
}
function brake(kind){
 if(muted||paused||!ctx)return;
 const amt=soften?.23:kind==='brakes'?1:.46;
 burst(2400,.88,.28*amt,0,.11);burst(1190,1.22,.39*amt,.1,.19);
 burst(420,.61,.31*amt,.55,.06)
}
function signal(){
 if(muted||paused||!ctx)return;
 const t=ctx.currentTime;
 for(let i=0;i<2;i++){
  const o=ctx.createOscillator(),v=ctx.createGain(),a=t+.26*i;
  o.frequency.value=655+i*118;v.gain.setValueAtTime(0,a);
  v.gain.linearRampToValueAtTime(.067,a+.021);v.gain.exponentialRampToValueAtTime(.0001,a+.21);
  o.connect(v);v.connect(master);o.start(a);o.stop(a+.23);
 }
}
function filter(hz,q=.55){
 const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=hz;f.Q.value=q;return f
}
function bed(hz){
 const src=ctx.createBufferSource();src.buffer=noise;src.loop=true;
 const f=filter(hz),v=ctx.createGain();v.gain.value=0;
 src.connect(f);f.connect(v);v.connect(master);src.start(0,Math.random()*3);
 return {f,v}
}
function open(){
 if(muted)return;
 if(!ctx){
  try{
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate);
   const arr=noise.getChannelData(0);let last=0;
   for(let j=0;j<arr.length;j++){last=(last+(Math.random()-.5)*.21)/1.019;arr[j]=last*.71+(Math.random()-.5)*.36}
   air=bed(625);body=bed(195);breeze=bed(1790);
   hiss=bed(850);hiss.f.type='bandpass';hiss.f.Q.value=.72;
   tires=bed(290);
   for(const name of ['lookUp','greenMan','oneHold','twoSqueezes','followFish','beat','watch','beside','green','steps','wait','sidewalk','row','byDoor','here','shop'])loadVoice(name);
   if(shopLevel)shop(shopLevel)
  }catch(e){ctx=null;return}
 }
 if(ctx && ctx.state!=='running')ctx.resume().catch(()=>{});
}
function ramp(param,v,time=.23){param.setTargetAtTime(v,ctx.currentTime,time)}
function sync(){
 score(!muted&&!paused);
 if(!room&&endingAt!==null&&!paused&&!muted)openRoom();
 else if(room)roomLevel();
 if(openingActive){
   if(paused||muted)opening.pause();
   else if(opening.paused&&!opening.ended)prewalk();
 }
 openingMix();
 if(!ctx)return;
 ramp(master.gain,muted||paused||endingAt!==null?0:.64*volume,.055);
 if(paused&&ctx.state==='running')ctx.suspend().catch(()=>{});
}
function burst(hz,dur,vol,delay=0,start=.014){
 if(!ctx||muted||paused)return;
 const a=ctx.currentTime+delay,b=ctx.createBufferSource(),v=ctx.createGain(),f=filter(hz);
 b.buffer=noise;v.gain.setValueAtTime(0,a);v.gain.linearRampToValueAtTime(vol,a+start);v.gain.exponentialRampToValueAtTime(.0001,a+dur);
 b.connect(f);f.connect(v);v.connect(master);b.start(a,Math.random()*2);b.stop(a+dur+.01)
}
// Keep the recording and playback position. The street falls away at home,
// but the music comes forward once and stays there, even after the last line.
function endLevel(t){
 const k=Ink.limit(t/1.55);
 return endFrom+(.60-endFrom)*k*k*(3-2*k);
}
function roomLevel(){
 if(!room)return;
 const on=endingAt!==null&&!paused&&!muted&&volume>0;
 ramp(room.wet.gain,on?.48:0,on?.48:.025);
}
function openRoom(){
 // The dry score works independently when the browser has no convolution.
 if(!ctx?.createMediaElementSource||!ctx.createConvolver)return;
 if(!room){
   try{
     const hall=ctx.createConvolver(),wet=ctx.createGain();
     const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter();
     high.type='highpass';high.frequency.value=185;
     low.type='lowpass';low.frequency.value=4900;
     // A short gap leaves each piano attack clear before the diffuse,
     // stereo reflections arrive. No added voices or sustained drone.
     const rate=ctx.sampleRate,n=Math.floor(rate*3.6),pre=Math.floor(rate*.061);
     const impulse=ctx.createBuffer(2,n,rate),rand=Ink.rng(0x2d7c43);
     for(let c=0;c<2;c++){
       const x=impulse.getChannelData(c);
       for(let i=pre;i<n;i++){
         const time=(i-pre)/rate;
         x[i]=(rand()*2-1)*Math.min(1,time/.038)*Math.exp(-time*1.92);
       }
     }
     hall.buffer=impulse;wet.gain.value=0;
     high.connect(low);low.connect(hall);hall.connect(wet);wet.connect(ctx.destination);
     const source=ctx.createMediaElementSource(music);
     source.connect(ctx.destination);
     room={source,high,wet};
   }catch{return}
 }
 room.source.connect(room.high);
 roomLevel();
}
function end(t){
 const entering=endingAt===null;
 if(entering){
   endFrom=volume?music.volume/volume:.31;
   stopSpeech();duckUntil=0;
   if(openingActive){openingActive=false;opening.pause()}
   if(ctx)ramp(master.gain,0,.009);
 }
 endingAt=t;
 music.volume=endLevel(t)*volume;
 if(entering)openRoom();
}
function mix(t,k,id,age=0){
 if(endingAt!==null){
   endingAt=null;
   if(room){roomLevel();room.source.disconnect(room.high)}
   if(ctx&&!muted&&!paused)ramp(master.gain,.64*volume,.1);
 }
 const level=!k ? .31 : id===1 ? .06 : id===2 ? .37-.27*shopLevel : .30;
 if(!openingActive)music.volume+=((speech||ctx&&ctx.currentTime<duckUntil ? .045 : level)*volume-music.volume)*.22;
 if(!ctx||muted||paused)return;
 // Widen the band as the printed fragments close in, then let the air clear.
 const swell=id===1?k*street:0;
 const pass=roadLevel;
 ramp(hiss.f.frequency,690+swell*(1550+145*Math.sin(age*3.5)),.17);
 ramp(hiss.v.gain,swell*(.31+.024*Math.sin(age*6)),.135);
 ramp(tires.v.gain,id===1?k*(.23*pass+.12*swell):0,.17);
 const wave=.5+.46*Math.sin(t*1.21+Math.sin(t*.43));
 ramp(air.v.gain,.044+.023*Math.sin(t*1.71)+k*[.13,.044,.021][id]*wave);
 ramp(air.f.frequency,490+wave*470+k*[1050,160,510][id]);
 ramp(body.v.gain,.045+.02*wave+k*[.18,.115,.062][id]);
 ramp(breeze.v.gain,.009+wave*.009+k*[.038,.047,.01][id]*wave);
}
window.ambient={
 prewalk,openingMix,voice,shop,brake,signal,intersection,focus,crinkle,duck,musicalTone,
 soften:b=>{soften=!!b},
 start:()=>{if(!paused&&music.ended)music.currentTime=0;paused=false;open();sync()},
 pause:b=>{paused=b;sync()},
 end,
 street:t=>{street=t},
 volume:v=>{volume=Ink.limit(v);music.volume=(endingAt===null?.28:endLevel(endingAt))*volume;sync()},
 note:(i,reply=false)=>{
   if(!ctx||muted||paused)return;
   const a=ctx.currentTime,o=ctx.createOscillator(),env=ctx.createGain();
   o.type='sine';o.frequency.value=[293.66,369.99,440,493.88,554.37,440][i%6]*(reply?.75:1);
   env.gain.setValueAtTime(0,a);env.gain.linearRampToValueAtTime(.21,a+.022);
   env.gain.exponentialRampToValueAtTime(.0001,a+.86);
   o.connect(env);env.connect(master);o.start(a);o.stop(a+.9)
 },
 mute:b=>{muted=b;if(muted)stopSpeech();if(!muted&&!paused)open();sync()},
 mix,
 step:m=>{const f=m?.42:.69;burst(240+Math.random()*120,.18,.18*f);burst(1270,.14,.063*f,.033,.017)},
 sweep:()=>{burst(1720,1.94,.15,0,.56);burst(290,2.32,.195,.18,.84)},
 touch:id=>{burst([1200,585,2150][id],1.15,.2,0,.12);for(let i=0;i<6;i++)burst(420+Math.random()*1850,.23,.077,i*.09+.03)}
}
})();
