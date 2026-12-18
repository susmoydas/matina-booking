/* Inkling — "pick up the pencil": draw anywhere on any page.
   Strokes are stored in page coordinates, so they stay on the content they were drawn on. */
(() => {
  const KEY = 'inkling-doodle:' + location.pathname;
  const COLORS = ['#1B1A17', '#FF5A1F', '#2F5BEA'];
  let strokes = []; try { strokes = JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) {}
  let on = false, color = COLORS[1], cur = null, dirty = true;

  const cv = document.createElement('canvas'); cv.className = 'doodle-layer'; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  const ui = document.createElement('div'); ui.className = 'doodle-ui';
  ui.innerHTML = `<button class="doodle-ui__pen" type="button" aria-pressed="false" aria-label="Pick up the pencil and draw on the page">
      <svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32 L11 24 L27 8 L32 13 L16 29 Z" fill="#FFE14D"/><path d="M27 8 L32 13" /><path d="M8 32 L11 24 L16 29 Z" fill="#F3D3A3"/><path d="M8 32 L9.5 28 L12 30.5 Z" fill="#1B1A17"/></svg>
      <span class="hand">draw anywhere</span></button>
    <div class="doodle-ui__tools" hidden>
      ${COLORS.map((c, i) => `<button class="doodle-ui__c${i === 1 ? ' is-on' : ''}" type="button" style="--c:${c}" data-c="${c}" aria-label="Colour ${i + 1}"></button>`).join('')}
      <button class="doodle-ui__t" type="button" data-a="undo">undo</button>
      <button class="doodle-ui__t" type="button" data-a="clear">clear</button>
    </div>`;
  document.body.append(cv, ui);
  const penBtn = ui.querySelector('.doodle-ui__pen'), tools = ui.querySelector('.doodle-ui__tools');

  let dpr = 1;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; dirty = true; };
  size(); addEventListener('resize', size);
  // x is stored as a fraction of the page width so marks survive resizes
  const toPage = e => [e.clientX / innerWidth, e.clientY + scrollY];
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(strokes.slice(-120))); } catch (e) {} };

  function draw() {
    if (dirty) {
      dirty = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
      g.lineCap = g.lineJoin = 'round';
      const top = scrollY - 40, bot = scrollY + innerHeight + 40;
      for (const s of strokes.concat(cur ? [cur] : [])) {
        if (s.max < top || s.min > bot || s.p.length < 2) continue;
        g.strokeStyle = s.c; g.lineWidth = s.w; g.beginPath();
        s.p.forEach(([x, y], i) => { const X = x * innerWidth, Y = y - scrollY; i ? g.lineTo(X, Y) : g.moveTo(X, Y); });
        g.stroke();
      }
    }
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
  addEventListener('scroll', () => { dirty = true; }, { passive: true });

  const set = v => {
    on = v; document.documentElement.classList.toggle('is-doodling', on);
    penBtn.setAttribute('aria-pressed', on); tools.hidden = !on;
    penBtn.querySelector('span').textContent = on ? 'done drawing' : 'draw anywhere';
  };
  penBtn.addEventListener('click', () => { set(!on); if (on && window.InkSound && !InkSound.enabled()) penBtn.querySelector('span').textContent = 'tip: turn sound on ♪'; });
  addEventListener('keydown', e => { if (e.key === 'Escape' && on) set(false); });
  tools.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { color = b.dataset.c; tools.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('is-on', x === b)); }
    if (b.dataset.a === 'undo') strokes.pop();
    if (b.dataset.a === 'clear') strokes = [];
    save(); dirty = true;
  });
  cv.addEventListener('pointerdown', e => {
    if (!on) return; cv.setPointerCapture(e.pointerId);
    window.InkSound && InkSound.start(e.clientX, e.clientY);
    const p = toPage(e); cur = { c: color, w: color === COLORS[0] ? 3 : 5, p: [p], min: p[1], max: p[1] };
  });
  cv.addEventListener('pointermove', e => {
    if (!cur) return; window.InkSound && InkSound.move(e.clientX, e.clientY); const p = toPage(e); cur.p.push(p); cur.min = Math.min(cur.min, p[1]); cur.max = Math.max(cur.max, p[1]); dirty = true;
  });
  const end = () => { window.InkSound && InkSound.stop(); if (cur && cur.p.length > 1) { strokes.push(cur); save(); } cur = null; dirty = true; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
})();
