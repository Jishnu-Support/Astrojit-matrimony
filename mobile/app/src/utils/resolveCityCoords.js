import { GEO_DATA, parseCoordinateToDec } from '@shared/data/geoCoordinates';

/**
 * Resolves exact latitude, longitude, and UTC offset for a city name from Astrojit's GEO_DATA
 * so mobile Horoscope, Sripati Bhava, Divisional Charts, and Match Making match the website 100%.
 */
export function resolveCityCoords(cityName, fallbackLat = 13.0827, fallbackLon = 80.2707, fallbackTz = 5.5) {
  if (!cityName || !String(cityName).trim()) {
    return { lat: fallbackLat, lon: fallbackLon, utcOffset: fallbackTz };
  }
  const needle = String(cityName).trim().toLowerCase();
  let partialMatch = null;

  for (const [country, states] of Object.entries(GEO_DATA || {})) {
    for (const [state, cities] of Object.entries(states || {})) {
      for (const [name, c] of Object.entries(cities || {})) {
        const lower = name.toLowerCase();
        const lat = parseCoordinateToDec(c?.lat);
        const lon = parseCoordinateToDec(c?.lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
        const hit = { city: name, state, country, lat, lon, utcOffset: c?.tz ?? 5.5 };
        if (lower === needle) return hit;
        if (!partialMatch && (lower.includes(needle) || needle.includes(lower))) {
          partialMatch = hit;
        }
      }
    }
  }

  return partialMatch || { lat: fallbackLat, lon: fallbackLon, utcOffset: fallbackTz };
}
