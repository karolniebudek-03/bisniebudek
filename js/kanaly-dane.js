/* 2026 Karol Niebudek. Wszelkie prawa zastrzeżone. Kopiowanie, zmienianie i rozpowszechnianie tylko za pisemną zgodą autora. */
/* Typoszeregi kanałów [mm] i chropowatość materiałów k [mm]; k można w kalkulatorze zmienić.
   Boki są tylko podpowiedzią, kanał prostokątny może mieć dowolne wymiary.
   dMaks – średnica, powyżej której pojawia się uwaga o transporcie.
   ksztalt – materiał tylko dla kanałów okrągłych („o”) albo prostokątnych („p”). */
const KANALY = {
  szeregi: [
    {
      id: 'producenci', nazwa: 'Typowe wymiary producentów',
      okragle: [80, 100, 125, 140, 150, 160, 180, 200, 224, 250, 280, 300, 315, 355, 400, 450, 500, 560, 600, 630, 710, 800, 900, 1000, 1120, 1250, 1400, 1600],
      boki: [100, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1400, 1600, 1800, 2000]
    },
    {
      id: 'bn', nazwa: 'Norma branżowa BN-88/8865-04 (wycofana)', dMaks: 800,
      okragle: [80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000],
      boki: [100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000]
    }
  ],
  materialy: [
    { id: 'spiro', nazwa: 'Stal ocynkowana, spiro', k: 0.12, ksztalt: 'o' },
    { id: 'stal', nazwa: 'Stal ocynkowana, blacha', k: 0.15, ksztalt: 'p' },
    { id: 'tworzywo', nazwa: 'Tworzywo sztuczne', k: 0.1 },
    { id: 'szklane', nazwa: 'Włókno szklane, sztywne', k: 0.9 },
    { id: 'elastyczny', nazwa: 'Przewód elastyczny', k: 2, ksztalt: 'o' },
    { id: 'tynk', nazwa: 'Kanał tynkowany', k: 1.3 },
    { id: 'beton', nazwa: 'Beton', k: 2 },
    { id: 'mur', nazwa: 'Mur spoinowany', k: 4 }
  ]
};
if (typeof module === 'object' && module.exports) module.exports = KANALY;
