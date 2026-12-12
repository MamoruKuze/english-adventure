import files from '../offline/base-en.js';
import {env,pipeline} from '../offline/transformers-2.17.2.js';

const root=new URL('../offline/',import.meta.url);
const wasm=env.backends.onnx.wasm;
wasm.numThreads=1;
wasm.proxy=false;
wasm.simd=wasm.simd!==false && WebAssembly.validate(new Uint8Array([
  0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,2,1,0,10,30,1,28,0,65,0,253,15,253,12,
  0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,253,186,1,26,11
]));
const binary=wasm.simd?'ort-wasm-simd.wasm':'ort-wasm.wasm';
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
  try{cache=await caches.open('ea-whisper-base-en-q8-v1')}catch{}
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
    recognizer=await pipeline('automatic-speech-recognition','whisper-base.en',{quantized:true,local_files_only:true});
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
      const {text}=await recognizer(data.samples,{do_sample:false,num_beams:1,max_new_tokens:48,condition_on_prev_tokens:false});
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
