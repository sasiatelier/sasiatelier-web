/* Odstoupení od smlouvy online, ve dvou krocích:
   1. tlačítko Odstoupit od smlouvy otevře krátký formulář,
   2. tlačítko Potvrdit odstoupení od smlouvy ho odešle přes Web3Forms na ateliersasi@gmail.com.
   Po odeslání se ukáže shrnutí s datem a časem; Tereza pak přijetí potvrdí e-mailem. */
(function () {
  const tlacitko = document.querySelector('[data-odstoupit]');
  const form = document.getElementById('odstoupeni-form');
  const potvrzeni = document.querySelector('.odstoupit .potvrzeni');
  if (!tlacitko || !form) return;
  const stav = form.querySelector('.formular-stav');

  tlacitko.addEventListener('click', () => {
    form.hidden = false;
    tlacitko.setAttribute('aria-expanded', 'true');
    tlacitko.hidden = true;
    form.querySelector('input[name="jmeno"]').focus();
  });

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const chybi = [...form.querySelectorAll('[required]')].filter(p => !p.value.trim() || !p.checkValidity());
    form.querySelectorAll('.pole').forEach(p => p.classList.remove('chyba'));
    form.querySelectorAll('[aria-invalid]').forEach(p => { p.removeAttribute('aria-invalid'); p.removeAttribute('aria-describedby'); });
    if (chybi.length) {
      stav.id = stav.id || 'formular-stav';
      chybi.forEach(p => { p.closest('.pole').classList.add('chyba'); p.setAttribute('aria-invalid', 'true'); p.setAttribute('aria-describedby', stav.id); });
      stav.textContent = 'Doplňte prosím: ' + chybi.map(p => p.closest('.pole').querySelector('span').firstChild.textContent.trim().toLowerCase()).join(', ') + '.';
      chybi[0].focus();
      return;
    }
    const kdy = new Date().toLocaleString('cs-CZ', { dateStyle: 'long', timeStyle: 'short' });
    const data = new FormData(form);
    data.set('odeslano', kdy);
    data.set('prohlaseni', 'Oznamuji, že tímto odstupuji od smlouvy o poskytnutí služeb.');
    stav.textContent = 'Odesílám…';
    let r, odpoved = {};
    try {
      r = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      odpoved = await r.json().catch(() => ({}));
    } catch (chyba) {
      stav.textContent = 'Odstoupení se nepodařilo odeslat. Pošlete mi ho prosím e-mailem na ateliersasi@gmail.com, platí úplně stejně.';
      return;
    }
    if (r.ok && odpoved.success !== false) {
      potvrzeni.innerHTML =
        '<p><strong>Odstoupení od smlouvy je odeslané.</strong></p>' +
        '<p>Odesláno ' + esc(kdy) + '.</p>' +
        '<p>' + esc(data.get('jmeno')) + ' oznamuje, že odstupuje od smlouvy o poskytnutí služeb: ' + esc(data.get('zakazka')) + '.</p>' +
        '<p>Potvrzení vám pošlu e-mailem na ' + esc(data.get('email')) + '. Tuhle stránku si můžete uložit nebo vyfotit.</p>';
      potvrzeni.hidden = false;
      form.hidden = true;
      potvrzeni.focus && potvrzeni.setAttribute('tabindex', '-1');
      potvrzeni.focus();
    } else {
      stav.textContent = 'Odstoupení se nepodařilo odeslat' + (odpoved.message ? ' (' + odpoved.message + ')' : '') + '. Pošlete mi ho prosím e-mailem na ateliersasi@gmail.com, platí úplně stejně.';
    }
  });
})();
