/* Inkling — the same section-to-section moment on every inner page:
   a hand-drawn line draws itself between sections, an icon rides it, headings slide in. */
(() => {
  if (!document.body.classList.contains('inner')) return;
  const D = [
    ['squiggle', 'i-pin', 'M0 60 C80 10 140 110 220 60 S360 10 440 60 S580 110 660 60 S800 10 880 60 S1020 110 1100 60 S1240 10 1300 60'],
    ['loops', 'i-plane', 'M0 70 C120 70 160 20 220 40 C280 60 250 110 210 90 C170 70 230 20 320 50 C420 80 520 70 620 60 C700 52 740 10 800 30 C860 50 830 100 790 80 C750 60 820 20 900 45 C1000 75 1150 60 1300 55'],
    ['zigzag', 'i-spark', 'M0 80 L90 30 L180 85 L270 25 L360 80 L450 30 L540 85 L630 25 L720 80 L810 30 L900 85 L990 25 L1080 80 L1170 30 L1300 70'],
    ['wave', 'i-heart', 'M0 50 Q160 110 320 50 T640 50 T960 50 T1300 50'],
  ];
  const secs = [...document.querySelectorAll('main > section, main > a.jfeat, main > article > section')].filter(s => !s.classList.contains('ph') && s.offsetHeight > 120);
  secs.slice(1).forEach((s, i) => {
    if (s.previousElementSibling?.classList.contains('divider')) return;
    const [k, ic, d] = D[i % D.length], el = document.createElement('div');
    el.className = 'divider'; el.dataset.kind = k; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<svg viewBox="0 0 1300 120" preserveAspectRatio="none"><path class="divider__path" d="${d}"/></svg><svg class="ico divider__ico"><use href="#${ic}"/></svg>`;
    s.before(el);
  });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || window.ScrollTrigger) return; // main.js pages animate dividers with ScrollTrigger
  const items = [...document.querySelectorAll('.divider')].map(d => {
    const path = d.querySelector('.divider__path'), ico = d.querySelector('.divider__ico'), svg = d.querySelector('svg');
    const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    return { d, path, ico, svg, len };
  });
  let ticking = false;
  const update = () => {
    ticking = false;
    for (const it of items) {
      const r = it.d.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      const t = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (innerHeight * .5 + r.height)));
      it.path.style.strokeDashoffset = it.len * (1 - t);
      const p = it.path.getPointAtLength(t * it.len), p2 = it.path.getPointAtLength(Math.min(it.len, t * it.len + 2));
      const sx = it.svg.clientWidth / 1300, sy = it.svg.clientHeight / 120;
      it.ico.style.transform = `translate(${p.x * sx - 22}px,${p.y * sy - 22}px) rotate(${Math.atan2((p2.y - p.y) * sy, (p2.x - p.x) * sx) * 57.3}deg)`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener('resize', update); update();
  // headings slide in once
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .3 });
  document.querySelectorAll('.section-head').forEach(h => { h.classList.add('head-anim'); io.observe(h); });
})();
