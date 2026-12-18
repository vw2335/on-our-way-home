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

  function coat(phase,stride,look,t) {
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
    },-.27*look-.024*wind);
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
    path('M-9 -93L-15 -97L-14 -103L-20 -107L-13 -108L-19 -116L-9 -113L-11 -120L-2 -117L5 -122L7 -117L16 -120L14 -113L20 -113L15 -104L16 -99L11 -98L9 -92L4 -94L-2 -90L-5 -94Z',ink,ink,1.5);
    path('M-12 -110L-5 -108L-7 -112M7 -98L10 -103',null,'#929588',1.1);
  }

  window.crossingPair=function(phase=0,motion=0,joined=0,look=0,pulse=0,t=0,offer=0,cover=0,press=0,closer=0) {
    g.save(); g.lineCap=g.lineJoin='round';
    const m=limit(motion), j=limit(joined), reach=max(limit(offer),j), turn=limit(look);
    const swing=sin(phase)*m, step=cos(phase)*m;
    const mx=39+1.45*swing-1.8*turn-12*closer, cx=-39+1.15*swing;
    const my=1.6*cos(phase*2)*m+.4*sin(2.2*t)+6*closer, cy=1.18*cos(phase*2)*m+.38*sin(2.4*t+.7);
    const drift=1.4*swing, lift=1.7*step;
    // At rest the offered palm is exactly (0,-78). The clasp travels as one.
    const mhx=mix(mix(mx-27,0,reach),-2+drift,j);
    const mhy=mix(mix(-74+my+4*step,-78,reach),-80+lift,j);
    const chx=mix(cx+23,-6+drift,j), chy=mix(-49+cy-3*step,-78+lift,j);
    legs(39-8*closer,-77+my,phase,m,true);
    legs(-39,-46+cy,phase,m,false);
    const bagX=mx+33-1.3*swing, bagY=-74+my-3*step;
    groceries(bagX,bagY,-.07+.15*swing);
    arm(mx+17,-130+my,mx+26,-103+my,bagX,bagY,true);
    // Fold the outside arm up to the ear without taking away the child's other hand.
    const touch=limit(press),hush=limit(cover)*(1-touch);
    // The outer hand reaches the near-curb button at (-96,-77) in body space.
    const palmX=mix(mix(cx-23-1.4*swing,cx-16,hush),-91,touch);
    const palmY=mix(mix(-48+cy+3*step,-103+cy,hush),-77,touch);
    // Keep the bent elbow on the child's side of the box when covering an ear.
    arm(cx-14,-80+cy,mix(cx-23-hush*2.25,-73,touch),
      mix(-66+cy-hush*18,-72,touch),palmX,palmY,false);
    if(touch>.55){
      line(palmX-1,palmY,palmX-5,palmY,ink,4.4);
      line(palmX-1,palmY,palmX-5,palmY,paper,2.2);
    }
    arm(mx-18,-130+my,mix(mx-26,10,reach)+drift*j,-103+my-1.8*reach,mhx,mhy,true);
    at(mx,my,1,()=>coat(phase,m,turn,t));
    arm(cx+14,-80+cy,mix(cx+21,-17+drift,j),-64+cy-1.2*j,chx,chy,false);
    at(cx,cy,1,()=>backpack(phase,m));
    if(hush>.65){
      g.save();g.globalAlpha*=limit((hush-.65)/.35);
      at(cx-16,cy-103,1,()=>{
        oval(0,0,5,7,paper,ink,1.4,-.26);
        line(-1,-4,-.5,-1,ink,.9);
      });
      g.restore();
    }
    if(j>.84) {
      g.save();g.globalAlpha*=limit((j-.84)/.16);
      at(-4+drift,-79+lift,1,()=>{
        path('M1 -5Q-3 -6 -5 -3Q-6 -1 -3 0L1 -2',paper,ink,1.2);
        path('M-2 3L1 2L3 0',null,ink,1);
      });
      g.restore();
    }
    if(pulse>0){
      g.save(); g.globalAlpha*=limit(pulse);
      const x=mix(mhx,chx,.5*j),y=mix(mhy,chy,.5*j);
      oval(x,y,14,14,'#ffcd6028','#ffe497',1.8);
      oval(x,y,17,17,null,'#fff3c897',.9);
      g.restore();
    }
    g.restore();
  };
})();
