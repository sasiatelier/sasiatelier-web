/* Dvě věci pro posun stránky:
   1. Nově otevřená stránka bez kotvy v adrese začne nahoře. Chrome a Safari na iPhonu ji jinak
      někdy otevřou o kus níž. Tlačítko Zpět a obnovení stránky necháváme být, ať vrací tam, kde člověk byl.
   2. Kulaté tlačítko vpravo dole, které vrátí na začátek. Ukáže se až po první obrazovce. */
(function () {
  const d = document.documentElement;
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const nove = !location.hash && (!nav || nav.type === 'navigate');
  const nahoru = () => {
    const puvodni = d.style.scrollBehavior;
    d.style.scrollBehavior = 'auto';
    scrollTo(0, 0);
    d.style.scrollBehavior = puvodni;
  };
  // když člověk mezitím sám posune, jeho pozici už nepřebíjíme
  let zasah = false;
  ['wheel', 'touchstart', 'keydown'].forEach(t => addEventListener(t, () => { zasah = true; }, { once: true, passive: true }));
  if (nove) {
    nahoru();
    addEventListener('load', () => { if (scrollY > 0 && !zasah && performance.now() < 3000) nahoru(); }, { once: true });
  }

  const klid = matchMedia('(prefers-reduced-motion: reduce)');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'kulata nahoru';
  b.setAttribute('aria-label', 'Nahoru na začátek');
  b.innerHTML = '<span aria-hidden="true">↑</span>';
  document.body.appendChild(b);

  let t = false;
  const stav = () => { t = false; b.classList.toggle('je-videt', scrollY > innerHeight); };
  addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(stav); } }, { passive: true });
  stav();

  b.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: klid.matches ? 'auto' : 'smooth' });
    const prvni = document.querySelector('a[href], button:not(.nahoru)');
    if (prvni) prvni.focus({ preventScroll: true });
  });
})();
