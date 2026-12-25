/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Hydraulika przewodów wodnych – same obliczenia, bez interfejsu.
   Jednostki wewnątrz modułu: SI (kg/s, m3/s, m, Pa, Pa·s). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Hydraulika = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Woda przy ok. 1 atm: t [°C], gęstość [kg/m3], cp [kJ/(kg·K)], lepkość dynamiczna [mPa·s]
  const WODA = [
    [0, 999.8, 4.217, 1.792], [10, 999.7, 4.192, 1.307], [20, 998.2, 4.182, 1.002],
    [30, 995.7, 4.178, 0.798], [40, 992.2, 4.179, 0.653], [50, 988.0, 4.181, 0.547],
    [60, 983.2, 4.185, 0.467], [70, 977.8, 4.190, 0.404], [80, 971.8, 4.197, 0.355],
    [90, 965.3, 4.205, 0.315], [100, 958.4, 4.216, 0.282]
  ];

  // Właściwości wody, interpolacja liniowa; poza zakresem 0–100 °C zwraca null.
  function woda(t) {
    if (!(t >= 0 && t <= 100)) return null;
    const i = Math.min(Math.floor(t / 10), WODA.length - 2);
    const a = WODA[i], b = WODA[i + 1], k = (t - a[0]) / (b[0] - a[0]);
    const mid = j => a[j] + k * (b[j] - a[j]);
    return { t: t, rho: mid(1), cp: mid(2) * 1000, mu: mid(3) / 1000 };
  }

  // Strumień masy [kg/s] z mocy [W] i różnicy temperatur [K].
  function strumienMasy(mocW, dt, cp) { return mocW / (cp * dt); }

  // Współczynnik oporów liniowych: Re < 2300 → 64/Re, wyżej Colebrook-White.
  // Przy Re = 2300 λ skacze o ok. 70 %, dlatego zakres 2000–4000 jest zaznaczony na wykresie jako przejściowy.
  function lambda(re, k, d) {
    if (re < 2300) return { lambda: 64 / re, ruch: re < 2000 ? 'laminarny' : 'przejsciowy' };
    let f = 0.02;
    for (let i = 0; i < 100; i++) {
      const n = Math.pow(-2 * Math.log10(k / d / 3.7 + 2.51 / (re * Math.sqrt(f))), -2);
      const koniec = Math.abs(n - f) < 1e-12;
      f = n;
      if (koniec) break;
    }
    return { lambda: f, ruch: re < 4000 ? 'przejsciowy' : 'turbulentny' };
  }

  // Jedna średnica. V [m3/s], dw i k [mm], w – wynik woda().
  function przewod(V, dw, k, w) {
    const d = dw / 1000;
    const v = V / (Math.PI * d * d / 4);
    const re = w.rho * v * d / w.mu;
    const o = lambda(re, k / 1000, d);
    return { v: v, re: re, lambda: o.lambda, ruch: o.ruch, R: o.lambda / d * w.rho * v * v / 2 };
  }

  // Cały typoszereg + indeks najmniejszej średnicy spełniającej oba limity (-1: żadna).
  function dobierz(V, rury, k, w, vMax, RMax) {
    const wiersze = rury.map(r => {
      const p = przewod(V, r.dw, k, w);
      return Object.assign({ rura: r, okV: p.v <= vMax, okR: p.R <= RMax }, p);
    }).sort((a, b) => a.rura.dw - b.rura.dw);
    return { wiersze: wiersze, wybrany: wiersze.findIndex(x => x.okV && x.okR) };
  }

  return { woda: woda, strumienMasy: strumienMasy, lambda: lambda, przewod: przewod, dobierz: dobierz };
});
