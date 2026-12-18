(()=>{
'use strict';
const canvas=document.querySelector('#stage'),g=canvas.getContext('2d',{alpha:false}),dark='#171916',paper='#f4f1e6';
const {sin,cos,PI}=Math,tau=2*PI;
const limit=(a,l=0,h=1)=>Math.max(l,Math.min(a,h));
const ease=k=>(k=limit(k),k*k*(3-2*k));
const rng=start=>()=>((start=Math.imul(1664525,start)+1013904223>>>0)/4294967296);
function on(g){
const fill=(color)=>{g.fillStyle=color;g.fill()};
function finish(f,s,w){if(f)fill(f);if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function oval(x,y,w,h,c,s,b=1,angle=0){g.beginPath();g.ellipse(x,y,w,h,angle,0,tau);finish(c,s,b)}
function path(d,c,s,w=1){const p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke(p)}}
function line(x,y,X,Y,c=dark,b=2){g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);finish(null,c,b)}
function poly(a,c,s,w=1){g.beginPath();g.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);g.closePath();finish(c,s,w)}
function text(str,x,y,size,c=dark,font='Arial',weight='bold',align='center'){g.fillStyle=c;g.textAlign=align;g.font=weight+' '+size+'px '+font;g.fillText(str,x,y)}
function wash(y,h,...colors){const a=g.createLinearGradient(0,y,0,h);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function at(x,y,zoom,action,angle=0){g.save();g.translate(x,y);g.rotate(angle);g.scale(zoom,zoom);action();g.restore()}
return {box,line,oval,poly,path,text,wash,at}
}
const {box,line,oval,poly,path,text,wash,at}=on(g);
const noise=document.createElement('canvas');noise.width=noise.height=384;
const n=noise.getContext('2d'),data=n.createImageData(384,384),r=rng(22);
for(let i=0;i<data.data.length;i+=4){const v=r()<.48?0:255;data.data[i]=data.data[i+1]=data.data[i+2]=v;data.data[i+3]=r()*23}
n.putImageData(data,0,0);n.fillStyle='#16181716';
for(let i=0;i<250;i++)n.fillRect(r()*384,r()*384,1+r()*9,r()*2);
const grain=g.createPattern(noise,'repeat');
function texture(){g.save();g.setTransform(1,0,0,1,0,0);box(0,0,canvas.width,canvas.height,grain);g.restore()}
function birds(x,y,t,sz,ink=dark,count=5){
 for(let i=0;i<count;i++){
  at(x+i*41*sz,y+(sin(i*7.6)*38+sin(t*1.4+i)*8-i*7)*sz,sz*(.55+sin(i*8)*.18+.25),()=>{
   const h=sin(4*t+i*1.4)*12;
   path('M-19 '+h+' Q-5 -3 0 1 Q6 -6 17 '+h+' L4 3L0 7L-4 3Z',ink)
  },.15*sin(i))
 }
}
window.Ink={on,canvas,g,limit,ease,rng,box,line,oval,poly,path,text,wash,at,texture,birds,dark,paper,tau};
})();
