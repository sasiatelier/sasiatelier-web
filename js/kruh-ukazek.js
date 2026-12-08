/* Kruh ukázek: karty stojí na kruhu. Prostřední je největší a má popisek,
   do stran se zmenšují a zajíždí pod pevné rýhované sklo na krajích. Kruh se sám po chvíli otočí o kus dál.
   Počítač: pohyb myši bez držení kruhem pomalu otáčí (u kraje rychleji, uprostřed stojí),
   tahem myší se otáčí rychle, klik na boční kartu ji přitočí doprostřed.
   Mobil: otáčí se tahem prstu do stran, klepnutí na boční kartu ji přitočí.
   Šipky na klávesnici otáčí. Kdo má vypnuté animace, kruh se sám netočí. */
(function () {
  const kruh = document.querySelector('.kruh');
  if (!kruh) return;
  const rada = kruh.querySelector('.kruh-rada');
  let karty = [...rada.children];

  // s málo kartami vypadá kruh prázdně: doplníme kopie
  if (karty.length < 6) {
    karty.forEach(k => { const c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('img').forEach(i => i.alt = ''); rada.appendChild(c); });
    karty = [...rada.children];
  }
  const n = karty.length;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KROK = 1500, CAS = 650;                // jak často se otočí a jak dlouho otáčení trvá (ms)

  let poloha = 0, anim = null, tah = null, nad = false, fokus = false, dalsi = performance.now() + KROK;
  let mysX = null, posledniT = performance.now();
  const MYS_RYCHLOST = .9, MRTVA = .2;      // karet za sekundu u kraje, klidné pásmo uprostřed

  function rozmisti() {
    const W = kruh.clientWidth, R = Math.min(W * .44, 540);
    let stred = null, min = 9;
    karty.forEach((k, i) => {
      let d = ((i - poloha) % n + n) % n; if (d > n / 2) d -= n;     // vzdálenost od středu v kartách
      const a = d * 2 * Math.PI / n, hloubka = (Math.cos(a) + 1) / 2;  // 1 = vpředu, 0 = vzadu
      const x = Math.sin(a) * R, s = .42 + .58 * Math.pow(hloubka, 1.3);
      k.style.transform = `translateX(${x}px) scale(${s})`;
      k.style.zIndex = Math.round(hloubka * 100);
      if (Math.abs(d) < min) { min = Math.abs(d); stred = k; }
    });
    karty.forEach(k => k.classList.toggle('stred', k === stred && min < .25));
    kresliSklo();
  }

  /* ---- pevné rýhované sklo na levém a pravém kraji kruhu ----
     Každý snímek se karty překreslí do skryté scény a sklo z ní láme obraz,
     takže karty pod sklem opravdu projíždí. Stejný lom jako v úvodu. */
  const RYHA = 9, HL = 1.8, KRAJ = .14, KRAJ_PC = .24;          // šířka rýhy, tloušťka skla, šířka skla na každém kraji (podíl šířky)
  const plat = document.createElement('canvas'); plat.className = 'kruh-sklo'; plat.setAttribute('aria-hidden', 'true');
  kruh.appendChild(plat);
  const px = plat.getContext('2d'), scena = document.createElement('canvas'), sx = scena.getContext('2d');
  const mapa = [];
  (function () {
    const kroky = RYHA * 4, hloubka = HL * RYHA;
    for (let i = 0; i <= kroky; i++) {
      const t = i / kroky - .5, s = Math.max(-.985, Math.min(.985, 2 * t));
      const th = Math.asin(s), lom = th - Math.asin(Math.sin(th) / 1.5);
      mapa.push({ off: t * RYHA + Math.tan(lom) * hloubka, stin: Math.pow(1 - Math.cos(th), 1.6) });
    }
  })();
  const vz = u => mapa[Math.max(0, Math.min(mapa.length - 1, Math.round((u + .5) * RYHA * 4)))];
  let SW = 0, SH = 0, dpr = 1, pozadi = '#F7F3EE';

  function kresliSklo() {
    const r = kruh.getBoundingClientRect();
    const obr0 = karty[0].querySelector('img');
    const vyska = r.height + 24 + 40;            // sklo sahá od 24 px nad kartami až kus pod popisek
    dpr = Math.min(devicePixelRatio || 1, 2);
    if (SW !== r.width || SH !== vyska) {
      SW = r.width; SH = vyska;
      for (const c of [plat, scena]) { c.width = Math.round(SW * dpr); c.height = Math.round(SH * dpr); }
      plat.style.height = SH + 'px';
      pozadi = getComputedStyle(document.body).backgroundColor;
    }
    const top = r.top - 24;                      // sklo začíná 24 px nad kartami
    // scéna: pozadí a karty ve stejném pořadí a velikosti jako na stránce
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx.fillStyle = pozadi; sx.fillRect(0, 0, SW, SH);
    [...karty].sort((a, b) => a.style.zIndex - b.style.zIndex).forEach(k => {
      const im = k.querySelector('img'); if (!im.complete || !im.naturalWidth) return;
      const q = im.getBoundingClientRect();
      sx.save();
      sx.shadowColor = 'rgba(28,25,23,.3)'; sx.shadowBlur = 40 * q.width / 340; sx.shadowOffsetY = 20 * q.width / 340;
      sx.drawImage(im, q.left - r.left, q.top - top, q.width, q.height);
      sx.restore();
    });
    // sklo: dva pruhy na krajích
    px.setTransform(dpr, 0, 0, dpr, 0, 0);
    px.clearRect(0, 0, SW, SH);
    const P = Math.round(SW * (SW >= 900 ? KRAJ_PC : KRAJ));
    pruhSkla(0, P, 'vlevo'); pruhSkla(SW - P, SW, 'vpravo');
  }

  function pruhSkla(A, B, strana) {
    for (let p = Math.floor(A); p < B; p++) {
      const loc = p - A, k = Math.floor(loc / RYHA), c = A + k * RYHA + RYHA / 2;
      const u = (loc - k * RYHA) / RYHA - .5, a = vz(u), b = vz(u + 1 / RYHA);
      const d = Math.max(0, Math.min(SW - 1, c + a.off)), sw = Math.max(.6, Math.abs(b.off - a.off));
      px.drawImage(scena, d * dpr, 0, sw * dpr, SH * dpr, p, 0, 1.02, SH);
      const st = a.stin * .32, od = Math.exp(-Math.pow((u + .22) / .045, 2)) * .42 + Math.exp(-Math.pow((u - .3) / .06, 2)) * .1;
      if (st > .004) { px.fillStyle = `rgba(28,25,23,${st})`; px.fillRect(p, 0, 1.02, SH); }
      if (od > .004) { px.fillStyle = `rgba(255,255,255,${od})`; px.fillRect(p, 0, 1.02, SH); }
    }
    px.fillStyle = 'rgba(247,243,238,.04)'; px.fillRect(A, 0, B - A, SH);
    // šikmý lesk
    px.save(); px.beginPath(); px.rect(A, 0, B - A, SH); px.clip();
    const g = px.createLinearGradient(A, 0, A + (B - A) * 1.4, SH);
    g.addColorStop(.25, 'rgba(255,255,255,0)'); g.addColorStop(.42, 'rgba(255,255,255,.3)');
    g.addColorStop(.48, 'rgba(255,255,255,.1)'); g.addColorStop(.56, 'rgba(255,255,255,.22)'); g.addColorStop(.7, 'rgba(255,255,255,0)');
    px.fillStyle = g; px.fillRect(A, 0, B - A, SH); px.restore();
    // vnitřní hrana: tloušťka skla a stín na kartách vedle
    const H = strana === 'vlevo' ? B : A, ven = strana === 'vlevo' ? 1 : -1;
    const s = px.createLinearGradient(H, 0, H + ven * 22, 0);
    s.addColorStop(0, 'rgba(28,25,23,.14)'); s.addColorStop(1, 'rgba(28,25,23,0)');
    px.fillStyle = s; px.fillRect(Math.min(H, H + ven * 22), 0, 22, SH);
    px.fillStyle = 'rgba(255,255,255,.85)'; px.fillRect(strana === 'vlevo' ? H - 1.5 : H, 0, 1.5, SH);
    const h = px.createLinearGradient(H - ven * 1.5, 0, H - ven * 7, 0);
    h.addColorStop(0, 'rgba(210,200,190,.55)'); h.addColorStop(1, 'rgba(210,200,190,0)');
    px.fillStyle = h; px.fillRect(Math.min(H - ven * 1.5, H - ven * 7), 0, 5.5, SH);
  }
  karty.forEach(k => { const im = k.querySelector('img'); if (!im.complete) im.addEventListener('load', kresliSklo, { once: true }); });

  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  function otoc(cil) {
    if (klid) { poloha = cil; rozmisti(); return; }
    const od = poloha, t0 = performance.now();
    anim = { od, cil, t0 };
  }
  function smycka(t) {
    const dt = Math.min(64, t - posledniT) / 1000; posledniT = t;
    if (nad && mysX !== null && !tah && !anim) {
      // myš bez držení: čím blíž ke kraji, tím rychleji se kruh otáčí tím směrem, uprostřed se zastaví
      const r = kruh.getBoundingClientRect();
      const o = Math.max(-1, Math.min(1, (mysX - (r.left + r.width / 2)) / (r.width / 2)));
      const sila = Math.abs(o) < MRTVA ? 0 : (Math.abs(o) - MRTVA) / (1 - MRTVA);
      if (sila > 0) poloha += Math.sign(o) * sila * sila * MYS_RYCHLOST * dt * 2;
      else poloha += (Math.round(poloha) - poloha) * Math.min(1, dt * 4);   // dojede na nejbližší kartu
      rozmisti();
    }
    if (anim) {
      const p = Math.min(1, (t - anim.t0) / CAS);
      poloha = anim.od + (anim.cil - anim.od) * ease(p); rozmisti();
      if (p >= 1) { anim = null; poloha = ((Math.round(poloha) % n) + n) % n; rozmisti(); dalsi = t + KROK; }
    } else if (!klid && !nad && !fokus && !tah && t > dalsi && videt) {
      otoc(Math.round(poloha) + 1);
    }
    requestAnimationFrame(smycka);
  }

  let videt = true;
  new IntersectionObserver(e => e.forEach(x => videt = x.isIntersecting)).observe(kruh);

  // tah myší i prstem
  kruh.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    anim = null;
    tah = { x: e.clientX, y: e.clientY, od: poloha, pohnul: false, id: e.pointerId, cil: e.target.closest('.karta') };
  });
  kruh.addEventListener('pointermove', e => {
    if (!tah) return;
    const dx = e.clientX - tah.x, dy = e.clientY - tah.y;
    if (!tah.pohnul) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { tah = null; return; }   // svislý pohyb nechá stránku posouvat
      tah.pohnul = true; kruh.classList.add('tahne'); kruh.setPointerCapture(tah.id);
    }
    const sirka = kruh.querySelector('.karta').offsetWidth * .9;
    poloha = tah.od - dx / sirka; rozmisti();
  });
  const pust = () => {
    if (!tah) return;
    if (tah.pohnul) otoc(Math.round(poloha));
    else if (tah.cil) {                                           // klepnutí na kartu ji přitočí doprostřed
      const i = karty.indexOf(tah.cil);
      let d = ((i - poloha) % n + n) % n; if (d > n / 2) d -= n;
      if (Math.abs(d) > .25) otoc(poloha + d);
    }
    tah = null; kruh.classList.remove('tahne');
  };
  kruh.addEventListener('pointerup', pust);
  kruh.addEventListener('pointercancel', () => { if (tah) { otoc(Math.round(poloha)); tah = null; kruh.classList.remove('tahne'); } });

  kruh.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') nad = true; });
  kruh.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { nad = false; mysX = null; otoc(Math.round(poloha)); } });
  kruh.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mysX = e.clientX; });
  kruh.addEventListener('focus', () => fokus = true);
  kruh.addEventListener('blur', () => { fokus = false; dalsi = performance.now() + KROK; });
  kruh.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); otoc(Math.round(poloha) + (e.key === 'ArrowRight' ? 1 : -1));
  });

  addEventListener('resize', rozmisti);
  rozmisti();
  requestAnimationFrame(smycka);
})();
