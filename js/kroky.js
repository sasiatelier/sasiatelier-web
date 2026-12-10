/* Kroky spolupráce: všechny jsou otevřené s textem.
   Kresba kolem „wow“ (elipsa a šipka) se dokreslí, když třetí krok vjede do obrazovky. */
(function () {
  const kroky = [...document.querySelectorAll('.krok')];
  if (!kroky.length) return;
  kroky.slice(0, -1).forEach(k => k.classList.add('otevreny'));
  const wow = kroky[kroky.length - 1];
  if (!('IntersectionObserver' in window)) { wow.classList.add('otevreny'); return; }
  const io = new IntersectionObserver(e => e.forEach(x => {
    if (x.isIntersecting) { setTimeout(() => wow.classList.add('otevreny'), 300); io.disconnect(); }
  }), { threshold: .6 });
  io.observe(wow);
})();
