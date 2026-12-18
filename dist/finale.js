// The original doorstep sequence runs on the scene clock. Its score is the
// same looping recording already playing on the street.
(() => {
'use strict';
const {g,oval,box,line,at,path,tau,ease,rng}=Ink;
const gold='#ffd589',cream='#fff2ce';
// Only remember stops the player actually experienced. The short exchange
// takes the same two musical cues on every path, including a walk with skips.
function cards(m={}){
 const [child,mom,detail]=m.laundry
   ? ['Mom, there’s a whale in the washing machine.','Show me.','That time, I wanted her to stay and watch it with me.']
   : m.crossing?.waited
   ? ['The light changed again.','I know. I was waiting for you.','I needed another green light. Mom waited for mine.']
   : m.market?.reachedQuiet||m.market?.breaks
   ? ['I could hear you by the door.','I’ll meet you there next time.','A few steps made it easier to hear one voice.']
   : ['Did it take ten minutes?','I forgot to count.','I like the sound our feet make when we walk together.'];
 const story=[
   '“'+child+'”',
   '“'+mom+'”',
   'I’m autistic. When I stop, it can mean a lot of things.',
   detail,
   'Some days, keeping up with everyone else takes everything you have.',
   'Sometimes, a little more time is all it takes to share a whole world.',
   'Walk at their pace. Ask what they need. Stay to see what they see.',
   'Autism is a lifelong developmental difference.',
   'It can shape how a person communicates and how they experience sound, light and touch.',
   'Autism has no single cause. Genetics is one of many factors.',
   'This was one child’s walk home. Every autistic person has a story of their own.'
 ];
 // Keep the exchange in time with the figures. After that allow about
 // 165 words per minute and at least 2.5 seconds with the full line visible.
 let at=3;
 return story.map((line,i)=>{
   const cue=[at,line];
   const words=line.split(/\s+/).length;
   at=i===0?7.7:i===1?11.4:at+Math.max(line.length/26+3.25,words/2.75+1.8);
   return cue;
 });
}
let s,lines;
function enter(ctx){
  leave();
  lines=cards(ctx.memory);
  const {root}=ctx;
  root.hidden=false;root.style.opacity=0;
  root.innerHTML='<h2 class="last" aria-live="polite" aria-atomic="true"></h2><button id="replay" class="again" hidden>Walk again</button>';
  const again=root.querySelector('.again'),caption=root.querySelector('h2');
  s={ctx,again,caption,current:-1,letters:[]};
  again.onclick=()=>{if(s&&!ctx.isPaused()&&!again.hidden)ctx.restart(false)};
  Journey.markFinished();
}
function key(code){
  if(!s||s.ctx.isPaused()||!['Space','Enter','ArrowRight'].includes(code))return false;
  // A held walking key cannot skip text. Only the finished story can restart.
  if(!s.again.hidden&&code!=='ArrowRight')s.ctx.restart(false);
  return true;
}
function setLine(k){
  const {caption}=s,str=lines[k][1];
  s.current=k;s.letters=[];caption.setAttribute('aria-label',str);
  caption.replaceChildren();s.ctx.root.scrollTop=0;
  let index=0;
  for(const word of str.split(' ')){
    const w=document.createElement('span');w.className='word';w.setAttribute('aria-hidden','true');
    for(const char of word){
      const letter=document.createElement('span');
      letter.textContent=char;w.append(letter);
      s.letters.push({letter,delay:index++/26});
    }
    caption.append(w);
    if(index<str.length){
      const gap=document.createElement('span');gap.setAttribute('aria-hidden','true');gap.textContent=' ';
      caption.append(gap);index++;
    }
  }
}
function draw(W,H,timeInWalk){
 if(!s)return;
 const {ctx}=s,reduced=ctx.quiet,t=timeInWalk;
 const fade=ease((t-1.2)/2.1);
 if(fade<1){
   const a=reduced?0:ease(t/1.85);
   const ground=ctx.ground??H*.785;
   g.save();g.translate(W*.5,ground);g.scale(1+a*.11,1+a*.11);g.translate(-W*.5,-ground);
   ctx.homeView?.(a);g.restore();
 }
 box(0,0,W,H,'rgba(7,10,15,'+fade+')');
 if(t<3)return;
 const time=reduced?4:t;
 const y=H*.325, z=Math.min(W/650,H/830);
 at(W/2,y,z,()=>{
 const light=reduced?1:ease((t-3)/3);
 g.globalAlpha=light;
 const bloom=g.createRadialGradient(0,0,3,0,0,280);
 bloom.addColorStop(0,'#e69e435d');bloom.addColorStop(1,'#cd733500');
 oval(0,0,280,280,bloom);
 const r=rng(505);
 for(let i=0;i<107;i++){
 const x=(r()-.5)*W/z,dy=(r()-.5)*H/z;
 const a=1.2+r()*1.2+Math.sin(time*.83+i);
 oval(x,dy+Math.sin(i+time*.5)*6,a*.58,a*.58,'#ffd58e8c')
 }
 const together=reduced?1:ease((t-7.3)/4.1);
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
 const yy=-84+Math.sin(time*.85)*5;
 oval(0,yy,18+14*together,18+14*together,gold);
 oval(-4,yy-4,13+10*together,13+10*together,cream);
 for(let i=0;i<13;i++){
 const a=i*tau/13+time*.06,b=42+together*12;
 line(Math.cos(a)*b,yy+Math.sin(a)*b,Math.cos(a)*(b+9),yy+Math.sin(a)*(b+9),gold,2)
 }
 g.globalAlpha=1
 });
 const k=lines.reduce((i,line,j)=>line[0]<=t?j:i,0);
 if(k!==s.current)setLine(k);
 const since=t-lines[k][0],last=k===lines.length-1;
 // Match the first edition's 26-character reveal while allowing Pause and
 // reduced motion to take effect even in the middle of a sentence.
 for(const {letter,delay} of s.letters){
   letter.style.opacity=reduced?1:1-(1-Ink.limit((since-delay)/.16))**2;
 }
 ctx.root.style.opacity=reduced?1:Math.min(ease(since/.42),last?1:ease((lines[k+1][0]-t)/.58));
 s.again.hidden=!last||(!reduced&&(since-.18)*26<lines[k][1].length);
}
function leave(){
 if(!s)return;
 s.ctx.root.replaceChildren();s.ctx.root.hidden=true;s=null;
}
window.Finale={enter,draw,key,leave};
})();
