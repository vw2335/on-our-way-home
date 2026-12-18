// The last picture carries one detail from this walk back to the opening.
(() => {
'use strict';
const {g,oval,box,line,at,path,tau,ease,rng,limit}=Ink;
const gold='#ffd589',cream='#fff2ce';
let s;
function lastLine(m){
  if(m.crossing?.waited)return 'I saw the first green light. Mom waited with me for the next one.';
  if(m.crossing?.paused)return 'When I stopped halfway across, Mom stopped too.';
  if(m.watched&&m.route==='river')return 'We stayed by the river until Mom saw the whale too.';
  if(m.crossing?.listenHelp)return 'Mom waited and said it again. This time I could hear her.';
  if(m.crossing?.sharedBeat)return 'Even with all those cars, I could feel our rhythm in Mom’s hand.';
  if(m.crossing?.lostVoice>=3)return 'I could see the light long before I could hear Mom.';
  if(m.market?.reachedQuiet)return 'I found the oats. Mom found us a quiet spot by the door.';
  if(m.crossing?.mode==='hand')return 'I couldn’t hear Mom over the cars. I could feel her hand.';
  if(m.shared&&m.trail?.length)return 'I drew a wave on the glass. Mom drew mine back.';
  if(m.shared)return 'I tapped on the glass. Mom tapped my rhythm back.';
  if(m.laundry)return 'Mom stayed to watch the yellow sock come around again.';
  return 'When I slowed down, Mom did too.';
}
function enter(ctx){
  leave();
  const {root,memory:m}=ctx;
  root.hidden=false;
  root.innerHTML='<h2>Ten minutes is just the walking.</h2><p></p><button class="again" hidden>Walk again</button>';
  root.querySelector('p').textContent=lastLine(m);
  const again=root.querySelector('.again');
  s={ctx,m,again,reply:0};
  again.onclick=()=>{if(s&&!ctx.isPaused()&&!again.hidden)ctx.restart(false)};
  Journey.markFinished();
}
function key(code){
  if(!s||s.again.hidden||s.ctx.isPaused()||!['Space','Enter'].includes(code))return false;
  s.ctx.restart(false);return true;
}
function rememberedLine(points,amount,offset,color){
  if(!points?.length||amount<=0)return;
  const n=Math.min(points.length,Math.ceil(points.length*amount));
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...ys),d=Math.max(...ys);
  const scale=Math.min(253/Math.max(.1,b-a),42/Math.max(.1,d-c));
  g.beginPath();
  for(let i=0;i<n;i++){
    const x=(xs[i]-(a+b)/2)*scale,y=115+offset+(ys[i]-(c+d)/2)*scale;
    g.lineTo(x,y);
    if(i===n-1){g.strokeStyle=color;g.lineWidth=2.1;g.stroke();oval(x,y,3.2,3.2,color)}
  }
}
function draw(W,H,t,dt){
  if(!s)return;
  const {ctx,m}=s,quiet=ctx.quiet,time=quiet?4:t;
  const z=Math.min(W/689,H/804),y=H*(W/H<.8?.34:.321);
  const active=i=>m.visits[i]>0;
  const gain=quiet?1:ease(t/1.72),elapsed=t;
  const wave=quiet?0:Journey.pulse(m.beats,elapsed);
  if(quiet||t>2.75)s.again.hidden=false;
  if(m.shared)while(s.reply<m.beats.length&&t>=m.beats[s.reply]){
    const i=s.reply++,hz=m.melody?.[i];
    if(hz&&ctx.sound.musicalTone){
      ctx.sound.duck?.(1.6);
      ctx.sound.musicalTone(hz*.5,0,1.5,.125,'warm');
      ctx.sound.musicalTone(hz,.21,1.46,.074,'glass');
    }else ctx.sound.note(i,true);
  }
  box(0,0,W,H,'#090c13');
  const r=rng(m.seed);
  for(let i=0;i<146;i++){
    const a=.75+r()*1.4+Math.sin(time*.83+i)*.52;
    oval(r()*W,r()*H,a*.58,a*.58,'#ffd58e8c')
  }
  at(W/2,y,z,()=>{
    const bloom=g.createRadialGradient(0,0,3,0,0,280);
    bloom.addColorStop(0,'#e69e435d');bloom.addColorStop(1,'#cd733500');
    oval(0,0,280,280,bloom);
    const together=gain;
    {
      g.save();g.globalAlpha=gain;
      oval(0,-22,307,163,null,'#eeb66275',1.8);
      if(active(2)){
        at(-176,36,.49,()=>stops.packet(0,true),-.12);
      }
      if(m.route==='river'){
        at(142,43,.55,()=>paperBoat(time,wave),-.08);
      }
      if(active(0)||(m.route==='river'&&m.watched)){
        at(-88,-134,.45,()=>Whale(0,-wave*14,.83,time));
      }
      g.restore()
    }
 for(let i=0;i<4;i++)oval(0,78+i*7,140+i*27+Math.sin(time*.8+i)*14,7+i*4,null,'#ebaa5e69',1.6);
 for(let i=0;i<2;i++){
 const x=i?213-153*together:-62;
 const h=i?1.07:.77;
 at(x,76,h,()=>{
 g.scale(i?-1:1,1);
 if(i)path('M-16 -106Q-38 -78 -43 -13L13 -13L4 -101Z','#100f11',gold,2);
 else path('M-22 -70L-37 -11L14 -11L7 -77Z','#100f11',gold,2);
 const head=i?-122:-89;
 oval(-3,head,21,24,'#151416',gold,2);
 if(i)oval(-19,head-20,10,11,'#151416',gold,2);
 else path('M-23 -94L-32 -105L-20 -102L-20 -115L-4 -108L19 -111L6 -96Z',gold);
 oval(12,head,2,2,cream);
 line(-16,-12,-20,0,gold,3);line(5,-12,9,0,gold,3);
 line(-4,head+37,22,head+53,gold,3);
 line(22,head+53,40,head+37,gold,3)
 })
 }
    if(m.trail?.length&&active(0)){
      const progress=quiet?1:limit(elapsed/1.3);
      rememberedLine(m.trail,progress,0,'#8dcee1bb');
      if(m.shared)rememberedLine(m.trail,quiet?1:limit((elapsed-.66)/1.32),9,'#ffd589cf')
    }
    const yy=-75+Math.sin(time*.85)*5;
    oval(0,yy,19+12*together,19+12*together,gold);
    oval(-3,yy-3,14+10*together,14+10*together,cream);
    for(let i=0;i<13;i++){
      const a=i*tau/13+time*.06,b=35+together*4+wave*4;
      line(Math.cos(a)*b,yy+Math.sin(a)*b,Math.cos(a)*(b+8),yy+Math.sin(a)*(b+8),gold,2);
    }
    if(active(1)){
      path('M-16 '+(yy-10)+' L0 '+yy+' L12 '+(yy-15),null,'#45341d',3);
    }
  });
}
function leave(){
  if(!s)return;
  s.ctx.root.replaceChildren();s.ctx.root.hidden=true;s=null;
}
window.Finale={enter,draw,key,leave};
})();
