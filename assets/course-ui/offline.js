/* Audio goes from Web Audio to the local Vosk worker. */
window.OfflineSpeech=(()=>{
  const root=new URL('../offline/',document.currentScript.src);
  let runtime, model, loading;
  let listener, lastStatus, volatile=false;
  function initialize(){
    return new Promise((resolve,reject)=>{
      const candidate=new Vosk.Model(new URL('en-us-0.15-3bbf14cdab78',root).href,-1);
      let ready=false;
      const timeout=setTimeout(()=>fail('模型加载超时'),180000);
      function fail(reason){
        if(ready)return;
        clearTimeout(timeout);
        candidate.worker.terminate();
        reject(new Error(reason));
      }
      candidate.worker.addEventListener('error',fail,{once:true});
      candidate.on('error',e=>fail(e.error));
      candidate.on('progress',({phase,percent})=>{
        if(phase==='volatile')volatile=true;
        const label={cache:'正在读取离线缓存',cached:'已读取缓存',extract:'正在解压模型',
          init:'正在初始化离线模型',volatile:'缓存不可用，本页临时使用',
          download:'正在下载离线模型 '+percent+'%'}[phase];
        lastStatus=[label,percent];
        listener?.(...lastStatus);
      });
      candidate.on('load',e=>{
        clearTimeout(timeout);
        if(!e.result){fail('模型初始化失败');return}
        lastStatus=null;
        ready=true;
        resolve(candidate);
      });
    });
  }
  function load(status){
    listener=status;
    if(lastStatus)status(...lastStatus);
    if(!runtime)runtime=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL('vosk-0.0.8-progress.js',root);
      script.onload=resolve;
      script.onerror=()=>{runtime=null;reject(new Error('Vosk runtime unavailable'))};
      document.head.append(script);
    });
    if(!loading)loading=runtime.then(initialize)
      .then(value=>model=value).catch(error=>{lastStatus=loading=null;throw error});
    return loading;
  }
  function release(){
    if(model){model.terminate();model=loading=null}
  }
  function create(status){
    let stream,context,source,node,decoder,ended=false,stopping=false;
    function mute(){
      stream?.getTracks().forEach(track=>track.stop());
      if(node){node.onaudioprocess=null;node.disconnect()}
      source?.disconnect();
      context?.close().catch(()=>{});
      context=node=source=stream=null;
    }
    function abort(){
      if(ended)return;
      ended=true;
      if(listener===status)listener=null;
      mute();
      decoder?.remove();
    }
    const session={
      abort,
      stop(){
        if(ended||stopping)return;
        stopping=true;
        mute();
        decoder.retrieveFinalResult();
      },
      async start(){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio||!window.WebAssembly||!window.Worker||!navigator.mediaDevices?.getUserMedia){
          session.onerror({reason:'当前浏览器不支持本地离线识别。'});return;
        }
        let phase='模型加载';
        try{
          context=new Audio();
          const resume=context.resume();
          status('正在准备离线模型，请稍候……');
          const [engine]=await Promise.all([load(status),resume]);
          if(ended)return;
          phase='麦克风启动';
          status((volatile?'模型就绪（本页临时缓存）':'离线模型已就绪')+'，正在启动麦克风……');
          const input=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1},video:false});
          if(ended){input.getTracks().forEach(t=>t.stop());return}
          stream=input;
          if(context.state!=='running')await context.resume();
          if(ended)return;
          phase='离线识别';
          decoder=new engine.KaldiRecognizer(context.sampleRate);
          decoder.on('error',e=>{if(!ended)session.onerror({message:e.error,reason:'离线识别失败，请重试。'})});
          decoder.on('result',e=>{
            if(ended)return;
            const transcript=e.result.text.trim();
            if(!transcript&&!stopping)return;
            abort();
            if(!transcript){session.onerror({error:'no-speech'});return}
            session.onresult({results:[Object.assign([{transcript}],{isFinal:true})]});
            session.onend();
          });
          source=context.createMediaStreamSource(stream);
          node=context.createScriptProcessor(2048,1,1);
          node.onaudioprocess=e=>{
            if(ended||stopping)return;
            try{decoder.acceptWaveform(e.inputBuffer)}catch(error){session.onerror(error)}
          };
          source.connect(node);
          node.connect(context.destination);
          session.onstart();
        }catch(error){
          if(!ended)session.onerror({name:error.name,message:error.message,
            reason:error.name==='NotAllowedError'?undefined:phase+'失败，请重试。'});
        }
      }
    };
    return session;
  }
  addEventListener("pagehide",e=>{if(!e.persisted)release()});
  return {create,release};
})();
