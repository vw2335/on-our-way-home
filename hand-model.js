// MediaPipe Tasks Vision 0.10.21. Nothing loads until the player opts in.
// Both the standalone HTML and a folder opened over file: use the same assets.
(() => {
  'use strict';
  const bundled=null;
  const base=document.currentScript?.src||document.baseURI;
  const packs=new Map();
  function archive(name){
    if(bundled)return Promise.resolve(bundled[name]);
    if(!packs.has(name)){
      // Classic scripts can read adjacent files even where file: fetch is blocked.
      const request=new Promise((resolve,reject)=>{
        const el=document.createElement('script');
        el.src=new URL('vendor/mediapipe/'+name+'.js',base).href;
        el.onload=()=>{
          const asset=window.__washVisionPacks?.[name];
          if(asset){delete window.__washVisionPacks[name];resolve(asset)}
          else reject(new Error('Incomplete local hand tracking files.'));
          el.remove();
        };
        el.onerror=()=>{el.remove();reject(new Error('Cannot open local hand tracking files.'))};
        document.head.appendChild(el);
      });
      packs.set(name,request.catch(error=>{packs.delete(name);throw error}));
    }
    return packs.get(name);
  }

  // Fallback for engines without DecompressionStream. Only the bundled,
  // single-member gzip streams with a ten-byte header are accepted.
  function unpack(src){
    const bad=()=>{throw new Error('Damaged local hand tracking data.')};
    const size=new DataView(src.buffer,src.byteOffset+src.length-4,4).getUint32(0,true);
    if(src[0]!==31||src[1]!==139||src[2]!==8||src[3]||size>12000000)bad();
    let bit=80,pos=0;
    const out=new Uint8Array(size);
    function read(n){
      const i=bit>>>3,s=bit&7;bit+=n;
      if(bit>(src.length-8)*8)bad();
      return ((src[i]|src[i+1]<<8|src[i+2]<<16)>>>s)&((1<<n)-1);
    }
    function tree(widths){
      const rows=Array.from({length:16},()=>[]),counts=new Uint16Array(16),next=new Uint16Array(16);
      for(const w of widths)if(w)counts[w]++;
      for(let i=1;i<16;i++)next[i]=(next[i-1]+counts[i-1])*2;
      widths.forEach((w,i)=>{if(w)rows[w][next[w]++]=i});
      return rows;
    }
    function symbol(rows){
      let code=0;
      for(let n=1;n<16;n++){
        code=code*2+read(1);
        const v=rows[n][code];if(v!==undefined)return v;
      }
      bad();
    }
    const lengths=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258];
    let final;
    do{
      final=read(1);
      const kind=read(2);
      if(!kind){
        bit=(bit+7)&~7;const n=read(16);
        if((n^read(16))!==65535||pos+n>size)bad();
        out.set(src.subarray(bit/8,bit/8+n),pos);pos+=n;bit+=n*8;continue;
      }
      let lit,dist;
      if(kind===1){
        lit=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));
        dist=tree(Array(32).fill(5));
      }else if(kind===2){
        const n=257+read(5),m=1+read(5),k=4+read(4);
        const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
        const widths=Array(19).fill(0),all=[];
        for(let i=0;i<k;i++)widths[order[i]]=read(3);
        const codes=tree(widths);
        while(all.length<n+m){
          const c=symbol(codes);
          if(c<16)all.push(c);
          else{
            const count=c===16?3+read(2):c===17?3+read(3):11+read(7);
            if(c===16&&!all.length||all.length+count>n+m)bad();
            for(let i=0;i<count;i++)all.push(c===16?all.at(-1):0);
          }
        }
        lit=tree(all.slice(0,n));dist=tree(all.slice(n));
      }else bad();
      for(;;){
        const v=symbol(lit);
        if(v===256)break;
        if(v<256){if(pos>=size)bad();out[pos++]=v;continue}
        if(v>285)bad();
        const i=v-257,n=lengths[i]+read(i===28?0:Math.max(0,(i>>2)-1));
        const d=symbol(dist),extra=(d>>1)-1;
        const back=d<4?d+1:1+((2+(d&1))<<extra)+read(extra);
        if(d>29||back>pos||pos+n>size)bad();
        for(let j=0;j<n;j++){out[pos]=out[pos-back];pos++}
      }
    }while(!final);
    if(pos!==size)bad();
    return out;
  }
  async function decode(text){
    const binary=atob(text),bytes=new Uint8Array(binary.length);
    for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
    if(typeof DecompressionStream==='function'){
      try{
        const data=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Uint8Array(await new Response(data).arrayBuffer());
      }catch{/* Older WebKit may expose the API without gzip support. */}
    }
    return unpack(bytes);
  }
  const objectUrl=(data,type)=>URL.createObjectURL(new Blob([data],{type}));
  let runtime;
  async function prepare(){
    const core=await archive('core');
    const url=objectUrl(await decode(core.vision),'text/javascript');
    try{
      const {HandLandmarker,FilesetResolver}=await import(url);
      const variant=await FilesetResolver.isSimdSupported()?'simd':'portable';
      const [pack,model]=await Promise.all([archive(variant),decode(core.model)]);
      const [loader,wasm]=await Promise.all([decode(pack.loader),decode(pack.wasm)]);
      return {HandLandmarker,model,loader,wasm};
    }finally{URL.revokeObjectURL(url)}
  }
  async function create(){
    if(typeof WebAssembly!=='object')throw new Error('Hand tracking requires WebAssembly.');
    runtime??=prepare().catch(err=>{runtime=null;throw err});
    const {HandLandmarker,model,loader,wasm}=await runtime;
    const wasmLoaderPath=objectUrl(loader,'text/javascript');
    const wasmBinaryPath=objectUrl(wasm,'application/wasm');
    try{
      return await HandLandmarker.createFromOptions({wasmLoaderPath,wasmBinaryPath},{
        baseOptions:{modelAssetBuffer:model,delegate:'CPU'},
        runningMode:'VIDEO',numHands:1,
        minHandDetectionConfidence:.55,minHandPresenceConfidence:.5,minTrackingConfidence:.5
      });
    }finally{
      // The Emscripten loader is a classic script inserted by MediaPipe.
      for(const script of document.scripts)if(script.src===wasmLoaderPath){script.remove();break}
      URL.revokeObjectURL(wasmLoaderPath);URL.revokeObjectURL(wasmBinaryPath);
    }
  }
  // Emscripten uses a temporary global ModuleFactory during startup. Serialize
  // creation, even if the camera is turned back on while the first load runs.
  let queue=Promise.resolve();
  window.createWashHandModel=()=>{
    const result=queue.then(create);
    queue=result.then(()=>{},()=>{});
    return result;
  };
})();
