// The corner and the shop share the street's ink silhouettes. The walk resumes on a new press after each scene.
(()=>{
'use strict';
const {g,box,line,oval,poly,path,text,wash,at,birds,dark,paper,ease,limit,rng,tau}=Ink;
const {PI,cos,sin,abs,floor,min,max}=Math;
const navy='#182936',wine='#943e36',brick='#ce5136',sand='#ffe3a2',teal='#2c6364',cream='#fff0cd',ink='#141e27';
function clockTower(x,y,s,colour){
 const shade=colour?navy:dark, wall=colour?'#cd7750':'#a2a497',window=colour?sand:paper;
 at(x,y,s,()=>{
 box(-41,-266,82,266,shade);box(-38,-261,57,261,wall);
 box(-51,-272,102,12,shade);box(-46,-194,92,9,shade);
 box(-29,-313,58,42,shade);
 for(let j=-1;j<=1;j++)box(14*j-3,-304,7,29,window);
 poly([-46,-309,0,-383,46,-309],shade);
 poly([-38,-314,0,-373,-6,-314],wall);
 line(0,-404,0,-369,shade,4);oval(0,-399,5,5,shade);
 oval(0,-229,33,33,window,shade,5);
 for(let i=0;i<12;i++){const a=tau*i/12;line(23*cos(a),-229+23*sin(a),28*cos(a),-229+28*sin(a),shade,1.7)}
 line(0,-229,-13,-242,shade,3.8);line(0,-229,20,-238,shade,3.8);
 for(let i=0;i<3;i++)for(let x of [-25,-3,20]){box(x,-170+i*52,10,29,shade);box(x+2,-169+i*52,5,16,window)}
 })
}
function car(x,y,z,dir,color,mono=false){
 at(x,y,z,()=>{
 g.scale(dir,1);
 const c=mono?dark:ink,l=mono?paper:cream;
 oval(0,-1,151,8,'#151b254f');
 path('M-146 -18L-139 -66L-86 -72L-54 -119L51 -117L97 -72L144 -60L150 -20L132 -11L-136 -13Z',color,c,4);
 path('M-76 -75L-48 -110H-5V-75ZM4 -110L47 -109L85 -75L5 -74Z',c);
 path('M12 -107H26L44 -77H29ZM-45 -103L-42 -108L-21 -79L-26 -79Z',mono?'#797970':'#638287');
 line(-124,-63,132,-57,l,2.4);line(0,-72,0,-23,c,1.5);line(12,-52,28,-52,c,3);
 for(let p of [-96,96]){
 oval(p,-21,26,26,c);oval(p,-21,14,14,l);oval(p,-21,10,10,c);oval(p,-21,5,5,l)
 }
 box(-145,-52,13,14,c);box(130,-52,18,12,l);box(131,-24,23,7,c)
 })
}
function trafficLight(x,y,s,lit,mono=false){
 at(x,y,s,()=>{
 const c=mono?dark:ink;
 box(-6,-60,12,61,c);box(-14,-25,28,24,c);box(-5,-306,10,264,c);
 box(-25,-306,50,117,c);box(-21,-302,42,109,mono?'#626662':'#46555a');
 for(let j=0;j<3;j++){
 const b=-282+j*34;
 oval(0,b,15,15,c);
 oval(0,b,11,11,mono?j===1?paper:dark:j===lit?['#ff7047',sand,'#a8edc5'][j]:'#253844');
 line(-14,b-13,14,b-13,c,4)
 }
 })
}
function road(t){
 clockTower(196,-86,1.04,false);
 trafficLight(-195,-14,1.02,1,true);
 box(-412,-89,824,79,'#555750');
 for(let j=0;j<7;j++)poly([-151+j*47,-82,-124+j*47,-82,-124+j*54,-17,-163+j*54,-17],'#dadcd1');
 g.save();g.beginPath();g.rect(-412,-165,824,155);g.clip();
 car(t*124%1520-760,-41,.75,1,'#a0a294',true);g.restore()
}
function shop(t){
 box(-428,-920,856,903,'#81837a');
 for(let x=-405;x<410;x+=167){box(x,-810,124,216,dark);box(x+8,-795,108,192,'#575951');box(x+46,-809,8,213,dark);box(x-4,-598,134,10,paper)}
 box(-437,-570,874,535,dark);box(-427,-557,854,106,paper);
 text('F I E L D    M A R K E T',0,-491,46,dark,'Georgia');
 for(let j=0;j<4;j++){
 box(-405+j*205,-397,190,349,'#c9cabf');
 for(let y=-293;y<-58;y+=91){
 for(let i=0;i<5;i++){const x=-399+j*205+i*35;box(x,y,32,-63,i%2?'#93958d':'#575850');box(x+3,y-50,26,35,paper);oval(x+16,y-36,8,8,'#6a6c64');box(x+7,y-23,16,3,dark)}
 box(-408+j*205,y,192,11,dark)
 }}
 for(let j=0;j<20;j++){let c=j%2?dark:'#e8e7db';box(-440+j*44,-450,44,62,c);oval(-418+j*44,-388,22,13,c)}
 for(let x=-394;x<352;x+=207)poly([x,-371,x+31,-371,x+177,-142,x+131,-160],'#fffef632');
 box(-430,-55,860,36,dark)
}
function row(y,scale,color,seed){
 const random=rng(seed);
 for(let i=-14;i<15;i++){
 const x=i*123,z=.6+random()*.6,h=(80+random()*142)*scale;
 box(x,y-h,125,h+1,color);
 poly([x-4,y-h+5,x+68,y-h-20*z,x+131,y-h+6],color);
 if(i%3===0){box(x+27,y-h-32,14,35,color);line(x+36,y-h-41,x+36,y-h-86,color,2);line(x+14,y-h-72,x+58,y-h-72,color,1.7)}
 for(let j=0;j<3;j++)for(let l=0;l<3;l++)if(h>42*l+36)box(x+16+j*35,y-h+12+l*42,17,25,random()>.46?'#ffde9c8f':'#14253259')
 }
}
function cranes(t){
 at(-242,-72,.86,()=>{
 for(let j=0;j<8;j++){
  const y=-j*39;
  line(-15,y,12,y-39,navy,4);line(12,y,-15,y-39,navy,2.5)
 }
 line(-15,-312,-15,2,navy,6);line(12,-312,12,4,navy,5);
 line(-97,-311,222,-311,navy,8);line(-97,-330,222,-330,navy,4);
 for(let x=-96;x<207;x+=21)line(x,-329,x+21,-310,navy,3);
 path('M-92 -329L-19 -385L209 -330M-18 -384L2 -329L-29 -329Z',null,navy,3);
 box(-96,-304,49,29,navy);line(146,-311,146,-165+6*sin(t),navy,1.8);box(140,-168+6*sin(t),12,16,navy)
 })
}
// The two standing and striding silhouettes are also stamped on the call box.
const iron='#171f20', slate='#394846', buff='#f8e7bf', ochre='#ffc43c';
function pedestrian(walk, paint){
 if(walk){
   path('M1 -18Q2 -26 9 -24Q15 -23 13 -16Q11 -11 5 -12Q1 -13 1 -18Z',paint);
   path('M0 -11L8 -10L12 -1L21 1L20 6L9 4L5 -1L3 5L12 11L17 22L11 24L5 15L-4 10L-9 18L-20 24L-23 19L-14 12L-9 3L-6 -4L-12 -2L-16 6L-21 4L-16 -7Z',paint);
 }else{
   path('M-6 -18Q-7 -24 -1 -25Q6 -25 6 -19Q7 -13 1 -12Q-5 -12 -6 -18Z',paint);
   path('M-10 -9L-3 -10L6 -10L12 -8L15 6L10 7L7 -3L8 8L9 23L2 23L.5 9L-1 9L-2 23L-9 23L-8 4L-7 -3L-10 7L-15 6L-13 -6Z',paint);
 }
}
function walkSignal(x,y,green){
 at(x,y,1,()=>{
   // A cast foot, a turned collar and a slim strip of the west-facing edge.
   path('M-19 2Q-30 -4 -18 -6L35 -6L47 -2L17 3Z','#5a3d3499');
   path('M-8 -163L8 -165L7 -34L13 -31L14 -9L19 -7L20 0L-19 0L-18 -6L-13 -8L-12 -32L-8 -34Z',iron);
   path('M-5 -139L-1 -141L-3 -38L-5 -37ZM-10 -26L-6 -26L-7 -10L-10 -10Z','#879087');
   path('M-12 -126L11 -127L11 -119L-12 -118ZM-15 -34L14 -34L15 -26L-15 -26Z',iron);
   path('M-10 -124L4 -125M-11 -32L6 -32M-14 -5L1 -6',null,'#b9b5a1',1.8);
   // The folded side, two rain hoods and a narrow unprinted seam catch the sky.
   path('M-42 -293L38 -295L49 -287L48 -142L39 -132L-40 -131L-44 -138Z',iron,iron,2.5);
   path('M39 -290L46 -285L45 -143L39 -138Z',slate);
   path('M-41 -290L34 -291L35 -137L-39 -136Z','#515b53');
   path('M-38 -288L32 -288L33 -140L-35 -139Z',iron);
   path('M-40 -282L-39 -166M-38 -137L-3 -138',null,'#d1c8ac',1.65);
   for(let i=0;i<2;i++){
     const live=!!i===!!green;
     at(-2,-251+73*i,1,()=>{
       // A second impression of the ink leaves a thin broken edge on the lens.
       const lens=live?(i?'#25825e':'#d64e32'):'#293534';
       const face=live?(i?'#d9ffd2':'#ffebbc'):'#52615b';
       path('M-33 1Q-33 -31 -4 -33Q17 -35 29 -17Q37 -3 30 15Q20 34 0 34Q-31 33 -33 1Z',live?(i?'#123f35':'#752f23'):'#101919');
       path('M-31 -1Q-30 -30 0 -31Q29 -31 31 -3Q33 18 12 28Q-9 36 -24 20Q-32 11 -31 -1Z',lens);
       if(live){
         path('M-29 -7Q-25 -27 -4 -29M14 26Q23 22 26 15',null,i?'#7ec697':'#ffc174',1.25);
         at(1.1,1.6,1,()=>pedestrian(i,i?'#145345':'#a23c23'));
       }
       pedestrian(i,face);
       path('M-44 -38L34 -39L44 -34L34 -29L-39 -28L-46 -33Z',iron);
       path('M-43 -36L33 -37L37 -34L-41 -33Z','#6c7469');
       line(-40,-36,-13,-36.4,buff,1.25);
     })
   }
 })
}
// The yellow plunger is aligned with the child's fingertip at full reach.
// Only the face retracts. Its socket, the four fasteners and the post stay still.
function requestPole(x,y,s,t,press){
 at(x,y,1,()=>{
   const ready=s.approach>=.999&&!s.requested&&!s.green;
   const down=ease((press-.72)/.27);
   const lit=s.requested&&(s.q||s.age-s.requestAt>.23);
   path('M-23 78Q-11 72 35 80L42 85L9 88L-26 85Z','#4c362e88');
   path('M-10 -35L9 -37L10 56L15 59L17 75L22 77L22 84L-21 83L-20 76L-16 74L-14 58L-10 55Z',iron,iron,1.5);
   path('M-7 18L-2 24L-3 55L-7 55ZM-11 62L-6 62L-8 73L-12 73Z','#727f73');
   path('M-13 59L10 59M-17 78L9 78',null,'#c4bda1',1.65);
   // A narrow enamel pictogram plate above the button mirrors the far signal.
   path('M-29 -68L19 -69L28 -62L28 24L22 32L-24 32L-32 26L-33 -62Z',iron,iron,2.6);
   path('M18 -66L25 -61L25 24L20 28Z',slate);
   path('M-29 -62L-24 -65L18 -65L22 -60L22 23L18 28L-26 28L-30 23Z','#637065');
   path('M-28 -62L-24 -64L17 -64L20 -60L20 -32L-28 -31Z',iron);
   path('M-26 -60L-23 -62L16 -62L18 -59L18 -34L-26 -33Z',s.green?'#267959':lit?'#b8452e':buff);
   at(-4,-49,.405,()=>pedestrian(s.green,lit?buff:iron));
   path('M-19 -38L-13 -38L-15 -35L-22 -35ZM-9 -38L-2 -38L-3 -35L-11 -35ZM2 -38L8 -38L9 -35L2 -35ZM11 -38L14 -38L16 -35L12 -35Z',lit?buff:iron);
   path('M-30 -30L22 -31L26 -26L26 24L20 30L-26 30L-32 25L-32 -26Z',iron);
   path('M-29 -27L19 -28L23 -25L23 23L19 27L-26 27L-29 23Z','#879182');
   path('M-29 -27L18 -28L22 -25L-26 -23L-27 22L-29 23Z','#ded7bb');
   for(const j of [-1,1])for(const i of [-1,1]){
     const u=i*22-3,v=j*21;
     oval(u,v,2.4,2.3,iron);
     line(u-1.1,v+j*.63,u+1,v-j*.7,'#d3cbad',.9);
   }
   oval(-2,0,24,24,iron);
   oval(-2,1,21,21,'#a05721');
   // A broad ochre edge and the small cast dimples stay matte in the light.
   at(-2+down,-3+4*down,1-.085*down,()=>{
     path('M-20 0Q-20 -19 -2 -20Q18 -21 20 -2Q22 17 2 19Q-16 21 -20 0Z',down>.84?'#e7a92b':ochre,iron,1.3);
     for(let i=0;i<7;i++){
       const u=i?6.5*cos(i*PI/3):0,v=i?6.5*sin(i*PI/3):0;
       oval(u,v+.65,1.65,1.9,'#ffe190');oval(u,v-.5,1.65,1.58,'#ad661b');
     }
   });
   if(ready){
     // Three carved marks on the street side leave the sleeve clear.
     const a=s.q?1:.5+.5*sin(t*3.2);
     at(-32,0,.84+.19*a,()=>{
       path('M-6 -10L-20 -16L-18 -21L-4 -14ZM-7 0L-26 2L-26 -3L-8 -4ZM-5 9L-18 19L-21 14L-8 6Z',ochre,iron,1.9);
     });
   }
 })
}
function soundLines(x,y,dir,word,strength,color,phase){
 if(strength<.014)return;
 g.save();g.globalAlpha*=limit(strength);
 at(x,y,1,()=>{
   for(let j=0;j<6;j++){
     const yy=-14+j*5.4,crest=sin(phase*3+j*.34)*8;
     const start=-dir*(110+j*8),end=dir*(84+j*7);
     path('M'+start+' '+yy+'Q0 '+(yy+crest)+' '+end+' '+(yy*.38),null,color,j===3?2.7:1.25)
   }
   if(word){
     box(-54,-16,108,30,color);
     text(word,0,6,18,color===navy?cream:ink,'Georgia','italic');
   }
 },dir*.08);g.restore()
}
function corner(W,H,t,s){
 const portrait=W/H<.8,z=min(H/890,W/665),Y=H*(portrait?.44:.408);
 const p=s.progress,approach=s.approach??1;
 const feet=273+57*(1-approach)-275*p,zoom=1.24+.2*(1-approach)-.555*p;
 const elapsed=s.age-s.requestAt;
 const press=s.requested&&!s.q?ease(elapsed/.34)*(1-ease((elapsed-.51)/.35)):0;
 const listen=s.listen||{},cover=limit(s.cover||0),clarity=limit(listen.clarity||0);
 const k=s.q?0:s.motion,mix=s.level*(1-.35*s.join)*(1-.53*cover)*(1-.36*clarity);
 let pose;
 const endX=0, green=s.green,redTime=s.redPhase;
 box(0,0,W,H,wash(0,Y+25,'#225367','#76a6a0','#f7c78e','#ff9962'));
 at(W/2,Y,z,()=>{
 const v=W/z;
 oval(0,-165,144,144,'#ffdc8c');
 for(let j=0;j<8;j++)box(-250+sin(j*12)*98,-198+j*20,430,1+j*.5,'#ffd58e');
 birds(-106,-229,t,.66,navy,5);
 row(-90,.69,'#8c7767',100);cranes(t);
 clockTower(191,10,1.22,true);
 row(7,.58,'#36585c',23);
 for(let side of [-1,1]){
 g.save();g.scale(side,1);
 for(let i=0;i<7;i++){
 const x=261+i*124;
 const y=-254-i*38-56*cos(4*i);
 box(x,y,139,-y+21,i%2?navy:'#273f49');box(x,y,11,-y+21,'#934f3b');box(x-5,y-12,149,14,ink);
 for(let j=0;j<4;j++)for(let h=y+19;h<-44;h+=58){
 box(x+19+j*28,h,17,32,j%2?'#557076':'#c77c55');
 box(x+19+j*28,h+11,17,3,ink)
 }
 }
 g.restore()
 }
 for(let i=0;i<3;i++)path('M-1040 '+(-515-i*54)+' Q-246 '+(-102-i*70)+' 880 '+(-449-45*i),null,navy,i===0?3:1.6);

 // Paving on the other side remains visible as the pair arrives.
 box(-v,-24,v*2,63,'#cd986e');
 box(-v,-25,v*2,8,'#956653');
 box(-v,22,v*2,9,'#ffe4a0');
 for(let j=-12;j<12;j++)line(103*j,-18,104*j,22,'#815440',1.6);
 box(-v,31,v*2,500,navy);
 for(let j=-16;j<16;j++)if(j<-1||j>0)box(j*157+31,112,79,3,'#f8cca578');
 for(let i=0;i<9;i++){
   const u=i/9,y=39+u*(121+u*73),w=88+u*91,b=6+u*10;
   poly([-w,y,w,y,w+6,y+b,-w-6,y+b],i%2?'#decda8':'#ffe7bf')
 }
 const side=max(528,v*.5+213);
 const r0=s.q?1:s.car1,r1=s.q?1:s.car2;
 const start=s.cycle?289:side;
 const farX=start-(start+side)*r0,nearX=-side+2*side*r1;
 if(!s.q){
   if(r0>0&&r0<1)car(farX,98,.74,-1,'#3c7e78');
   if(r1>0&&r1<1)car(nearX,209,1.04,1,s.day.colour);
   if(redTime>.62)car(289+(side-289)*(1-ease((redTime-.62)/.36)),98,.74,-1,'#3c7e78');
 }else{
   car(289,98,.74,-1,'#3c7e78');car(-357,209,1.04,1,s.day.colour);
 }
 walkSignal(-183,12,green);
 if(listen.prompt==='light'){
   at(-133,green?-166:-239,s.q?1:.95+.07*sin(3*t),()=>{
     path('M3 -12L18 -29L24 -23L8 -7ZM6 -3L32 -6L32 2L7 3ZM6 9L24 17L20 24L2 14Z',ochre,iron,2.7);
     line(11,-.5,26,-2,buff,1.9);
   });
 }
 box(-v,229,v*2,1400,'#a6755b');box(-v,230,v*2,11,'#f4c983');
 for(let j=-18;j<=18;j++)line(j*144,242,j*312,740,'#775242',2);
 for(const y of [333,482,690,965])line(-v,y,v,y,'#805646',2);
 for(const d of [-1,1]){
   const x=d*(229+min(117,max(0,v/2-383)));
   box(x-49,197,98,23,sand);line(x-41,221,x-41,242,ink,7);line(x+40,221,x+40,242,ink,7);
   for(let i=0;i<4;i++)poly([x-49+i*24,219,x-37+i*24,197,x-25+i*24,197,x-36+i*24,219],brick)
 }
 // Fragments stay around the sources. Neither a hand nor the walk signal is covered.
 const f=s.q?0:sin(t*2.4)*11;
 if(!green){
   if(r0>0&&r0<1)soundLines(farX+64,27,-1,'rrrrr',mix,cream,t);
   if(r1>0&&r1<1)soundLines(nearX-83,114,1,'whoosh',mix,cream,t+1);
 }
 const wave=green?ease((s.age-s.at)/.92):ease(redTime*2);
 const inset=min(v*.5-74,235+min(178,v*.095));
 soundLines(-inset+f,43,-1,'… next bus',mix*wave,cream,t);
 soundLines(inset-f,-52,1,'… minutes',mix,cream,t+.1);
 soundLines(237+f,114,1,'hissss',s.brake*(1-.43*s.join),sand,t+.5);
 // Sharp scraps from the traffic break up and fall back as the palm rises.
 if(s.requested&&p===0&&(listen.prompt==='ear'||listen.prompt==='mom'||cover>0)){
   const end=-(60+cover*47)*zoom,yy=feet-108*zoom;
   g.save();g.globalAlpha*=.85*(1-.80*cover)*(1-.48*clarity);
   for(let i=0;i<3;i++){
     const a=yy+(i-1)*9,b=end-i*5;
     const w=s.q?0:3.5*sin(6*t+i);
     const d='M'+(b-95)+' '+(a+w-9)+'l33 5 7 -5 9 11 9 -8 10 8 13 -3 14 3';
     path(d,null,iron,3.7);path(d,null,buff,1.65);
   }
   g.restore()
 }
 const cloud=green&&s.day.rush==='voices'?'… excuse me':'clack clack';
 soundLines(-239-f,158,1,cloud,mix*1.02,cream,t+.75);
 if(!s.q&&mix>.12){
   for(let j=0;j<3;j++){
     const f=(t*.67+j/3)%1;
     g.save();g.globalAlpha=mix*(1-f)*.68;
     g.beginPath();g.arc(249,75,19+118*f,PI*.58,PI*1.17);g.strokeStyle=sand;g.lineWidth=2;g.stroke();g.restore()
   }
 }
 requestPole(-119,178,s,t,press);
 const pulse=s.joined?(s.q?0:s.pulse):s.reach*(s.q?.87:.76+.24*cos(t*3.9));
 at(endX,feet,zoom,()=>{
   oval(0,3,100,8,'#13192775');
   oval(-39,1,27,3.8,'#11171a8a');oval(39,1,31,4.2,'#11171a8a');
   pose=crossingPair(s.phase,k,s.join,s.turn,pulse,t,s.reach,cover,press,s.nearMom,listen);
 });
 });
 // Convert the actual joints to CSS pixels once, then return centers in percent.
 // On a narrow view the hit boxes grow away from each other, not into the gap.
 const css=innerWidth/W,unit=z*zoom*css;
 const {ear,head,mom}=pose||{ear:[-55,-103],head:[-39,-105],mom:[39,-113]};
 const earSize=limit(74*unit,48,92),momWidth=limit(76*unit,48,112);
 const ex=(.37*ear[0]+.63*head[0])*unit,mx=mom[0]*unit;
 const shift=max(0,(earSize+momWidth)/2+3-(mx-ex))*.5;
 const top=y=>100*(Y+(feet+y*zoom)*z)/H;
 return {earX:50+100*(ex-shift)/innerWidth,earY:top(head[1]+2),earSize,
   momX:50+100*(mx+shift)/innerWidth,momY:top(mom[1]),momWidth,momHeight:limit(128*unit,76,184),
   lightX:50-183*100*z/W,lightY:100*(Y-202*z)/H,
   lightWidth:max(58,98*z*css+13),lightHeight:max(78,166*z*css+14),
   callX:50-119*100*z/W,callY:100*(Y+178*z)/H,callSize:max(50,58*z*innerWidth/W),
   handX:50+100*endX*z/W,handY:100*(Y+(feet-78*zoom)*z)/H,
   size:max(48,min(91,69*z*zoom*innerWidth/W))};
}

function ear(x,y,h,c,a,pens=Ink){
 const {at,line,oval,path}=pens;
 at(x,y,h/110,()=>{
 path('M0 0Q-3 -48 0 -112',null,c,2.4);
 for(let j=0;j<6;j++){
  const Y=-55-j*9,d=j%2?1:-1;
  oval(d*5,Y,4.4,11,c,null,0,d*.59);
  line(d*8,Y-6,d*14,Y-22,c,1.1)
 }
 path('M0 -13Q-17 -24 -25 -53Q-5 -39 0 -13M-1 -4Q2 -32 21 -36Q12 -27 -1 -4',c)
 },a)
}
const brands=[
 ['CLOVER','Flakes',teal,cream,'#ffbf5c'],
 ['MILL','BRAN',brick,cream,'#94372b'],
 ['OAT','Rings','#f3b847',navy,brick],
 ['NORTH','Grain','#334a61',cream,'#7caf9e'],
 ['Rye','CRISPS','#a58b64',ink,cream],
 ['GOLD','Puffs','#92a999',ink,'#ffe098']
];
function packet(i,hero=false,pens=Ink,variety='OATS'){
 const {box,oval,at,poly,text,line,path}=pens;
 const [name,sub,c,l,accent]=hero?['Sunrise',variety,cream,wine,'#ffb739']:brands[i];
 poly([-62,-98,48,-98,61,-94,61,98,-62,99],c,ink,3);
 poly([47,-98,61,-94,61,98,47,98],hero?brick:'#121b295e',ink,1.8);
 for(let j=0;j<8;j++)box(50,-70+j*6,7,2,'#fff2d29c');
 box(-58,-94,100,3,l);
 box(-58,91,100,3,l);
 at(-7,0,1,()=>{
 if(hero){
  for(let j=0;j<23;j++){
   const a=tau*j/23;line(33*cos(a),7+33*sin(a),47*cos(a),7+47*sin(a),accent,1.4)
  }
  oval(0,7,29,29,accent,brick,2);
  path('M-51 31Q-16 -7 49 26L51 80H-51Z',brick);
  path('M-51 22Q-4 46 52 17V80H-51Z',teal);
  path('M-48 67Q-1 24 46 50L48 81H-48Z',navy);
  ear(-25,77,63,sand,-.22,pens);ear(28,76,69,sand,.18,pens);
 }else{
  oval(0,6,38,38,accent,l,2);
  if(i%3===0){
   for(let d of [-1,1])oval(12*d,1,10,19,c,null,0,d*.8);
   oval(0,7,10,10,l);line(0,8,2,32,c,3);
  }else if(i%3===1){
   path('M-31 19Q-19 -27 13 -6L26 -12L20 -1L35 3L21 6Q12 36 -31 19Z',l);
   oval(9,0,2,2,c);oval(-8,9,11,5,accent,null,0,-.36)
  }else{
   for(let j=0;j<3;j++)oval((j-1)*17,j%2?-8:10,11,11,null,l,6)
  }
  for(let k=0;k<3;k++)box(-36+k*5,53+6*k,72-10*k,2,l)
 }
 text(name,0,-60,hero?25:[21,31,34,24,36,29][i],l,'Georgia',hero?'bold italic':'bold');
 text(sub,0,-37,hero?19:17,l,'Arial');
 box(-34,84,68,2,l)
 })
}
function afterglow(id,x,y){
 if(id===1){
  at(x+196,y-86,1.04,()=>{
   oval(0,-229,30,30,'#ffce67ae');line(0,-229,-13,-242,dark,3.8);line(0,-229,20,-238,dark,3.8)
  })
 }else if(id===2)at(x-11,y-233,.31,()=>packet(0,true))
}
window.stops={road,shop,corner,afterglow,packet,ear};
})();
