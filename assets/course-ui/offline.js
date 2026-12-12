window.ReadingEngine=(()=>{
  const url=new URL(document.currentScript.src);
  url.pathname=url.pathname.replace(/offline\.js$/,'whisper-worker.js');
  // Keep the existing manual engine choice across the model upgrade.
  const preference='ea:whisper-base-en:choice:v1';
  let mode='offline',worker,port,request=0,session,timeout;
  try{if(sessionStorage.getItem(preference)==='native')mode='native'}catch{}
  let state={phase:'loading'};
  const observers=new Set();
  function notify(){for(const fn of observers)fn()}
  function disconnect(){
    port?.postMessage({close:true});
    port?.close?.();
    worker?.terminate?.();
    port=worker=null;
    clearTimeout(timeout);
  }
  function failed(){
    disconnect();
    state={phase:'failed'};
    session?.fail('离线识别中断，请重试。');
    notify();
  }
  function start(shared=true,retry=false,single=false){
    disconnect();
    state={phase:'loading'};
    notify();
    const useShared=shared&&typeof SharedWorker==='function';
    try{
      const options={type:'module',name:retry?'whisper-'+Date.now():'whisper-tiny-en-q8'};
      const workerURL=new URL(url);
      if(single)workerURL.searchParams.set('single','1');
      worker=useShared?new SharedWorker(workerURL,options):new Worker(workerURL,options);
      port=worker.port||worker;
      const current=port;
      const watch=()=>{clearTimeout(timeout);timeout=setTimeout(failed,120000)};
      watch();
      worker.onerror=()=>{
        if(current!==port)return;
        if(useShared&&!state.total)start(false,retry,single);
        else failed();
      };
      port.onmessage=({data})=>{
        if(current!==port)return;
        if(data.phase==='single'&&!single){start(shared,retry,true);return}
        if(data.phase){
          state=data;
          clearTimeout(timeout);
          if(data.phase==='loading'||data.phase==='init')watch();
          notify();
        }else if(data.id===session?.id)session.result(data);
      };
      port.start?.();
    }catch{if(useShared)start(false,retry,single);else failed()}
  }
  function paint(container){
    if(!container)return;
    const {phase,loaded,total}=state;
    const progress=container.querySelector('progress');
    const retry=container.querySelector('button');
    const mb=n=>(n/1e6).toFixed(1);
    const percent=total?Math.floor(100*loaded/total):0;
    progress.hidden=phase!=='loading'||!total;
    progress.value=percent;
    retry.hidden=phase!=='failed';
    container.querySelector('span').textContent=phase==='ready'?'离线语音识别已就绪':
      phase==='failed'?'离线模型加载失败':phase==='init'?'正在初始化':
      total?'加载 '+percent+'% · '+mb(loaded)+' / '+mb(total)+' MB':'正在准备离线模型…';
  }
  const panel='<div class="modelStatus" style="font:12px/1.5 system-ui;color:#466481"><span></span> <progress max="100" aria-label="模型加载进度" style="width:76px" hidden></progress> <button type="button" hidden>重试</button></div>';
  function mount(container){
    container.innerHTML=panel;
    container.querySelector('button').onclick=()=>start(true,true);
    paint(container);
  }
  function choose(value){
    mode=value;
    try{sessionStorage.setItem(preference,value)}catch{}
    notify();
  }
  function create(){
    let context,stream,node,source,timer,ended=false,stopped=false;
    let samples=[],voiced=0,quiet=0,elapsed=0,peak=0;
    function release(){
      clearTimeout(timer);
      if(node){node.onaudioprocess=null;node.disconnect()}
      source?.disconnect();
      stream?.getTracks().forEach(t=>t.stop());
      context?.close().catch(()=>{});
      context=node=source=stream=null;
    }
    function abort(){
      if(ended)return;
      ended=true;
      release();
      samples=[];
      if(session===r)session=null;
    }
    function fail(reason,error='offline'){
      if(ended)return;
      abort();
      r.onerror({error,reason});
    }
    const silence=()=>fail('未检测到清晰朗读，请再试一次。','no-speech');
    const r={id:++request,abort,fail,
      result({error,text}){
        if(ended)return;
        if(error)return fail('离线识别失败，请重试。');
        if(!text)return silence();
        abort();
        r.onresult({results:[Object.assign([{transcript:text}],{isFinal:true})]});
        r.onend();
      },
      async stop(){
        if(ended||stopped)return;
        stopped=true;
        const rate=context.sampleRate;
        release();
        r.onprocessing?.();
        if(voiced<0.22||peak<0.018||!samples.length)return silence();
        try{
          const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
          const length=samples.length*samples[0].length;
          const renderer=new Offline(1,Math.ceil(length*16000/rate),16000);
          const buffer=renderer.createBuffer(1,length,rate);
          const pcm=buffer.getChannelData(0);
          samples.forEach((block,i)=>pcm.set(block,i*block.length));
          samples=[];
          const input=renderer.createBufferSource();
          input.buffer=buffer;
          input.connect(renderer.destination);
          input.start();
          const audio=(await renderer.startRendering()).getChannelData(0).slice();
          if(ended)return;
          timer=setTimeout(()=>fail('识别超时，请重试。'),90000);
          port.postMessage({id:r.id,samples:audio,voiced},[audio.buffer]);
        }catch{fail('无法处理本次录音，请重试。')}
      },
      async start(){
        session=r;
        try{
          const Audio=window.AudioContext||window.webkitAudioContext;
          context=new Audio();
          await context.resume();
          if(ended)return;
          const input=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,noiseSuppression:true,echoCancellation:true}});
          if(ended){input.getTracks().forEach(t=>t.stop());return}
          stream=input;
          if(context.state!=='running')await context.resume();
          if(ended)return;
          source=context.createMediaStreamSource(stream);
          node=context.createScriptProcessor(2048,1,1);
          node.onaudioprocess=e=>{
            if(stopped||ended)return;
            const block=e.inputBuffer.getChannelData(0).slice();
            samples.push(block);
            let power=0, crossings=0;
            for(let i=0;i<block.length;i++){
              power+=block[i]*block[i];
              if(i&&block[i]*block[i-1]<0)crossings++;
            }
            const rms=Math.sqrt(power/block.length), seconds=block.length/context.sampleRate;
            elapsed+=seconds;
            // Ignore very quiet frames, DC and broadband hiss before decoding.
            if(rms>0.008&&crossings>2&&crossings<block.length*0.29){
              voiced+=seconds;
              peak=Math.max(peak,rms);
              quiet=0;
            }else quiet+=seconds;
            if((voiced>=0.22&&quiet>1.3)||elapsed>=20)r.stop();
          };
          source.connect(node);
          node.connect(context.destination);
          timer=setTimeout(()=>r.stop(),22000);
          r.onstart();
        }catch(e){fail(e.name==='NotAllowedError'?'请允许麦克风访问。':'无法启动麦克风。',e.name)}
      }
    };
    return r;
  }
  addEventListener('pagehide',e=>{session?.abort();if(!e.persisted)disconnect()});
  setTimeout(start,0);
  return {create,choose,paint,mount,observe(fn){observers.add(fn);fn()},
    get mode(){return mode},get ready(){return mode==='native'||state.phase==='ready'}};
})();
