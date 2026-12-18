// The sock cuff, the stripe on the jersey and the two trouser legs are
// the same cut pieces of cloth on both sides of the transformation.
(() => {
'use strict';
const {g,at,oval,line,path,tau,ease,limit}=Ink,{PI,cos,sin}=Math;
const ink='#234558',paper='#ffebc8',gold='#f1b842',red='#ce5c40',green='#98c8ac';
// Fixed dry flecks in the printed shapes, in addition to the page grain.
// Build the plate once, in the local coordinates of each piece of clothing.
let plate;
function print(d,amount=1){
  if(!plate){
    const tile=document.createElement('canvas');tile.width=tile.height=192;
    const c=tile.getContext('2d'),r=Ink.rng(394);
    for(let j=0;j<3150;j++){
      const x=r()*192,y=r()*192;
      c.fillStyle=r()<.65?'rgba(252,233,182,'+(.08+r()*.24)+')':'rgba(19,46,64,'+(.07+r()*.17)+')';
      c.fillRect(x,y,.48+r()*1.54,.46+r()*.98);
    }
    for(let i=0;i<114;i++){
      const x=r()*192,y=r()*192;
      c.fillStyle=i%3?'#fdeccc28':'#122a4919';c.fillRect(x,y,r()*7+1,.6+r()*.65);
      for(let j=0;j<7;j++)c.fillRect(x+r()*11,y+4*r(),r()*1.5,.9);
    }
    plate=g.createPattern(tile,'repeat');
  }
  g.save();g.globalAlpha*=amount;path(d,plate);g.restore()
}
window.WashPaper={print};
function cut(from,to){
  const num=/-?\d+(?:\.\d+)?/g;
  const a=from.match(num).map(Number),b=to.match(num).map(Number),pieces=from.split(num);
  if(a.length!==b.length||pieces.join('')!==to.split(num).join(''))throw Error('Mismatched garment pattern');
  return k=>{
    if(k===0)return from;if(k===1)return to;
    let p=pieces[0];for(let i=0;i<a.length;i++)p+=(a[i]+k*(b[i]-a[i]))+pieces[i+1];
    return p;
  };
}
function face(x,y,k,z=1){
 if(k<=.36)return;
 g.save();g.globalAlpha*=ease((k-.36)/.64);
 oval(x,y,6.0*z,6.4*z,'#fff4d5');oval(x+1.2*z,y,3.8*z,4.2*z,'#19394b');
 oval(x+2.5*z,y-1.7*z,1.1*z,1.12*z,paper);g.restore();
}
const leg=cut('M-37 -66L9 -66L6 -2Q5 10 38 13C82 16 74 59 41 58L-14 52Q-43 49 -41 20Z',
              'M-87 -43L-42 -21L-25 -25Q-1 -44 38 -33C88 -23 87 22 40 32L-21 24Q-53 17 -87 44Z');
const toe=cut('M39 13Q24 33 35 58L87 65L85 18Z','M48 -31Q36 2 47 31L87 38L91 -26Z');
const heel=cut('M-41 16Q-16 16 -13 54L-60 60Z','M-87 14Q-66 13 -60 42L-91 52Z');
const rib1=cut('M-38 -53L9 -53','M-75 -37L-74 36');
const rib2=cut('M-38 -42L8 -42','M-64 -31L-63 30');
function sock(k,t){
 const d=leg(k);
 path(d,gold);g.save();g.clip(new Path2D(d));
 path(heel(k),paper);path(toe(k),paper);
 path(rib1(k),null,'#294b5b',5);path(rib2(k),null,'#294b5b',3.1);
 path('M-49 -54L-29 -34L-38 5L-17 38L49 55L-88 73Z','#dc82333b');
 line(-33-49*k,-62+23*k,-30-51*k,20+16*k,'#ffda80',1.25);
 g.restore();print(d);
 if(k>0){
   at(-6,3,k,()=>path('M17 -5Q-1 -11 -25 9Q-8 21 17 -5Z','#d68239'),.14*sin(t*4));
   face(36,-6,k);
   g.save();g.globalAlpha*=k;path('M53 10Q60 14 69 5',null,'#875126',1.65);g.restore();
 }
}
const jersey=cut('M-61 -36L-6 -36L-12 -65L36 -74L59 -29Q37 0 59 29L35 73L-12 64L-6 36L-61 36Z',
                 'M-56 -21L-13 -31L-23 -59L16 -46L39 -34Q113 -3 40 33L10 48L-20 58L-10 32L-56 20Z');
const neckline=cut('M59 -28Q37 0 59 28','M40 -34Q16 -3 40 33');
const shirtTail=cut('M-60 -36L-47 -36L-46 36L-60 36L-60 0Z','M-92 -43L-44 -20L-45 20L-92 39L-84 -1Z');
function shirt(k,t){
 const d=jersey(k);
 at(-52,0,1,()=>{g.translate(52,0);path(shirtTail(k),'#bd503e');print(shirtTail(k))},k*.17*sin(t*4.3));
 path(d,paper);g.save();g.clip(new Path2D(d));
 for(let i=-39;i<57;i+=24)path('M'+(i-6)+' -78 Q'+(i-9)+' -23 '+(i-4)+' 77 L'+(i+6)+' 77 Q'+(i+3)+' 10 '+(i+4)+' -78Z',red);
 path(neckline(k),null,'#ad493b',11);
 path('M-63 16L-8 26L24 10L-6 30L9 45L-73 51Z','#a448332d');
 line(-10-12*k,-59,36-23*k,-67+28*k,'#ae493b',1.8);
 line(-8-13*k,58,34-25*k,66-23*k,'#ae493b',1.8);
 g.restore();print(d);
 if(k>0)at(-2,1,k,()=>path('M10 -6Q1 -10 -22 6Q-17 15 9 2Z','#ad493c'),.22*sin(t*4));
 face(50,-5,k,.97);
}
const jeans=cut('M62 -46L62 46L-65 41L-66 7L5 0L-66 -7L-65 -42Z',
                'M33 -31L33 31L-84 42L-84 9L-41 0L-85 -10L-85 -43Z');
const jeansBelt=cut('M50 -46L62 -46L62 46L50 46Z','M25 -32L36 -31L36 31L24 32Z');
const leftPocket=cut('M45 -23Q28 -23 22 -44','M22 -19Q6 -15 0 -34');
const rightPocket=cut('M45 22Q28 22 22 44','M22 18Q6 15 0 34');
const cuffA=cut('M-65 -42L-53 -42L-53 -5L-65 -7Z','M-85 -43L-71 -42L-71 -7L-85 -10Z');
const cuffB=cut('M-65 42L-53 42L-53 5L-65 7Z','M-85 42L-71 41L-71 7L-85 9Z');
function trousers(k,t){
 const d=jeans(k);
 if(k>0)at(30,0,k,()=>path('M-3 -32Q78 0 0 31Z',green));
 path(d,green);
 g.save();g.clip(new Path2D(d));path('M-85 -34L17 -28L50 -30L-85 -48Z M-72 8L13 0L-45 18Z M-58 39L20 27L4 39Z','#5595888a');g.restore();
 path(cuffA(k),paper);path(cuffB(k),paper);
 path(leftPocket(k),null,'#48796e',1.75);path(rightPocket(k),null,'#48796e',1.75);
 path(jeansBelt(k),'#37695f');print(d);
 line(48-25*k,0,22-24*k,0,'#48796e',1.6);
 oval(56-26*k,0,3.6,3.6,paper);
 if(k>0)at(-3,0,k,()=>path('M14 -3Q7 -9 -27 6Q-8 15 12 3Z','#4e8a7c'),.23*sin(t*4.7));
 face(50,-5,k,.94)
}
// In reduced motion both the pointer test and drawing use the same resting position.
function place(angle,id,k,outer){
 const a=angle+id*tau/3;
 const r=226+74*k+outer*4;
 return {x:cos(a)*r,y:sin(a)*(193+58*k+outer*21),a}
}
function swimmers(time,gesture,flow){
 const {angle,ageFish,cloth,accent,still}=gesture;
 const t=still?1.9:time;
 for(const id of [2,1,0]){
   const k=ease((ageFish-[0,.68,1.15][id])/[1.34,1.42,1.62][id]);
   let {x,y,a}=place(angle,id,gesture.open,cloth);
   if(gesture.narrow)x-=13*gesture.open*cos(a);
   let heading=a+PI/2+.08*sin(4*t+id*2);
   const point=flow?.[Math.max(0,flow.length-1-id*5)];
   if(point&&k&&!still){
     const w=limit(point.strength*1.95)*k*(1-.14*id);
     const u=point.x-63*id,v=point.y+sin(4*t+id*4)*25;
     const extent=Math.max(1,Math.hypot(u,v)/274);
     x+=(u/extent-x)*w;y+=(v/extent-y)*w;
     // Steer with the current without snapping through a half turn.
     heading+=.56*w*sin(Math.atan2(v-y,u-x)-heading);
   }
   // Pick the winding once as the laundry opens. Rewrapping on every
   // frame would flip a sleeve when its angle crossed the back of the drum.
   const upright=id?-PI/2:0;
   const rest=upright+.19*sin(a*2+id*.7);
   const start=(gesture.startAngle??angle)+id*tau/3+PI/2;
   const winding=Math.round((start+.58*[.67,1.39,1.96][id]-upright)/tau);
   const rot=rest+(heading-winding*tau-rest)*k;
   const z=([1.29,1.02,.98][id]+k*[-.25,-.06,-.04][id])*(1+.025*accent);
   at(x,y,z,()=>[sock,shirt,trousers][id](k,t),rot)
 }
}
window.ClothSea={place,swimmers,sock};
})();
