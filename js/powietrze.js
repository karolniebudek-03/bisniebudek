/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Powietrze i kanały wentylacyjne – same obliczenia, bez interfejsu.
   Strumień V w m3/s, wymiary i chropowatość w mm, ciśnienie 1013 hPa. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hydraulika.js'));
  else root.Powietrze = factory(root.Hydraulika);
})(typeof self !== 'undefined' ? self : this, function (Hydraulika) {
  'use strict';

  const P = 101325, T_MIN = -40, T_MAX = 100, BOK_MIN = 50, BOK_MAX = 10000, PROPORCJA = 4;

  // Powietrze suche: gęstość z równania stanu gazu, lepkość dynamiczna wg Sutherlanda. Poza zakresem zwraca null.
  function powietrze(t) {
    if (!(t >= T_MIN && t <= T_MAX)) return null;
    const T = t + 273.15;
    return { t: t, rho: P / (287.05 * T), mu: 1.716e-5 * Math.pow(T / 273.15, 1.5) * (273.15 + 110.4) / (T + 110.4) };
  }

  const srednicaHydrauliczna = (a, b) => 2 * a * b / (a + b);

  // Kanał okrągły, przy tym samym strumieniu dający ten sam opór (przepływ turbulentny).
  // Do prędkości i oporu prostokąta służy d_h, nigdy d_e z rzeczywistą prędkością.
  const srednicaRownowazna = (a, b) => 1.30 * Math.pow(a * b, 0.625) / Math.pow(a + b, 0.25);

  const okragly = (V, d, k, w) => Hydraulika.przewod(V, d, k, w);

  // Prostokąt = przewód o średnicy d_h, w którym płynie strumień dający rzeczywistą prędkość V/(a·b).
  function prostokatny(V, a, b, k, w) {
    const dh = srednicaHydrauliczna(a, b);
    return Object.assign({ dh: dh }, Hydraulika.przewod(V * Math.PI * dh * dh / 4 / (a * b), dh, k, w));
  }

  // Najmniejsza średnica z szeregu w obu limitach; wynik jak Hydraulika.dobierz.
  function dobierz(V, srednice, k, w, vMax, RMax) {
    return Hydraulika.dobierz(V, srednice.map(d => ({ nazwa: 'Ø' + d, dw: d })), k, w, vMax, RMax);
  }

  // Jeden bok stały, drugi szukany: najmniejszy z szeregu w obu limitach (wybrany: -1, gdy żaden).
  // minimum – najmniejszy wymiar w pełnych mm: między poprzednim bokiem szeregu a dobranym, a gdy żaden nie pasuje –
  // powyżej największego, do BOK_MAX. null, gdy wystarcza już najmniejszy bok szeregu albo nie ma go w zakresie.
  // Prędkość i opór maleją ze wzrostem boku, więc wystarczy połowienie.
  function dobierzBok(V, staly, boki, k, w, vMax, RMax) {
    const licz = x => {
      const p = prostokatny(V, x, staly, k, w);
      return Object.assign({ bok: x, okV: p.v <= vMax, okR: p.R <= RMax }, p);
    };
    const pasuje = x => { const p = licz(x); return p.okV && p.okR; };
    const wiersze = boki.slice().sort((x, y) => x - y).map(licz), i = wiersze.findIndex(x => x.okV && x.okR);
    let minimum = null;
    if (i !== 0) {
      let za = wiersze[i < 0 ? wiersze.length - 1 : i - 1].bok, ok = i < 0 ? BOK_MAX : wiersze[i].bok;
      if (i > 0 || pasuje(ok)) {
        while (ok - za > 1) { const s = Math.floor((za + ok) / 2); if (pasuje(s)) ok = s; else za = s; }
        minimum = ok;
      }
    }
    return { wiersze: wiersze, wybrany: i, minimum: minimum };
  }

  // Oba boki szukane (a ≥ b, a/b ≤ PROPORCJA). Dla każdej wysokości b najmniejszy pasujący bok a, bez kanałów,
  // od których inny pasujący jest mniejszy w obu wymiarach. Wybrany ma najmniejszy obwód, czyli najmniej blachy;
  // przy równym obwodzie – bliższy kwadratu. Gdy nic nie pasuje: największy kanał i wybrany -1.
  function dobierzKanal(V, boki, k, w, vMax, RMax) {
    const rosnaco = boki.slice().sort((x, y) => x - y), wiersze = [];
    const licz = (a, b) => {
      const p = prostokatny(V, a, b, k, w);
      return Object.assign({ a: a, b: b, okV: p.v <= vMax, okR: p.R <= RMax }, p);
    };
    rosnaco.forEach(b => {
      const x = rosnaco.filter(a => a >= b && a <= PROPORCJA * b).map(a => licz(a, b)).find(p => p.okV && p.okR);
      if (x && !wiersze.some(y => y.a <= x.a && y.b <= x.b)) wiersze.push(x);
    });
    const maks = rosnaco[rosnaco.length - 1];
    if (!wiersze.length) return { wiersze: [licz(maks, maks)], wybrany: -1, minimum: null };
    let i = 0;
    wiersze.forEach((x, j) => { if (x.a + x.b <= wiersze[i].a + wiersze[i].b) i = j; });
    return { wiersze: wiersze, wybrany: i, minimum: null };
  }

  return { PROPORCJA: PROPORCJA, dobierzKanal: dobierzKanal, BOK_MIN: BOK_MIN, BOK_MAX: BOK_MAX, dobierzBok: dobierzBok, T_MIN: T_MIN, T_MAX: T_MAX, powietrze: powietrze, srednicaHydrauliczna: srednicaHydrauliczna,
    srednicaRownowazna: srednicaRownowazna, okragly: okragly, prostokatny: prostokatny, dobierz: dobierz };
});
