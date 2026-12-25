/* © 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Czynniki: woda (tablica w hydraulika.js) i mieszanki glikolu etylenowego albo propylenowego z wodą.
   Glikole: współczynniki wielomianów z biblioteki CoolProp (płyny AEG i APG: dane ASHRAE 2001, dopasowanie
   Skovrup 2013), stężenia objętościowe. CoolProp: licencja MIT, pełny tekst w js/LICENSE-CoolProp.txt. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./hydraulika.js'));
  else root.Plyny = factory(root.Hydraulika);
})(typeof self !== 'undefined' ? self : this, function (H) {
  'use strict';
  const GLIKOLE = {};
  const T_MIN = -35, T_MAX = 100; // [°C] zakres dopasowania

  // Wiersze: kolejne potęgi (T − Tbase) [K], kolumny: kolejne potęgi (x − xbase), x – udział objętościowy.
  // rho [kg/m3], cp [J/(kg·K)], lnMu = ln(lepkość dynamiczna [Pa·s]), lnTkr = ln(temperatura krzepnięcia [K])
  GLIKOLE.etylenowy = {
    stezenia: [20, 25, 30, 35, 40, 45, 50, 55, 60],
    Tbase: 305.65, xbase: 0.35,
    rho: [
        [1047.337, 140.4485, -48.70559, 71.41693, 52.4585, -693.3962],
        [-0.4505054, -0.3001582, -0.03952614, 0.02496264, -0.06817575, 0],
        [-0.002432696, -0.00002084384, 0.0003108353, -0.0008979712, 0, 0],
        [-3.725179e-9, 0.000001044785, -0.000004391164, 0, 0, 0]
      ],
    cp: [
        [3596.551, -1707.073, -444.7538, -552.7923, -715.9059, 7905.301],
        [3.096886, 5.184379, -0.7061384, 0.7949891, -0.6689394, 0],
        [-0.00003388642, 0.0003639717, 0.0009169943, -0.005359818, 0, 0],
        [3.171281e-7, -0.000002457344, 0.00001419543, 0, 0, 0]
      ],
    lnMu: [
        [-6.319551, 2.881296, 0.8374394, -19.29626, -13.10981, 252.8586],
        [-0.02410848, -0.01593008, -0.006961209, -0.06322254, -0.2651482, 0],
        [0.0001764482, 0.0001708786, -0.0004014337, -0.00024771, 0, 0],
        [-0.000001315418, -0.000001745316, 0.000009973463, 0, 0, 0]
      ],
    lnTkr: [5.534468, -0.3574293, -0.6535113, -0.9039166, 1.048048, 4.622116]
  };

  GLIKOLE.propylenowy = {
    stezenia: [25, 30, 35, 40, 45, 50, 55, 60],
    Tbase: 305.65, xbase: 0.35,
    rho: [
        [1026.177, 72.53677, -65.32547, 34.66575, -15.82785, -213.9879],
        [-0.5350059, -0.5056296, 0.1751278, -0.092333, 0.02877433, 0],
        [-0.002566157, -0.0001703579, 0.001165892, -0.000207517, 0, 0],
        [-5.177316e-9, 9.673169e-9, 3.368862e-7, 0, 0, 0]
      ],
    cp: [
        [3815.392, -1391.877, -1121.4, -419.3939, -243.53, 4054.145],
        [3.025751, 5.558605, -0.1073388, 0.5290725, -2.262081, 0],
        [0.00004165345, -0.00009032069, -0.003392169, 0.01079472, 0, 0],
        [-4.30948e-7, -0.00000133518, 0.00003538903, 0, 0, 0]
      ],
    lnMu: [
        [-6.025825, 3.573663, -1.995205, -6.42511, 36.01949, 53.50879],
        [-0.03284399, -0.03838339, 0.08223532, 0.01520795, -1.123741, 0],
        [0.0002492009, 0.0003529886, -0.0005119547, -0.0006572286, 0, 0],
        [-0.000001155771, -0.000001216539, 0.000003230125, 0, 0, 0]
      ],
    lnTkr: [5.546103, -0.326277, -0.6666873, -0.8800598, -1.071417, -1.875782]
  };

  const potegi = (wsp, dx) => wsp.reduceRight((s, a) => s * dx + a, 0);
  const wielomian = (M, dT, dx) => M.reduceRight((s, wiersz) => s * dT + potegi(wiersz, dx), 0);

  const stezenia = czynnik => czynnik === 'woda' ? [] : GLIKOLE[czynnik].stezenia;
  function krzepniecie(czynnik, s) {
    const g = GLIKOLE[czynnik];
    return Math.exp(potegi(g.lnTkr, s / 100 - g.xbase)) - 273.15;
  }

  // Zakres temperatur [°C]: od krzepnięcia (nie niżej niż −35) do 100.
  function zakres(czynnik, stezenie) {
    if (czynnik === 'woda') return { min: 0, max: 100 };
    return { min: Math.max(T_MIN, Math.ceil(krzepniecie(czynnik, stezenie))), max: T_MAX };
  }

  // {t, rho [kg/m3], cp [J/(kg·K)], mu [Pa·s]} albo null poza zakresem.
  function wlasciwosci(czynnik, stezenie, t) {
    if (czynnik === 'woda') return H.woda(t);
    const g = GLIKOLE[czynnik], z = zakres(czynnik, stezenie);
    if (!g.stezenia.includes(stezenie) || !(t >= z.min && t <= z.max)) return null;
    const dT = t + 273.15 - g.Tbase, dx = stezenie / 100 - g.xbase;
    return { t: t, rho: wielomian(g.rho, dT, dx), cp: wielomian(g.cp, dT, dx), mu: Math.exp(wielomian(g.lnMu, dT, dx)) };
  }

  return { stezenia: stezenia, zakres: zakres, krzepniecie: krzepniecie, wlasciwosci: wlasciwosci };
});
