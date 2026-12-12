(() => {
  const $ = id => document.getElementById(id);
  const modal=$('voiceCheck'), read=$('checkRead'), example=$('checkExample');
  const target=example.querySelector('b').textContent, speech=CourseSpeech;
  const storage='adventure:voice-check:v1', unknown='未知', unavailable='不支持获取';
  let active, revision=0;
  const engine=$('engine');
  ReadingEngine.mount($('modelHome'));
  ReadingEngine.mount($('offlineHint'));
  function syncEngine(){
    engine.value=ReadingEngine.mode;
    $('offlineHint').hidden=engine.value!=='offline';
    ReadingEngine.paint($('modelHome'));
    ReadingEngine.paint($('offlineHint'));
    if(!active)read.disabled=!ReadingEngine.ready;
    const info=ReadingEngine.diagnostics();
    if(!$('checkPractice').hidden&&!active){
      if(engine.value==='offline'&&info.初始化状态==='failed'){
        $('checkPractice').append($('checkDetails'));
        $('checkReport').value=JSON.stringify({
          检测时间:new Date().toISOString(),网站版本:$('buildVersion').textContent,
          浏览器及版本:navigator.userAgent,识别API:'Whisper Tiny.en ONNX Q8',
          ...info,纯推理耗时毫秒:'未执行',原始错误信息:info.加载及回退错误.join(' / ')||unknown
        },null,2);
      }else if($('checkDetails').parentElement===$('checkPractice')){
        $('checkDetails').open=false;
        $('checkResult').append($('checkDetails'));
      }
    }
  }
  ReadingEngine.observe(syncEngine);
  engine.onchange=()=>{
    ReadingEngine.choose(engine.value);
    $('checkStatus').textContent='';
  };
  const reasons={
    network:'语音服务网络异常或服务连接中断，请稍后重试。',
    'not-allowed':'语音输入被阻止，请检查网站和系统的麦克风权限。',
    'service-not-allowed':'浏览器限制了语音识别服务。',
    'audio-capture':'无法采集声音，请检查麦克风是否可用或被占用。',
    'no-speech':'未检测到声音，请靠近麦克风再读一次。',
    'language-not-supported':'当前识别服务不支持美式英语。',
    aborted:'语音识别已中止。',
    NotAllowedError:'权限受限，请检查浏览器麦克风设置。',
    SecurityError:'浏览器安全策略阻止了语音输入。'
  };
  function summary(data){
    if(typeof data?.pass!=='boolean'||!Number.isFinite(data.time))return;
    $('checkOpen').textContent='重新检测';
    $('checkSummary').classList.toggle('pass',data.pass);
    $('checkSummary').textContent=data.pass?(data.offline?'离线检测通过，可以开始学习':'检测通过，可以开始学习'):'上次检测未通过，仍可进入课程';
    $('checkTime').textContent=(data.offline?'离线 · ':'')+'上次检测 '+new Date(data.time).toLocaleString('zh-CN');
  }
  try{summary(JSON.parse(localStorage.getItem(storage)))}catch{}
  function cancel(){
    revision++;
    const run=active;
    active=null;
    PhraseAudio.stop();
    if(run){
      clearTimeout(run.timeout);
      try{run.recognizer?.abort()}catch{}
    }
  }
  function reset(){
    cancel();
    $('checkPractice').hidden=false;
    $('checkResult').hidden=true;
    $('checkDetails').open=false;
    $('checkReport').value='';
    $('checkRows').replaceChildren();
    $('copyStatus').textContent='';
    $('checkStatus').textContent='';
    $('checkStatus').classList.remove('live');
    read.textContent='我来读';
    engine.disabled=example.disabled=false;
    syncEngine();
  }
  function close(){reset();modal.close()}
  $('checkOpen').onclick=()=>{reset();modal.showModal()};
  $('checkClose').onclick=close;
  modal.oncancel=()=>{reset()};
  window.addEventListener('pagehide',close);
  example.onclick=async()=>{
    const id=++revision;
    const played=await PhraseAudio.playPhrase(target);
    if(id===revision&&!played)$('checkStatus').textContent='示范音暂时无法播放，仍可检测。';
  };
  async function permission(){
    if(!navigator.permissions?.query)return unavailable;
    try{
      const state=(await navigator.permissions.query({name:'microphone'})).state;
      return {granted:'已允许',denied:'已拒绝',prompt:'尚需询问'}[state]||unknown;
    }catch{return unavailable}
  }
  function finish(run,problem=''){
    if(active!==run)return;
    active=null;
    clearTimeout(run.timeout);
    const elapsed=Math.round(performance.now()-run.start);
    const final=run.groups.filter(g=>g.final).map(g=>g.options);
    const text=speech.bestCandidate(final,target);
    const interim=run.groups.filter(g=>!g.final).map(g=>g.options);
    const temporary=speech.bestCandidate(interim,target);
    const shown=text||temporary;
    const interimOnly=!text && !!temporary;
    const score=text?speech.matchScore(target,text):null;
    const pass=!!text && score>=speech.threshold;
    const reason=pass?'✓ 检测通过':text?'朗读内容与测试短语不匹配。':
      problem||reasons[run.code]||(interimOnly?'只收到临时结果，未评分。请再读一次，读完后稍等片刻。':'未获得最终识别结果，请再读一次。');
    const service=run.offline?(text?'本机已识别':run.code?'本机识别未完成':'本机处理，无需联网识别'):text?'已返回识别结果':run.code==='network'?'连接失败':
      run.code==='service-not-allowed'?'服务受限':!run.api?'未启动':interimOnly?'仅返回临时结果':unknown;
    const data={time:Date.now(),pass,offline:run.offline};
    summary(data);
    try{localStorage.setItem(storage,JSON.stringify(data))}catch{}
    $('checkResult').append($('checkDetails'));
    $('checkPractice').hidden=true;
    $('checkResult').hidden=false;
    $('checkVerdict').classList.toggle('pass',pass);
    $('checkVerdict').textContent=reason;
    $('checkDone').textContent=pass?'完成检测':'重新检测';
    $('checkDone').onclick=pass?close:reset;
    const report={
      识别方式:run.offline?'本地离线识别':'浏览器原生识别',检测时间:new Date(data.time).toISOString(),网站版本:$('buildVersion').textContent,
      设备及系统:navigator.platform||unknown,浏览器及版本:navigator.userAgent||unknown,
      识别API:run.api||'不支持',识别语言:speech.lang,麦克风权限:unknown,
      语音服务:service,标准测试文本:target,原始识别文本:(interimOnly?interim:final).map(g=>g[0]?.transcript).join(' ')||unknown,
      文本类型:text?'最终':interimOnly?'临时，未参与评分':'无结果',结束方式:run.stopRequested?'点击读完了后结束':'未手动停止',
      候选及置信度:run.groups.length?run.groups:unknown,最佳候选:shown||unknown,
      标准化文本:shown?speech.contextualTokens(speech.norm(target),speech.norm(shown)).join(' '):unknown,
      匹配得分:score===null?'未评分':score+'%',通过标准:speech.threshold+'%',
      判定:pass?'通过':'未通过',说明:reason,原始错误代码:run.code||unknown,
      ...(run.offline?{...ReadingEngine.diagnostics(),纯推理耗时毫秒:'未完成',...run.recognizer?.metrics}:{}),
      原始错误信息:run.message||(run.offline?ReadingEngine.diagnostics().加载及回退错误.slice(-1)[0]:null)||unknown,耗时毫秒:elapsed
    };
    function display(){
      const rows={'识别方式':run.offline?'本地离线':'浏览器原生','浏览器识别接口':speech.api()?'支持':'不支持','麦克风权限':report.麦克风权限,
        '语音服务':service,'英语识别':text?(pass?'匹配':'不匹配'):'无最终结果',[interimOnly?'临时识别':'实际识别']:shown||'未获得'};
      $('checkRows').replaceChildren();
      for(const [label,value] of Object.entries(rows)){
        const dt=document.createElement('dt'),dd=document.createElement('dd');
        dt.textContent=label;dd.textContent=value;$('checkRows').append(dt,dd);
      }
      $('checkReport').value=JSON.stringify(report,null,2);
    }
    display();
    permission().then(value=>{
      if(run.id!==revision)return;
      report.麦克风权限=value;
      display();
    });
  }
  read.onclick=()=>{
    if(active){
      read.disabled=true;
      $('checkStatus').classList.remove('live');
      $('checkStatus').textContent='正在识别……';
      active.stopRequested=true;
      try{active.recognizer.stop()}catch(e){active?.fail(e)}
      return;
    }
    PhraseAudio.stop();
    if(!ReadingEngine.ready)return;
    const offline=engine.value==='offline';
    const run=active={id:++revision,start:performance.now(),offline,api:offline?'Whisper Tiny.en ONNX Q8':speech.api(),groups:[]};
    if(!window.isSecureContext)return finish(run,'请使用 HTTPS 或本机 localhost 地址检测麦克风。');
    if(!run.api)return finish(run,'浏览器不支持语音识别，请更换浏览器。');
    engine.disabled=example.disabled=read.disabled=true;
    $('checkStatus').textContent='正在启动麦克风……';
    run.fail=(e,reason)=>{
      if(active!==run)return;
      run.code=e?.error||e?.name;
      run.message=e?.message;
      finish(run,reason);
      try{run.recognizer?.abort()}catch{}
    };
    try{
      let r;
      if(!offline){
        r=speech.create(run.api);
        r.onerror=e=>run.fail(e);
      }else{
        r=ReadingEngine.create();
        r.onprocessing=()=>{
          if(active!==run)return;
          clearTimeout(run.timeout);
          read.disabled=true;
          $('checkStatus').classList.remove('live');
          $('checkStatus').textContent='正在本机识别……';
        };
        r.onerror=e=>run.fail(e,e.reason);
      }
      run.recognizer=r;
      r.onstart=()=>{
        if(active!==run)return;
        if(offline){
          clearTimeout(run.timeout);
          run.timeout=setTimeout(()=>run.fail(null,'朗读超时，请重新检测。'),30000);
        }
        read.disabled=false;
        read.textContent='读完了';
        $('checkStatus').textContent='正在聆听……';
        $('checkStatus').classList.add('live');
      };
      r.onresult=e=>{
        if(active!==run)return;
        run.groups=Array.from(e.results,g=>({final:g.isFinal,options:Array.from(g,o=>({
          transcript:o.transcript,confidence:Number.isFinite(o.confidence)?o.confidence:unavailable
        }))}));
      };
      r.onend=()=>finish(run);
      run.timeout=setTimeout(()=>run.fail(null,'检测超时，请检查权限及语音服务后重试。'),offline?180000:30000);
      r.start();
    }catch(e){run.fail(e)}
  };
  $('checkCopy').onclick=async()=>{
    const report=$('checkReport');
    try{
      await navigator.clipboard.writeText(report.value);
      $('copyStatus').textContent='已复制诊断报告';
    }catch{
      report.focus();report.select();
      $('copyStatus').textContent='请手动复制已选中的报告。';
    }
  };
})();
