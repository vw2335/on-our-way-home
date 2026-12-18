// The far curb is up the page. Origin is halfway between the two pairs of shoes.
(() => {
  'use strict';
  const {g, at, path, line, oval, poly, limit} = window.Ink;
  const {sin, cos, atan2, PI, max} = Math;
  const ink = '#171916', paper = '#f1efe6', fold = '#373a35', shade = '#c2c3b6';
  const mix = (a,b,u) => a+(b-a)*u;

  function legs(x, hip, phase, amount, adult) {
    const wide=adult?8.3:7.2, calf=adult?5:4.5;
    // The far shoe recedes; the heel of the returning shoe rolls up towards us.
    function foot(side) {
      const a=phase+(side<0?PI:0);
      const lift=max(0,sin(a))**2*amount;
      const depth=(1-cos(a))*.5*amount;
      const sx=x+side*wide, ankle=sx+side*(1.1-2.2*lift);
      const sole=-(depth*(adult?7:5)+lift*(adult?9:6));
      const knee=sx+side*(.65-2.75*lift);
      const ky=hip*.51-3-depth*3-lift*(adult?7:4);
      const material=side<0?fold:ink;
      poly([sx-6.6,hip,knee-calf-.6,ky,ankle-calf,sole-5,
            ankle+calf,sole-5,knee+calf+.8,ky+1,sx+6.9,hip],material,ink,1.2);
      line(knee-side*3,ky-1,knee+side*1.5,ky+1,'#888c807d',1);
      at(ankle,sole,adult?1:.94,()=>{
        path('M-5 -12L4.5 -12L6 -6Q9 -4 7 -1L4 0H-5Q-8 -1 -7 -5Z',ink,ink,.8);
        path('M-5 -10Q0 -9 5 -10M-5 -3Q0 -2 6 -3',null,paper,1.05);
        if(lift>.05) oval(0,-4,5.5,3.8*lift,fold,paper,.85);
      },side*(.045+.19*lift));
    }
    const back=cos(phase)>0?-1:1;
    foot(back); foot(-back);
  }

  // Each sleeve runs all the way to the wrist. The last section turns with the hand.
  function arm(sx,sy,ex,ey,hx,hy,adult) {
    const angle=atan2(ex-hx,hy-ey), size=adult?1:.84;
    const wx=hx+sin(angle)*6*size, wy=hy-cos(angle)*6*size;
    const cloth=adult?ink:paper;
    const d='M'+sx+' '+sy+'L'+ex+' '+ey+'L'+wx+' '+wy;
    path(d,null,ink,adult?15:13.8);
    path(d,null,cloth,adult?13:10.3);
    at(hx,hy,size,()=>{
      path('M-4.4 -10L-3.9 2Q-3 6 1 6L4 4L4.8 -8Z',paper,ink,1.55);
      path('M-6.8 -13L6.5 -13L6 -5L-6 -5Z',cloth,ink,1.4);
      line(-5,-8,5,-8,adult?paper:ink,1);
      line(-4.7,-12,-5.3,-14,adult?shade:fold,.85);
    },angle);
    return angle;
  }

  function groceries(x,y,swing) {
    at(x,y,1,()=>{
      // The light handles meet under the curled fingers.
      path('M-11 16Q-10 3 -2 -2L3 -2Q12 5 12 15L8 14Q7 6 0 2Q-6 7 -7 16Z',paper,ink,1.55);
      path('M3 18L10 -8Q12 -13 15 -10L16 -7L10 18Z',ink,paper,1.1);
      path('M8 17L18 -4L18 3L22 0L17 13L20 11L14 20Z',ink,paper,1.1);
      path('M-14 13L-6 14L10 12L15 14L18 42L12 48L-17 46Z',paper,ink,1.75);
      path('M10 13L15 14L18 42L12 48L9 43Z',shade,ink,1.2);
      path('M-11 17L-7 24L-9 27M-13 42L-8 38M8 28L6 36M10 44L15 41',null,ink,1);
    },swing);
  }

  function coat(phase,stride,look,t,up=0) {
    const wind=sin(phase)*stride;
    path('M-7 -148L8 -147L11 -139Q23 -137 22 -126L16 -106L17 -98L29 -57L6 -56L2 -64L0 -55L-29 -57L-17 -102L-22 -126Q-23 -136 -9 -139Z',ink,ink,1.6);
    path('M-14 -98L-23 -60L-15 -61L-10 -93ZM2 -98L2 -66L9 -58L5 -89Z',fold);
    path('M-18 -106Q-2 -103 17 -106M-17 -102Q0 -99 17 -102M-13 -97L-19 -77M13 -96L21 -65',null,paper,1.05);
    path('M-5 -106L-6 -101L4 -101L5 -105Z',ink,paper,.9);
    path('M-15 -129L-12 -112M15 -134L13 -117M-22 -61L-9 -60',null,'#888a80',1);
    // Two folds of the scarf leave the nape in different directions.
    at(9,-141,1,()=>{
      path('M-7 3Q-3 14 6 20L18 26L14 17L18 15Q4 14 2 0Z',paper,ink,1.45);
      path('M9 17L13 21M5 15L9 19',null,ink,.95);
    },-.09+wind*.18+.035*sin(t*1.7));
    path('M-12 -148L12 -148L14 -139Q2 -133 -14 -139Z',paper,ink,1.5);
    path('M-11 -143Q1 -138 12 -143',null,ink,1.05);
    at(-3*look,-147,1,()=>{
      // A cheek, then the nose and eye, appear on the child's side as she turns.
      at(-5*look,0,1,()=>{
        path('M-11 -19L-12 -12L-16 -8L-12 -7L-10 -2Q-6 1 1 -2L8 -11L5 -21Z',paper,ink,1.55);
        if(look>.35)oval(-10,-12,1,1.15,ink);
      });
      at(3*look,0,1,()=>{
        path('M-13 -20Q-8 -32 6 -28Q17 -25 15 -13L12 -6L6 -1L0 -2L-7 0L-10 -7Q-15 -10 -13 -20Z',ink,ink,1.2);
        path('M-8 -23Q-4 -18 -2 -9M12 -18Q12 -11 7 -7',null,'#76796e',1.05);
        oval(4+3*look,-29,9.5,8.3,ink,ink,1,.25);
        path('M-4 -26Q0 -29 10 -26M-1 -34Q4 -37 7 -33',null,paper,.95);
      });
    },-.27*look+.71*up-.024*wind);
  }

  function backpack(phase,stride) {
    path('M-8 -94L7 -94L11 -88L17 -85L15 -65L21 -39L-21 -38L-16 -64L-17 -84L-10 -88Z',paper,ink,2);
    path('M-17 -45L-9 -43L17 -44M12 -64L15 -52',null,ink,1.2);
    path('M-15 -87L-9 -92L8 -92L16 -86Q9 -75 -2 -76Q-13 -77 -15 -87Z',shade,ink,1.55);
    path('M-10 -86Q0 -79 12 -86',null,ink,1.05);
    path('M-11 -66Q-20 -86 -11 -86M11 -66Q19 -81 12 -85',null,ink,3.5);
    at(0,-65,1,()=>{
      path('M-5 -14Q-5 -23 2 -22Q6 -22 6 -15',null,ink,2.6);
      path('M-14 -9Q-13 -18 -2 -17Q13 -18 14 -7L15 12Q14 17 9 17L-10 18Q-15 17 -15 11Z',ink,ink,1.45);
      path('M-11 -7Q-9 -14 -2 -13L8 -13M-10 -4L10 -5L11 10L-10 11ZM-9 0L9 -1M6 -1L7 3',null,paper,1.2);
      path('M-7 4L-3 3L-3 7L-7 8Z',paper);
    },.05*sin(phase)*stride-.04);
  }

  // The soles stay on the curb. The same rotation about each hip places the
  // coat, the shoulder joints, and the touch targets projected by the street.
  function pose(x,y,hip,angle){
    const c=cos(angle),d=sin(angle);
    return {
      point:(u,v)=>[x+u*c-(v+hip)*d, y-hip+u*d+(v+hip)*c],
      draw:paint=>at(x,y-hip,1,()=>{g.translate(0,hip);paint()},angle)
    };
  }
  function head(face,nod){
    // A sliver of cheek and an upturned nose appear under the moving fringe.
    const amount=Math.abs(face),side=face<0?-1:1;
    at(0,0,1,()=>{
      if(amount>.01){
        g.save();g.scale(side,1);g.globalAlpha*=limit(amount*3);
        path('M-6 -9Q4 -18 14 -8L15 -3L20 2L15 3L14 9Q13 13 5 13L1 17L-7 9Z',paper,ink,1.65);
        oval(11,-2,1.6,1.9,ink);
        path('M12 7L15 6',null,ink,1.15);g.restore();
      }
      at(-5*face,-2*amount,1,()=>{
        g.scale(1-.29*amount,1-.085*amount);
        path('M-9 12L-15 8L-14 2L-20 -2L-13 -3L-19 -11L-9 -8L-11 -15L-2 -12L5 -17L7 -12L16 -15L14 -8L20 -8L15 1L16 6L11 7L9 13L4 11L-2 15L-5 11Z',ink,ink,1.5);
        path('M-12 -5L-5 -3L-7 -7M7 7L10 2',null,'#929588',1.1);
      });
    },nod);
  }
  function slivers(x,y,ang,t,strength=1){
    if(strength<.02)return;
    at(x,y,.96+.065*sin(4*t),()=>{
      g.globalAlpha*=limit(strength);
      path('M5 -7L14 -17L18 -13L8 -4ZM8 -1L25 -3L24 3L8 3ZM6 7L18 12L15 16L4 10Z','#ffd16a',ink,1.8);
      line(11,.5,20,0,'#fff0bf',1.25);
    },ang);
  }
  // Short paired brush marks travel from her mouth to the uncovered side.
  function speech(from,to,t,level,clarity){
    if(level<=.01)return;
    const [x,y]=from,dx=to[0]-x,dy=to[1]-y;
    const span=Math.hypot(dx,dy);
    at(x,y,1,()=>{
      for(let j=0;j<2;j++){
        const u=(.94*t+j*.5+.18)%1;
        const len=Math.min(20,span*.50),start=u*(span-len);
        const h=(j?1:-1)*(2.1+.036*span);
        g.save();g.globalAlpha*=level*(.47+.53*clarity)*(.64+.36*sin(PI*u));
        const stroke='M'+start+' '+h+'q'+len*.5+' '+(.6*h+1.9)+' '+len+' '+(-.25*h)+
          'q'+(-len*.47)+' '+(.6*h-3.5)+' '+(-len)+' '+(.25*h)+'Z';
        path(stroke,j?'#fff4c6':'#ffc04d',ink,1.15);
        g.restore();
      }
    },atan2(dy,dx));
  }

  window.crossingPair=function(phase=0,motion=0,joined=0,look=0,pulse=0,t=0,offer=0,cover=0,press=0,closer=0,listen={}) {
    g.save(); g.lineCap=g.lineJoin='round';
    const m=limit(motion), j=listen.mode==='beside'?0:limit(joined), reach=max(limit(offer),j);
    const up=limit(listen.up||0),toward=limit(listen.toward||0)*(1-up);
    const turn=max(limit(look),toward,up), help=limit(closer)*(1-up);
    const swing=sin(phase)*m, step=cos(phase)*m;
    const mx=39+1.45*swing-1.8*turn, cx=-39+1.15*swing;
    const my=1.6*cos(phase*2)*m+.4*sin(2.2*t)+5*toward+2*help;
    const cy=1.18*cos(phase*2)*m+.38*sin(2.4*t+.7);
    const drift=1.4*swing, lift=1.7*step;
    const mom=pose(mx,my,78,-.187*toward-.06*help);
    const kid=pose(cx,cy,46,.179*toward-.018*up);
    const face=toward-up, nod=-.465*toward+.44*up;
    const headX=face*1.8,headY=-105-1.3*up;
    const headAt=kid.point(headX,headY), earOffset=-15+18*up,earDrop=3+2*up;
    const ear=kid.point(headX+earOffset*cos(nod)-earDrop*sin(nod),headY+earOffset*sin(nod)+earDrop*cos(nod));
    const mhx=mix(mx-27, -2*j+drift*j,reach);
    const squeeze=t&&listen.prompt==='hand'&&listen.active?limit(listen.over*5):0;
    const mhy=mix(-74+my+4*step,-78+j*(-2+lift)+3*squeeze,reach);
    const [chx,chy]=kid.point(23,-49-3*step);
    legs(39,-77+my,phase,m,true);
    legs(-39,-46+cy,phase,m,false);
    const bagX=mx+33-1.3*swing-4*toward, bagY=-74+my-3*step;
    groceries(bagX,bagY,-.07+.15*swing);
    arm(...mom.point(17,-130),...mom.point(28,-103),bagX,bagY,true);
    const touch=limit(press),hush=limit(cover)*(1-touch);
    const [relaxX,relaxY]=kid.point(-23-1.4*swing,-48+3*step);
    const palmX=mix(mix(relaxX,ear[0],hush)-7*sin(PI*hush)*(1-hush),-91,touch);
    const palmY=mix(mix(relaxY,ear[1],hush),-77,touch);
    const [elbowX,elbowY]=kid.point(-23-2.25*hush+12*sin(PI*Math.sqrt(hush)),-66-hush*18+17*sin(PI*hush));
    arm(...kid.point(-14,-80),mix(max(-65,elbowX),-73,touch),
      mix(elbowY,-72,touch),palmX,palmY,false);
    if(touch>.55){
      line(palmX-1,palmY,palmX-5,palmY,ink,4.4);
      line(palmX-1,palmY,palmX-5,palmY,paper,2.2);
    }
    arm(...mom.point(-18,-130),mix(mx-26,10,reach)+drift*j,-103+my-1.8*reach,mhx,mhy,true);
    mom.draw(()=>coat(phase,m,turn,t,up));
    arm(...kid.point(14,-80),mix(kid.point(21,-64)[0],-17+drift,j),-64+cy-1.2*j,
      mix(chx,-6+drift,j),mix(chy,-78+lift,j),false);
    kid.draw(()=>{
      backpack(phase,m);
      at(headX,headY,1,()=>head(face,nod));
    });
    // The ear remains visible until the moving hand actually reaches it.
    at(...ear,1,()=>{
      oval(0,0,4.6,6.5,'#f8ddb2',ink,1.4,-.2);
      path('M-2 1Q-3 -4 1 -3L1 0',null,ink,1.1);
    });
    if(hush>.53){
      at(palmX,palmY,1,()=>{
        g.globalAlpha*=limit((hush-.53)/.28);
        path('M-5 6L-7 -1L-6 -7Q-5 -10 -3 -8L-2 -10Q1 -12 2 -9Q5 -9 5 -6L5 -1L7 -3Q10 -2 6 5L1 8Z',paper,ink,1.7);
        path('M-3 -8L-3 -3M2 -8L2 -4',null,ink,1.05);
      },-.18+.22*up);
    }
    if(j>.84){
      at(-4+drift,-79+lift,1,()=>{
        g.globalAlpha*=limit((j-.84)/.16);
        path('M1 -5Q-3 -6 -5 -3Q-6 -1 -3 0L1 -2',paper,ink,1.2);
        path('M-2 3L1 2L3 0',null,ink,1);
      });
    }
    speech(mom.point(-26,-144),kid.point(20,-111),t,limit(listen.talking||0),limit(listen.clarity||0));
    if(listen.prompt==='ear')slivers(ear[0]-2,ear[1]-6,-2.35,t);
    if(listen.prompt==='mom')slivers(...mom.point(23,-135),-.39,t);
    if(listen.prompt==='hand'){
      // The same three ink strokes point to the palm and the near edge of
      // the far stripes. The two signs stay visible until a choice is made.
      slivers(mhx,mhy+6,1.36,t);
      slivers(78,-165,-.38,t);
    }else if(j>.85&&pulse>.1){
      slivers(mhx,mhy+6,1.36,t,pulse);
    }else if(listen.stepPulse>.1){
      slivers(-54,-4,-2.8,t,listen.stepPulse);
      slivers(54,-4,-.34,t,listen.stepPulse);
    }
    g.restore();
    return {ear,head:headAt,mom:mom.point(2,-113)};
  };
})();
