/* Co už vzniklo: projekty stojí na kruhu, po krajích pod rýhovaným sklem.
   Jak projekt projíždí středem, celá sekce se přebarví do jeho barev
   a pod kruhem se ukáže jeho příběh a další fotky.
   Kruh se sám netočí. Otáčí ho pohyb myši ke krajům, klepnutí na projekt, tah do strany a šipky.
   Tlačítko „Další projekt“ ho posune o jeden projekt a zastaví.
   Na začátku stojí na prvním projektu. */
(function () {
  const sekce = document.querySelector('.svet');
  const kruh = sekce && sekce.querySelector('.kruh');
  if (!kruh) return;
  const projekty = [...sekce.querySelectorAll('.svet-projekt')];
  const tlacitkoDal = sekce.querySelector('.svet-dal');
  let aktivni = null;
  const rada = kruh.querySelector('.kruh-rada');
  let karty = [...rada.children];

  // s málo kartami vypadá kruh prázdně: doplníme kopie
  if (karty.length < 6) {
    karty.forEach(k => { const c = k.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.querySelectorAll('img').forEach(i => i.alt = ''); rada.appendChild(c); });
    karty = [...rada.children];
  }
  const n = karty.length;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CAS = 650;                             // jak dlouho trvá přitočení na projekt (ms)

  let poloha = 0, anim = null, tah = null, nad = false, fokus = false, dalsi = 0;
  let mysX = null, posledniT = performance.now();
  const MYS_RYCHLOST = .9, MRTVA = .2;      // karet za sekundu u kraje, klidné pásmo uprostřed

  function rozmisti() {
    const W = kruh.clientWidth, R = Math.min(W * .46, 600);
    let stred = null, min = 9;
    karty.forEach((k, i) => {
      let d = ((i - poloha) % n + n) % n; if (d > n / 2) d -= n;     // vzdálenost od středu v kartách
      const a = d * 2 * Math.PI / n, hloubka = (Math.cos(a) + 1) / 2;  // 1 = vpředu, 0 = vzadu
      const x = Math.sin(a) * R, s = .3 + 1 * Math.pow(hloubka, 4);   // prostřední karta je zvětšená
      k.style.transform = `translateX(${x}px) scale(${s})`;
      k.style.zIndex = Math.round(hloubka * 100);
      if (Math.abs(d) < min) { min = Math.abs(d); stred = k; }
    });
    karty.forEach(k => k.classList.toggle('stred', k === stred && min < .25));
    stredni = min < .3 ? stred : null;
    ukazProjekt();                                // barvy se mění hned, jak projekt projíždí středem
    kresliSklo();
  }
  let stredni = null;

  // zastavený kruh: sekce převezme barvy projektu uprostřed a ukáže jeho příběh
  function ukazProjekt() {
    if (!stredni) return;
    const id = stredni.dataset.projekt;
    if (id === aktivni) return;
    aktivni = id;
    const p = projekty.find(x => x.dataset.projekt === id);
    projekty.forEach(x => x.hidden = x !== p);
    sekce.style.setProperty('--p-bg', p.dataset.bg);
    sekce.style.setProperty('--p-text', p.dataset.text);
    sekce.style.setProperty('--p-akcent', p.dataset.akcent);
    sekce.style.setProperty('--p-detail', p.dataset.detail || p.dataset.akcent);
    sekce.classList.add('zastaveno');
    prebarvuje = performance.now() + 900;
  }
  let prebarvuje = 0;                            // do kdy sklo překreslovat, než doběhne změna barvy sekce
  tlacitkoDal.addEventListener('click', () => {
    nad = false;
    otoc((anim ? anim.cil : Math.round(poloha)) + 1);
    // Příběhy mají různou délku. Aby se text pod prstem nepřelíval, posuneme kruh do obrazovky:
    // změny délky se pak dějí pod ním a to, na co se člověk dívá, zůstane na místě.
    const r = kruh.getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) kruh.scrollIntoView({ block: 'center', behavior: klid ? 'auto' : 'smooth' });
  });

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
    const nad = 24;                               // sklo začíná kousek nad kartami
    const vyska = r.height + nad + 40;           // až kus pod popisek
    dpr = Math.min(devicePixelRatio || 1, 2);
    if (SW !== r.width || SH !== vyska) {
      SW = r.width; SH = vyska;
      for (const c of [plat, scena]) { c.width = Math.round(SW * dpr); c.height = Math.round(SH * dpr); }
      plat.style.height = SH + 'px';
    }
    plat.style.top = -nad + 'px';
    pozadi = getComputedStyle(sekce).backgroundColor;    // sklo láme i barvu sekce, která se mění
    const top = r.top - nad;
    // scéna: pozadí a karty ve stejném pořadí a velikosti jako na stránce
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx.fillStyle = pozadi; sx.fillRect(0, 0, SW, SH);
    [...karty].sort((a, b) => a.style.zIndex - b.style.zIndex).forEach(k => {
      const im = k.querySelector('img');
      if (!im) { const q = k.querySelector('.karta-obraz').getBoundingClientRect(); sx.fillStyle = 'rgba(201,54,20,.85)'; sx.fillRect(q.left - r.left, q.top - top, q.width, q.height); return; }
      if (!im.complete || !im.naturalWidth) return;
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
  karty.forEach(k => { const im = k.querySelector('img'); if (im && !im.complete) im.addEventListener('load', kresliSklo, { once: true }); });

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
      if (sila > 0) dalsi = t + 350;               // nový projekt se ukáže, až se kruh chvíli nehýbe
      rozmisti();
    }
    if (anim) {
      const p = Math.min(1, (t - anim.t0) / CAS);
      poloha = anim.od + (anim.cil - anim.od) * ease(p); rozmisti();
      if (p >= 1) { anim = null; poloha = ((Math.round(poloha) % n) + n) % n; rozmisti(); ukazProjekt(); }
    }
    if (t < prebarvuje) kresliSklo();
    requestAnimationFrame(smycka);
  }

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
  kruh.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { nad = false; mysX = null; if (!anim) otoc(Math.round(poloha)); } });
  kruh.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') mysX = e.clientX; });
  kruh.addEventListener('focus', () => fokus = true);
  kruh.addEventListener('blur', () => { fokus = false; });
  kruh.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); otoc(Math.round(poloha) + (e.key === 'ArrowRight' ? 1 : -1));
  });

  addEventListener('resize', rozmisti);
  rozmisti(); ukazProjekt();
  requestAnimationFrame(smycka);
})();

/* Fotky u projektu: klepnutím se fotka zvětší přes celou obrazovku.
   Listuje se šipkami, tahem prstem do strany a klávesami. Zavírá se křížkem, Esc nebo klepnutím vedle. */
(function () {
  const okno = document.querySelector('.svet-okno');
  if (!okno) return;
  const foto = okno.querySelector('img.svet-okno-foto'), film = okno.querySelector('.svet-okno-video'), stav = okno.querySelector('.svet-okno-stav');
  let fotky = [], i = 0;
  const ukaz = k => {
    i = (k + fotky.length) % fotky.length;
    foto.src = fotky[i].currentSrc || fotky[i].src; foto.alt = fotky[i].alt;
    // ukázka webu se ve velkém okně přehraje jako video
    const v = fotky[i].closest('.svet-foto').querySelector('video');
    foto.hidden = !!v; film.hidden = !v; film.pause();
    if (v) {
      if (film.getAttribute('src') !== v.getAttribute('src')) film.src = v.getAttribute('src');
      film.poster = foto.src; film.setAttribute('aria-label', foto.alt); film.currentTime = 0;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) film.play().catch(() => {});
    }
    stav.textContent = fotky.length > 1 ? `${i + 1} / ${fotky.length}` : '';
    okno.querySelectorAll('.svet-okno-sipka').forEach(b => b.hidden = fotky.length < 2);
  };
  document.querySelectorAll('.svet-foto').forEach(b => b.addEventListener('click', () => {
    fotky = [...b.closest('.svet-fotky').querySelectorAll('img')];
    ukaz(fotky.indexOf(b.querySelector('img')));
    okno.showModal ? okno.showModal() : okno.setAttribute('open', '');
    document.documentElement.classList.add('okno-otevrene');
  }));
  okno.addEventListener('close', () => { document.documentElement.classList.remove('okno-otevrene'); film.pause(); });
  okno.querySelector('.svet-okno-zavrit').addEventListener('click', () => okno.close());
  okno.querySelectorAll('.svet-okno-sipka').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); ukaz(i + +b.dataset.smer); }));
  okno.addEventListener('click', e => { if (e.target === okno) okno.close(); });
  okno.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') ukaz(i + 1);
    if (e.key === 'ArrowLeft') ukaz(i - 1);
  });
  let x0 = null;
  okno.addEventListener('pointerdown', e => { x0 = e.target === film ? null : e.clientX; });   // na videu se táhne jeho časová osa
  okno.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50 && fotky.length > 1) ukaz(i + (dx < 0 ? 1 : -1));
  });
})();

/* Ukázka webu jako video. Myš: běží, dokud je nad ní kurzor (nebo má tlačítko fokus z klávesnice).
   Dotyk: přehraje se jednou, když je celá v obrazovce, a znovu, když se k ní člověk vrátí.
   Video se stáhne až při prvním spuštění. Při omezení animací se samo nespouští, přehraje se až ve velkém okně. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const mys = matchMedia('(hover: hover) and (pointer: fine)').matches;
  document.querySelectorAll('.svet-foto-video').forEach(b => {
    const v = b.querySelector('video');
    const start = () => { v.play().catch(() => {}); };
    const stop = () => { v.pause(); b.classList.remove('hraje'); setTimeout(() => { if (v.paused) v.currentTime = 0; }, 300); };
    v.addEventListener('playing', () => b.classList.add('hraje'));
    v.addEventListener('ended', stop);
    b.addEventListener('click', stop);
    if (mys) {
      v.loop = true;
      b.addEventListener('pointerenter', start);
      b.addEventListener('pointerleave', stop);
      b.addEventListener('focus', () => { if (b.matches(':focus-visible')) start(); });
      b.addEventListener('blur', stop);
    } else {
      new IntersectionObserver(e => e.forEach(x => x.intersectionRatio >= .8 ? start() : stop()), { threshold: [0, .8] }).observe(b);
    }
  });
})();
