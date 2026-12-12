/* Shared static course-video configuration and production-only calibration UI. */
(() => {
  'use strict';
  const configUrl = new URL(document.currentScript.dataset.config, document.baseURI);
  const calibrating = new URLSearchParams(location.search).get('calibrate') === '1';
  const names = {'sentence-adventure': '句子冒险', 'full-text': '全文跟读'};
  let config, adapter, selectedModule, selectedId, drafts = {}, dirty = false;
  let token = 0, previewEnd = null, cancelPreviewEnd = () => {}, focusBefore, previousOverflow;
  const $ = id => document.getElementById(id);
  const ready = fetch(configUrl, {cache: 'no-store'}).then(r => {
    if (!r.ok) throw new Error('config');
    return r.json();
  }).then(data => {
    if (data.schemaVersion !== 1 || !data.courseId || !data.videos?.length || !data.clips?.length || !data.modules) throw new Error('config');
    config = data;
    // Course sentence data is canonical; clip text is an export/identity snapshot.
    const course=window.CourseDefinition;
    if(course?.courseId===config.courseId&&course.sentenceIds){
      const texts=new Map(course.sentenceIds.map((id,i)=>[id,course.sentences[i][0]]));
      config.clips=config.clips.map(clip=>({...clip,text:texts.get(clip.sentenceId)??clip.text}));
    }
    if (calibrating) for (const video of config.videos) {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey(video))) || {};
        for (const clip of config.clips.filter(c => c.videoId === video.videoId)) {
          const value = saved[clip.clipId];
          if (value && validTimes(value.start, value.end, video.duration) && value.status === 'calibrated') drafts[clip.clipId] = value;
        }
      } catch (_) {}
    }
    const legacy=window.CourseDefinition?.legacyCalibrationMigration;
    if(calibrating&&legacy&&window.CourseDefinition.courseId===config.courseId){
      const video=config.videos.find(v=>v.videoId===legacy.videoId&&v.sha256===legacy.videoSha256);
      if(video)try{
        const key=storageKey(video), marker=key+':migration:'+legacy.id;
        if(localStorage.getItem(marker)!=='1'){
          const old=JSON.parse(localStorage.getItem(legacy.storageKey)||'{}');
          const persisted=JSON.parse(localStorage.getItem(key)||'{}');
          legacy.fromClipIds.forEach((id,index)=>{
            const r=old['s'+index];
            if(!drafts[id]&&config.clips.some(c=>c.clipId===id)&&Array.isArray(r)&&validTimes(r[0],r[1],video.duration)){
              drafts[id]={start:r[0],end:r[1],status:'calibrated',updatedAt:new Date().toISOString()};
              persisted[id]=drafts[id];
            }
          });
          localStorage.setItem(key,JSON.stringify(persisted));
          localStorage.setItem(marker,'1');
        }
      }catch(_){}
    }
    return config;
  }).catch(() => null);

  function storageKey(video) { return `course-video-calibration:v1:${config.courseId}:${video.videoId}:${video.sha256}`; }
  function videoFor(clip) { return config.videos.find(v => v.videoId === clip.videoId); }
  function clipFor(module, index) { return config.clips.find(c => c.clipId === config.modules[module]?.[index]); }
  function effective(clip) { return calibrating && drafts[clip.clipId] ? {...clip, ...drafts[clip.clipId]} : clip; }
  function validTimes(start, end, duration) { return typeof start === 'number' && typeof end === 'number' && Number.isFinite(start) && Number.isFinite(end) && start >= 0 && end > start && end <= duration; }
  function range(module, index) {
    const clip = clipFor(module, index);
    if (!clip) throw new Error('Missing course clip');
    const value = effective(clip);
    return [value.start, value.end];
  }
  function setSource(video, module, index) {
    const clip = clipFor(module, index);
    const source = new URL(videoFor(clip).src, configUrl).href;
    if (video.src !== source) video.src = source;
    return range(module, index);
  }
  // Shared by production playback and calibration audition. timeupdate alone
  // can arrive about 250 ms late; compensate only 40 ms, preserving saved times.
  const endPauseLead = 0.04;
  function watchEnd(video, start, end, reached = () => {}) {
    const stopAt = Math.max(start, end - Math.min(endPauseLead, (end-start)/2));
    let frame, timer, cancelled = false;
    function cancel() {
      cancelled = true; cancelAnimationFrame(frame); clearInterval(timer);
      for (const type of ['timeupdate','pause','ended','emptied']) video.removeEventListener(type, type==='timeupdate'?check:onStop);
    }
    function onStop() {
      // Ignore queued pause events from a previous clip after a rapid replay.
      if (video.paused || video.ended) cancel();
    }
    function check() {
      if (cancelled || video.paused) return;
      if (video.currentTime >= stopAt) { cancel(); video.pause(); reached(); }
    }
    function tick() { check(); if (!cancelled) frame = requestAnimationFrame(tick); }
    video.addEventListener('timeupdate',check);
    for (const type of ['pause','ended','emptied']) video.addEventListener(type,onStop);
    timer = setInterval(check,20); tick();
    return cancel;
  }
  function stopPreview() {
    token++;
    previewEnd = null;
    cancelPreviewEnd();
    $('clipPreview')?.pause();
  }
  function message(text = '') { $('calMessage').textContent = text; }
  function currentClip() { return config.clips.find(c => c.clipId === selectedId); }
  function duration() {
    const actual = $('clipPreview').duration;
    return Number.isFinite(actual) ? Math.min(actual, videoFor(currentClip()).duration) : videoFor(currentClip()).duration;
  }
  function values() {
    return ['clipStart', 'clipFinish'].map(id => $(id).value.trim() === '' ? NaN : Number($(id).value));
  }
  function validate() {
    const [start, end] = values();
    if (!validTimes(start, end, duration())) {
      message(`请输入有效时间：0 ≤ 起点 < 终点 ≤ ${duration().toFixed(2)} 秒。`);
      return null;
    }
    return [start, end];
  }
  function changed() {
    stopPreview(); dirty = true; message('本题有未保存调整。');
    updateDuration();
  }
  function updateDuration() {
    const [start, end] = values();
    $('calDuration').textContent = Number.isFinite(start) && Number.isFinite(end) && end > start ? `片段时长：${(end-start).toFixed(2)} 秒` : '片段时长：—';
  }
  function status(clip) { return effective(clip).status === 'calibrated'; }
  function updateProgress() {
    const count = config.clips.filter(status).length;
    $('calProgress').textContent = `共 ${config.clips.length} 段 · 已校准 ${count} · 待校准 ${config.clips.length-count}`;
    const host = $('calNumbers'); host.replaceChildren();
    config.modules[selectedModule].forEach((id, i) => {
      const clip = config.clips.find(c => c.clipId === id), button = document.createElement('button');
      button.type = 'button'; button.textContent = String(i+1);
      button.className = id === selectedId ? 'calCurrent' : status(clip) ? 'calSaved' : 'calPending';
      button.setAttribute('aria-label', `第${i+1}题，${status(clip)?'已校准':'待校准'}${id===selectedId?'，当前':''}`);
      if (id === selectedId) button.setAttribute('aria-current', 'true');
      button.onclick = () => selectClip(selectedModule, i);
      host.append(button);
    });
    const index = config.modules[selectedModule].indexOf(selectedId);
    $('calPrevious').disabled = index === 0;
    $('calNext').disabled = index === config.modules[selectedModule].length-1;
  }
  async function metadata(video, current) {
    if (video.readyState >= 1) return current === token;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { clean(); reject(new Error('metadata')); }, 10000);
      const clean = () => { clearTimeout(timer); video.removeEventListener('loadedmetadata', loaded); video.removeEventListener('error', error); };
      const loaded = () => { clean(); resolve(current === token); };
      const error = () => { clean(); reject(new Error('video')); };
      video.addEventListener('loadedmetadata', loaded, {once: true}); video.addEventListener('error', error, {once: true});
    });
  }
  async function seek(video, time, current) {
    if (!await metadata(video, current) || current !== token) return false;
    if (Math.abs(video.currentTime-time)<.005 && !video.seeking) return true;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { clean(); reject(new Error('seek')); }, 10000);
      const clean = () => { clearTimeout(timer); video.removeEventListener('seeked', done); video.removeEventListener('error', error); };
      const done = () => { clean(); resolve(current === token); };
      const error = () => { clean(); reject(new Error('seek')); };
      video.addEventListener('seeked', done, {once: true}); video.addEventListener('error', error, {once: true});
      video.currentTime = time;
    });
  }
  function selectClip(module, index) {
    stopPreview(); adapter.stop();
    selectedModule = module; selectedId = config.modules[module][index];
    const clip = currentClip(), value = effective(clip), preview = $('clipPreview');
    $('calModule').value = module;
    $('calContext').textContent = `${config.courseName} · ${names[module] || module} · 第 ${index+1}/${config.modules[module].length} 题`;
    $('clipEnglish').textContent = clip.text;
    $('clipStart').value = Number.isFinite(value.start)?value.start.toFixed(2):''; $('clipFinish').value = Number.isFinite(value.end)?value.end.toFixed(2):'';
    $('clipStart').max = $('clipFinish').max = videoFor(clip).duration;
    const source = new URL(videoFor(clip).src, configUrl).href;
    if (preview.src !== source) preview.src = source;
    dirty = false; message(); updateDuration(); updateProgress();
    $('calExportArea').hidden = true;
    adapter.navigate(module, index);
    const current = token;
    seek(preview, Number.isFinite(value.start)?value.start:0, current).then(ok => { if (ok) $('calClock').textContent = preview.currentTime.toFixed(2); }).catch(() => { if (current===token) message('视频暂未就绪，请重新打开或重试。'); });
  }
  async function open() {
    if (!calibrating || !await ready) return;
    adapter.stop();
    const current = adapter.current();
    const module = config.modules[current.module] ? current.module : Object.keys(config.modules)[0];
    const index = Math.max(0, Math.min(current.index || 0, config.modules[module].length-1));
    focusBefore = document.activeElement; previousOverflow = document.body.style.overflow;
    $('clipModal').hidden = false; document.body.style.overflow = 'hidden';
    selectClip(module, index); $('calClose').focus();
  }
  function close() {
    stopPreview(); $('clipModal').hidden = true;
    document.body.style.overflow = previousOverflow || '';
    focusBefore?.focus();
  }
  async function audition() {
    const r = validate(); if (!r) return;
    adapter.stop(); stopPreview(); const current = token, video = $('clipPreview');
    message();
    try {
      if (!await seek(video, r[0], current) || current!==token || $('clipModal').hidden) return;
      previewEnd = r[1]; await video.play();
      if (current !== token) return;
      cancelPreviewEnd = watchEnd(video,r[0],r[1],()=>{previewEnd=null;});
    } catch (_) { if (current===token) message('请再次点击试听按钮播放。'); }
  }
  function save() {
    const r = validate(); if (!r) return;
    const clip = currentClip(), video = videoFor(clip);
    const value = {start:r[0], end:r[1], status:'calibrated', updatedAt:new Date().toISOString()};
    const saved = {};
    for (const c of config.clips.filter(c => c.videoId === video.videoId)) if (drafts[c.clipId]) saved[c.clipId] = drafts[c.clipId];
    saved[clip.clipId] = value;
    try { localStorage.setItem(storageKey(video), JSON.stringify(saved)); }
    catch (_) { message('草稿未能保存，请检查浏览器存储设置。'); return; }
    drafts[clip.clipId] = value; dirty = false;
    $('clipStart').value = r[0].toFixed(2); $('clipFinish').value = r[1].toFixed(2);
    updateProgress(); message('本题草稿已保存；正式生效需导出、导入公共配置并发布。');
  }
  function exportData() {
    return {
      schemaVersion:config.schemaVersion, courseId:config.courseId, courseName:config.courseName,
      videos:config.videos.map(v => ({...v})), modules:structuredClone(config.modules),
      clips:config.clips.map(c => {
        const value=effective(c);
        return {clipId:c.clipId, videoId:c.videoId, sentenceId:c.sentenceId, text:c.text, modules:[...c.modules], start:value.start, end:value.end, status:value.status, updatedAt:value.updatedAt};
      })
    };
  }
  function showExport() {
    $('calJSON').value = JSON.stringify(exportData(), null, 2);
    $('calExportArea').hidden = false;
    message(dirty ? '已导出全部已保存数据；当前未保存调整未包含。' : '已导出全部片段，包含待校准片段的公共设置。');
    return $('calJSON').value;
  }
  function download() {
    const text = showExport(), url = URL.createObjectURL(new Blob([text], {type:'application/json'}));
    const a = document.createElement('a'); a.href=url; a.download=`${config.courseId}-video-calibration.json`;
    document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 1000);
  }
  async function copy() {
    const text = showExport();
    try { await navigator.clipboard.writeText(text); message('JSON 已复制。'); }
    catch (_) {
      $('calJSON').focus(); $('calJSON').select();
      let copied=false; try { copied=document.execCommand('copy'); } catch (_) {}
      message(copied ? 'JSON 已复制。' : '请在下方文本框中选择并复制 JSON。');
    }
  }
  function attach(hooks) {
    adapter = hooks;
    if (!calibrating) return;
    const entry=$('courseCalibrationEntry'); entry.hidden=false; entry.onclick=open;
    const layer=document.createElement('div'); layer.id='clipModal'; layer.className='calibrationLayer'; layer.hidden=true;
    layer.innerHTML=`<section id="calPanel" role="dialog" aria-modal="true" aria-labelledby="calTitle" tabindex="-1">
      <div class="calHeading"><h2 id="calTitle">课程视频校准</h2><button id="calClose" type="button">关闭</button></div>
      <p id="calContext"></p><label>训练模块 <select id="calModule" aria-label="训练模块"></select></label>
      <p id="clipEnglish"></p><video id="clipPreview" controls playsinline preload="metadata" aria-label="原始课程视频"></video>
      <p>当前播放时间：<output id="calClock">0.00</output> 秒</p>
      <div class="calFields">${[['clipStart','起始'],['clipFinish','结束']].map(([id,label])=>`<div><label for="${id}">${label}秒数</label><input id="${id}" aria-label="${label}秒数" type="number" min="0" step="0.01" inputmode="decimal"><div class="calAdjust">${[-.5,-.1,.1,.5].map(d=>`<button type="button" data-input="${id}" data-delta="${d}" aria-label="${label}时间${d>0?'增加':'减少'}${Math.abs(d)}秒">${d>0?'+':'−'}${Math.abs(d).toFixed(1)}</button>`).join('')}</div><button type="button" data-position="${id}">将当前播放位置设为${label==='起始'?'起点':'终点'}</button></div>`).join('')}</div>
      <p id="calDuration"></p><p id="calMessage" role="status" aria-live="polite"></p>
      <div class="calActions"><button id="calAudition">试听当前片段</button><button id="calSave" class="calPrimary">保存本题</button><button id="calRestore">恢复原始设置</button></div>
      <div class="calActions"><button id="calPrevious">上一题</button><button id="calNext">下一题</button></div>
      <p id="calProgress"></p><div id="calNumbers"></div>
      <div class="calActions"><button id="calExport">导出课程校准数据</button><button id="calCopy">复制 JSON 数据</button></div>
      <div id="calExportArea" hidden><label for="calJSON">完整课程校准 JSON</label><textarea id="calJSON" readonly rows="8"></textarea></div>
    </section>`;
    document.body.append(layer);
    ready.then(value=>{
      if (!value) { entry.disabled=true;entry.textContent='课程视频配置暂不可用，请刷新';return; }
      for (const module of Object.keys(config.modules)) { const option=document.createElement('option');option.value=module;option.textContent=names[module]||module;$('calModule').append(option); }
    });
    $('calClose').onclick=close; $('calAudition').onclick=audition; $('calSave').onclick=save;
    $('calRestore').onclick=()=>{stopPreview();const clip=currentClip();$('clipStart').value=Number.isFinite(clip.start)?clip.start.toFixed(2):'';$('clipFinish').value=Number.isFinite(clip.end)?clip.end.toFixed(2):'';dirty=true;updateDuration();message('已恢复当前公共设置，点击保存本题后写入草稿。');};
    $('calModule').onchange=()=>selectClip($('calModule').value,0);
    $('calPrevious').onclick=()=>selectClip(selectedModule,config.modules[selectedModule].indexOf(selectedId)-1);
    $('calNext').onclick=()=>selectClip(selectedModule,config.modules[selectedModule].indexOf(selectedId)+1);
    $('calExport').onclick=download; $('calCopy').onclick=copy;
    layer.querySelectorAll('input').forEach(input=>{input.oninput=changed;input.onblur=()=>{if(input.value.trim()!==''&&Number.isFinite(Number(input.value)))input.value=Number(input.value).toFixed(2);};});
    layer.querySelectorAll('[data-delta]').forEach(button=>button.onclick=()=>{const input=$(button.dataset.input);input.value=Math.max(0,Math.min(Math.floor(duration()*100)/100,Number(input.value)+Number(button.dataset.delta))).toFixed(2);changed();});
    layer.querySelectorAll('[data-position]').forEach(button=>button.onclick=()=>{const input=$(button.dataset.position);input.value=$('clipPreview').currentTime.toFixed(2);changed();});
    $('clipPreview').addEventListener('timeupdate',()=>{const v=$('clipPreview');$('calClock').textContent=v.currentTime.toFixed(2);if(previewEnd!==null&&v.currentTime>=previewEnd){v.pause();previewEnd=null;}});
    document.addEventListener('keydown',event=>{
      if(layer.hidden)return;
      if(event.key==='Escape'){event.preventDefault();close();}
      if(event.key==='Tab'){
        const elements=[...layer.querySelectorAll('button:not(:disabled),input,select,textarea,video')].filter(e=>e.getClientRects().length);
        const first=elements[0],last=elements.at(-1);
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
        else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
      }
    });
  }
  window.CourseVideo={calibrating,ready,range,setSource,attach,open,stopPreview,watchEnd};
})();
