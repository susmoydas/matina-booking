/* Inkling — pencil-on-paper sound. Continuous graphite "khoskhos" that follows stroke speed.
   Opt-in: only plays when the sound toggle is on (stored for the session). */
window.InkSound = (() => {
  let ctx = null, src = null, gain = null, bp = null, lastT = 0, lastX = 0, lastY = 0, stopT = 0;
  const enabled = () => sessionStorage.getItem('inkling-sound') === '1';
  function boot() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    // 2s of grainy noise: white noise with random "tooth" crackles, like graphite on paper fibre
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; b = .9 * b + .1 * w; d[i] = (w * .55 + b * .9) * (Math.random() < .004 ? 3 : 1); }
    src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 900;
    bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = .7;
    gain = ctx.createGain(); gain.gain.value = 0;
    src.connect(hp).connect(bp).connect(gain).connect(ctx.destination); src.start();
  }
  // call on every pointermove while drawing
  function move(x, y) {
    if (!enabled()) return; boot(); if (ctx.state === 'suspended') ctx.resume();
    const now = performance.now(), dt = Math.max(8, now - lastT), v = Math.hypot(x - lastX, y - lastY) / dt;
    lastT = now; lastX = x; lastY = y;
    const level = Math.min(.22, v * .09), t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(level, t, .015);
    bp.frequency.setTargetAtTime(2400 + Math.min(2600, v * 1400), t, .03);
    clearTimeout(stopT); stopT = setTimeout(stop, 70);
  }
  function start(x, y) { lastX = x; lastY = y; lastT = performance.now(); }
  function stop() { if (gain) gain.gain.setTargetAtTime(0, ctx.currentTime, .03); }
  // short scribble, e.g. ticking a box or tearing a note
  function tap(vol = .06, dur = .08) {
    if (!enabled()) return; boot(); if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime; gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(Math.min(.3, vol * 2.4), t); gain.gain.setTargetAtTime(0, t + dur * .6, dur / 3);
  }
  return { move, start, stop, tap, enabled };
})();
