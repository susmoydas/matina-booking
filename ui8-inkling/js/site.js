/* Inkling — shared behaviour for inner pages (About, Work, Project, 404). */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  if (reduce) $$('.boil').forEach(a => a.remove());

  /* sound (opt-in) */
  let audio = null, soundOn = sessionStorage.getItem('inkling-sound') === '1';
  const soundBtn = $('.sound');
  const blip = (f = 660) => { if (!soundOn) return; audio ||= new AudioContext(); const o = audio.createOscillator(), g = audio.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.08, audio.currentTime); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .18); o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .2); };
  if (soundBtn) { soundBtn.setAttribute('aria-pressed', soundOn); soundBtn.addEventListener('click', () => { soundOn = !soundOn; sessionStorage.setItem('inkling-sound', soundOn ? '1' : '0'); soundBtn.setAttribute('aria-pressed', soundOn); blip(880); }); }

  /* cursor */
  const cursor = $('.cursor');
  addEventListener('pointermove', e => { if (fine && cursor) cursor.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }, { passive: true });

  /* smooth scroll */
  let lenis = null;
  addEventListener('load', () => {
    if (window.Lenis && !reduce) {
      lenis = new Lenis({ lerp: .1 });
      if (window.gsap) { gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update); }
      else (function r(t) { lenis.raf(t); requestAnimationFrame(r); })(0);
    }
  });

  /* entrance + reveals + counters */
  document.body.classList.add('is-ready');
  if (window.gsap && !reduce) gsap.from('.ph__title .w', { yPercent: 110, rotate: 5, duration: 1.1, ease: 'expo.out', stagger: .06, delay: .15 });
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; const el = en.target; io.unobserve(el); el.classList.add('is-in');
    $$('[data-count]', el).forEach(b => { const to = +b.dataset.count, s = performance.now(); (function c(n) { const p = Math.min(1, (n - s) / 1400); b.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + (b.dataset.suffix || ''); if (p < 1) requestAnimationFrame(c); })(s); });
  }), { threshold: .2 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- ABOUT: draggable value notes ---------- */
  const board = $('.board');
  if (board) {
    let top = 10;
    // narrow screens: stack the notes so none start off-board
    if (innerWidth < 900) $$('.vnote', board).forEach((n, i) => { n.style.left = (i % 2 ? 24 : 4) + '%'; n.style.top = (3 + i * 23) + '%'; });
    const bindNote = n => {
      let lastX = 0;
      let sx, sy, ox, oy, drag = false;
      const pos = () => [parseFloat(n.style.left), parseFloat(n.style.top)];
      n.addEventListener('pointerdown', e => {
        drag = true; n.setPointerCapture(e.pointerId); n.style.zIndex = ++top; n.classList.add('is-drag');
        [ox, oy] = pos(); sx = lastX = e.clientX; sy = e.clientY; blip(520);
      });
      n.addEventListener('pointermove', e => {
        if (!drag) return; const r = board.getBoundingClientRect();
        const x = Math.max(0, Math.min(96 - n.offsetWidth / r.width * 100, ox + (e.clientX - sx) / r.width * 100));
        const y = Math.max(0, Math.min(96 - n.offsetHeight / r.height * 100, oy + (e.clientY - sy) / r.height * 100));
        n.style.left = x + '%'; n.style.top = y + '%';
        const v = Math.max(-12, Math.min(12, (e.clientX - lastX) * .8)); lastX = e.clientX; n.style.rotate = v + 'deg';
      });
      const end = () => { if (drag) { drag = false; n.classList.remove('is-drag'); n.style.rotate = ''; blip(420); window.InkSound && InkSound.tap(.05, .06); } };
      n.addEventListener('pointerup', end); n.addEventListener('pointercancel', end);
      n.addEventListener('keydown', e => {
        const k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key]; if (!k) return;
        e.preventDefault(); const [x, y] = pos(); n.style.left = (x + k[0]) + '%'; n.style.top = (y + k[1]) + '%'; n.style.zIndex = ++top;
      });
    };
    $$('.vnote', board).forEach(bindNote);
    // write your own value
    const add = $('.vadd');
    if (add) add.addEventListener('submit', e => {
      e.preventDefault();
      const t = add.querySelector('[name=t]'), d = add.querySelector('[name=d]'), c = add.querySelector('[name=c]:checked');
      if (!t.value.trim()) { t.focus(); return; }
      const n = document.createElement('div'); n.className = 'vnote vnote--new'; n.tabIndex = 0;
      n.style.cssText = `left:${20 + Math.random() * 40}%;top:${15 + Math.random() * 40}%;--r:${(Math.random() * 8 - 4).toFixed(1)}deg;--c:${c ? c.value : '#FFE14D'};z-index:${++top}`;
      n.innerHTML = '<b></b><p></p><span class="hand vnote__by">— you, just now</span>';
      n.querySelector('b').textContent = t.value.trim(); n.querySelector('p').textContent = d.value.trim();
      board.appendChild(n); bindNote(n); add.reset(); t.focus();
      window.InkSound && InkSound.tap(.08, .16); blip(900);
      const cnt = $('.vadd__n'); if (cnt) cnt.textContent = $$('.vnote', board).length;
    });
    const shuffle = $('.board-tidy');
    shuffle && shuffle.addEventListener('click', () => { $$('.vnote', board).forEach((n, i) => { n.style.left = (4 + (i % 2) * 48 + Math.random() * 6) + '%'; n.style.top = (6 + Math.floor(i / 2) * 46 + Math.random() * 6) + '%'; }); blip(700); });
  }

  /* timeline: drag to scroll */
  const tl = $('.tline');
  if (tl) {
    let down = false, sx = 0, sl = 0;
    tl.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sl = tl.scrollLeft; tl.classList.add('is-grab'); });
    addEventListener('pointermove', e => { if (down) tl.scrollLeft = sl - (e.clientX - sx); });
    addEventListener('pointerup', () => { down = false; tl.classList.remove('is-grab'); });
  }

  /* ---------- WORK: filters ---------- */
  const grid = $('.wgrid');
  if (grid) {
    const cards = $$('.wcard', grid);
    $$('.filters button').forEach(b => b.addEventListener('click', () => {
      $$('.filters button').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
      const f = b.dataset.f;
      const first = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
      cards.forEach(c => c.hidden = !(f === 'all' || c.dataset.tags.includes(f)));
      if (!reduce) cards.forEach(c => { if (c.hidden) return; const a = first.get(c), z = c.getBoundingClientRect(); const dx = a.left - z.left, dy = a.top - z.top; const fresh = a.width === 0; c.animate(fresh ? [{ opacity: 0, transform: 'scale(.85) rotate(-4deg)' }, { opacity: 1, transform: 'none' }] : [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 550, easing: 'cubic-bezier(.22,1,.36,1)' }); });
      $('.wcount').textContent = cards.filter(c => !c.hidden).length; blip(600);
    }));
  }

  /* ---------- PROJECT: sketch vs final slider ---------- */
  const cmp = $('.compare');
  if (cmp) {
    const range = $('.compare__range', cmp);
    const set = v => { cmp.style.setProperty('--p', v + '%'); };
    range.addEventListener('input', () => set(range.value)); set(range.value);
  }

  /* ---------- 404: rub out the scribble ---------- */
  const rub = $('.rub');
  if (rub) {
    const c = rub, g = c.getContext('2d'); let dpr = 1, down = false, rubbed = 0;
    function paint() {
      dpr = Math.min(2, devicePixelRatio || 1); const r = c.getBoundingClientRect(); c.width = r.width * dpr; c.height = r.height * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.fillStyle = '#FFFDF7'; g.fillRect(0, 0, r.width, r.height);
      g.strokeStyle = '#5E5A52'; g.lineCap = 'round';
      for (let i = 0; i < 140; i++) { g.lineWidth = 1 + Math.random() * 2.5; g.globalAlpha = .25 + Math.random() * .5; g.beginPath(); let x = Math.random() * r.width, y = Math.random() * r.height; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - .5) * 160; y += (Math.random() - .5) * 90; g.quadraticCurveTo(x + 30, y - 30, x, y); } g.stroke(); }
      g.globalAlpha = 1; g.fillStyle = '#1B1A17'; g.font = '600 28px Caveat, cursive'; g.textAlign = 'center'; g.fillText('rub me out ✎', r.width / 2, r.height / 2);
    }
    const erase = e => { window.InkSound && InkSound.move(e.clientX, e.clientY); const r = c.getBoundingClientRect(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(e.clientX - r.left, e.clientY - r.top, 34, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over'; if (++rubbed === 60) { c.classList.add('is-gone'); blip(990); } };
    c.addEventListener('pointerdown', e => { down = true; c.setPointerCapture(e.pointerId); erase(e); });
    c.addEventListener('pointermove', e => down && erase(e));
    c.addEventListener('pointerup', () => down = false);
    $('.rub-skip') && $('.rub-skip').addEventListener('click', () => c.classList.add('is-gone'));
    document.fonts ? document.fonts.ready.then(paint) : paint();
  }
})();

/* services: napkin estimate */
(() => {
  const f = document.querySelector('.est__form'); if (!f) return;
  const lo = document.querySelector('.est-lo'), hi = document.querySelector('.est-hi'), wk = document.querySelector('.est-wk'), stack = document.querySelector('.napkin__stack');
  const C = { 18: '#FFE14D', 24: '#FF9DB5', 8: '#A9C7FF', 12: '#C8E6B5' };
  const calc = () => {
    const picked = [...f.querySelectorAll('.tick input:checked')].map(i => +i.value);
    const sz = +f.querySelector('[name=sz]:checked').value;
    const base = picked.reduce((a, b) => a + b, 0) * sz * (picked.length > 1 ? .9 : 1);
    lo.textContent = Math.round(base); hi.textContent = Math.round(base * 1.35);
    const w = Math.max(...picked.map(v => ({ 18: 8, 24: 11, 8: 5, 12: 7 })[v]), 0) * sz;
    wk.textContent = picked.length ? `${Math.max(2, Math.round(w * .8))}–${Math.round(w * 1.25 + picked.length)}` : '0';
    stack.innerHTML = picked.map(v => `<i style="--c:${C[v]};height:${Math.min(100, v * 3 * sz)}%"></i>`).join('') || '<i style="--c:#eee;height:8%"></i>';
  };
  f.addEventListener('change', () => { calc(); window.InkSound && InkSound.tap(.07, .12); }); calc();
})();

/* contact: letter validation + studio open/closed */
(() => {
  const form = document.querySelector('.letter');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const st = form.querySelector('.letter__status'), bad = [...form.querySelectorAll('[required]')].filter(i => !i.checkValidity());
    form.querySelectorAll('[required]').forEach(i => i.setAttribute('aria-invalid', !i.checkValidity()));
    if (bad.length) { st.textContent = 'just need your name and a real email ✎'; bad[0].focus(); return; }
    st.textContent = 'sealed & sent! we reply within a day ✶'; form.classList.add('is-sent');
  });
  const clock = document.querySelector('.studio-clock'); if (!clock) return;
  const state = document.querySelector('.studio-state'), wrap = document.querySelector('.studio__open');
  const tick = () => {
    const now = new Date(), t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hour: '2-digit', minute: '2-digit', weekday: 'short' }).formatToParts(now);
    const get = k => t.find(p => p.type === k).value, h = +get('hour'), day = get('weekday');
    clock.textContent = `${get('hour')}:${get('minute')}`;
    const open = !['Sat', 'Sun'].includes(day) && h >= 9 && h < 18;
    wrap.classList.toggle('is-open', open);
    state.textContent = open ? 'lights on — we\'re drawing right now' : 'lights off — we\'ll reply first thing';
  };
  tick(); setInterval(tick, 30000);
})();

/* journal: filter chips */
(() => {
  const bar = document.querySelector('.jfilters'); if (!bar) return;
  const cards = [...document.querySelectorAll('.jcard')];
  bar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    bar.querySelectorAll('button').forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); });
    cards.forEach(c => { const show = b.dataset.f === 'all' || c.dataset.tags === b.dataset.f; c.hidden = !show; if (show) c.animate([{ opacity: 0, transform: 'translateY(16px) rotate(-3deg)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.22,1,.36,1)' }); });
    window.InkSound && InkSound.tap(.05, .08);
  });
})();
