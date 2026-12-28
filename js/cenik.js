(function () {
  document.querySelectorAll('.listek-polozka').forEach(p => {
    const h = p.querySelector('.listek-hlava');
    h.addEventListener('click', () => h.setAttribute('aria-expanded', p.classList.toggle('otevrena')));
  });
  document.querySelectorAll('.listek-poptat').forEach(a => a.addEventListener('click', () => {
    window.vybranaSluzba = a.dataset.sluzba;
    document.dispatchEvent(new CustomEvent('vybrana-sluzba', { detail: a.dataset.sluzba }));
  }));
})();
document.querySelectorAll('.listek-rozbal, .citace-odkaz').forEach(b => {
  const telo = document.getElementById(b.getAttribute('aria-controls'));
  b.addEventListener('click', () => {
    const o = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', o); telo.classList.toggle('otevrene', o);
    if (b.classList.contains('citace-odkaz')) b.textContent = o ? 'Skrýt referenci' : 'Celá reference';
  });
});
function ukazSluzbu(id, plynule) {
  const telo = document.getElementById(id), p = telo && telo.closest('.listek-polozka');
  if (!p) return false;
  const h = p.querySelector('.listek-hlava'), d = document.documentElement;
  d.classList.add('cenik-hned');
  document.querySelectorAll('.listek-polozka').forEach(q => {
    q.classList.toggle('otevrena', q === p);
    q.querySelector('.listek-hlava').setAttribute('aria-expanded', q === p);
  });
  void p.offsetHeight;
  requestAnimationFrame(() => d.classList.remove('cenik-hned'));
  h.focus({ preventScroll: true });
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  p.scrollIntoView({ behavior: plynule && !klid ? 'smooth' : 'instant', block: 'start' });
  return true;
}
document.querySelectorAll('[data-otevrit]').forEach(a => a.addEventListener('click', e => {
  if (ukazSluzbu(a.dataset.otevrit, true)) e.preventDefault();
}));
(function () {
  const id = decodeURIComponent(location.hash.slice(1));
  const telo = id && document.getElementById(id);
  if (!telo || !telo.closest('.listek-polozka')) return;
  let zasah = false;
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { zasah = true; }, { once: true, passive: true }));
  addEventListener('load', () => [800, 1600].forEach(cas => setTimeout(() => { if (!zasah) ukazSluzbu(id, false); }, cas)));
})();
document.querySelectorAll('a[href^="#"]:not([data-otevrit]):not(.preskocit)').forEach(a => a.addEventListener('click', () => {
  const cil = document.getElementById(a.getAttribute('href').slice(1));
  if (!cil) return;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches, udalosti = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
  let zasah = false, y = scrollY, stoji = 0, t0 = performance.now();
  const stop = () => { zasah = true; };
  setTimeout(() => udalosti.forEach(u => addEventListener(u, stop, { once: true, passive: true })), 50);
  const uklid = () => udalosti.forEach(u => removeEventListener(u, stop));
  const hlidej = setInterval(() => {
    stoji = scrollY === y ? stoji + 1 : 0; y = scrollY;
    if (zasah || performance.now() - t0 > 5000) { clearInterval(hlidej); uklid(); return; }
    if (stoji < 4 || performance.now() - t0 < 400) return;
    clearInterval(hlidej); uklid();
    const s = getComputedStyle(cil), odsazeni = parseFloat(s.scrollMarginTop) + (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
    const chybi = cil.getBoundingClientRect().top - odsazeni, naKonci = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    if (Math.abs(chybi) > 3 && !(naKonci && chybi > 0)) cil.scrollIntoView({ behavior: klid ? 'instant' : 'smooth', block: 'start' });
  }, 50);
}));
(function () {
  const okno = document.querySelector('.uvnitr-okno');
  if (!okno) return;
  const pas = okno.querySelector('img'), pauza = document.querySelector('.uvnitr-pauza');
  let zastaveno = matchMedia('(prefers-reduced-motion: reduce)').matches, videt = false;
  function stav() {
    if (!zastaveno) okno.classList.add('jede');
    okno.classList.toggle('stoji', zastaveno || !videt);
    pauza.textContent = zastaveno ? 'Přehrát' : 'Zastavit';
  }
  new ResizeObserver(() => pas.offsetHeight && okno.style.setProperty('--konec', okno.offsetHeight - pas.offsetHeight + 'px')).observe(okno);
  new IntersectionObserver(e => { videt = e[e.length - 1].isIntersecting; stav(); }).observe(okno);
  pauza.addEventListener('click', () => { zastaveno = !zastaveno; stav(); });
  stav();
})();
