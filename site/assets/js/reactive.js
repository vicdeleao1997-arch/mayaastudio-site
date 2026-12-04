// MAYAA STUDIO · camada reativa (v7, 04/12/2026): luz que segue o cursor em cartões e botões,
// inclinação 3D suave nos cartões e ímã em todos os botões. Respeita prefers-reduced-motion e toque.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer:fine)').matches;
  if (reduce || !fine || !window.gsap) return;
  document.documentElement.classList.add('is-reactive');

  // 1) brilho especular: --mx/--my em todo elemento com luz
  const lit = document.querySelectorAll('.btn, .glass, .tri__card, .row-card, .dash__card, .stack__card, .stat, .faq details');
  lit.forEach(el => {
    el.classList.add('rx-lit');
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  });

  // 2) inclinação 3D (só em cartões que não têm animação de rolagem própria)
  document.querySelectorAll('.tri__card, .row-card, .dash__card').forEach(el => {
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, 'rotationX', { duration: .6, ease: 'power3' });
    const ry = gsap.quickTo(el, 'rotationY', { duration: .6, ease: 'power3' });
    const max = el.classList.contains('row-card') ? 3 : 6;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - .5) * max * 2);
      rx(-((e.clientY - r.top) / r.height - .5) * max * 2);
    }, { passive: true });
    el.addEventListener('pointerleave', () => { rx(0); ry(0); });
  });

  // 3) ímã em todos os botões (os que já têm data-magnetic ficam com o motion.js)
  document.querySelectorAll('.btn:not([data-magnetic])').forEach(b => {
    const xTo = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .18); yTo((e.clientY - r.top - r.height / 2) * .28); });
    b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });
})();
