/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Wszystkie napisy strony. Drugi język = drugi obiekt o tych samych kluczach.
   Podkreślnik oznacza indeks dolny: „d_w” → d z małym w na dole. */
const TEKSTY = {
  pl: {
    strona: 'Narzędzia projektanta',
    glowna_tytul: 'Narzędzia projektanta',
    glowna_kalkulator: 'Kalkulator',
    glowna_zakres: 'Co liczy',
    co_tytul: 'Średnice przewodów grzewczych',
    co_zakres: 'Dobór średnicy jednej działki: przepływ, prędkość i opór liniowy. Woda, glikol etylenowy albo propylenowy: c.o., ciepło technologiczne, dolne źródło, instalacje solarne',
    dane: 'Dane działki',
    tryb_moc: 'Moc',
    tryb_przeplyw: 'Przepływ',
    czynnik: 'Czynnik',
    cz_woda: 'Woda',
    cz_etylenowy: 'Glikol etylenowy + woda',
    cz_propylenowy: 'Glikol propylenowy + woda',
    stezenie: 'Stężenie glikolu',
    stezenie_podpowiedz: 'Procent objętościowy czystego glikolu. Gotowe płyny mogą się różnić o kilka procent – porównaj z kartą swojego.',
    moc: 'Moc cieplna',
    przeplyw: 'Przepływ',
    tz: 'Temperatura zasilania',
    tp: 'Temperatura powrotu',
    dlugosc: 'Długość (opcjonalnie)',
    rura_i_limity: 'Rura i limity',
    material: 'Rura',
    dw: 'Średnica wewn. d_w',
    k: 'Chropowatość k',
    vmax: 'Limit prędkości v_max',
    rmax: 'Limit oporu R_max',
    kol_rura: 'Rura', kol_dw: 'd_w [mm]', kol_re: 'Re', kol_v: 'v [m/s]', kol_r: 'R [Pa/m]',
    kol_dp: 'Δp [kPa]', kol_uwagi: 'Uwagi',
    dobrana: 'dobrana', ponad_v: 'v ponad limit', ponad_r: 'R ponad limit', ponad_vr: 'v i R ponad limit',
    laminarny: 'ruch laminarny',
    wynik: 'Dobrana średnica: {rura}',
    wartosci: 'G = {G} kg/h ({V} m³/h), v = {v} m/s, R = {R} Pa/m',
    wynik_dp: ', Δp = {dp} kPa (jeden przewód)',
    wlasna_ok: 'Podana średnica mieści się w limitach',
    wlasna_zla: 'Podana średnica przekracza limity',
    brak: 'Żadna średnica z typoszeregu nie mieści się w limitach. Zmień limity albo rodzaj rury.',
    wlasna: 'Własna średnica wewnętrzna',
    blad_dodatnia: 'Podaj liczbę większą od 0.',
    blad_k: 'Podaj liczbę od 0 do 5% średnicy wewnętrznej ({max} mm).',
    blad_liczba: 'Podaj liczbę.',
    blad_skrajna: 'Liczba spoza rozsądnego zakresu.',
    blad_tysiace: 'Zapis „{tekst}” jest niejednoznaczny. Wpisz {duza} albo {mala}.',
    nieaktualne: 'Wynik dla poprzednich danych. Popraw zaznaczone pole.',
    popraw: 'Popraw zaznaczone pole.',
    legenda_zamala: 'Przekreślona: ponad limit.',
    legenda_dobrana: 'Wypełniona: dobrana.',
    legenda_wieksza: 'Pusta: większa niż trzeba.',
    stopka: '2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Wersja 0.2 z 25.12.2026.',
    moc_z_gruntu: 'Dolne źródło: wpisz moc pobieraną z gruntu, P·(1 − 1/COP), a nie moc grzewczą pompy.',
    k_stal: '0,045 mm to nowa rura. Dla starej instalacji przyjmij więcej, np. 0,15 mm.',
    k_wlasna: 'Wpisz chropowatość swojej rury.',
    limity_podpowiedz: 'Orientacyjnie: podejścia do grzejników do 0,3 m/s, przewody rozdzielcze do 0,5 m/s, piony i poziomy do 0,8 m/s.',
    uwaga_tmax: '{rura}: praca ciągła zwykle do {t} °C. Sprawdź w katalogu dopuszczalne ciśnienie i trwałość w wyższej temperaturze.',
    uwaga_krzepniecie: 'Mniej niż 5 K zapasu do temperatury krzepnięcia ({kr} °C).',
    po_co_temp: 'Temperatury służą tu tylko do ustalenia właściwości czynnika.',
    domyslne: 'Przywróć domyślne',
    blad_dt: 'Temperatury zasilania i powrotu muszą się różnić.',
    blad_zakres: 'Dla tego czynnika dostępne są dane od {min} do {max} °C.',
    blad_stezenie: ' Dla niższych temperatur wybierz większe stężenie.',
    obliczenia: 'Wzory, podstawienia i źródła',
    glikol_opis: '{nazwa} {s}% obj. (krzepnięcie {kr} °C)',
    opis_etylenowy: 'Właściwości wg danych ASHRAE (współczynniki z biblioteki CoolProp); płyny handlowe mogą się różnić. Tam, gdzie płyn może przedostać się do wody pitnej (np. instalacja solarna z zasobnikiem c.w.u.), stosuje się glikol propylenowy.',
    opis_propylenowy: 'Właściwości wg danych ASHRAE (współczynniki z biblioteki CoolProp); płyny handlowe mogą się różnić.',
    woda_opis: 'Woda',
    wlasciwosci: ' w średniej temperaturze {t} °C: ρ = {rho} kg/m³, c_p = {cp} kJ/(kg·K), μ = {mu} mPa·s, ν = {ni} mm²/s.',
    opor_opis: 'Dla Re < 2300: λ = 64/Re. Dla większych Re wzór Colebrooka-White’a; w zakresie 2000–4000 przepływ jest przejściowy, a przy Re = 2300 opór skacze o ok. 70%.',
    zakres_opis: 'Obliczenie obejmuje tylko opory liniowe, bez oporów miejscowych. Δp dotyczy podanej długości jednego przewodu.',
    limity_opis: 'Początkowe limity 0,5 m/s i 100 Pa/m to wartości orientacyjne, a nie wymaganie normy.',
    wykres_v: 'v_max = {v} m/s',
    wykres_r: 'R_max = {r} Pa/m',
    wykres_poza: 'poza limitami',
    wykres_przejscie: 'Szare pole: przejście między ruchem laminarnym a turbulentnym (Re 2000–4000). Linie średnic są poglądowe (dokładne przy bieżącym przepływie), dokładne wartości podaje tabela.',
    wykres_os_g: 'G [kg/h]',
    wykres_os_r: 'R [Pa/m]',
    zrodlo: 'Rury',
    nota: 'Wyniki mają charakter pomocniczy. Za dobór i jego zgodność z projektem, normami i danymi producenta odpowiada projektant.'
  }
};
const JEZYK = 'pl';
function t(klucz, dane) {
  return TEKSTY[JEZYK][klucz].replace(/\{(\w+)\}/g, (_, n) => dane[n]);
}
// Wpisuje tekst z indeksami dolnymi do elementu HTML (sub) albo SVG (tspan). Tylko węzły tekstowe, nigdy innerHTML.
function napis(e, tekst) {
  const svg = e.namespaceURI === 'http://www.w3.org/2000/svg';
  const czesci = String(tekst).split(/_([a-z0-9]+)/i); // nieparzyste = indeksy
  e.replaceChildren(...czesci.map((c, i) => {
    if (!c || (i % 2 === 0 && !(svg && i))) return c;
    const x = svg ? document.createElementNS(e.namespaceURI, 'tspan') : document.createElement('sub');
    if (svg && i % 2) { x.setAttribute('font-size', '70%'); x.setAttribute('dy', '.3em'); }
    else if (svg) x.setAttribute('dy', '-.21em'); // powrót na linię pisma: 0,3 · 70 %
    x.textContent = c;
    return x;
  }));
}
document.querySelectorAll('[data-t]').forEach(e => { napis(e, t(e.dataset.t)); });
