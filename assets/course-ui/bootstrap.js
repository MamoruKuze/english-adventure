/* One shared course shell and runtime; new courses provide data, not new pages. */
(() => {
  const root=new URL('./',document.currentScript.src);
  const revision=new URL(document.currentScript.src).searchParams.get('v');
  function resource(path,base=root){
    const url=new URL(path,base);
    if(revision)url.searchParams.set('v',revision);
    return url;
  }
  const configUrl=resource(document.currentScript.dataset.course,document.baseURI);
  function script(name, attributes={}) {
    return new Promise((resolve,reject)=>{
      const element=document.createElement('script');element.src=resource(name).href;
      for(const [key,value] of Object.entries(attributes))element.setAttribute(key,value);
      element.onload=resolve;element.onerror=reject;document.body.append(element);
    });
  }
  // Course-specific, one-time index migration; keep a verbatim recovery copy.
  function migrateProgress(course) {
    const migration=course.progressMigration;
    if(!migration)return;
    const key=course.courseId.toLowerCase()+'-adventure-v3';
    const original=localStorage.getItem(key);
    const saved=original===null?{done:{},weak:{}}:JSON.parse(original);
    if(saved._courseMigrations?.[migration.id])return;
    const destinations=new Map(migration.toSentenceIds.map((id,index)=>[id,index]));
    function remap(records={}) {
      const result={};
      for(const [oldKey,value] of Object.entries(records)) {
        const match=/^([12]):(\d+)$/.exec(oldKey);
        const id=match?migration.fromSentenceIds[Number(match[2])]:undefined;
        const newIndex=id===undefined?undefined:destinations.get(id);
        const newKey=newIndex===undefined?oldKey:`${match[1]}:${newIndex}`;
        if(Object.hasOwn(result,newKey)&&result[newKey]!==value)throw new Error('Progress migration collision');
        result[newKey]=value;
      }
      return result;
    }
    const next={...saved,done:remap(saved.done),weak:remap(saved.weak),_courseMigrations:{...saved._courseMigrations,[migration.id]:true}};
    const backup=key+':backup:'+migration.id;
    if(original!==null&&localStorage.getItem(backup)===null)localStorage.setItem(backup,original);
    localStorage.setItem(key,JSON.stringify(next));
  }
  window.CourseReady=(async()=>{
    const [response,shellResponse]=await Promise.all([fetch(configUrl,{cache:'no-store'}),fetch(resource('shell.html'),{cache:'no-cache'})]);
    if(!response.ok||!shellResponse.ok)throw new Error('Course unavailable');
    const [course,shell]=await Promise.all([response.json(),shellResponse.text()]);
    if(!course.courseId||!course.phrases?.length||!course.sentences?.length||!course.videoConfig)throw new Error('Invalid course');
    migrateProgress(course);
    window.CourseDefinition=course;
    document.title=`英语冒险岛 · ${course.courseId} ${course.version}`;
    document.body.innerHTML=shell;
    document.getElementById('courseFooter').textContent=`${course.courseId} ${course.version} · 识别分数仅供学习参考。语音识别可能由浏览器在线处理，请由家长同意后使用。`;
    await script('../video-calibration/tool.js',{'data-config':resource(course.videoConfig,configUrl).href});
    const videoConfig=await CourseVideo.ready;
    if(!videoConfig || videoConfig.courseId!==course.courseId || ['sentence-adventure','full-text'].some(module=>videoConfig.modules[module]?.length!==course.sentences.length))throw new Error('Course video references do not match');
    await script('course.js');
    document.fonts?.ready.then(()=>PhraseAudio.fitCard(document.querySelector('.phraseCard .phraseword')));
    return course;
  })().catch(()=>{
    document.body.innerHTML='<main><p role="status">课程暂未打开，请刷新后再试。</p></main>';
    return null;
  });
})();
