/* Kroky spolupráce: zavřený krok ukazuje jen číslo a slovo, otevřený i text.
   Počítač: krok se otevře najetím myší, při přejíždění se otevírají jeden po druhém.
   Mobil: klepnutí krok otevře a ostatní zavře. Na začátku je všude otevřený první. */
(function () {
  const kroky = [...document.querySelectorAll('.krok')];
  if (!kroky.length) return;
  const mys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const otevri = k => kroky.forEach(x => { x.classList.toggle('otevreny', x === k); x.setAttribute('aria-expanded', x === k); });
  kroky.forEach(k => {
    if (mys) k.addEventListener('pointerenter', () => otevri(k));
    k.addEventListener('click', () => otevri(k));
    k.addEventListener('focus', () => otevri(k));
    k.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); otevri(k); } });
  });
  // na začátku je otevřený první krok, aby bylo vidět, že se pod slovy něco skrývá;
  // na počítači se k němu kroky vrátí, když z nich myš odjede
  if (mys) document.querySelector('.kroky').addEventListener('pointerleave', () => otevri(kroky[0]));
  otevri(kroky[0]);
})();
