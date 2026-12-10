/* Jak spolu budeme pracovat: kreslený příběh přes tři kroky.
   1 flow: vlna připluje a vyplaví věci. 2 zhmotnění: věci doletí na papír a čmáranice je spolkne.
   3 wow: čmáranice se naservíruje pod poklop, poklop se zvedne a pod ním je wow.
   Na počítači se další krok spustí najetím myší (nebo sám po chvíli), na telefonu když vjede do obrazovky.
   Vlastní malý časovač, bez knihoven. */
(function () {
  const sekce = document.querySelector('.spoluprace');
  if (!sekce) return;
  const kroky = [...sekce.querySelectorAll('.krok')];
  const wow = kroky[2];
  const vrstva = sekce.querySelector('.kroky-kresby');
  const sceny = [...sekce.querySelectorAll('.krok-scena')];
  const znovu = sekce.querySelector('.kroky-znovu');
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // bez IntersectionObserveru jen dokreslit wow a nechat text, jak je
  if (!vrstva || sceny.length !== 3 || !('IntersectionObserver' in window)) { if (wow) wow.classList.add('otevreny'); return; }
  sekce.classList.add('kroky-zive');
  znovu.hidden = false;

  /* poloha každé kresby na čtverci 2048 × 2048: x, y, šířka, výška */
  const M = { wave_big:[129,361,1861,973], wave_small:[224,1235,1064,309], cup:[1065,148,856,860], phone:[305,415,666,983],
    pencil:[818,1097,842,791], eye:[1103,1,881,657], house:[389,229,950,1066], steam:[1484,864,467,856], heart:[725,1375,690,623],
    paper:[371,127,1297,1682], scribble:[129,44,1812,1923], rays:[89,18,1959,863], dome:[482,170,1290,1240],
    wow:[237,781,1734,780], cloche_plate:[236,1167,1647,395] };
  const Z = { cloche_plate:5, paper:1, wave_big:3, wave_small:4, wow:5, scribble:6, dome:8, rays:8 };
  const VECI = ['phone', 'cup', 'pencil', 'eye', 'house', 'steam', 'heart'];
  const F1 = [[.12,.12],[.36,.02],[.64,.04],[.9,.14],[.2,.4],[.98,.44],[.5,.26]];
  const P2 = [[.34,.22],[.64,.2],[.47,.4],[.7,.55],[.3,.6],[.55,.75],[.36,.42]];

  /* kresby: obal se posouvá po scéně, obrázek uvnitř se volně pohupuje */
  const O = {}, I = {};
  vrstva.querySelectorAll('img[data-k]').forEach(im => {
    const k = im.dataset.k, d = document.createElement('div');
    d.className = 'kresba'; d.style.zIndex = Z[k] || 7;
    im.replaceWith(d); d.append(im);
    O[k] = d; I[k] = im;
  });

  /* křivky */
  const ease = {
    lin: p => p,
    p1io: p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2,
    p1o: p => 1 - (1 - p) * (1 - p),
    p2o: p => 1 - Math.pow(1 - p, 3),
    p2i: p => p * p * p,
    p2io: p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2,
    p3o: p => 1 - Math.pow(1 - p, 4),
    back: c => p => 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2),
    bounce: p => {
      const n = 7.5625, d = 2.75;
      if (p < 1 / d) return n * p * p;
      if (p < 2 / d) return n * (p -= 1.5 / d) * p + .75;
      if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + .9375;
      return n * (p -= 2.625 / d) * p + .984375;
    }
  };
  const rnd = (a, b) => a + Math.random() * (b - a);

  /* stav prvků: x, y (px), s (měřítko), r (stupně), o (průhlednost), c (odkrytí čísla 0–1) */
  let start = {}, tweeny = [], volani = [], brany = [], plan = {};
  const S0 = { x: 0, y: 0, s: 1, r: 0, o: 1, c: 1 };
  const T = {};   // textové prvky podle klíče
  const nastav = (k, v) => { start[k] = Object.assign({}, S0, v); plan[k] = Object.assign({}, start[k]); };
  function to(k, v, t0, d, e, pulz) {
    for (const p in v) {
      const od = plan[k][p];
      let cil = v[p];
      if (typeof cil === 'string') cil = od + parseFloat(cil.replace('=', ''));
      tweeny.push({ k, p, t0, d, od, cil, e: e || ease.lin, pulz });
      if (!pulz) plan[k][p] = cil;
    }
  }
  // oblouk: vodorovně plynule, svisle nahoru a zase dolů
  function oblouk(k, z, na, t0, d, zdvih, navic, e) {
    const vrch = Math.min(z.y, na.y) - zdvih;
    to(k, Object.assign({ x: na.x }, navic || {}), t0, d, e || ease.p1io);
    to(k, { y: vrch }, t0, d / 2, ease.p2o);
    to(k, { y: na.y }, t0 + d / 2, d / 2, ease.p2i);
  }
  const zavolej = (t, fn) => volani.push({ t, fn });

  /* vykreslení času t */
  let stav = {};
  function vykresli(t) {
    stav = {};
    for (const k in start) stav[k] = Object.assign({}, start[k]);
    for (const w of tweeny) {
      if (t < w.t0) continue;
      const p = w.d ? Math.min(1, (t - w.t0) / w.d) : 1;
      let q;
      if (w.pulz) q = p < .5 ? w.e(p * 2) : w.e(2 - p * 2);
      else q = w.e(p);
      stav[w.k][w.p] = w.od + (w.cil - w.od) * q;
    }
    for (const k in stav) {
      const s = stav[k];
      if (O[k]) {
        O[k].style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) rotate(${s.r}deg) scale(${s.s})`;
        O[k].style.opacity = s.o;
        O[k].style.visibility = s.o > .001 ? 'visible' : 'hidden';
      } else if (T[k]) {
        const el = T[k];
        el.style.opacity = s.o;
        el.style.transform = (s.y || s.s !== 1 || s.r) ? `translateY(${s.y}px) rotate(${s.r}deg) scale(${s.s})` : '';
        if (el.classList.contains('krok-cislo')) el.style.clipPath = `inset(0 0 ${(1 - s.c) * 100}% 0)`;
      }
    }
  }

  /* volné pohupování po doletu */
  let klidy = [];
  function pohupuj(co) {
    const ted = performance.now();
    const a = (k, v, d) => klidy.push({ k, v, d, t: ted });
    if (co === 'vlna') { a('wave_big', { yp: -5, r: 2.5, sk: -4 }, 1.6); a('wave_small', { yp: 9, xp: 4, r: -3 }, 1.2); }
    if (co === 'veci') VECI.forEach(k => a(k, { yp: rnd(-14, 14), r: rnd(-10, 10) }, rnd(1, 1.8)));
    if (co === 'cmaranice') { a('scribble', { s: .08 }, .7); a('scribble', { tocit: 360 }, 5); }
    if (co === 'konec') { a('dome', { yp: -6, r: -3 }, 1.5); a('wow', { r: 2, s: .03 }, 1.1); }
  }
  function vykresliKlid(ted) {
    const sum = {};
    for (const h of klidy) {
      const u = (ted - h.t) / 1000;
      const m = sum[h.k] || (sum[h.k] = { xp: 0, yp: 0, r: 0, sk: 0, s: 1 });
      if (h.v.tocit) { m.r += h.v.tocit * (u / h.d % 1); continue; }
      const q = (1 - Math.cos(Math.PI * u / h.d)) / 2;
      for (const p in h.v) if (p === 's') m.s += h.v.s * q; else m[p] += h.v[p] * q;
    }
    for (const k in I) {
      const m = sum[k];
      I[k].style.transform = m ? `translate(${m.xp}%,${m.yp}%) rotate(${m.r}deg) skewX(${m.sk}deg) scale(${m.s})` : '';
    }
  }

  /* geometrie scén vůči vrstvě */
  const obdel = i => { const a = sceny[i].getBoundingClientRect(), b = vrstva.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, s: a.width }; };
  const dil = (k, r, kolik = 1) => { const m = M[k]; return { x: r.x + r.s * (m[0] + m[2] / 2) / 2048, y: r.y + r.s * (m[1] + m[3] / 2) / 2048, w: r.s * m[2] / 2048 * kolik }; };
  const bod = (r, f) => ({ x: r.x + r.s * f[0], y: r.y + r.s * f[1] });

  function textDovnitr(n, t) {
    const kr = kroky[n - 1], id = 'k' + n;
    T[id + 'c'] = kr.querySelector('.krok-cislo');
    T[id + 'l'] = kr.querySelector('.krok-cara');
    T[id + 'h'] = kr.querySelector('h3');
    nastav(id + 'c', { c: 0, s: .85, r: -6 }); to(id + 'c', { c: 1, s: 1, r: 0 }, t, .75, ease.p2io);
    nastav(id + 'l', { s: 0 }); to(id + 'l', { s: 1 }, t + .4, .8, ease.p2o);
    nastav(id + 'h', { y: 24, o: 0 }); to(id + 'h', { y: 0, o: 1 }, t + .25, .6, ease.back(2));
    kr.querySelectorAll('.krok-text p').forEach((p, i) => {
      const k = id + 'p' + i; T[k] = p;
      nastav(k, { y: 16, o: 0 }); to(k, { y: 0, o: 1 }, t + .45 + i * .15, .6, ease.p2o);
    });
  }

  let KONEC = 0, P2t = 3.2, P3t = 8.2;
  function sestav() {
    start = {}; tweeny = []; volani = []; brany = []; plan = {}; klidy = [];
    for (const k in T) { T[k].style.cssText = ''; delete T[k]; }
    for (const k in I) I[k].style.transform = '';
    wow.classList.remove('otevreny');
    const r1 = obdel(0), r2 = obdel(1), r3 = obdel(2), S = r1.s;
    const dej = (k, p, w, v) => { O[k].style.width = w + 'px'; nastav(k, Object.assign({ x: p.x, y: p.y, o: 0 }, v || {})); };
    const wb = dil('wave_big', r1), ws = dil('wave_small', r1), pp = dil('paper', r2, .95), sc = bod(r2, [.5, .47]);
    const wp = dil('wow', r3), pl = dil('cloche_plate', r3), dp = dil('dome', r3), rp = dil('rays', r3), dira = bod(r3, [.53, .5]);
    dej('wave_big', { x: wb.x - S * .9, y: wb.y + S * .12 }, wb.w, { r: -12 });
    dej('wave_small', { x: ws.x - S * .9, y: ws.y }, ws.w);
    const hreben = bod(r1, [.66, .32]);
    VECI.forEach(k => dej(k, hreben, S * M[k][2] / 2048 * .62, { s: .2, r: rnd(-90, 90) }));
    dej('paper', { x: pp.x, y: pp.y - S * .45 }, pp.w, { r: -14 });
    dej('scribble', sc, S * .62, { s: 0, r: -270 });
    dej('wow', wp, wp.w);
    dej('cloche_plate', { x: pl.x, y: pl.y + S * .25 }, pl.w);
    dej('dome', { x: dp.x, y: dp.y - S * .9 }, dp.w);
    O.dome.style.transformOrigin = '85% 100%';
    dej('rays', rp, rp.w, { s: .4 });

    /* 1 flow: vlna připluje a vyplaví věci */
    textDovnitr(1, 0);
    to('wave_big', { x: wb.x, y: wb.y, r: 0, o: 1 }, 0, 1.4, ease.p3o);
    to('wave_small', { x: ws.x, o: 1 }, .2, 1.3, ease.p3o);
    zavolej(1, () => pohupuj('vlna'));
    VECI.forEach((k, i) => {
      to(k, { o: 1 }, 1 + i * .13, .2);
      oblouk(k, hreben, bod(r1, F1[i]), 1 + i * .13, 1.1, S * .28, { s: 1, r: rnd(-15, 15) });
    });
    zavolej(2.2, () => pohupuj('veci'));

    /* 2 zhmotnění: věci doletí na papír, čmáranice je spolkne */
    const p2 = P2t; brany.push({ t: p2, n: 2 });
    textDovnitr(2, p2);
    to('paper', { y: pp.y, r: -2, o: 1 }, p2, 1, ease.back(1.6));
    VECI.forEach((k, i) => oblouk(k, bod(r1, F1[i]), bod(r2, P2[i]), p2 + .7 + i * .14, 1.05, S * .22, { s: .72, r: (Math.random() < .5 ? '-=360' : '+=360') }));
    to('scribble', { s: 1, r: 0, o: 1 }, p2 + 2.4, 1, ease.back(1.7));
    zavolej(p2 + 2.6, () => pohupuj('cmaranice'));
    VECI.forEach((k, i) => {
      to(k, { x: sc.x, y: sc.y, s: .05, r: '+=540', o: 0 }, p2 + 3.2 + i * .16, .55, ease.p2i);
      to('scribble', { s: 1.12 }, p2 + 3.7 + i * .16, .2, ease.p1o, true);
    });

    /* 3 wow: čmáranice pod poklop, poklop se zvedne a pod ním je wow */
    const p3 = P3t; brany.push({ t: p3, n: 3 });
    textDovnitr(3, p3);
    to('cloche_plate', { y: pl.y, o: 1 }, p3, .7, ease.p3o);
    to('dome', { y: dp.y - S * .42, r: 8, o: 1 }, p3, .7, ease.p3o);
    oblouk('scribble', sc, dira, p3 + .3, 1, S * .35, { s: .4 });
    to('dome', { y: dp.y, r: 0 }, p3 + 1.2, .45, ease.bounce);
    to('scribble', { o: 0 }, p3 + 1.5, 0);
    to('wow', { o: 1 }, p3 + 1.5, 0);
    to('cloche_plate', { o: 0 }, p3 + 1.5, 0);
    to('dome', { x: dp.x + S * .06, y: dp.y - S * .44, r: 14 }, p3 + 1.85, .8, ease.back(1.6));
    to('rays', { s: 1, o: 1 }, p3 + 1.95, .6, ease.back(2.2));
    to('wow', { s: 1.1 }, p3 + 1.95, .36, ease.p2o, true);
    zavolej(p3 + 2.4, () => wow.classList.add('otevreny'));
    zavolej(p3 + 2.7, () => pohupuj('konec'));
    KONEC = p3 + 3.6;
    cas = 0; vykresli(0);
  }

  /* přehrávání s branami mezi kroky */
  const mysUI = matchMedia('(min-width: 56rem) and (hover: hover)').matches;
  let cas = 0, hraje = false, rychlost = 1, cil = 1, ceka = 0, spusteno = false, auto, posledni = 0, bezi = false;
  const pripraven = [true, false, false, false];

  function otevri(n) {
    for (let i = 1; i <= n; i++) pripraven[i] = true;
    if (ceka && ceka <= n) { ceka = 0; clearTimeout(auto); hraj(); }
  }
  function hraj() { hraje = true; posledni = performance.now(); smycka(); }
  function smycka() { if (!bezi) { bezi = true; requestAnimationFrame(tik); } }
  function tik(ted) {
    bezi = false;
    if (hraje) {
      const dt = Math.min(.05, (ted - posledni) / 1000) * rychlost;
      let novy = Math.min(KONEC, cas + dt);
      for (const b of brany) if (cas < b.t && novy >= b.t) {
        rychlost = cil > b.n ? 1.8 : 1;
        if (!pripraven[b.n]) {
          novy = b.t; hraje = false; ceka = b.n;
          if (mysUI) { clearTimeout(auto); auto = setTimeout(() => otevri(b.n), 3500); }
        }
        break;
      }
      for (const v of volani) if (v.t > cas && v.t <= novy) v.fn();
      cas = novy; vykresli(cas);
      if (cas >= KONEC) hraje = false;
    }
    posledni = ted;
    vykresliKlid(ted);
    if (hraje || (klidy.length && viditelna)) smycka();
  }
  function dohraj() {
    cas = KONEC; vykresli(cas); wow.classList.add('otevreny');
    if (!klid) { ['vlna', 'veci', 'cmaranice', 'konec'].forEach(pohupuj); smycka(); }
  }
  function spust() { spusteno = true; ceka = 0; cil = 1; rychlost = 1; cas = 0; hraj(); }

  // pohupování běží, jen když je sekce vidět
  let viditelna = false;
  new IntersectionObserver(e => { viditelna = e[0].isIntersecting; if (viditelna) smycka(); }).observe(sekce);

  const io = new IntersectionObserver(e => e.forEach(x => {
    if (!x.isIntersecting) return;
    const n = kroky.indexOf(x.target) + 1;
    if (n === 1 && !spusteno && !klid) { pripraven[1] = true; spust(); }
    else if (!mysUI) otevri(n);
  }), { threshold: .3 });

  function zacni() {
    sirka = innerWidth;
    sestav();
    if (klid) { spusteno = true; dohraj(); }
    kroky.forEach(k => io.observe(k));
    if (mysUI) [2, 3].forEach(n => kroky[n - 1].addEventListener('mouseenter', () => {
      if (!spusteno) return;
      cil = Math.max(cil, n);
      if (ceka && ceka < n) rychlost = 1.8;
      otevri(n);
    }));
  }

  let sirka = 0, tm;
  addEventListener('resize', () => {
    if (Math.abs(innerWidth - sirka) < 30) return;
    clearTimeout(tm);
    tm = setTimeout(() => {
      sirka = innerWidth;
      const bylo = spusteno; hraje = false; sestav();
      if (bylo) { pripraven.fill(true); dohraj(); }
    }, 200);
  });

  znovu.addEventListener('click', () => {
    pripraven.fill(false); pripraven[0] = pripraven[1] = true; ceka = 0; clearTimeout(auto); hraje = false;
    sestav();
    if (klid) { dohraj(); return; }
    sceny[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(spust, 650);
  });

  const nacteno = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r));
  Promise.all([document.fonts ? document.fonts.ready : 0, nacteno]).then(zacni);
})();
