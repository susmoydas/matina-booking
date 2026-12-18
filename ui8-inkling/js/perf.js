/* Inkling — freeze the boiling-line filter while scrolling so scroll stays at 60fps */
(() => {
  const defs = document.querySelector('svg.defs'); if (!defs || !defs.pauseAnimations) return;
  let t = 0;
  addEventListener('scroll', () => { defs.pauseAnimations(); clearTimeout(t); t = setTimeout(() => defs.unpauseAnimations(), 180); }, { passive: true });
  document.addEventListener('visibilitychange', () => document.hidden ? defs.pauseAnimations() : defs.unpauseAnimations());
})();
