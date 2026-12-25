/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Przekroje kanałów w jednej skali, na wspólnej linii, z lekkimi liniami wymiarowymi.
   Okrągłe: część typoszeregu. Prostokątny: podany kanał, zamiennik z szeregu i średnica o tym samym oporze. */
(function () {
  'use strict';
  const gdzie = document.getElementById('szereg'), NS = 'http://www.w3.org/2000/svg';
  let dane = null;

  function rysuj() {
    const st = getComputedStyle(gdzie), W = Math.floor(gdzie.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight));
    if (!dane || W < 100) return;
    const waski = W < 620, prost = dane.ksztalt === 'p', litera = waski ? 7.6 : 8.6;
    // Miejsce na linie wymiarowe a (nad kanałem) i b (z lewej).
    const nad = prost ? 30 : 4, lewy = prost ? 30 : 0, odstep = waski ? 8 : prost ? 56 : 16;
    const poz = dane.pozycje.map(p => {
      const opis = p.opis || '';
      return Object.assign({ min: Math.max(26, p.nazwa.length * (litera + .6) + 6, opis.length * (litera - .6)) }, p);
    });
    const uloz = s => {
      const rzedy = [[]]; let x = lewy;
      poz.forEach(p => {
        const b = Math.max(p.min, p.a * s);
        if (x + b > W && rzedy[rzedy.length - 1].length) { rzedy.push([]); x = lewy; }
        rzedy[rzedy.length - 1].push(Object.assign({}, p, { x: x, sz: b })); x += b + odstep;
      });
      return rzedy;
    };
    const mieszcza = (rzedy, ile) => rzedy.length <= ile && rzedy.every(r => r[r.length - 1].x + r[r.length - 1].sz <= W);
    let maksRzedow = prost ? 1 : poz.length > 10 ? (waski ? 5 : 2) : waski ? 2 : 1;
    const dMax = Math.max(...poz.map(p => p.b)), start = (waski ? 96 : poz.length > 10 ? 120 : 150) / dMax;
    let s, rzedy;
    const skaluj = () => { s = start; rzedy = uloz(s); while (!mieszcza(rzedy, maksRzedow) && s > 0.002) { s *= 0.97; rzedy = uloz(s); } };
    skaluj();
    // Gdy podpisy zabierają całą szerokość, lepiej dołożyć rząd niż zmniejszać koła do kropek.
    while (!prost && s * dMax < 60 && maksRzedow < 9) { maksRzedow++; skaluj(); }

    const svg = document.createElementNS(NS, 'svg');
    const el = (n, a, tekst) => { const e = document.createElementNS(NS, n); Object.keys(a).forEach(k => e.setAttribute(k, a[k])); if (tekst) e.textContent = tekst; svg.append(e); return e; };
    // Linia wymiarowa z wąskimi grotami; kąt 0 – pozioma, 90 – pionowa.
    const wymiar = (x, y, dl, kat, klasa) => {
      const g = Math.min(8, dl / 3);
      el('path', { d: `M0 0H${dl}M${g} -2L0 0L${g} 2M${dl - g} -2L${dl} 0L${dl - g} 2`, transform: `translate(${x} ${y}) rotate(${kat})`, class: 'wymiarowa ' + klasa });
    };
    let y = 0;
    rzedy.forEach(rz => {
      const h = Math.max(...rz.map(p => p.b * s)); y += h + nad + 4;
      const ost = rz[rz.length - 1], roz = rz.length > 1 && !waski && !prost ? (W - ost.x - ost.sz) / (rz.length - 1) : 0;
      el('path', { d: `M0 ${y + 1}H${W}`, class: 'podloga' });
      rz.forEach((p, j) => {
        const x = p.x + j * roz + p.sz / 2, sz = Math.max(2, p.a * s), wys = Math.max(2, p.b * s), l = x - sz / 2, g = y - wys, cy = y - wys / 2;
        if (p.kolo) el('circle', { cx: x, cy: cy, r: sz / 2, class: 'kanal ' + p.stan });
        else el('rect', { x: l, y: g, width: sz, height: wys, class: 'kanal ' + p.stan });
        if (p.stan === 'zamala') {
          const q = p.kolo ? .75 * (sz / 2 + 4) : 0;
          el('path', { d: p.kolo ? `M${x - q} ${cy + q}L${x + q} ${cy - q}` : `M${l - 5} ${y}L${l + sz + 5} ${g}`, class: 'skreslenie' });
        }
        if (!p.kolo) {
          el('path', { d: `M${l} ${g - 4}V${g - 16}M${l + sz} ${g - 4}V${g - 16}M${l - 4} ${g}H${l - 16}M${l - 4} ${y}H${l - 16}`, class: 'pomocnicza' });
          wymiar(l, g - 12, sz, 0, 'nazewnatrz'); wymiar(l - 12, g, wys, 90, 'nazewnatrz');
          el('text', { x: x, y: g - 17, 'text-anchor': 'middle', class: 'wymiarOpis' }, 'a');
          el('text', { x: l - 18, y: Math.min(cy + 5, y - 4), 'text-anchor': 'end', class: 'wymiarOpis' }, 'b');
        } else if (p.stan === 'dobrana' && sz >= 22) {
          wymiar(l + 1, cy, sz - 2, 0, 'wewnatrz');
          el('text', { x: x, y: cy - 4, 'text-anchor': 'middle', class: 'wymiarOpis wewnatrz' }, 'd');
        }
        if (p.metka) el('path', { d: `M${x - p.sz / 2 - 2} ${y + 5}h${p.sz + 4}v23h${-p.sz - 4}Z`, class: 'metka' });
        el('text', { x: x, y: y + 22, 'text-anchor': 'middle', class: p.metka ? 'dobrana' : p.stan }, p.nazwa);
        if (p.opis) el('text', { x: x, y: y + 44, 'text-anchor': 'middle', class: 'opis' }, p.opis);
      });
      y += prost ? 52 : 32;
    });
    svg.setAttribute('width', W); svg.setAttribute('height', y); svg.setAttribute('viewBox', `0 0 ${W} ${y}`);
    gdzie.replaceChildren(svg);
    const stany = prost ? ['skala'] : ['zamala', 'dobrana', 'wieksza'].filter(x => poz.some(p => p.stan === x));
    document.getElementById('legenda').replaceChildren(...stany.flatMap(x => {
      const e = document.createElement('span');
      e.textContent = t(prost ? 'ka_legenda_skala' : 'legenda_' + x);
      return [e, ' '];
    }));
  }
  document.addEventListener('wynik', e => { dane = e.detail; rysuj(); });
  new ResizeObserver(rysuj).observe(gdzie);
})();
