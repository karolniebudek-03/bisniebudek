/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Wspólna obsługa formularza kalkulatora: czytanie liczb, błędy pod polami, zmiana jednostek, pokazywanie wyniku.
   Te same zachowania co w srednice-co.js, wydzielone dla następnych kalkulatorów. */
// dopiski: { pole: { 'zapis jednostki': 'pozycja listy albo pusty tekst' } }, listy: { pole: 'id listy jednostek' }
function Formularz(dopiski, listy) {
  'use strict';
  const el = id => document.getElementById(id);

  // Mała wartość dostaje więcej miejsc, żeby nie wyglądała na zero (0,003 zamiast 0,00).
  function fmt(x, n) {
    while (n < 7 && x !== 0 && Number(x.toFixed(n)) === 0) n++;
    return x.toLocaleString('pl-PL', { minimumFractionDigits: n, maximumFractionDigits: n }).replace('-', '−');
  }
  // Tak dokładnie, żeby zaokrąglenie nie zmieniało strony limitu (4,003 zamiast 4,00).
  function fmtLimit(x, n, limit) {
    while (n < 7 && (x > limit) !== (Number(x.toFixed(n)) > limit)) n++;
    return fmt(x, n);
  }

  // Rozdziela wpis na liczbę (bez spacji, ze zwykłym minusem) i dopisaną jednostkę.
  function rozbior(id) {
    const s = el(id).value.replace(/\s/g, '').replace(/[−–]/g, '-');
    const m = /^([-\d.,]+)(\D.*)$/.exec(s), j = m && dopiski[id][m[2].toLowerCase()];
    return j === undefined || j === null ? { liczba: s, jednostka: '' } : { liczba: m[1], jednostka: j };
  }
  const zapis = id => rozbior(id).liczba;
  const jednostka = id => rozbior(id).jednostka || el(listy[id]).value;

  function liczba(id) {
    const s = zapis(id).replace(',', '.');
    if (!/^-?(\d+\.?\d*|\.\d+)$/.test(s)) return NaN;
    const x = Number(s);
    return Math.abs(x) > 1e9 || (x !== 0 && Math.abs(x) < 1e-6) ? NaN : x;
  }

  // „1.000”: tysiąc czy jeden? Nie zgadujemy.
  const dwuznaczny = id => /^-?[1-9]\d{0,2}\.\d{3}$/.test(zapis(id));

  // Czyta pole; przy błędzie dopisuje komunikat do listy.
  function czytaj(id, warunek, bledy, komunikat, dane) {
    const x = liczba(id);
    if (dwuznaczny(id)) {
      bledy[id] = t('blad_tysiace', { tekst: el(id).value.trim(), duza: zapis(id).replace('.', ''), mala: zapis(id).replace('.', ',') });
    } else if (!warunek(x)) bledy[id] = !isNaN(x) ? t(komunikat, dane) : t(/^-?[\d.,\s]+$/.test(zapis(id)) ? 'blad_skrajna' : 'blad_liczba');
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
    Object.keys(dopiski).forEach(id => { if (!bledy[id]) ustaw(id, ''); });
    const nowe = () => Object.keys(bledy).forEach(id => ustaw(id, bledy[id]));
    if (odRazu) nowe(); else zegarBledow = setTimeout(nowe, 900);
  }

  // Zmiana jednostki przelicza wpisaną wartość. Zwraca funkcję do wywołania po przywróceniu formularza.
  function przeliczajJednostke(pole, mnozniki) {
    const lista = listy[pole];
    let stara = el(lista).value;
    let ost = null; // ostatnie przeliczenie bez zaokrąglenia, żeby 500 m³/h wróciło jako 500
    el(lista).addEventListener('input', () => {
      const x = liczba(pole), nowa = el(lista).value;
      if (x > 0 && !rozbior(pole).jednostka && !dwuznaczny(pole)) {
        const baza = ost && ost.tekst === el(pole).value && ost.mnoznik === mnozniki[stara] ? ost.baza : x * mnozniki[stara];
        el(pole).value = (baza / mnozniki[nowa]).toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 6 }).replace('.', ',');
        ost = { tekst: el(pole).value, mnoznik: mnozniki[nowa], baza: baza };
      }
      stara = nowa;
    });
    // „500 l/s” po wyjściu z pola → 500 i l/s na liście.
    el(pole).addEventListener('change', () => {
      const r = rozbior(pole);
      if (!r.jednostka) return;
      el(pole).value = r.liczba;
      el(lista).value = stara = r.jednostka;
    });
    return () => { stara = el(lista).value; };
  }

  // Pierwszy wiersz wyniku pogrubiony, następne zwykłe; sam napis bez wierszy → komunikat.
  function pokazWynik(wiersze, blad) {
    el('wynik').classList.toggle('blad', blad);
    if (wiersze.length < 2) napis(el('wynik'), wiersze[0]);
    else el('wynik').replaceChildren(...wiersze.map((w, i) => {
      const e = document.createElement(i ? 'span' : 'strong');
      napis(e, w);
      return e;
    }));
    // Pasek na telefonie powtarza dwa pierwsze wiersze, komunikat dla czytnika ekranu – wszystkie.
    el('pasekWyniku').replaceChildren(...[...el('wynik').childNodes].slice(0, wiersze.length < 2 ? undefined : 2).map(x => x.cloneNode(true)));
    el('pasekWyniku').classList.toggle('blad', blad);
    oglos([...el('wynik').childNodes].map(x => x.textContent).join('. '));
  }
  let zegarOgloszenia = 0;
  function oglos(tekst) {
    clearTimeout(zegarOgloszenia);
    zegarOgloszenia = setTimeout(() => { el('oglos').textContent = tekst; }, 1200);
  }

  function komorka(tr, tekst, klasa) {
    const td = tr.insertCell();
    napis(td, tekst);
    if (klasa) td.className = klasa;
  }

  // Akapit; „^0,625” staje się wykładnikiem.
  function akapit(gdzie, tekst, klasa) {
    const p = document.createElement('p');
    napis(p, tekst);
    [...p.childNodes].filter(w => w.nodeType === 3 && w.data.includes('^')).forEach(w => {
      w.replaceWith(...w.data.split(/\^([\d,]+)/).map((c, i) => {
        if (i % 2 === 0) return c;
        const s = document.createElement('sup');
        s.textContent = c;
        return s;
      }));
    });
    if (klasa) p.className = klasa;
    el(gdzie).append(p);
  }

  // Pod każdym polem miejsce na błąd; jednostka i błąd powiązane z polem dla czytników ekranu.
  Object.keys(dopiski).forEach(id => {
    const p = document.createElement('p'), j = el(id).parentElement.querySelector('span');
    p.id = 'b-' + id;
    p.className = 'bladPola';
    p.hidden = true;
    el(id).parentElement.after(p);
    if (j) j.id = 'j-' + id;
    el(id).setAttribute('aria-describedby', (j ? 'j-' + id + ' ' : '') + 'b-' + id);
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(w => el('pasekWyniku').classList.toggle('widoczny', !w[0].isIntersecting)).observe(el('wynik'));
  }

  return { el, fmt, fmtLimit, jednostka, czytaj, pokazBledy, przeliczajJednostke, pokazWynik, oglos, komorka, akapit };
}
