/* Nejbližší volný termín u kontaktu.
   Sám ukazuje příští měsíc a každý měsíc se posune o jeden dál.
   Když máte plno, přepište tady první volný měsíc (rok-měsíc). Dokud nenastane, web ho drží,
   potom se zase posouvá sám. */
const PRVNI_VOLNY = '2027-02';

function volnyTermin(dnes, prvni) {
  const m = dnes.getFullYear() * 12 + dnes.getMonth() + 1;      // příští měsíc, počítáno od nuly
  const [r, k] = prvni.split('-').map(Number);
  const t = Math.max(m, r * 12 + k - 1 || 0);
  return ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'][t % 12] + '\u00A0' + Math.floor(t / 12);
}
(function () {
  const el = document.getElementById('volny-termin');
  if (el) el.textContent = volnyTermin(new Date(), PRVNI_VOLNY);
  // termín vede na formulář; na počítači rovnou i kurzor do jména (na telefonu by vyskočila klávesnice)
  const odkaz = document.querySelector('.termin-odkaz'), jmeno = document.querySelector('#formular [name=jmeno]');
  if (odkaz && jmeno && matchMedia('(hover: hover) and (pointer: fine)').matches) odkaz.addEventListener('click', () => jmeno.focus({ preventScroll: true }));
})();
