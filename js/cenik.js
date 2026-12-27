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

/* Otevře službu v ceníku a sjede k jejímu názvu. Neotevírá se kliknutím na položku: drzMisto by
   stránku 700 ms držel na místě a posun by zrušil. Rozbalení je tu bez animace, ať se cíl při posunu nehýbe. */
function ukazSluzbu(id, plynule) {
  const telo = document.getElementById(id), p = telo && telo.closest('.listek-polozka');
  if (!p) return false;
  const h = p.querySelector('.listek-hlava'), d = document.documentElement;
  d.classList.add('cenik-hned');
  document.querySelectorAll('.listek-polozka').forEach(q => {
    q.classList.toggle('otevrena', q === p);
    q.querySelector('.listek-hlava').setAttribute('aria-expanded', q === p);
  });
  void p.offsetHeight;                            // rozložení se přepočítá ještě před posunem
  requestAnimationFrame(() => d.classList.remove('cenik-hned'));
  h.focus({ preventScroll: true });
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  p.scrollIntoView({ behavior: plynule && !klid ? 'smooth' : 'instant', block: 'start' });
  return true;
}

/* Odkaz na konkrétní službu (rozcestník nad ceníkem, Pohled zvenku v úvodu) */
document.querySelectorAll('[data-otevrit]').forEach(a => a.addEventListener('click', e => {
  if (ukazSluzbu(a.dataset.otevrit, true)) e.preventDefault();
}));

/* Příchod z odkazu zvenku (třeba sasiatelier.cz/#sluzba-7 z Instagramu): položku po načtení otevře a ukáže */
(function () {
  const id = decodeURIComponent(location.hash.slice(1));
  const telo = id && document.getElementById(id);
  if (!telo || !telo.closest('.listek-polozka')) return;
  // stránka se po načtení ještě chvíli skládá, proto se poloha jednou dorovná, pokud už člověk sám neposunul
  let zasah = false;
  ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, () => { zasah = true; }, { once: true, passive: true }));
  addEventListener('load', () => [800, 1600].forEach(cas => setTimeout(() => { if (!zasah) ukazSluzbu(id, false); }, cas)));
})();
