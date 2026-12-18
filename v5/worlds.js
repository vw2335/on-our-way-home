(()=>{
const {g,rng,box,line,oval,poly,path,text,wash,at,birds,dark,paper,tau,limit}=Ink;
const {sin,cos,sqrt,PI,abs}=Math;
const cream='#fff2cd',gold='#ffc143',navy='#0a2340',red='#c33221',brown='#421d1b';
function sock(x,y,s,hue,angle){
 at(x,y,s,()=>{
 path('M-16 -60L16 -60L10 -15Q10 -9 37 -3C57 1 50 23 33 24L-5 19Q-23 15 -21 1Z',hue,navy,2);
 box(-16,-53,30,4,navy);box(-16,-44,30,4,navy);
 path('M37 -3Q22 4 30 23Q52 25 50 6Z',cream)
 },angle)
}
function whale(x,y,s,t){
 at(x,y,s,()=>{
 path('M-210 12Q-293 17 -356 -36Q-323 -2 -312 23Q-359 40 -387 91Q-286 100 -213 36Z','#143453',navy,5);
 path('M-296 39C-165 32 -44 -113 159 -87C235 -79 317 -20 285 26C248 91 97 136 -51 92Q-165 56 -296 39Z','#0e3151',navy,5);
 path('M-259 39C-106 49 30 103 211 32L285 -1Q290 47 207 81C62 140 -115 62 -259 39Z','#8fd0ce',navy,4);
 path('M-216 31Q-72 -49 54 -67Q184 -96 254 -34Q169 -105 51 -87Q-43 -77 -216 31Z','#3a8a9b');
 path('M-51 85C108 108 194 69 277 21M43 95C159 83 212 53 255 28M0 94Q172 132 264 41M153 91L240 57',null,'#245577',2);
 path('M-22 43Q-68 57 -139 123Q-41 133 69 45','#154566',navy,4);
 path('M-135 120Q-20 94 7 57',null,'#46929a',4);
 oval(139,18,9,9,navy,cream,2);oval(141,15,2,2,cream);
 const r=rng(2);
 for(let i=0;i<146;i++){let a=r()*303-91,b=r()*31-14-Math.sin((a+80)*.008)*29;oval(a,b,r()*6+.2,r()*2+.1,'#8dcfd042')}
 },-.12+sin(t)*.055)
}
function sea(t,pulse,n,flow,gesture){
 const open=gesture?.open??1,spin=gesture?.spin??0;
 const pull=gesture?.pull??0,lift=gesture?.lift??0;
 const tide=t+spin*1.6;
 box(-2600,-1350,5200,2800,wash(-558,410,'#06183e','#107693','#23acc0','#0b3251'));
 const r=rng(71);
 const R=336+12*sin(t*.84)+pulse*25;
 for(let i=0;i<94;i++){
 const a=r()*tau+tide*.16*(i%2?1:.8),rad=R*(.8+r()*1.55);
 g.beginPath();g.arc(0,0,rad,a,a+.23+r()*.94);
 g.strokeStyle=['#91f6df64','#073c6a6b','#edfbdc66','#01375854'][i%4];g.lineWidth=1+r()*12;g.stroke()
 }
 for(let i=0;i<12;i++){
 const a=i*.52+tide*.19;
 at(cos(a)*R,sin(a)*R,1,()=>{
 path('M-16 10L-13 -3L-3 -9L11 -8L18 4L4 17Z','#67cbc9','#082f49',2);oval(0,0,6,6,navy)
 },a)
 }
 g.save();g.globalAlpha*=gesture?.shoal??1;
 for(let i=0;i<83;i++){
 const a=tide*(.24+i%4*.016)+i*.44,z=242+sin(i*6.01)*92;
 let x=cos(a)*z*1.7,y=sin(a)*z*.97,turn=0;
 if(flow?.length){
  const p=flow[Math.floor((i*17%83)/83*flow.length)],weight=p.strength*(.65+.34*sin(i));
  const u=i*2.39+t*2;
  x+=(p.x+cos(u)*42-x)*weight;y+=(p.y+sin(u)*39-y)*weight;
  turn=weight*sin(i+2*t);
 }
 at(x,y,.28+r()*.72,()=>{
 path('M-20 0Q-4 -12 15 -1L24 -8L24 6L14 1Q-5 12 -20 0Z',i%5?'#93ece0':cream)
 },a-PI*.5+turn)
 }
 g.restore();
 const reveal=gesture?.whale??limit((open-.12)/.78);
 if(reveal>0){
  g.save();g.globalAlpha*=reveal;
  const narrow=gesture?.narrow;
  const x=narrow?25+cos(t*.68)*13+pull*20:-24+cos(t*.68)*23+pull*67;
  whale(x,4+sin(t*.91)*27-pulse*40+lift*53+(1-reveal)*92,(narrow?.84:.95)*(.78+.22*reveal),t+spin*.45);
  g.restore();
 }
 for(let i=0;i<79;i++){
 const x=r()*1810-905+cos(t+i)*17,y=560-((r()*1100+t*(23+7*(i%4)))%1100);
 const b=r()*8+1;oval(x,y,b,b,null,'#defef689',1.2)
 }
 let a=gesture?.angle??(t*.57-1.6+n*.4);
 const X=cos(a)*232,Y=sin(a)*178;
 g.save();g.globalAlpha*=1-(gesture?.duetLevel??0);
 // The same ellipse drives the sock, its dotted wake and the first touch.
 if(gesture&&open<1){
  g.save();g.globalAlpha*=1-open;
  for(let j=1;j<=42;j++){
   const angle=a-j*tau/43;
   const x=cos(angle)*232,y=sin(angle)*178;
   oval(x,y,j<9?5:3.3,j<9?5:3.3,j<9?'#fff2ba':'#d7ffeb9c');
  }
  const angle=a+.72;
  at(cos(angle)*232,sin(angle)*178,1,()=>{
   path('M-9 -10L5 0L-9 10',null,'#fff4bd',4.5)
  },Math.atan2(cos(angle)*178,-sin(angle)*232));
  g.restore()
 }
 for(let i=0;i<9;i++)oval(X-17-i*11,Y-19+sin(i)*26-i*2,2+i/3,2+i/3,null,cream,1);
 sock(X,Y,1.48+.29*(1-open),gold,a-.4+t*.4);
 g.restore();
 for(let i=0;i<4;i++){
  const y=259+i*49;
  g.beginPath();g.moveTo(-2000,1550);
  for(let u=-2000;u<=2000;u+=14){
   const swell=(lift*54-abs(pull)*31)*Math.exp(-(((u-pull*362)/170)**2));
   g.lineTo(u,y+24*sin(u*.012+tide+i*2.1)+sin(u*.034+i-tide*2)*6-pulse*22+swell);
  }
  g.lineTo(2000,1550);g.fillStyle=['#0a7280','#0b536d','#103954','#101f38'][i];g.fill();g.lineWidth=3;g.strokeStyle='#a8efe3';g.stroke()
 }
}
const track=x=>26+114*cos((x+20)*.0062);
function lace(t,pulse,n){
 box(-2600,-1320,5200,2650,wash(-500,442,'#da6348','#fba465','#ffdf9e','#f2bd82'));
 oval(152,-144,140,140,'#ffefc4');
 const r=rng(24);
 for(let i=0;i<18;i++){const x=r()*2100-1050,y=-400+r()*379;path('M'+x+' '+y+'l110 -15l48 7l118 3l-53 6Z','#fff4c170')}
 for(let k=0;k<4;k++){
 const c=['#eb8861','#ce5640','#8e3730','#542027'][k];
 for(let x=-2000;x<1940;x+=226){
  const y=-176+k*95+r()*153,top=x-36+145*r();
  poly([x-246,740,x-176,y+266,top-87,y+84,top,y,top+104,y+125,x+184,y+154,x+468,768],c);
  poly([top,y,top+77,y+98,top+56,y+89,top+43,y+94,top+8,y+54,top-21,y+84,top-4,y+43,top-63,y+63],k<2?'#ffe8b0':'#bf5740');
  for(let j=0;j<6;j++){const a=r()*84,b=r()*270;line(top-a-18,y+a+b,top-a-63,y+a+83+b,'#66212355',2)}
 }
 }
 birds(-348,-253,t,.88,brown,4);
 for(let j of [-1,1]){
 at(j*500,-71,1,()=>{
 g.scale(j,1);
 path('M-44 755L-62 26L-17 -122L49 -183L124 -168L144 -39L223 50L377 -5L487 659Z','#5a2825');
 path('M-6 640L-40 31L-4 -104L39 -147L99 -148L109 -1L151 36L170 635Z','#7b362e');
 for(let i=0;i<47;i++)line(2+i*2,45+i*7,51+i*2,463+i*6,'#9c473a',1.3);
 for(let z=0;z<4;z++){oval(18,9+z*129,45,44,'#ea9761',brown,5);oval(18,10+z*129,30,31,'#341a20',cream,4)}
 },0)
 }
 for(let j=0;j<2;j++){
 for(let x=-518;x<515;x+=6){
  const y=track(x)+j*128,Y=track(x+7)+j*128;
  line(x,y,x+7,Y,'#461922',j?18:25);
  line(x,y,x+7,Y,j?'#ab3423':'#db3020',j?13:19);
  if(!(x%4))line(x,y-7,x+5,Y+6,j?'#f97645':'#ffb977',2)
 }
 }
 for(let x=-490;x<504;x+=42){line(x,track(x)+11,x,track(x)+119,brown,4);line(x,track(x)+118,x+42,track(x+42)+11,'#962927',4)}
 const start=(t*87+340+n*178)%1480-598;
 for(let j=5;j>=0;j--){
 const x=start-j*68;if(x>510||x<-508)continue;
 at(x,track(x)-14,1,()=>{
  box(-31,-42,62,31,cream);box(-32,-51,64,10,brown);box(-31,-24,62,13,red);
  for(let k=0;k<4;k++)box(-24+k*13,-39,8,12,brown);
  if(!j){box(7,-63,13,18,brown);box(4,-68,20,6,brown);oval(31,-26,6,6,cream)}
  for(let s of [-1,1]){oval(s*19,-6,9,9,brown);oval(s*19,-6,4,4,'#ddb174')}
 },Math.atan((track(x+5)-track(x-5))/10))
 }
 if(start>-514&&start<521)for(let i=0;i<19;i++){
 const a=(i/19+t*.58)%1;oval(start-a*214,track(start)-71-a*140-sin(a*8)*15,9+24*a,10+14*a,'#fff4cbc4')
 }
 for(let j=0;j<31;j++){
 let x=r()*2100-1050,y=290+r()*91;
 poly([x-51,612,x-41,y+70,x-20,y+50,x-35,y+51,x,y-75,x+35,y+41,x+20,y+40,x+42,y+75,x+42,630],brown)
 }
}

function night(t,pulse,n){
 const r=rng(339);
 box(-2700,-1550,5400,3100,wash(-530,458,'#192533','#2d6066','#102e46','#101a34'));
 const bottom='#0b2430';
 for(let i=0;i<320;i++){
  const x=r()*2360-1180,y=r()*1390-678;
  const a=(.21+.79*abs(sin(t*.86+i*7)))*(r()*2.1+.5);
  oval(x,y,a,a,cream);
  if(i%13===0){line(x-a*3,y,x+a*3,y,cream,1);line(x,y-4*a,x,y+4*a,cream,1)}
 }
 for(let q=0;q<2;q++){
 g.save();if(q){g.scale(1,-1);g.globalAlpha=.55}
 const r2=rng(19);
 for(let i=-1150;i<1210;i+=54){
  const h=r2()*153+43+Math.max(0,abs(i)-260)*.21;
  box(i,370-h,52,h+555,bottom);box(i+8,359-h,21,16,bottom);
  if(i%5===0)line(i+11,339-h,i+11,380-h,bottom,2);
  for(let j=0;j<3;j++)for(let k=0;k<h-22;k+=20)if(r2()>.7)box(i+7+j*14,389-h+k,6,11,r2()>.3?'#e89841':'#fff3b0')
 }
 g.restore()
 }
 const glow=g.createRadialGradient(0,-17,51,0,-17,248);glow.addColorStop(0,'#ffcc56a1');glow.addColorStop(1,'#ffde6000');
 oval(0,-17,249,249,glow);
 oval(0,-17,99+pulse*10,99+pulse*10,'#ffcb52');
 oval(-7,-21,89,89,'#ffdf85');oval(-23,-31,70,70,'#ffecad');
 for(let i=0;i<58;i++){const y=r()*176-105;box(-sqrt(10000-(y+17)**2)*r(),y,28+r()*63,2,'#ffbe485b')}
 at(0,-17,1,()=>{
 for(let j=0;j<4;j++){
 const a=202+j*112+pulse*19,b=79+j*44;
 oval(0,0,a,b,null,'#ffdca587',1.8);
 const s=t*(.48-j*.084)+j*5.5+.45*n;
 const x=cos(s)*a,y=sin(s)*b;
 const sz=[12,32,18,41][j];
 oval(x,y,sz,sz,[gold,'#ee8858','#bbe3c2','#c3d4ac'][j]);
 oval(x+sz*.18,y+sz*.09,sz*.83,sz*.9,['#db8529','#b84d47','#4a9b93','#577f80'][j]);
 if(j===1||j===3)oval(x,y,sz*1.65,sz*.32,null,cream,3,-.14)
 }
 },-.32);
 for(let j=0;j<9;j++){
 const a=(t*.131+j/9)%1;oval(0,28,266+870*a,47+381*a,null,'rgba(158,221,207,'+((1-a)*.46)+')',1.2)
 }
 for(let k=0;k<170;k++){
 const x=sin(k*733)*1140,y=sin(k*47)*304;
 const d=abs(x)>210&&abs(y)>72;
 if(d)box(x+9*sin(t+k),y,30*r(),1.2,'#ffc76e76')
 }
}
window.Whale=whale;
window.into=(id,W,H,t,age,n,px,py,pulse,flow,gesture)=>{
 const scale=Math.min(H/840,Math.max(W/1030,H/1470));
 at(.5*W,.46*H,scale,()=>{
  
  g.translate(px*12,py*7);
  [sea,lace,night][id](t,pulse,n,flow,gesture);
  if(age<2.2){
   const r=rng(922),k=1-age/2.2;
   g.save();g.globalAlpha*=k;
   for(let j=0;j<85;j++){const a=r()*tau,b=38+(137+r()*485)*(1-k**3),x=cos(a)*b,y=sin(a)*b;
    oval(x,y,2+r()*5,2+r()*4,id===0?cream:id===1?red:gold,null,1,a)
   }g.restore()
  }
 })
};
})();
