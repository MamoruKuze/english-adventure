/* Shared existing training runtime; course content is provided by CourseDefinition. */

const phrases=CourseDefinition.phrases;
const sentences=CourseDefinition.sentences;
const levels=[phrases,sentences,sentences],names=['短语拼图','句子冒险','全文闯关'],icons=['🧩','🚀','🏆'],rewards=[15,20,8],totalItems=levels.reduce((n,l)=>n+l.length,0);let saved={done:{},weak:{}};try{saved=JSON.parse(localStorage.getItem(CourseDefinition.courseId.toLowerCase()+'-adventure-v3'))||saved}catch{};let stage=-1,idx=0,picked=[],order=[],result=null,recording=false,busy=false,notice='',recognition=null,transcript='';const $=id=>document.getElementById(id),key=()=>stage+':'+idx,item=()=>levels[stage][idx],count=s=>levels[s].filter((_,i)=>saved.done[s+':'+i]).length,completed=()=>levels.reduce((n,_,s)=>n+count(s),0),coins=()=>levels.reduce((n,l,s)=>n+count(s)*rewards[s],0);const furniture=[{id:"rug",name:"小地毯",price:30},{id:"plant",name:"绿植",price:45},{id:"bed",name:"猫窝",price:60}];let petState={owned:[],spent:0};try{petState=JSON.parse(localStorage.getItem(CourseDefinition.courseId.toLowerCase()+'-pet-v1'))||petState}catch{};let streak=0,petTimer;function petSave(){try{localStorage.setItem(CourseDefinition.courseId.toLowerCase()+'-pet-v1',JSON.stringify(petState))}catch{}}function balance(){return Math.max(0,coins()-petState.spent)}function buy(id){let f=furniture.find(x=>x.id===id);if(!f||petState.owned.includes(id)||balance()<f.price)return;petState.owned.push(id);petState.spent+=f.price;petSave();$("petMessage").textContent="小猫有新家具啦！";render()}function petRender(){ $("stars").textContent="⭐ "+completed()+"/"+totalItems;for(const f of furniture)$(f.id).setAttribute("visibility",petState.owned.includes(f.id)?"visible":"hidden");$("petShop").innerHTML=furniture.map(f=>`<button onclick="buy('${f.id}')" ${petState.owned.includes(f.id)||balance()<f.price?"disabled":""}>${f.name} · ${petState.owned.includes(f.id)?"已拥有":f.price+" 金币"}</button>`).join("")}function petReact(ok,fresh){if(stage>=0){if(ok)LearningUI.celebrate(document.querySelector('.readStar'));return}clearTimeout(petTimer);let el=$("petScene");el.className="";void el.offsetWidth;if(ok&&fresh){streak++;el.className="jump";$("petMessage").textContent="喵！吃到一颗星星！";if(streak%3===0)petTimer=setTimeout(()=>{el.className="dance";$("petMessage").textContent="连续答对三题，小猫跳舞啦！"},850)}else if(ok){$("petMessage").textContent="读得真棒！";el.className="dance"}else{streak=0;el.className="retry";$("petMessage").textContent="喵～再试一次，我们一起加油！"}}function save(){try{localStorage.setItem(CourseDefinition.courseId.toLowerCase()+'-adventure-v3',JSON.stringify(saved))}catch{}}function resetItem(){clearTimeout(advanceTimer);firstPass=false;lineIndex=0;lineTexts=Array(sentences.length).fill('');picked=[];order=stage===0?item()[0].split(' ').map((w,i)=>({w,i})).sort(()=>Math.random()-.5):[];result=null;notice='';transcript='';render();if(!CourseVideo.calibrating){if(stage>0)playClip();else if(stage===0)PhraseAudio.playPhrase(item()[0])}}function openStage(s,i){if(recording||busy||flying)return;clearTimeout(advanceTimer);halt();stage=s;if(s>=0){idx=i??levels[s].findIndex((_,j)=>!saved.done[s+':'+j]);if(idx<0)idx=0;resetItem()}else render()}let cancelSeek=()=>{},clipEpoch=0,cancelClipEnd=()=>{};
const videoModule=()=>stage===2?'full-text':'sentence-adventure';
function range(){return CourseVideo.range(videoModule(),idx)}
function halt(){cancelClipEnd();PhraseAudio.stop();CourseVideo.stopPreview();clipEpoch++;cancelSeek();$('video').pause();try{speechSynthesis.cancel()}catch{}}
function cueClip(v,start,epoch){
  return new Promise((resolve,reject)=>{
    let waitingForSeek=false;
    const timer=setTimeout(fail,10000);
    function clean(){
      clearTimeout(timer);
      v.removeEventListener('loadedmetadata',seek);
      v.removeEventListener('seeked',onSeeked);
      v.removeEventListener('loadeddata',ready);
      v.removeEventListener('canplay',ready);
      v.removeEventListener('error',fail);
      cancelSeek=()=>{};
    }
    function fail(){clean();reject(v.error||new Error('视频定位失败'))}
    function onSeeked(){if(!v.seeking){waitingForSeek=false;ready()}}
    function ready(){
      if(waitingForSeek || v.seeking || v.readyState<2 || Math.abs(v.currentTime-start)>=.05)return;
      clean();resolve(epoch===clipEpoch);
    }
    function seek(){
      v.addEventListener('seeked',onSeeked);
      v.addEventListener('loadeddata',ready);
      v.addEventListener('canplay',ready);
      try{v.currentTime=start;waitingForSeek=v.seeking;ready()}catch(e){fail()}
    }
    cancelSeek=()=>{clean();resolve(false)};
    v.addEventListener('error',fail);
    if(v.readyState>=1)seek();
    else v.addEventListener('loadedmetadata',seek,{once:true});
  })
}
async function playClip(){
  if(stage<=0||recording||busy||CourseVideo.calibrating)return;
  halt();
  const v=$('video'),epoch=clipEpoch,hint=$('clipHint');
  hint.textContent='';
  try{
    if(!await CourseVideo.ready)throw new Error('config');
    if(epoch!==clipEpoch)return;
    const r=CourseVideo.setSource(v,videoModule(),idx);
    if(!r.every(Number.isFinite)){hint.textContent='本句视频片段待校准';return}
    if(!await cueClip(v,r[0],epoch)||epoch!==clipEpoch)return;
    cancelClipEnd=CourseVideo.watchEnd(v,r[0],r[1]);
    await v.play();
  }catch(e){
    if(epoch===clipEpoch){
      cancelClipEnd();
      hint.textContent=v.error?'视频加载失败，请刷新页面':'请点击视频中央播放按钮';
      $('clipPlay').hidden=false;
    }
  }
}
function sayWord(w){if(recording||busy)return;halt();PhraseAudio.playWord(w,w==='a'?'weak-article':undefined)}function resetProgress(){saved={done:{},weak:{}};petState={owned:[],spent:0};petSave();save();$('resetModal').close();render()}
let flying=false;function chooseWord(j,b){if(flying||recording||busy||picked.includes(j))return;let w=order[j].w;if(w!==item()[0].split(' ')[picked.length]){b.classList.remove('tilewrong');void b.offsetWidth;b.classList.add('tilewrong');setTimeout(()=>b.classList.remove('tilewrong'),450);return}flying=true;let k=key(),target=$('puzzleSlots').children[picked.length],a=b.getBoundingClientRect(),t=target.getBoundingClientRect(),c=b.cloneNode(true);c.className='flyword';Object.assign(c.style,{left:a.left+'px',top:a.top+'px',width:a.width+'px',height:a.height+'px',font:getComputedStyle(b).font});document.body.append(c);b.style.visibility='hidden';sayWord(w);LearningUI.celebrate(target);requestAnimationFrame(()=>requestAnimationFrame(()=>c.style.transform=`translate(${t.left+t.width/2-a.left-a.width/2}px,${t.top+t.height/2-a.top-a.height/2}px)`));setTimeout(()=>{c.remove();flying=false;if(stage===0&&key()===k){picked.push(j);render()}},340)}function speak(){if(recording||busy)return;if(stage===0){halt();PhraseAudio.playPhrase(item()[0]);return}$('video').pause();if(!window.speechSynthesis){notice='当前浏览器不支持示范音';render();return}speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(item()[0]);u.lang='en-US';u.rate=stage===0?.75:.8;speechSynthesis.speak(u)}
const {norm,contextualTokens,matchScore,bestCandidate}=CourseSpeech;
function score(t){return matchScore(item()[0],t)}
function wordFeedback(){if(stage<0)return;const nodes=[...document.querySelectorAll('.readtoken')], a=[], owners=[];nodes.forEach((n,i)=>norm(n.textContent).forEach(w=>{a.push(w);owners.push(i)}));let b=contextualTokens(a,norm(transcript)),m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i]);for(let j=0;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));let final=result!==null, i=m,j=n;if(!final){i=0;for(let k=1;k<=m;k++)if(d[k][n]<=d[i][n])i=k}let marks=Array(m).fill('');while(i||j){if(i&&j&&d[i][j]===d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)){marks[i-1]=a[i-1]===b[j-1]?'ok':'bad';i--;j--}else if(i&&d[i][j]===d[i-1][j]+1){marks[--i]='bad'}else{j--}}nodes.forEach((el,k)=>{let v=marks.filter((_,z)=>owners[z]===k);el.classList.toggle('readbad',v.includes('bad'));el.classList.toggle('readok',v.length>0&&v.every(x=>x==='ok'))})}function marked(s){return s.replace(/[A-Za-z]+(?:['’][A-Za-z]+)?[.!?,]?/g,w=>'<span class="readtoken"'+(stage===1?' role="button" tabindex="'+(recording||busy?'-1':'0')+'" aria-disabled="'+!!(recording||busy)+'"':'')+'>'+w+'</span>')}
// Delegate only sentence-word interactions; recognition continues using the same spans.
function sentenceWordTarget(event){return stage===1?event.target.closest('.word .readtoken'):null}
function playSentenceWord(token){if(!token||recording||busy||CourseVideo.calibrating)return;const word=token.textContent.replace(/[.!?,]+$/,'').replace(/’/g,"'");PhraseAudio.playWord(word,word==='a'?'weak-article':undefined)}
$('app').addEventListener('click',event=>{const token=sentenceWordTarget(event);if(token){event.preventDefault();playSentenceWord(token)}});
$('app').addEventListener('keydown',event=>{const token=sentenceWordTarget(event);if(token&&(event.key==='Enter'||event.key===' ')){event.preventDefault();playSentenceWord(token)}});
for(const type of ['contextmenu','selectstart','dragstart'])$('app').addEventListener(type,event=>{if(sentenceWordTarget(event))event.preventDefault()});
let firstPass=false, advanceTimer;
let attempt=0, lineIndex=0, lineTexts=Array(sentences.length).fill('');
function submitLines(){if(recording||busy||lineTexts.some(t=>!t))return;transcript=lineTexts.join(' ');finishScore();render()}
function finishScore(){result=score(transcript);if(result>=CourseSpeech.threshold){firstPass=!saved.done[key()];saved.done[key()]='auto';delete saved.weak[key()];petReact(true,firstPass)}else{saved.weak[key()]=true;petReact(false,false)}save()}
function selectLine(i){if(recording||busy)return;lineIndex=i;result=null;notice='';render()}
function updateReadingControls(){
  const choice=$('readingChoice'), panel=$('readingModel');
  if(!choice||!panel)return;
  choice.value=ReadingEngine.mode;
  choice.disabled=recording||busy||CourseVideo.calibrating;
  choice.onchange=()=>ReadingEngine.choose(choice.value);
  panel.hidden=choice.value!=='offline';
  if(!panel.firstChild)ReadingEngine.mount(panel);
  ReadingEngine.paint(panel);
  const button=document.querySelector('.readStar');
  if(button)button.disabled=button.dataset.locked==='true'||(!recording&&!ReadingEngine.ready);
}
ReadingEngine.observe(updateReadingControls);
function mic(){if(CourseVideo.calibrating)return;clearTimeout(advanceTimer);if(stage===0)PhraseAudio.stop();if(recording){stop();return}if(busy)return;const R=CourseSpeech.api();result=null;transcript='';notice='';if(!ReadingEngine.ready)return;
const offline=ReadingEngine.mode==='offline';
if(!offline&&!R){notice='当前浏览器不支持原生识别，请手动选择离线识别。';render();return}
const id=++attempt;let error='',finalText='',partial='',r;try{halt();
if(!offline)r=CourseSpeech.create(R);
else{
  r=ReadingEngine.create();
  r.onprocessing=()=>{if(id===attempt){recording=false;busy=true;render()}};
}
recognition=r;busy=true;render();r.onstart=()=>{if(id!==attempt)return;notice='';busy=false;recording=true;render()};r.onresult=e=>{if(id!==attempt)return;const expected=item()[0];const all=Array.from(e.results);finalText=bestCandidate(all.filter(x=>x.isFinal),expected);partial=bestCandidate(all.filter(x=>!x.isFinal),expected);transcript=bestCandidate(all,expected);wordFeedback()};r.onerror=e=>{
  if(id!==attempt)return;
  error=e.error;
  if(offline){
    ++attempt;
    r.abort();
    recognition=null;
    recording=busy=false;
    notice=e.reason||(error==='no-speech'?'没有听清，请再读一次。':'无法访问麦克风，请检查权限。');
    render();
  }
};r.onend=()=>{if(id!==attempt)return;++attempt;recognition=null;recording=false;busy=false;transcript=finalText.trim();if(transcript){
  finishScore();
  if(stage===2 && result>=CourseSpeech.threshold){
    const question=key(), completedAttempt=attempt;
    clearTimeout(advanceTimer);
    if(idx===sentences.length-1){
      if(sentences.every((_,i)=>saved.done['2:'+i])){
        render();
        showReadingVictory();
        return;
      }
    }else advanceTimer=setTimeout(()=>{
      if(stage===2 && key()===question && attempt===completedAttempt && result>=CourseSpeech.threshold)pass();
    },1000);
  }
}else{const messages={'no-speech':'没有听清，请再读一次。','aborted':'识别已中止，请重试。','network':'语音服务网络异常，请检查网络。','not-allowed':'请允许 Chrome 使用麦克风。','audio-capture':'无法访问麦克风。'};notice=messages[error]||'未获得识别结果，请再读一次。'}render()};r.start()}catch(e){recognition=null;recording=false;busy=false;notice='语音识别启动失败：'+e.name;render()}}
function stop(){if(!recording||!recognition)return;recording=false;busy=true;render();try{recognition.stop()}catch(e){busy=false;recognition=null;++attempt;notice='识别结束失败，请重试。';render()}}
function showReadingVictory(){
  if(document.getElementById('readingVictory'))return;
  const layer=document.createElement('div');
  layer.id='readingVictory';
  layer.setAttribute('role','dialog');
  layer.setAttribute('aria-modal','true');
  layer.setAttribute('aria-labelledby','victoryTitle');
  layer.innerHTML=`<div class="victoryCard">
    <button class="victoryClose" type="button" aria-label="关闭庆祝弹窗">×</button>
    <strong id="victoryTitle">闯关成功！</strong>
    <svg class="victoryPrize" aria-hidden="true" viewBox="0 0 160 130">
      <defs><linearGradient id="cupGold" x2=".3" y2="1"><stop stop-color="#fff65b"/><stop offset=".55" stop-color="#ffca00"/><stop offset="1" stop-color="#ff8d00"/></linearGradient></defs>
      <g stroke="#ffad00" stroke-width="4" fill="url(#cupGold)">
        <path d="M46 29C13-5 2 45 29 57L49 69M114 29C147-5 158 45 131 57L111 69" fill="none" stroke-width="11" stroke-linecap="round"/>
        <path d="M73 73Q78 94 61 99H99Q82 94 87 73Z"/>
        <path d="M40 11Q80 1 120 11Q119 82 80 83Q41 82 40 11Z"/>
      </g>
      <path d="M49 17Q57 13 74 13M49 25L50 35" stroke="white" stroke-width="5" stroke-linecap="round" fill="none"/>
      <path d="M80 22L87 36 103 38 91 50 94 66 80 58 66 66 69 50 57 38 73 36Z" fill="#fff580" stroke="#ffc42c" stroke-width="2"/>
      <path d="M47 100H113L117 122H43Z" fill="#ac4824"/>
      <rect x="39" y="118" width="82" height="9" rx="3" fill="#843619"/>
      <rect x="63" y="104" width="34" height="11" rx="3" fill="#ffda35"/>
    </svg>
    <b>太棒了！<br>你完成了全文朗读！</b>
  </div>`;
  const colors=['#ff557b','#16aceb','#70ce4a','#ff9400','#aa73ee'];
  for(let i=0;i<32;i++){
    const particle=document.createElement('i'),angle=i*Math.PI/16;
    particle.setAttribute('aria-hidden','true');
    particle.textContent=i%3?'▰':'★';
    particle.style.color=colors[i%colors.length];
    particle.style.setProperty('--dx',Math.cos(angle)*(36+i%4*4)+'%');
    particle.style.setProperty('--dy',Math.sin(angle)*(39+i%5*3)+'%');
    layer.firstElementChild.append(particle);
  }
  const main=document.querySelector('main');
  main.inert=true;
  document.body.append(layer);
  const close=layer.querySelector('.victoryClose');
  const timer=setTimeout(finish,3000);
  function finish(){
    if(!layer.isConnected)return;
    clearTimeout(timer);
    layer.remove();
    main.inert=false;
    pass();
  }
  close.addEventListener('click',finish);
  close.focus({preventScroll:true});
}
function pass(){if(CourseVideo.calibrating)return;if(recording||busy||!saved.done[key()])return;let next=idx+1<levels[stage].length?idx+1:-1;if(next<0){if(!levels[stage].every((_,j)=>saved.done[stage+':'+j]))return;halt();stage=-2;render()}else{idx=next;resetItem()}}
function render(){ document.body.classList.toggle("play",stage>=0);document.body.classList.toggle("calibrating",CourseVideo.calibrating);document.body.classList.toggle("phrase",stage===0);document.body.classList.toggle("sentence",stage===1);document.body.classList.toggle("fulltext",stage===2);$('pet').before($('lessonHeader'));$('mediaOverview').hidden=stage<=0;$('fullTextOverview').replaceChildren();$('fullTextOverview').hidden=stage!==2; $('coins').textContent='🪙 '+balance();petRender();let a=$('app');$('videoDock').hidden=stage<=0;$('lessonHeader').innerHTML=stage<0?'':`<div class="row navrow"><button class="homeNav" aria-label="返回学习地图" onclick="openStage(-1)" ${recording||busy?'disabled':''}>${LearningUI.home}</button><b class="lessonTitle">${names[stage]} <span class="lessonFraction">${idx+1}/${levels[stage].length}</span></b><b class="starBalance">⭐ ${completed()}</b></div>${LearningUI.progress(levels[stage].length,idx,levels[stage].map((_,j)=>!!saved.done[stage+':'+j]))}`;if(stage===-1||stage===-2){let all=levels.every((l,s)=>count(s)===l.length);a.innerHTML=`<h1>${all?'🏆 朗读小达人！':stage===-2?'🎉 本关完成！':'周末英语挑战'}</h1><p>从短语到整篇课文，一步一步收集金币！</p><div class="panel"><div class="row"><b>冒险进度</b><b>${completed()}/${totalItems}</b></div><progress max="${totalItems}" value="${completed()}"></progress><small>待强化：${Object.keys(saved.weak).length} 项</small></div>`+levels.map((l,s)=>`<button class="stage" onclick="openStage(${s})"><span class="emoji">${icons[s]}</span><span style="flex:1"><small>LEVEL 0${s+1}</small><h2>${names[s]}</h2><small>${count(s)}/${l.length} 已完成</small></span><b>${count(s)===l.length?'✓':'→'}</b></button>`).join('')+`<details><summary>家长查看学习记录</summary>${levels.map((l,s)=>'<p><b>'+names[s]+'</b><br>'+l.map((x,i)=>(saved.done[s+':'+i]?'✓ ':saved.weak[s+':'+i]?'↻ ':'○ ')+x[0]).join(' · ')+'</p>').join('')}<button onclick="$('resetModal').showModal()">重置进度</button></details>`;return}let x=item(),puzzle=stage===0,correct=!puzzle||picked.map(i=>order[i].w).join(' ')===x[0];a.innerHTML=`<div class="panel center">${puzzle?'<div class="phraseCard">':''}<div class="word ${puzzle?'phraseword':''}">${marked(x[0])}</div>${puzzle?`<button class="phraseListen" onclick="speak()" ${recording||busy?'disabled':''} aria-label="播放完整短语">${LearningUI.speaker}</button></div>`:''}<div class="phrase-translation">${x[1]}</div>${puzzle?`<div class="tiles slot" id="puzzleSlots">${x[0].split(' ').map((w,j)=>j<picked.length?`<button onclick="sayWord(order[picked[${j}]].w)" ${recording||busy?'disabled':''}>${order[picked[j]].w}</button>`:`<span class="placeholder" style="width:${Math.max(28,w.length*10)}px"></span>`).join('')}</div><div class="tiles candidateWords ${correct?'puzzleComplete':''}">${order.map((o,j)=>`<button class="${picked.includes(j)?'tileused':''}" onclick="chooseWord(${j},this)" ${picked.includes(j)||recording||busy?'disabled':''}>${o.w}</button>`).join('')}</div>${correct?'<div class="puzzleCompleteNotice">⭐ 拼对啦！现在读出来。</div>':picked.length===order.length?'再调整一下顺序吧！':''}`:''}<div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:4px 8px"><select aria-label="识别方式" id="readingChoice" style="font:12px system-ui;color:#315887;border:1px solid #c9def4;border-radius:8px;padding:3px"><option value="offline">Whisper Tiny.en 离线</option><option value="native">浏览器原生在线</option></select><div id="readingModel"></div></div><div class="row readbar"  style="justify-content:center;margin-top:8px"><button class="readStar ${recording?'active':''}" aria-label="${recording?'读完了':'我来读'}" onclick="mic()" data-locked="${!correct||busy||CourseVideo.calibrating}" ${!correct||busy||CourseVideo.calibrating?'disabled':''}>${LearningUI.readButton(recording)}</button></div>${recording?'<p class="status">● 正在识别，请大声朗读</p>':busy?'<p>正在等待语音识别…</p>':''}${notice?'<p class="status">'+notice+'</p>':''}${result!==null?`<div class="reward ${result<CourseSpeech.threshold?'bad':''}"><h2>${result}% ${result>=CourseSpeech.threshold?'⭐⭐⭐':'再试一次'}</h2><p>${result>=CourseSpeech.threshold?(firstPass?'太棒啦！获得 '+rewards[stage]+' 枚金币（首次答对）':'太棒啦！答对了！'):'再试一次，你可以的！'}</p></div>`:''}</div>${stage===2?`<div class="fullList">${sentences.map((y,j)=>`<button class="${j===idx?'current':''} ${saved.done['2:'+j]?'done':''}" onclick="openStage(2,${j})" ${recording||busy?'disabled':''}><span class="lineIndex">${saved.done['2:'+j]?'✓':j+1}</span><span>${y[0]}</span></button>`).join('')}</div>`:''}<div class="row navrow"><button onclick="openStage(stage,idx-1)" ${idx===0||recording||busy?'disabled':''}>‹ 上一题</button><button onclick="${idx===levels[stage].length-1?'pass()':'openStage(stage,idx+1)'}" ${recording||busy||(stage===2&&!saved.done[key()])||(idx===levels[stage].length-1&&!levels[stage].every((_,j)=>saved.done[stage+':'+j]))?'disabled':''}>${idx===levels[stage].length-1?'完成本关 ✓':'下一题 ›'}</button></div><div class="tiles tasknav">${levels[stage].map((_,j)=>`<button class="${j===idx?'current':saved.done[stage+':'+j]?'done':''}" onclick="openStage(${stage},${j})" ${recording||busy?'disabled':''}>${j+1}</button>`).join('')}</div>`;if(stage===2){const heading=document.createElement('b');heading.className='overviewTitle';heading.textContent='📖 全文朗读进度';$('fullTextOverview').append(heading,a.querySelector('.fullList'))}updateReadingControls();wordFeedback();if(puzzle)PhraseAudio.fitCard(document.querySelector('.phraseCard .phraseword'))}
if(!saved.perLine){saved.perLine=true;save();}const vid=$('video');CourseVideo.attach({stop:halt,current:()=>({module:stage>0?videoModule():null,index:idx}),navigate:(module,index)=>openStage(module==='full-text'?2:1,index)});CourseVideo.ready.then(config=>{if(config&&!vid.src)CourseVideo.setSource(vid,'sentence-adventure',0);else if(!config)$('clipHint').textContent='课程视频配置暂不可用，请刷新'});vid.addEventListener('playing',()=>{$('clipPlay').hidden=true});vid.addEventListener('pause',()=>{$('clipPlay').hidden=false});vid.addEventListener('error',()=>{$('clipHint').textContent='视频加载失败，请刷新页面';$('clipPlay').hidden=false});vid.addEventListener('click',()=>{if(vid.paused)playClip();else halt()});render();
