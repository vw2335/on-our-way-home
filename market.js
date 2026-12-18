// The doorway is available before the purchase as well as afterwards.
// Stepping away suspends the shelf clock and keeps the same shopping list.
(() => {
'use strict';
const {g,on,rng,limit,ease,box,line,oval,at,text,poly,wash,path}=Ink;
const {min,max,floor,sin,cos,abs,PI}=Math;
const plain=['Clover Flakes','Mill Bran','Oat Rings','North Grain','Rye Crisps','Gold Puffs'];
const varieties=['Bran','Flakes','Rings'],rows=['top','middle','bottom'];
const navy='#142631',cream='#fff0cd',gold='#ffca66';
let s;

function stock(seed, cols) {
  // Diffuse adjacent day numbers before the first draw from the linear generator.
  const rand = rng(Math.imul(seed ^ 0x98b327,0x9e3779b1)), count = cols * 3;
  const target = floor(rand() * count);
  const items = Array.from({length: count}, (_, i) => {
    const brand = floor(rand() * plain.length);
    const flavour = i === target ? 'Oats' : null;
    return {brand, flavour, angle:(rand()-.5)*.044, price: (2.49+floor(rand()*6)*.5).toFixed(2), sale:rand()<.18};
  });
  // Put a different lookalike on each shelf, including the target's shelf.
  for(let row=0; row<3; row++){
    let col = floor(rand()*cols);
    if(row*cols+col === target) col = (col+1)%cols;
    items[row*cols+col].flavour = varieties[row];
  }
  for(const item of items) item.name = item.flavour ? 'Sunrise '+item.flavour : plain[item.brand];
  return {items,target,cols,row:floor(target/cols)};
}

function enter(ctx){
  leave();
  const {root,seed}=ctx;
  const cols=innerWidth<570?5:innerWidth<910?7:9;
  s={ctx,root,...stock(seed,cols),opened:false,picture:false,
    seen:new Set(),compared:0,cursor:-1,age:0,found:false,dirty:true,
    inspected:-1,painted:-1,press:null,source:matchMedia('(pointer:coarse)').matches?'touch':'mouse',
    clear:!!ctx.clearLabels,commentUntil:0,
    guideAt:16,guideShown:false,guideDismissed:false,guideUntil:0,declined:false,askedForHelp:false,
    rest:null,breakTime:0,breaks:0,returnedFromDoor:false,
    distance:0,held:new Set(),pointer:null,direction:1,motion:0,phase:0,
    momDistance:0,momMotion:0,momPhase:0,paid:false,reachedQuiet:false,
    metAt:null,explained:false,audioAt:-1};
  root.hidden=false;
  root.innerHTML=`
    <button type="button" class="mk-list" aria-label="Shopping list. Find Sunrise Oats. Unfold Mom’s picture.">
      <span><small>SHOPPING LIST</small><strong>Sunrise Oats</strong></span>
      <canvas width="125" height="203" aria-hidden="true"></canvas>
      <i aria-hidden="true"></i>
    </button>
    <div class="mk-shelves" role="group" aria-label="Cereal shelves. Explore with the arrows and choose with Enter."></div>
    <div class="mk-options">
      <button type="button" class="mk-ask" aria-keyshortcuts="H" title="Ask Mom to point out a shelf (H)">Ask Mom</button>
      <button type="button" class="mk-break" aria-keyshortcuts="B" title="Take a quiet break by the door (B)">Rest by the door →</button>
    </div>
    <div class="mk-caption"><p role="status" aria-live="polite" aria-atomic="true"></p></div>`;
  const $=selector=>root.querySelector(selector);
  s.list=$('.mk-list');s.board=$('.mk-shelves');s.caption=$('.mk-caption');s.status=$('p');
  s.options=$('.mk-options');s.ask=$('.mk-ask');s.door=$('.mk-break');
  s.door.onclick=e=>toggleBreak(!e?.detail);
  s.ask.onclick=toggleHelp;
  const preview=$('canvas').getContext('2d');
  preview.lineJoin=preview.lineCap='round';
  const pens=on(preview);
  pens.at(62,101,.96,()=>stops.packet(0,true,pens));
  fold(false,false);
  // Remember whether the paper was open before pointer focus. A tap unfolds
  // one flap exactly once, even in browsers that focus before sending click.
  s.list.onpointerdown=()=>{s.beforeFocus=s.picture};
  s.list.onpointercancel=()=>{s.beforeFocus=undefined};
  s.list.onfocus=()=>{if(!s.picture)fold(true,true)};
  s.list.onclick=e=>{
    const was=e.detail?(s.beforeFocus??s.picture):s.picture;
    s.beforeFocus=undefined;
    fold(!was,true);
  };
  s.board.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';
  s.buttons=s.items.map((item,i)=>{
    const b=document.createElement('button');
    b.type='button';b.className='mk-product';b.dataset.idx=i;b.tabIndex=i===0?0:-1;
    b.setAttribute('aria-label',item.name+', '+rows[floor(i/cols)]+' shelf, box '+(i%cols+1));
    // A touch can focus its button before click. Remember what was actually
    // legible at pointerdown so that focus alone cannot pick a hidden box.
    b.onpointerenter=e=>{
      if(e.pointerType==='mouse'&&!e.buttons)inspect(i,'mouse');
    };
    b.onpointermove=e=>{
      if(e.pointerType==='mouse'&&!e.buttons&&s.inspected!==i)inspect(i,'mouse');
    };
    b.onpointerleave=e=>{
      if(e.pointerType==='mouse'&&s.source==='mouse'&&s.inspected===i)uninspect();
    };
    b.onpointerdown=e=>{
      if(s.rest||e.button!==0||e.isPrimary===false||s.ctx.isPaused?.())return;
      const source=e.pointerType==='mouse'?'mouse':'touch';
      s.press={i,source,visible:s.inspected===i&&s.painted===i};
      inspect(i,source);
    };
    b.onpointercancel=()=>{s.press=null;uninspect()};
    b.onfocus=()=>inspect(i,s.press?.i===i?s.press.source:'keyboard');
    b.onblur=()=>{if(s.inspected===i&&s.source!=='mouse')uninspect()};
    b.onclick=e=>{
      if(!s||s.rest||s.found||s.ctx.isPaused?.())return;
      const press=s.press?.i===i?s.press:null;
      s.press=null;
      const keyboard=!e.detail&&!e.pointerType;
      const source=press?.source??(keyboard?'keyboard':e.pointerType==='touch'?'touch':s.source);
      const alreadyRead=s.inspected===i&&s.painted===i;
      if(!s.ctx.clearLabels&&(!alreadyRead||(source==='touch'&&!press?.visible))){
        inspect(i,source);
        return;
      }
      choose(i);
    };
    s.board.append(b);
    return b;
  });
  readingHint();
  s.observer=new ResizeObserver(()=>{if(s)s.dirty=true});
  s.observer.observe(root);
  addEventListener('keyup',release);
  addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
  document.addEventListener('focusin',checkDialog);
  layout();
}
function say(message,mom=false){
  s.momSpeaking=mom;
  s.status.classList.toggle('mk-mom',mom);
  if(s.status.textContent!==message)s.status.textContent=message;
}
function fold(open,deliberate){
  s.picture=open;
  if(open&&deliberate)s.opened=true;
  s.list.setAttribute('aria-expanded',String(open));
  s.list.setAttribute('aria-label','Shopping list. Sunrise Oats. '+(open?
    'Mom’s picture shows a little sun above hills. Fold the picture away.':'Unfold Mom’s picture.'));
}
function readingHint(){
  if(s.found||s.age<s.guideUntil||s.age<s.commentUntil)return;
  say(s.clear?'A little sun above the hills.':
    s.source==='touch'?'Tap once to read. Tap again to choose.':
    s.source==='keyboard'?'Use the arrows to read. Enter to choose.':'Hover to read a box. Click to choose.');
}
function uninspect(){
  if(!s)return;
  s.inspected=s.painted=-1;
}
function inspect(i,source,focus=false){
  if(!s||s.rest||s.found||s.ctx.isPaused?.())return;
  if(i!==s.inspected){
    s.painted=-1;
    // One rustle per new packet, even if hover, press and focus all fire.
    const pan=2*(i%s.cols)/(s.cols-1)-1;
    s.ctx.sound?.crinkle?.(i,pan);
  }
  s.inspected=i;s.source=source;
  readingHint();
  s.buttons[max(0,s.cursor)].tabIndex=-1;
  s.cursor=i;
  s.buttons[i].tabIndex=0;
  if(focus){
    s.press=null;
    s.buttons[i].focus({preventScroll:true});
  }
}
// A small, temporary gesture at the price rail. It leaves every label and
// every box selectable, including the other Sunrise box on the same shelf.
function hideHand(){
  if(!s.hand)return;
  s.hand.remove();s.hand=null;
  s.ask.textContent='Ask Mom';
  s.ask.title='Ask Mom to point out a shelf (H)';
  if(s.status.textContent==='“Look along this row.”')readingHint();
}
function toggleHelp(){
  if(!s||s.found||s.rest||s.ctx.isPaused?.())return;
  if(!s.hand){helpWithRow(true);return}
  s.guideDismissed=s.declined=true;s.guideUntil=s.age;
  s.ctx.sound?.voice?.('stop');
  s.commentUntil=0;hideHand();readingHint();
}
function helpWithRow(requested=false){
  if(!requested&&(s.guideShown||s.age<s.guideAt))return;
  if(requested)s.askedForHelp=true;
  s.guideDismissed=false;
  s.guideShown=true;s.guideStart=s.age;s.guideUntil=s.age+4.4;
  s.ask.textContent='Let me try';
  s.ask.title='Dismiss Mom’s hint (H)';
  s.ctx.sound?.voice?.('row');
  say('“Look along this row.”',true);
  const hand=document.createElement('button');
  hand.type='button';hand.className='mk-hand';
  hand.setAttribute('aria-label','Mom is pointing to the '+rows[s.row]+' shelf. Dismiss the hint.');
  hand.onclick=toggleHelp;
  s.root.append(hand);s.hand=hand;
}
function remember(){
  s.ctx.memory.market={found:s.found,help:s.picture?'picture':s.guideShown&&!s.guideDismissed?'row':'own',
    compared:s.compared,shelf:rows[s.row],labels:[...s.seen],pictureOpened:s.opened,
    guidedRow:s.guideShown,rowDismissed:s.declined,askedForHelp:s.askedForHelp,
    breaks:s.breaks,returnedFromDoor:s.returnedFromDoor,paid:s.paid,reachedQuiet:s.reachedQuiet};
}
function choose(i){
  if(!s||s.rest||s.found||s.ctx.isPaused?.())return;
  inspect(i,s.source);
  const item=s.items[i];
  if(i!==s.target){
    s.compared++;s.seen.add(item.name);s.buttons[i].classList.add('mk-checked');
    s.commentUntil=s.age+2.6;
    if(!s.guideShown)s.guideAt=max(10,min(s.guideAt,s.age+4));
    say(item.flavour?'Same sun. This one says '+item.flavour+'.':
      item.brand===2?'Oat Rings. I’m looking for Sunrise Oats.':item.name+'. Our box has a little sun.');
    return;
  }
  const keyboard=s.buttons[i].matches(':focus-visible');
  s.found=true;s.pickAt=s.age;
  s.list.remove();s.board.remove();s.hand?.remove();s.options.remove();
  s.ctx.sound?.voice?.('stop');
  stop();remember();printShelf();
  say('I found it. It’s still so busy.');
  s.ctx.sound?.touch?.(2);
  // The click that picked a box is finished. Nothing from the shelves or
  // the previous street can count as a step toward the doorway.
  const walk=document.createElement('div');
  s.walk=walk;
  walk.className='mk-walk';walk.tabIndex=0;
  walk.setAttribute('role','group');
  walk.setAttribute('aria-label','Hold the right arrow or D to walk to the doorway. Hold left or A to go back.');
  s.root.prepend(walk);
  const hint=document.createElement('small');
  hint.className='mk-hint';hint.hidden=true;
  hint.textContent=matchMedia('(pointer:coarse)').matches?'Hold the right side to walk to the door →':'';
  s.hint=hint;s.caption.append(hint);
  const exit=document.createElement('button');
  exit.className='mk-leave paper';exit.type='button';exit.hidden=true;
  exit.textContent='Walk on  →';
  exit.setAttribute('aria-keyshortcuts','D ArrowRight Enter Space');
  exit.onclick=()=>{if(s&&!s.ctx.isPaused?.()&&!exit.hidden){remember();s.ctx.done()}};
  s.exit=exit;s.caption.append(exit);
  if(keyboard)walk.focus({preventScroll:true});
  walk.onpointerdown=e=>{
    if(!s||s.ctx.isPaused?.()||e.button!==0||e.isPrimary===false)return;
    e.preventDefault();
    walk.setPointerCapture(e.pointerId);
    s.pointer=e.clientX<innerWidth*.4?-1:1;
  };
  walk.onpointermove=e=>{
    if(s&&s.pointer&&walk.hasPointerCapture(e.pointerId))s.pointer=e.clientX<innerWidth*.4?-1:1;
  };
  walk.onpointerup=walk.onpointercancel=walk.onlostpointercapture=()=>{if(s)s.pointer=null};
}
function stop(){if(s){s.held.clear();s.pointer=s.press=null;s.motion=0;uninspect()}}
function checkDialog(e){if(e.target.closest?.('dialog'))stop()}
function release(e){s?.held.delete(e.code)}
function key(k){
  if(!s||s.ctx.isPaused?.())return false;
  if(!s.found&&k==='KeyB'){toggleBreak(true);return true}
  if(s.rest){
    if(['ArrowLeft','KeyA','Space','Enter'].includes(k)){toggleBreak(true);return true}
    return false;
  }
  if(!s.found&&k==='KeyH'){toggleHelp();return true}
  if(s.found){
    // Use a fresh forward press so holding D to the doorway never skips Mom.
    if(!s.exit.hidden&&['KeyD','ArrowRight','Enter','Space'].includes(k)){s.exit.onclick();return true}
    if(!['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(k))return false;
    s.held.add(k);return true;
  }
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-s.cols,ArrowDown:s.cols,KeyA:-1,KeyD:1,KeyW:-s.cols,KeyS:s.cols}[k];
  if(step){
    const count=s.items.length;
    inspect(s.cursor<0?0:(s.cursor+step+count)%count,'keyboard',true);
    return true;
  }
  if(k==='Enter'||k==='Space'){
    if(s.cursor<0||(!s.ctx.clearLabels&&s.painted!==s.cursor))inspect(max(s.cursor,0),'keyboard',true);
    else choose(s.cursor);
    return true;
  }
  return false;
}
// The child decides when to come back. Keep the original buttons in place,
// including the marks left on compared boxes and the unfolded picture.
function toggleBreak(keyboard){
  if(!s||s.found||s.ctx.isPaused?.()||s.rest?.back)return;
  if(s.rest){
    s.rest.back=true;s.rest.keyboard=keyboard;
    s.door.setAttribute('aria-disabled','true');
    say('I’m ready to look again.');
    return;
  }
  s.rest={back:false,fade:0,arrived:false,caption:s.status.textContent,mom:s.momSpeaking};
  s.breaks++;
  stop();
  if(s.hand){s.hand.hidden=true;s.ctx.sound?.voice?.('stop')}
  s.list.hidden=s.board.hidden=s.ask.hidden=true;
  s.options.classList.toggle('mk-away',true);
  s.door.textContent='← Back to the shelves';
  s.door.title='Return to the same boxes (B)';
  if(keyboard)s.door.focus({preventScroll:true});
  say('I need a quieter spot.');
}
function stepAside(dt){
  const r=s.rest;
  if(!r.back)r.fade=s.ctx.quiet?1:min(1,r.fade+dt/.36);
  if(r.fade===1)moveInShop(dt,r.back?-1:1,true);
  if(s.distance===1&&!r.arrived){
    r.arrived=true;
    say('The voices sound farther away here.');
  }
  if(!r.back||s.distance>0)return;
  r.fade=s.ctx.quiet?0:max(0,r.fade-dt/.36);
  if(r.fade>0)return;
  if(r.arrived)s.returnedFromDoor=true;
  s.rest=null;
  s.direction=1;s.motion=s.momMotion=s.phase=s.momPhase=0;
  s.list.hidden=s.board.hidden=s.ask.hidden=false;
  if(s.hand)s.hand.hidden=false;
  s.options.classList.toggle('mk-away',false);
  s.door.textContent='Rest by the door →';
  s.door.title='Take a quiet break by the door (B)';
  s.door.setAttribute('aria-disabled','false');
  if(s.resizeOnReturn)layout();
  say(r.caption,r.mom);
  // Repaint the last box before another selection. Restoring focus is not
  // a new inspection and should never replay the packaging noise.
  s.inspected=s.cursor;s.painted=-1;
  if(r.keyboard&&s.cursor>=0)s.buttons[s.cursor].focus({preventScroll:true});
}
function stepOut(dt){
  const elapsed=s.age-s.pickAt;
  // The box stays in the child's arms throughout the transaction. The till
  // records one payment even if we walk back and forth across the entrance.
  if(elapsed>=1.5&&!s.explained){
    s.explained=true;
    say('“I’ll pay. You can wait by the door.”',true);
    s.ctx.sound?.voice?.('byDoor');
  }
  if(elapsed>=2.72&&!s.paid){
    s.paid=true;s.ctx.sound?.note?.(4);remember();
  }
  if(elapsed<1.5)return;
  const down=k=>s.held.has(k);
  const dir=s.pointer??(Number(down('KeyD')||down('ArrowRight'))-Number(down('KeyA')||down('ArrowLeft')));
  const travel=moveInShop(dt,dir,elapsed>=3.18);
  const together=s.distance===1&&s.momDistance>1-1e-7;
  s.hint.hidden=!s.hint.textContent||!!travel||s.distance===1||elapsed<1.8;
  if(together){
    if(s.metAt===null){
      s.metAt=s.age;
      if(!s.reachedQuiet)s.ctx.sound?.voice?.('here');
      s.reachedQuiet=true;remember();
    }
    if(s.age-s.metAt<1.05)say('“I’m right here.”',true);
    else say('I can hear Mom again.');
    s.exit.hidden=s.age-s.metAt<1.42;
  }else{
    s.metAt=null;s.exit.hidden=true;
    if(elapsed>=3.95)say(s.distance===1?'Mom’s on her way.':'');
  }
}
function moveInShop(dt,dir,follow){
  const old=s.distance;
  s.distance=limit(old+dir*dt/3);
  if(s.distance>1-1e-7)s.distance=1;
  if(s.distance<1e-7)s.distance=0;
  const travel=s.distance-old;
  if(travel)s.direction=Math.sign(travel);
  const was=floor(s.phase/PI);
  s.phase+=abs(travel)*PI*11;
  s.motion+=(Number(!!travel)-s.motion)*(1-Math.exp(-16*dt));
  if(floor(s.phase/PI)!==was)s.ctx.sound?.step?.(false);
  // On a break we walk together. After checkout Mom first pays, then catches up.
  const before=s.momDistance;
  if(follow)s.momDistance=s.rest?s.distance:before+limit(s.distance-before,-dt*.45,dt*.43);
  const momTravel=s.momDistance-before;
  s.momPhase+=abs(momTravel)*PI*9;
  s.momMotion+=(Number(!!momTravel)-s.momMotion)*(1-Math.exp(-14*dt));
  return travel;
}
function layout(){
  const bounds=s.root.getBoundingClientRect();
  const w=bounds.width||innerWidth,h=bounds.height||innerHeight;
  const stacked=w<=560;
  // Reserve the actual control strip, including a phone's top safe area.
  s.resizeOnReturn=!!s.rest;
  s.strip=s.rest||s.found?0:(s.options.offsetTop||0)+(s.options.offsetHeight||0);
  const top=max(s.strip+3,stacked?(h<=500?88:130):h<=500?52:min(120,max(85,h*.124)));
  const bottom=h<=500?42:min(85,max(54,h*.093));
  const available=max(90,h-bottom-top);
  const pitch=min((w-12)/s.cols,available/3*.75);
  const sy=min(available/3,pitch*1.98);
  const width=pitch*s.cols,height=sy*3,x=(w-width)/2,y=top+(available-height)/2;
  s.rect={w,h,width,height,x,y,pitch,sy};
  if(!s.found)Object.assign(s.board.style,{left:x+'px',top:y+'px',width:width+'px',height:height+'px'});
  s.dirty=false;printShelf();
}
// Printing the packet artwork once keeps animation cost independent of label count.
function printShelf(){
  const {w,h,x,y,pitch,sy,width,height}=s.rect;
  const layer=document.createElement('canvas');
  const ratio=min(2,devicePixelRatio||1,2550/w);
  layer.width=Math.ceil(w*ratio);layer.height=Math.ceil(h*ratio);
  const c=layer.getContext('2d'); c.scale(ratio,ratio); c.lineJoin=c.lineCap='round';
  const p=on(c);
  p.box(0,0,w,h,navy);
  const scale=min((pitch-3)/125,sy/240);
  const rand=rng(s.ctx.seed ^ 3485);
  for(let row=0;row<3;row++){
    const top=y+row*sy, rail=top+sy*.862;
    p.box(0,top,w,sy,p.wash(top,rail,'#0c161f','#43382d','#716043'));
    for(let col=-Math.ceil(x/pitch);col<s.cols+Math.ceil(x/pitch);col++){
      const mid=x+(col+.5)*pitch;
      const item=col>=0&&col<s.cols?s.items[row*s.cols+col]:{brand:floor(rand()*6),angle:0,price:'3.99'};
      if(!s.found||row*s.cols+col!==s.target||col<0||col>=s.cols)p.at(mid,rail-scale*99,scale,()=>stops.packet(item.brand,!!item.flavour,p,item.flavour?.toUpperCase()),item.angle);
      p.box(mid-pitch/2-.5,rail,pitch+1,sy*.14,navy);
      p.box(mid-pitch/2-.5,rail,pitch+1,sy*.036,'#aeaca1');
      const size=min(sy/240,pitch/130);
      p.at(mid,rail+sy*.084,size,()=>{
        p.box(-44,-11,88,22,cream);
        p.text(item.price,-18,6,17,navy);
        for(let j=0;j<8;j++)p.box(9+j*3,-7,j%3===0?2.4:1,13,navy);
        if(item.sale){
          p.at(34,1,.95,()=>{
            p.poly([-31,-14,32,-16,33,17,25,12,18,16,11,12,2,17,-30,14],'#c9472f',navy,1.8);
            p.text('SAVE',0,6,16,cream);
          },-.09);
        }
      });
    }
  }
  for(const [a,b] of [[0,x],[x+width,w-x-width]])p.box(a,y,b,height,'#101f2fd9');
  p.box(0,0,w,y,p.wash(0,y,'#0f1e28','#263941'));
  p.box(0,y+height,w,h-y-height,p.wash(y+height,h,'#1b303c','#0d1b23'));
  p.line(0,y-2,w,y-2,'#a49d8a',3);
  s.layer=layer;
  s.softShelf=!s.found||(!s.ctx.quiet&&s.age-s.pickAt<.61)?softenShelf(layer,ratio,scale):null;
}
// Cache only the softened ink. The moving reflection goes on top of it.
// The illustrations stay identifiable. Only the type gets the stronger blur.
function softenShelf(layer,ratio,scale){
  const {w,h,y,sy}=s.rect;
  const sheet=document.createElement('canvas');
  sheet.width=layer.width;sheet.height=layer.height;
  const c=sheet.getContext('2d');
  c.drawImage(layer,0,0);
  function soften(top,bottom,radius){
    c.save();c.beginPath();
    for(let row=0;row<3;row++){
      const base=y+(row+.862)*sy;
      c.rect(0,(base-top*scale)*ratio,layer.width,(top-bottom)*scale*ratio);
    }
    c.clip();
    if(typeof c.filter==='string'){
      c.filter='blur('+(radius*ratio).toFixed(2)+'px)';
      c.drawImage(layer,0,0);
    }else{
      // Downsample and interpolate when canvas filters are unavailable.
      const small=document.createElement('canvas');
      small.width=Math.ceil(w/(radius*2.8));small.height=Math.ceil(h/(radius*2.8));
      const q=small.getContext('2d');q.imageSmoothingQuality='high';
      q.drawImage(layer,0,0,small.width,small.height);
      c.drawImage(small,0,0,sheet.width,sheet.height);
    }
    c.restore();
  }
  soften(201,0,max(.72,scale*1.25));
  soften(191,126,max(1.65,scale*4.05));
  return sheet;
}
function sharpPacket(i){
  const {x,y,sy,pitch}=s.rect;
  const item=s.items[i],rail=y+(floor(i/s.cols)+.862)*sy;
  const mid=x+(i%s.cols+.5)*pitch;
  const base=min((pitch-3)/125,sy/240),cy=rail-99*base;
  const zoom=s.clear?base:base*1.08;
  // Reprint the same packet, rather than showing a second text label.
  const pens={...Ink,text:(word,x,y,size,...rest)=>{
    const face=y===-37?max(size,min(22,14/zoom)):size;
    text(word,x,y,face,...rest);
  }};
  at(mid,cy,zoom,()=>{
    const pool=g.createRadialGradient(0,0,45,0,0,150);
    pool.addColorStop(0,'#142331b0');pool.addColorStop(.68,'#1b31405a');pool.addColorStop(1,'#18253300');
    box(-150,-150,300,300,pool);
    poly([-65,-101,50,-101,64,-96,64,101,-65,102],cream,navy,2);
    stops.packet(item.brand,!!item.flavour,pens,item.flavour?.toUpperCase());
    line(-52,-96,43,-96,'#fff6ce',2.6);
  },item.angle);
}
// Original On the Way Home market light, from stops.js. Keep the illustrated
// strips and their movement separate from the interactive shelf geometry.
function reflections(v,h,time,amount){
 if(amount<.002)return;
 g.save();
 g.globalAlpha*=amount;
 const high=-h*.46,low=h*.6;
 // Long soft reflections from the strip lights cross the lettering, never a flash.
 box(-v,high,2*v,low-high,wash(high,h*.28,'#fffff4a3','#ebfff62c','#fffced00'));
 for(let i=-3;i<=3;i++){
  const x=i*395+sin(time*.94)*93+42;
  const a=x+high*.43,b=x+low*.43;
  const shine=g.createLinearGradient(x-134,54,x+100,-47);
  for(const [u,c] of [[0,'#ffffee00'],[.46,'#fffff991'],[.58,'#fffff9cf'],[1,'#ffffee00']])shine.addColorStop(u,c);
  poly([a-160,high,a+145,high,b+145,low,b-160,low],shine);
  line(a-20,high,b-20,low,'#fffefa8d',14);
  line(a-40,high,b-40,low,'#ffffffe3',3);
  line(a+55,high,b+55,low,'#fffbed8c',4)
 }
 for(let j=-3;j<=3;j++){
  const x=j*429-53;
  at(x,-h*.296,1,()=>{
   box(-174,-19,348,40,'#fcffea33');box(-161,-9,322,13,'#fffffada');box(-161,10,322,4,'#fffffadc');
  },-.015)
 }
 g.restore()
}
function shelfLight(t){
  const {w,y,height}=s.rect;
  // Use the three visible shelves as the original camera's viewport.
  const z=min(height/812,w/522),v=w/z,h=height/z;
  const age=s.age,reduce=s.ctx.quiet;
  // Keep the original rise in brightness. The identifying action now comes
  // from the player, so the reflection never disappears on a hidden timer.
  const find=s.found?ease((age-s.pickAt)/.61):0;
  const clutter=ease((age-3.4)/1.45)*(1-find);
  const relief=max(Number(s.clear),find);
  const brightness=(.16+.35*ease((age-2.8)/.9)+.39*clutter)*(1-relief*.97);
  at(w/2,y+height*.427,z,()=>reflections(v,h,t,brightness*(reduce?.47:1)));
}
// Light across the glass and scraps of conversation stay visible with sound off.
function glass(w,h,t,amount){
  if(amount<=0)return;
  g.save();g.globalAlpha*=amount;
  const spacing=max(168,w*.3);
  for(let i=-2;i<1+w/spacing;i++){
    const a=i*spacing+.1*w+sin(t*.45)*26;
    const grad=g.createLinearGradient(a,0,a+spacing*.41,-spacing*.12);
    grad.addColorStop(0,'#fffbe500');grad.addColorStop(.45,'#fffff875');grad.addColorStop(1,'#ffffff00');
    box(0,0,w,h,grad);
    line(a+spacing*.19,0,a+spacing*.19+.29*h,h,'#ffffff54',max(2,w*.004));
  }
  g.restore();
}
function voices(w,h,t,amount){
  if(amount<=0)return;
  const pieces=[
    [.20,.235,'… next in line …',-.082,1.13],
    [.74,.34,'… two for one …',.08,.82],
    [.24,.45,'… need a bag …',.105,.8],
    [.74,.176,'beep   beep',-.052,.72],
    [.71,.56,'… over here …',-.115,1.02]
  ];
  const fs=min(h*.058,max(25,w*.043));
  g.save();g.globalAlpha*=amount;
  for(let i=0;i<pieces.length;i++){
    const [x,y,words,angle,size]=pieces[i];
    at(w*x+sin(t*.67+i)*w*.022,h*y,size*fs/32,()=>{
      path('M-153 2 Q-100 -21 14 -8 T157 -4',null,'#243a42b8',29);
      path('M-173 11 Q-91 4 17 14 T179 8M-170 18 Q-86 10 33 20 T175 14',null,'#ffdea4ac',1.3);
      text(words,0,2,31,i%2?'#fff2cb':'#ffdf9f','Georgia','italic');
    },angle);
  }
  g.restore();
}
function search(t){
  const {w,h,y,height}=s.rect;
  g.drawImage(s.clear||!s.softShelf?s.layer:s.softShelf,0,0,w,h);
  // Hand-painted letters fill the space above a narrow portrait shelf.
  if(y>max(136,s.strip+59)){
    at(w/2,y-39,min(w/450,(y-85)/70),()=>{
      line(-183,5,-143,5,gold,1.4);line(143,5,183,5,gold,1.4);
      text('F I E L D    M A R K E T',0,11,24,cream,'Georgia','normal');
    });
  }
  g.save();g.beginPath();g.rect(0,y,w,height);g.clip();
  shelfLight(t);
  voices(w,h,t,s.clear?.08:.15);g.restore();
  if(!s.found&&s.inspected>=0){
    sharpPacket(s.inspected);
    s.painted=s.inspected;
  }
  if(h-y-height>130){
    at(w/2,y+height+37,.95,()=>{
      for(let i=-2;i<=2;i++)stops.ear(i*13,12,27-abs(i)*3,'#c3a678',i*.28);
      line(-78,0,-42,0,'#c3a678',1);line(42,0,78,0,'#c3a678',1);
    });
  }
}
// The hand points along the price strip, never at the winning packet.
function gesture(quiet){
  if(!s.guideShown)return;
  if(s.age>=s.guideUntil){
    hideHand();
    return;
  }
  const {w,x,y,pitch,sy}=s.rect;
  const fromLeft=s.target%s.cols>=floor(s.cols/2);
  const side=fromLeft?1:-1;
  const z=min(1.35,max(.62,min(sy/135,pitch/85)));
  const rail=y+(s.row+.928)*sy;
  const a=quiet?1:min(ease((s.age-s.guideStart)/.45),ease((s.guideUntil-s.age)/.42));
  const reach=x+min(1.28*pitch,132*z);
  const edge=fromLeft?0:w;
  const tip=edge+side*((reach+12)*a-12);
  const hintX=fromLeft?max(0,reach-65*z-18):min(w-42,w-reach+65*z-18);
  if(s.hand){
    s.hand.style.left=hintX+'px';s.hand.style.top=rail-17+'px';
    s.hand.style.pointerEvents=a>.7?'auto':'none';
  }
  g.save();g.globalAlpha*=a;
  line(x,rail-sy*.068,w-x,rail-sy*.068,gold,3);
  line(x,rail+sy*.057,w-x,rail+sy*.057,gold,1.5);
  at(tip,rail,z,()=>{
    g.scale(side,1);
    path('M-980 -1 L-78 -10 L-67 18 L-980 70 Z','#1a2327','#111918',2);
    path('M-94 -10 L-72 -12 L-65 18 L-89 22 Z','#f8ebce','#182126',2);
    path('M-71 -8 Q-55 -12 -44 -12 L-5 -7 Q5 -5 -1 1 L-34 0 Q-27 4 -32 9 Q-30 13 -37 15 Q-38 20 -48 20 L-70 14 Z','#fff1d4','#17232a',2.4);
    path('M-33 1 L-45 0 M-32 8 L-44 6 M-37 14 L-46 12 M-89 -6 L-83 19',null,'#473e34',1.5);
    oval(-100,6,3,3,gold);
  },-.055*side);
  g.restore();
}
// Look through two sliding panes at the same road, lamp and clock used on
// the walk. Clipping the original town keeps its drawings and scale intact.
function doorway(left,top,w,h,post,p,t){
  box(left-post,top-post,w+post*2,h+post,navy);
  g.save();g.beginPath();g.rect(left,top,w,h);g.clip();
  const scale=h/802,view=w/scale;
  at(left,top,scale,()=>town(view,803,648,2890+196-view*.565,t,false));
  box(left,top,w,h,'#ffe3a01f');
  const slide=ease((p-.52)/.44),panel=w*(.5-.44*slide);
  for(const side of [-1,1]){
    const a=left+(side>0?w:0);
    g.save();g.translate(a,top);g.scale(-side,1);
    g.beginPath();g.rect(0,0,panel,h);g.clip();
    box(0,0,panel,h,'#4d89994d');
    poly([0,0,w*.08,0,w*.08+h*.38,h,h*.38,h],'#fffbe249');
    line(-w*.04,0,-w*.04+h*.38,h,'#fffbea6b',2.5);
    box(panel-post*.6,0,post*.6,h,navy);
    box(panel-post*1.4,h*.6,post*.6,h*.16,'#263b40');
    line(panel-post*1.25,h*.61,panel-post*1.25,h*.75,cream,1);
    g.restore();
  }
  g.restore();
  box(left,top+h*.088,w,post*.65,navy);
  box(left,top+h-post*.5,w,post*.5,navy);
}
// Cash register, card reader and the paper slip. Price comes from the
// selected box. All three marks survive in a silent playthrough.
function till(x,y,z,beat,quiet){
  at(x,y,z,()=>{
    box(-148,-79,162,84,navy);
    box(-146,-73,152,73,'#a54232');
    box(-147,-69,152,5,'#e48551');box(-148,-9,154,6,'#702e29');
    for(let i=-138;i<5;i+=18)line(i,-59,i,-15,'#87332c',1.4);
    box(-151,-85,171,8,cream);box(-151,-87,171,3,navy);
    box(-68,-111,8,27,navy);box(-91,-145,58,26,navy);
    box(-88,-142,52,20,s.paid?'#b4d9b5':'#ffe2a2');
    box(-68,-122,8,17,navy);
    if(s.found)text(s.paid?'PAID':'$'+s.items[s.target].price,-62,-127,13,navy,'Arial');
    box(-100,-91,76,6,navy);
    if(s.paid){
      const k=quiet?1:ease((beat-2.72)/.44);
      poly([-47,-91,-46,-91-29*k,-41,-89-29*k,-35,-92-29*k,-29,-90-29*k,-25,-91],cream,navy,1);
      for(let i=1;i<5;i++)line(-43,-91-5*i*k,-32,-91-5*i*k,'#5e5c52',1);
    }
    box(-6,-98,10,12,navy);
    poly([-17,-104,1,-115,14,-103,-2,-93],navy,'#172128',2);
    poly([-12,-104,1,-111,9,-104,-3,-97],s.paid?'#a9e1ba':'#88b1ae');
    if(s.paid&&beat<3.4)path('M-14 -116 L-19 -122 M-6 -120 L-8 -127 M3 -122 L7 -128',null,cream,2);
  });
}
function card(x,y,z,beat,quiet){
  if(beat<1.86||beat>3.17)return;
  const tap=quiet?1:min(ease((beat-1.86)/.72),ease((3.17-beat)/.35));
  at(x,y,z,()=>{
    const a=5+24*(1-tap),b=-111+22*(1-tap);
    path('M55 -141 Q35 -135 31 -108 L'+a+' '+(b-5)+' L'+a+' '+(b+8)+' Q36 -83 48 -102 Z','#171916','#171916',1.6);
    at(a,b,1,()=>{
      poly([-14,-7,9,-8,10,6,-14,6],'#ffc763',navy,1.5);
      line(-14,-3,8,-4,navy,2);oval(10,3,6,5,cream,navy,1.4);
    },-.32);
  });
}
function room(t,p,quiet){
  const {w,h,x,y,width,height,sy,pitch}=s.rect;
  const z=min(w/335,h/535);
  // In portrait, leave enough room to see the price, card and printed slip.
  // Start tracking the walk only after the card has reached the reader.
  const camera=d=>quiet?0:limit((d-.45)/.55)*w*.615;
  const start=max(.528*w,230*z);
  const position=d=>start*(1-d)+w*(quiet?.815*d:.628*d+.106*sin(PI*d));
  const shift=camera(p),door=(quiet?.565:.847)*w-shift;
  const doorW=quiet?.41*w:w*.664;
  const floorY=h*.696,feet=h*(h<=500?.72:.762);
  const post=max(5,z*7),top=h*.119;
  box(0,0,w,h,wash(0,h*.68,'#243745','#a85840','#efaa65'));
  doorway(door,top,doorW,floorY-top,post,p,t);
  box(0,floorY,w,h-floorY,wash(floorY,h,'#c48c69','#704937','#372d30'));
  poly([door,floorY,door+doorW,floorY,door+doorW-h*.14,h,door-h*.63,h],'#ffe3a26e');
  for(let i=-5;i<15;i++){
    const a=i*w/9-shift% (w/9);
    line(a,floorY,a+(a-w*.5)*.58,h,'#342b3455',1.5);
  }
  for(const f of [.07,.19,.4,.73])line(0,floorY+(h-floorY)*f,w,floorY+(h-floorY)*f,'#342b3455',1.4);
  const edge=door-post*3.5,base=floorY-post*1.6;
  const shelfH=h*.499,span=shelfH*width/height,shelfW=span*Math.ceil(w/span);
  const rackTop=base-shelfH;
  box(edge-shelfW-6,rackTop-post*4,shelfW+12,shelfH+post*5.6,navy);
  // Crop from the exact shelf the player searched. The chosen spot is empty.
  const dx=s.layer.width/w,dy=s.layer.height/h;
  for(let right=edge;right>0;right-=span){
    g.drawImage(s.layer,x*dx,y*dy,width*dx,height*dy,right-span,rackTop,span,shelfH);
    line(right-span,rackTop,right-span,base,navy,post*.7);
  }
  box(edge-shelfW,rackTop-post*3,shelfW,post*2.3,'#b24f36');
  line(edge-shelfW,rackTop-post*2.7,edge,rackTop-post*2.7,cream,1.3);
  g.save();g.beginPath();g.rect(0,0,max(0,edge),floorY);g.clip();
  glass(w,h,t,(s.ctx.clearLabels?.14:.9)*(1-p));g.restore();
  const busy=1-ease(p);
  box(0,0,w,floorY,'#10243530');
  voices(w,h,t,.86*busy);
  // The register stays beside the shelves. Mom has a separate position in
  // the room so the two walkers can arrive at the doorway at different times.
  const beat=s.found?s.age-s.pickAt:0;
  const kidX=position(p),gap=z*83;
  const momX=position(s.momDistance)+camera(s.momDistance)-shift-gap;
  const tillX=position(0)-gap-shift-51*z;
  const paying=beat>=1.82&&beat<3.18;
  const step=quiet?0:s.motion;
  const face=s.direction;
  const childY=feet+z*1.4,cy=childY-62*z;
  oval(momX,feet-3,40*z,5*z,'#1019236d');oval(kidX,childY+4,34*z,4*z,'#10192365');
  till(tillX,feet,z,beat,quiet);
  at(momX,feet-9*z,z,()=>walker(g,'mom',0,0,s.rest?face:paying?-1:1,s.momPhase,quiet?0:s.momMotion,t,true));
  if(paying)card(tillX,feet,z,beat,quiet);
  at(kidX,childY,z,()=>walker(g,'kid',0,0,face,s.phase,step,t,false));
  if(!s.found)return;
  const carryX=kidX+face*19*z;
  // Lift exactly the chosen packet from its slot and carry it all the way out.
  const startX=x+(s.target%s.cols+.5)*pitch,startY=y+(s.row+.45)*sy;
  const scale=min((pitch-3)/125,sy/240);
  const lift=quiet?1:ease(beat/.84);
  const px=startX+(carryX-startX)*lift,py=startY+(cy-startY)*lift-sin(PI*lift)*h*.11;
  const k=scale+(.233*z-scale)*lift+sin(lift*PI)*z*.24;
  g.save();g.globalAlpha=1;
  at(px,py,k,()=>stops.packet(0,true),-.07*face*lift);
  if(lift>.98){
    at(carryX,cy,z,()=>{
      g.scale(face,1);
      path('M-22 -8 Q-25 8 -14 9 L2 10 L3 3 L-11 2 L-12 -9Z','#f3edde','#181d1c',1.65);
      oval(4,7,4.5,3.9,'#f3edde','#181d1c',1.25);
    });
  }
  g.restore();
}
function draw(W,H,age,dt){
  if(!s||s.ctx.isPaused?.())return;
  // Only active shelf time counts towards Mom's cue and comparison captions.
  // The audio clock keeps running so distance is audible in both directions.
  if(s.rest)s.breakTime=age-s.age;
  else s.age=age-s.breakTime;
  if(s.dirty)layout();
  const quiet=s.ctx.quiet,t=quiet?0:age;
  if(s.found)stepOut(dt);
  else if(s.rest)stepAside(dt);
  else {
    if(s.clear!==!!s.ctx.clearLabels){
      s.clear=!!s.ctx.clearLabels;
      s.press=null;uninspect();
      readingHint();
    }
    if(s.commentUntil&&s.age>=s.commentUntil){
      s.commentUntil=0;readingHint();
    }
    helpWithRow();
  }
  const {w,h}=s.rect;
  if(age>=s.audioAt){
    // A little shop sound still reaches the threshold. Walking back raises it.
    s.ctx.sound?.shop?.(ease(age/.8)*(1-.92*ease(s.distance)));
    s.audioAt=age+.075;
  }
  const reveal=s.rest?ease(s.rest.fade):s.found?(quiet?1:ease((s.age-s.pickAt)/.61)):0;
  g.save();g.scale(W/w,H/h);
  if(reveal<1)search(t);
  else if(s.found)s.softShelf=null;
  if(s.found||s.rest){
    g.globalAlpha*=reveal;
    room(t,s.distance,quiet);
  }else gesture(quiet);
  g.restore();
}
function leave(){
  if(!s)return;
  s.ctx.sound?.shop?.(0);s.ctx.sound?.voice?.('stop');
  removeEventListener('keyup',release);
  removeEventListener('blur',stop);
  document.removeEventListener('visibilitychange',stop);
  document.removeEventListener('focusin',checkDialog);
  s.observer.disconnect();
  s.root.replaceChildren();s.root.hidden=true;s=null;
}
window.Market={enter,draw,key,leave};
})();
