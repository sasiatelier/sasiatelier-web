/* Menu jako čiré rumělkové sklo.
   1. Lom: u horního a hlavně spodního okraje sklo ohýbá to, co pod ním projíždí (mapa posunu ve filtru SVG).
      Filtr nad pozadím umí jen prohlížeče na jádru Chromium, ostatní mají sklo bez lomu.
   2. Text: podle barvy plochy pod menu je tmavý, nebo krémový, aby byl čitelný. */
(function () {
  const menu = document.querySelector('.menu');
  if (!menu) return;
  const NS = 'http://www.w3.org/2000/svg';

  if (navigator.userAgentData && navigator.userAgentData.brands.some(b => /Chromium/.test(b.brand))) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'menu-lom-svg'); svg.setAttribute('aria-hidden', 'true');
    document.body.appendChild(svg);
    const LOM = 46;                               // nejvyšší posun obrazu v px je polovina
    const postav = () => {
      const W = Math.ceil(menu.offsetWidth), H = Math.ceil(menu.offsetHeight);
      if (!W || !H) return;
      const c = document.createElement('canvas'); c.width = 4; c.height = H;
      const x = c.getContext('2d'), d = x.createImageData(4, H), okraj = H * .5;
      for (let y = 0; y < H; y++) {
        // vypouklá hrana: uprostřed rovně, k okraji se obraz stáčí dovnitř skla
        const dole = Math.max(0, 1 - (H - 1 - y) / okraj), nahore = Math.max(0, 1 - y / (okraj * .5));
        const v = Math.round(128 - 127 * Math.pow(dole, 2) + 60 * Math.pow(nahore, 2));
        for (let k = 0; k < 4; k++) d.data.set([128, v, 128, 255], (y * 4 + k) * 4);
      }
      x.putImageData(d, 0, 0);
      svg.innerHTML = `<filter id="menu-lom" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
        <feImage href="${c.toDataURL()}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="mapa"/>
        <feDisplacementMap in="SourceGraphic" in2="mapa" scale="${LOM}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
    };
    postav(); new ResizeObserver(postav).observe(menu);
    document.documentElement.classList.add('umi-lom');
  }

  // barva plochy pod menu: jen ukázky mění pozadí na tmavé, zbytek stránky je světlý nebo rumělkový
  const svet = document.querySelector('.svet');
  if (!svet) return;
  const jas = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b; };
  const smichej = (c, a) => c.map((v, i) => v * (1 - a) + [240, 74, 35][i] * a);
  const kontrast = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const TMAVA = jas([28, 25, 23]), KREMOVA = jas([247, 243, 238]);
  let t = false;
  const stav = () => {
    t = false;
    const r = svet.getBoundingClientRect(), pul = menu.offsetHeight / 2;
    let svetly = false;
    if (r.top <= pul && r.bottom > pul) {
      const bg = getComputedStyle(svet).getPropertyValue('--p-bg').trim();
      if (/^#[0-9a-f]{6}$/i.test(bg)) {
        const c = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
        svetly = kontrast(jas(smichej(c.map(v => v * .6), .55)), KREMOVA) > kontrast(jas(smichej(c, .58)), TMAVA);
      }
    }
    menu.classList.toggle('menu-svetly', svetly);
  };
  const naplanuj = () => { if (!t) { t = true; requestAnimationFrame(stav); } };
  addEventListener('scroll', naplanuj, { passive: true });
  addEventListener('resize', naplanuj);
  new MutationObserver(naplanuj).observe(svet, { attributes: true, attributeFilter: ['style'] });
  stav();
})();
