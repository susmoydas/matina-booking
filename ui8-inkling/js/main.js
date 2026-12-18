/* Inkling — interactions. No build step; GSAP/Lenis are optional enhancements. */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const INK = '#1B1A17', PAPER = '#F2ECDF', MARKER = '#FF5A1F', HILITE = '#FFE14D', BLUE = '#2F5BEA', PINK = '#FF9DB5';

  if (reduce) $$('.boil').forEach(a => a.remove()); // stop the boiling lines

  /* ---------------- sound (opt-in) ---------------- */
  let audio = null, soundOn = sessionStorage.getItem('inkling-sound') === '1';
  const $o = (sel, tag = 'div') => $(sel) || document.createElement(tag);
  const soundBtn = $('.sound'); soundBtn && soundBtn.setAttribute('aria-pressed', soundOn);
  function scratch(vol = .05, dur = .05) {
    if (!soundOn) return;
    if (window.InkSound) return InkSound.tap(vol, dur);
    audio ||= new AudioContext();
    const len = audio.sampleRate * dur, buf = audio.createBuffer(1, len, audio.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain();
    f.type = 'bandpass'; f.frequency.value = 2600 + Math.random() * 1500; g.gain.value = vol;
    src.buffer = buf; src.connect(f).connect(g).connect(audio.destination); src.start();
  }
  function blip(freq = 660) {
    if (!soundOn) return;
    audio ||= new AudioContext();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(.08, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .18);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .2);
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn; sessionStorage.setItem('inkling-sound', soundOn ? '1' : '0'); soundBtn.setAttribute('aria-pressed', soundOn); blip(880);
  });

  /* ---------------- loader ---------------- */
  let lenis = null;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const loader = $o('.loader'), pct = $o('.loader__pct'), line = $o('.loader__line'), dot = $o('.loader__dot');
  const LOAD_MS = reduce || !$('.loader') ? 0 : 1700;
  const t0 = performance.now();
  (function tick(now) {
    const p = Math.min(1, (now - t0) / LOAD_MS), e = 1 - Math.pow(1 - p, 3);
    pct.textContent = Math.round(e * 100);
    line.style.strokeDashoffset = 400 * (1 - e);
    dot.style.transform = `scale(${p > .92 ? (p - .92) / .08 : 0})`;
    if (p < 1) requestAnimationFrame(tick);
    else setTimeout(done, 250);
  })(t0);
  function done() {
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    setTimeout(() => loader.remove(), 1100);
    heroIn();
    document.body.classList.add('is-ready');
    // honour deep links like /#play once the page is scrollable
    const target = location.hash.length > 1 && document.querySelector(location.hash);
    if (target) requestAnimationFrame(() => { window.ScrollTrigger?.refresh(); lenis ? lenis.scrollTo(target, { immediate: true }) : target.scrollIntoView(); });
  }

  /* ---------------- hero entrance ---------------- */
  function heroIn() {
    const under = $('.scribble-under path');
    if (window.gsap && !reduce) {
      gsap.from('.hero__title .w', { yPercent: 110, rotate: 6, duration: 1.1, ease: 'expo.out', stagger: .06, delay: .25 });
      gsap.from(['.hero__kicker', '.hero__tools', '.hero__scroll'], { opacity: 0, y: 20, duration: .8, stagger: .1, delay: .7 });
      gsap.from('.mascot', { scale: 0, rotate: -40, duration: 1.1, ease: 'back.out(1.8)', delay: .9 });
      gsap.to(under, { strokeDashoffset: 0, duration: .9, ease: 'power2.inOut', delay: 1.2 });
    } else under.style.strokeDashoffset = 0;
  }

  /* ---------------- smooth scroll + scroll scenes ---------------- */
  window.addEventListener('load', () => {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: .1 });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
        const id = a.getAttribute('href'); if (id.length < 2) return;
        const el = $(id); if (!el) return; e.preventDefault(); lenis.scrollTo(el, { offset: 0 });
        el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
      }));
    }
    if (reduce) return;
    const mm = gsap.matchMedia();
    // Work: corkboard slides sideways while pinned
    mm.add('(min-width: 641px)', () => {
      const track = $('.work__track'); if (!track) return;
      gsap.to(track, {
        x: () => -(track.scrollWidth - innerWidth),
        ease: 'none',
        scrollTrigger: { trigger: '.work', start: 'top top', end: () => '+=' + (track.scrollWidth - innerWidth), pin: true, scrub: 1, invalidateOnRefresh: true, refreshPriority: 5 }
      });
      // process path is drawn as you scroll
      gsap.fromTo('.process__path', { clipPath: 'inset(0 0 100% 0)' }, {
        clipPath: 'inset(0 0 0% 0)', ease: 'none',
        scrollTrigger: { trigger: '.process__wrap', start: 'top 70%', end: 'bottom 70%', scrub: true }
      });
    });
    gsap.to('.marquee__track', { xPercent: -8, scrollTrigger: { trigger: '.intro', scrub: true } });
    gsap.to('.foot__big', { yPercent: -12, scrollTrigger: { trigger: '.foot', start: 'top bottom', scrub: true } });
  });

  /* ---------------- reveals, counters, marker ---------------- */
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target; io.unobserve(el);
    el.classList.add('is-in');
    $$('.marker', el).forEach(m => m.classList.add('is-on'));
    $$('[data-count]', el).forEach(b => {
      const to = +b.dataset.count, start = performance.now();
      (function c(n) { const p = Math.min(1, (n - start) / 1400); b.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(c); })(start);
    });
  }), { threshold: .2 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------------- cursor + mascot eyes ---------------- */
  const cursor = $('.cursor'), pupils = $$('.pupil'), mascot = $('.mascot svg');
  let mx = innerWidth / 2, my = innerHeight / 2;
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (finePointer && cursor) cursor.style.transform = `translate(${mx}px,${my}px)`;
  }, { passive: true });
  (function eyes() {
    if (mascot) {
      const r = mascot.getBoundingClientRect();
      if (r.bottom > 0) {
        const cx = r.left + r.width / 2, cy = r.top + r.height * .43;
        const a = Math.atan2(my - cy, mx - cx), d = Math.min(4, Math.hypot(mx - cx, my - cy) / 60);
        pupils.forEach(p => p.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`);
      }
    }
    requestAnimationFrame(eyes);
  })();

  /* ---------------- HERO: draw on the page ---------------- */
  const cvs = $o('.hero__canvas', 'canvas'), ctx = cvs.getContext('2d');
  let dpr = 1, drawing = false, pts = [], color = INK, drewOnce = false;
  function sizeHero() {
    const keep = document.createElement('canvas'); keep.width = cvs.width; keep.height = cvs.height;
    if (cvs.width) keep.getContext('2d').drawImage(cvs, 0, 0);
    dpr = Math.min(2, devicePixelRatio || 1);
    const r = cvs.getBoundingClientRect();
    cvs.width = r.width * dpr; cvs.height = r.height * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(keep, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = ctx.lineJoin = 'round';
  }
  sizeHero(); addEventListener('resize', sizeHero);
  const pos = e => { const r = cvs.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() }; };
  cvs.addEventListener('pointerdown', e => {
    drawing = true; pts = [pos(e)]; cvs.setPointerCapture(e.pointerId);
    if (!drewOnce) { drewOnce = true; $o('.mascot__bubble').textContent = 'ooh, nice line!'; }
  });
  cvs.addEventListener('pointermove', e => {
    if (!drawing) return;
    const p = pos(e), a = pts[pts.length - 1];
    const v = Math.hypot(p.x - a.x, p.y - a.y) / Math.max(1, p.t - a.t);
    const w = color === MARKER ? 12 : Math.max(2.2, 6 - v * 2.2); // faster = thinner, like real ink
    pts.push(p);
    if (pts.length > 2) {
      const [p0, p1, p2] = pts.slice(-3);
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.globalAlpha = color === MARKER ? .75 : 1;
      ctx.beginPath();
      ctx.moveTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
      ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (window.InkSound) InkSound.move(e.clientX, e.clientY);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => cvs.addEventListener(t, () => {
    if (drawing && pts.length > 10) spawnCritter(pts);
    drawing = false;
  }));

  /* ---- doodles come alive: every shape you draw gets googly eyes and little legs ---- */
  const page = cvs.parentElement, critters = [];
  const NAMES = ['Blobby', 'Squig', 'Mr. Loop', 'Doodle', 'Pip', 'Wobbles', 'Inky', 'Scribs', 'Bean', 'Noodle'];
  const LINES = ['hi!', 'am I art?', 'boop', 'draw me a friend', 'wheee', 'I live here now', 'nice pen', 'hello world'];
  function spawnCritter(points) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    points.forEach(p => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    const w = x1 - x0, h = y1 - y0; if (w < 24 && h < 24) return;
    const size = Math.max(16, Math.min(34, Math.max(w, h) * .14));
    const el = document.createElement('div'); el.className = 'critter'; el.setAttribute('aria-hidden', 'true');
    el.style.cssText = `left:${x0 + w / 2}px;top:${y0 + Math.min(h * .38, 60)}px;--s:${size}px;--legs:${Math.max(18, Math.min(46, h * .3))}px;--legy:${h - Math.min(h * .38, 60)}px`;
    el.innerHTML = `<span class="critter__eye"><i></i></span><span class="critter__eye"><i></i></span><span class="critter__legs"><i></i><i></i></span><span class="critter__say hand">${NAMES[critters.length % NAMES.length]}: ${LINES[Math.floor(Math.random() * LINES.length)]}</span>`;
    page.appendChild(el); critters.push(el);
    if (critters.length > 8) critters.shift().remove();
    blip(800 + Math.random() * 300);
    const count = $('.alive-n'); if (count) count.textContent = critters.length;
  }
  addEventListener('pointermove', e => {
    critters.forEach(c => c.querySelectorAll('.critter__eye').forEach(eye => {
      const r = eye.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2), d = r.width * .22;
      eye.firstChild.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`;
    }));
  }, { passive: true });
  page.addEventListener('click', e => { const c = e.target.closest('.critter'); if (!c) return; c.classList.remove('is-boing'); void c.offsetWidth; c.classList.add('is-boing'); blip(1200); });
  // "surprise me": draw a random wobbly creature for the visitor
  const surprise = $('.tool--surprise');
  function creature(fx, fy, fr, k, col, fill) {
    const r = cvs.getBoundingClientRect(); if (!r.width) return;
    const cx = r.width * fx, cy = r.height * fy, R = Math.min(r.width, r.height) * fr, ps = [];
    for (let i = 0; i <= 72; i++) { const t = i / 72 * Math.PI * 2, rr = R * (1 + .16 * Math.sin(t * k) + .04 * Math.sin(t * 9)); ps.push({ x: cx + Math.cos(t) * rr * 1.15, y: cy + Math.sin(t) * rr }); }
    ctx.lineJoin = 'round';
    if (fill) { ctx.globalAlpha = .55; ctx.fillStyle = fill; ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(p.x + 6, p.y + 5) : ctx.moveTo(p.x + 6, p.y + 5)); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ps.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
    spawnCritter(ps);
  }
  surprise && surprise.addEventListener('click', () => {
    creature(.25 + Math.random() * .5, .3 + Math.random() * .25, .09 + Math.random() * .08, 3 + Math.floor(Math.random() * 4), color, ['#FFE14D', '#FF9DB5', '#A9C7FF', '#C8E6B5'][Math.floor(Math.random() * 4)]);
    window.InkSound && InkSound.tap(.08, .2);
  });
  // the page is never empty: two residents are already living here
  const seedCritters = () => { if (critters.length) return; creature(.36, .4, .17, 4, INK, '#FFE14D'); creature(.72, .6, .09, 3, INK, '#FF9DB5'); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(seedCritters, 300));
  cvs.addEventListener('pointerenter', () => finePointer && (cursor.style.opacity = 1));

  $$('.pen').forEach(b => b.addEventListener('click', () => {
    $$('.pen').forEach(x => { x.classList.remove('is-active'); x.setAttribute('aria-pressed', 'false'); });
    b.classList.add('is-active'); b.setAttribute('aria-pressed', 'true'); color = b.dataset.color; blip(520);
  }));
  $o('.tool--clear').addEventListener('click', () => {
    if (window.gsap && !reduce) gsap.fromTo(cvs, { opacity: 1 }, { opacity: 0, duration: .35, onComplete() { ctx.clearRect(0, 0, cvs.width, cvs.height); cvs.style.opacity = 1; } });
    else ctx.clearRect(0, 0, cvs.width, cvs.height);
    critters.splice(0).forEach(c => c.remove()); const cn = $('.alive-n'); if (cn) cn.textContent = 0;
    blip(330);
  });
  $o('.tool--save').addEventListener('click', () => {
    const out = document.createElement('canvas'); out.width = cvs.width; out.height = cvs.height;
    const o = out.getContext('2d'); o.fillStyle = PAPER; o.fillRect(0, 0, out.width, out.height); o.drawImage(cvs, 0, 0);
    o.fillStyle = INK; o.font = `${28 * dpr}px Caveat, cursive`; o.fillText('drawn at inkling.studio ✎', 24 * dpr, out.height - 24 * dpr);
    const a = document.createElement('a'); a.download = 'my-inkling-doodle.png'; a.href = out.toDataURL('image/png'); a.click();
  });

  /* ---------------- services: flip notes ---------------- */
  $$('.flip__card').forEach(btn => btn.addEventListener('click', () => {
    const li = btn.parentElement, on = !li.classList.contains('is-flipped');
    li.classList.toggle('is-flipped', on); btn.setAttribute('aria-expanded', on); scratch(.04, .08);
  }));

  /* ---------------- contact letter ---------------- */
  $o('.letter', 'form').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.currentTarget, status = $('.letter__status', f), name = f.name.value.trim(), mail = f.email.value.trim();
    if (!name) { status.textContent = 'you forgot your name ↑'; f.name.focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(mail)) { status.textContent = 'that email looks a bit wobbly ↑'; f.email.focus(); return; }
    status.textContent = `Sealed! Talk soon, ${name.split(' ')[0]} ✶`;
    if (window.gsap && !reduce) gsap.fromTo('.stamp', { scale: 2.2, rotate: -30 }, { scale: 1, rotate: 8, duration: .6, ease: 'back.out(2)' });
    blip(990); f.reset();
  });

  /* ================================================================
     PLAY — "Catch the good ideas": a paper-plane mini game
     ================================================================ */
  const game = $o('.game'), gc = $o('.game__canvas', 'canvas'), g = gc.getContext('2d');
  const overlay = $o('.game__overlay'), msg = $o('.game__msg'), startBtn = $o('.game__start', 'button');
  const hudScore = $o('.hud-score'), hudTime = $o('.hud-time'), hudLives = $o('.hud-lives'), hudBest = $o('.hud-best');
  const ROUND = 30, STUDIO_BEST = 23;
  let best = Math.max(STUDIO_BEST, +(localStorage.getItem('inkling-best') || 0));
  hudBest.textContent = best; $$('.hud-best2').forEach(b => b.textContent = best);
  let W = 0, H = 0, gdpr = 1, running = false, last = 0, elapsed = 0, spawnT = 0;
  let plane, items, trail, score, lives, keys = {}, targetY = null, inView = false, seed = 0;
  let combo = 0, pops = [], shots = [], ink = 3, magnet = 0, shake = 0;
  const hudCombo = $('.hud-combo'), hudInk = $('.hud-ink'), fireBtn = $('.game__fire');
  const inkHud = () => { if (hudInk) hudInk.textContent = '●'.repeat(ink) + '○'.repeat(Math.max(0, 5 - ink)); };
  const pop = (x, y, t, c) => pops.push({ x, y, t, c: c || INK, life: 1 });
  function fire() { if (!running || ink <= 0) return; ink--; inkHud(); shots.push({ x: plane.x + 26, y: plane.y, r: 9 }); scratch(.05, .1); }
  fireBtn && fireBtn.addEventListener('pointerdown', e => { e.preventDefault(); fire(); });

  function sizeGame() {
    gdpr = Math.min(2, devicePixelRatio || 1);
    const r = gc.getBoundingClientRect(); W = r.width; H = r.height;
    gc.width = W * gdpr; gc.height = H * gdpr; g.setTransform(gdpr, 0, 0, gdpr, 0, 0);
    if (!running) drawScene();
  }
  addEventListener('resize', sizeGame);

  // wobbly hand-drawn helpers — the jitter re-seeds every ~120ms so lines "boil"
  const rnd = (i) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
  function wobblyPath(points, close) {
    g.beginPath();
    points.forEach(([x, y], i) => {
      const jx = (rnd(i + x) - .5) * 2.2, jy = (rnd(i + y + 7) - .5) * 2.2;
      i ? g.lineTo(x + jx, y + jy) : g.moveTo(x + jx, y + jy);
    });
    if (close) g.closePath();
  }
  function wobblyCircle(x, y, r, fill) {
    const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    wobblyPath(pts, true); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke();
  }

  function reset() {
    plane = { x: Math.max(80, W * .16), y: H / 2, vy: 0, tilt: 0, hurt: 0 };
    items = []; trail = []; score = 0; lives = 3; elapsed = 0; spawnT = 0; combo = 0; pops = []; shots = []; ink = 3; magnet = 0; shake = 0; inkHud(); if (hudCombo) hudCombo.textContent = 'x1';
    hudScore.textContent = 0; hudTime.textContent = ROUND; hudLives.textContent = '✎✎✎';
  }
  function start() {
    reset(); running = true; overlay.classList.add('is-hidden'); last = performance.now();
    game.focus({ preventScroll: true }); blip(700); requestAnimationFrame(loop);
  }
  function end(reason) {
    running = false;
    const beat = score > best;
    if (beat) { best = score; localStorage.setItem('inkling-best', best); hudBest.textContent = best; $$('.hud-best2').forEach(b => b.textContent = best); }
    msg.textContent = reason === 'lives'
      ? `scope creep got you — ${score} ideas`
      : beat ? `${score} ideas! new studio record ✶` : `${score} ideas. that's a brief!`;
    startBtn.textContent = 'Again ↻';
    overlay.classList.remove('is-hidden'); blip(beat ? 1200 : 440);
  }
  startBtn.addEventListener('click', start);

  // controls: keyboard, mouse, touch
  addEventListener('keydown', e => {
    if (!inView) return;
    if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(e.key)) { keys[e.key] = true; targetY = null; if (running) e.preventDefault(); }
    if (running && (e.code === 'Space' || e.key === 'x' || e.key === 'Enter')) { e.preventDefault(); fire(); return; }
    if (e.code === 'Space' && !running && document.activeElement?.closest('.game, body') && !e.target.matches('input,textarea,select,button')) { e.preventDefault(); start(); }
  });
  addEventListener('keyup', e => keys[e.key] = false);
  gc.addEventListener('pointermove', e => { const r = gc.getBoundingClientRect(); targetY = e.clientY - r.top; });
  gc.addEventListener('pointerdown', e => { const r = gc.getBoundingClientRect(); targetY = e.clientY - r.top; });

  new IntersectionObserver(([en]) => {
    inView = en.isIntersecting;
    if (!inView && running) { running = false; msg.textContent = 'paused — come back!'; startBtn.textContent = 'Resume ✈︎'; overlay.classList.remove('is-hidden'); startBtn.onclick = resume; }
  }, { threshold: .35 }).observe(game);
  function resume(e) { e.stopImmediatePropagation(); startBtn.onclick = null; running = true; overlay.classList.add('is-hidden'); last = performance.now(); requestAnimationFrame(loop); }

  function spawn() {
    const roll = Math.random(), difficulty = 1 + elapsed / ROUND;
    const type = roll < .52 ? 'bulb' : roll < .74 ? 'cloud' : roll < .84 ? 'critic' : roll < .91 ? 'coffee' : roll < .96 ? 'clock' : 'star';
    items.push({ type, x: W + 40, y: 40 + Math.random() * (H - 80), r: type === 'cloud' ? 30 : 18, sp: (160 + Math.random() * 120) * difficulty, wob: Math.random() * 6 });
  }

  function loop(now) {
    if (!running) return;
    const dt = Math.min(.033, (now - last) / 1000); last = now; elapsed += dt; spawnT -= dt;
    if (Math.floor(now / 120) !== seed) seed = Math.floor(now / 120);

    // plane physics
    const up = keys.ArrowUp || keys.w, down = keys.ArrowDown || keys.s;
    if (targetY != null) plane.vy += (targetY - plane.y) * 9 * dt - plane.vy * 6 * dt;
    else plane.vy += ((down ? 900 : 0) - (up ? 900 : 0)) * dt - plane.vy * 3.5 * dt;
    plane.y = Math.max(24, Math.min(H - 24, plane.y + plane.vy * dt));
    plane.tilt = Math.max(-.6, Math.min(.6, plane.vy / 500));
    plane.hurt = Math.max(0, plane.hurt - dt);
    trail.push({ x: plane.x - 22, y: plane.y }); if (trail.length > 26) trail.shift();
    trail.forEach(t => t.x -= 220 * dt);

    if (spawnT <= 0) { spawn(); spawnT = Math.max(.28, .75 - elapsed * .012); }
    magnet = Math.max(0, magnet - dt); shake = Math.max(0, shake - dt);
    for (let k = shots.length - 1; k >= 0; k--) { const sh = shots[k]; sh.x += 620 * dt; sh.r += dt * 6;
      const hit = items.findIndex(it => (it.type === 'cloud' || it.type === 'critic') && Math.hypot(it.x - sh.x, it.y + Math.sin(it.wob) * 10 - sh.y) < it.r + sh.r);
      if (hit > -1) { const it = items[hit]; pop(it.x, it.y, 'poof! +1', MARKER); score++; hudScore.textContent = score; items.splice(hit, 1); shots.splice(k, 1); blip(300); continue; }
      if (sh.x > W + 30) shots.splice(k, 1); }
    pops.forEach(p => { p.y -= 50 * dt; p.life -= dt * 1.2; }); pops = pops.filter(p => p.life > 0);
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i]; it.x -= it.sp * dt; it.wob += dt * 3;
      if (magnet && it.type === 'bulb') it.y += (plane.y - it.y) * 3 * dt;
      if (it.type === 'critic' && it.x > plane.x) it.y += Math.sign(plane.y - it.y) * 70 * dt;
      const iy = it.y + Math.sin(it.wob) * 10;
      if (Math.hypot(it.x - plane.x, iy - plane.y) < it.r + 16) {
        if (it.type === 'bulb') { combo++; const m = 1 + Math.floor(combo / 5); score += m; hudScore.textContent = score; if (hudCombo) hudCombo.textContent = 'x' + m; pop(it.x, iy, '+' + m, m > 1 ? MARKER : INK); blip(600 + combo * 25); }
        else if (it.type === 'coffee') { score += 3; ink = Math.min(5, ink + 2); inkHud(); hudScore.textContent = score; pop(it.x, iy, '+3 & ink!', BLUE); blip(1000); }
        else if (it.type === 'star') { magnet = 5; pop(it.x, iy, 'idea magnet!', MARKER); blip(1300); }
        else if (it.type === 'clock') { elapsed = Math.max(0, elapsed - 5); pop(it.x, iy, '+5 sec!', BLUE); blip(1100); }
        else if (!plane.hurt) { lives--; combo = 0; shake = .35; if (hudCombo) hudCombo.textContent = 'x1'; plane.hurt = 1.2; hudLives.textContent = '✎'.repeat(lives) || '—'; pop(plane.x, plane.y - 20, 'ouch', '#5B5750'); scratch(.12, .25); }
        items.splice(i, 1); continue;
      }
      if (it.x < -60) { if (it.type === 'bulb' && combo) { combo = 0; if (hudCombo) hudCombo.textContent = 'x1'; } items.splice(i, 1); }
    }
    hudTime.textContent = Math.max(0, Math.ceil(ROUND - elapsed));
    drawScene();
    if (lives <= 0) return end('lives');
    if (elapsed >= ROUND) return end('time');
    requestAnimationFrame(loop);
  }

  function drawScene() {
    g.setTransform(gdpr, 0, 0, gdpr, 0, 0); g.clearRect(0, 0, W, H);
    if (shake) g.translate((Math.random() - .5) * 14 * shake / .35, (Math.random() - .5) * 14 * shake / .35);
    g.fillStyle = PAPER; g.fillRect(-20, -20, W + 40, H + 40);
    // notebook ruling + margin
    g.strokeStyle = 'rgba(47,91,234,.16)'; g.lineWidth = 1.5;
    const off = (performance.now() / 30) % 40;
    for (let y = 70; y < H; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(255,90,31,.35)'; g.beginPath(); g.moveTo(56, 0); g.lineTo(56, H); g.stroke();
    // drifting background doodles
    g.strokeStyle = 'rgba(27,26,23,.12)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const x = ((i * 260 - off * 3 - elapsed * 40) % (W + 200) + W + 200) % (W + 200) - 100; wobblyCircle(x, 110 + (i % 3) * (H / 3.4), 14 + i * 2); }
    if (!plane) return;

    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = 2.6;
    // dashed pencil trail
    g.setLineDash([6, 8]); g.strokeStyle = 'rgba(27,26,23,.5)';
    g.beginPath(); trail.forEach((t, i) => i ? g.lineTo(t.x, t.y) : g.moveTo(t.x, t.y)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = INK;

    items.forEach(it => {
      const y = it.y + Math.sin(it.wob) * 10;
      if (it.type === 'bulb') {
        wobblyCircle(it.x, y - 4, 14, HILITE);
        wobblyPath([[it.x - 7, y + 10], [it.x + 7, y + 10], [it.x + 6, y + 18], [it.x - 6, y + 18]], true); g.fillStyle = '#ccc'; g.fill(); g.stroke();
        wobblyPath([[it.x - 4, y - 2], [it.x, y - 8], [it.x + 4, y - 2]]); g.stroke();
        g.beginPath(); for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k - 1) * .7; g.moveTo(it.x + Math.cos(a) * 22, y - 4 + Math.sin(a) * 22); g.lineTo(it.x + Math.cos(a) * 29, y - 4 + Math.sin(a) * 29); } g.stroke();
      } else if (it.type === 'coffee') {
        wobblyPath([[it.x - 13, y - 12], [it.x + 13, y - 12], [it.x + 10, y + 14], [it.x - 10, y + 14]], true); g.fillStyle = PINK; g.fill(); g.stroke();
        wobblyPath([[it.x + 13, y - 6], [it.x + 21, y - 3], [it.x + 12, y + 5]]); g.stroke();
        wobblyPath([[it.x - 4, y - 18], [it.x - 1, y - 26], [it.x + 3, y - 20]]); g.stroke();
      } else if (it.type === 'clock') {
        wobblyCircle(it.x, y, 17, '#FFFDF7'); wobblyPath([[it.x, y], [it.x, y - 10]]); g.stroke(); wobblyPath([[it.x, y], [it.x + 7, y + 3]]); g.stroke();
        wobblyPath([[it.x - 14, y - 16], [it.x - 8, y - 20]]); g.stroke(); wobblyPath([[it.x + 14, y - 16], [it.x + 8, y - 20]]); g.stroke();
      } else if (it.type === 'critic') {
        g.save(); g.translate(it.x, y); g.rotate(-.5 + Math.sin(it.wob) * .2);
        wobblyPath([[-26, -6], [16, -6], [26, 0], [16, 6], [-26, 6]], true); g.fillStyle = '#E8412C'; g.fill(); g.stroke();
        wobblyPath([[16, -6], [26, 0], [16, 6]], true); g.fillStyle = '#F3D3A3'; g.fill(); g.stroke(); g.restore();
        g.fillStyle = INK; g.font = '700 15px Caveat, cursive'; g.textAlign = 'center'; g.fillText('red pen', it.x, y - 18);
      } else if (it.type === 'star') {
        const pts = []; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 9 : 20; pts.push([it.x + Math.cos(a + it.wob * .3) * rr, y + Math.sin(a + it.wob * .3) * rr]); }
        wobblyPath(pts, true); g.fillStyle = HILITE; g.fill(); g.stroke();
      } else {
        g.fillStyle = '#5B5750';
        [[-18, 4, 16], [0, -6, 20], [18, 4, 15], [2, 10, 16]].forEach(([dx, dy, r]) => wobblyCircle(it.x + dx, y + dy, r, '#5B5750'));
        g.fillStyle = PAPER; g.font = '600 14px Caveat, cursive'; g.textAlign = 'center'; g.fillText('scope creep', it.x, y + 7);
        wobblyPath([[it.x - 6, y + 30], [it.x + 2, y + 40], [it.x - 4, y + 40], [it.x + 4, y + 52]]); g.strokeStyle = HILITE; g.stroke(); g.strokeStyle = INK;
      }
    });

    // ink shots
    shots.forEach(sh => { wobblyCircle(sh.x, sh.y, sh.r, INK); });
    // magnet aura
    if (magnet) { g.save(); g.setLineDash([4, 7]); g.strokeStyle = MARKER; wobblyCircle(plane.x, plane.y, 48 + Math.sin(performance.now() / 120) * 4); g.restore(); g.strokeStyle = INK; }
    // floating score pops
    g.textAlign = 'center'; g.font = '700 26px Caveat, cursive';
    pops.forEach(p => { g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.fillText(p.t, p.x, p.y); }); g.globalAlpha = 1;
    // the paper plane
    if (!(plane.hurt && Math.floor(plane.hurt * 10) % 2)) {
      g.save(); g.translate(plane.x, plane.y); g.rotate(plane.tilt);
      wobblyPath([[-26, -14], [26, 0], [-26, 14], [-14, 0]], true); g.fillStyle = '#FFFDF7'; g.fill(); g.stroke();
      wobblyPath([[-14, 0], [26, 0]]); g.stroke();
      wobblyPath([[-26, 14], [-8, 4], [26, 0]], true); g.fillStyle = MARKER; g.fill(); g.stroke();
      g.restore();
    }
  }

  // idle preview: plane bobbing behind the overlay
  function idle(now) {
    if (!running && plane && inView) {
      seed = Math.floor(now / 120); plane.y = H / 2 + Math.sin(now / 500) * 30; plane.tilt = Math.cos(now / 500) * .2;
      const dt = 1 / 60; spawnT -= dt; if (spawnT <= 0 && items.length < 7) { spawn(); spawnT = .9; }
      items.forEach(it => { it.x -= it.sp * .45 * dt; it.wob += dt * 3; }); items = items.filter(it => it.x > -60);
      drawScene();
    }
    requestAnimationFrame(idle);
  }
  document.fonts?.ready.then(() => { sizeGame(); reset(); requestAnimationFrame(idle); });
  sizeGame(); reset();

  /* ================= v2 additions ================= */

  /* hero doodles drift against the cursor */
  const doodles = $$('.dd');
  let px = 0, py = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  (function drift() {
    px += (tx - px) * .06; py += (ty - py) * .06;
    if (!reduce && scrollY < innerHeight) doodles.forEach(d => { const k = +d.dataset.depth; d.style.transform = `translate(${px * k}px,${py * k}px)`; });
    requestAnimationFrame(drift);
  })();

  /* "lines drawn today" counter */
  const countEl = $o('.hero__count-n'), dayKey = 'inkling-lines-' + new Date().toISOString().slice(0, 10);
  let lines = +(localStorage.getItem(dayKey) || 0) || 37; // seeded so it never looks empty
  countEl.textContent = lines;
  let strokeLen = 0;
  cvs.addEventListener('pointerdown', () => strokeLen = 0);
  cvs.addEventListener('pointermove', () => drawing && strokeLen++);
  cvs.addEventListener('pointerup', () => {
    if (strokeLen < 4) return;
    lines++; localStorage.setItem(dayKey, lines); countEl.textContent = lines;
    if (window.gsap && !reduce) gsap.fromTo(countEl, { scale: 1.6, rotate: -10 }, { scale: 1, rotate: 0, duration: .5, ease: 'back.out(3)' });
  });


  /* ================= v3: sketch renderer, sketchbook hero, lab, grow, team ================= */
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent && parent.appendChild(n); return n; };

  /* ---------- pencil sketch renderer ----------
     Shapes are point lists; each stroke is drawn in several jittered passes
     and fills are offset "watercolour" washes, so drawings feel hand-made. */
  function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const SK = {
    rand: mulberry(7),
    ellipse(cx, cy, rx, ry, n = 28, a0 = 0) { const p = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } p.closed = true; return p; },
    poly(pts, closed = false) { const p = pts.map(q => q.slice()); p.closed = closed; return p; },
    smooth(p, closed) { // Catmull-Rom → cubic Bézier
      const n = p.length; if (n < 2) return '';
      const g = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
      let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
        d += ` C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      }
      return d + (closed ? 'Z' : '');
    },
    jitter(p, amt) { const r = SK.rand, out = p.map(([x, y]) => [x + (r() - .5) * amt * 2, y + (r() - .5) * amt * 2]); out.closed = p.closed; return out; },
    stroke(g, p, o = {}) {
      const { passes = 2, j = 1.4, w = 2.6, color = '#2B2A27', op = .9, cls = '' } = o; const out = [];
      for (let k = 0; k < passes; k++) {
        let q = SK.jitter(p, j * (k ? 1.4 : 1));
        if (!p.closed && k) { const s = q[0], e = q[q.length - 1]; q[0] = [s[0] + (SK.rand() - .5) * j * 4, s[1] + (SK.rand() - .5) * j * 4]; q[q.length - 1] = [e[0] + (SK.rand() - .5) * j * 4, e[1] + (SK.rand() - .5) * j * 4]; }
        out.push(el('path', { d: SK.smooth(q, p.closed), fill: 'none', stroke: color, 'stroke-width': (w * (k ? .6 : 1)).toFixed(2), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: k ? op * .55 : op, class: cls }, g));
      }
      return out;
    },
    wash(g, p, color, o = {}) { const { dx = 4, dy = 3, op = .9, cls = '' } = o; const q = SK.jitter(p, 2.5).map(([x, y]) => [x + dx, y + dy]); return el('path', { d: SK.smooth(q, true), fill: color, opacity: op, filter: 'url(#watercolor)', class: 'wash ' + cls }, g); },
    dot(g, x, y, r, color = '#2B2A27', cls = '') { return el('path', { d: SK.smooth(SK.jitter(SK.ellipse(x, y, r, r * 1.1, 8), .5), true), fill: color, class: cls }, g); },
    hatch(g, x1, y1, x2, y2, n, len, color = '#2B2A27') { for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t; SK.stroke(g, SK.poly([[x, y], [x - len * .6, y + len]]), { passes: 1, j: .6, w: 1.4, op: .55, color }); } }
  };

  /* ---------- HERO: connect-the-dots bulb on the right page ---------- */
  const dotsSvg = $('.dots');
  if (dotsSvg) {
    const BULB = [[200, 58], [256, 72], [294, 118], [298, 178], [272, 230], [250, 272], [150, 272], [128, 230], [102, 178], [106, 118], [144, 72]];
    const ptsG = $('.dots__pts', dotsSvg), lineP = $('.dots__line', dotsSvg), fillP = $('.dots__fill', dotsSvg), raysG = $('.dots__rays', dotsSvg), doneEl = $('.dots__done');
    let next = 0, linked = [], finished = false;
    function drawDots() {
      ptsG.innerHTML = '';
      BULB.forEach(([x, y], i) => {
        const g = el('g', { class: 'dpt' + (i < next ? ' is-done' : '') + (i === next && !finished ? ' is-next' : '') }, ptsG);
        el('circle', { cx: x, cy: y, r: 7 }, g);
        const tx = el('text', { x: x + (x < 200 ? -16 : 14), y: y - 10, 'text-anchor': x < 200 ? 'end' : 'start' }, g); tx.textContent = i + 1;
      });
    }
    function linkTo(i) {
      linked.push(BULB[i]); next = i + 1; blip(520 + i * 45); scratch(.03, .05);
      lineP.setAttribute('d', 'M' + linked.map(p => p.join(',')).join(' L'));
      if (next === BULB.length) finish(); else drawDots();
    }
    function finish() {
      finished = true; lineP.setAttribute('d', 'M' + linked.map(p => p.join(',')).join(' L') + 'Z');
      fillP.setAttribute('d', SK.smooth(SK.jitter(SK.poly(BULB, true), 3).map(([x, y]) => [x + 5, y + 4]), true));
      fillP.classList.add('is-on');
      raysG.innerHTML = '';
      SK.stroke(raysG, SK.poly([[160, 290], [240, 290]]), { w: 3 }); SK.stroke(raysG, SK.poly([[164, 308], [236, 308]]), { w: 3 }); SK.stroke(raysG, SK.poly([[176, 326], [224, 326]]), { w: 3 });
      SK.stroke(raysG, SK.poly([[178, 230], [190, 170], [200, 200], [210, 170], [222, 230]]), { w: 2.4, color: '#FF5A1F' });
      [[-150, 70], [-110, 60], [-70, 70], [-30, 82], [-200, 95], [20, 95]].forEach(([deg, len], k) => { const a = (deg - 0) * Math.PI / 180, c = [200, 165], r1 = 150, r2 = 150 + 30; SK.stroke(raysG, SK.poly([[c[0] + Math.cos(a) * r1, c[1] + Math.sin(a) * r1], [c[0] + Math.cos(a) * r2, c[1] + Math.sin(a) * r2]]), { w: 3, color: '#FF5A1F' }); });
      raysG.classList.add('is-on'); drawDots();
      doneEl.textContent = "an idea! that's how it starts ✶";
      $('.mascot__bubble').textContent = 'you did it!!';
      [660, 880, 1100].forEach((f, k) => setTimeout(() => blip(f), k * 120));
      lines += 1; localStorage.setItem(dayKey, lines); countEl.textContent = lines;
    }
    function resetDots() { next = 0; linked = []; finished = false; lineP.setAttribute('d', ''); fillP.setAttribute('d', ''); fillP.classList.remove('is-on'); raysG.innerHTML = ''; raysG.classList.remove('is-on'); doneEl.textContent = ''; drawDots(); }
    function svgPt(e) { const m = dotsSvg.getScreenCTM(); if (!m) return null; const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [pt.x, pt.y]; }
    function probe(e) { if (finished) return; const p = svgPt(e); if (!p) return; const [x, y] = BULB[next]; if (Math.hypot(p[0] - x, p[1] - y) < 26) linkTo(next); }
    cvs.addEventListener('pointerdown', probe);
    cvs.addEventListener('pointermove', e => drawing && probe(e));
    $('.tool--clear').addEventListener('click', resetDots);
    // keyboard / lazy option: let the pencil do it
    const auto = document.createElement('button'); auto.type = 'button'; auto.className = 'tool tool--auto'; auto.textContent = 'draw it for me';
    $('.hero__tools').appendChild(auto);
    auto.addEventListener('click', () => { resetDots(); let i = 0; const t = setInterval(() => { if (i >= BULB.length) return clearInterval(t); linkTo(i++); }, reduce ? 0 : 140); });
    drawDots();
  }

  /* page flip on scroll (desktop) */
  addEventListener('load', () => {
    if (!window.gsap || !window.ScrollTrigger || reduce || !$('.book')) return;
    gsap.matchMedia().add('(min-width: 901px)', () => {
      const leaves = [$('.page--right'), ...$$('.leaf')], n = leaves.length;
      const prog = document.createElement('div'); prog.className = 'book__progress'; prog.setAttribute('aria-hidden', 'true');
      prog.innerHTML = '<i class="is-on"></i>'.concat('<i></i>'.repeat(n)); $('.book').appendChild(prog);
      const dots = $$('i', prog);
      leaves.forEach((l, i) => gsap.set(l, { zIndex: 20 - i }));
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=' + (n * 55) + '%', pin: true, refreshPriority: 10, scrub: 1, anticipatePin: 1, fastScrollEnd: true,
        onUpdate: st => { const k = Math.min(n, Math.floor(st.progress * n + .5)); dots.forEach((d, j) => d.classList.toggle('is-on', j === k)); } } });
      leaves.forEach((l, i) => {
        tl.to(l, { rotateY: -180, ease: 'sine.inOut', duration: 1, force3D: true }, i)
          .to(l, { '--shade': 1, duration: .5, ease: 'sine.in' }, i).to(l, { '--shade': 0, duration: .5, ease: 'sine.out' }, i + .5)
          .set(l, { zIndex: 30 + i }, i + .5)
          .set(l.querySelector('.page__front, .leaf__front'), { visibility: 'hidden' }, i + .5)
          .set(l.querySelector('.page__back, .leaf__back'), { visibility: 'visible' }, i + .5);
        gsap.set(l.querySelector('.page__back, .leaf__back'), { visibility: 'hidden' });
      });
      tl.to('.book__inner', { rotate: 0, scale: .94, duration: n }, 0)
        .to('.mascot', { y: -30, rotate: -20, duration: .5 }, 0)
        .to('.hero__scroll', { opacity: 0, duration: .2 }, 0);
    });
  });

  /* ---------- LAB: brand mixer v2 ---------- */
  const lab = { shape: 'blob', color: '#FFE14D', font: 'serif', icon: 'sun', pattern: 'none' };
  const stk = $('.sticker'), stage = $('.lab__stage');
  if (stk) {
    const shapeEl = $('.sticker__shape'), lineEl = $('.sticker__line'), shadowEl = $('.sticker__shadow'), clipEl = $('.sticker__clip'), patEl = $('.sticker__pat');
    const nameEl = $('.sticker__name'), tagEl = $('.sticker__tag'), iconG = $('.sticker__icon'), wob = $('.sticker__wob');
    const nameIn = $('.lab-name'), tagIn = $('.lab-tag'), tiltIn = $('.lab-tilt');
    const polar = (fn, n = 72) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; const r = fn(a); p.push([200 + Math.cos(a) * r, 200 + Math.sin(a) * r]); } return SK.smooth(p, true); };
    const SHAPES = {
      blob: () => polar(a => 150 + Math.sin(a * 3 + 1) * 12 + Math.cos(a * 2) * 9, 14),
      flower: () => polar(a => 140 + 26 * Math.cos(a * 7)),
      burst: () => { const p = []; for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, r = i % 2 ? 142 : 172; p.push(`${200 + Math.cos(a) * r},${200 + Math.sin(a) * r}`); } return 'M' + p.join(' L') + 'Z'; },
      cloud: () => polar(a => 128 + 26 * Math.abs(Math.sin(a * 3.5)) * (a > Math.PI * 1.05 && a < Math.PI * 1.95 ? 1 : .55)),
      badge: () => 'M200 34 Q300 40 342 96 L340 250 Q338 330 200 372 Q62 330 60 250 L58 96 Q100 40 200 34 Z',
      ticket: () => 'M54 110 Q40 110 40 124 L40 165 A35 35 0 0 1 40 235 L40 276 Q40 290 54 290 L346 290 Q360 290 360 276 L360 235 A35 35 0 0 1 360 165 L360 124 Q360 110 346 110 Z'
    };
    function iconMarkup(v) {
      const src = $(`.ichip[data-v="${v}"] svg`); if (!src || v === 'none') return '';
      return src.innerHTML;
    }
    function render(pop = true) {
      const d = SHAPES[lab.shape]();
      [shapeEl, lineEl, shadowEl, clipEl].forEach(p => p.setAttribute('d', d));
      shapeEl.style.fill = lab.color;
      patEl.setAttribute('fill', lab.pattern === 'none' ? 'transparent' : `url(#pat-${lab.pattern})`);
      iconG.innerHTML = iconMarkup(lab.icon);
      const hasIcon = lab.icon !== 'none';
      iconG.setAttribute('transform', 'translate(162 92) scale(1.6)');
      nameEl.setAttribute('y', hasIcon ? 238 : 214); tagEl.setAttribute('y', hasIcon ? 276 : 254);
      nameEl.textContent = nameIn.value.trim() || 'Your Name';
      tagEl.textContent = tagIn.value.trim();
      nameEl.setAttribute('class', 'sticker__name' + (lab.font === 'hand' ? ' f-hand' : lab.font === 'bold' ? ' f-bold' : ''));
      nameEl.style.fontSize = '';
      requestAnimationFrame(() => { const w = nameEl.getBBox().width, max = lab.shape === 'ticket' ? 280 : 250; if (w > max) nameEl.style.fontSize = (parseFloat(getComputedStyle(nameEl).fontSize) * max / w) + 'px'; });
      wob.style.transform = `rotate(${tiltIn.value}deg)`;
      if (pop && !reduce) { stk.classList.remove('pop'); void stk.getBoundingClientRect(); stk.classList.add('pop'); }
    }
    $$('.lab .chips').forEach(group => group.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('button', group).forEach(x => x.classList.toggle('is-on', x === b));
      lab[group.dataset.group] = b.dataset.v; render(); blip(500 + Math.random() * 300);
    }));
    [nameIn, tagIn].forEach(i => i.addEventListener('input', () => render(false)));
    tiltIn.addEventListener('input', () => render(false));
    $$('.ltab').forEach(t => t.addEventListener('click', () => {
      $$('.ltab').forEach(x => { x.classList.toggle('is-on', x === t); x.setAttribute('aria-selected', String(x === t)); });
      stage.dataset.mock = t.dataset.m; blip(640);
    }));
    $('.lab-shuffle').addEventListener('click', () => {
      $$('.lab .chips').forEach(group => { const bs = $$('button', group), b = bs[Math.floor(Math.random() * bs.length)]; bs.forEach(x => x.classList.toggle('is-on', x === b)); lab[group.dataset.group] = b.dataset.v; });
      tiltIn.value = Math.round(Math.random() * 20 - 10); render(); scratch(.06, .12);
    });
    $('.lab-save').addEventListener('click', () => {
      const svg = stk.cloneNode(true);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', '800'); svg.setAttribute('height', '800');
      svg.querySelectorAll('use').forEach(u => { const sym = document.querySelector(u.getAttribute('href')); if (!sym) return u.remove(); const g = el('g'); g.innerHTML = sym.innerHTML; u.replaceWith(g); });
      const st = el('style'); st.textContent = '.sticker__shadow{fill:#1B1A17;transform:translate(8px,10px)}.sticker__shape{stroke:#FFFDF7;stroke-width:18;paint-order:stroke}.sticker__line{fill:none;stroke:#1B1A17;stroke-width:4.5}.sticker__icon *{fill-opacity:1;stroke:#1B1A17;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.sticker__icon *:not([fill]){fill:none}text{fill:#1B1A17;font-family:Fraunces,Georgia,serif;font-size:54px;font-weight:600}.sticker__tag{font-family:Caveat,cursive;font-size:26px;font-weight:500}.f-hand{font-family:Caveat,cursive;font-size:66px}.f-bold{font-family:Arial,sans-serif;font-weight:800;text-transform:uppercase}';
      svg.prepend(st);
      const a = document.createElement('a');
      a.download = (nameEl.textContent || 'sticker').replace(/\W+/g, '-').toLowerCase() + '-sticker.svg';
      a.href = URL.createObjectURL(new Blob([svg.outerHTML], { type: 'image/svg+xml' })); a.click(); blip(990);
    });
    render(false);
  }

  /* ---------- PROCESS: one drawing grows up ---------- */
  const growSvg = $('.grow__svg');
  if (growSvg) {
    SK.rand = mulberry(42);
    const CUP = SK.poly([[122, 176], [278, 176], [262, 300], [138, 300]], true);
    const HANDLE = SK.poly([[276, 196], [312, 196], [322, 228], [306, 256], [268, 264]]);
    const SAUCER = SK.ellipse(200, 306, 108, 17, 30);
    const STEAM = [SK.poly([[168, 158], [158, 138], [172, 118], [162, 96]]), SK.poly([[200, 158], [192, 134], [208, 112], [198, 86]]), SK.poly([[232, 158], [224, 138], [238, 118], [228, 96]])];
    const HEART = SK.poly([[200, 262], [176, 240], [172, 222], [184, 210], [200, 220], [216, 210], [228, 222], [224, 240]], true);
    const gR = $('.g-rough'), gL = $('.g-line'), gC = $('.g-color'), gF = $('.g-final');
    // rough: many loose graphite passes + construction lines + notes
    [CUP, HANDLE, SAUCER, HEART, ...STEAM].forEach(s => SK.stroke(gR, s, { passes: 4, j: 5, w: 1.8, color: '#5E5A52', op: .6 }));
    SK.stroke(gR, SK.ellipse(200, 236, 92, 92, 30), { passes: 2, j: 3, w: 1, color: '#9A958A', op: .5 });
    SK.stroke(gR, SK.poly([[200, 60], [200, 340]]), { passes: 1, j: 1, w: 1, color: '#9A958A', op: .45 });
    SK.stroke(gR, SK.poly([[70, 236], [330, 236]]), { passes: 1, j: 1, w: 1, color: '#9A958A', op: .45 });
    const note = (x, y, t, r) => { const n = el('text', { x, y, class: 'grow__note', transform: `rotate(${r} ${x} ${y})` }, gR); n.textContent = t; };
    note(36, 120, 'steam = fresh?', -8); note(300, 340, 'handle too big', 6);
    SK.stroke(gR, SK.poly([[96, 128], [140, 140], [156, 150]]), { passes: 1, j: 1, w: 1.6, color: '#5E5A52' });
    // clean line: single confident stroke, drawn in with dash offset
    [CUP, HANDLE, SAUCER, HEART, ...STEAM].forEach(s => SK.stroke(gL, s, { passes: 1, j: .8, w: 4, color: '#1B1A17', op: 1 }).forEach(p => p.setAttribute('pathLength', 1)));
    // colour washes + wordmark
    SK.wash(gC, SK.ellipse(200, 210, 150, 140, 18), '#FFE9A3', { dx: 0, dy: 0, op: .9 });
    SK.wash(gC, CUP, '#FF8A5B'); SK.wash(gC, SAUCER, '#A9C7FF'); SK.wash(gC, HEART, '#FF9DB5', { dx: 2, dy: 2 });
    const wm = el('text', { x: 200, y: 372, 'text-anchor': 'middle', class: 'grow__wm' }, gC); wm.textContent = 'Sunday';
    // final: tote bag behind
    const BAG = SK.poly([[60, 92], [340, 92], [362, 392], [38, 392]], true);
    SK.wash(gF, BAG, '#E9DCC3', { dx: 6, dy: 5 }); SK.stroke(gF, BAG, { passes: 2, j: 1.2, w: 3 });
    SK.stroke(gF, SK.poly([[128, 94], [132, 20], [268, 20], [272, 94]]), { passes: 2, j: 1.2, w: 3 });
    SK.hatch(gF, 70, 380, 330, 380, 22, 10, '#8C846F');
    const mk = el('text', { x: 200, y: 375, 'text-anchor': 'middle', class: 'grow__tag' }, gF); mk.textContent = 'bakehouse · lisbon · est. 2016';
    [[48, 60], [350, 70], [362, 210]].forEach(([x, y]) => { const s = el('g', { transform: `translate(${x - 14} ${y - 14}) scale(.6)`, class: 'grow__spark' }, gF); s.innerHTML = '<use href="#i-spark" width="48" height="48"/>'; });

    const range = $('.grow__range'), label = $('.grow__label'), steps = $$('.gstep'), lineEls = $$('path', gL);
    const NAMES = ['rough sketch', 'clean line', 'colour & voice', 'out in the world'];
    const cl = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));
    let cur = -1;
    function grow(v) {
      gR.style.opacity = 1 - cl(v, 60, 150) * .9;
      const lp = cl(v, 40, 120); lineEls.forEach(p => p.style.strokeDashoffset = 1 - lp);
      gC.style.opacity = cl(v, 140, 200);
      gF.style.opacity = cl(v, 230, 290);
      growSvg.classList.toggle('on-bag', v > 250);
      const s = Math.min(3, Math.round(v / 100));
      if (s !== cur) { cur = s; label.textContent = NAMES[s]; steps.forEach((li, k) => li.classList.toggle('is-on', k === s)); blip(520 + s * 140); }
      range.style.setProperty('--v', v / 300);
    }
    lineEls.forEach(p => { p.style.strokeDasharray = 1; });
    range.addEventListener('input', () => grow(+range.value));
    let anim = null;
    function animateTo(to, dur = 900) {
      cancelAnimationFrame(anim); const from = +range.value, t0 = performance.now();
      (function step(n) { const p = Math.min(1, (n - t0) / dur), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; range.value = from + (to - from) * e; grow(+range.value); if (p < 1) anim = requestAnimationFrame(step); })(t0);
    }
    $$('.gstep button').forEach(b => b.addEventListener('click', () => animateTo(+b.dataset.v * 100)));
    $('.grow__play').addEventListener('click', () => { range.value = 0; grow(0); setTimeout(() => animateTo(300, reduce ? 1 : 5200), 50); });
    grow(0);
    // auto-play once when it scrolls into view
    new IntersectionObserver(([en], ob) => { if (en.isIntersecting) { ob.disconnect(); if (!reduce) setTimeout(() => animateTo(100, 1400), 400); } }, { threshold: .5 }).observe(growSvg);
  }

  /* ---------- TEAM: pencil portraits ---------- */
  const PEOPLE = {
    marta: { skin: '#F3CFAE', hair: '#5A3A28', shirt: '#7FA3E8', back(g, hair) {
      SK.wash(g, SK.poly([[58, 100], [70, 50], [110, 36], [152, 50], [164, 100], [172, 196], [48, 196]], true), hair, { op: .95 });
    }, draw(g, H, hair) {
      SK.wash(g, SK.poly([[64, 96], [74, 64], [110, 54], [148, 66], [158, 96], [130, 78], [96, 76]], true), hair, { op: .95 });
      H.stroke(SK.poly([[58, 100], [70, 50], [110, 36], [152, 50], [164, 100], [170, 190]]));
      H.stroke(SK.poly([[58, 100], [52, 150], [50, 190]]));
      H.stroke(SK.poly([[66, 92], [90, 70], [120, 66], [150, 88]]));
      H.stroke(SK.poly([[150, 116], [166, 76]]), { w: 3, color: '#2F5BEA' }); // pen behind ear
      SK.dot(g, 154, 136, 3.4, '#FF5A1F'); // earring
    } },
    tomas: { skin: '#D9A07A', hair: '#2D2622', shirt: '#9CCB8A', draw(g, H, hair) {
      const top = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; top.push([110 + Math.cos(a) * 52, 92 + Math.sin(a) * 46 + (i % 2 ? -6 : 4)]); }
      SK.wash(g, SK.poly(top, true), hair, { op: .95 }); H.stroke(SK.poly(top));
      SK.wash(g, SK.poly([[66, 128], [80, 168], [110, 178], [140, 168], [154, 128], [140, 150], [110, 156], [80, 150]], true), hair, { op: .8 });
      H.stroke(SK.poly([[66, 128], [80, 168], [110, 178], [140, 168], [154, 128]]), { w: 2 });
      H.stroke(SK.poly([[74, 104], [102, 104], [102, 124], [74, 124]], true), { w: 2.4 });
      H.stroke(SK.poly([[118, 104], [146, 104], [146, 124], [118, 124]], true), { w: 2.4 });
      H.stroke(SK.poly([[102, 112], [118, 112]]), { w: 2 });
    } },
    ana: { skin: '#F6D9C4', hair: '#B5472B', shirt: '#FFE14D', draw(g, H, hair) {
      SK.wash(g, SK.poly([[56, 150], [56, 80], [80, 50], [140, 50], [164, 80], [164, 150], [146, 150], [146, 100], [74, 100], [74, 150]], true), hair, { op: .95 });
      H.stroke(SK.poly([[56, 150], [56, 80], [80, 50], [140, 50], [164, 80], [164, 150]]));
      H.stroke(SK.poly([[64, 86], [110, 74], [156, 86]]), { w: 6, color: '#FF5A1F' }); // headband
      [[88, 128], [94, 132], [84, 134], [128, 128], [134, 132], [124, 134]].forEach(([x, y]) => SK.dot(g, x, y, 1.4, '#9A5A3A'));
      [206, 220].forEach(y => H.stroke(SK.poly([[44, y], [176, y]]), { w: 2, color: '#2F5BEA' })); // striped tee
    } },
    kofi: { skin: '#8E5B3C', hair: '#1E1B18', shirt: '#FF8A5B', draw(g, H, hair) {
      SK.wash(g, SK.poly([[64, 92], [66, 40], [154, 40], [156, 92], [140, 74], [80, 74]], true), hair, { op: .95 });
      H.stroke(SK.poly([[64, 92], [66, 40], [154, 40], [156, 92]]));
      H.stroke(SK.poly([[60, 112], [54, 78], [70, 56]]), { w: 3 }); H.stroke(SK.poly([[160, 112], [166, 78], [150, 56]]), { w: 3 }); // headphones band
      SK.wash(g, SK.ellipse(56, 118, 10, 16, 10), '#2F5BEA', { dx: 1, dy: 1 }); SK.wash(g, SK.ellipse(164, 118, 10, 16, 10), '#2F5BEA', { dx: 1, dy: 1 });
      H.stroke(SK.ellipse(56, 118, 10, 16, 12)); H.stroke(SK.ellipse(164, 118, 10, 16, 12));
    } }
  };
  $$('.face').forEach((btn, idx) => {
    const P = PEOPLE[btn.dataset.face]; if (!P) return;
    SK.rand = mulberry(100 + idx * 17);
    const svg = $('.face__svg', btn), g = el('g', {}, svg);
    const H = { stroke: (p, o = {}) => SK.stroke(g, p, { w: 2.4, ...o }) };
    P.back && P.back(g, P.hair);
    // body + neck
    const SHIRT = SK.poly([[20, 242], [30, 204], [70, 186], [150, 186], [190, 204], [200, 242]], true);
    SK.wash(g, SHIRT, P.shirt); H.stroke(SK.poly([[20, 242], [30, 204], [70, 186], [150, 186], [190, 204], [200, 242]]));
    SK.wash(g, SK.poly([[94, 160], [126, 160], [128, 192], [92, 192]], true), P.skin, { dx: 2, dy: 2 });
    H.stroke(SK.poly([[94, 162], [92, 190]])); H.stroke(SK.poly([[126, 162], [128, 190]]));
    H.stroke(SK.poly([[86, 188], [110, 204], [134, 188]]), { w: 2 });
    // head
    const HEAD = SK.ellipse(110, 116, 46, 56, 26, -Math.PI / 2);
    SK.wash(g, HEAD, P.skin); SK.wash(g, SK.ellipse(64, 120, 8, 12, 10), P.skin, { dx: 2, dy: 2 }); SK.wash(g, SK.ellipse(156, 120, 8, 12, 10), P.skin, { dx: 2, dy: 2 });
    H.stroke(HEAD); H.stroke(SK.poly([[66, 110], [58, 116], [60, 128], [68, 132]])); H.stroke(SK.poly([[154, 110], [162, 116], [160, 128], [152, 132]]));
    P.draw(g, H, P.hair);
    // face features: two expressions
    const a = el('g', { class: 'ex-a' }, g), b = el('g', { class: 'ex-b' }, g);
    const eyes = el('g', { class: 'eyes' }, a); SK.dot(eyes, 88, 114, 3.6); SK.dot(eyes, 132, 114, 3.6);
    SK.stroke(a, SK.poly([[96, 146], [110, 152], [124, 146]]), { w: 2.4 });
    SK.stroke(b, SK.poly([[80, 116], [88, 108], [96, 116]]), { w: 2.6 }); SK.stroke(b, SK.poly([[124, 116], [132, 108], [140, 116]]), { w: 2.6 });
    SK.wash(b, SK.poly([[94, 142], [126, 142], [120, 158], [110, 162], [100, 158]], true), '#B8432E', { dx: 1, dy: 1 });
    SK.stroke(b, SK.poly([[94, 142], [126, 142], [120, 158], [110, 162], [100, 158]], true), { w: 2.2 });
    [a, b].forEach(x => { SK.stroke(x, SK.poly([[80, 100], [88, 97], [97, 100]]), { w: 2 }); SK.stroke(x, SK.poly([[123, 100], [132, 97], [140, 100]]), { w: 2 }); });
    SK.stroke(g, SK.poly([[110, 116], [105, 133], [113, 135]]), { w: 2, op: .8 });
    SK.wash(g, SK.ellipse(82, 136, 9, 6, 8), '#FF9DB5', { dx: 0, dy: 0, op: .6 }); SK.wash(g, SK.ellipse(138, 136, 9, 6, 8), '#FF9DB5', { dx: 0, dy: 0, op: .6 });
  });
  $$('.face').forEach(f => f.addEventListener('click', () => { f.classList.toggle('is-poked'); scratch(.05, .06); blip(700 + Math.random() * 400); }));
  if (!reduce) setInterval(() => { const fs = $$('.face'); const f = fs[Math.floor(Math.random() * fs.length)]; if (!f) return; f.classList.add('blink'); setTimeout(() => f.classList.remove('blink'), 160); }, 1100);
})();

/* services: pencil case */
(() => {
  const data = document.getElementById('sv-data'); if (!data) return;
  const S = JSON.parse(data.textContent), card = document.getElementById('sv-card');
  const pens = [...document.querySelectorAll('.pencil')];
  const show = i => {
    const d = S[i];
    pens.forEach((p, j) => p.setAttribute('aria-selected', j === i));
    card.style.setProperty('--sv', d.c);
    card.querySelector('.svcard__ico use').setAttribute('href', '#' + d.ic);
    card.querySelector('.svcard__n').textContent = d.n;
    card.querySelector('.svcard__d').textContent = d.d;
    card.querySelector('.svcard__l').innerHTML = d.l.map(x => `<li>${x}</li>`).join('');
    card.querySelector('.svcard__t').textContent = d.t;
    card.querySelector('.svcard__f').textContent = d.f;
    card.classList.remove('is-draw'); void card.offsetWidth; card.classList.add('is-draw');
  };
  pens.forEach((p, i) => {
    p.addEventListener('click', () => show(i));
    p.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; const n = (i + k + pens.length) % pens.length; pens[n].focus(); show(n); });
  });
  show(0);
})();

/* section-to-section moments: drawn dividers + varied section entrances */
addEventListener('load', () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger || reduce) return;
  document.querySelectorAll('.divider').forEach(d => {
    const path = d.querySelector('.divider__path'), ico = d.querySelector('.divider__ico'), svg = d.querySelector('svg');
    const len = path.getTotalLength();
    path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    const st = { trigger: d, start: 'top 85%', end: 'bottom 35%', scrub: .5 };
    gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: st });
    const o = { t: 0 };
    gsap.to(o, { t: 1, ease: 'none', scrollTrigger: st, onUpdate: () => {
      const p = path.getPointAtLength(o.t * len), p2 = path.getPointAtLength(Math.min(len, o.t * len + 2));
      const sx = svg.clientWidth / 1300, sy = svg.clientHeight / 120;
      const a = Math.atan2((p2.y - p.y) * sy, (p2.x - p.x) * sx) * 57.3;
      ico.style.transform = `translate(${p.x * sx - 22}px,${p.y * sy - 22}px) rotate(${a}deg)`;
    } });
    gsap.from(d.querySelector('.divider__txt'), { opacity: 0, y: 20, scrollTrigger: { trigger: d, start: 'top 60%' } });
  });
  // light, one-shot entrances (no scrubbing whole sections)
  document.querySelectorAll('.section-head').forEach(h => gsap.from(h.children, { y: 40, opacity: 0, duration: .9, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: h, start: 'top 85%', once: true } }));
  ScrollTrigger.sort(); ScrollTrigger.refresh();
});

/* every pencil slider fills up to its thumb */
document.querySelectorAll('.pencil-range').forEach(r => {
  const f = () => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min));
  r.addEventListener('input', f); f();
});
