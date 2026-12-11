/* Shared phrase MP3 player. One audio element, one timer, no speech synthesis. */
(() => {
  const root = new URL('../audio/jenny-en-us/', document.currentScript.src);
  const audio = new Audio();
  audio.preload = 'auto';
  let manifest, generation = 0, timer;
  const ready = fetch(new URL('manifest.json', root))
    .then(response => { if (!response.ok) throw new Error('Audio library unavailable'); return response.json(); })
    .then(data => { manifest = data; return data; })
    .catch(() => null);

  function stop() {
    clearTimeout(timer);
    generation++;
    audio.pause();
    try { audio.currentTime = 0; } catch (_) {}
  }

  function source(kind, text, context) {
    if (!manifest) return null;
    const entry = manifest[kind][text];
    const id = kind === 'phrases' ? entry : entry?.contexts?.[context] || entry?.default;
    const file = manifest.clips[id]?.file;
    return file ? new URL(file, root).href : null;
  }

  function play(kind, text, context) {
    stop();
    const current = generation;
    function start() {
      if (current !== generation) return Promise.resolve(false);
      const url = source(kind, text, context);
      if (!url) return Promise.resolve(false);
      audio.src = url;
      audio.currentTime = 0;
      // Keep play() synchronous with a user click when the manifest is ready.
      // Autoplay rejection is quiet; the visible play button stays available.
      return audio.play().then(() => current === generation).catch(() => false);
    }
    return manifest ? start() : ready.then(start);
  }

  function schedule(text) {
    stop();
    const current = generation;
    timer = setTimeout(() => { if (current === generation) play('phrases', text); }, 1000);
  }

  function fitCard(element) {
    if (!element) return;
    element.style.fontSize = '';
    let size = parseFloat(getComputedStyle(element).fontSize);
    while (element.scrollWidth > element.clientWidth && size > 20) {
      element.style.fontSize = (--size) + 'px';
    }
  }
  window.addEventListener('resize', () => fitCard(document.querySelector('.phraseCard .phraseword')));
  window.PhraseAudio = {ready, stop, schedule, playPhrase: text => play('phrases', text), playWord: (text, context) => play('words', text, context), fitCard, get element() { return audio; }};
})();
