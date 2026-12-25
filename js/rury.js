/* © 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Typoszeregi rur: [średnica zewnętrzna, grubość ścianki] w mm; dw = dz − 2·s.
   tMax – temperatura pracy ciągłej [°C], powyżej której pojawia się uwaga.
   k – chropowatość bezwzględna [mm], w kalkulatorze można ją zmienić. */
const RURY = (function () {
  const mm = x => String(x).replace('.', ',');
  const rury = (wymiary, nazwa) => wymiary.map(([dz, s, dn]) => ({
    nazwa: nazwa ? nazwa(dz, s, dn) : `${mm(dz)}×${mm(s)}`,
    dw: Math.round((dz - 2 * s) * 100) / 100
  }));
  return [
    {
      id: 'stal', nazwa: 'Stal czarna, PN-EN 10255', k: 0.045,
      opis: 'PN-EN 10255, szereg średni (M), nominalne średnice zewnętrzne. k = 0,045 mm jak dla nowej stali handlowej; w starych instalacjach jest większa.',
      rury: rury([[17.2, 2.3, 10], [21.3, 2.6, 15], [26.9, 2.6, 20], [33.7, 3.2, 25], [42.4, 3.2, 32],
        [48.3, 3.2, 40], [60.3, 3.6, 50], [76.1, 3.6, 65], [88.9, 4, 80], [114.3, 4.5, 100], [139.7, 5, 125], [165.1, 5, 150]],
        (dz, s, dn) => `DN${dn} (${mm(dz)}×${mm(s)})`)
    },
    {
      id: 'stal-zaprasowywana', nazwa: 'Stal zaprasowywana', k: 0.01,
      opis: 'stal węglowa cienkościenna, PN-EN 10305-3, typowe wymiary rur systemowych; niektóre systemy mają 15×1,5 i 18×1,5 zamiast 15×1,2 i 18×1,2. W danych technicznych chropowatość wynosi od 0,0015 do 0,01 mm; przyjęto wartość większą.',
      rury: rury([[12, 1.2], [15, 1.2], [18, 1.2], [22, 1.5], [28, 1.5], [35, 1.5], [42, 1.5], [54, 1.5],
        [76.1, 2], [88.9, 2], [108, 2]])
    },
    {
      id: 'miedz', nazwa: 'Miedź, PN-EN 1057', k: 0.0015,
      opis: 'PN-EN 1057; od średnicy 28 mm rury występują z różnymi ściankami; przy innej ściance użyj opcji własnej średnicy. Chropowatość z ogólnych tablic.',
      rury: rury([[12, 1], [15, 1], [18, 1], [22, 1], [28, 1.5], [28, 1], [35, 1.5], [42, 1.5], [54, 2]])
    },
    {
      id: 'pex-1', nazwa: 'PE-X/Al/PE (20×2; 40×3,5)', k: 0.007,
      opis: 'typowe wymiary; ścianki różnią się między systemami, porównaj je z katalogiem swojego systemu. W danych technicznych chropowatość wynosi od 0,0004 do 0,007 mm; przyjęto wartość większą.',
      rury: rury([[16, 2], [20, 2], [26, 3], [32, 3], [40, 3.5], [50, 4], [63, 4.5]])
    },
    {
      id: 'pex-2', nazwa: 'PE-X/Al/PE (20×2,25; 40×4)', k: 0.007,
      opis: 'typowe wymiary; ścianki różnią się między systemami, porównaj je z katalogiem swojego systemu. W danych technicznych chropowatość wynosi od 0,0004 do 0,007 mm; przyjęto wartość większą.',
      rury: rury([[16, 2], [20, 2.25], [25, 2.5], [32, 3], [40, 4], [50, 4.5], [63, 6]])
    },
    {
      id: 'pp-r-s32', nazwa: 'PP Stabi, PP-R S 3,2 (75×10,3)', k: 0.007, tMax: 80,
      opis: 'PP-R z wkładką aluminiową, szereg S 3,2 (SDR 7,4); nominalna średnica zewnętrzna bez warstwy aluminium, która nie zmienia średnicy wewnętrznej. Porównaj ściankę z katalogiem swojego systemu. Chropowatość jak dla gładkich rur z polipropylenu.',
      rury: rury([[16, 2.2], [20, 2.8], [25, 3.5], [32, 4.4], [40, 5.5], [50, 6.9], [63, 8.6], [75, 10.3], [90, 12.3], [110, 15.1]])
    },
    {
      id: 'pp-r-s25', nazwa: 'PP Stabi, PP-R S 2,5 (75×12,5)', k: 0.007, tMax: 80,
      opis: 'PP-R z wkładką aluminiową, szereg S 2,5 (SDR 6); nominalna średnica zewnętrzna bez warstwy aluminium, która nie zmienia średnicy wewnętrznej. Porównaj ściankę z katalogiem swojego systemu. Chropowatość jak dla gładkich rur z polipropylenu.',
      rury: rury([[16, 2.7], [20, 3.4], [25, 4.2], [32, 5.4], [40, 6.7], [50, 8.3], [63, 10.5], [75, 12.5], [90, 15], [110, 18.3]])
    },
    {
      id: 'pp-stabi', nazwa: 'PP Stabi, PP-RCT (75×8,4)', k: 0.007, tMax: 80,
      opis: 'PP-RCT z wkładką aluminiową, do 63 mm szereg S 3,2, od 75 mm szereg S 4; nominalna średnica zewnętrzna bez warstwy aluminium, która nie zmienia średnicy wewnętrznej. Porównaj ściankę z katalogiem swojego systemu. Chropowatość jak dla gładkich rur z polipropylenu.',
      rury: rury([[16, 2.2], [20, 2.8], [25, 3.5], [32, 4.4], [40, 5.5], [50, 6.9], [63, 8.6], [75, 8.4], [90, 10.1], [110, 12.3]])
    },
    {
      id: 'pehd', nazwa: 'PEHD SDR 11, PN-EN 12201', k: 0.007, tMax: 40,
      opis: 'PE 100 SDR 11, PN-EN 12201. Rury sond gruntowych 32 mm bywają też ze ścianką 2,9 mm.',
      rury: rury([[32, 3], [40, 3.7], [50, 4.6], [63, 5.8], [75, 6.8], [90, 8.2], [110, 10], [125, 11.4], [140, 12.7], [160, 14.6]])
    }
  ];
})();
