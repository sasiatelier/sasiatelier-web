/* Ceník: lístek služeb, který se rozbaluje po kliknutí */
/* Když se nad kliknutou položkou zavře jiná, stránka by poskočila a položka ujela pod prstem
   (Safari na iPhonu neumí scroll anchoring). Po dobu animace ji proto držíme na stejném místě. */
function drzMisto(el) {
  const start = el.getBoundingClientRect().top, konec = performance.now() + 700;
  (function krok() {
    const posun = el.getBoundingClientRect().top - start;
    if (Math.abs(posun) > .5) window.scrollBy({ top: posun, behavior: 'instant' });
    if (performance.now() < konec) requestAnimationFrame(krok);
  })();
}

/* Lístek služeb: klik otevře delší popis a cenu, otevřená je vždy jen jedna */
(function () {
  const polozky = document.querySelectorAll('.listek-polozka');
  polozky.forEach(p => {
    const h = p.querySelector('.listek-hlava');
    h.addEventListener('click', () => {
      drzMisto(h);
      const otevrit = !p.classList.contains('otevrena');
      polozky.forEach(q => { q.classList.remove('otevrena'); q.querySelector('.listek-hlava').setAttribute('aria-expanded', 'false'); });
      if (otevrit) { p.classList.add('otevrena'); h.setAttribute('aria-expanded', 'true'); }
    });
  });
  document.querySelectorAll('.listek-poptat').forEach(a => a.addEventListener('click', () => {
    window.vybranaSluzba = a.dataset.sluzba;
    document.dispatchEvent(new CustomEvent('vybrana-sluzba', { detail: a.dataset.sluzba }));
  }));
})();

/* Nová značka: seznam „Co dostanete“ se rozbalí po kliknutí na tlačítko */
document.querySelectorAll('.listek-rozbal, .citace-odkaz').forEach(b => {
  const telo = document.getElementById(b.getAttribute('aria-controls'));
  b.addEventListener('click', () => {
    const o = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', o); telo.classList.toggle('otevrene', o);
    if (b.classList.contains('citace-odkaz')) b.textContent = o ? 'Skrýt referenci' : 'Celá reference';
  });
});

/* Odkaz na konkrétní službu (třeba Audit z úvodu): sjede k ceníku a položku rovnou otevře */
document.querySelectorAll('[data-otevrit]').forEach(a => a.addEventListener('click', e => {
  const telo = document.getElementById(a.dataset.otevrit), p = telo && telo.closest('.listek-polozka');
  if (!p) return;
  e.preventDefault();
  if (!p.classList.contains('otevrena')) p.querySelector('.listek-hlava').click();
  p.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
}));

/* Příchod z odkazu zvenku (třeba sasiatelier.cz/#sluzba-7 z Instagramu): položku po načtení otevře a ukáže */
(function () {
  const id = decodeURIComponent(location.hash.slice(1));
  const telo = id && document.getElementById(id), p = telo && telo.closest('.listek-polozka');
  if (!p) return;
  addEventListener('load', () => {
    if (!p.classList.contains('otevrena')) p.querySelector('.listek-hlava').click();
    setTimeout(() => p.scrollIntoView({ behavior: 'auto', block: 'center' }), 800);
  });
})();
