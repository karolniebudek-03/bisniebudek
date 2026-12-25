/* © 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Cały typoszereg w jednej skali: przekroje stojące na wspólnej linii.
   Pełny otwór = dobrana, przekreślony = ponad limit, pusty = większa niż potrzeba. */
(function () {
  'use strict';
  const gdzie = document.getElementById('szereg'), NS = 'http://www.w3.org/2000/svg';
  let dane = null;
  const zewn = r => { const m = /(\d+(?:,\d+)?)×/.exec(r.nazwa); return m ? Number(m[1].replace(',', '.')) : r.dw; };

  function rysuj() {
    const st = getComputedStyle(gdzie), W = Math.floor(gdzie.clientWidth - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight));
    if (!dane || W < 100) return;
    const { wynik } = dane, waski = W < 620;
    const rury = wynik.wiersze.map((w, i) => ({ w: w, i: i, dz: zewn(w.rura), nazwa: w.rura.nazwa.split(' (')[0] }));
    const min = r => Math.max(26, r.nazwa.length * 8.8), odstep = waski ? 6 : 14, m = waski ? 1 : 5;
    // Największa skala, przy której szereg mieści się na szerokość (na telefonie w kilku rzędach).
    const uloz = s => {
      const rzedy = [[]]; let x = 0;
      rury.forEach(r => {
        const b = Math.max(min(r), r.dz * s);
        if (x + b > W && rzedy[rzedy.length - 1].length) { rzedy.push([]); x = 0; }
        rzedy[rzedy.length - 1].push(Object.assign({ x: x, b: b }, r)); x += b + odstep;
      });
      return rzedy;
    };
    const maksRzedow = waski ? 2 : 1, dzMax = Math.max(...rury.map(r => r.dz));
    let s = Math.min(3, (waski ? 96 : 164) / dzMax), rzedy = uloz(s);
    while (rzedy.length > maksRzedow && s > 0.3) { s *= 0.97; rzedy = uloz(s); }
    const svg = document.createElementNS(NS, 'svg');
    const el = (n, a, t) => { const e = document.createElementNS(NS, n); Object.keys(a).forEach(k => e.setAttribute(k, a[k])); if (t) napis(e, t); svg.append(e); return e; };
    const stany = new Set();
    let y = 0;
    rzedy.forEach(rz => {
      const h = Math.max(...rz.map(r => r.dz * s)); y += h + 8;
      const razem = rz[rz.length - 1].x + rz[rz.length - 1].b, roz = rz.length > 1 && !waski ? (W - razem) / (rz.length - 1) : 0;
      el('path', { d: `M0 ${y + 1}H${W}`, class: 'podloga' });
      rz.forEach((r, j) => {
        const x = r.x + j * roz + r.b / 2, R = r.dz * s / 2, Ri = r.w.rura.dw * s / 2, cy = y - R;
        const stan = r.i === wynik.wybrany ? 'dobrana' : !r.w.okV || !r.w.okR ? 'zamala' : 'wieksza';
        stany.add(stan);
        const ko = q => `M${x - q} ${cy}a${q} ${q} 0 1 1 ${2 * q} 0a${q} ${q} 0 1 1 ${-2 * q} 0Z`;
        el('path', { d: ko(Ri), class: 'otwor ' + stan });
        el('path', { d: ko(Math.max(R, Ri + 1.2)) + ko(Ri), 'fill-rule': 'evenodd', class: 'scianka ' + stan });
        if (stan === 'zamala') { const q = R + 4; el('path', { d: `M${x - q * .75} ${cy + q * .75}L${x + q * .75} ${cy - q * .75}`, class: 'skreslenie' }); }
        if (stan === 'dobrana') el('path', { d: `M${x - r.b / 2 - m} ${y + 5}h${r.b + 2 * m}v23h${-r.b - 2 * m}Z`, class: 'metka' });
        el('text', { x: x, y: y + 22, 'text-anchor': 'middle', class: stan }, r.nazwa);
      });
      y += 32;
    });
    svg.setAttribute('width', W); svg.setAttribute('height', y); svg.setAttribute('viewBox', `0 0 ${W} ${y}`);
    gdzie.replaceChildren(svg);
    // Objaśnienie tylko tych znaków, które są na rysunku; przy własnej średnicy zbędne.
    document.getElementById('legenda').replaceChildren(...(dane.wlasna ? [] : ['zamala', 'dobrana', 'wieksza']).filter(s => stany.has(s)).map(s => {
      const e = document.createElement('span');
      e.textContent = t('legenda_' + s);
      return e;
    }).flatMap(e => [e, ' ']));
  }
  document.addEventListener('wynik', e => { dane = e.detail; rysuj(); });
  new ResizeObserver(rysuj).observe(gdzie);
})();
