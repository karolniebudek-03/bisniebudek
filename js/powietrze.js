/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Powietrze i kanały wentylacyjne – same obliczenia, bez interfejsu.
   Strumień V w m3/s, wymiary i chropowatość w mm, ciśnienie 1013 hPa. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hydraulika.js'));
  else root.Powietrze = factory(root.Hydraulika);
})(typeof self !== 'undefined' ? self : this, function (Hydraulika) {
  'use strict';

  const P = 101325, T_MIN = -40, T_MAX = 100;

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

  return { T_MIN: T_MIN, T_MAX: T_MAX, powietrze: powietrze, srednicaHydrauliczna: srednicaHydrauliczna,
    srednicaRownowazna: srednicaRownowazna, okragly: okragly, prostokatny: prostokatny, dobierz: dobierz };
});
