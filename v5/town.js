(()=>{
const {g,rng,box,line,oval,poly,path,text,wash,at,birds,dark,paper,tau,limit}=Ink;
const {sin,cos,floor}=Math;
function tree(x,y,k,seed,t){
 at(x,y,k,()=>{
 const r=rng(seed);
 path('M-38 1L-17 -72L-21 -206L-48 -307L-108 -371L-124 -437L-100 -377L-52 -342L-69 -437L-28 -316L-7 -276L29 -394L21 -507L48 -410L111 -474L52 -389L1 -235L37 -269L121 -375L95 -320L7 -204L13 -90L40 1Z',dark);
 path('M-14 -20L-9 -87L-14 -157L-4 -113L-7 -59ZM-24 -236L-41 -303L-17 -262Z','#696a60');
 for(let i=0;i<27;i++){
 const a=r()*3.36-.1,d=87+r()*243,X=cos(a)*d,Y=-390-sin(a)*d*.78;
 line(-8,-321,X,Y,dark,2+r()*6);
 for(let j=0;j<15;j++){
  const u=X+r()*155-80,v=Y+r()*107-51,sz=7+r()*29;
  if(j%7===0)line(X,Y,u,v,dark,1.5);
  oval(u,v,sz,.66*sz,j%8?'#20221d':'#30312b',null,1,r()*3);
  if(j%2===0)oval(u-31+3*sin(t*1.1+i),v+29,10,3.6,dark,null,1,r()*5)
 }
 }
 for(let i=0;i<9;i++){const p=(i*.217+t*.052)%1;oval(-240+sin(i*5+2*p)*128+90*p,-370+393*p,8,2.5,'#383a32',null,1,i+6*p)}
 })
}
function lamp(x,y=0){
 at(x,y,1,()=>{
 path('M-14 0L-8 -60L-5 -383Q-10 -446 -66 -430L-70 -438Q-13 -461 3 -407L8 -51L15 0Z',dark);
 line(-3,-370,-1,-58,'#e1dfd1',1.4);
 path('M-68 -437L-73 -421L-99 -407L-41 -407L-61 -422L-61 -437Z',dark);
 oval(-69,-406,20,6,paper,dark,2);
 box(-18,-47,36,47,dark);box(-13,-225,22,38,paper);line(-13,-192,9,-208,dark,4)
 })
}
function horizon(W,G,cam,t,cover){
 box(0,-G,W,G,wash(-G,0,'#b3b5ac','#eae8dc','#f5f2e9'));
 const sx=W*(cover?.735:.63)-cam*.032,sy=-G*(cover?.57:.63),sr=Math.min(G*.27,W*.188);
 oval(sx,sy,sr,sr,'#fffdf3');
 const r=rng(11);
 for(let i=0;i<42;i++){
  let x=((r()*1.5*W-cam*.04+t*(1+r())+W*3)%(W*1.5))-.33*W,y=-G*(.22+.66*r());
  const z=r()*290+70;poly([x,y,x+z*.48,y-4-r()*10,x+z,y-5,x+.65*z,y+1],'#fffef44f')
 }
 for(let band=0;band<3;band++){
  const arr=[-90,1];
  for(let i=-1;i<W/44+3;i++){
   let p=i+floor(cam*.068/44);
   const v=sin(p*.4+band*3.4)*48+sin(p*2+band)*15+cos(.17*p+band)*21;
   arr.push(i*44-(cam*.068)%44,-G*(.385-band*.075)+v)
  }arr.push(W+160,10);poly(arr,['#b6b6aa','#9a9b91','#818379'][band])
 }
 const o=cam*.19,seed=rng(763);let u=-120;
 while(u<W+o+170){
  const w=seed()*132+50,h=110+seed()*135,x=u-o,y=-h,c=seed()>.5?'#75766d':'#64675d';u+=w+5;
  if(x<-210)continue;
  box(x,y,w,h,c);poly([x-6,y,x+w*.52,y-w*.18,x+w+8,y+4],c);
  box(x+10,y-28,14,30,c);
  if(w>130){
   line(x+84,y-67,x+84,y,c,2);
   for(let k=0;k<3;k++)line(x+66,y-64+k*7,x+98,y-64+k*7,c,1.6)
  }
  for(let a=11;a<w-15;a+=23)for(let b=20;b<h-30;b+=34)box(x+a,y+b,10,13,(a+b)%5?'#95968c':'#e2dfcd')
 }
 box(0,-151,W,151,wash(-151,-6,'#e5e3d9','#a9aba3'));
 for(let i=0;i<134;i++)box((r()*W+t*4)%W,-144+r()*87,8+66*r(),1+r()*2,'#fffdf48a');
 birds(sx-114,sy-54,t,.96,'#33342e',6);
}
function rail(W,cam){
 for(let X=-cam%137-137;X<W;X+=137){box(X,-124,6,125,'#555750');box(X-3,-13,12,13,'#353630')}
 box(0,-124,W,7,'#44453e');box(0,-74,W,4,'#494b44')
}
function wires(x,y=0,cap=false){
 at(x,y,1,()=>{
 for(let i=0;i<4;i++){
 const h=-520-i*21;
 if(cap)path('M-920 -1200 Q-352 '+(h+44-i*15)+' 0 '+h+' Q360 '+(h+113)+' 1010 '+(h-6*i),null,dark,i?1.4:2.5);
 else path('M-1520 '+(h-210+24*i)+' Q-645 '+(h+265-i*67)+' 0 '+h+' Q360 '+(h+113)+' 1010 '+(h-6*i),null,'#232520',i?1.6:3.5)
 }
 poly([-11,-615,4,-615,13,0,-19,0],dark);box(-70,-545,141,9,dark);box(-54,-587,114,6,dark);
 for(let j=-2;j<=2;j++){box(j*29,-559,7,14,dark);box(j*29-2,-556,11,4,dark)}
 box(-16,-272,26,46,'#ecebe1');box(-16,-261,26,9,dark);
 if(!cap){box(12,-195,19,55,dark);box(13,-191,14,23,paper)}
 })
}
function laundry(x,t){
 at(x,0,1,()=>{
 box(-480,-919,947,903,'#b8b8af');
 for(let i=-465;i<467;i+=155){
  box(i,-836,126,289,dark);box(i+6,-816,114,245,'#787a72');box(i+62,-816,5,264,dark);box(i+2,-751,115,7,dark);
  box(i-9,-550,140,14,'#4d5047')
 }
 box(-472,-508,928,487,'#deddd3');
 for(let i=0;i<27;i++)line(-467,-500+i*18,451,-500+i*18,'#a1a299',1);
 box(-485,-496,947,104,dark);box(-483,-385,947,5,dark);
 text('S U N D A Y    W A S H',-2,-427,55,paper,'Georgia','normal');
 for(let j=-1;j<=1;j++){
 const p=j*284;
 box(p-135,-365,272,336,'#595b53');box(p-130,-361,259,324,'#eae9e0');
 box(p-124,-355,248,52,j?'#92948b':'#44473f');
 text('0'+(j+4),p-79,-318,32,paper);
 for(let h=0;h<4;h++)box(p+15+h*18,-331,12,8,paper);oval(p+98,-329,13,13,paper);
 for(let i=0;i<3;i++)box(p-96,-73+i*7,110,2,dark);
 if(!j)continue;
 oval(p,-189,103,103,'#aeafa6','#565851',3);oval(p,-189,83,83,'#70726a');
 path('M'+(p-68)+' -174q66 80 137 -13',null,'#d5d6ca',3)
 }
 at(0,-189,1,()=>{
 oval(0,0,106,106,'#b3b6ae',dark,7);oval(0,0,92,92,'#efeee3',dark,3);oval(0,0,82,82,'#343732');
 g.save();g.beginPath();g.arc(0,0,81,0,tau);g.clip();g.rotate(t*.73);
 for(let i=0;i<9;i++){g.rotate(.7);oval(0,66,51,25,i%2?'#787d74':'#565950',dark,1,-.3)}
 path('M-15 -60L16 -60L9 -12L35 -5Q49 4 38 16Q31 26 -5 19L-21 12Z',paper,dark,3);
 box(-14,-51,28,4,dark);box(-14,-43,27,4,dark);g.restore();
 path('M-67 -38Q-49 -72 -19 -68L-61 -16Z','#fdfcee92')
 })
 box(-474,-30,935,16,'#5a5e54');
 }) }
function house(x){
 at(x,0,1,()=>{
 box(-143,-970,2090,955,'#9a9d94');
 for(let b=-140;b<1000;b+=23){line(b,-970,b,-50,'#696d63',1);line(b+4,-970,b+4,-50,'#bfbfb3',2)}
 box(-137,-408,273,394,'#383b34');box(-116,-396,230,369,'#74776c');
 box(-91,-373,179,166,dark);box(-84,-367,166,154,paper);box(-5,-371,8,166,dark);box(-85,-293,175,8,dark);oval(86,-125,11,11,paper);
 box(-182,-439,345,35,dark);box(-164,-48,318,23,'#56594f');box(-185,-28,365,26,'#b2b2a6');text('17',185,-263,42,paper,'Georgia');
 box(265,-371,513,263,'#41443d');box(282,-354,483,223,paper);for(let j=0;j<4;j++)box(324+j*113,-360,9,245,dark)
 })
}
function weeds(x,k,t){
 const r=rng(53);
 for(let j=0;j<36;j++){
 const X=x+r()*147;
 const y=-12-r()*k;
 path('M'+X+' -6q'+(13*sin(t+j))+' '+(y*.8)+' '+(20*sin(t*.7+j))+' '+y,null,'#383b34',1+r()*3)
 }
}
// The paper boat comes into focus when the walkers stop by the rail.
window.paperBoat=(t,beat)=>{
  at(0,-beat*5,1,()=>{
    path('M-55 1L-17 -67L38 -12L56 4Z','#f3bd55','#192a34',2.8);
    path('M-17 -67L-22 0L26 -10Z','#ffdb87','#192a34',2);
    path('M-93 -32L1 -10L87 -42L53 16L-56 16Z',paper,'#182b39',3);
    path('M-56 15L1 -10L53 16Z','#aac3c1','#182b39',2.6);
    path('M-92 -32L-39 -12L-55 14Z','#dddace')
  },sin(t*1.7)*.035);
};
function riverbank(W,G,cam,t,attention,beat){
  const x=4220-cam;
  // A flat shoreline of cut paper dissolves back into town on either side.
  const visibility=limit((cam+W*.43-3030)/670)*limit((5430-cam-W*.43)/570);
  if(visibility<=0)return;
  g.save();g.globalAlpha=visibility;
  const height=Math.min(355,G*.49);
  const blue=wash(-height,0,'#b6ceca','#659fa4','#286175');
  box(0,-height,W,height,blue);
  const r=rng(8475);
  for(let j=0;j<128;j++){
    const h=-height+height*r();
    const X=((r()*W*2+sin(t*.7+j)*9-cam*.22+5100)%(W*1.17))-W*.1;
    box(X,h,9+60*r(),r()*2+.8,j%4?'#fff9dd8a':'#21546851');
  }
  const boatX=Math.max(W*.15,Math.min(W*.83,x+sin(t*.32)*23)),y=-height*.76;
  if(x>-W*.72&&x<W*1.8){
    const b=limit((x+W*.72)/(W*.5))*limit((W*1.8-x)/(.68*W));
    g.globalAlpha=b*visibility;
    at(boatX,y+sin(t*1.7)*3,.76,()=>{
      for(let i=0;i<5;i++){
        oval(0,19+i*6,(64+i*16)+sin(t*2+i)*10+beat*19,3+i*1.7,null,'#fcf8e1b0',1.9);
      }
      paperBoat(t,beat)
    });
    if(attention>.005){
      g.globalAlpha=b*visibility*attention;
      at(boatX-18,y+75+(1-attention)*60,.48,()=>window.Whale(0,-beat*11,1,t));
    }
  }
  g.restore();
}
window.town=(W,H,G,cam,t,cover,river=false,attention=0,beat=0)=>{
 g.save();g.translate(0,G);
 horizon(W,G,cam,t,cover);if(river)riverbank(W,G,cam,t,attention,beat);rail(W,cam);
 if(cover){
  const narrow=W/H<1.1;
  
  box(0,-G,W,G,wash(-G,-G*.28,'#eeeede75','#f5f2e889','#e8e8da00'));
  const light=g.createLinearGradient(0,0,W,0);light.addColorStop(0,'#f1efe5fa');light.addColorStop(.37,'#f1efe5d9');light.addColorStop(.63,'#f1efe500');
  if(narrow)box(0,-G,W,G*.88,wash(-G,-G*.19,'#efeee4ff','#efeee4ea','#efeee400'));
  else box(0,-G,W,G,light);
  g.save();
  const scale=Math.min(1.2,W/1240);
  at(W*.90,-7,scale,()=>wires(0,0,true));g.restore();
  tree(W*1.04,-8,Math.min(W/1690,1.28),948,t);
  if(!narrow){lamp(W*.625,-8);birds(W*.442,-G*.812,t,.66,dark,4)}
  weeds(W*.87,48,t)
 }else{
  for(let i=0;i<7;i++){const x=675+i*1030-cam;if((!river||i!==3&&i!==4)&&x>-1050&&x<W+1550)wires(x,-8)}
  const visible=(x,z)=>x-cam>-z&&x-cam<W+z;
  for(const j of [145,675,2210,3640,3920,4940])if((!river||j!==3920)&&visible(j,462)){tree(j-cam,-6,.86+.2*sin(j),j,t);weeds(j-cam-74,62,t)}
  if(visible(1400,510))laundry(1400-cam,t);
  if(visible(2890,480))at(2890-cam,0,1,()=>stops.road(t));
  if(!river&&visible(4340,460))at(4340-cam,0,1,()=>stops.shop(t));
  if(visible(5560,1200))house(5560-cam);
  for(let p of [440,1990,3470,5190])if(visible(p,125))lamp(p-cam,-9)
 }
 box(0,-10,W,H-G+10,'#c2c3b9');box(0,-13,W,5,dark);box(0,6,W,2,'#97988e');
 for(let j=0;j<W+230;j+=205){let x=j-cam%205;line(x,-8,x+58,42,'#82867b',2);line(x+58,42,x+58,67,dark,2)}
 box(0,42,W,27,'#8d8e83');box(0,42,W,4,'#e0dfd4');box(0,68,W,H-G,'#40423d');
 for(let j=0;j<W+260;j+=211)box(j-(cam*1.06)%211,119,98,5,'#98998f');
 const r=rng(32);for(let n=0;n<225;n++){const x=((r()*2100+6300-cam)%2100)/2100*W;box(x,9+r()*(H-G),r()*14,1.4,'#14171351')}
 g.restore()
};
})();
