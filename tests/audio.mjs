// Run with node tests/audio.mjs. Only Web Audio and media loading are mocked.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = file => readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-6, a + ' should be close to ' + b);
const settle = () => new Promise(resolve => setImmediate(resolve));
const param = (value=0) => ({
  value, events:[],
  setValueAtTime(v,t) {this.events.push(['set',v,t])},
  linearRampToValueAtTime(v,t) {this.events.push(['linear',v,t])},
  exponentialRampToValueAtTime(v,t) {this.events.push(['exp',v,t])},
  setTargetAtTime(v,t,d) {this.events.push(['target',v,t,d])},
  cancelScheduledValues(t) {this.events.push(['cancel',t])}
});
function node(props) {
  return Object.assign({
    connect(to) {this.out=to; return to},
    disconnect() {this.out=null},
    start(t=ctx.currentTime) {this.startTime=t},
    stop(t=ctx.currentTime) {this.stopTime=t}
  },props);
}
let ctx;
class Context {
  constructor() {
    ctx=this;
    Object.assign(this,{sampleRate:48000, currentTime:1, state:'running', destination:{}, sources:[], tones:[]});
  }
  async suspend() {this.state='suspended'}
  async resume() {this.state='running'}
  async decodeAudioData(file) {return {file}}
  createBuffer(channels,length,sampleRate) {
    const data=Array.from({length:channels},()=>new Float32Array(length));
    return {length,sampleRate,duration:length/sampleRate,getChannelData:i=>data[i]};
  }
  createBufferSource() {const s=node({playbackRate:param(1)}); this.sources.push(s); return s}
  createOscillator() {const o=node({frequency:param()}); this.tones.push(o); return o}
  createGain() {return node({gain:param(1)})}
  createBiquadFilter() {return node({frequency:param(),Q:param()})}
  createStereoPanner() {return node({pan:param()})}
}
const sandbox=vm.createContext({
  AudioContext:Context, Audio:class {paused=true; async play(){this.paused=false} pause(){this.paused=true}},
  fetch:async file=>({ok:true,arrayBuffer:async()=>file})
});
sandbox.window=sandbox;
const helpers=source('art.js').match(/^const (?:rng|limit)\s*=.*;/gm);
vm.runInContext(helpers.join('\n')+'\nwindow.Ink={rng,limit};',sandbox);
// Expose the private PCM generator only inside this test.
vm.runInContext(source('sound.js').replace(/}\)\(\);\s*$/, 'window.carton=carton;})();'),sandbox,{filename:'sound.js'});
const {carton,ambient:sound}=sandbox;

// Compare shared time spans, so differing lengths alone cannot distinguish textures.
const rms=(x,y)=>Math.sqrt(x.reduce((sum,v,i)=>sum+(v-(y?.[i]??0))**2,0)/x.length);
const peak=x=>x.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
const levels=[];
for(const rate of [22050,44100,48000,96000]) {
  const clips=[];
  for(let i=0;i<4;i++) {
    const x=carton(rate,i);
    assert.equal(x.length,Math.round(rate*(.146+.009*i)));
    assert.deepEqual(x,carton(rate,i),'PCM must be repeatable');
    assert.ok(x.every(Number.isFinite) && x[0]===0 && Math.abs(x.at(-1))<.001);
    close(peak(x),.76);
    const level=rms(x);
    assert.ok(level>.18 && level<.26,'Unexpected carton RMS '+level);
    levels.push(level);
    for(const previous of clips) assert.ok(rms(previous,x)>.25,'Cartons sound alike');
    clips.push(x);
  }
}

sound.start(); sound.mute(false);
const silent=()=>{
  const counts=[ctx.sources.length,ctx.tones.length];
  sound.crinkle(0,0); sound.musicalTone(220,.1,.8,.15,'warm');
  assert.deepEqual([ctx.sources.length,ctx.tones.length],counts);
};
const before=ctx.sources.length;
sound.crinkle(0,0);
assert.equal(ctx.sources.length,before,'No cartons outside the shop');
sound.shop(.8); sound.voice('row');
await settle();
const shop=ctx.sources.find(s=>s.buffer.file==='voices/shop.wav');
const speech=ctx.sources.find(s=>s.buffer.file==='voices/row.wav');
const shopGain=shop.out, master=shopGain.out, speechGain=speech.out;
assert.ok(shop.loop && master.out===ctx.destination && speechGain.out===master);
const bedEvents=shopGain.gain.events.slice(), speechVolume=speechGain.gain.value;
assert.ok(bedEvents.at(-1)[1]>0 && speechVolume>0);

// Sweep a row faster than the clip duration. The preceding envelope should
// fade rapidly without cancelling anything on the shop or speech channel.
let previous,previousGain,firstLevel,firstCutoff,previousPeak;
const buffers=new Set(), tails=[];
for(let i=0;i<24;i++) {
  ctx.currentTime+=.012;
  const pan=(i%3)-1;
  sound.crinkle(i*2,pan);
  const src=ctx.sources.at(-1), tone=src.out, gain=tone.out, stereo=gain.out;
  assert.ok(src!==previous && src.startTime===ctx.currentTime && stereo.out===master);
  assert.equal(tone.type,'lowpass');
  close(stereo.pan.value,.65*pan);
  const length=src.buffer.duration/src.playbackRate.value;
  assert.ok(length>.13 && length<.2);
  if(!buffers.has(src.buffer)) {
    const expected=carton(ctx.sampleRate,(i*3)%4);
    assert.ok(expected.length===src.buffer.length && rms(expected,src.buffer.getChannelData(0))===0);
  }
  buffers.add(src.buffer);
  const [,level,end]=gain.gain.events.at(-1);
  close(end,ctx.currentTime+.002);
  if(previous) {
    const [cancel,fade]=previousGain.gain.events.slice(-2);
    assert.deepEqual(cancel,['cancel',ctx.currentTime]);
    assert.deepEqual(fade.slice(0,3),['target',0,ctx.currentTime]);
    assert.ok(fade[3]>0 && fade[3]<.005 && level<firstLevel);
    tails.push({peak:previousPeak,start:fade[2],decay:fade[3]});
  } else {firstLevel=level; firstCutoff=tone.frequency.value}
  // Before filtering, the linear attack plus exponential tails is convex.
  // Both endpoints of the attack must be below full scale. After it, only
  // the tails change, and their contribution keeps decreasing.
  const bound=t=>tails.reduce((sum,x)=>sum+x.peak*Math.exp((x.start-t)/x.decay),0);
  previousPeak=level*peak(src.buffer.getChannelData(0));
  assert.ok(level>0 && bound(ctx.currentTime)<1 && bound(end)+previousPeak<1);
  previous=src; previousGain=gain;
}
assert.equal(buffers.size,4,'Repeated sweeps should reuse four buffers');
assert.deepEqual(shopGain.gain.events,bedEvents);
assert.equal(shop.out,shopGain); assert.equal(speech.out,speechGain);
assert.equal(speechGain.gain.value,speechVolume); assert.equal(speech.stopTime,undefined);
previous.onended(); assert.equal(previous.out,null);
ctx.currentTime+=.3; sound.soften(true); sound.crinkle(3,0);
const soft=ctx.sources.at(-1).out;
const softLevel=soft.out.gain.events.at(-1)[1];
assert.ok(soft.frequency.value<firstCutoff && softLevel>0 && softLevel<firstLevel*.25);
sound.soften(false);

// Focus opens up the filtered voice and moves it towards the listener.
sound.focus(0,-1); sound.voice('greenMan',true); await settle();
const masked=ctx.sources.at(-1).out, voice=masked.out, pan=voice.out;
assert.equal(masked.type,'lowpass'); assert.equal(pan.out,master);
assert.ok(pan.pan.value<0);
sound.focus(1,0);
assert.ok(masked.frequency.events.at(-1)[1]>masked.frequency.value);
assert.ok(voice.gain.events.at(-1)[1]>voice.gain.value);
close(pan.pan.events.at(-1)[1],0);
sound.voice('stop');

for(const [kind,side] of [['glass',-1],['warm',1]]) {
  const offset=ctx.tones.length;
  sound.musicalTone(220,.21,1.1,.15,kind);
  const parts=ctx.tones.slice(offset);
  assert.equal(parts.length,4); close(parts[0].frequency.value,220);
  const stereo=parts[0].out.out;
  assert.ok(stereo.out===master && Math.sign(stereo.pan.value)===side);
  for(const o of parts) {
    close(o.startTime,ctx.currentTime+.21);
    const env=o.out.gain.events;
    assert.deepEqual(env.map(e=>e[0]),['set','linear','exp','exp']);
    assert.ok(env[0][1]===0 && env[1][1]>env[2][1] && env[2][1]>env[3][1]);
    assert.ok(env.every((e,i)=>i===0?e[2]===o.startTime:e[2]>env[i-1][2]));
    assert.ok(o.stopTime>env.at(-1)[2] && o.stopTime-o.startTime<1.12);
    o.onended();
  }
  assert.equal(stereo.out,null);
}
sound.mute(true); silent(); assert.equal(master.gain.events.at(-1)[1],0);
sound.mute(false); sound.pause(true); silent(); assert.equal(ctx.state,'suspended');
// Check the original score in parallel with a stereo room, including a replay.
let track,hall,connections=0;
ctx.createMediaElementSource=media=>{
  connections++;
  return track=node({media,outputs:new Set(),connect(target){this.outputs.add(target);return target},
    disconnect(target){this.outputs.delete(target)}});
};
ctx.createConvolver=()=>hall=node({});
sound.start(); sound.volume(.45); sound.mix(0,0,0); sound.end(0); sound.end(8);
assert.ok(track.outputs.has(ctx.destination)&&track.outputs.size===2);
assert.equal(track.media.paused,false); close(track.media.volume,.27);
const [l,r]=[0,1].map(i=>hall.buffer.getChannelData(i));
assert.ok(peak(l.subarray(0,.06*ctx.sampleRate))===0 && rms(l,r)>.02);
assert.ok(rms(l.subarray(5000,15000))>20*rms(l.subarray(-12000)));
const wet=()=>hall.out.gain.events.at(-1)[1];
close(wet(),.48); sound.end(105); close(track.media.volume,.27);
sound.mute(true); close(wet(),0); assert.equal(track.media.paused,true);
sound.mute(false); close(wet(),.48); sound.pause(true); close(wet(),0);
sound.pause(false); sound.volume(.2); close(track.media.volume,.12);
sound.mix(0,0,0); close(wet(),0); assert.equal(track.outputs.size,1);
sound.end(0); sound.end(86); close(track.media.volume,.12); close(wet(),.48);
assert.equal(track.outputs.size,2); assert.equal(connections,1);
console.log('PASS · original score + stereo decay, constant level for 105s, mute, pause, volume and replay');
console.log('PASS · 16 carton clips, peak 0.76, RMS '+Math.min(...levels).toFixed(3)+'–'+Math.max(...levels).toFixed(3)+
  ', 24 rapid inspections, routing, softer audio, masked speech, tone scheduling, mute and pause');
