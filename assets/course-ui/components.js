/* Reusable presentation components. No scoring, recognition, storage, or audio logic. */
(() => {
  const star = `<svg class="readButtonStar" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6 63 32 92 36 71 57 76 88 50 74 24 88 29 57 8 36 37 32Z" fill="#ffdf56" stroke="#efa92b" stroke-width="5" stroke-linejoin="round"/><path d="m31 34 10-3 9-17" fill="none" stroke="#fff6ab" stroke-width="5" stroke-linecap="round"/><circle cx="39" cy="48" r="3.5" fill="#875322"/><circle cx="61" cy="48" r="3.5" fill="#875322"/><path d="M43 58q7 8 14 0" fill="none" stroke="#875322" stroke-width="3" stroke-linecap="round"/><ellipse cx="31" cy="56" rx="6" ry="3" fill="#f4ac72"/><ellipse cx="69" cy="56" rx="6" ry="3" fill="#f4ac72"/></svg>`;
  const microphone = `<svg viewBox="0 0 44 52" aria-hidden="true"><defs><linearGradient id="learning-mic-red" x2="0" y2="1"><stop stop-color="#ff9ba2"/><stop offset=".45" stop-color="#fb5a70"/><stop offset="1" stop-color="#e73258"/></linearGradient></defs><g transform="rotate(13 22 26)"><rect x="12" y="3" width="20" height="29" rx="10" fill="url(#learning-mic-red)" stroke="white" stroke-width="3"/><path d="M17 9q5-5 10 0" fill="none" stroke="#ffd3d4" stroke-width="4" stroke-linecap="round"/><path d="M6 23v2a16 16 0 0 0 32 0v-2M22 42v7m-8 0h16" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/></g></svg>`;
  const speaker = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m15 6-8 6H3v8h4l8 6Z" fill="white" stroke="white" stroke-linejoin="round"/><path d="M21 10q6 6 0 12m5-17q11 11 0 22" fill="none" stroke="white" stroke-width="3" stroke-linecap="round"/></svg>`;
  function readButton(recording) {
    return `${star}<span class="readButtonMic">${recording?'<span class="recordStop"></span>':microphone}</span><span class="readButtonLabel">${recording?'读完了':'我来读'}</span>`;
  }
  function celebrate(target) {
    if (!target) return;
    const rect = target.getBoundingClientRect(), host = document.createElement('div');
    host.className='wordStars';host.setAttribute('aria-hidden','true');
    host.style.left=(rect.left+rect.width/2)+'px';host.style.top=(rect.top+rect.height/2)+'px';
    [-2,-1,0,1,2].forEach((n,i)=>{const s=document.createElement('span');s.textContent='★';s.style.setProperty('--x',`${n*30}px`);s.style.setProperty('--y',`${-50-Math.abs(n)*10}px`);s.style.setProperty('--r',`${n*25}deg`);s.style.animationDelay=`${i*22}ms`;host.append(s);});
    document.body.append(host);setTimeout(()=>host.remove(),800);
  }
  function progress(total,current,done) {
    return `<div class="stepProgress" role="progressbar" aria-label="本关学习进度" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done.filter(Boolean).length}">${done.map((yes,i)=>`<span class="${yes?'stepDone':i===current?'stepCurrent':'stepPending'}" aria-hidden="true">${yes?'✓':''}</span>`).join('')}</div>`;
  }
  const home=`<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m3 15 13-12 13 12h-4v13h-7v-9h-5v9H7V15Z" fill="#3d91ec" stroke="#3d91ec" stroke-width="2" stroke-linejoin="round"/></svg>`;
  window.LearningUI={star,readButton,speaker,celebrate,progress,home};
  document.fonts?.addEventListener('loadingdone',()=>window.PhraseAudio?.fitCard(document.querySelector('.phraseCard .phraseword')));
  document.fonts?.ready.then(()=>window.PhraseAudio?.fitCard(document.querySelector('.phraseCard .phraseword')));
})();
