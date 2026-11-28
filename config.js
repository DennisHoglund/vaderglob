// Inställningar för Väderglob
window.GlobConfig = {
  // Väderfil som GitHub Actions uppdaterar var tredje timme (grenen data). Används i första hand.
  DATA_URL: 'https://raw.githubusercontent.com/DennisHoglund/vaderglob/data/vader.json',
  FIL_MIN: 15,            // hämta filen igen om den hämtades för mer än så här många minuter sedan
  // Reserv: fråga Open-Meteo direkt om filen saknas eller är för gammal
  API: 'https://api.open-meteo.com/v1/forecast',
  GRID_STEG: 20,          // reserv: 9 × 18 = 162 punkter + 35 städer = 197 platser per direkthämtning
  BATCH: 100,             // antal koordinater per anrop till Open-Meteo
  CACHE_MIN: 60,          // så länge direkthämtad data räknas som färsk
  UPPDATERA_MIN: 5,       // titta efter ny timme/ny fil medan appen är öppen (kostar inga Open-Meteo-anrop)
  START_VY: { lat: 25, lng: 55, altitude: 2.3 },

  // Namngivna platser som visas som etiketter och i kallast/varmast
  STADER: [
    { namn: 'Stockholm', lat: 59.33, lon: 18.07 },
    { namn: 'Kiruna', lat: 67.86, lon: 20.23 },
    { namn: 'Oslo', lat: 59.91, lon: 10.75 },
    { namn: 'Helsingfors', lat: 60.17, lon: 24.94 },
    { namn: 'Reykjavik', lat: 64.15, lon: -21.94 },
    { namn: 'Nuuk', lat: 64.18, lon: -51.72 },
    { namn: 'London', lat: 51.51, lon: -0.13 },
    { namn: 'Madrid', lat: 40.42, lon: -3.70 },
    { namn: 'Rom', lat: 41.90, lon: 12.50 },
    { namn: 'Moskva', lat: 55.76, lon: 37.62 },
    { namn: 'Jakutsk', lat: 62.03, lon: 129.73 },
    { namn: 'Kairo', lat: 30.04, lon: 31.24 },
    { namn: 'Lagos', lat: 6.52, lon: 3.38 },
    { namn: 'Nairobi', lat: -1.29, lon: 36.82 },
    { namn: 'Kapstaden', lat: -33.92, lon: 18.42 },
    { namn: 'Dubai', lat: 25.20, lon: 55.27 },
    { namn: 'Delhi', lat: 28.61, lon: 77.21 },
    { namn: 'Peking', lat: 39.90, lon: 116.40 },
    { namn: 'Tokyo', lat: 35.68, lon: 139.69 },
    { namn: 'Singapore', lat: 1.35, lon: 103.82 },
    { namn: 'Jakarta', lat: -6.21, lon: 106.85 },
    { namn: 'Perth', lat: -31.95, lon: 115.86 },
    { namn: 'Alice Springs', lat: -23.70, lon: 133.88 },
    { namn: 'Sydney', lat: -33.87, lon: 151.21 },
    { namn: 'Auckland', lat: -36.85, lon: 174.76 },
    { namn: 'Anchorage', lat: 61.22, lon: -149.90 },
    { namn: 'Los Angeles', lat: 34.05, lon: -118.24 },
    { namn: 'Chicago', lat: 41.88, lon: -87.63 },
    { namn: 'New York', lat: 40.71, lon: -74.01 },
    { namn: 'Mexico City', lat: 19.43, lon: -99.13 },
    { namn: 'Bogotá', lat: 4.71, lon: -74.07 },
    { namn: 'Lima', lat: -12.05, lon: -77.04 },
    { namn: 'São Paulo', lat: -23.55, lon: -46.63 },
    { namn: 'Buenos Aires', lat: -34.60, lon: -58.38 },
    { namn: 'McMurdo', lat: -77.85, lon: 166.67 }
  ]
};
