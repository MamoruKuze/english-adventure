(() => {
  const $ = id => document.getElementById(id);
  const modal=$('voiceCheck'), read=$('checkRead'), example=$('checkExample');
  const target=example.querySelector('b').textContent, speech=CourseSpeech;
  const storage='adventure:voice-check:v1', unknown='未知', unavailable='不支持获取';
  let active, revision=0;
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
    $('checkSummary').textContent=data.pass?'检测通过，可以开始学习':'上次检测未通过，仍可进入课程';
    $('checkTime').textContent='上次检测 '+new Date(data.time).toLocaleString('zh-CN');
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
    read.disabled=example.disabled=false;
  }
  function close(){reset();modal.close()}
  $('checkOpen').onclick=()=>{reset();modal.showModal()};
  $('checkClose').onclick=close;
  modal.oncancel=reset;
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
    const score=text?speech.matchScore(target,text):null;
    const pass=!!text && score>=speech.threshold;
    const reason=pass?'✓ 检测通过':text?'朗读内容与测试短语不匹配。':
      problem||reasons[run.code]||'未获得最终识别结果，请再读一次。';
    const service=text?'已返回识别结果':run.code==='network'?'连接失败':
      run.code==='service-not-allowed'?'服务受限':!run.api?'未启动':unknown;
    const data={time:Date.now(),pass};
    summary(data);
    try{localStorage.setItem(storage,JSON.stringify(data))}catch{}
    $('checkPractice').hidden=true;
    $('checkResult').hidden=false;
    $('checkVerdict').classList.toggle('pass',pass);
    $('checkVerdict').textContent=reason;
    $('checkDone').textContent=pass?'完成检测':'重新检测';
    $('checkDone').onclick=pass?close:reset;
    const report={
      检测时间:new Date(data.time).toISOString(),网站版本:$('buildVersion').textContent,
      设备及系统:navigator.platform||unknown,浏览器及版本:navigator.userAgent||unknown,
      识别API:run.api||'不支持',识别语言:speech.lang,麦克风权限:unknown,
      语音服务:service,标准测试文本:target,原始识别文本:final.map(g=>g[0]?.transcript).join(' ')||unknown,
      候选及置信度:run.groups.length?run.groups:unknown,最佳候选:text||unknown,
      标准化文本:text?speech.contextualTokens(speech.norm(target),speech.norm(text)).join(' '):unknown,
      匹配得分:score===null?unknown:score+'%',通过标准:speech.threshold+'%',
      判定:pass?'通过':'未通过',说明:reason,原始错误代码:run.code||unknown,
      原始错误信息:run.message||unknown,耗时毫秒:elapsed
    };
    function display(){
      const rows={'浏览器识别接口':run.api?'支持':'不支持','麦克风权限':report.麦克风权限,
        '语音服务':service,'英语识别':text?(pass?'匹配':'不匹配'):'无最终结果','实际识别':text||'未获得'};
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
      try{active.recognizer.stop()}catch(e){active?.fail(e)}
      return;
    }
    PhraseAudio.stop();
    const run=active={id:++revision,start:performance.now(),api:speech.api(),groups:[]};
    if(!window.isSecureContext)return finish(run,'请使用 HTTPS 或本机 localhost 地址检测麦克风。');
    if(!run.api)return finish(run,'浏览器不支持语音识别，请更换浏览器。');
    example.disabled=read.disabled=true;
    $('checkStatus').textContent='正在启动麦克风……';
    run.fail=(e,reason)=>{
      if(active!==run)return;
      run.code=e?.error||e?.name;
      run.message=e?.message;
      finish(run,reason);
      try{run.recognizer?.abort()}catch{}
    };
    try{
      const r=run.recognizer=speech.create(run.api);
      r.onstart=()=>{
        if(active!==run)return;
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
      r.onerror=e=>run.fail(e);
      r.onend=()=>finish(run);
      run.timeout=setTimeout(()=>run.fail(null,'检测超时，请检查权限及语音服务后重试。'),30000);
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
