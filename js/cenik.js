/* Ceník: lístek služeb, který se rozbaluje po kliknutí */
/* Lístek služeb: klik otevře delší popis a cenu, otevřená je vždy jen jedna */
(function () {
  const polozky = document.querySelectorAll('.listek-polozka');
  polozky.forEach(p => {
    const h = p.querySelector('.listek-hlava');
    h.addEventListener('click', () => {
      const otevrit = !p.classList.contains('otevrena');
      p.parentElement.querySelectorAll('.listek-polozka').forEach(q => { q.classList.remove('otevrena'); q.querySelector('.listek-hlava').setAttribute('aria-expanded', 'false'); });
      if (otevrit) { p.classList.add('otevrena'); h.setAttribute('aria-expanded', 'true'); }
    });
  });
  document.querySelectorAll('.listek-poptat').forEach(a => a.addEventListener('click', () => {
    window.vybranaSluzba = a.dataset.sluzba;
    document.dispatchEvent(new CustomEvent('vybrana-sluzba', { detail: a.dataset.sluzba }));
  }));
})();

/* Nová značka: seznam „Co dostanete“ se rozbalí po kliknutí na tlačítko */
document.querySelectorAll('.listek-rozbal').forEach(b => {
  const telo = document.getElementById(b.getAttribute('aria-controls'));
  b.addEventListener('click', () => {
    const o = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', o); telo.classList.toggle('otevrene', o);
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
