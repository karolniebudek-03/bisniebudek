/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Wykres R–G w siatce logarytmicznej, jak papierowy nomogram: ukośne linie to średnice,
   kreskowane to stała prędkość, różowe pole leży poza limitami, krzyż odczytu to policzona działka. */
(function () {
  'use strict';
  const gdzie = document.getElementById('wykres'), NS = 'http://www.w3.org/2000/svg';
  const log = Math.log10, pot = x => Math.pow(10, x);
  const liczba = x => x.toLocaleString('pl-PL', { maximumSignificantDigits: 4 });
  let dane = null;

  // Prostokąty obrócone o kąt: czy się stykają (oś rozdzielająca).
  function kolizja(a, b) {
    const osie = [a.kat, a.kat + Math.PI / 2, b.kat, b.kat + Math.PI / 2];
    return osie.every(o => {
      const c = Math.cos(o), s = Math.sin(o);
      const zasieg = p => p.hw * Math.abs(Math.cos(p.kat - o)) + p.hh * Math.abs(Math.sin(p.kat - o));
      return Math.abs((a.x - b.x) * c + (a.y - b.y) * s) < zasieg(a) + zasieg(b);
    });
  }

  function rysuj() {
    const W = Math.floor(gdzie.clientWidth);
    if (!dane || W < 100) return;
    const { m, k, w, vMax, RMax, wynik, wlasna } = dane;
    const maly = W < 560, H = Math.round(Math.min(Math.max(W * (maly ? 0.95 : 0.56), 330), 460));
    const P = maly ? 10 : 58, G = 26, D = 44, prawy = W - P, dol = H - D;
    const wiersze = wynik.wiersze, nr = wlasna ? 0 : wynik.wybrany;
    const pkt = wiersze[nr] || wiersze[wiersze.length - 1], Gk = m * 3600;

    // Zakres osi w pełnych dekadach; punkt pracy zawsze w polu.
    const x0 = Math.round(log(Gk)) - (maly ? 1 : 2), x1 = x0 + (maly ? 2 : 3) + (log(Gk) > x0 + (maly ? 1.4 : 2.2) ? 1 : 0);
    const lr = RMax >= 0.01 && RMax <= 1e5 ? log(RMax) : 2;
    const y0 = Math.min(0, Math.floor(log(pkt.R) - 0.2), Math.floor(lr - 0.3)), y1 = Math.max(4, Math.ceil(log(pkt.R) + 0.2), Math.ceil(lr + 0.3));
    let L = 0; // lewy margines, ustalany niżej z szerokości opisów osi R
    const X = g => L + (log(g) - x0) / (x1 - x0) * (prawy - L), Y = r => dol - (log(r) - y0) / (y1 - y0) * (dol - G);

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    gdzie.replaceChildren(svg); // od razu w dokumencie, żeby dało się mierzyć napisy
    const el = (nazwa, atr, tekst, rodzic) => {
      const e = document.createElementNS(NS, nazwa);
      Object.keys(atr).forEach(a => e.setAttribute(a, atr[a]));
      if (tekst) napis(e, tekst);
      (rodzic || svg).append(e);
      return e;
    };
    const szerokosc = (tekst, klasa) => { const e = el('text', { class: klasa }, tekst), b = e.getComputedTextLength(); e.remove(); return b; };
    L = Math.ceil(Math.max(maly ? 40 : 56, szerokosc(liczba(pot(y1)), 'os') + 8, szerokosc(liczba(pot(y0)), 'os') + 8, szerokosc(dane.fmtR(pkt.R), 'metkaOpis') + 15));
    const pole = el('clipPath', { id: 'pole' }, '', el('defs', {}));
    el('rect', { x: L, y: G, width: prawy - L, height: dol - G }, '', pole);
    const wPolu = () => el('g', { 'clip-path': 'url(#pole)' });

    // Punkty linii: {x, y, R, re}. Przy Re = 2300 opór skacze. Na rysunku (tylko na nim) linia prędkości
    // biegnie dalej prosto jak w ruchu turbulentnym, aż spotka linię ruchu laminarnego. Nigdy nie leży niżej
    // niż prawdziwa, więc dobrana średnica nie wypada w polu poza limitami.
    const wygladz = p => {
      const j = p.findIndex(q => q.re >= 2300);
      if (j < 1 || j + 5 >= p.length) return p;
      const a = p[j], m = (p[j + 5].y - a.y) / (p[j + 5].x - a.x);
      return p.map((q, i) => i >= j ? q : { x: q.x, re: q.re, R: q.R, y: Math.min(q.y, a.y + m * (q.x - a.x)) });
    };
    const punkt = (V, dw) => {
      const p = Hydraulika.przewod(V, dw, Math.min(k, dw * 0.05), w);
      return { x: X(V * w.rho * 3600), y: Y(p.R), R: p.R, re: p.re };
    };
    const predkosc = v => {
      const p = [];
      for (let q = -0.5; q < 4.6; q += 0.01) p.push(punkt(v * Math.PI * pot(2 * q) / 4e6, pot(q)));
      return wygladz(p);
    };
    // Linie średnic są poglądowe: proste i równoległe (nachylenie ruchu turbulentnego), każda zaczepiona
    // w prawdziwej wartości R przy bieżącym przepływie – dzięki temu punkt pracy leży dokładnie na linii.
    const naRe = (re, dw) => punkt(re * Math.PI * dw / 1000 * w.mu / w.rho / 4, dw);
    const wzor = wiersze[nr >= 0 ? nr : 0].rura.dw, t1 = naRe(2e4, wzor), t2 = naRe(4e4, wzor);
    const nachylenie = (t2.y - t1.y) / (t2.x - t1.x);
    const srednica = dw => {
      const zaczep = punkt(Gk / 3600 / w.rho, dw), p = [];
      for (let q = x0; q <= x1 + 0.001; q += 0.01) {
        const x = X(pot(q));
        p.push({ x: x, y: zaczep.y + nachylenie * (x - zaczep.x), re: 4 * pot(q) / 3600 / w.mu / Math.PI / (dw / 1000) });
      }
      return p;
    };
    const sciezka = p => p.map((q, i) => (i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('');
    // Brzegi pola: punkty o Re = 2000 i Re = 4000 dla kolejnych średnic.
    const brzegRe = re => {
      const p = [];
      for (let q = -0.5; q < 4.6; q += 0.05) p.push(punkt(re * Math.PI * pot(q) / 1000 * w.mu / w.rho / 4, pot(q)));
      return p;
    };

    // ---------- tło: pole poza limitami i siatka ----------
    const granica = predkosc(vMax), yR = Y(RMax);
    const brzeg = granica.map(q => ({ x: q.x, y: Math.max(q.y, yR) }));
    el('path', { d: `M${Math.min(L, brzeg[0].x)} ${Math.min(G, yR)}V${brzeg[0].y}` + brzeg.map(q => `L${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('') + `V${Math.min(G, yR)}Z`, class: 'poza' }, '', wPolu());
    const wPoza = (x, y) => { const i = brzeg.findIndex(q => q.x >= x); return y < brzeg[i < 0 ? brzeg.length - 1 : i].y; };

    const siatka = el('g', {}), krokX = (prawy - L) / (x1 - x0), krokY = (dol - G) / (y1 - y0);
    const osX = [], osY = [];
    for (let i = x0; i <= x1; i++) for (let j = 1; j < 10; j++) {
      const g = j * pot(i), x = X(g);
      if (i === x1 && j > 1) break;
      if (j === 1 || krokX > 60) el('path', { d: `M${x.toFixed(1)} ${G}V${dol}`, class: j === 1 ? 's1' : j === 5 ? 's2' : 's3' }, '', siatka);
      if (j === 1 || (krokX > 110 && (j === 2 || j === 5))) osX.push([g, x, j]);
    }
    for (let i = y0; i <= y1; i++) for (let j = 1; j < 10; j++) {
      const r = j * pot(i), y = Y(r);
      if (i === y1 && j > 1) break;
      if (j === 1 || krokY > 60) el('path', { d: `M${L} ${y.toFixed(1)}H${prawy}`, class: j === 1 ? 's1' : j === 5 ? 's2' : 's3' }, '', siatka);
      if (j === 1 || (krokY > 60 && (j === 2 || j === 5))) osY.push([r, y, j]);
    }

    const re2 = brzegRe(2000), re4 = brzegRe(4000);
    el('path', { d: 'M' + re2.concat(re4.slice().reverse()).map(q => q.x.toFixed(1) + ' ' + q.y.toFixed(1)).join('L') + 'Z', class: 'przejscie' }, '', wPolu());
    document.getElementById('wykresOpis').hidden = !re2.some((a, i) => [0.05, 0.25, 0.5, 0.75, 0.95].some(u => {
      const x = a.x + u * (re4[i].x - a.x), y = a.y + u * (re4[i].y - a.y);
      return x > L && x < prawy && y > G && y < dol;
    }));

    // ---------- linie ----------
    const linie = wPolu();
    const naBrzegu = p => { const i = p.findIndex(q => q.x >= prawy); return i > 0 ? p[i].y : -1; };
    const zajeteV = [];
    const podpisV = (v, y, klasa) => {
      if (maly || y < G + 5 || y > dol - 3 || zajeteV.some(z => Math.abs(z - y) < 16)) return false;
      zajeteV.push(y);
      el('text', { x: prawy + 6, y: y + 5, class: klasa }, liczba(v) + ' m/s');
      return true;
    };
    podpisV(vMax, naBrzegu(granica), 'gruby');
    if (!maly) [0.1, 0.2, 0.3, 0.5, 1, 2, 3, 5].forEach(v => {
      const p = predkosc(v);
      if (podpisV(v, naBrzegu(p), 'vOpis')) el('path', { d: sciezka(p), class: 'v' }, '', linie);
    });
    const rury = wiersze.map((r, i) => ({ nazwa: r.rura.nazwa.split(' (')[0], wybrana: i === nr, p: srednica(r.rura.dw) }));
    rury.filter(r => !r.wybrana).forEach(r => { r.linia = el('path', { d: sciezka(r.p), class: 'dn' }, '', linie); });
    el('path', { d: sciezka(granica), class: 'limit' }, '', linie);
    el('path', { d: `M${L} ${yR}H${prawy}`, class: 'limit' }, '', linie);
    rury.filter(r => r.wybrana).forEach(r => el('path', { d: sciezka(r.p), class: 'dn wybrana' }, '', linie));
    el('rect', { x: L, y: G, width: prawy - L, height: dol - G, class: 'ramka' });
    const xp = X(Gk), yp = Y(pkt.R);
    el('path', { d: `M${xp} ${dol}V${yp}H${L}`, class: 'odczyt' });
    el('circle', { cx: xp, cy: yp, r: 5.5, class: 'punkt' });

    // ---------- osie: metki z odczytem mają pierwszeństwo przed podziałką ----------
    const metka = (tekst, x, y, os) => {
      const e = el('text', { x: x, y: y, class: 'metkaOpis', 'text-anchor': 'middle' }, tekst), b = e.getComputedTextLength() + 10;
      const xs = os === 'x' ? Math.min(Math.max(x, L + b / 2 - 10), prawy - b / 2 + 10) : L - 4 - b / 2;
      e.setAttribute('x', xs);
      e.before(el('rect', { x: xs - b / 2, y: y - 15, width: b, height: 20, class: 'metka' }));
      return [xs - b / 2, xs + b / 2];
    };
    const mx = [metka(dane.fmtG(Gk), xp, dol + 19, 'x')];
    metka(dane.fmtR(pkt.R), 0, yp + 5, 'y');
    osX.sort((a, b) => a[2] - b[2]).forEach(([g, x]) => {
      const e = el('text', { y: dol + 19, class: 'os', 'text-anchor': 'middle' }, liczba(g)), b = e.getComputedTextLength() / 2 + 3;
      x = Math.min(x, W - b + 2);
      e.setAttribute('x', x);
      if (mx.some(z => x + b > z[0] && x - b < z[1])) e.remove(); else mx.push([x - b, x + b]);
    });
    const my = [yp];
    osY.sort((a, b) => a[2] - b[2]).forEach(([r, y]) => {
      if (my.some((z, i) => Math.abs(z - y) < (i ? 14 : 18))) return;
      my.push(y);
      el('text', { x: L - 7, y: y + 5, class: 'os', 'text-anchor': 'end' }, liczba(r));
    });
    el('text', { x: prawy, y: H - 4, class: 'tytulOsi', 'text-anchor': 'end' }, t('wykres_os_g'));
    el('text', { x: 0, y: 14, class: 'tytulOsi' }, t('wykres_os_r'));

    // ---------- podpisy w polu: każdy szuka miejsca wzdłuż swojej linii ----------
    const zajete = [{ x: xp, y: yp, hw: 9, hh: 9, kat: 0 }, { x: xp, y: (yp + dol) / 2, hw: 3, hh: (dol - yp) / 2, kat: 0 }, { x: (L + xp) / 2, y: yp, hw: (xp - L) / 2, hh: 3, kat: 0 }];
    const kropki = (p, r) => p.filter(q => q.x > L && q.x < prawy && q.y > G && q.y < dol).map(q => ({ x: q.x, y: q.y, hw: r, hh: r, kat: 0 }));
    const linR = { x: (L + prawy) / 2, y: yR, hw: (prawy - L) / 2, hh: 1, kat: 0 }, linV = kropki(granica, 1);
    const kreski = rury.map(r => kropki(r.p, r.wybrana ? 3 : 0.5));

    // odsun – o ile nad linią stoi środek napisu; przeszkody – kolejne, coraz łagodniejsze zestawy linii do omijania
    function podpisz(tekst, klasa, p, cel, odsun, przeszkody) {
      const e = el('text', { class: klasa, 'text-anchor': 'middle' }, tekst);
      const hw = e.getComputedTextLength() / 2 + 3, wys = parseFloat(getComputedStyle(e).fontSize), hh = wys * 0.42;
      const miejsce = (j, linieObce, o) => {
        if (j < 4 || j > p.length - 5) return null;
        const a = p[j - 4], b = p[j + 4];
        const kat = Math.atan2(b.y - a.y, b.x - a.x), s = Math.sin(kat), c = Math.cos(kat);
        const n = { x: p[j].x + s * o, y: p[j].y - c * o, hw: hw, hh: hh, kat: kat };
        const zx = hw * Math.abs(c) + hh * Math.abs(s) + 3, zy = hw * Math.abs(s) + hh * Math.abs(c) + 3;
        if (n.x - zx < L || n.x + zx > prawy || n.y - zy < G || n.y + zy > dol) return null;
        return zajete.some(z => kolizja(n, z)) || linieObce.some(z => kolizja(n, z)) ? null : n;
      };
      // Napis limitu może stanąć nad linią albo, gdy brak miejsca, pod nią.
      for (const obce of przeszkody) for (const o of odsun ? [odsun, -odsun] : [0]) for (let i = 0; i < p.length; i++) {
        const n = miejsce(cel + i, obce, o) || miejsce(cel - i, obce, o);
        if (!n) continue;
        zajete.push(Object.assign({}, n, { hw: n.hw + 3, hh: n.hh + 2 }));
        if (wPoza(n.x, n.y)) e.classList.add('naRozu');
        e.setAttribute('transform', `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)}) rotate(${(n.kat * 180 / Math.PI).toFixed(1)}) translate(0 ${(wys * 0.33).toFixed(1)})`);
        return true;
      }
      e.remove();
      return false;
    }
    const przy = (p, x) => { const i = p.findIndex(q => q.x >= x); return i < 0 ? p.length - 1 : i; };

    if (wPoza(L + 60, G + 34)) {
      const e = el('text', { x: L + 9, y: G + 19, class: 'pozaOpis naRozu' }, t('wykres_poza')), b = e.getComputedTextLength() / 2;
      zajete.push({ x: L + 9 + b, y: G + 14, hw: b + 4, hh: 10, kat: 0 });
    }
    const wszystkie = [].concat(...kreski), poziom = [];
    for (let x = L; x <= prawy; x += 3) poziom.push({ x: x, y: yR });
    podpisz(t('wykres_r', { r: liczba(RMax) }), 'limitOpis', poziom, przy(poziom, L + 70), 13, [linV.concat(wszystkie), linV, []]);
    podpisz(t('wykres_v', { v: liczba(vMax) }), 'limitOpis', granica, przy(granica, L + 90), 13, [[linR].concat(wszystkie), [linR], []]);
    // Średnice: małe w rzędzie u góry, duże w kolumnie przy prawym brzegu; dobrana wybiera pierwsza.
    rury.map((r, i) => ({ r: r, i: i })).sort((a, b) => b.r.wybrana - a.r.wybrana).forEach(({ r, i }) => {
      const gora = r.p.findIndex(q => q.y <= G + 40), cel = Math.min(gora < 0 ? r.p.length : gora, przy(r.p, prawy - 32));
      const obce = [linR].concat(linV, ...kreski.filter((_, j) => j !== i));
      const jest = podpisz(r.nazwa, r.wybrana ? 'dnOpis gruby' : 'dnOpis', r.p, cel, 0, [obce, [linR].concat(linV, nr >= 0 && nr !== i ? kreski[nr] : [])]);
      // Bez podpisu znika tylko krótki skrawek w rogu; dłuższa linia zostaje.
      const widac = r.p.filter(q => q.x > L && q.x < prawy && q.y > G && q.y < dol);
      if (!jest && r.linia && (widac.length < 2 || Math.hypot(widac[widac.length - 1].x - widac[0].x, widac[widac.length - 1].y - widac[0].y) < 60)) r.linia.remove();
    });
  }
  document.addEventListener('wynik', e => { dane = e.detail; rysuj(); });
  new ResizeObserver(rysuj).observe(gdzie);
  if (document.fonts) document.fonts.ready.then(rysuj); // szerokości napisów zależą od czcionki
})();
