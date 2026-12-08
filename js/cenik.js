/* Ceník: pás vystouplých cenovek, který se posouvá do stran.
   Počítač: tah myší, šipky vedle průběhu, kolečko nebo touchpad. Mobil: prstem.
   Nová značka: na počítači se karta naklání za myší a lesk jde za kurzorem. */
(function () {
  const pas = document.querySelector('.cenik');
  if (pas) {
    const prubeh = document.querySelector('.cenik-prubeh span');
    const [zpet, dal] = document.querySelectorAll('.cenik-ovladani .kulata');
    const krok = () => pas.querySelector('.cenovka').offsetWidth + parseFloat(getComputedStyle(pas).columnGap || 24);
    function stav() {
      const max = pas.scrollWidth - pas.clientWidth, p = max > 0 ? pas.scrollLeft / max : 0;
      const sirka = Math.max(12, pas.clientWidth / pas.scrollWidth * 100);
      prubeh.style.width = sirka + '%'; prubeh.style.left = (p * (100 - sirka)) + '%';
      zpet.disabled = pas.scrollLeft < 4; dal.disabled = pas.scrollLeft > max - 4;
    }
    pas.addEventListener('scroll', stav, { passive: true });
    addEventListener('resize', stav); stav();
    [zpet, dal].forEach(b => b.addEventListener('click', () => pas.scrollBy({ left: krok() * +b.dataset.smer, behavior: 'smooth' })));
    pas.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); pas.scrollBy({ left: krok() * (e.key === 'ArrowRight' ? 1 : -1), behavior: 'smooth' }); }
    });
    // tah myší
    let tah = null;
    pas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      tah = { x: e.clientX, s: pas.scrollLeft, pohnul: false };
    });
    addEventListener('pointermove', e => {
      if (!tah) return;
      const dx = e.clientX - tah.x;
      if (!tah.pohnul && Math.abs(dx) > 5) { tah.pohnul = true; pas.classList.add('tahne'); }
      if (tah.pohnul) pas.scrollLeft = tah.s - dx;
    });
    addEventListener('pointerup', () => {
      if (!tah) return;
      if (tah.pohnul) {
        pas.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); }, { capture: true, once: true });
        const k = krok(), cil = Math.round(pas.scrollLeft / k) * k;
        pas.classList.remove('tahne'); pas.scrollTo({ left: cil, behavior: 'smooth' });
      }
      tah = null;
    });
  }

  // klik na cenovku vede rovnou na formulář a předvyplní v něm službu
  function poptej(nazev) {
    window.vybranaSluzba = nazev;
    document.dispatchEvent(new CustomEvent('vybrana-sluzba', { detail: nazev }));
    const cil = document.getElementById('kontakt');
    if (cil) cil.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('.cenovka').forEach(c => {
    c.addEventListener('click', () => poptej(c.dataset.sluzba));
    c.addEventListener('keydown', e => { if (e.key === 'Enter') poptej(c.dataset.sluzba); });
  });
  const tlacitkoNZ = document.querySelector('.nova-znacka .btn');
  if (tlacitkoNZ) tlacitkoNZ.addEventListener('click', () => { window.vybranaSluzba = 'Nová značka'; document.dispatchEvent(new CustomEvent('vybrana-sluzba', { detail: 'Nová značka' })); });

  const karta = document.querySelector('.nova-znacka');
  const mys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  // Nová značka: v klidu menší, bez popisu. Popis vyjede po najetí myší (počítač) nebo klepnutí (mobil).
  if (karta) {
    const nastav = o => { karta.classList.toggle('otevrena', o); karta.setAttribute('aria-expanded', o); };
    if (mys) { karta.addEventListener('pointerenter', () => nastav(true)); karta.addEventListener('pointerleave', () => nastav(false)); }
    karta.addEventListener('click', e => { if (e.target.closest('a')) return; nastav(mys ? true : !karta.classList.contains('otevrena')); });
    karta.addEventListener('focusin', () => nastav(true));
    karta.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === karta) nastav(!karta.classList.contains('otevrena')); });
  }
  if (karta && mys && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    karta.addEventListener('pointermove', e => {
      const r = karta.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      karta.classList.add('nad');
      karta.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
      karta.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
      karta.style.setProperty('--lx', (x * 100).toFixed(1) + '%');
      karta.style.setProperty('--ly', (y * 100).toFixed(1) + '%');
    });
    karta.addEventListener('pointerleave', () => {
      karta.classList.remove('nad');
      ['--rx', '--ry'].forEach(v => karta.style.setProperty(v, '0deg'));
      karta.style.setProperty('--lx', '30%'); karta.style.setProperty('--ly', '20%');
    });
  }
})();
