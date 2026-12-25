/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
(function () {
  'use strict';
  const PAMIEC = 'kalkulatory.kanaly', ILE = 10;
  const POLA = ['przeplyw', 'jednostka', 'temp', 'dlugosc', 'a', 'b', 'szeregi', 'k', 'vmax', 'rmax'];
  const F = Formularz({
    przeplyw: { 'm3/h': 'm3h', 'm³/h': 'm3h', 'm3/s': 'm3s', 'm³/s': 'm3s', 'l/s': 'ls' },
    temp: { '°c': '', c: '' }, dlugosc: { m: '' }, a: { mm: '' }, b: { mm: '' }, k: { mm: '' },
    vmax: { 'm/s': '' }, rmax: { 'pa/m': '' }
  }, { przeplyw: 'jednostka' });
  const { el, fmt, fmtLimit, czytaj, komorka, akapit } = F;
  const NA_M3H = { m3h: 1, m3s: 3600, ls: 3.6 };
  const ksztalt = () => document.querySelector('input[name=ksztalt]:checked').value;
  const szukany = () => ksztalt() === 'p' ? document.querySelector('input[name=szukaj]:checked').value : ''; // 'a', 'b', 'ab' albo '' (oba podane)
  const szereg = () => KANALY.szeregi.find(s => s.id === el('szeregi').value);
  const material = () => KANALY.materialy.find(m => m.id === el('material').value);
  const poPolsku = x => String(x).replace('.', ',');

  // ---------- pola ----------

  KANALY.szeregi.forEach(s => el('szeregi').add(new Option(s.nazwa, s.id)));

  // Materiały zależą od kształtu; niedostępny zmienia się na pierwszy z listy (stal). Wpisane ręcznie k stali zostaje.
  function listaMaterialow() {
    const bylo = el('material').value, stary = material(), swojeK = stary && ['spiro', 'stal'].includes(bylo) && el('k').value.trim() !== poPolsku(stary.k);
    const lista = KANALY.materialy.filter(m => !m.ksztalt || m.ksztalt === ksztalt());
    el('material').replaceChildren(...lista.map(m => new Option(m.nazwa, m.id)), new Option(t('ka_wlasny'), 'wlasna'));
    if (bylo === 'wlasna' || lista.some(m => m.id === bylo)) el('material').value = bylo;
    else if (!swojeK) domyslneK();
  }
  function domyslneK() {
    if (material()) el('k').value = poPolsku(material().k);
  }

  // Lista typowych boków tylko wpisuje wymiar do pola.
  const zaznaczTypowe = p => { el(p + '-typowe').value = el(p).value.trim(); };
  function listyBokow() {
    ['a', 'b'].forEach(p => {
      el(p + '-typowe').replaceChildren(...szereg().boki.map(x => new Option(x, x)));
      zaznaczTypowe(p);
    });
  }

  // ---------- liczby na ekranie ----------

  const fmtR = (x, limit) => fmtLimit(x, x < 10 ? 2 : x < 100 ? 1 : 0, limit);
  const fmtDp = x => fmt(x, x < 10 ? 2 : x < 100 ? 1 : 0);
  const fmtV = V => fmt(V * 3600, V * 3600 < 10 ? 2 : V * 3600 < 100 ? 1 : 0);
  const ponad = x => x.okV && x.okR ? '' : t(x.okR ? 'ponad_v' : x.okV ? 'ponad_r' : 'ponad_vr');

  // ---------- obliczenie ----------

  let jestWynik = false, wszystkie = false;
  function licz(zdarzenie) {
    const prost = ksztalt() === 'p', szuk = szukany(), oba = szuk === 'ab', staly = szuk === 'a' ? 'b' : 'a', bezR = el('bezR').checked;
    el('rmax').disabled = bezR;
    document.querySelectorAll('.wymiar').forEach(e => { e.hidden = !prost; });
    [...szuk].forEach(p => { el('w-' + p).hidden = true; });
    el('w-na-wymiar').hidden = !prost || !!szuk;
    el('w-dobor').hidden = szuk.length !== 1;
    el('w-propozycja').hidden = !oba;
    el('w-podpowiedz-k').hidden = !!material();
    zapisz();

    const bledy = {}, dodatnia = x => x > 0;
    const Q = czytaj('przeplyw', dodatnia, bledy, 'blad_dodatnia');
    const temp = czytaj('temp', x => x >= Powietrze.T_MIN && x <= Powietrze.T_MAX, bledy, 'ka_blad_temp', { min: fmt(Powietrze.T_MIN, 0), max: Powietrze.T_MAX });
    const L = el('dlugosc').value.trim() ? czytaj('dlugosc', dodatnia, bledy, 'blad_dodatnia') : null;
    const bok = x => x >= Powietrze.BOK_MIN && x <= Powietrze.BOK_MAX;
    // Szukany bok na razie najmniejszy z szeregu (do zakresu k), po doborze – właściwy.
    const czytajBok = p => !prost ? null : szuk.includes(p) ? szereg().boki[0] : czytaj(p, bok, bledy, 'ka_blad_bok');
    let a = czytajBok('a'), b = czytajBok('b');
    // Zakres wzoru Colebrooka-White’a: k do 5% najmniejszej liczonej średnicy.
    const dMin = Math.min(szereg().okragle[0], prost && bok(a) && bok(b) ? Powietrze.srednicaHydrauliczna(a, b) : Infinity);
    const kMax = Math.floor(0.05 * dMin * 100 + 1e-6) / 100;
    const k = czytaj('k', x => x >= 0 && x <= kMax, bledy, 'ka_blad_k', { max: poPolsku(kMax) });
    // Zapas 1e-9: prędkość równa limitowi (400×200, 1152 m³/h, 4 m/s) ma się w nim mieścić mimo błędu zaokrągleń.
    const zapas = 1 + 1e-9, vMax = czytaj('vmax', dodatnia, bledy, 'blad_dodatnia') * zapas;
    const RMax = bezR ? Infinity : czytaj('rmax', dodatnia, bledy, 'blad_dodatnia') * zapas;
    const limity = t(bezR ? 'ka_w_limicie_v' : 'ka_w_limitach');

    // Przy błędzie zostaje poprzedni wynik, wyszarzony i podpisany.
    const zle = Object.keys(bledy).length > 0;
    F.pokazBledy(bledy, !zdarzenie || zdarzenie.type === 'change' || !jestWynik);
    el('prawa').classList.toggle('stare', zle);
    el('nieaktualne').hidden = !zle || !jestWynik;
    el('wyniki').hidden = !jestWynik && zle;
    if (zle && !jestWynik) { F.pokazWynik([t('popraw')], true); return; }
    if (zle) { el('pasekWyniku').textContent = t('nieaktualne'); F.oglos(t('nieaktualne')); return; }
    jestWynik = true;

    const w = Powietrze.powietrze(temp), V = Q * NA_M3H[F.jednostka('przeplyw')] / 3600;
    const wynik = Powietrze.dobierz(V, szereg().okragle, k, w, vMax, RMax), d = wynik.wiersze[wynik.wybrany];
    const wartosci = x => ({ V: fmtV(V), v: fmtLimit(x.v, 2, vMax), R: fmtR(x.R, RMax), dp: L ? fmtDp(x.R * L) : '' });
    const opis = x => t('ka_wartosci', wartosci(x)) + (L ? t('ka_wynik_dp', wartosci(x)) : '');
    el('uwaga').replaceChildren();
    el('obliczenia').replaceChildren();
    el('tabela').replaceChildren();
    document.querySelector('th.dp').hidden = !L;
    document.querySelector('#wyniki table').classList.toggle('zdp', !!L);

    function wiersz(nazwa, x, uwagi, klasa) {
      const tr = el('tabela').insertRow();
      if (klasa) tr.className = klasa;
      komorka(tr, nazwa);
      if (prost && uwagi[0]) tr.cells[0].dataset.rola = uwagi[0]; // na telefonie zamiast kolumny uwag
      komorka(tr, fmtLimit(x.v, 2, vMax), x.v <= vMax ? '' : 'ponad');
      komorka(tr, fmtR(x.R, RMax), x.R <= RMax ? '' : 'ponad');
      if (L) komorka(tr, fmtDp(x.R * L));
      komorka(tr, fmt(x.re, 0), 're');
      komorka(tr, uwagi.concat(ponad(x) || [], x.ruch === 'laminarny' ? t('laminarny') : []).join(', '), 'uwagi');
    }
    const ocen = x => Object.assign(x, { okV: x.v <= vMax, okR: x.R <= RMax });

    let liczony, pozycje; // kanał do wzorów i przekroje do rysunku
    if (prost) {
      const nazwij = (x, y) => `${fmt(x, x % 1 ? 1 : 0)}×${fmt(y, y % 1 ? 1 : 0)}`.replace(/\s/g, '');
      const ile = szuk === 'a' ? b : a, bw = oba ? Powietrze.dobierzKanal(V, szereg().boki, k, w, vMax, RMax) : szuk ? Powietrze.dobierzBok(V, ile, szereg().boki, k, w, vMax, RMax) : null;
      const n = szuk ? bw.wiersze.length : 0, jest = szuk && bw.wybrany >= 0, nr = jest ? bw.wybrany : n - 1;
      if (oba) { a = bw.wiersze[nr].a; b = bw.wiersze[nr].b; }
      if (szuk === 'a') a = bw.wiersze[nr].bok;
      if (szuk === 'b') b = bw.wiersze[nr].bok;
      const p = ocen(Powietrze.prostokatny(V, a, b, k, w)), ok = p.okV && p.okR, nazwa = nazwij(a, b);
      const de = Powietrze.srednicaRownowazna(a, b), r = ocen(Powietrze.okragly(V, de, k, w)), deNazwa = 'Ø' + Math.round(de);
      liczony = Object.assign({ nazwa: nazwa }, p);
      const dane = { bok: szuk, staly: staly, ile: poPolsku(ile), limity: limity, kanal: nazwa, co: ponad(p), min: szuk && bw.minimum };
      const naglowek = !szuk ? [t(ok ? 'ka_miesci' : 'ka_przekracza', dane), opis(p)]
        : jest ? [t('ka_wynik_bok', dane), opis(p)].concat(bw.minimum && bw.minimum < bw.wiersze[nr].bok ? t('ka_minimum', dane) : [])
          : oba ? [t('ka_brak_kanalu', dane), t('ka_brak_kanalu_rada')] : [t('ka_brak_bok', dane), t(bw.minimum ? 'ka_brak_bok_min' : 'ka_brak_bok_rada', dane)];
      F.pokazWynik([...naglowek, d ? t('ka_zamiennik', { d: d.rura.nazwa, limity: limity }) : t('ka_brak_zamiennika', { limity: limity }),
        ...(szuk && !jest ? [] : [t('ka_rownowazna', { d: Math.round(de) })])], !ok);
      const rola = t(!szuk ? 'ka_podany' : jest ? 'ka_dobrany' : 'ka_najwiekszy');
      const proporcje = (x, y) => Math.max(x, y) / Math.min(x, y);
      if (oba) {
        bw.wiersze.forEach((x, i) => {
          const ten = jest && i === nr, s = proporcje(x.a, x.b);
          wiersz(nazwij(x.a, x.b), x, (ten ? [rola] : []).concat(t('ka_proporcje', { x: fmt(s, s % 1 ? 1 : 0) })), ten ? 'dobrana' : '');
        });
      } else if (szuk) {
        const od = wszystkie ? 0 : Math.max(0, Math.min((jest ? nr : n) - ILE / 2, n - ILE));
        bw.wiersze.slice(od, wszystkie ? n : od + ILE).forEach(x => {
          const ten = jest && x === bw.wiersze[nr];
          wiersz(szuk === 'a' ? nazwij(x.bok, b) : nazwij(a, x.bok), x, ten ? [rola] : [], ten ? 'dobrana' : '');
        });
        el('wszystkie').textContent = t(wszystkie ? 'ka_mniej' : 'ka_wszystkie_boki', { n: n });
        const x = proporcje(a, b);
        if (jest && x > Powietrze.PROPORCJA) akapit('uwaga', t('ka_uwaga_proporcje', { x: fmtLimit(x, x % 1 ? 1 : 0, Powietrze.PROPORCJA) }));
      } else {
        wiersz(nazwa, p, [rola], 'podany');
        if (d) wiersz(d.rura.nazwa, d, [t('ka_rola_zamiennik')]);
        wiersz(deNazwa, r, [t('ka_rola_rownowazna')]);
      }
      pozycje = [{ a: a, b: b, nazwa: nazwa, opis: rola, stan: ok ? 'dobrana' : 'zamala', metka: true }];
      if (d) pozycje.push({ kolo: true, a: d.rura.dw, b: d.rura.dw, nazwa: d.rura.nazwa, opis: t('ka_rola_zamiennik'), stan: 'wieksza' });
      if (!szuk || jest) pozycje.push({ kolo: true, a: de, b: de, nazwa: deNazwa, opis: t('ka_rola_rownowazna'), stan: 'rownowazna' });
      if (p.ruch === 'laminarny') akapit('uwaga', t('ka_uwaga_laminarny'));
    } else {
      liczony = Object.assign({ nazwa: (d || wynik.wiersze[wynik.wiersze.length - 1]).rura.nazwa }, d || wynik.wiersze[wynik.wiersze.length - 1]);
      F.pokazWynik(d ? [t('wynik', { rura: d.rura.nazwa }), opis(d)] : [t(bezR ? 'ka_brak_v' : 'ka_brak')], !d);
      // Około 10 średnic wokół dobranej; gdy żadna nie pasuje – największe.
      const n = wynik.wiersze.length, od = wszystkie ? 0 : Math.max(0, Math.min((d ? wynik.wybrany : n) - ILE / 2, n - ILE));
      const pokazane = wynik.wiersze.slice(od, wszystkie ? n : od + ILE);
      pokazane.forEach(x => wiersz(x.rura.nazwa, x, x === d ? [t('dobrana')] : [], x === d ? 'dobrana' : ''));
      pozycje = pokazane.map(x => ({ kolo: true, a: x.rura.dw, b: x.rura.dw, nazwa: x.rura.nazwa, metka: x === d,
        stan: x === d ? 'dobrana' : x.okV && x.okR ? 'wieksza' : 'zamala' }));
      el('wszystkie').textContent = t(wszystkie ? 'ka_mniej' : 'ka_wszystkie', { n: n });
    }
    el('wszystkie').hidden = prost && (!szuk || oba);
    document.dispatchEvent(new CustomEvent('wynik', { detail: { ksztalt: ksztalt(), pozycje: pozycje } }));

    // Ostrzeżenia
    if (el('material').value === 'elastyczny') akapit('uwaga', t('ka_uwaga_elastyczny'));
    if (d && szereg().dMaks && d.rura.dw > szereg().dMaks) akapit('uwaga', t('ka_uwaga_transport', { d: szereg().dMaks }));

    // Wzory z podstawieniami
    const wzor = s => akapit('obliczenia', s, 'wzor'), p = liczony, m3s = fmt(V, 4), ni = w.mu / w.rho;
    const dn = prost ? 'd_h' : 'd', dm = (prost ? p.dh : p.rura.dw) / 1000;
    akapit('obliczenia', t('ka_powietrze', { t: fmt(temp, 1), rho: fmt(w.rho, 3), mu: fmt(w.mu * 1000, 4), ni: fmt(ni * 1e6, 2) }));
    wzor(`ρ = p / (287,05·T) = 101325 / (287,05·${fmt(temp + 273.15, 2)}) = ${fmt(w.rho, 3)} kg/m³`);
    akapit('obliczenia', t('ka_dla', { kanal: p.nazwa }));
    if (oba) akapit('obliczenia', t('ka_propozycja_opis', { limity: limity }));
    else if (szuk) akapit('obliczenia', t('ka_dobor_opis', { bok: szuk, staly: staly, ile: poPolsku(szuk === 'a' ? b : a), limity: limity }));
    if (prost) {
      wzor(`v = V / (a·b) = ${m3s} / (${fmt(a / 1000, 3)}·${fmt(b / 1000, 3)}) = ${fmtLimit(p.v, 3, vMax)} m/s`);
      wzor(`d_h = 2·a·b / (a + b) = 2·${fmt(a / 1000, 3)}·${fmt(b / 1000, 3)} / (${fmt(a / 1000, 3)} + ${fmt(b / 1000, 3)}) = ${fmt(dm, 4)} m`);
    } else wzor(`v = 4·V / (π·d²) = 4·${m3s} / (π·${fmt(dm, 3)}²) = ${fmtLimit(p.v, 3, vMax)} m/s`);
    wzor(`Re = v·${dn}/ν = ${fmt(p.v, 3)}·${fmt(dm, 4)} / (${fmt(ni * 1e6, 2)}·10⁻⁶) = ${fmt(p.re, 0)}`);
    if (p.re < 2300) wzor(`λ = 64/Re = ${fmt(p.lambda, 4)}`);
    else wzor(`1/√λ = −2·log_10( k/(3,7·${dn}) + 2,51/(Re·√λ) );  k = ${poPolsku(k)} mm;  λ = ${fmt(p.lambda, 4)}`);
    wzor(`R = λ/${dn} · ρ·v²/2 = ${fmt(p.lambda, 4)}/${fmt(dm, 4)} · ${fmt(w.rho, 3)}·${fmt(p.v, 3)}²/2 = ${fmtLimit(p.R, 3, RMax)} Pa/m`);
    if (L) wzor(`Δp = R·L = ${fmtLimit(p.R, 3, RMax)}·${poPolsku(L)} = ${fmtDp(p.R * L)} Pa`);
    if (prost) {
      wzor(`d_e = 1,30·(a·b)^0,625 / (a + b)^0,25 = 1,30·(${poPolsku(a)}·${poPolsku(b)})^0,625 / (${poPolsku(a)} + ${poPolsku(b)})^0,25 = ${fmt(Powietrze.srednicaRownowazna(a, b), 1)} mm`);
      akapit('obliczenia', t('ka_de_opis'));
      akapit('obliczenia', t('ka_zamiennik_opis', { limity: limity }));
    }
    ['opor_opis', 'ka_zakres_opis', 'ka_limity_opis', 'ka_k_opis'].forEach(x => akapit('obliczenia', t(x)));
  }

  // ---------- pamięć przeglądarki ----------

  function zapisz() {
    try {
      const s = { ksztalt: ksztalt(), szukaj: document.querySelector('input[name=szukaj]:checked').value, material: el('material').value, bezR: el('bezR').checked };
      POLA.forEach(p => { s[p] = el(p).value; });
      localStorage.setItem(PAMIEC, JSON.stringify(s));
    } catch (e) { /* pamięć wyłączona – strona działa bez niej */ }
  }

  function wczytaj() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(PAMIEC)); } catch (e) { /* jw. */ }
    if (!s || typeof s !== 'object') s = {};
    if (s.ksztalt === 'p') document.querySelector('input[name=ksztalt][value=p]').checked = true;
    if (['a', 'b', 'ab'].includes(s.szukaj)) document.querySelector(`input[name=szukaj][value=${s.szukaj}]`).checked = true;
    el('bezR').checked = s.bezR === true;
    listaMaterialow();
    // Nieznana pozycja listy albo brak pola w starym zapisie → zostaje wartość domyślna.
    const wstaw = p => {
      const e = el(p), x = s[p];
      if (typeof x === 'string' && (e.tagName !== 'SELECT' || [...e.options].some(o => o.value === x))) e.value = x;
    };
    wstaw('material');
    domyslneK();
    POLA.forEach(wstaw);
    listyBokow();
  }

  // ---------- zdarzenia ----------

  wczytaj();
  const zerujPrzeplyw = F.przeliczajJednostke('przeplyw', NA_M3H);
  document.querySelectorAll('input[name=ksztalt]').forEach(r => r.addEventListener('input', listaMaterialow));
  el('material').addEventListener('input', domyslneK);
  el('szeregi').addEventListener('input', listyBokow);
  ['a', 'b'].forEach(p => {
    el(p).addEventListener('input', () => zaznaczTypowe(p));
    el(p + '-typowe').addEventListener('input', () => { el(p).value = el(p + '-typowe').value; });
  });
  el('dane').addEventListener('input', licz);
  el('dane').addEventListener('change', licz);
  el('dane').addEventListener('submit', e => e.preventDefault());
  el('wszystkie').addEventListener('click', () => { wszystkie = !wszystkie; licz(); });
  el('domyslne').addEventListener('click', () => {
    el('dane').reset();
    wszystkie = false;
    listaMaterialow();
    el('material').selectedIndex = 0;
    domyslneK();
    listyBokow();
    zerujPrzeplyw();
    licz();
  });
  addEventListener('beforeprint', () => { document.querySelector('details').open = true; });
  licz();
})();
