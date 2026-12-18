// One blue workshirt. The two halves of its hem are the two lobes of the tail.
(() => {
  'use strict';
  const {g, at, oval, path, ease} = Ink;
  const {sin, cos, PI} = Math;
  const ink='#152f44', blue='#244567', dark='#15364e', fold='#537fab',
    pale='#a4cfc9', cream='#f6deb3', thread='#edc78a';

  // Corresponding vertices run around the same piece of cloth in both poses.
  // Interpolating the control points keeps the seams on their original panels.
  function cut(shirt, whale){
    const number=/-?\d+(?:\.\d+)?/g;
    const parts=shirt.split(number), a=shirt.match(number).map(Number), b=whale.match(number).map(Number);
    if(a.length!==b.length || parts.join('')!==whale.split(number).join(''))throw Error('Mismatched shirt seams');
    return k=>{
      if(k===0)return shirt;
      if(k===1)return whale;
      let d=parts[0];
      for(let i=0;i<a.length;i++)d+=(a[i]+(b[i]-a[i])*k)+parts[i+1];
      return d;
    };
  }
  const backSleeve=cut(
    'M137 -114 Q131 -139 66 -164 L37 -177 L32 -175 Q-35 -203 -89 -221 L-111 -164 Q-61 -137 -24 -124 L21 -97 L69 -74Z',
    'M109 -82 Q77 -87 33 -97 L8 -104 L4 -103 Q-23 -112 -58 -131 L-52 -102 Q-34 -73 -12 -62 L22 -43 L75 -56Z');
  const farCuff=cut(
    'M-83 -221 L-117 -234 L-140 -175 L-106 -161Z',
    'M-55 -130 L-76 -139 L-65 -111 L-51 -100Z');
  const shoulder=cut(
    'M131 -115 Q91 -89 26 -112 M98 -122 L55 -138 L69 -127',
    'M104 -80 Q63 -74 22 -73 M67 -86 L20 -94 L41 -86');
  const sleeve=cut(
    'M137 111 Q131 138 75 158 L38 175 L31 174 Q-19 196 -88 220 L-110 164 Q-50 131 -21 124 L29 102 Q80 80 137 111Z',
    'M74 36 Q61 67 -8 95 L-50 111 L-56 111 Q-93 125 -118 128 L-133 96 Q-108 74 -91 65 L-39 39 Q23 12 74 36Z');
  const innerSeam=cut(
    'M134 113 Q93 88 29 109 L-16 130 Q-49 143 -105 172',
    'M71 37 Q25 21 -36 45 L-86 69 Q-109 83 -126 98');
  const sleeveFold=cut(
    'M110 118 Q102 126 39 150 L48 140Z M37 168 L-12 173 L10 174Z M-86 202 L-50 182 L-80 206Z',
    'M56 53 Q13 84 -49 91 L-40 84Z M-54 107 L-86 111 L-72 111Z M-116 117 L-91 101 L-113 119Z');
  const cuff=cut(
    'M-83 220 L-117 234 L-141 176 L-106 161Z',
    'M-115 129 L-153 131 L-137 96 L-114 82Z');
  const cuffSeam=cut(
    'M-92 218 L-114 226 L-133 178 L-110 169',
    'M-120 124 L-145 126 L-133 99 L-119 90');
  const front=cut(
    'M-119 -114 Q-45 -110 30 -114 Q82 -101 137 -114 L164 -46 Q169 -26 168 0 C168 18 168 36 164 48 Q157 74 137 111 Q81 95 27 112 C-16 111 -78 111 -118 116',
    'M-224 14 Q-164 2 -74 -42 Q12 -88 103 -92 L153 -91 Q231 -87 268 -52 C307 -16 301 22 260 50 Q226 79 154 96 Q56 119 -33 95 C-84 81 -171 51 -224 43');
  const bib=cut(
    'M-119 123 Q-40 115 35 118 Q99 104 137 118 Q164 80 175 47 L192 55 L182 148 L-150 145Z',
    'M-225 42 Q-58 71 57 69 Q133 69 180 39 Q244 39 296 4 L328 30 L232 159 L-230 131Z');
  const placket=cut(
    'M-153 -11 Q-81 -12 -17 -11 Q57 -11 117 -11 L120 11 Q53 12 -16 12 Q-88 11 -154 11Z',
    'M-220 21 Q-118 13 -31 2 Q17 -4 74 -19 L86 2 Q24 17 -31 23 Q-123 33 -220 38Z');
  const seam=cut(
    'M-142 -6 Q-74 -8 -11 -7 Q55 -7 104 -6',
    'M-204 25 Q-110 16 -24 5 Q11 1 73 -14');
  const yoke=cut(
    'M-141 -106 Q-48 -101 27 -106 M139 -103 L155 -54',
    'M-200 18 Q-144 3 -66 -35 M-48 -44 L-30 -52');
  const crease=cut(
    'M21 107 L-52 96 L-12 94Z M-136 98 Q-102 79 -55 82 L-107 90Z M143 76 Q109 68 91 68 L137 64Z',
    'M-83 39 L-142 41 L-114 37Z M-205 36 Q-172 39 -133 45 L-168 43Z M252 -50 Q216 -73 172 -76 L213 -74Z');
  const pocket='M-26 -33 L31 -33 L32 32 L-25 34 L-41 2Z';
  const flap='M16 -35 L37 -36 L38 34 L15 36 L4 1Z';

  function stitch(d,color=thread,w=1.8){
    g.save();g.setLineDash([5.8,5.6,5.2,6.7]);path(d,null,color,w*.78);g.restore();
  }
  function button(x,y,r,angle=0){
    at(x,y,r/8,()=>{
      oval(.2,0,7,6.9,cream);
      oval(-2.2,.1,1.45,1.6,ink);oval(2.1,-.2,1.4,1.55,ink);
    },angle);
  }
  function collar(){
    path('M-13 -57 L52 -44 Q83 -21 61 42 L-9 55 L-44 2Z',dark);
    path('M-36 0 Q-9 -39 46 -39 Q64 -5 47 40 Q-6 35 -36 0Z',ink);
    path('M32 -35 Q54 -3 32 34 L49 40 Q70 -3 49 -40Z',fold);
    path('M42 -15 L56 -13 L56 12 L43 12Z',cream);
    path('M-24 2 L-61 -48 L12 -64 L53 -42 Q6 -37 -24 2Z',fold);
    path('M-24 1 L-59 51 L13 62 L52 41 Q12 37 -24 1Z',fold);
    path('M-24 1 L-53 -44 L6 -56 M-24 2 L-51 47 L8 55',null,pale,1.95);
  }
  function breath(t,k,x,y){
    if(k<=0)return;
    at(x,y,k,()=>{
      g.scale(1,1+.08*sin(t*2.3));
      path('M-3 3 Q-7 -34 -43 -38 C-60 -39 -56 -56 -43 -56 Q-20 -55 -6 -27 C-10 -59 7 -75 22 -72 C35 -69 31 -57 19 -54 Q3 -50 2 -27 Q13 -47 36 -44 C51 -41 46 -25 33 -29 Q7 -34 3 3Z','#a8f1e6');
      path('M-1 -2 Q-6 -31 -29 -42 Q-10 -39 -2 -20 Q-4 -44 9 -54 Q0 -40 1 -2Z',cream);
      oval(-58,-32+8*sin(2.2*t),4.4,6.5,cream,-.35);
      oval(51,-20+8*cos(t*2.2),4.3,5.9,'#c3f7ea',.52);
    },.04*sin(t*1.6));
  }
  window.ShirtWhale=function(x,y,s,t,k=1){
    const form=ease(k), turn=ease(k*1.18),arm=ease((k-.08)/.85), face=ease((k-.39)/.58);
    const mix=(a,b,q=form)=>a+(b-a)*q;
    at(x,y,s*mix(.88,1),()=>{
      g.lineJoin=g.lineCap='round';
      const wave=form*15*sin(1.43*t+.3);
      // A single outline from shoulder to tail. The hem billows around the
      // central opening of the shirt, which becomes the notch in the fluke.
      const tail=' Q'+mix(-147,-305)+' '+mix(116,55+wave)+' '+mix(-159,-391)+' '+mix(111,96+wave)+
        ' Q'+mix(-169,-376)+' '+mix(68,46+wave)+' '+mix(-157,-330)+' '+mix(10,18+wave)+
        ' L'+mix(-144,-326)+' '+mix(0,16+wave)+
        ' Q'+mix(-168,-352)+' '+mix(-32,-2+wave)+' '+mix(-164,-382)+' '+mix(-107,-57+wave)+
        ' Q'+mix(-147,-310)+' '+mix(-114,-2+wave)+' '+mix(-119,-224)+' '+mix(-114,14)+'Z';
      const body=front(form)+tail, lining=bib(form);
      path(backSleeve(arm),dark);
      path(shoulder(arm),null,'#7499ac',1.4);
      path(farCuff(arm),fold);
      at(mix(-109,-65,arm),mix(-213,-126,arm),1-.6*arm,()=>button(0,0,6.3));
      // The spout stays at the moving shoulder seam while the crown inflates.
      breath(t,ease((k-.64)/.36),mix(164,153),mix(-46,-91));
      g.save();g.clip(new Path2D(body));
      path(body,blue);
      path(crease(form),fold);
      path(lining,cream);
      if(face>0){
        // All the pleats and the smile grow from the edge of the lining.
        g.save();g.clip(new Path2D(lining));
        at(mix(137,180),mix(118,39),face,()=>{
          path('M-7 -5 Q-3 6 12 6 Q74 3 118 -35 Q91 -9 44 -1Z','#1a394e');
          path('M15 13L3 45 M38 10L29 40 M60 4L54 31 M79 -5L75 19',null,'#ad805f',1.75);
        });
        g.restore();
      }
      path(placket(form),dark);stitch(seam(form),'#95c0cc',1.55);
      stitch(yoke(form));
      for(let j=0;j<5;j++){
        const bx=mix(-124+j*54,-155+j*50);
        const by=form*[25,21,16,10,1][j];
        button(bx,by,8.2,.22+j*1.2);
      }
      if(face>0){
        at(mix(163,205),mix(-3,-6),face,()=>{
          oval(-.6,.3,11.5,12.4,'#ffe8bf');
          oval(.9,0,8.85,9.7,'#172f40');
          oval(3.9,-3.2,2.45,2.45,'#ffe8bf');
        });
      }
      const hem='M'+mix(-152,-357)+' '+mix(-101,-26+wave)+' Q'+mix(-153,-339)+' '+mix(-49,-1+wave)+' '+mix(-138,-318)+' '+mix(0,19+wave)+
        ' Q'+mix(-157,-364)+' '+mix(48,50+wave)+' '+mix(-149,-379)+' '+mix(104,89+wave);
      stitch(hem,thread,2.15);
      g.restore();WashPaper.print(body,1.22);
      at(mix(38,4),mix(-62,-34),mix(1,.81),()=>{
        path(pocket,dark);
        stitch('M15 -27L-22 -27L-34 2L-22 28L14 27',thread,1.9);
        path(flap,fold);
        button(18,.3,6.5,.8);
      },form*.07);
      at(mix(126,101),mix(0,-12),mix(1,.82),collar,form*-.11);
      // The near cuff never separates from its sleeve as it paddles.
      g.save();g.translate(55,43);g.rotate(form*.063*sin(t*1.65));g.translate(-55,-43);
      const fin=sleeve(arm);
      path(fin,'#305d7b');WashPaper.print(fin);
      path(sleeveFold(arm),fold);stitch(innerSeam(arm),thread,1.9);
      path(cuff(arm),fold);stitch(cuffSeam(arm),cream,1.7);
      button(mix(-109,-130,arm),mix(213,112,arm),6.1,.5);
      g.restore();
    },mix(-PI/2+.05,-.115,turn)+.048*sin(t));
  };
})();
