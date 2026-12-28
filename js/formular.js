(function () {
  const form = document.querySelector('.formular');
  if (!form) return;
  function vyber(nazev) {
    let box = [...form.querySelectorAll('input[name="sluzba"]')].find(i => i.value === nazev);
    if (!box) {
      const nova = form.querySelector('.volba').cloneNode(true);
      nova.classList.add('volba-z-ceniku');
      box = nova.querySelector('input'); box.value = nazev;
      nova.querySelector('span').textContent = nazev;
      form.querySelector('.volby-seznam').prepend(nova);
    }
    box.checked = true;
    const l = box.closest('.volba'); l.classList.remove('blik'); void l.offsetWidth; setTimeout(() => l.classList.add('blik'), 500);
  }
  document.addEventListener('vybrana-sluzba', e => vyber(e.detail));
  if (window.vybranaSluzba) vyber(window.vybranaSluzba);
  const stav = form.querySelector('.formular-stav');
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const chybi = [...form.querySelectorAll('[required]')].filter(p => !p.value.trim() || !p.checkValidity());
    form.querySelectorAll('.pole').forEach(p => p.classList.remove('chyba'));
    form.querySelectorAll('[aria-invalid]').forEach(p => { p.removeAttribute('aria-invalid'); p.removeAttribute('aria-describedby'); });
    if (chybi.length) {
      stav.id = stav.id || 'formular-stav';
      chybi.forEach(p => { p.closest('.pole').classList.add('chyba'); p.setAttribute('aria-invalid', 'true'); p.setAttribute('aria-describedby', stav.id); });
      const prazdna = chybi.filter(p => !p.value.trim());
      const jmena = prazdna.map(p => p.closest('.pole').querySelector('span').firstChild.textContent.trim().replace(/,.*$/, '').toLowerCase());
      stav.textContent = [
        jmena.length ? 'Doplňte prosím: ' + jmena.join(', ') + '.' : '',
        chybi.some(p => p.type === 'email' && p.value.trim()) ? 'Zkontrolujte prosím e-mail, měl by vypadat jako jmeno@domena.cz.' : ''
      ].filter(Boolean).join(' ');
      chybi[0].focus();
      return;
    }
    const klic = form.querySelector('[name="access_key"]').value;
    if (!klic || klic.startsWith('DOPLNIT')) { stav.textContent = 'Formulář ještě není napojený. Napište mi prosím na ateliersasi@gmail.com.'; return; }
    const data = new FormData(form);
    data.set('sluzba', [...form.querySelectorAll('input[name="sluzba"]:checked')].map(i => i.value).join(', ') || 'neuvedeno');
    stav.textContent = 'Odesílám…';
    let r, odpoved = {};
    try {
      r = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      odpoved = await r.json().catch(() => ({}));
    } catch (chyba) {
      stav.textContent = 'Odesílám jinou cestou…';
      HTMLFormElement.prototype.submit.call(form);
      return;
    }
    if (r.ok && odpoved.success !== false) {
      form.reset(); form.querySelectorAll('.volba-z-ceniku').forEach(v => v.remove()); stav.textContent = 'Děkuji, zpráva dorazila. Do dvou pracovních dnů se vám ozvu e-mailem a domluvíme si schůzku, osobně v Děčíně, nebo online.';
    } else {
      stav.textContent = 'Zprávu se nepodařilo odeslat' + (odpoved.message ? ' (' + odpoved.message + ')' : ' (chyba ' + r.status + ')') + '. Napište mi prosím na ateliersasi@gmail.com.';
    }
  });
})();
