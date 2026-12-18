/* Inkling — paper page-turn transition + page-turn section entrances, shared by every page. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sheet = document.createElement('div');
  sheet.className = 'pturn'; sheet.setAttribute('aria-hidden', 'true');
  sheet.innerHTML = '<div class="pturn__page"><span class="pturn__txt">turning the page…</span></div>';
  document.body.appendChild(sheet);

  // arriving: the sheet that covered the old page lifts off to the left
  if (sessionStorage.getItem('inkling-nav') && !reduce) {
    sessionStorage.removeItem('inkling-nav');
    sheet.classList.add('is-cover');
    setTimeout(() => sheet.classList.replace('is-cover', 'is-out'), 40);
    setTimeout(() => sheet.className = 'pturn', 1400); // safety net
    sheet.addEventListener('animationend', () => sheet.classList.remove('is-out'), { once: true });
  }

  // leaving: a fresh sheet turns over from the right edge, then go
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || url.pathname === location.pathname) return;
    if (reduce) return;
    e.preventDefault();
    sheet.classList.add('is-in');
    window.InkSound && InkSound.tap && InkSound.tap(.1, .35);
    sessionStorage.setItem('inkling-nav', '1');
    setTimeout(() => { location.href = url.href; }, 720);
  });
  addEventListener('pageshow', e => { if (e.persisted) sheet.className = 'pturn'; });

  // sections land like a page being turned onto the stack
  if (reduce || !('IntersectionObserver' in window)) return;
  const secs = [...document.querySelectorAll('main > section, main > .jfeat')].filter(s => !s.matches('.hero, .ph, .work'));
  secs.forEach(s => s.classList.add('pflip'));
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  secs.forEach(s => io.observe(s));
})();
