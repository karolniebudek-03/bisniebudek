/* © 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
(function () {
  'use strict';
  const el = id => document.getElementById(id);
  const PAMIEC = 'kalkulatory.srednice';
  const POLA = ['czynnik', 'stezenie', 'moc', 'jednostkaMocy', 'przeplyw', 'jednostka', 'tz', 'tp', 'dlugosc',
    'material', 'dw', 'k', 'vmax', 'rmax'];
  // Mała wartość dostaje więcej miejsc, żeby nie wyglądała na zero (0,003 zamiast 0,00).
  function fmt(x, n) {
    while (n < 7 && x !== 0 && Number(x.toFixed(n)) === 0) n++;
    return x.toLocaleString('pl-PL', { minimumFractionDigits: n, maximumFractionDigits: n }).replace('-', '−');
  }
  const fmtG = x => fmt(x, x < 10 ? 2 : 0);
  const tryb = () => document.querySelector('input[name=tryb]:checked').value;
  const wybranaRura = () => RURY.find(x => x.id === el('material').value);
  let gestosc = 1000; // ostatnio policzona, do przeliczania jednostek przepływu

  // ---------- pola ----------

  RURY.forEach(m => el('material').add(new Option(m.nazwa, m.id)));
  el('material').add(new Option(t('wlasna'), 'wlasna'));

  // Lista stężeń zależy od czynnika; gdy płyn nie ma wybranego stężenia, wchodzi najbliższe.
  function listaStezen() {
    const lista = Plyny.stezenia(el('czynnik').value), bylo = el('stezenie').value || '35';
    if (!lista.length) return;
    el('stezenie').replaceChildren(...lista.map(s => new Option(s, s)));
    el('stezenie').value = String(lista.reduce((a, b) => Math.abs(b - bylo) <= Math.abs(a - bylo) ? b : a));
  }

  // Jednostki, które wolno dopisać do liczby („10 kW”); wartość = pozycja listy obok pola.
  const DOPISKI = {
    moc: { kw: 'kW', w: 'W' }, przeplyw: { 'kg/h': 'kgh', 'm3/h': 'm3h', 'm³/h': 'm3h', 'l/s': 'ls' },
    tz: { '°c': '', c: '' }, tp: { '°c': '', c: '' }, dlugosc: { m: '' }, dw: { mm: '' }, k: { mm: '' },
    vmax: { 'm/s': '' }, rmax: { 'pa/m': '' }
  };
  const LISTY = { moc: 'jednostkaMocy', przeplyw: 'jednostka' };

  // Rozdziela wpis na liczbę (bez spacji, ze zwykłym minusem) i dopisaną jednostkę.
  function rozbior(id) {
    const s = el(id).value.replace(/\s/g, '').replace(/[−–]/g, '-');
    const m = /^([-\d.,]+)(\D.*)$/.exec(s), j = m && DOPISKI[id][m[2].toLowerCase()];
    return j === undefined || j === null ? { liczba: s, jednostka: '' } : { liczba: m[1], jednostka: j };
  }
  const zapis = id => rozbior(id).liczba;
  const jednostka = id => rozbior(id).jednostka || el(LISTY[id]).value;

  function liczba(id) {
    const s = zapis(id).replace(',', '.');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  // „1.000”: tysiąc czy jeden? Nie zgadujemy.
  const dwuznaczny = id => /^-?[1-9]\d{0,2}\.\d{3}$/.test(zapis(id));

  // Czyta pole; przy błędzie oznacza je i dopisuje komunikat do listy.
  function czytaj(id, warunek, bledy, komunikat, dane) {
    const x = liczba(id);
    const dwuznaczne = dwuznaczny(id);
    const ok = !dwuznaczne && warunek(x);
    if (dwuznaczne) {
      bledy[id] = t('blad_tysiace', { tekst: el(id).value.trim(), duza: zapis(id).replace('.', ''), mala: zapis(id).replace('.', ',') });
    } else if (!ok) bledy[id] = isNaN(x) ? t('blad_liczba') : t(komunikat, dane);
    return x;
  }

  // Błędy pod polami. Poprawiony znika od razu, nowy pojawia się po przerwie w pisaniu albo wyjściu z pola.
  let zegarBledow = 0;
  function pokazBledy(bledy, odRazu) {
    clearTimeout(zegarBledow);
    const ustaw = (id, tekst) => {
      el('b-' + id).textContent = tekst || '';
      el('b-' + id).hidden = !tekst;
      el(id).setAttribute('aria-invalid', String(!!tekst));
    };
    Object.keys(DOPISKI).forEach(id => { if (!bledy[id]) ustaw(id, ''); });
    const nowe = () => Object.keys(bledy).forEach(id => ustaw(id, bledy[id]));
    if (odRazu) nowe(); else zegarBledow = setTimeout(nowe, 900);
  }

  // Zmiana jednostki przelicza wpisaną wartość, a nie zmienia mocy ani przepływu.
  function przeliczajJednostke(pole, lista, mnozniki) {
    let stara = el(lista).value;
    let ost = null; // ostatnie przeliczenie bez zaokrąglenia, żeby 860 kg/h wróciło jako 860
    el(lista).addEventListener('input', () => {
      const x = liczba(pole), m = mnozniki(), nowa = el(lista).value;
      if (x > 0 && !rozbior(pole).jednostka && !dwuznaczny(pole)) {
        const baza = ost && ost.tekst === el(pole).value && ost.mnoznik === m[stara] ? ost.baza : x * m[stara];
        el(pole).value = (baza / m[nowa]).toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 6 }).replace('.', ',');
        ost = { tekst: el(pole).value, mnoznik: m[nowa], baza: baza };
      }
      stara = nowa;
    });
    // „10 kW” po wyjściu z pola → 10 i kW na liście.
    el(pole).addEventListener('change', () => {
      const r = rozbior(pole);
      if (!r.jednostka) return;
      el(pole).value = r.liczba;
      el(lista).value = stara = r.jednostka;
    });
    return () => { stara = el(lista).value; };
  }

  // ---------- liczby na ekranie ----------

  // Tak dokładnie, żeby zaokrąglenie nie zmieniało strony limitu (0,503 zamiast 0,50).
  function fmtLimit(x, n, limit) {
    while (n < 7 && (x > limit) !== (Number(x.toFixed(n)) > limit)) n++;
    return fmt(x, n);
  }
  const fmtR = (x, limit) => fmtLimit(x, x < 1 ? 2 : x < 10 ? 1 : 0, limit);

  // „nagłówek|wartości” → pogrubiony nagłówek i druga linia; bez kreski zwykły tekst.
  function pokazWynik(tekst, blad) {
    const c = tekst.split('|');
    el('wynik').classList.toggle('blad', blad);
    if (c.length < 2) { napis(el('wynik'), tekst); return; }
    const s = document.createElement('strong'), r = document.createElement('span');
    napis(s, c[0]);
    napis(r, c[1]);
    el('wynik').replaceChildren(s, r);
  }

  // Pasek na telefonie i komunikat dla czytnika ekranu powtarzają główny wynik.
  let zegarOgloszenia = 0;
  function powtorzWynik() {
    el('pasekWyniku').replaceChildren(...[...el('wynik').childNodes].map(x => x.cloneNode(true)));
    el('pasekWyniku').classList.toggle('blad', el('wynik').classList.contains('blad'));
    oglos([...el('wynik').childNodes].map(x => x.textContent).join('. '));
  }
  function oglos(tekst) {
    clearTimeout(zegarOgloszenia);
    zegarOgloszenia = setTimeout(() => { el('oglos').textContent = tekst; }, 1200);
  }

  function komorka(tr, tekst, klasa) {
    const td = tr.insertCell();
    napis(td, tekst);
    if (klasa) td.className = klasa;
  }

  function akapit(gdzie, tekst, klasa) {
    const p = document.createElement('p');
    napis(p, tekst);
    if (klasa) p.className = klasa;
    el(gdzie).append(p);
  }

  // ---------- obliczenie ----------

  let jestWynik = false;
  function licz(zdarzenie) {
    const moc = tryb() === 'moc', czynnik = el('czynnik').value, glikol = czynnik !== 'woda';
    const stezenie = glikol ? Number(el('stezenie').value) : 0;
    const mat = wybranaRura();
    el('w-stezenie').hidden = !glikol;
    el('w-podpowiedz-s').hidden = !glikol;
    el('w-moc').hidden = !moc;
    el('w-przeplyw').hidden = moc;
    el('w-dw').hidden = !!mat;
    el('w-podpowiedz').hidden = moc && !glikol;
    el('w-podpowiedz').textContent = t(moc ? 'moc_z_gruntu' : 'po_co_temp');
    el('w-podpowiedz-k').hidden = !!mat && mat.id !== 'stal';
    el('w-podpowiedz-k').textContent = t(mat ? 'k_stal' : 'k_wlasna');
    zapisz();

    const bledy = {}, dodatnia = x => x > 0;
    const P = moc ? czytaj('moc', dodatnia, bledy, 'blad_dodatnia') * (jednostka('moc') === 'kW' ? 1000 : 1) : null;
    const Q = moc ? null : czytaj('przeplyw', dodatnia, bledy, 'blad_dodatnia');
    const zakres = Plyny.zakres(czynnik, stezenie), wZakresie = x => x >= zakres.min && x <= zakres.max;
    const daneZakresu = { min: fmt(zakres.min, 0), max: zakres.max };
    const tz = czytaj('tz', wZakresie, bledy, 'blad_zakres', daneZakresu), tp = czytaj('tp', wZakresie, bledy, 'blad_zakres', daneZakresu);
    const moznaWiecej = glikol && stezenie < Math.max(...Plyny.stezenia(czynnik));
    if (moznaWiecej && tz < zakres.min) bledy.tz += t('blad_stezenie');
    if (moznaWiecej && tp < zakres.min) bledy.tp += t('blad_stezenie');
    let L = null;
    if (el('dlugosc').value.trim()) L = czytaj('dlugosc', dodatnia, bledy, 'blad_dodatnia');
    const dw = mat ? null : czytaj('dw', dodatnia, bledy, 'blad_dodatnia');
    const kMax = 0.05 * (mat ? Math.min(...mat.rury.map(r => r.dw)) : dw > 0 ? dw : 20); // zakres wzoru Colebrooka-White’a
    const k = czytaj('k', x => x >= 0 && x <= kMax + 1e-9, bledy, 'blad_k', { max: (Math.floor(kMax * 1e4 + 1e-6) / 1e4).toLocaleString('pl-PL', { maximumFractionDigits: 4 }) });
    const vMax = czytaj('vmax', dodatnia, bledy, 'blad_dodatnia'), RMax = czytaj('rmax', dodatnia, bledy, 'blad_dodatnia');
    if (moc && tz === tp && !bledy.tz && !bledy.tp) bledy.tp = t('blad_dt');

    // Przy błędzie zostaje poprzedni wynik, wyszarzony i podpisany.
    const zle = Object.keys(bledy).length > 0;
    pokazBledy(bledy, !zdarzenie || zdarzenie.type === 'change' || !jestWynik);
    el('prawa').classList.toggle('stare', zle);
    el('nieaktualne').hidden = !zle || !jestWynik;
    el('wyniki').hidden = !jestWynik && zle;
    if (zle && !jestWynik) { pokazWynik(t('popraw'), true); powtorzWynik(); return; }
    if (zle) { el('pasekWyniku').textContent = t('nieaktualne'); oglos(t('nieaktualne')); return; }
    jestWynik = true;
    el('uwaga').replaceChildren();

    const w = Plyny.wlasciwosci(czynnik, stezenie, (tz + tp) / 2), dt = Math.abs(tz - tp), jedn = moc ? '' : jednostka('przeplyw');
    gestosc = w.rho;
    const m = moc ? Hydraulika.strumienMasy(P, dt, w.cp)
      : jedn === 'kgh' ? Q / 3600 : jedn === 'm3h' ? Q / 3600 * w.rho : Q / 1000 * w.rho;
    const V = m / w.rho;
    const rury = mat ? mat.rury : [{ nazwa: 'd_w ' + fmt(dw, 1), dw: dw }];
    const wynik = Hydraulika.dobierz(V, rury, k, w, vMax, RMax);
    const d = wynik.wiersze[wynik.wybrany];

    const pokaz = d || (mat ? null : wynik.wiersze[0]);
    if (pokaz) {
      const o = { rura: pokaz.rura.nazwa, G: fmtG(m * 3600), V: fmt(V * 3600, V * 3600 < 1 ? 3 : 2), v: fmtLimit(pokaz.v, 2, vMax), R: fmtR(pokaz.R, RMax) };
      pokazWynik(t(mat ? 'wynik' : d ? 'wlasna_ok' : 'wlasna_zla', o) + '|' + t('wartosci', o)
        + (L ? t('wynik_dp', { dp: fmt(pokaz.R * L / 1000, 2) }) : ''), !d);
    } else pokazWynik(t('brak'), true);

    powtorzWynik();

    // Rysunki (szereg.js, wykres.js) dostają gotowe wyniki
    document.dispatchEvent(new CustomEvent('wynik', { detail: { m, V, rury, k, w, vMax, RMax, wynik, wlasna: !mat, fmtR: x => fmtR(x, RMax), fmtG } }));

    // Ostrzeżenia
    if (pokaz && pokaz.ruch === 'przejsciowy') akapit('uwaga', t('uwaga_re', { re: fmt(pokaz.re, 0) }) + (pokaz.re < 2300 ? t('uwaga_re_opor') : ''));
    if (mat && mat.tMax && Math.max(tz, tp) > mat.tMax) akapit('uwaga', t('uwaga_tmax', { rura: mat.nazwa, t: mat.tMax }));
    const kr = glikol ? Plyny.krzepniecie(czynnik, stezenie) : 0;
    if (glikol && Math.min(tz, tp) - kr < 5) akapit('uwaga', t('uwaga_krzepniecie', { kr: fmt(kr, 1) }));

    // Tabela
    document.querySelector('th.dp').hidden = !L;
    document.querySelector('#wyniki table').classList.toggle('zdp', !!L);
    el('tabela').replaceChildren();
    wynik.wiersze.forEach((x, i) => {
      const tr = el('tabela').insertRow(), uwagi = [];
      if (mat && i === wynik.wybrany) { tr.className = 'dobrana'; uwagi.push(t('dobrana')); }
      if (!x.okV || !x.okR) uwagi.push(t(x.okR ? 'ponad_v' : x.okV ? 'ponad_r' : 'ponad_vr'));
      if (x.ruch !== 'turbulentny') uwagi.push(t(x.ruch));
      komorka(tr, x.rura.nazwa);
      komorka(tr, fmt(x.rura.dw, 1), 'dw');
      komorka(tr, fmtLimit(x.v, 2, vMax), x.okV ? '' : 'ponad');
      komorka(tr, fmtR(x.R, RMax), x.okR ? '' : 'ponad');
      if (L) komorka(tr, fmt(x.R * L / 1000, 2));
      komorka(tr, fmt(x.re, 0), 're');
      komorka(tr, uwagi.join(', '), 'uwagi');
    });

    // Wzory z podstawieniami (dla dobranej średnicy, a gdy jej brak – dla największej)
    const p = d || wynik.wiersze[wynik.wiersze.length - 1], wzor = s => akapit('obliczenia', s, 'wzor');
    el('obliczenia').replaceChildren();
    akapit('obliczenia', (glikol ? t('glikol_opis', { nazwa: t('cz_' + czynnik).split(' +')[0], s: stezenie, kr: fmt(kr, 1) }) : t('woda_opis'))
      + t('wlasciwosci', { t: fmt(w.t, 1), rho: fmt(w.rho, 1), cp: fmt(w.cp / 1000, 3), mu: fmt(w.mu * 1000, 3), ni: fmt(w.mu / w.rho * 1e6, 2) }));
    if (glikol) akapit('obliczenia', t('opis_' + czynnik));
    if (moc) wzor(`G = 3600·P / (c_p·Δt) = 3600·${fmt(P / 1000, 3)} / (${fmt(w.cp / 1000, 3)}·${fmt(dt, 1)}) = ${fmt(m * 3600, 1)} kg/h`);
    wzor(`V = G/ρ = ${fmt(m * 3600, 1)} / ${fmt(w.rho, 1)} = ${fmt(V * 3600, 3)} m³/h`);
    wzor(`${p.rura.nazwa}: v = 4V / (π·d_w²) = ${fmtLimit(p.v, 3, vMax)} m/s`);
    wzor(`Re = ρ·v·d_w/μ = ${fmt(p.re, 0)};  λ = ${fmt(p.lambda, 4)}`);
    wzor(`R = λ/d_w · ρ·v²/2 = ${fmt(p.lambda, 4)}/${fmt(p.rura.dw / 1000, 4)} · ${fmt(w.rho, 1)}·${fmt(p.v, 3)}²/2 = ${fmtLimit(p.R, 1, RMax)} Pa/m`);
    wzor('1/√λ = −2·log_10( k/(3,7·d_w) + 2,51/(Re·√λ) )');
    ['opor_opis', 'zakres_opis', 'limity_opis'].forEach(x => akapit('obliczenia', t(x)));
    if (mat) akapit('obliczenia', t('zrodlo') + ': ' + mat.opis);
  }

  // ---------- pamięć przeglądarki ----------

  function zapisz() {
    try {
      const s = { tryb: tryb() };
      POLA.forEach(p => { s[p] = el(p).value; });
      localStorage.setItem(PAMIEC, JSON.stringify(s));
    } catch (e) { /* pamięć wyłączona – strona działa bez niej */ }
  }

  function wczytaj() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(PAMIEC)); } catch (e) { /* jw. */ }
    if (!s || typeof s !== 'object') s = {};
    // Nieznana pozycja listy albo brak pola w starym zapisie → zostaje wartość domyślna.
    POLA.forEach(p => {
      const e = el(p), x = s[p];
      if (typeof x === 'string' && (e.tagName !== 'SELECT' || [...e.options].some(o => o.value === x))) e.value = x;
      if (p === 'czynnik') listaStezen();
    });
    if (typeof s.k !== 'string') domyslneK();
    if (s.tryb === 'przeplyw') document.querySelector('input[name=tryb][value=przeplyw]').checked = true;
  }

  function domyslneK() {
    const m = wybranaRura();
    if (m) el('k').value = String(m.k).replace('.', ',');
  }

  // Pod każdym polem miejsce na błąd; jednostka i błąd powiązane z polem dla czytników ekranu.
  Object.keys(DOPISKI).forEach(id => {
    const p = document.createElement('p'), j = el(id).parentElement.querySelector('span');
    p.id = 'b-' + id;
    p.className = 'bladPola';
    p.hidden = true;
    el(id).parentElement.after(p);
    if (j) j.id = 'j-' + id;
    el(id).setAttribute('aria-describedby', (j ? 'j-' + id + ' ' : '') + 'b-' + id);
  });

  listaStezen();
  wczytaj();
  const zerujMoc = przeliczajJednostke('moc', 'jednostkaMocy', () => ({ kW: 1000, W: 1 }));
  const zerujPrzeplyw = przeliczajJednostke('przeplyw', 'jednostka', () => ({ kgh: 1, m3h: gestosc, ls: 3.6 * gestosc }));
  el('czynnik').addEventListener('input', listaStezen);
  el('material').addEventListener('input', domyslneK);
  el('dane').addEventListener('input', licz);
  el('dane').addEventListener('change', licz);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(w => el('pasekWyniku').classList.toggle('widoczny', !w[0].isIntersecting)).observe(el('wynik'));
  }
  el('dane').addEventListener('submit', e => e.preventDefault());
  el('domyslne').addEventListener('click', () => {
    el('dane').reset();
    el('stezenie').value = '35';
    zerujMoc();
    zerujPrzeplyw();
    domyslneK();
    licz();
  });
  addEventListener('beforeprint', () => { document.querySelector('details').open = true; });
  licz();
})();
