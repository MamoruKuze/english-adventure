window.CourseSpeech = (() => {
  const lang='en-US', threshold=80;
  function api(){
    return window.SpeechRecognition ? 'SpeechRecognition' :
      window.webkitSpeechRecognition ? 'webkitSpeechRecognition' : null;
  }
  function create(name){
    const r=new window[name]();
    r.lang=lang;
    r.continuous=false;
    r.interimResults=true;
    r.maxAlternatives=5;
    return r;
  }
function norm(s){return s.toLowerCase().replace(/it[’']s/g,'it is').replace(/[^a-z ]/g,' ').trim().split(/\s+/).filter(Boolean)}function contextualTokens(a,b){let out=[];for(let j=0;j<b.length;j++){let w=b[j],next=b[j+1];let pair=a.some((x,i)=>x==='red'&&a[i+1]==='toy');if(pair&&(w==='redtoy'||w==='retoy')){out.push('red','toy')}else if(pair&&w==='re'&&next==='toy'){out.push('red')}else{out.push(w)}}return out}
function matchScore(expected,t){let a=norm(expected),b=contextualTokens(a,norm(t)),d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return Math.max(0,Math.round(100*(1-d[a.length][b.length]/a.length)))}
function bestCandidate(results,expected){let paths=[{text:"",rank:0}];for(let i=0;i<results.length;i++){let r=results[i];paths=paths.flatMap(p=>Array.from({length:Math.min(r.length,5)},(_,j)=>({text:(p.text+" "+r[j].transcript).trim(),rank:p.rank+j}))).sort((a,b)=>matchScore(expected,b.text)-matchScore(expected,a.text)||a.rank-b.rank).slice(0,20)}return paths[0]?.text||""}

  const scriptURL=document.currentScript.src;
  function createOffline(status){
    let cancelled=false, context, session;
    const handle={
      abort(){
        cancelled=true;
        if(session)session.abort();
        else context?.close().catch(()=>{});
      },
      stop(){session?.stop()},
      async start(){
        try{
          const Audio=window.AudioContext||window.webkitAudioContext;
          if(!Audio)throw new Error('Web Audio unavailable');
          // Resume during the user gesture, before fetching the adapter.
          context=new Audio();
          status('正在加载离线识别组件……');
          const url=new URL('offline.js',scriptURL);
          url.search=new URL(scriptURL).search;
          const [adapter]=await Promise.all([import(url.href),context.resume()]);
          if(cancelled)return;
          session=adapter.create(status,context);
          for(const key of ['onstart','onresult','onerror','onend'])session[key]=handle[key];
          await session.start();
        }catch(e){
          if(!cancelled)handle.onerror({message:e.message,reason:'离线识别组件启动失败，请重试。'});
        }
      }
    };
    return handle;
  }
  return {lang,threshold,api,create,createOffline,norm,contextualTokens,matchScore,bestCandidate};
})();
