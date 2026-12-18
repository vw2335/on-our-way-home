// Run with node tests/check.mjs. No browser, packages or real save data needed.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = file => readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
// The V9 walk and its completion record are independent of a previous V8 walk.
const store = new Map([['our-way-home.preview8.ending','yes']]), events = new EventTarget();
const document = Object.assign(new EventTarget(), {createElement: element});
const sandbox = vm.createContext({
  AbortController, document, innerWidth: 1024, innerHeight: 840, devicePixelRatio: 1,
  ResizeObserver: class {observe() {} disconnect() {}},
  matchMedia: () => ({matches: sandbox.coarse}),
  addEventListener: events.addEventListener.bind(events),
  removeEventListener: events.removeEventListener.bind(events),
  localStorage: {getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value)}
});
sandbox.window = sandbox;

// Controllers run their actual render loops. Only the raster operations are inert.
const noop = () => {};
const gradient = () => ({addColorStop: noop});
const g = {globalAlpha: 1, filter: 'none', createLinearGradient: gradient, createRadialGradient: gradient};
for (const op of ['save','restore','translate','scale','rotate','transform','beginPath','rect','arc',
  'clip','moveTo','lineTo','stroke','fill','drawImage','closePath','ellipse','fillRect','fillText']) g[op]=noop;
const pens = {g, tau: 2*Math.PI, on: () => pens, at: (x,y,z,paint) => paint(), wash: gradient,
  box: noop, path: noop, poly: noop, text: noop, line: noop, oval: noop};
const limit = (v,low=0,high=1) => Math.max(low,Math.min(high,v));
const ease = v => limit(v)**2*(3-2*limit(v));
const release = code => events.dispatchEvent(Object.assign(new Event('keyup'), {code}));
const pointer = {button: 0, isPrimary: true, pointerId: 7, pointerType: 'touch', detail: 1, preventDefault() {}};

// Enough DOM for the scenes' class and tag lookups, focus, and pointer capture.
function element(tag) {
  const captured = new Set();
  const el = Object.assign(new EventTarget(), {
    tag, children: [], dataset: {}, style: {}, attrs: {}, hidden: false,
    classList: {toggle() {}, add() {}}, className: '',
    contains(node) { return this === node || this.children.some(c => c.contains(node)); },
    setAttribute(name, value) { this.attrs[name] = String(value); },
    getAttribute(name) { return this.attrs[name] ?? null; },
    getBoundingClientRect() { return {left:0, top:0, width:sandbox.innerWidth, height:sandbox.innerHeight}; },
    getContext: () => g,
    setPointerCapture(id) { captured.add(id); },
    hasPointerCapture(id) { return captured.has(id); },
    releasePointerCapture(id) { captured.delete(id); },
    focus() {
      if (document.activeElement === this) return;
      document.activeElement?.onblur?.(); document.activeElement = this; this.onfocus?.();
    },
    append(...nodes) { for (const node of nodes) node.parent=this; this.children.push(...nodes); },
    prepend(node) { node.parent=this; this.children.unshift(node); },
    remove() { if (this.parent) this.parent.children=this.parent.children.filter(x => x!==this); },
    replaceChildren(...next) { this.children = []; this.append(...next); },
    matches(selector) {
      if (selector === ':focus-visible') return document.activeElement === this;
      return selector.startsWith('.') ? this.className.split(/\s+/).includes(selector.slice(1)) : this.tag===selector;
    },
    querySelectorAll(selector) {
      return this.children.flatMap(child => [...(child.matches(selector)?[child]:[]),...child.querySelectorAll(selector)]);
    },
    querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  });
  // Scene templates contain balanced tags with quoted attributes.
  Object.defineProperty(el, 'innerHTML', {set(html) {
    this.replaceChildren();
    const stack=[this];
    for (const [,close,kind,attrs] of html.matchAll(/<(\/?)([a-z0-9]+)\b([^>]*)>/gi)) {
      if (close) { stack.pop(); continue; }
      const child=element(kind);
      child.hidden=/\bhidden\b/.test(attrs);
      for (const [,key,value] of attrs.matchAll(/([a-z0-9-]+)="([^"]*)"/gi)) child.setAttribute(key,value);
      child.className=child.attrs.class??'';
      stack.at(-1).append(child);
      if (!attrs.endsWith('/') && !['br','img','input'].includes(kind)) stack.push(child);
    }
  }});
  return el;
}
const rng = source('art.js').match(/^const rng\s*=.*;/m)?.[0];
assert.ok(rng, 'Could not find the production random number generator');
vm.runInContext(rng + '\nwindow.Ink = { rng };', sandbox);
Object.assign(sandbox.Ink, pens, {canvas:element('canvas'), limit, ease});
Object.assign(sandbox, {walker:noop, town:noop, stops:{packet:noop,ear:noop}});
for (const [file, name] of [['memory.js'], ['duet.js'], ['cloth.js'], ['laundry.js'], ['crossing.js', 'score'], ['market.js', 'stock']]) {
  // Expose private generators only in this VM. Nothing is written into dist.
  const code = source(file).replace(/}\)\(\);\s*$/, name ? `window.${name} = ${name};\n})();` : '})();');
  vm.runInContext(code, sandbox, {filename: file});
}
const {score, stock, Journey, Crossing, Laundry, Market} = sandbox;
const seeds = [0, 1, 0x7fffffff, 0x80000000, 0xffffffff];
for (let i = 1; i <= 1024; i++) seeds.push(Math.imul(i, 0x9e3779b1) >>> 0);
const noiseSeeds = new Map(), reds = new Set(), greens = new Set();
const shelves = new Map([[5, new Set()], [7, new Set()], [9, new Set()]]);
for (const seed of seeds) {
  const day = score(seed);
  assert.deepEqual(day, score(seed), 'Unstable crossing on day ' + seed);
  assert.deepEqual(score(seed, 1), score(seed, 1), 'Unstable second cycle on day ' + seed);
  assert.notDeepEqual(day, score(seed, 1));
  assert.ok(day.red >= 8.75 && day.red <= 10 && day.green >= 15 && day.green <= 17);
  assert.ok(score(seed,1).red > 0 && score(seed,1).green > 6.5);
  reds.add(day.red); greens.add(day.green);
  noiseSeeds.set(day.rush, seed);
  for (const [cols, positions] of shelves) {
    const shelf = stock(seed, cols);
    assert.deepEqual(shelf, stock(seed, cols), 'Unstable market on day ' + seed);
    assert.equal(shelf.items.length, cols * 3);
    assert.equal(shelf.items.filter(item => item.name === 'Sunrise Oats').length, 1);
    assert.equal(shelf.items[shelf.target].name, 'Sunrise Oats');
    assert.equal(shelf.row, Math.floor(shelf.target / cols));
    const row = shelf.items.slice(shelf.row * cols, (shelf.row + 1) * cols);
    assert.ok(row.some(item => item.flavour && item.flavour !== 'Oats'), 'A row cue must leave a real choice');
    positions.add(shelf.target);
  }
}
assert.deepEqual([...noiseSeeds.keys()].sort(), ['brakes', 'voices']);
assert.ok(reds.size > 1 && greens.size > 1);
for (const [cols, positions] of shelves) assert.equal(positions.size, cols * 3);

const dt=.05;
function play(scene, {seed=93, width=1024, touch=false, quiet=false, clearLabels=false}={}) {
  sandbox.innerWidth=width; sandbox.coarse=touch;document.activeElement=null;
  const root=element('section'), memory=Journey.fresh(seed);
  const voices=[], notes=[], levels=[], tones=[], ducks=[], rustles=[];
  let ticks=0, done=0, paused=false;
  const ctx={seed,root,memory,quiet,clearLabels,isPaused:()=>paused,done:()=>done++,
    sound:{voice:key=>voices.push(key),note:(i,reply)=>notes.push({i,reply,t:ticks*dt}),
      musicalTone:(hz,delay,duration,gain,kind)=>tones.push({hz,t:ticks*dt+delay,duration,gain,kind}),
      duck:seconds=>ducks.push(seconds),crinkle:(index,pan)=>rustles.push({index,pan}),
      shop:v=>levels.push(v),step:noop,touch:noop}};
  scene.enter(ctx);
  function advance(seconds) {
    for(let i=0;i<Math.round(seconds/dt);i++) scene.draw(width,840,++ticks*dt,dt);
  }
  function exit(button) {
    assert.ok(!button.hidden);
    paused=true; button.onclick(); assert.equal(done,0);
    paused=false; button.onclick(); assert.equal(done,1);
    scene.leave(); assert.ok(root.hidden);
  }
  return {ctx,root,memory,voices,notes,levels,tones,ducks,rustles,advance,exit,get done(){return done;}};
}

// Compare the played frequencies and intervals with the notes that Mom answers.
// The final four tones are the closing chord, separate from the original phrase.
function checkDuet(memory,tones,pluckCount){
  const {beats,melody}=memory;
  const n=Math.min(12,pluckCount);
  assert.equal(beats.length,n);
  assert.equal(melody.length,n);
  const played=tones.slice(0,pluckCount);
  assert.ok(played.every(event=>event.kind==='glass'));
  assert.deepEqual([...melody],played.slice(-n).map(note=>note.hz));
  assert.ok(tones.every(t=>t.hz>0 && Number.isFinite(t.hz) && t.duration>0 && t.gain>0 && t.gain<1));
  const echo=tones.slice(pluckCount,-4);
  const warm=echo.filter(event=>event.kind==='warm'), glass=echo.filter(event=>event.kind==='glass');
  assert.deepEqual(warm.map(note=>note.hz),Array.from(melody,hz=>hz/2));
  assert.deepEqual(glass.map(note=>note.hz),[...melody]);
  for(let i=0;i<n;i++){
    assert.ok(Math.abs(warm[i].t-warm[0].t-1.55*beats[i])<=dt+1e-6,'Mom keeps the same relative pauses at her gentler tempo');
    assert.ok(Math.abs(glass[i].t-warm[i].t-.34)<=dt+1e-6,'The two registers share one rhythm');
  }
  const last=melody.at(-1);
  assert.deepEqual(tones.slice(-4).map(n=>n.hz),[last/2,last*.75,last,last/2]);
}
// Route synthetic palm positions through the production water, pitch and
// response code. The separate hands.mjs suite checks the camera lifecycle.
{
  let state,palm,active=false,closed=false,stops=0;
  sandbox.into=()=>{};
  sandbox.WashHand={mount(btn,report,track){
    state=value=>{active=value!=='off';report(value)};palm=track;
    return {stop(){if(active){stops++;state('off')}},close(){closed=true}};
  }};
  const walk=play(Laundry),{root,tones,advance,memory}=walk;
  const button=root.querySelector('.wash-walk');
  advance(.6);state('loading');advance(3);state('live');
  palm(0,0);advance(.2);palm(.015,.01);
  assert.equal(tones.length,0,'A resting hand cannot start a tune');
  for(let i=0;i<18;i++){
    advance(.12);
    palm(.67*Math.cos(i*.26),.68*Math.sin(i*.26));
  }
  assert.ok(tones.length>=4&&memory.swirls===1,'Palm movement plays notes and draws a path');
  advance(4);assert.equal(stops,1,'Hand tracking closes when Mom returns');
  assert.ok(!active);
  const noteCount=tones.length;palm(.1,.2);palm(.9,.99);
  assert.equal(tones.length,noteCount,'Late camera frames ignored');
  advance(4);assert.ok(!button.hidden&&memory.shared&&memory.trail.length>0);
  assert.deepEqual(walk.voices,['followFish']);
  assert.ok(tones.some(n=>n.kind==='warm'));
  walk.exit(button);assert.ok(closed);
  delete sandbox.WashHand;
}
// Equal-height sweeps away from the yellow sock must also make a tune.
// Repeat the exact same motion with different walks, then check the echo.
function sweep(seed,hand=false){
  let palm,report;
  sandbox.into=()=>{};
  if(hand)sandbox.WashHand={mount(_btn,state,track){
    report=state;palm=track;return {stop(){state('off')},close(){}};
  }};
  const p=play(Laundry,{seed}),canvas=sandbox.Ink.canvas;
  p.advance(.45);
  if(hand)report('live');
  for(let i=0;i<=32;i++){
    const x=-.68+i*.0425;
    if(hand)palm(x,0);
    else canvas.dispatchEvent(Object.assign(new Event('pointermove'),{...pointer,
        pointerType:'mouse',buttons:0,clientX:512+x*257,clientY:840*.46}));
    p.advance(.095);
  }
  const notes=p.tones.map(t=>t.hz);
  assert.ok(notes.length>=5&&new Set(notes).size>=3,'A horizontal gesture should make a varied phrase');
  assert.ok(notes.every((hz,i)=>i===0||hz!==notes[i-1]));
  p.advance(1);assert.equal(p.tones.length,notes.length,'A still hand must leave a rest');
  p.advance(22);checkDuet(p.memory,p.tones,notes.length);
  p.exit(p.root.querySelector('.wash-walk'));delete sandbox.WashHand;
  return notes;
}
for(const hand of [false,true]){
  const a=sweep(96,hand);
  assert.deepEqual(a,sweep(96,hand));
  assert.notDeepEqual(a,sweep(2099,hand));
}
const laundryCases=['watch','beat','followFish','cancel','pitch','hover','held','rapid'];
for(const action of laundryCases){
  const touch=action==='followFish'||action==='held';
  const width=touch?390:1024, height=840;
  let sea,washTime,elapsed=0,readyAt;
  sandbox.into=(...args)=>{sea=args.at(-1);washTime=args[3]};
  const session=play(Laundry,{touch,quiet:action==='cancel',width});
  const {root,memory,voices,tones,ducks}=session;
  const button=root.querySelector('.wash-walk'),canvas=sandbox.Ink.canvas;
  const point=(type,x,y,mouse=false)=>canvas.dispatchEvent(Object.assign(new Event(type),{
    ...pointer,pointerType:mouse?'mouse':'touch',buttons:mouse?0:1,clientX:x,clientY:y
  }));
  const tap=(x,y)=>{point('pointerdown',x,y);point('pointerup',x,y)};
  // Check every rendered frame. A fleeting button at a phrase boundary is a failure.
  function advance(duration){
    for(let i=0;i<Math.round(duration/dt);i++){
      session.advance(dt);elapsed+=dt;
      if(!button.hidden)readyAt??=elapsed;
      if(readyAt!==undefined)assert.ok(!button.hidden&&root.contains(button),'Walk on vanished during '+action);
    }
  }
  const deadline=action==='watch'?13.5:10;
  function waitForExit(){
    while(readyAt===undefined&&elapsed<deadline-1e-6)advance(dt);
    assert.ok(readyAt<=deadline+1e-6,'No timely exit for '+action);
    assert.equal(session.done,0,'A reply must not walk away for the player');
    assert.equal(canvas.hasPointerCapture(pointer.pointerId),false);
  }
  function missControls(){
    const n=tones.length;
    // The hint, the pavement around Walk on, and the corners are outside the drum.
    for(const [x,y] of [[width/2,818],[width-6,798],[8,54],[width-8,85]]){
      point('pointermove',x,y,true);tap(x,y);
    }
    assert.equal(tones.length,n,'A missed control cannot play a note');
    assert.equal(canvas.hasPointerCapture(pointer.pointerId),false);
  }
  advance(.5);
  assert.equal(sea.open,0);assert.equal(sea.whale,0);assert.ok(button.hidden);
  Laundry.key('Enter');assert.equal(session.done,0);
  missControls();
  if(action==='watch'){
    advance(4);assert.equal(sea.open,0);
    advance(1);assert.ok(sea.open>0&&sea.open<1&&sea.whale===0);
    advance(1.6);assert.ok(sea.whale>.95&&button.hidden);
  }else if(action==='beat'){
    Laundry.key('Space');advance(.35);Laundry.key('Space');advance(.6);Laundry.key('Space');
    advance(3);assert.ok(sea.whale>.95);
  }else if(action==='pitch'){
    // All fourteen points lie on the glass. Keep the last twelve notes and their timing.
    for(const y of [143,596,240,450,182,610,340,520,285,470,586,430,350,186]){
      tap(width/2,y);advance(.3);
    }
    assert.equal(tones.length,14);
    assert.ok(tones[0].hz>tones[1].hz,'Higher touches play higher notes');
  }else if(action==='followFish'||action==='cancel'){
    const x=width/2-42;
    point('pointerdown',x,263);
    assert.ok(canvas.hasPointerCapture(pointer.pointerId));
    if(action==='cancel')point('pointercancel',x,263);
    else{
      for(let i=1;i<=9;i++){advance(.15);point('pointermove',x+10*i,263+24*i)}
      point('pointerup',x+90,479);
    }
    assert.ok(!canvas.hasPointerCapture(pointer.pointerId));
  }else if(action==='hover'){
    // Follow the rendered sock, with no press or implicit touch capture.
    const cx=width/2,cy=.46*height,z=Math.min(height/840,Math.max(width/1030,height/1470));
    point('pointermove',cx,cy,true);assert.equal(tones.length,0,'Ordinary mouse movement is silent');
    for(let i=0;i<17;i++){
      const sock=sandbox.ClothSea.place(sea.angle,0,sea.open,sea.cloth);
      point('pointermove',cx+sock.x*z,cy+sock.y*z,true);
      assert.ok(!canvas.hasPointerCapture(pointer.pointerId));
      advance(.15);
    }
    point('pointerleave',cx,cy,true);
    assert.ok(tones.length>1&&sea.open>.99&&memory.swirls===1);
  }else{
    // Repeat the two V7 stalls without waiting for a quiet gap or pointerup.
    if(action==='held')point('pointerdown',width/2,350);
    for(let i=0;i<190&&readyAt===undefined;i++){
      if(action==='held')point('pointermove',width/2+110*Math.cos(i*.16),380+94*Math.sin(i*.19));
      else if(i%6===0)tap(width/2,320+80*Math.cos(i*.08));
      advance(dt);
    }
    waitForExit();
    assert.equal(memory.shared,true);
    assert.equal(memory.melody.length,memory.beats.length);
    assert.ok(memory.melody.length>2);
    if(action==='held'){
      assert.equal(memory.trail.length,48);
      assert.equal(memory.trailTimes.length,memory.trail.length);
      assert.ok(memory.trailTimes.at(-1)>5&&memory.trailTimes.at(-1)<6.1);
      point('pointerup',width/2,816);
    }else assert.equal(memory.trail.length,0);
    // Leave as soon as Mom sounds the first note, well before the final chord.
    assert.equal(tones.filter(n=>n.kind==='warm').length,1);
    assert.equal(tones.filter(n=>n.kind==='air').length,0);
    const phrase=JSON.stringify([memory.beats,memory.melody,memory.trail,memory.trailTimes]);
    session.exit(button);
    assert.ok(memory.laundry&&memory.shared);
    assert.equal(JSON.stringify([memory.beats,memory.melody,memory.trail,memory.trailTimes]),phrase);
    continue;
  }
  const plucks=tones.length;
  while(!voices.length&&elapsed<deadline)advance(dt);
  const traced=action==='followFish'||action==='hover';
  const line=action==='watch'?'watch':traced?'followFish':'beat';
  assert.deepEqual(voices,[line]);
  const voiceAt=elapsed;
  assert.ok(button.hidden&&!memory.shared);
  if(action!=='watch'){
    advance(1.6);
    assert.ok(sea.duetLevel>.95&&button.hidden);
    assert.ok(ducks.some(seconds=>seconds>9),'Make room for the musical answer');
  }
  waitForExit();
  if(action!=='watch'){
    const answer=tones.find(note=>note.kind==='warm');
    assert.ok(answer&&Math.abs(answer.t-voiceAt-1.84)<=dt+1e-6);
    assert.ok(readyAt>=answer.t&&readyAt-answer.t<.15,'The first heard note enables Walk on');
    assert.ok(memory.shared&&memory.beats.length>0&&sea.cloth>.98);
    const before=washTime,angle=sea.angle;
    advance(4.65);
    if(action==='cancel')assert.ok(washTime===before&&angle===sea.angle,'Reduced motion keeps the drum still');
    else assert.ok(Math.abs(sea.angle-angle-.58*(washTime-before))<.01,'The motor keeps its own tempo');
  }
  advance(12);
  assert.equal(memory.waited,action==='watch');
  assert.equal(memory.shared,action!=='watch');
  assert.equal(memory.swirls,Number(traced));
  assert.equal(memory.trail.length>0,traced);
  assert.equal(session.done,0);
  missControls();
  const count=tones.length;
  advance(2);assert.equal(tones.length,count,'A miss cannot queue another duet');
  if(action==='watch')assert.equal(tones.length+memory.melody.length+memory.beats.length,0);
  else checkDuet(memory,tones,plucks);
  if(action==='pitch'){
    for(const [i,time] of memory.beats.entries())assert.ok(Math.abs(time-.3*i)<1e-6);
  }
  if(traced){
    assert.equal(memory.trail.length,memory.trailTimes.length);
    assert.ok(Math.abs(memory.trailTimes.at(-1)-(action==='hover'?2.4:1.35))<1e-6);
    if(action==='followFish')assert.ok(memory.melody[0]>memory.melody.at(-1));
  }
  if(action==='hover'){
    // After the camera returns to the street, a second hover can play a
    // new phrase. Moving down toward Walk on must release it without a tap.
    const radius=Math.min(.304*height,.416*width),q=radius/398;
    const y=Math.min(.468*height,.665*height-.9*radius);
    const sock=sandbox.ClothSea.place(sea.angle,0,sea.open,sea.cloth);
    point('pointermove',width/2+sock.x*q,y+sock.y*q,true);
    point('pointermove',width/2,813,true);
    assert.equal(tones.length,count+1);
    advance(3.3);
    assert.ok(tones.slice(count).some(n=>n.kind==='warm')&&!button.hidden);
    assert.equal(memory.trail.length,0,'A new single note clears the previous drawn gesture');
  }
  if(action==='beat'){
    assert.equal(plucks,3);
    for(const [i,t] of [0,.35,.95].entries())assert.ok(Math.abs(memory.beats[i]-t)<1e-6);
    const start=tones.length;
    Laundry.key('Space');advance(.4);Laundry.key('Space');advance(3);
    assert.ok(!button.hidden&&tones.slice(start).some(n=>n.kind==='warm'),'A second duet keeps the exit');
    advance(9);
    assert.equal(memory.oneMore,true);
    assert.equal(memory.beats.length,2,'A new phrase replaces the first one');
    assert.ok(Math.abs(memory.beats[1]-.4)<1e-6);
    checkDuet(memory,tones.slice(start),2);
  }
  assert.deepEqual(voices,[line],'Only one spoken reply per visit');
  session.exit(button);assert.equal(memory.laundry,true);
}

// A quick flick gets time to breathe. A longer gesture keeps its rests as well
// as its direction. Its recorded input times never inherit the playback tempo.
for(const times of [[0,.03,.06,.12],[0,2.75,7.6,9.24]]){
  const echo={at:0,beats:[0,.38,.95],traced:true,strokeTimes:times.slice(),
    path:[[0,.5],[.3,.6],[.3,.6],[.83,.31]],next:0,aspect:1.4};
  sandbox.WashDuet.compose(echo,[440,587.33,440],true,{});
  assert.ok(echo.follow>=5.4 && echo.follow>=times.at(-1)*1.55);
  assert.ok(Math.abs(echo.arrival[2]-echo.arrival[1]-(times[2]-times[1])*1.55)<1e-6);
  if(times[1]<1)assert.equal(echo.rest,null);
  else{
    assert.equal(echo.rest.i,1);
    assert.equal(echo.rest.at,echo.arrival[1]);
    assert.equal(echo.rest.until,echo.arrival[2]);
  }
  assert.deepEqual(echo.strokeTimes,times);
  assert.deepEqual(echo.beats,[0,.38,.95]);
  assert.ok(echo.duration>echo.lead+echo.follow+2);
}

for (const mode of ['touch','keyboard','mouse','clear']) {
  const touch=mode==='touch'||mode==='clear', width=touch?390:mode==='keyboard'?800:1280;
  const session=play(Market,{width,touch,quiet:mode==='clear',clearLabels:mode==='clear'});
  const {root,memory,voices,notes,levels,rustles,advance,ctx}=session;
  const cols=touch?5:width<910?7:9, {target,items}=stock(ctx.seed,cols);
  const buttons=root.querySelectorAll('.mk-product');
  assert.equal(buttons.length,cols*3);
  const box=buttons[target];
  const tap=b=>{b.onpointerdown(pointer);b.focus();b.onclick(pointer)};
  advance(.2);
  assert.equal(rustles.length,0,'The shelf is silent until a box is inspected');
  if(mode==='touch'){
    const wrong=buttons[items.findIndex(item=>item.flavour&&item.flavour!=='Oats')];
    tap(wrong);advance(.1);tap(wrong);
    assert.deepEqual(rustles.map(r=>r.index),[buttons.indexOf(wrong)],'Focus and confirmation do not replay a rustle');
    assert.match(root.querySelector('p').textContent,/Same sun/);
    advance(10.5); const hand=root.querySelector('.mk-hand');
    assert.ok(hand && !hand.hidden);hand.onclick();
    assert.equal(root.querySelector('.mk-hand'),null);
    const door=root.querySelector('.mk-break'),ask=root.querySelector('.mk-ask');
    const beforeBreak=rustles.length;
    assert.ok(door&&!door.hidden&&ask&&!ask.hidden);
    door.onclick(pointer);advance(4.1);
    assert.ok(root.querySelector('.mk-shelves').hidden);
    assert.ok(levels.at(-1)<.15);
    assert.equal(memory.market,null);
    assert.equal(root.querySelector('.mk-leave'),null);
    advance(10);assert.equal(memory.market,null);
    door.onclick(pointer);advance(4.3);
    assert.equal(root.querySelectorAll('.mk-product')[target],box);
    assert.ok(!root.querySelector('.mk-shelves').hidden);
    assert.equal(rustles.length,beforeBreak);
    assert.ok(levels.at(-1)>.5);
    ask.onclick();assert.ok(root.querySelector('.mk-hand'));
    ask.onclick();assert.equal(root.querySelector('.mk-hand'),null);
    tap(box);assert.equal(memory.market,null,'One tap cannot select a blurred box');
    tap(box);assert.equal(memory.market,null,'A second tap before a frame cannot select it either');
    advance(.1);tap(box);
    assert.equal(rustles.length,2);
    assert.equal(memory.market.rowDismissed,true);
    assert.equal(memory.market.compared,1);
    assert.equal(memory.market.breaks,1);
    assert.ok(memory.market.returnedFromDoor&&memory.market.askedForHelp);
  }else if(mode==='mouse'){
    const mouse={pointerType:'mouse',buttons:0};
    for(const i of [0,4,8]){
      buttons[i].onpointerenter(mouse);buttons[i].onpointermove(mouse);
      buttons[i].focus();advance(.1);
      buttons[i].onpointerleave(mouse);
    }
    assert.deepEqual(rustles,[{index:0,pan:-1},{index:4,pan:0},{index:8,pan:1}]);
    box.onpointerenter({pointerType:'mouse',buttons:0});advance(.1);
    ctx.clearLabels=true;advance(.1);
    ctx.clearLabels=false;advance(.1);
    box.onclick({detail:1,pointerType:'mouse'});
    assert.equal(memory.market,null,'Switching the glare setting invalidates stale focus');
    const list=root.querySelector('.mk-list');
    list.onpointerdown();list.focus();list.onclick({detail:1});
    assert.equal(list.getAttribute('aria-expanded'),'true');
    Market.key('KeyB');advance(4);Market.key('KeyB');advance(4);
    assert.equal(list.getAttribute('aria-expanded'),'true');
    box.onpointerenter({pointerType:'mouse',buttons:0});advance(.1);
    const e={...pointer,pointerType:'mouse'};
    const count=rustles.length;
    box.onpointerdown(e);box.focus();box.onclick(e);
    assert.equal(rustles.length,count,'Pressing the inspected packet cannot double its rustle');
    assert.equal(memory.market.help,'picture');
  }else if(mode==='keyboard'){
    advance(15);assert.equal(root.querySelector('.mk-hand'),null);
    advance(1.5);assert.ok(root.querySelector('.mk-hand'));
    assert.equal(buttons.filter(b=>b.disabled).length,0);
    for(let i=0;i<=target;i++){
      Market.key('ArrowRight');
      assert.equal(document.activeElement,buttons[i]);
      assert.equal(buttons.filter(b=>b.tabIndex===0).length,1);
      assert.equal(rustles.length,i+1,'Each move and resulting focus are a single inspection');
    }
    assert.equal(document.activeElement,box);
    Market.key('Enter');assert.equal(memory.market,null);
    advance(.1);Market.key('Enter');
    assert.equal(memory.market.help,'row');
  }else tap(box);
  assert.equal(rustles.at(-1).index,target);
  for(const {index,pan} of rustles)assert.ok(Math.abs(pan-(2*(index%cols)/(cols-1)-1))<1e-6);
  if(mode==='clear')assert.equal(rustles.length,1);
  assert.equal(memory.market.found,true);
  assert.equal(memory.market.paid,false);
  const walk=root.querySelector('.mk-walk'), exit=root.querySelector('.mk-leave');
  assert.doesNotMatch(root.querySelector('.mk-hint').textContent,/\bD\b/);
  assert.equal(exit.textContent,'Walk on  →');
  assert.match(exit.getAttribute('aria-keyshortcuts'),/\bD\b/);
  if(mode==='keyboard')assert.equal(document.activeElement,walk,'After choosing a box focus moves to the doorway');
  assert.ok(exit.hidden);exit.onclick();assert.equal(session.done,0);
  advance(1.6);assert.ok(voices.includes('byDoor'));
  if(touch)walk.onpointerdown({...pointer,clientX:width*.9});else Market.key('KeyD');
  advance(1);assert.equal(memory.market.paid,false);
  advance(.3);assert.equal(memory.market.paid,true);
  advance(1.75);
  assert.ok(exit.hidden && !memory.market.reachedQuiet,'Wait for Mom to arrive');
  if(touch)walk.onpointerup();else release('KeyD');
  advance(2.5);assert.ok(memory.market.reachedQuiet && !exit.hidden);
  const threshold=levels.at(-1);
  assert.ok(threshold>0 && threshold<.15);
  Market.key('ArrowLeft');advance(1);release('ArrowLeft');
  assert.ok(exit.hidden && levels.at(-1)>threshold);
  Market.key('ArrowRight');advance(3);release('ArrowRight');
  assert.deepEqual(notes.map(n=>n.i),[4],'Returning to the door cannot trigger a second payment');
  assert.equal(voices.filter(v=>v==='here').length,1);
  assert.equal(session.done,0,'Holding a direction cannot dismiss the scene automatically');
  if(mode==='touch')session.exit(exit);
  else{
    const exitKey=mode==='keyboard'?'KeyD':mode==='mouse'?'ArrowRight':'Space';
    assert.ok(!exit.hidden);
    assert.ok(Market.key(exitKey));assert.equal(session.done,1);
    Market.leave();assert.ok(root.hidden);
  }
  assert.equal(levels.at(-1),0);
}
sandbox.innerWidth=1024;sandbox.coarse=false;

// Capture only what the renderer receives. Inputs go through the real key,
// pointer and release paths. Time is the same scene clock used by the game.
function cross(seed, {wait=false, hand=false, shared=false, rest=false, touch=false, mouse=false, late=false, earlyEar=false}={}) {
  sandbox.coarse=touch;
  sandbox.innerWidth=touch?390:1024;
  const root=element('section'), memory=Journey.fresh(seed);
  memory.shared=shared;
  memory.beats=shared?[0,.38,.92]:[];
  memory.trail=shared?[[.29,.53],[.47,.36],[.68,.49]]:[];
  const noises=[],notes=[],speech=[],focus=[];
  let frame,seconds=0,done=0,paused=false,level,signals=0,firstGreen;
  const landmarks={handX:61,handY:48,size:54,callX:73,callY:36,callSize:56,
    earX:38,earY:56,earSize:58,momX:64,momY:44,momWidth:94,momHeight:148,
    lightX:77,lightY:19,lightWidth:72,lightHeight:90};
  sandbox.stops.corner=(_w,_h,_time,view)=>{
    frame=view;
    if(view.green)firstGreen??=seconds;
    assert.ok(view.green||view.progress===0,'Never enter the road on red');
    return {...landmarks};
  };
  const ctx={
    root,seed,memory,quiet:touch,fullText:touch&&shared,isPaused:()=>paused,
    streetSound:n=>{level=n},done:()=>{done++},
    sound:{step(){},voice:line=>speech.push(line),focus:n=>focus.push(n),intersection(){},
      brake:kind=>noises.push(kind),note:i=>notes.push(i),signal:()=>{signals++}}
  };
  const dt=.05;
  const tick=()=>{seconds+=dt;Crossing.draw(sandbox.innerWidth,840,seconds,dt)};
  function advance(duration) {
    for(let i=0;i<Math.ceil(duration/dt);i++)tick();
  }
  function until(condition,timeout,label) {
    for(let i=0;i<Math.ceil(timeout/dt)&&!condition();i++)tick();
    assert.ok(condition(),label+' ('+frame.listen.phase+' at '+seconds.toFixed(2)+'s)');
  }
  Crossing.enter(ctx);
  const road=root.querySelector('.cr-road'),palm=root.querySelector('.cr-hand');
  const exit=root.querySelector('.cr-leave'),call=root.querySelector('.cr-call');
  const goal=root.querySelector('.cr-goal');
  const phase=()=>frame.listen.phase;
  const pointerPlay=mouse||touch;
  // Aim at the percentage coordinates returned by the actual world-to-screen
  // contract. These deliberately differ from the center of the canvas.
  function hold(key,where,button=goal) {
    if(!pointerPlay){Crossing.key(key);return ()=>release(key)}
    const e={...pointer,pointerType:touch?'touch':'mouse',buttons:1,
      clientX:sandbox.innerWidth*landmarks[where+'X']/100,
      clientY:sandbox.innerHeight*landmarks[where+'Y']/100};
    assert.ok(button&&!button.hidden,'Missing target for '+where);
    assert.equal(button.style.left,landmarks[where+'X']+'%');
    assert.equal(button.style.top,landmarks[where+'Y']+'%');
    button.onpointerdown(e);
    // Presses are captured on the street so a finger may slide between targets.
    return ()=>road.onpointerup({...e,buttons:0});
  }
  tick();
  assert.ok(!frame.green&&palm.hidden&&exit.hidden&&call.hidden);
  call.onclick();Crossing.key('Space');release('Space');advance(11);
  assert.ok(!frame.requested&&frame.approach===0&&!frame.green,'Waiting cannot start a crossing');
  if(touch)road.onpointerdown(pointer);else Crossing.key('ArrowRight');
  advance(2.5);
  assert.ok(frame.approach>.90&&frame.approach<1&&call.hidden);
  until(()=>!call.hidden,.25,'The pedestrian button never appeared');
  assert.equal(frame.approach,1);
  assert.equal(call.style.left,'73%');assert.equal(call.style.top,'36%');assert.equal(call.style.width,'56px');
  release('ArrowRight');road.onpointerup(pointer);
  advance(12);
  assert.ok(!frame.requested&&!frame.green&&palm.hidden,'The curb cannot request a light');
  paused=true;call.onclick();Crossing.key('Enter');paused=false;
  assert.ok(!call.hidden&&signals===0);
  const calledAt=seconds;
  if(pointerPlay)call.onclick();else {Crossing.key('Space');release('Space')}
  assert.ok(call.hidden);assert.deepEqual(notes,[0]);
  call.onclick();assert.deepEqual(notes,[0],'Only one request per visit');
  if(earlyEar){advance(.3);Crossing.key('Space')}
  until(()=>phase()==='ear',1.3,'No ear cue');
  assert.ok(!frame.green&&frame.requested&&palm.hidden);
  if(!earlyEar){advance(.35);assert.equal(phase(),'ear','Waiting alone cannot cover the ear')}
  let letGo=earlyEar?()=>release('Space'):hold('Space','ear');
  advance(.3);assert.equal(phase(),'ear');
  until(()=>phase()==='mom1',.65,'Covering the ear never opened listening');letGo();
  assert.ok(palm.hidden);
  letGo=hold('ArrowRight','mom');
  advance(.75);assert.equal(phase(),'mom1');
  letGo();
  const clear=focus.at(-1);
  advance(.65);
  assert.equal(phase(),'mom1','Losing focus cannot complete a sentence');
  assert.equal(frame.progress,0);
  if(ctx.fullText){
    assert.ok(focus.at(-1)>.9,'Steady listening keeps Mom clear after a tap');
  }else{
    assert.ok(focus.at(-1)<clear,'Releasing attention should soften Mom’s voice');
    letGo=hold('ArrowRight','mom');
  }
  if(!ctx.fullText){
    until(()=>phase()==='shield',2,'The noise must interrupt before the question');
    if(pointerPlay)letGo();
    assert.equal(frame.listen.part,1);
    advance(.55);
    assert.equal(phase(),'shield','Holding Right alone must not clear a new swell');
    assert.ok(focus.at(-1)<.2&&frame.progress===0);
    hold('Space','ear')();
    until(()=>phase()==='mom1',.5,'A short ear tap should work between frames');
    if(pointerPlay)letGo=hold('ArrowRight','mom');
  }
  until(()=>phase()==='light',4.5,'Could not return to Mom’s voice');
  if(!ctx.fullText)letGo();
  assert.ok(!frame.green&&palm.hidden&&frame.progress===0);
  assert.ok(speech.includes('lookUp')&&speech.includes('greenMan'));
  assert.ok(speech.indexOf('lookUp')<speech.indexOf('greenMan'));
  letGo=hold('ArrowUp','light');
  until(()=>frame.green,8,'Missing initial green');
  assert.equal(phase(),'light','The red signal cannot satisfy the green cue');
  assert.ok(Math.abs(firstGreen-calledAt-score(seed).red)<=dt+1e-7);
  until(()=>phase()===(ctx.fullText?'mom2':'shield'),1,'No return to Mom after watching the light');letGo();
  if(!ctx.fullText){
    assert.equal(frame.listen.round,1);
    advance(.45);assert.equal(phase(),'shield');
    hold('Space','ear')();
    until(()=>phase()==='mom2',.5,'Cannot get Mom’s voice back on green');
  }
  assert.ok(seconds-firstGreen>=.55,'The signal needs sustained attention after turning green');
  advance(.4);assert.equal(frame.progress,0,'Green alone cannot start a crossing');
  assert.equal(phase(),'mom2');
  letGo=hold('ArrowRight','mom');
  until(()=>phase()==='answer',3.5,'Mom did not offer her hand');letGo();
  const side=root.querySelector('.cr-side');
  assert.ok(side&&!side.hidden&&!palm.hidden&&!frame.joined);
  assert.ok(speech.includes('here'));
  assert.equal(palm.style.left,'61%');assert.equal(palm.style.top,'48%');assert.equal(palm.style.width,'54px');
  if(hand){
    letGo=hold('Space','hand',palm);
    if(shared){
      advance(.55);assert.ok(!frame.joined,'A long curve needs a sustained squeeze');
      advance(.65);letGo();
    }else{
      advance(.15);letGo();advance(.2);
      assert.ok(!frame.joined&&!palm.hidden,'One tap cannot answer a double squeeze');
      letGo=hold('Space','hand',palm);advance(.15);letGo();
    }
  }else if(pointerPlay){
    landmarks.sideX=parseFloat(side.style.left);landmarks.sideY=parseFloat(side.style.top);
    letGo=hold('ArrowUp','side',side);advance(1.15);letGo();
  }else{
    Crossing.key('ArrowUp');advance(.45);
    assert.equal(phase(),'answer','A brief look up cannot decide for the player');
    advance(.75);release('ArrowUp');
  }
  until(()=>phase()==='done',1.45,'The answer was never accepted');
  assert.equal(frame.joined,hand);
  advance(.25);assert.equal(frame.progress,0,'Answering never starts the walk');
  assert.ok(!speech.includes('oneHold')&&!speech.includes('twoSqueezes'));
  assert.ok(speech.includes(hand?'steps':'beside'));
  if (wait) {
    until(() => !frame.green, score(seed).green, 'Missing red after an unused green');
    assert.ok(Math.abs(seconds - firstGreen - score(seed).green) <= dt + 1e-7);
    assert.equal(frame.cycle, 1);
    assert.equal(frame.progress, 0);
    Crossing.key('KeyD');
    until(() => frame.green, score(seed, 1).red + .1, 'Missing second green');
    assert.equal(frame.progress, 0);
    release('KeyD');
  }
  if (late) {
    until(() => seconds - frame.at > frame.day.green - .3, frame.day.green, 'Missing late start');
    assert.ok(frame.green && frame.progress === 0);
  }
  if (touch) road.onpointerdown(pointer);
  else Crossing.key('KeyD');
  advance(1);
  assert.ok(Math.abs(frame.progress-1/6.5)<1e-6,'Crossing lasts 6.5 s of active walking');
  if (rest) {
    if (touch) road.onpointerup(pointer);
    else release('KeyD');
    const halted = frame.progress, cars = [frame.car1, frame.car2];
    assert.ok(cars.every(v => v >= 1), 'Passing cars must be clear of the crossing');
    // Stand still for longer than the normal green. The signal must stay
    // green and both cars must hold their positions throughout the break.
    for (let i = 0; i < Math.ceil((frame.day.green + 1) / dt); i++) {
      tick();
      assert.equal(frame.progress, halted);
      assert.equal(frame.green, true);
      assert.deepEqual([frame.car1, frame.car2], cars);
    }
    assert.equal(frame.pausedOnRoad, true);
    if (touch) road.onpointerdown(pointer);
    else Crossing.key('ArrowRight');
  }
  until(() => frame.progress === 1, 5.65, 'Did not reach the far pavement');
  assert.ok(road.hidden && palm.hidden && exit.hidden);
  assert.equal(memory.crossing, null, 'Commit only after the player chooses to continue');
  Crossing.key('Enter'); exit.onclick();
  assert.equal(done, 0, 'Arrival requires a fresh input after the closing beat');
  until(() => !exit.hidden, 1.5, 'The exit never became available');
  paused = true;
  exit.onclick(); Crossing.key('Space');
  assert.equal(done, 0);
  paused = false;
  if (touch) exit.onclick(); else Crossing.key('Enter');
  assert.equal(done, 1);
  const result = memory.crossing;
  assert.equal(result.mode, hand ? 'hand' : 'beside');
  assert.equal(result.waited, Number(wait));
  assert.equal(result.paused, rest);
  assert.equal(result.noise, score(seed, Number(wait)).rush);
  assert.equal(result.sharedBeat, shared);
  assert.equal(result.reached, true);
  assert.equal(result.lateStart, late);
  assert.equal(signals, wait ? 2 : 1);
  assert.equal(result.answer,hand?(shared?'long':'twice'):'beside');
  assert.equal(result.heard,2);
  assert.equal(result.lostVoice>0,!ctx.fullText,'Steady listening avoids losing the sentence');
  assert.equal(result.listenHelp,ctx.fullText);
  assert.deepEqual(noises,[score(seed).rush]);
  Crossing.leave();
  assert.ok(root.hidden&&level===0);
  return result;
}
let crossing;
for (const seed of noiseSeeds.values()) {
  cross(seed);
  cross(seed,{shared:true,earlyEar:true});
  cross(seed,{shared:true,touch:true});
  cross(seed,{late:true,mouse:true});
  cross(seed,{touch:true,rest:true,shared:true,hand:true});
  cross(seed,{hand:true,touch:true});
  crossing=cross(seed,{hand:true,shared:true,wait:true,rest:true});
}
sandbox.innerWidth=1024;sandbox.coarse=false;

assert.equal(Journey.read(), null);
assert.equal(Journey.hasFinished(),false);
const walk = Journey.fresh(0);
assert.equal(walk.seed, 0);
for (let stop = 0; stop < 3; stop++) {
  Journey.record(walk, stop, true);
  assert.equal(walk.passed[stop], true);
  assert.equal(walk.visits[stop], 0);
  assert.equal(walk.history.at(-1).choice, null);
  assert.equal(walk.history.at(-1).skip, true);
}
walk.position = 2890;
walk.shared = true;
walk.beats.push(0, .41, .82);
walk.melody=[293.66,440,659.25];
walk.crossing = crossing;
walk.market = {found: true, reachedQuiet: true, paid: true, guidedRow: true, shelf: 'top', help: 'row', pictureOpened: false};
for (let stop = 0; stop < 3; stop++) Journey.record(walk, stop, false);
Journey.record(walk, 1, true);
assert.deepEqual([...walk.visits], [1, 1, 1]);
assert.equal(walk.history.at(-1).choice, null);
assert.equal(walk.history.at(-3).choice.mode, 'hand');
Journey.save(walk);
assert.ok(store.has('our-way-home.preview9.walk'));
const loaded = Journey.read();
assert.deepEqual(JSON.parse(JSON.stringify(loaded)), JSON.parse(JSON.stringify(walk)));
loaded.beats.pop();loaded.melody.pop();
assert.deepEqual([...Journey.read().melody],walk.melody);
assert.equal(Journey.read().beats.length, 3);
const saveKey = [...store.keys()].find(key => store.get(key).startsWith('{'));
store.set(saveKey, '{bad save');
assert.equal(Journey.read(), null);

for(const invalid of [[120,220],[293,440,1e6],[293,null,440]]){
  Journey.save({...walk,melody:invalid});
  assert.equal(Journey.read().melody.length,0,'Discard unsafe or unpaired pitches');
  assert.equal(Journey.read().beats.length,3);
}
const previous = Journey.fresh(21);
previous.home = true;
delete previous.trail;delete previous.melody;
Journey.save(previous);
assert.equal(Journey.read().trail.length, 0);
assert.equal(Journey.read().melody.length,0);
assert.equal(Journey.hasFinished(), false);
const sample = Journey.fresh(22);
Object.assign(sample, {
  home: true, laundry: true, oneMore: true, shared: true, visits: [1, 1, 1],
  beats: [0, .35, .85], melody: [293.66,493.88,369.99], trail: [[.25, .37], [.53, .41], [.44, .61]],
  crossing, market: walk.market
});
Journey.save(sample);
assert.deepEqual(JSON.parse(JSON.stringify(Journey.read().trail)), sample.trail);
assert.equal(Journey.hasFinished(), false);

// Every path advances on its own clock without input. Scene memory
// must never schedule speech, notes, effects or changes to the backing track.
vm.runInContext(source('finale.js'),sandbox,{filename:'finale.js'});
const finale=sandbox.Finale;
const expectedCards=[
  '“Mom, there’s a whale in the washing machine.”',
  '“Show me.”',
  'I’m autistic. When I stop, it can mean a lot of things.',
  'That time, I wanted her to stay and watch it with me.',
  'Some days, keeping up with everyone else takes everything you have.',
  'Sometimes, a little more time is all it takes to share a whole world.',
  'Walk at their pace. Ask what they need. Stay to see what they see.',
  'Autism is a lifelong developmental difference.',
  'It can shape how a person communicates and how they experience sound, light and touch.',
  'Autism has no single cause. Genetics is one of many factors.',
  'This was one child’s walk home. Every autistic person has a story of their own.'
];
const outcomes=[sample,{crossing:{waited:1},market:{reachedQuiet:true}},{market:{reachedQuiet:true}},{market:{breaks:1}},{crossing:{paused:true}},{crossing:{answer:'twice'}},{crossing:{answer:'long'}},
  {market:{found:true,help:'row'}},{market:{found:true,help:'own'}},
  {shared:true,trail:sample.trail,beats:sample.beats},{shared:true,beats:sample.beats},{laundry:true},{}];
const silentFinale=new Proxy({}, {get(_target,key){throw new Error('Unexpected ending sound: '+String(key))}});
for(const [i,data] of outcomes.entries()){
  const memory=Object.assign(Journey.fresh(i),data,{home:true});
  const root=element('section'),replays=[],quiet=i%2===1,lines=[];
  let paused=false,street=0;
  finale.enter({root,memory,quiet,isPaused:()=>paused,homeView:()=>street++,
    sound:silentFinale,restart:same=>replays.push(same)});
  assert.equal(Journey.hasFinished(),true);
  assert.equal(store.get('our-way-home.preview9.ending'),'yes');
  const again=root.querySelector('.again'),cap=root.querySelector('h2');
  assert.ok(again&&!root.hidden&&again.hidden);
  assert.equal(root.querySelectorAll('button').length,1);
  again.onclick();assert.equal(replays.length,0);
  for(let frame=0;frame<=1450;frame++){
    const at=frame/20;
    finale.draw(quiet?360:900,quiet?640:840,at,.05);
    const str=cap.getAttribute('aria-label');
    if(str&&str!==lines.at(-1)?.[1])lines.push([at,str]);
    if(!again.hidden)assert.equal(str,expectedCards.at(-1));
    if(!quiet&&at<62)assert.ok(again.hidden);
  }
  const expected=expectedCards.slice();
  if(!data.laundry){
    const opening=i===1?['“The light changed again.”','“I know. I was waiting for you.”','I needed another green light. Mom waited for mine.']:
      i===2||i===3?['“I could hear you by the door.”','“I’ll meet you there next time.”','A few steps made it easier to hear one voice.']:
      ['“Did it take ten minutes?”','“I forgot to count.”','I like the sound our feet make when we walk together.'];
    [expected[0],expected[1],expected[3]]=opening;
  }
  assert.deepEqual(lines.map(l=>l[1]),expected);
  assert.deepEqual(lines.slice(0,3).map(l=>l[0]),[3,7.7,11.4]);
  for(let j=2;j<lines.length-1;j++){
    const sec=lines[j+1][0]-lines[j][0];
    assert.ok(sec>=lines[j][1].length/26+3.19 && sec<=9);
  }
  assert.ok(street>0&&street<=66);
  assert.equal(again.hidden,false);
  paused=true;again.onclick();finale.key('Space');assert.equal(replays.length,0);
  paused=false;
  if(i%3===0)again.onclick();else finale.key(i%3===1?'Space':'Enter');
  assert.deepEqual(replays,[false]);
  finale.leave();assert.ok(root.hidden&&!root.children.length);
}
{
  const root=element('section');
  finale.enter({root,memory:sample,quiet:false,isPaused:()=>false,sound:silentFinale,restart:noop});
  const cap=root.querySelector('h2');
  finale.draw(800,500,3.2);
  for(const key of ['ArrowRight','Space','Enter','ArrowRight']){
    finale.key(key);cap.onclick?.();sandbox.Ink.canvas.dispatchEvent(new Event('click'));
    finale.draw(800,500,3.3);
    assert.equal(cap.getAttribute('aria-label'),expectedCards[0]);
  }
  finale.draw(800,500,7.75);assert.equal(cap.getAttribute('aria-label'),expectedCards[1]);
  finale.leave();
}
// The title and street share one opening mix, including when autoplay is blocked.
for(const blocked of [false,true]){
  let allowed=!blocked;
  const media=[];
  class Player{
    constructor(src){Object.assign(this,{src,paused:true,currentTime:0,plays:0});media.push(this)}
    async play(){if(!allowed)throw Error('gesture required');this.paused=false;this.plays++}
    pause(){this.paused=true}
  }
  const host=vm.createContext({Audio:Player,Ink:{limit,ease}});
  host.window=host;
  vm.runInContext(source('sound.js'),host);
  const [music,voice]=media,sound=host.ambient;
  assert.equal(await sound.prewalk(true),!blocked);
  if(blocked){
    assert.ok(music.paused&&voice.paused);
    allowed=true;sound.mute(false);sound.volume(.45);sound.start();await sound.prewalk();
  }else{sound.mute(false);sound.volume(.45);sound.start()}
  assert.equal(music.plays,1);assert.equal(voice.plays,1);
  let last=music.volume,prev=voice.volume;
  assert.ok(last>.24&&prev>.09);
  for(let frame=0;frame<523;frame++){
    const t=voice.currentTime=music.currentTime=frame/60;
    sound.openingMix();
    if(frame>160)sound.mix(t,0,0);
    assert.ok(Math.abs(music.volume-last)<.003&&music.volume<=last+1e-8);
    assert.ok(voice.volume<=prev+1e-8&&prev-voice.volume<.007);
    if(frame===351){
      sound.pause(true);assert.ok(music.paused&&voice.paused);
      sound.start();assert.ok(!music.paused&&!voice.paused);
      sound.mute(true);assert.ok(music.paused&&voice.paused);
      sound.mute(false);assert.ok(!music.paused&&!voice.paused);
      assert.equal(voice.currentTime,t);
    }
    last=music.volume;prev=voice.volume;
  }
  assert.equal(voice.volume,0);
  voice.ended=true;voice.onended();sound.mix(10,0,0);
  assert.ok(Math.abs(music.volume-last)<1e-6&&!music.paused&&music.currentTime===8.7);
}
// The same looping player crosses the doorstep without a seek, pause or
// restart. Pause, mute and the volume slider still affect the music.
{
  const media=[];
  class Player {
    constructor(src){this.src=src;this.paused=true;this.plays=0;this.pauses=0;media.push(this)}
    async play(){this.paused=false;this.plays++}
    pause(){this.paused=true;this.pauses++}
  }
  const host=vm.createContext({Audio:Player,Ink:{limit,ease}});
  host.window=host;
  vm.runInContext(source('sound.js'),host,{filename:'sound.js'});
  const sound=host.ambient,music=media.find(a=>a.src==='mesmerize.mp3');
  sound.mute(false);sound.start();sound.volume(.45);sound.mix(10,0,0);
  assert.ok(music.loop&&!music.paused);music.currentTime=37;
  const before=[music.plays,music.pauses];
  for(let i=1;i<=105*20;i++){
    sound.end(i/20);
    if(i>=32)assert.ok(Math.abs(music.volume-.27)<1e-6,'The last caption must not thin the score');
  }
  assert.deepEqual([music.plays,music.pauses],before);
  assert.equal(music.currentTime,37);
  assert.ok(Math.abs(music.volume-.27)<1e-6);
  sound.volume(.225);assert.ok(Math.abs(music.volume-.135)<1e-6);
  sound.pause(true);assert.ok(music.paused);
  sound.start();assert.ok(!music.paused);
  sound.mute(true);assert.ok(music.paused);
  sound.mute(false);assert.ok(!music.paused);
  assert.equal(music.currentTime,37);
}
console.log('PASS · '+laundryCases.length+' laundry encounters plus a palm-controlled duet with melody and timing, 4 market visits with spatial sound and focus, '+(noiseSeeds.size*7)+' two-turn crossings, '+outcomes.length+
  ' endings and replays, '+seeds.length+' crossing seeds, '+seeds.length*shelves.size+' shelf layouts, saves and skips');
