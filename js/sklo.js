/* Rýhované sklo Sasi Atelier
   Každá rýha je půlválec ze skla (index lomu 1,5): uprostřed je obraz skoro rovný,
   ke krajům se zmenšuje a uhýbá, kraje tmavnou, u kraje rýhy je odlesk.
   Mimo sklo je canvas průhledný, takže je vidět skutečná stránka pod ním.

   sklo(box, nastavení)
     zdroj    obrázek (img) nebo funkce (W, H, dpr) => canvas, co je pod sklem
     osa      'svisle' = rýhy svislé (ukázky), 'vodorovne' = rýhy vodorovné (úvod)
     smer     kam sklo odjede: 'vpravo', 'vlevo', 'dolu'
     kryje    jakou část box sklo zakrývá, 0–1 (1)
     ryha     šířka rýhy v px (9)
     hl       tloušťka skla vůči rýze, víc = silnější lom (1,4)
     zavoj    krémový nádech 0–1 (0,04)
     cas      délka pohybu v ms (900)
     lesk     0–1, síla lesku: ostřejší odlesky na rýhách a šikmý lesk přes celé sklo
     barva    barevné sklo, např. '240,74,35' pro rumělku (null = čiré)
     sterbina výška štěrbiny v px na konci dráhy, kam sklo zajíždí (0 = bez štěrbiny)
     naPohyb  funkce (g) => …, volá se při každém posunu skla, g = 0 zakryto, 1 odjeté
     spoustec 'hover'  = počítač: najetí myší, mobil: příjezd do obrazovky, odjezd vrátí sklo,
                         klepnutí sklo přepne
              'zadny'  = sklo stojí, nic ho neovládá
              'vstup'  = pruh skla přejede přes box shora dolů, jak box vjíždí do obrazovky
              'scroll' = sklo jede plynule s posunem stránky, na počítači i při najetí myší,
                         na mobilu i po klepnutí (úvod)
*/
function sklo(box, o = {}) {
  const { ryha = 9, hl = 1.4, zavoj = .04, cas = 900, kryje = 1, lesk = 0, sterbina = 0, barva = null,
          osa = 'svisle', smer = 'vpravo', spoustec = 'hover' } = o;
  const vod = osa === 'vodorovne';
  const cv = document.createElement('canvas');
  cv.className = 'sklo-canvas';
  cv.setAttribute('aria-hidden', 'true');
  box.appendChild(cv);
  const hlavni = cv.getContext('2d');
  let cx = hlavni;
  // vrstva: celé sklo vykreslené jednou; při posunu se z ní jen vyřízne pruh (plynulé i na mobilu)
  const rychle = spoustec === 'scroll' || spoustec === 'vstup';
  const vrstva = rychle ? document.createElement('canvas') : null;
  let vrstvaHotova = false;
  let W = 0, H = 0, dpr = 1, src = null, map = null, g = 0, anim;

  const mapa = [];
  (function () {
    const n = 1.5, hloubka = hl * ryha, kroky = ryha * 4;
    for (let i = 0; i <= kroky; i++) {
      const t = i / kroky - .5, s = Math.max(-.985, Math.min(.985, 2 * t));
      const th = Math.asin(s), lom = th - Math.asin(Math.sin(th) / n);
      mapa.push({ off: t * ryha + Math.tan(lom) * hloubka, stin: Math.pow(1 - Math.cos(th), 1.6) });
    }
  })();
  const vz = u => mapa[Math.max(0, Math.min(mapa.length - 1, Math.round((u + .5) * ryha * 4)))];

  function size() {
    const r = box.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    if (W < 1 || H < 1) { src = null; return; }   // zabalený řádek ceníku apod.
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (typeof o.zdroj === 'function') {
      src = o.zdroj(W, H, dpr);
      map = { s: 1 / dpr, ox: 0, oy: 0 };
    } else {
      src = o.zdroj;
      const nw = src.naturalWidth, nh = src.naturalHeight, s = Math.max(W / nw, H / nh);
      map = { s, ox: (nw * s - W) / 2, oy: (nh * s - H) / 2 };
    }
    pripravVrstvu();
    if (spoustec === 'scroll') podleScrollu(); else draw();
  }

  function pripravVrstvu() {
    vrstvaHotova = false;
    if (!vrstva || !src) return;
    vrstva.width = cv.width; vrstva.height = cv.height;
    const vx = vrstva.getContext('2d'); vx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const puvodniG = g; g = 0; cx = vx;
    const D = vod ? H : W;
    sklenena(0, D, 0, D, D, true);
    cx = hlavni; g = puvodniG; vrstvaHotova = true;
  }

  function draw() {
    if (o.naPohyb) o.naPohyb(g);
    if (!src || !W) return;
    if (vrstvaHotova) return drawRychle();
    cx.clearRect(0, 0, W, H);
    const D = vod ? H : W;                    // délka ve směru napříč rýhami
    const sirka = kryje * D;
    let A, B;                                  // začátek a konec skla na ose
    if (smer === 'vlevo') { B = sirka * (1 - g); A = B - sirka; }
    else { A = g * D; B = A + sirka; }         // vpravo i dolů
    const a0 = Math.max(0, Math.floor(A)), a1 = Math.min(D, Math.ceil(B));
    if (a1 - a0 >= 1) sklenena(A, B, a0, a1, D);
    if (sterbina && smer !== 'vlevo') kresliSterbinu();
  }

  function drawRychle() {
    cx.clearRect(0, 0, W, H);
    const D = vod ? H : W, sirka = kryje * D;
    let A, B;
    if (smer === 'vlevo') { B = sirka * (1 - g); A = B - sirka; } else { A = g * D; B = A + sirka; }
    const a0 = Math.max(0, Math.floor(A)), a1 = Math.min(D, Math.ceil(B));
    if (a1 - a0 >= 1) {
      if (vod) cx.drawImage(vrstva, 0, a0 * dpr, W * dpr, (a1 - a0) * dpr, 0, a0, W, a1 - a0);
      else cx.drawImage(vrstva, a0 * dpr, 0, (a1 - a0) * dpr, H * dpr, a0, 0, a1 - a0, H);
      hrany(A, B, D);
    }
    if (sterbina && smer !== 'vlevo') kresliSterbinu();
  }

  function sklenena(A, B, a0, a1, D, bezHran) {
    const sx = x => (x + map.ox) / map.s, sy = y => (y + map.oy) / map.s;
    const silaOd = .22 + lesk * .2, sirkaOd = .07 - lesk * .025;
    for (let p = a0; p < a1; p++) {
      const loc = p - A, k = Math.floor(loc / ryha), c = A + k * ryha + ryha / 2;
      const u = (loc - k * ryha) / ryha - .5, a = vz(u), b = vz(u + 1 / ryha);
      const d = Math.max(0, Math.min(D - 1, c + a.off));
      const sw = Math.max(.6, Math.abs(b.off - a.off));
      const st = a.stin * .32;
      // hlavní odlesk u horního kraje rýhy, slabší odraz u spodního
      const od = Math.exp(-Math.pow((u + .22) / sirkaOd, 2)) * silaOd
               + lesk * Math.exp(-Math.pow((u - .3) / .06, 2)) * .1;
      if (vod) {
        cx.drawImage(src, sx(0), sy(d), W / map.s, sw / map.s, 0, p, W, 1.02);
        if (st > .004) { cx.fillStyle = `rgba(28,25,23,${st})`; cx.fillRect(0, p, W, 1.02); }
        if (od > .004) { cx.fillStyle = `rgba(255,255,255,${od})`; cx.fillRect(0, p, W, 1.02); }
      } else {
        cx.drawImage(src, sx(d), sy(0), sw / map.s, H / map.s, p, 0, 1.02, H);
        if (st > .004) { cx.fillStyle = `rgba(28,25,23,${st})`; cx.fillRect(p, 0, 1.02, H); }
        if (od > .004) { cx.fillStyle = `rgba(255,255,255,${od})`; cx.fillRect(p, 0, 1.02, H); }
      }
    }
    cx.fillStyle = `rgba(247,243,238,${zavoj})`;
    vod ? cx.fillRect(0, a0, W, a1 - a0) : cx.fillRect(a0, 0, a1 - a0, H);
    if (barva) {
      // barevné sklo: obraz pod ním se probarví (násobení), světla zůstanou zářivá
      cx.save();
      cx.globalCompositeOperation = 'multiply';
      cx.fillStyle = `rgb(${barva})`; vod ? cx.fillRect(0, a0, W, a1 - a0) : cx.fillRect(a0, 0, a1 - a0, H);
      cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = `rgba(${barva},.22)`; vod ? cx.fillRect(0, a0, W, a1 - a0) : cx.fillRect(a0, 0, a1 - a0, H);
      cx.restore();
      // odlesky rýh znovu navrch, aby sklo zůstalo lesklé
      for (let p = a0; p < a1; p++) {
        const loc = p - A, k = Math.floor(loc / ryha), u = (loc - k * ryha) / ryha - .5;
        const od = Math.exp(-Math.pow((u + .22) / .05, 2)) * .16;
        if (od > .01) { cx.fillStyle = `rgba(255,214,196,${od})`; vod ? cx.fillRect(0, p, W, 1.02) : cx.fillRect(p, 0, 1.02, H); }
      }
    }


    if (lesk) {
      // šikmý lesk přes celou tabuli, při pohybu skla po ní klouže
      cx.save(); cx.beginPath(); vod ? cx.rect(0, a0, W, a1 - a0) : cx.rect(a0, 0, a1 - a0, H); cx.clip();
      const L = vod ? W : H, posun = g * L * .6, z = vod ? a0 : 0, zx = vod ? 0 : a0;
      const gr = cx.createLinearGradient(zx + W * .05 + posun, z, zx + W * .55 + posun, z + W * .45);
      gr.addColorStop(0, 'rgba(255,255,255,0)');
      gr.addColorStop(.3, 'rgba(255,255,255,0)');
      gr.addColorStop(.44, `rgba(255,255,255,${.3 * lesk})`);
      gr.addColorStop(.5, `rgba(255,255,255,${.12 * lesk})`);
      gr.addColorStop(.58, `rgba(255,255,255,${.22 * lesk})`);
      gr.addColorStop(.72, 'rgba(255,255,255,0)');
      cx.fillStyle = gr; vod ? cx.fillRect(0, a0, W, a1 - a0) : cx.fillRect(a0, 0, a1 - a0, H);
      cx.restore();
    }

    if (!bezHran) hrany(A, B, D);
  }

  function hrany(A, B, D) {
    // pruh přes celou šířku napříč osou: p = poloha na ose pohybu, d = tloušťka
    const pruh = (p, d) => vod ? cx.fillRect(0, p, W, d) : cx.fillRect(p, 0, d, H);
    const prechod = (p0, p1) => vod ? cx.createLinearGradient(0, p0, 0, p1) : cx.createLinearGradient(p0, 0, p1, 0);

    if (sterbina && smer !== 'vlevo') {
      // tloušťka skla na náběžné hraně a stín, který tabule vrhá na stránku za sebou
      const T = A;
      if (T > 0) {
        const s = prechod(T - 22, T);
        s.addColorStop(0, 'rgba(28,25,23,0)'); s.addColorStop(1, 'rgba(28,25,23,.13)');
        cx.fillStyle = s; pruh(T - 22, 22);
      }
      cx.fillStyle = barva ? 'rgba(255,196,170,.45)' : 'rgba(255,255,255,.85)'; pruh(T, 1.5);
      const h = prechod(T + 1.5, T + 7);
      h.addColorStop(0, 'rgba(210,200,190,.55)'); h.addColorStop(1, 'rgba(210,200,190,0)');
      cx.fillStyle = h; pruh(T + 1.5, 5.5);
    } else {
      cx.fillStyle = barva ? 'rgba(255,196,170,.35)' : 'rgba(255,255,255,.5)';
      const hrana = smer === 'vlevo' ? B - 1 : A;
      if (hrana >= 0 && hrana < D) pruh(hrana, 1);
      // pruh skla (kryje jen část): i spodní hrana dostane lem a pod ní jemný stín
      if (kryje < 1 && smer === 'dolu' && B > 0 && B < D) {
        cx.fillStyle = barva ? 'rgba(255,196,170,.3)' : 'rgba(255,255,255,.55)'; pruh(B - 1, 1);
        const s = prechod(B, B + 16); s.addColorStop(0, 'rgba(28,25,23,.12)'); s.addColorStop(1, 'rgba(28,25,23,0)');
        cx.fillStyle = s; pruh(B, 16);
      }
    }
  }

  // štěrbina na konci dráhy (dole nebo vpravo): tmavá drážka s lemem, sklo do ní zajíždí a cestou tmavne
  function kresliSterbinu() {
    const S = sterbina, D = vod ? H : W, p0 = D - S * 2.6;
    const s = vod ? cx.createLinearGradient(0, p0, 0, D) : cx.createLinearGradient(p0, 0, D, 0);
    s.addColorStop(0, 'rgba(28,25,23,0)');
    s.addColorStop(.6, 'rgba(28,25,23,.07)');
    s.addColorStop(1, 'rgba(28,25,23,.2)');
    cx.fillStyle = s; vod ? cx.fillRect(0, p0, W, D - p0) : cx.fillRect(p0, 0, D - p0, H);
    cx.fillStyle = 'rgba(28,25,23,.45)'; vod ? cx.fillRect(0, D - 3, W, 1.5) : cx.fillRect(D - 3, 0, 1.5, H);
    if (!barva) { cx.fillStyle = 'rgba(255,255,255,.9)'; vod ? cx.fillRect(0, D - 1.5, W, 1.5) : cx.fillRect(D - 1.5, 0, 1.5, H); }
  }

  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const klid = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let jede = false;                            // právě běží animace
  function to(cil, potom) {
    cancelAnimationFrame(anim);
    if (klid()) { g = cil; draw(); return; }
    const od = g, d = cas * Math.abs(cil - od);
    if (!d) { potom && potom(); return; }
    const t0 = performance.now(); jede = true;
    (function f(n) {
      const p = Math.min(1, (n - t0) / d);
      g = od + (cil - od) * ease(p); draw();
      if (p < 1) anim = requestAnimationFrame(f);
      else { jede = false; potom && potom(); }
    })(t0);
  }

  // sklo jede s posunem stránky: celé odjede, když stránka ujede 60 % výšky boxu.
  // Na počítači navíc odjede při najetí myší a po odjetí se vrátí tam, kam patří podle posunu.
  let tik = false, mysNad = false, odklepnuto = false;
  const posun = () => ease(Math.max(0, Math.min(1, scrollY / (H * .6))));
  function podleScrollu() {
    if (klid()) { g = 1; draw(); return; }
    if (mysNad || jede || odklepnuto) return;
    g = posun(); draw();
  }

  const start = () => { size(); new ResizeObserver(size).observe(box); };
  if (o.zdroj instanceof HTMLImageElement && !o.zdroj.complete) o.zdroj.addEventListener('load', start, { once: true });
  else start();

  const mys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (spoustec === 'vstup') {
    // průběh podle polohy boxu: začíná, když horní okraj vjede do obrazovky, končí, když je box v půlce
    let t = false, vidi = false;
    const krok = () => {
      t = false;
      if (klid()) { g = 1.2; draw(); return; }
      const r = box.getBoundingClientRect(), vh = innerHeight;
      const p = Math.max(0, Math.min(1, (vh - r.top) / (vh * .9)));
      // při každém vjezdu sekce nový snímek, ať pod sklem sedí i obrázky a otevřený krok
      if (p > 0 && p < 1 && !vidi) { vidi = true; size(); } else if (p === 0 || p === 1) vidi = false;
      g = -kryje + p * (1 + kryje);              // pruh začíná nad boxem a odjede pod něj
      draw();
    };
    addEventListener('scroll', () => { if (!t) { t = true; requestAnimationFrame(krok); } }, { passive: true });
    addEventListener('resize', krok);
    requestAnimationFrame(krok);
  } else if (spoustec === 'zadny') {
    // sklo stojí na místě, o jeho viditelnosti rozhoduje okolí (kruh ukázek)
  } else if (spoustec === 'scroll') {
    addEventListener('scroll', () => {
      if (tik) return; tik = true;
      requestAnimationFrame(() => { tik = false; podleScrollu(); });
    }, { passive: true });
    if (mys) {
      const nad = () => { mysNad = true; to(1); };
      const pryc = () => { mysNad = false; to(posun(), podleScrollu); };
      box.addEventListener('pointerenter', nad);
      box.addEventListener('pointerleave', pryc);
      box.addEventListener('focusin', nad);
      box.addEventListener('focusout', pryc);
    } else {
      // mobil: klepnutí na sklo ho odsune a sklo už zůstane pryč.
      // Dokud sklo kryje text, první klepnutí jen odkryje a neotevře odkaz pod ním.
      box.addEventListener('click', e => {
        if (odklepnuto || g > .95) return;
        e.preventDefault(); e.stopPropagation();
        odklepnuto = true; to(1);
      }, true);
    }
  } else {
    if (mys) {
      box.addEventListener('pointerenter', () => to(1));
      box.addEventListener('pointerleave', () => to(0));
      box.addEventListener('focusin', () => to(1));
      box.addEventListener('focusout', () => to(0));
    } else {
      // mobil: sklo odjede, když ukázka vjede do obrazovky, a vrátí se, když z ní odjede.
      // Klepnutí sklo přepne: zakryté odsune, odkryté vrátí.
      let casovac;
      const io = new IntersectionObserver(e => e.forEach(x => {
        clearTimeout(casovac);
        if (x.intersectionRatio >= .5) casovac = setTimeout(() => to(1), 250);
        else if (x.intersectionRatio < .1) to(0);
      }), { threshold: [0, .1, .5] });
      io.observe(box);
      box.addEventListener('click', () => to(g > .5 ? 0 : 1));
    }
    if (klid()) g = 1;
  }
  return { otevrit: () => to(1), zavrit: () => to(0), prekreslit: size };
}

/* Snímek kusu stránky do canvasu, aby ho sklo mohlo lámat:
   pozadí, obrázky, tlačítka a text slovo po slově na jejich skutečném místě. */
function snimek(koren, W, H, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const R = koren.getBoundingClientRect();
  const bg = getComputedStyle(koren).backgroundColor;
  x.fillStyle = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : getComputedStyle(document.body).backgroundColor;
  x.fillRect(0, 0, W, H);
  // co není vidět, do snímku nepatří: průhledné (zavřený text kroku) a kresby, které se ukážou až po otevření kroku
  const skryte = el => {
    if (el.closest('[data-jen-otevreny]') && el.closest('.krok:not(.otevreny)')) return true;
    for (let e = el; e && e !== koren; e = e.parentElement) if (parseFloat(getComputedStyle(e).opacity) < .05) return true;
    return false;
  };
  const prvky = koren.querySelectorAll('*');
  for (const el of prvky) {
    if (el.closest('.sklo-canvas, [data-bez-skla]')) continue;
    const s = getComputedStyle(el), r = el.getBoundingClientRect();
    if (s.visibility === 'hidden' || s.display === 'none' || !r.width || skryte(el)) continue;
    const L = r.left - R.left, T = r.top - R.top;
    if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') {
      x.fillStyle = s.backgroundColor;
      const rad = parseFloat(s.borderTopLeftRadius) || 0;
      x.beginPath(); x.roundRect ? x.roundRect(L, T, r.width, r.height, rad) : x.rect(L, T, r.width, r.height); x.fill();
    }
    if (el.tagName === 'IMG' && el.complete && el.naturalWidth) x.drawImage(el, L, T, r.width, r.height);
  }
  const tw = document.createTreeWalker(koren, NodeFilter.SHOW_TEXT);
  const rng = document.createRange();
  let n;
  while ((n = tw.nextNode())) {
    const el = n.parentElement;
    if (!el || el.closest('.sklo-canvas, [data-bez-skla], script, style')) continue;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || skryte(el)) continue;
    x.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    if ('letterSpacing' in x) x.letterSpacing = s.letterSpacing === 'normal' ? '0px' : s.letterSpacing;
    x.fillStyle = s.color; x.textBaseline = 'alphabetic';
    const m = x.measureText('Hg'), asc = m.fontBoundingBoxAscent || parseFloat(s.fontSize) * .8;
    const podtrzeni = s.textDecorationLine.includes('underline');
    const t = n.textContent, re = /\S+/g;
    let w;
    while ((w = re.exec(t))) {
      rng.setStart(n, w.index); rng.setEnd(n, w.index + w[0].length);
      const rr = rng.getClientRects()[0];
      if (!rr) continue;
      const L = rr.left - R.left, T = rr.top - R.top;
      x.fillText(w[0], L, T + asc);
      if (podtrzeni) {
        x.fillStyle = s.textDecorationColor; x.fillRect(L, T + asc + parseFloat(s.textUnderlineOffset || 4), rr.width + 4, parseFloat(s.textDecorationThickness) || 2);
        x.fillStyle = s.color;
      }
    }
  }
  return c;
}
