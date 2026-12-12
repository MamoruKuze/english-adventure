import files from '../offline/tiny-en-q8.js';
import {env,pipeline} from '../offline/transformers-2.17.2.js';

const root=new URL('../offline/',import.meta.url);
const android=/Android/i.test(navigator.userAgent);
const wasm=env.backends.onnx.wasm;
const scalar=android&&new URL(import.meta.url).searchParams.has('scalar');
const errors=[];
let stage='下载',inferenceMs,featureMs;
const now=()=>performance.now();

wasm.proxy=false;
wasm.simd=!scalar&&wasm.simd!==false && WebAssembly.validate(new Uint8Array([
  0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,30,1,28,0,65,0,253,15,253,12,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,253,186,1,26,11
]));
// WASM threads require cross-origin isolation. Never change site headers here.
const threads=wasm.simd&&self.crossOriginIsolated&&typeof SharedArrayBuffer==='function'
  &&!new URL(import.meta.url).searchParams.has('single')
  ?Math.min(4,Math.max(1,(navigator.hardwareConcurrency||2)-1)):1;
wasm.numThreads=threads;
const binary=threads>1?'ort-wasm-simd-threaded.wasm':wasm.simd?'ort-wasm-simd.wasm':'ort-wasm.wasm';
const names=Object.keys(files).filter(n=>!n.endsWith('.wasm')||n===binary);
const size=n=>files[n].reduce((sum,[,length])=>sum+length,0);
const total=names.reduce((sum,n)=>sum+size(n),0);
const clients=new Set();
const info={backend:wasm.simd?'WASM SIMD':'WASM',threads,isolated:!!self.crossOriginIsolated,binary};
let state={...info,phase:'loading',loaded:0,total}, recognizer, loading, queue=Promise.resolve();
function update(phase,loaded=state.loaded){
  state={...info,phase,loaded,total,stage,errors};
  for(const client of clients)client.postMessage(state);
}
async function piece(cache,hash,length,output,start){
  const url=new URL(hash+'.bin',root).href;
  const before=state.loaded;
  let hit=await cache?.match(url).catch(()=>null);
  const response=hit||await fetch(url);
  if(!response.ok)throw Error('HTTP '+response.status);
  let count=0;
  if(response.body?.getReader){
    const reader=response.body.getReader();
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      if(count+value.length>length)throw Error('Unexpected file size');
      output.set(value,start+count);
      count+=value.length;
      if(before+count-state.loaded>=131072)update('loading',before+count);
    }
  }else{
    const bytes=new Uint8Array(await response.arrayBuffer());
    output.set(bytes,start);
    count=bytes.length;
  }
  const part=output.subarray(start,start+count);
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',part));
  if(count!==length||Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!==hash){
    if(hit)await cache.delete(url);
    throw Error('Invalid Whisper asset');
  }
  if(!hit&&cache)await cache.put(url,new Response(part)).catch(()=>{});
  update('loading',before+count);
}
async function prepare(){
  let cache;
  try{
    cache=await caches.open('ea-whisper-tiny-en-q8-v1');
    const previous='ea-whisper-base-en-q8-v1';
    if(await caches.has(previous)){
      const old=await caches.open(previous);
      // Keep only identical, content-addressed resources before dropping Base.
      for(const [hash] of Object.values(files).flat()){
        const key=new URL(hash+'.bin',root).href;
        const response=await old.match(key);
        if(response)await cache.put(key,response).catch(()=>{});
      }
      await caches.delete(previous);
    }
  }catch{}
  const assets=new Map();
  for(const name of names){
    const data=new Uint8Array(size(name));
    let start=0;
    for(const [hash,length] of files[name]){
      stage=name+' '+start;
      const read=async()=>{
        const before=state.loaded;
        try{await piece(cache,hash,length,data,start)}
        catch(error){
          if(!android)throw error;
          errors.push(stage+': '+String(error));
          update('loading',before);
          await cache?.delete(new URL(hash+'.bin',root).href).catch(()=>{});
          await piece(cache,hash,length,data,start);
        }
      };
      if(cache&&navigator.locks)await navigator.locks.request(hash,read);
      else await read();
      start+=length;
    }
    assets.set(name,data);
  }
  stage='初始化';
  update('init');
  const url=URL.createObjectURL(new Blob([assets.get(binary)],{type:'application/wasm'}));
  assets.delete(binary);
  wasm.wasmPaths={[binary]:url};
  env.allowRemoteModels=false;
  env.allowLocalModels=true;
  env.localModelPath=root.href;
  env.useBrowserCache=false;
  env.useCustomCache=true;
  env.customCache={
    async match(path){
      const key=path.split('/').pop();
      if(!assets.has(key))return;
      const bytes=assets.get(key);
      if(key.endsWith('.onnx')){
        assets.delete(key);
        // The pinned loader consumes cache hits through arrayBuffer(). Avoid
        // two full model copies during concurrent Android session creation.
        if(android)return {status:200,arrayBuffer:async()=>bytes.buffer};
      }
      return new Response(bytes,{headers:{'Content-Length':String(bytes.length)}});
    },
    async put(){}
  };
  try{
    recognizer=await pipeline('automatic-speech-recognition','whisper-tiny.en',{quantized:true,local_files_only:true});
    if(android)optimizeAndroid(recognizer);
    stage='预热';
    update('init');
    // Warm up the encoder and both decoder branches once, outside the microphone path.
    await recognizer(new Float32Array(16000),{do_sample:false,num_beams:1,max_new_tokens:2});
  }catch(error){
    if(threads===1&&(!android||!wasm.simd))throw error;
    errors.push(stage+': '+String(error));
    // ORT cannot reset its WASM backend in-place. Restart with the cached weights.
    update(threads>1?'single':'scalar');
    return;
  }finally{URL.revokeObjectURL(url);assets.clear()}
  stage='就绪';
  update('ready');
}
// Whisper expects 3000 frames. Compute through the first fully silent
// window and replicate its normalized value instead of processing padding.
function optimizeAndroid(asr){
  const extractor=asr.processor?.feature_extractor;
  const config=extractor?.config;
  if(config?.nb_max_frames===3000&&config.hop_length===160&&config.n_fft===400
    &&typeof extractor._extract_fbank_features==='function'){
    const original=extractor._extract_fbank_features.bind(extractor);
    extractor._extract_fbank_features=wave=>{
      const started=now();
      const full=config.nb_max_frames;
      try{
        let end=wave.length;
        while(end&&wave[end-1]===0)end--;
        const frames=Math.max(5,Math.ceil((end+config.n_fft)/config.hop_length)+1);
        if(frames>=full)return original(wave);
        config.nb_max_frames=frames;
        const {data,dims}=original(wave.subarray(0,frames*config.hop_length));
        if(dims[1]!==frames){config.nb_max_frames=full;return original(wave)}
        const out=new Float32Array(dims[0]*full);
        for(let i=0;i<dims[0];i++){
          const row=data.subarray(i*frames,(i+1)*frames);
          out.set(row,i*full);
          out.fill(row[frames-1],i*full+frames,(i+1)*full);
        }
        return {data:out,dims:[dims[0],full]};
      }finally{config.nb_max_frames=full;featureMs=Math.round(now()-started)}
    };
  }
  const generate=asr.model.generate.bind(asr.model);
  asr.model.generate=async(...args)=>{
    const started=now();
    try{return await generate(...args)}
    finally{inferenceMs=Math.round(now()-started)}
  };
}
function connect(port){
  clients.add(port);
  port.postMessage(state);
  port.onmessage=({data})=>{
    if(data.close){clients.delete(port);return}
    if(!data.samples)return;
    queue=queue.then(async()=>{
      if(!clients.has(port))return;
      // Keep one greedy pass. Bound long hallucinations on short utterances.
      const limit=Math.min(48,Math.max(16,Math.ceil(data.voiced*12)+8));
      inferenceMs=featureMs=undefined;
      const started=now();
      const {text}=await recognizer(data.samples,{do_sample:false,num_beams:1,max_new_tokens:limit,condition_on_prev_tokens:false});
      const transcript=text.trim();
      // Never prompt with the answer. Discard repetitive or implausibly dense output.
      const count=transcript.split(/\s+/).length;
      const suspect=count>Math.ceil(data.voiced*10)+2||/(\b[a-z]+\b[ ,.!?]*)\1{3,}/i.test(transcript);
      port.postMessage({id:data.id,inferenceMs,featureMs,pipelineMs:Math.round(now()-started),text:suspect?'':transcript});
    }).catch(error=>port.postMessage({id:data.id,error:String(error)}));
  };
  port.start?.();
  loading??=prepare().catch(error=>{errors.push(stage+': '+String(error));update('failed')});
}
if('onconnect' in self)self.onconnect=e=>connect(e.ports[0]);
else connect(self);
