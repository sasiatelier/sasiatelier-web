/* Jak spolu budeme pracovat: kreslený příběh přes tři kroky.
   1 flow: tužka, káva, srdce a oko jeden po druhém připlují po hřbetu vlny.
   2 zhmotnění: věci sklouznou na papír a zamotají se do čmáranice.
   3 wow: čmáranice se rozmotá na dlouhou smyčku, ta vteče pod poklop, poklop se zvedne a pod ním je rumělkové wow.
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
  const Z = { cloche_plate:5, paper:1, wave_big:3, wave_small:4, wow:5, scribble:9, spring:6, dome:8, rays:8 };
  // pořadí, v jakém připlují; první dopluje nejdál, srdce je předposlední
  const VECI = ['pencil', 'cup', 'heart', 'eye'];
  const CIL1 = [.86, .64, .43, .2];   // kde na vlně (vodorovně) každá věc zastaví
  const P2 = [[.64,.27],[.36,.3],[.65,.6],[.36,.62]];
  // horní hrana vlny změřená z kresby: [x, y] ve zlomcích scény
  const HRBET = [[-.3,.86],[0,.7],[.12,.609],[.2,.539],[.3,.421],[.4,.311],[.5,.234],[.6,.191],[.7,.18],[.8,.206],[.9,.333]];
  const hrbet = x => {
    for (let i = 1; i < HRBET.length; i++) if (x <= HRBET[i][0]) {
      const [x0, y0] = HRBET[i - 1], [x1, y1] = HRBET[i];
      return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
    }
    return HRBET[HRBET.length - 1][1];
  };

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
    if (typeof v === 'function') { tweeny.push({ k, p: '*', t0, d, fn: v, e: e || ease.lin }); return; }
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
      if (w.fn) { w.fn(q, stav[w.k]); continue; }
      stav[w.k][w.p] = w.od + (w.cil - w.od) * q;
    }
    for (const k in stav) {
      const s = stav[k];
      if (k === 'spring') {
        // pružina se odkrývá od začátku (dz) a mizí od začátku pod poklop (ds)
        const el = O.spring;
        el.style.transform = `translate(${s.x}px,${s.y}px) rotate(${s.r}deg) translateX(-50%)`;
        el.style.clipPath = `inset(${s.ds * 100}% 0 ${(1 - s.dz) * 100}% 0)`;
        el.style.opacity = s.dz > s.ds + .002 ? 1 : 0;
        el.style.visibility = s.dz > s.ds + .002 ? 'visible' : 'hidden';
      } else if (O[k]) {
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
  // plynulá křivka přes body (Catmull-Rom), q od 0 do 1
  const krivka = (B, q) => {
    const n = B.length - 1, u = Math.min(n - 1e-6, Math.max(0, q * n)), i = Math.floor(u), t = u - i;
    const p0 = B[Math.max(0, i - 1)], p1 = B[i], p2 = B[i + 1], p3 = B[Math.min(n, i + 2)];
    const c = (a, b, c2, d) => .5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t * t + (-a + 3 * b - 3 * c2 + d) * t * t * t);
    return { x: c(p0.x, p1.x, p2.x, p3.x), y: c(p0.y, p1.y, p2.y, p3.y) };
  };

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

  let KONEC = 0, P2t = 4.6, P3t = 12.1;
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
    // věci začínají na vlně mimo scénu a připlují spolu s ní
    // věci se vezou po hřbetu vlny: střed nad horní hranou o kus víc než polovinu výšky
    const nadHrbetem = (k, fx) => { const w = S * M[k][2] / 2048 * .62, h = w * M[k][3] / M[k][2]; return { x: r1.x + S * fx, y: r1.y + S * hrbet(fx) - h * .42 }; };
    VECI.forEach(k => dej(k, nadHrbetem(k, -.3), S * M[k][2] / 2048 * .62, { r: 0 }));
    O.spring.classList.add('kresba-smycka');
    dej('paper', { x: pp.x, y: pp.y - S * .45 }, pp.w, { r: -14 });
    dej('scribble', sc, S * .62, { s: 0, r: -270 });
    dej('wow', wp, wp.w);
    dej('cloche_plate', { x: pl.x, y: pl.y + S * .25 }, pl.w);
    dej('dome', { x: dp.x, y: dp.y - S * .9 }, dp.w);
    O.dome.style.transformOrigin = '85% 100%';
    dej('rays', rp, rp.w, { s: .4 });
    // pružina od středu papíru pod poklop: délka podle vzdálenosti, šířka s rozumnou mezí
    const sdx = dira.x - sc.x, sdy = dira.y - sc.y, sL = Math.hypot(sdx, sdy);
    O.spring.style.width = Math.min(sL * .44, S * .62) + 'px';
    O.spring.style.height = sL + 'px';
    nastav('spring', { x: sc.x, y: sc.y, r: Math.atan2(sdy, sdx) * 180 / Math.PI - 90, ds: 0, dz: 0 });

    /* 1 flow: vlna připluje a po jejím hřbetu jedna po druhé připlují věci */
    textDovnitr(1, 0);
    to('wave_big', { x: wb.x, y: wb.y, r: 0, o: 1 }, 0, 1.3, ease.p3o);
    to('wave_small', { x: ws.x, o: 1 }, .15, 1.2, ease.p3o);
    zavolej(1.3, () => pohupuj('vlna'));
    VECI.forEach((k, i) => {
      const t = .8 + i * .6, kam = CIL1[i], d = 1.5 + kam * 1.1, kyv = rnd(2.5, 3.5);
      to(k, { o: 1 }, t, .45);
      // cesta po hřbetu: vodorovně plynule zpomaluje, svisle drží hranu vlny a lehce se houpe
      to(k, (q, st) => {
        const fx = -.3 + (kam + .3) * q, p = nadHrbetem(k, fx);
        const sklon = (hrbet(fx + .02) - hrbet(fx - .02)) / .04;
        st.x = p.x; st.y = p.y - S * .025 * Math.sin(q * Math.PI * kyv) * (1 - q);
        st.r = Math.atan(sklon) * 180 / Math.PI * .7 * (1 - q * .6);
      }, t, d, ease.p2o);
      plan[k].x = nadHrbetem(k, kam).x; plan[k].y = nadHrbetem(k, kam).y;
      plan[k].r = Math.atan((hrbet(kam + .02) - hrbet(kam - .02)) / .04) * 180 / Math.PI * .28;
    });
    zavolej(.8 + 3 * .6 + 1.5 + .2 * 1.1, () => pohupuj('veci'));

    /* 2 zhmotnění: věci sklouznou na papír a zamotají se do čmáranice */
    const p2 = P2t; brany.push({ t: p2, n: 2 });
    textDovnitr(2, .35);
    to('paper', { y: pp.y, r: -2, o: 1 }, p2, 1, ease.back(1.6));
    VECI.forEach((k, i) => {
      const na = bod(r2, P2[i]);
      // věci se pomalu snášejí k papíru a obloukem obeplují text, nikdy přes něj nejdou
      const od = { x: plan[k].x, y: plan[k].y }, r0 = plan[k].r, r1k = rnd(-12, 12), kyv = rnd(-1, 1) * S * .03;
      let body, mezi;
      if (r2.y - r1.y > S * .8) {
        // telefon: kresby jsou pod sebou, mezi nimi text; cesta vede levým sloupcem s čísly
        const zn = kroky[0].querySelector('.krok-znak').getBoundingClientRect(), vr = vrstva.getBoundingClientRect();
        const sl = zn.left - vr.left + zn.width / 2;
        body = [od, { x: r1.x + S * .1, y: r1.y + S * .95 }, { x: sl, y: r1.y + S * 1.25 }, { x: sl, y: r2.y - S * .25 }, { x: r2.x + S * .15, y: r2.y + S * .05 }, na];
        mezi = .5;
      } else {
        // počítač: kresby vedle sebe, věci přeplují mezerou nad nimi
        body = [od, { x: (od.x + na.x) / 2, y: Math.min(od.y, na.y) - S * .12 }, na];
        mezi = .85;
      }
      to(k, (q, st) => {
        const p = krivka(body, q), oblouk = Math.sin(Math.PI * q);
        st.x = p.x + kyv * Math.sin(q * Math.PI * 4);
        st.y = p.y;
        st.s = q < .25 ? 1 + (mezi - 1) * q / .25 : q < .75 ? mezi : mezi + (.72 - mezi) * (q - .75) / .25;
        st.r = r0 + (r1k - r0) * q + 10 * Math.sin(q * Math.PI * 3) * oblouk;
      }, p2 + .6 + i * .45, 3, ease.p1io);
      plan[k].x = na.x; plan[k].y = na.y; plan[k].s = .72; plan[k].r = r1k;
    });
    to('scribble', { s: 1, r: 0, o: 1 }, p2 + 5.1, .9, ease.back(1.7));
    zavolej(p2 + 5.3, () => pohupuj('cmaranice'));
    VECI.forEach((k, i) => {
      to(k, { x: sc.x, y: sc.y, s: .05, r: '+=540', o: 0 }, p2 + 5.7 + i * .2, .6, ease.p2i);
      to('scribble', { s: 1.12 }, p2 + 6.2 + i * .2, .2, ease.p1o, true);
    });

    /* 3 wow: čmáranice se rozmotá na smyčku, ta vteče pod poklop, poklop se zvedne */
    const p3 = P3t; brany.push({ t: p3, n: 3 });
    textDovnitr(3, .7);
    to('cloche_plate', { y: pl.y, o: 1 }, p3, .7, ease.p3o);
    to('dome', { y: dp.y - S * .42, r: 8, o: 1 }, p3, .7, ease.p3o);
    to('scribble', { s: 0, r: '-=900', o: 0 }, p3 + .4, 1.3, ease.p2i);
    to('spring', { dz: 1 }, p3 + .45, 1.5, ease.p2io);
    to('spring', { ds: 1 }, p3 + 1.5, 1.1, ease.p2i);
    to('dome', { y: dp.y, r: 0 }, p3 + 2.5, .45, ease.bounce);
    to('wow', { o: 1 }, p3 + 2.8, 0);
    to('cloche_plate', { o: 0 }, p3 + 2.8, 0);
    to('dome', { x: dp.x + S * .06, y: dp.y - S * .44, r: 14 }, p3 + 3.15, .8, ease.back(1.6));
    to('rays', { s: 1, o: 1 }, p3 + 3.25, .6, ease.back(2.2));
    to('wow', { s: 1.12 }, p3 + 3.25, .4, ease.p2o, true);
    zavolej(p3 + 3.7, () => wow.classList.add('otevreny'));
    zavolej(p3 + 4, () => pohupuj('konec'));
    KONEC = p3 + 4.9;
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
          if (mysUI) { clearTimeout(auto); auto = setTimeout(() => otevri(b.n), 900); }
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
  // čeká na písmo a obrázky, ale nejdéle 2,5 s: když se něco na pomalé síti zasekne, animace se i tak rozjede
  let spustena = false;
  const jednou = () => { if (!spustena) { spustena = true; zacni(); } };
  Promise.all([document.fonts ? document.fonts.ready : 0, nacteno]).then(jednou);
  setTimeout(jednou, 2500);
})();
