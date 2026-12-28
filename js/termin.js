const PRVNI_VOLNY = '2027-02';
function volnyTermin(dnes, prvni) {
  const m = dnes.getFullYear() * 12 + dnes.getMonth() + 1;
  const [r, k] = prvni.split('-').map(Number);
  const t = Math.max(m, r * 12 + k - 1 || 0);
  return 'v\u00A0' + ['lednu', 'únoru', 'březnu', 'dubnu', 'květnu', 'červnu', 'červenci', 'srpnu', 'září', 'říjnu', 'listopadu', 'prosinci'][t % 12] + '\u00A0' + Math.floor(t / 12);
}
(function () {
  const el = document.getElementById('volny-termin');
  if (el) el.textContent = volnyTermin(new Date(), PRVNI_VOLNY);
  const odkaz = document.querySelector('.termin-odkaz'), jmeno = document.querySelector('#formular [name=jmeno]');
  if (odkaz && jmeno && matchMedia('(hover: hover) and (pointer: fine)').matches) odkaz.addEventListener('click', () => jmeno.focus({ preventScroll: true }));
})();
