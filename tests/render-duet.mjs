// node tests/render-duet.mjs   (no packages, browser, or network)
// Render only the laundry duet, with one short spoken cue and no street or score.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import vm from 'node:vm';

const asset=name=>readFileSync(new URL('../dist/'+name,import.meta.url));
const destination=new URL('../On Our Way Home - Wash Duet 9.wav',import.meta.url);
const rate=44100, master={}, oscillators=[], speech=[];

// Retain the actual Web Audio graph and automation written by musicalTone()
// and voice(). We need only sine oscillators and one mono voice for this mix.
function node(options={}) {
  return Object.assign({
    connect(out) {this.out=out; return out},
    start(t=device.currentTime) {this.begin=t},
    stop(t=device.currentTime) {this.end=t}
  },options);
}
const device={
  currentTime:0, sampleRate:rate,
  createOscillator() {
    const osc=node({frequency:{},type:'sine'}); oscillators.push(osc); return osc;
  },
  createGain() {
    const events=[];
    return node({gain:{events,
      setValueAtTime:(v,t)=>events.push(['set',v,t]),
      linearRampToValueAtTime:(v,t)=>events.push(['linear',v,t]),
      exponentialRampToValueAtTime:(v,t)=>events.push(['exp',v,t])
    }});
  },
  createStereoPanner:()=>node({pan:{}}),
  createBufferSource() {const clip=node(); speech.push(clip); return clip},
  async decodeAudioData(wav) {
    assert.equal(wav.toString('ascii',8,16),'WAVEfmt ');
    assert.equal(wav.readUInt16LE(20),1); assert.equal(wav.readUInt16LE(22),1);
    assert.equal(wav.readUInt16LE(34),16);
    const r=wav.readUInt32LE(24), start=wav.indexOf('data',36)+8;
    const frames=wav.readUInt32LE(start-4)/2;
    const samples=Float64Array.from({length:frames},(_,i)=>wav.readInt16LE(start+2*i)/32768);
    return {samples,rate:r,duration:frames/r};
  }
};
const sandbox=vm.createContext({
  Audio:class {},fetch:async file=>({ok:true,arrayBuffer:async()=>asset(file)})
});
sandbox.window=sandbox;
const limit=asset('art.js').toString().match(/^const limit\s*=.*;/m)[0];
vm.runInContext(limit+'\nwindow.Ink={limit};',sandbox);
// Inject an output device in the isolated VM to bypass the ambient generators.
const audio=asset('sound.js').toString().replace(/}\)\(\);\s*$/,
  'window.connectStudio=(a,b)=>{ctx=a;master=b;muted=paused=false};})();');
vm.runInContext(audio,sandbox,{filename:'sound.js'});
vm.runInContext(asset('duet.js').toString(),sandbox,{filename:'duet.js'});
sandbox.connectStudio(device,master);
const {WashDuet:duet,ambient:sound}=sandbox;

// Normalized fingertip heights sampled along a rising and falling stroke on
// the 1280 x 840 laundry glass, using the game's camera before Mom arrives.
const H=840, camera={cy:.46*H,q:1};
const beats=[0,.48,.845,1.275,1.84,2.24,2.58,3.16];
const melody=[.758,.644,.532,.40,.307,.389,.55,.757].map(y=>duet.pitch(y,H,camera));
const intro=.18;
for(const [i,hz] of melody.entries()) {
  device.currentTime=intro+beats[i];
  duet.pluck(sound,hz,i);
}
device.currentTime+=.55;
sound.voice('followFish');
await new Promise(resolve=>setImmediate(resolve));
assert.equal(speech.length,1);
const cue=speech[0];
const echo={at:device.currentTime,beats,next:0,traced:true,strokeTimes:beats.slice(),aspect:1280/840,
  path:[.758,.644,.532,.40,.307,.389,.55,.757].map((y,i)=>[.24+.07*i,y])};
duet.compose(echo,melody,true,sound);
// Keep a little air after the complete line in this standalone edit.
echo.at+=Math.max(0,cue.buffer.duration+.22-echo.lead);
for(let frame=0;frame/60<echo.duration;frame++) {
  device.currentTime=echo.at+frame/60;
  duet.play(echo,device.currentTime,sound);
}
assert.equal(echo.nextTone,echo.score.length);
const length=Math.ceil((echo.at+echo.duration+.22)*rate);
assert.ok(length/rate>=14 && length/rate<=18);
const left=new Float64Array(length), right=new Float64Array(length);
for(const osc of oscillators) {
  const env=osc.out.gain.events, stereo=osc.out.out;
  assert.equal(osc.type,'sine'); assert.equal(stereo.out,master);
  assert.ok(osc.end*rate<length);
  const angle=(1+stereo.pan.value)*Math.PI/4;
  const l=Math.cos(angle),r=Math.sin(angle),omega=2*Math.PI*osc.frequency.value;
  assert.deepEqual(env.map(e=>e[0]),['set','linear','exp','exp']);
  let j=1;
  for(let i=Math.ceil(osc.begin*rate);i<osc.end*rate;i++) {
    const t=i/rate;
    while(j<env.length-1 && t>env[j][2])j++;
    const [,a,t0]=env[j-1],[kind,b,t1]=env[j],u=Math.min(1,(t-t0)/(t1-t0));
    const gain=kind==='linear'?a+(b-a)*u:a*(b/a)**u;
    const v=gain*Math.sin(omega*(t-osc.begin));
    left[i]+=l*v; right[i]+=r*v;
  }
}

// The unmasked voice feeds the stereo bus at equal level on both sides.
// Half-sample interpolation uses a Hann-windowed sinc for the 22.05 kHz WAV.
assert.equal(cue.out.out,master); assert.equal(cue.buffer.rate*2,rate);
const {samples}=cue.buffer;
const taps=Array.from({length:32},(_,k)=>{
  const x=Math.PI*(k-15.5);
  return Math.sin(x)/x*(.5+.5*Math.cos(x/16));
});
const total=taps.reduce((a,b)=>a+b,0);
for(let i=0;i<samples.length*2;i++) {
  const j=i>>1, k=Math.round(cue.begin*rate)+i;
  const value=i%2?taps.reduce((v,c,n)=>v+c*(samples[j+n-15]??0),0)/total:samples[j];
  left[k]+=value*cue.out.gain.value; right[k]+=value*cue.out.gain.value;
}

// Use a single gain for the complete mix, retaining all relative levels.
const peak=left.reduce((p,v,i)=>Math.max(p,Math.abs(v),Math.abs(right[i])),0);
assert.ok(Number.isFinite(peak) && peak>0);
const scale=32767*10**(-1.5/20)/peak;
const wav=Buffer.alloc(44+4*length);
wav.write('RIFF'); wav.writeUInt32LE(wav.length-8,4); wav.write('WAVEfmt ',8);
wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(2,22);
wav.writeUInt32LE(rate,24); wav.writeUInt32LE(rate*4,28);
wav.writeUInt16LE(4,32); wav.writeUInt16LE(16,34);
wav.write('data',36); wav.writeUInt32LE(4*length,40);
for(let i=0;i<length;i++) {
  wav.writeInt16LE(Math.round(scale*left[i]),44+4*i);
  wav.writeInt16LE(Math.round(scale*right[i]),46+4*i);
}
writeFileSync(destination,wav);
console.log({melody,notes:echo.score.length,partials:oscillators.length,voice:cue.begin,
  voiceEnd:cue.begin+cue.buffer.duration,reply:echo.at+echo.lead,coda:echo.at+echo.coda,seconds:length/rate});
