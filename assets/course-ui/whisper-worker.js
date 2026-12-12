import files from '../offline/tiny-en-q8.js';
import {env,pipeline} from '../offline/transformers-2.17.2.js';

const root=new URL('../offline/',import.meta.url);
const wasm=env.backends.onnx.wasm;

wasm.proxy=false;
wasm.simd=wasm.simd!==false && WebAssembly.validate(new Uint8Array([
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
let state={phase:'loading',loaded:0,total}, recognizer, loading, queue=Promise.resolve();
function update(phase,loaded=state.loaded){
  state={phase,loaded,total};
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
      const read=()=>piece(cache,hash,length,data,start);
      if(cache&&navigator.locks)await navigator.locks.request(hash,read);
      else await read();
      start+=length;
    }
    assets.set(name,data);
  }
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
      if(key.endsWith('.onnx'))assets.delete(key);
      return new Response(bytes,{headers:{'Content-Length':String(bytes.length)}});
    },
    async put(){}
  };
  try{
    recognizer=await pipeline('automatic-speech-recognition','whisper-tiny.en',{quantized:true,local_files_only:true});
    // Warm up the encoder and both decoder branches once, outside the microphone path.
    await recognizer(new Float32Array(16000),{do_sample:false,num_beams:1,max_new_tokens:2});
  }catch(error){
    if(threads===1)throw error;
    // ORT cannot reset its WASM backend in-place. Restart with the cached weights.
    update('single');
    return;
  }finally{URL.revokeObjectURL(url);assets.clear()}
  update('ready');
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
      const {text}=await recognizer(data.samples,{do_sample:false,num_beams:1,max_new_tokens:limit,condition_on_prev_tokens:false});
      const transcript=text.trim();
      // Never prompt with the answer. Discard repetitive or implausibly dense output.
      const count=transcript.split(/\s+/).length;
      const suspect=count>Math.ceil(data.voiced*10)+2||/(\b[a-z]+\b[ ,.!?]*)\1{3,}/i.test(transcript);
      port.postMessage({id:data.id,text:suspect?'':transcript});
    }).catch(error=>port.postMessage({id:data.id,error:String(error)}));
  };
  port.start?.();
  loading??=prepare().catch(error=>{console.error(error);update('failed')});
}
if('onconnect' in self)self.onconnect=e=>connect(e.ports[0]);
else connect(self);
