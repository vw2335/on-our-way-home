// Sunday Wash. The camera returns to the glass so we can see Mom come back and join in.
(() => {
  'use strict';
  const {canvas,g,oval,at,limit,ease,tau,line,box,wash}=Ink;
  const {sin,cos,hypot,min,max}=Math;
  const duet=window.WashDuet;
  const lines={
    followFish:'“They’re following your finger.”',
    beat:'“I can tap it, too.”',
    watch:'“Let’s watch it come around again.”'
  };
  let s,callAt,replyAt;
  function enter(ctx){
    const {root,memory:m}=ctx;
    callAt=replyAt=Infinity;
    s={ctx,t:0,noticed:null,fishAt:null,wave:null,revealAt:null,spoken:null,W:innerWidth,H:innerHeight,opened:0,spin:0,speed:0,lift:0,pull:0,
      last:-10,lastMove:-10,started:false,path:[],trail:[],waves:[],taps:0,
      echo:null,drag:null,beats:[],melody:[],dirty:false,shared:false,waited:false};
    // Revisiting starts a new encounter. The game commits this draft only on Walk on.
    Object.assign(m,{shared:false,oneMore:false,waited:false,swirls:0,beats:[],melody:[],trail:[]});
    root.hidden=false;
    root.innerHTML='<div class="wash-caption" role="status" aria-atomic="true"><div class="text"></div><div class="hint"></div></div><button type="button" class="wash-walk" hidden>Walk on <span aria-hidden="true">→</span></button>';
    s.words=root.querySelector('.text');s.hint=root.querySelector('.hint');
    s.walk=root.querySelector('.wash-walk');s.walk.onclick=walk;
    s.touch=matchMedia('(pointer:coarse), (max-width:680px)').matches;
    showWords();
    for(const [name,handler] of listeners)canvas.addEventListener(name,handler);
  }
  function walk(){
    if(!s||s.walk.hidden||s.ctx.isPaused())return;
    s.ctx.memory.laundry=true;
    s.ctx.done();
  }
  function showWords(){
    const {t,touch}=s;
    let text='',hint='',mom=false;
    if(s.spoken){
      if(t-s.spokeAt<4.4){mom=true;text=lines[s.spoken]}
      else if(!s.echo||s.echo.done)hint=touch?'Tap or drag for another duet.':'Drag or press Space for another duet.';
    }else if(t<callAt){
      if(s.fishAt===null){
        text='I know just when that sock will come back.';
        hint=touch?'Tap the yellow sock to follow it.':'Click the sock or press Space to follow it.';
      }else if(s.revealAt===null||(!s.ctx.quiet&&t-s.revealAt<.9)){
        text='Little fish behind the sock!';
        hint=touch?'Drag or tap to make a wave for them.':'Drag or press Space to make a wave for them.';
      }else{
        text='A whale in the wash!';
        hint=touch?'Drag or tap to lead the fish.':'Drag or press Space to lead the fish.';
      }
    }
    if(s.words.textContent!==text)s.words.textContent=text;
    if(s.hint.textContent!==hint)s.hint.textContent=hint;
    s.words.classList.toggle('mom',mom);
    if(s.speaker!==mom){
      s.speaker=mom;
      s.words.setAttribute('data-speaker',mom?'Mom':'Me');
    }
    // The invitation to walk comes on the release of the last chord.
    // Watching alone never starts a player phrase or requires an extra action.
    s.walk.hidden=!(s.shared||s.spoken==='watch')||!!(s.echo&&!s.echo.demo&&!s.echo.done);
  }
  function startTurn(){
    if(s.t>=callAt)s.ctx.memory.oneMore=true;
  }
  function ripple(x,y,reply=false){
    s.waves.push({x,y,t:s.t,reply});
    if(s.waves.length>16)s.waves.shift();
  }
  function play(x,y,noteY=y){
    if(s.t-s.last<.13)return;
    const {sound}=s.ctx;
    if(s.fishAt!==null)s.wave??=s.t;
    s.fishAt??=s.t;s.noticed??=s.t;
    s.started=true;s.dirty=true;
    // Preserve the player's intervals within a phrase. A long rest starts a new one.
    if(s.t-s.last>1.85||(s.echo&&s.last<s.echo.at)){s.beats=[];s.melody=[]}
    while(s.beats.length>=12||(s.beats.length>1&&s.beats.at(-1)+s.t-s.last>5.6)){
      s.beats.shift();s.melody.shift();
      const first=s.beats[0];s.beats=s.beats.map(v=>v-first);
    }
    s.beats.push(s.beats.length?s.beats.at(-1)+(s.t-s.last):0);
    s.last=s.t;s.taps++;
    const hz=duet.pitch(noteY,s.H,camera(s.W,s.H));
    s.melody.push(hz);ripple(x,y);duet.pluck(sound,hz,s.beats.length-1);
  }
  // A tap and Space both send a curved current along the sock's orbit.
  function arc(x,y){
    const {W,H,t}=s,{cx,cy,q:z}=camera(W,H);
    const a=s.angle??-1.6,noteY=y;
    // The first contact always catches the moving sock, even if it just passed.
    if(!s.started||x==null){x=(cx+cos(a)*232*z)/W;y=(cy+sin(a)*178*z)/H}
    const points=[];
    for(let j=0;j<=30;j++){
      const k=j/30,angle=a+k*2.08;
      const u=(cx+cos(angle)*232*z)/W,v=(cy+sin(angle)*178*z)/H;
      const blend=ease(k*3);
      points.push([x+(u-x)*blend,y+(v-y)*blend]);
    }
    s.arc={points,t};
    play(...points[0],noteY);
    if(!s.path.length||s.echo)s.tapPath=points;
    s.speed=1.23;s.lastMove=t;
    startTurn();
  }
  function coord(e){
    const b=canvas.getBoundingClientRect();
    return [limit((e.clientX-b.left)/b.width),limit((e.clientY-b.top)/b.height)];
  }
  function down(e){
    if(!s||s.ctx.isPaused()||e.button!==0||!e.isPrimary||s.drag)return;
    const [x,y]=coord(e);
    canvas.setPointerCapture(e.pointerId);
    s.drag={id:e.pointerId,x,y,dist:0,sinceCall:0,sinceBeat:0,points:[[x,y]],tracing:false};
    // A stationary contact is already a wave, even if the pointer is cancelled.
    arc(x,y);
  }
  // Uniform distance sampling keeps even a long, slow stroke small enough to revisit.
  function sample(points){
    if(points.length<=48)return points.slice();
    return Array.from({length:48},(_,i)=>points[Math.round(i*(points.length-1)/47)]);
  }
  function move(e){
    if(!s||s.drag?.id!==e.pointerId||s.ctx.isPaused())return;
    const d=s.drag,{W,H,t,ctx}=s,m=ctx.memory,[x,y]=coord(e);
    const dx=(x-d.x)*W,dy=(y-d.y)*H,dist=hypot(dx,dy),unit=min(W,H);
    if(dist<unit*.004)return;
    const cam=camera(W,H),rx=d.x*W-cam.cx,ry=d.y*H-cam.cy;
    const turn=(rx*dy-ry*dx)/max(rx*rx+ry*ry,(.2*unit)**2);
    s.speed=limit(s.speed*.7+turn*4,-2.6,2.6);
    d.x=x;d.y=y;d.dist+=dist;d.sinceBeat+=dist;d.points.push([x,y]);
    if(d.points.length>192)d.points=d.points.filter((_,i)=>!(i%2));
    if(t>=callAt){d.sinceCall+=dist;if(d.sinceCall>.065*unit)startTurn()}
    if(!d.tracing&&d.dist>.038*unit){
      d.tracing=true;m.swirls++;s.wave??=t;
      s.trail=[{x:d.points[0][0],y:d.points[0][1],t}];s.arc=null;
    }
    if(!d.tracing)return;
    s.lastMove=t;
    s.trail.push({x,y,t});
    if(s.trail.length>100)s.trail.shift();
    s.path=sample(d.points);s.tapPath=null;s.dirty=true;
    const changed=duet.pitch(y,H,cam)!==s.melody.at(-1);
    if(t-s.last>.225&&(d.sinceBeat>.16*unit||changed&&d.sinceBeat>.065*unit)){
      play(x,y);d.sinceBeat=0;
    }
  }
  function up(e){
    if(!s||s.drag?.id!==e.pointerId)return;
    s.drag=null;
  }
  const listeners=[['pointerdown',down],['pointermove',move],['pointerup',up],
    ['pointercancel',up],['lostpointercapture',up]];
  function key(code){
    if(!s||s.ctx.isPaused())return false;
    if(['Space','ArrowUp','KeyW'].includes(code))arc();
    else if(code==='Enter'||(!s.walk.hidden&&['ArrowRight','KeyD'].includes(code)))walk();
    else return false;
    return true;
  }
  function answer(W,H){
    const {t,ctx}=s,m=ctx.memory;
    if(t<replyAt)return;
    if(!s.spoken){
      s.spoken=m.swirls?'followFish':s.started?'beat':'watch';
      s.spokeAt=t;
      if(!s.started)s.waited=m.waited=true;
      ctx.sound.voice?.(s.spoken);
    }
    const original=s.tapPath||s.path;
    // The first reply includes anything drawn before Mom arrived. Later phrases are
    // independent. The reply owns a snapshot, so the hand can keep moving.
    const fresh=s.dirty&&original.length>1&&s.beats.length;
    if(!s.echo||s.echo.done&&fresh&&t-s.lastMove>.74&&t-s.echo.end>.32){
      const demo=!fresh;
      if(demo&&s.started&&s.drag)return;
      const points=demo?[]:original.slice();
      const beats=demo?[]:s.beats.slice();
      const first=!s.echo;
      s.echo={at:t,path:points,traced:original===s.path,beats,next:0,demo,done:false,duration:1.62};
      if(!demo)duet.compose(s.echo,s.melody,first,ctx.sound);
      s.dirty=false;
    }
    const e=s.echo;
    if(e.done)return;
    const age=t-e.at;
    if(!e.demo)duet.play(e,t,ctx.sound);
    else e.progress=ctx.quiet?1:limit(age/e.duration);
    if(age<e.duration)return;
    e.done=true;e.end=t;
    if(!e.demo){
      s.shared=m.shared=true;m.waited=false;m.beats=e.beats.slice();m.melody=e.melody.slice();
      if(e.traced)m.trail=e.path.slice();
    }else{
      s.waited=true;
      if(!s.started)m.waited=true;
    }
  }
  function scale(W,H){return min(H/840,max(W/1030,H/1470))}
  function camera(W,H){
    const k=s.ctx.quiet?Number(s.t>=callAt):ease((s.t-callAt)/1.52);
    const z=scale(W,H),R=min(H*.304,W*.416);
    const cx=W*.5,cy=H*.46+(min(.468*H,.665*H-R*.90)-H*.46)*k;
    const q=z+(R/398-z)*k;
    const r=R+(hypot(W,H)*.78-R)*(1-k)**2;
    return {k,z,R,cx,cy,q,r,foot:H*.79};
  }
  function glass(W,H,z,t){
    const k=s.opened;
    if(k>=1)return;
    const cx=W*.5,cy=H*.46,r=329*z+(hypot(W,H)*.77-329*z)*k;
    g.save();
    g.beginPath();g.rect(0,0,W,H);g.moveTo(cx+r,cy);g.arc(cx,cy,r,0,tau);
    g.fillStyle='#182b37';g.fill('evenodd');
    for(const [offset,width,color] of [[44,80,'#71898b'],[39,48,'#93aba6'],[35,5,'#bed1c7'],[16,20,'#314853'],[6,5,'#d9e3ca'],[0,7,'#102838']]){
      oval(cx,cy,r+offset*z,r+offset*z,null,color,width*z);
    }
    for(let j=0;j<8;j++){
      const a=j*tau/8+.19;
      const x=cx+(r+55*z)*cos(a),y=cy+(r+55*z)*sin(a);
      oval(x,y,7*z,7*z,'#44575d','#bfcec2',1.6*z);
      line(x-4*z,y+2*z,x+4*z,y-2*z,'#132e38',2*z);
    }
    g.globalAlpha=(1-k)*.42;
    g.strokeStyle='#e3f3d7';g.lineWidth=6*z;g.beginPath();
    g.arc(cx,cy,r-21*z,3.42,4.74+.06*sin(t));g.stroke();g.restore();
  }
  // The steel fronts of machines 03–05 reappear around the same moving sea.
  function shop(W,H,C){
    const {cx,cy,R:r,foot}=C;
    box(0,0,W,H,'#777b75');
    const width=r*2.59,top=cy-r*1.23,bottom=foot-H*.05;
    for(let j=-Math.ceil(W/width);j<=Math.ceil(W/width);j++){
      const x=cx+j*width,l=x-width/2;
      box(l+3,0,width-6,bottom,wash(0,bottom,'#a9aca3','#eeeade','#c8c8bd'));
      box(l+7,0,4,bottom,'#f4f1e0');
      if(top>r*.31){
        box(l+6,top-r*.31,width-12,r*.27,'#444b47');
        Ink.text(String(4+j).padStart(2,'0'),l+.25*r,top-r*.105,r*.18,'#fbf7e9');
        for(let i=0;i<4;i++)box(x+r*(.48+.11*i),top-r*.19,r*.07,r*.07,'#e9e7d8');
        oval(x+r*1.05,top-r*.158,.098*r,.098*r,'#e2e2d2','#4d544d',1.6);
      }
      oval(x,cy,r*1.16,r*1.16,'#a1a59e','#282f2c',r*.016);
      oval(x,cy,r*1.105,r*1.105,'#d6d8cc','#f8f4dd',r*.011);
      oval(x,cy,r*1.045,r*1.045,'#59635e','#252b29',r*.017);
      if(j){
        oval(x,cy,r,r,'#797f77');
        g.beginPath();g.arc(x,cy,r*.88,.53,2.63);
        g.lineWidth=r*.018;g.strokeStyle='#dedfd3';g.stroke();
      }
      for(let i=0;i<3;i++)box(l+r*.18,bottom-(.19-.04*i)*r,.37*r,.018*r,'#686b63');
    }
    if(top-r*.31>H*.15){
      const h=min(H*.064,W*.126),y=top-r*.42-h;
      box(0,y,W,h,'#191c1a');
      Ink.text('S U N D A Y    W A S H',cx,y+h*.69,h*.49,'#f5f1df','Georgia','normal');
      box(0,y+h+4,W,2,'#363a36');
    }
    box(0,bottom,W,H*.025,'#454943');
    box(0,bottom+H*.025,W,H*.093,'#c9c9bd');
    line(0,bottom+H*.029,W,bottom+H*.029,'#f0ecdd',3);
    for(let j=-5;j<6;j++)line(cx+j*H*.33,bottom+H*.028,cx+j*H*.38,bottom+H*.115,'#787a71',1.5);
    box(0,foot+H*.063,W,H*.15,'#444942');
    box(0,foot+H*.063,W,H*.006,'#f1ecdb');
    box(0,foot+H*.072,W,H*.009,'#999d91');
  }
  function exchange(W,H,C){
    const e=s.echo;if(!e)return;
    if(!e.demo){duet.dance(e,C,W,H,s.t,s.ctx.quiet);return}
    // A watcher sees Mom quietly follow the turning sock, without invented notes.
    const a=s.angle;
    e.tip=[C.cx+cos(a)*232*C.q,C.cy+sin(a)*178*C.q];
  }
  // The near hand carries Mom’s bag. Her free hand taps the glass in time with the reply.
  function reach(x,y,q,dir,k,fx,fy,mother){
    const a=mother?135:81;
    const arm=mother?'#1a1d1a':'#f3eedb';
    const dx=dir*fx,dy=fy;
    const tip=[x+q*dx,y+q*dy];
    if(k<=0)return tip;
    at(x,y,q,()=>{
      const ex=dir*(16+5*k),ey=-a+30-13*k;
      for(const [width,color] of [[mother?17:13,'#171916'],[mother?13:9,arm]]){
        g.beginPath();g.moveTo(0,-a);g.lineTo(ex,ey);g.lineTo(dx,dy);
        g.lineWidth=width;g.strokeStyle=color;g.stroke();
      }
      line(ex-dir*2,ey+5,dx-dir*3,dy+5,mother?'#ede9d9':'#393c39',1.1);
      oval(dx,dy,6,5,'#fff2d4','#181c19',1.5);
      line(dx,dy,dx+dir*8,dy-6,'#151916',5);
      line(dx,dy,dx+dir*8,dy-6,'#fff2d4',2.6);
    });
    return [tip[0]+8*dir*q,tip[1]-6*q];
  }
  function people(W,H,C,time){
    const {t,ctx,echo:e}=s,{cx,foot,R}=C;
    const still=ctx.quiet;
    const body=min(H*.00174,W*.00259);
    const kidX=cx-R*.73;
    const returned=still?Number(t>=callAt):ease((t-callAt+.05)/1.83);
    const stopX=cx+R*.78;
    const startX=W+body*58;
    const mx=startX+(stopX-startX)*returned;
    const motion=still?0:min(1,returned*10,(1-returned)*9);
    const phase=(startX-mx)*Math.PI/(61*body);
    const base=foot;
    const quietBeat=still?0:Math.exp(-max(0,t-(e?.ping??-10))*5.7);
    const active=e&&!e.done;
    const raised=e?(still?Number(active):ease((t-e.at+.1)/.32)*(1-(e.done?ease((t-e.end)/.7):0))):0;
    const show=s.started&&(!e||s.dirty||!e.demo&&!e.done);
    const q=still?Number(show):show?ease((t-callAt+.07)/.67):e&&!e.demo?ease(1-(t-e.end)/.55):0;
    oval(kidX-6,base+1,body*38,body*5,'#20251f5c');
    oval(mx-5,foot+1,body*44,body*5,'#20251f5c');
    const finger=reach(kidX,base,body,1,q,7+q*27,-48-47*q,false);
    at(kidX,base,body,()=>window.walker(g,'kid',0,0,1,0,0,time,true));
    const target=e?.tip??[cx,C.cy];
    const tip=reach(mx,foot,body,-1,raised,
      7+raised*(38+quietBeat*7+8*limit((mx-target[0])/R)),
      -84-raised*(57+limit((C.cy-target[1])/R,-1,1)*22+quietBeat*9),true);
    at(mx,foot,body,()=>window.walker(g,'mom',0,0,-1,phase,motion,time,returned>.96));
    if(q>.45){
      oval(...finger,4*body,4*body,'#d6fff3','#296371',body);
      if(e?.childTip&&!e.done&&!s.dirty){
        for(let j=1;j<11;j++){
          const u=(j+(still?0:(t*3)%1))/12;
          const r=body*(2.48-1.12*u);
          oval(finger[0]+(e.childTip[0]-finger[0])*u,finger[1]+(e.childTip[1]-finger[1])*u-sin(u*Math.PI)*body*13,r,r,'#c1fff0');
        }
      }
    }
    if(raised>.02){
      const rad=(7+quietBeat*10)*body;
      oval(...tip,rad,rad,null,'#ffc951',2*body);
      oval(...tip,5*body,5*body,'#ffda72','#312e24',body);
      for(let j=1;j<11;j++){
        const k=(j+(still?0:(t*3)%1))/12;
        const d=body*(2.6-1.3*k);
        oval(tip[0]+(target[0]-tip[0])*k,tip[1]+(target[1]-tip[1])*k-sin(k*Math.PI)*body*13,d,d,'#ffe49e');
      }
    }
  }
  function thread(points,W,H,z,color,alpha,dy=0){
    if(points.length<2||alpha<=0)return;
    g.save();g.globalAlpha*=alpha;
    g.strokeStyle=color;g.lineWidth=max(z*3.4,2.3);
    g.beginPath();
    for(const [x,y] of points)g.lineTo(x*W,y*H+dy);
    g.stroke();
    const [x,y]=points.at(-1);
    oval(x*W,y*H+dy,5*z,5*z,color);g.restore();
  }
  // A small school first follows the sock, then moves onto the player's current.
  // Sample by distance so a slow stroke and a quick swipe both keep the fish apart.
  function school(points,W,H,C,alpha,time){
    if(s.fishAt===null||points.length<2||alpha<=0)return;
    const z=C.q;
    g.save();g.globalAlpha*=alpha;
    let gap=16*z,fish=0;
    for(let i=points.length-1;i>0&&fish<6;i--){
      const x=points[i][0]*W,y=points[i][1]*H;
      const dx=x-points[i-1][0]*W,dy=y-points[i-1][1]*H;
      const length=hypot(dx,dy);
      while(length>gap&&fish<6){
        const f=fish++;
        at(x-dx*gap/length,y-dy*gap/length,z*(1.08-f*.06),()=>{
          g.translate(0,(f%2?1:-1)*(11+sin(time*3+f)*5));
          Ink.path('M-12 0L-23 -10L-23 9Z',f?'#b1ede3':'#ffdb78','#123b4e',1.8);
          Ink.path('M-14 0Q0 -17 18 0Q1 17 -14 0Z',f?'#d1fff1':'#fff0a7','#123b4e',1.8);
          oval(8,-1,2.3,2.3,'#0d304b');
        },Math.atan2(dy,dx));
        gap+=42*z;
      }
      gap-=length;
    }
    g.restore();
  }
  function wake(W,H,C,points,alpha,time){
    if(s.fishAt===null)return;
    const orbit=Array.from({length:28},(_,i)=>{
      const a=s.angle-.32-(27-i)*.056;
      return [(C.cx+cos(a)*232*C.q)/W,(C.cy+sin(a)*178*C.q)/H];
    });
    const visible=s.ctx.quiet?1:ease((s.t-s.fishAt)/.4);
    const active=points.length>1?alpha:0;
    const replay=s.echo&&!s.echo.demo;
    const home=!replay?1:s.echo.done?ease((s.t-s.echo.end-.3)/1.25):1-ease((s.t-s.echo.at)/.62);
    school(orbit,W,H,C,home*visible*(1-active),time);
    thread(points,W,H,C.q*1.45,'#c5fffa',active*.86);
    school(points,W,H,C,active,time);
  }
  // Watching one full revolution uncovers the wake. Input can uncover it immediately.
  // A second gesture brings the whale up early. A quiet watcher sees it in due course.
  function discovery(t,quiet){
    if(s.fishAt===null&&t>=6.55)s.fishAt=6.55;
    const due=s.wave!==null?s.wave+1.16:max(11.6,(s.noticed??0)+5.4);
    if(s.revealAt===null&&t>=due)s.revealAt=due;
    s.opened=s.fishAt===null?0:quiet?1:ease((t-s.fishAt)/1.6);
    if(s.revealAt===null)return 0;
    const earliest=max(10.8,s.revealAt+3.45);
    if(callAt===Infinity&&t>=earliest&&(t-s.lastMove>1.55||t>=earliest+5)){
      callAt=t;replyAt=t+1.9;
    }
    return quiet?1:ease((t-s.revealAt)/1.65);
  }
  function draw(W,H,t,dt){
    if(!s)return;
    dt=limit(dt??t-s.t,0,.1);s.t=t;s.W=W;s.H=H;
    const {quiet}=s.ctx,z=scale(W,H),time=quiet?3:t;
    const whale=discovery(t,quiet);
    s.spin+=s.speed*dt;s.speed*=Math.exp(-dt*2.22);
    s.angle=quiet?-.88:time*.96-1.6+s.spin;
    let points=s.trail.filter(p=>t-p.t<2.3).map(p=>[p.x,p.y]);
    if(s.arc&&t-s.arc.t<2.3){
      const n=quiet?31:2+Math.floor(29*ease((t-s.arc.t)/.69));
      points=s.arc.points.slice(0,n);
    }
    const alpha=limit((2.3-t+s.lastMove)/1.21);
    const C=camera(W,H),{cx,cy,k,r,q}=C;
    const flow=points.map(([x,y])=>({x:(x*W-cx)/q,y:(y*H-cy)/q,strength:alpha*.48}));
    const target=flow.at(-1),smooth=1-Math.exp(-dt*4.6);
    s.pull+=((target?limit(target.x/325,-1,1)*alpha:0)-s.pull)*smooth;
    s.lift+=((target?limit(target.y/320,-1,1)*alpha:0)-s.lift)*smooth;
    answer(W,H);showWords();
    s.waves=s.waves.filter(p=>t-p.t<1.18);
    const age=t-max(s.waves.at(-1)?.t??-5,s.echo?.ping??-5),pulse=quiet?0:Math.exp(-age*3.2);
    const e=s.echo;
    const duetLevel=!e||e.demo?0:e.done?1-ease((t-e.end)/1.6):quiet?1:ease((t-e.at)/.68);
    // The feet, pavement and steel rim move as one as the camera pulls back.
    const dolly=paint=>at(cx,cy,r/C.R,()=>{g.translate(-cx,-cy);paint()});
    if(k)dolly(()=>shop(W,H,C));
    g.save();
    if(k){g.beginPath();g.arc(cx,cy,r,0,tau);g.clip()}
    g.save();g.translate(cx,cy);g.scale(q/z,q/z);g.translate(-.5*W,-.46*H);
    window.into(0,W,H,time,5,0,0,0,pulse*(1-.72*duetLevel),flow,{open:s.opened,angle:s.angle,whale,duetLevel,shoal:s.opened*(.25+.75*whale)*(1-.87*duetLevel),
      spin:quiet?0:s.spin,pull:quiet?0:s.pull,lift:quiet?0:s.lift,narrow:k>.5||W/z<830});
    g.restore();
    if(!k)glass(W,H,z,time);
    wake(W,H,C,points,alpha,time);
    exchange(W,H,C);
    for(const p of s.waves){
      const age=t-p.t,rad=(quiet?42:12+age*139)*q;
      g.save();g.globalAlpha*=limit(1-age/1.18);
      oval(p.x*W,p.y*H,rad,rad*.79,null,'#dafff0',2.7*z);g.restore();
    }
    g.restore();
    if(k){
      if(k<.999)oval(cx,cy,r,r,null,'#f0eddd',max(1,6*z));
      dolly(()=>people(W,H,C,time));
    }
  }
  function leave(){
    if(!s)return;
    s.ctx.sound.voice?.('stop');
    for(const [name,handler] of listeners)canvas.removeEventListener(name,handler);
    if(s.drag&&canvas.hasPointerCapture(s.drag.id))canvas.releasePointerCapture(s.drag.id);
    s.ctx.root.replaceChildren();s.ctx.root.hidden=true;s=null;
  }
  window.Laundry={enter,draw,key,leave};
})();
