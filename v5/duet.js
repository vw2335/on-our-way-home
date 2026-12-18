// Sunday Wash. One line on the glass, played back in two registers.
(() => {
  'use strict';
  const {g,at,path,oval,limit,ease}=Ink;
  const {sin,cos,hypot,atan2,min,max,PI}=Math;
  const scale=[293.66,329.63,369.99,440,493.88,587.33,659.25,739.99,880];
  const ice={edge:'#083a50',body:'#8deae9',tail:'#37bdc6',light:'#e4ffef',thread:'#a0fff3'};
  const sun={edge:'#57362b',body:'#ffbd4a',tail:'#e9853a',light:'#fff2b5',thread:'#ffd05c'};
  function pitch(y,H,C){
    const height=limit(.5+(C.cy-y*H)/(C.q*555));
    return scale[Math.round(height*(scale.length-1))];
  }
  function pluck(sound,hz,i){
    sound.duck?.(1.55);
    if(!sound.musicalTone){sound.note?.(i);return}
    sound.musicalTone(hz,0,1.28,.153+.011*min(i,4),'glass');
  }
  function compose(e,hz,first,sound){
    // Leave a breath for Mom's one spoken line before her hand answers.
    e.lead=first?1.45:.31;
    e.follow=max(2.04,e.beats.at(-1)+.58);
    e.braid=e.lead+e.follow;
    e.duration=e.braid+3.04;
    e.melody=hz.slice();e.score=[];e.nextTone=0;
    const add=(at,hz,dur,gain,kind)=>e.score.push({at,hz,dur,gain,kind});
    for(let i=0;i<hz.length;i++){
      const swell=sin(PI*(i+.45)/(hz.length+.15));
      const t=e.lead+e.beats[i];
      add(t,hz[i]*.5,1.65,.155+.063*swell,'warm');
      add(t+.23,hz[i],1.26,.086+.038*swell,'glass');
    }
    // The two schools turn together on the last pitch, its fifth and its octave.
    const tail=hz.at(-1);
    add(e.braid+.04,tail*.5,2.32,.147,'warm');
    add(e.braid+.31,tail*.75,2.19,.076,'air');
    add(e.braid+.78,tail,1.94,.094,'glass');
    add(e.braid+1.33,tail*.5,1.64,.078,'air');
    sound.duck?.(e.duration+.14);
  }
  function play(e,t,sound){
    const age=t-e.at;
    // Schedule only the next few frames. Pause, mute and scene changes don't
    // leave a long queue of notes on the audio clock.
    while(e.nextTone<e.score.length&&e.score[e.nextTone].at<=age+.065){
      const n=e.score[e.nextTone++];
      if(age<n.at+.18)sound.musicalTone?.(n.hz,max(0,n.at-age),n.dur,n.gain,n.kind);
    }
    while(e.next<e.beats.length&&age>=e.lead+e.beats[e.next]){
      if(!sound.musicalTone)sound.note?.(e.next,true);
      e.ping=e.at+e.lead+e.beats[e.next++];
    }
  }
  // Fit the actual stroke to the porthole with one uniform scale. Distance
  // rather than pointer-event density determines the spacing of the fish.
  function course(points,C,W,H){
    const xs=points.map(p=>p[0]*W),ys=points.map(p=>p[1]*H);
    const x=(min(...xs)+max(...xs))/2,y=(min(...ys)+max(...ys))/2;
    const r=max(1,...xs.map((u,i)=>hypot(u-x,ys[i]-y)));
    const z=min(C.R*.676/r,7.8);
    const a=xs.map((u,i)=>[(u-x)*z/C.R,(ys[i]-y)*z/C.R]);
    const d=[0];
    for(let j=1;j<a.length;j++)d.push(d[j-1]+hypot(a[j][0]-a[j-1][0],a[j][1]-a[j-1][1]));
    function point(q){
      const pos=limit(q)*d.at(-1);
      let j=1;
      while(j<d.length-1&&d[j]<pos)j++;
      const k=(pos-d[j-1])/max(.00001,d[j]-d[j-1]);
      return a[j-1].map((v,i)=>v+(a[j][i]-v)*k);
    }
    const tip=point(1),prior=point(.96);
    const length=max(.0001,hypot(tip[0]-prior[0],tip[1]-prior[1]));
    const tangent=tip.map((x,i)=>(x-prior[i])*.22/length);
    return {a,point,tangent};
  }
  function cubic(a,b,c,d,t){
    const v=1-t;
    return a.map((x,i)=>v*v*v*x+3*v*v*t*b[i]+3*v*t*t*c[i]+t*t*t*d[i]);
  }
  // Both schools read the same curve. On the last note they peel off in
  // opposite directions, pass through one another and rest beneath the whale.
  function swim(course,e,age,side){
    const hi=side<0,delay=hi?-.28:0;
    const u=(age-e.lead-delay)/e.follow;
    const offset=side*.042;
    if(u<=1){
      const p=course.point(u);
      p[1]+=offset;
      if(u<0){
        const k=limit(1+u*1.76);
        return cubic([side*.74,.28],[side*.79,-.26],
          [p[0]+side*.15,p[1]-.25],p,k);
      }
      return p;
    }
    const v=limit((age-e.braid-delay)/3.04);
    const tip=course.point(1);tip[1]+=offset;
    const first=[side*.635,-.32],second=[-side*.57,.22];
    if(v<.31){
      const out=tip.map((p,i)=>p+course.tangent[i]);
      return cubic(tip,out,[side*.42,-.80],first,v/.31);
    }
    if(v<.68)return cubic(first,[side*.86,.30+offset],[-side*.54,-.34+offset],second,(v-.31)/.37);
    return cubic(second,[-side*.66,.63],[-side*.24,.63],[-side*.095,.445],ease((v-.68)/.32));
  }
  function ribbon(points,color,width,alpha){
    if(points.length<2||alpha<=.001)return;
    g.save();g.globalAlpha*=alpha;
    g.beginPath();
    for(const [x,y] of points)g.lineTo(x,y);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();g.restore();
  }
  function fish(x,y,size,angle,palette,flutter){
    const {edge,body,tail,light}=palette;
    at(x,y,size,()=>{
      at(-13,0,1,()=>{
        path('M2 0Q-8 -9 -21 -10L-15 -1Q-15 6 -23 12Q-6 10 2 0Z',tail,edge,1.25);
        path('M0 0L-16 -7M-2 0L-18 9',null,light,1);
      },flutter);
      path('M-15 0Q-5 -10 5 -8Q15 -7 21 0Q9 14 -6 7Z',body,edge,1.65);
      path('M-12 0Q5 4 19 0Q6 12 -5 6Z',light);
      path('M-7 -3L-2 -11L6 -7L2 -5Z',tail,edge,1);
      path('M4 -3Q-2 -2 -7 4L2 3Z',tail);
      oval(12,-1.5,2.35,2.35,edge,light,.73);
      oval(12.4,-2.2,.65,.65,light);
    },angle);
  }
  function dance(e,C,W,H,t,quiet){
    // Reduced motion keeps the two schools on a still, legible copy of the stroke.
    const age=quiet?e.lead+e.follow*.82:min(e.duration,t-e.at);
    const fade=e.done?1-ease((t-e.end-.27)/1.34):1;
    if(fade<=0)return;
    if(e.layout!==W+'x'+H){
      e.layout=W+'x'+H;e.course=course(e.path,C,W,H);
    }
    const route=e.course,blend=ease(age/.55),tail=ease((age-e.braid)/1.35);
    const glow=quiet?0:Math.exp(-max(0,t-(e.ping??-20))*4.15);
    at(C.cx,C.cy,C.R,()=>{
      g.globalAlpha*=fade;
      // Cool and warm arcs of reflected light stay inside the steel rim.
      for(let side of [-1,1]){
        const palette=side>0?sun:ice;
        const a=(side>0?-.54:2.55)+.19*sin(age*1.2);
        for(let j=0;j<3;j++){
          g.save();g.globalAlpha*=blend*(.22-.045*j);
          g.beginPath();g.arc(0,0,.935-.025*j,a-.18*j,a+.93+.14*j);
          g.lineWidth=.009+.004*j;g.strokeStyle=palette.light;g.stroke();g.restore();
        }
      }
      const original=route.a.map(p=>[p[0],p[1]-.042]);
      ribbon(original,ice.thread,.022,(1-tail)*.21);
      ribbon(original,ice.light,.008,(1-tail)*.64);
      if(quiet)ribbon(route.a.map(p=>[p[0],p[1]+.042]),sun.thread,.011,.75);
      for(const side of [-1,1]){
        const palette=side>0?sun:ice;
        const point=u=>swim(route,e,u,side);
        const [x,y]=point(age);
        const hand=[C.cx+x*C.R,C.cy+y*C.R];
        if(side>0)e.tip=hand;else e.childTip=hand;
        const trail=[];
        const span=age<e.braid?e.follow+.34:1.72;
        const start=min(age,max(e.lead-(side<0?.28:0),age-span));
        for(let j=0;j<=74;j++)trail.push(point(start+(age-start)*j/74));
        const strength=blend*ease((age-start)/.16)*(1-.73*ease((age-e.duration+.64)/.64));
        ribbon(trail,palette.thread,.048,.135*strength);
        ribbon(trail,palette.thread,.018,.88*strength);
        ribbon(trail,palette.light,.006,.95*strength);
        for(let j=6;strength>.04&&j<74;j+=7){
          const [a,b]=trail[j];
          oval(a,b+.023*sin(j*2),.006,.006,palette.light);
        }
        // Five followers ease into a loose fan rather than stacking up at rest.
        const end=ease((age-e.duration+.84)/.84);
        for(let j=5;j>=0;j--){
          const delay=.151*j;
          const local=age-delay,near=point(local-.032),next=point(local+.032);
          let [a,b]=point(local);
          let angle=atan2(next[1]-near[1],next[0]-near[0]);
          const restAngle=side>0?-.22:PI+.22;
          a+=(-side*(.095+j*.103)-a)*end;
          b+=(.445+.056*sin(.92*j)+.038*(j%2)-b)*end;
          angle+=atan2(sin(restAngle-angle),cos(restAngle-angle))*end;
          const wag=j?((j%2?1:-1)*(.031+j*.005))*(1-end):0;
          a-=sin(angle)*wag;b+=cos(angle)*wag;
          const size=(j?.00265-.000175*j:.00406)*(.89+.11*blend);
          g.save();g.globalAlpha*=ease((age-.076*j)/.38);
          fish(a,b,size,angle,palette,.23*sin(age*6.3+j*1.36+side));g.restore();
        }
        if(glow>.02){
          const radius=.066+.092*(1-glow);
          g.save();g.globalAlpha*=glow;
          oval(x,y,radius,radius,null,palette.light,.009);
          for(let i=0;i<5;i++){
            const a=1.257*i+side*.36;
            oval(x+cos(a)*radius*1.24,y+sin(a)*radius*1.24,.009,.009,palette.light);
          }
          g.restore();
        }
      }
    });
  }
  window.WashDuet={pitch,pluck,compose,play,dance};
})();
