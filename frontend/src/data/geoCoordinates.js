/**
 * Geographic Database for Vedic Horoscope Ephemeris Calculations
 * Lightweight instant core seed (~1,290 Indian + global astrology hubs, ~17 KB gzipped)
 * backed by the full 250-country / 148,000+ city `/api/geo/*` backend endpoints.
 * Keeps frontend bundles lean (<20 KB instead of 5.6 MB) so modules open instantaneously.
 */

import geoCoreSeed from './geoCoreSeed.json';

export const COUNTRIES = [
  {
    "code": "IN",
    "name": "India",
    "defaultState": "Tamil Nadu",
    "defaultCity": "Hosur"
  },
  {
    "code": "US",
    "name": "United States",
    "defaultState": "California",
    "defaultCity": "San Francisco"
  },
  {
    "code": "GB",
    "name": "United Kingdom",
    "defaultState": "England",
    "defaultCity": "London"
  },
  {
    "code": "CA",
    "name": "Canada",
    "defaultState": "Ontario",
    "defaultCity": "Toronto"
  },
  {
    "code": "AU",
    "name": "Australia",
    "defaultState": "New South Wales",
    "defaultCity": "Sydney"
  },
  {
    "code": "SG",
    "name": "Singapore",
    "defaultState": "Singapore",
    "defaultCity": "Singapore"
  },
  {
    "code": "MY",
    "name": "Malaysia",
    "defaultState": "Federal Territory",
    "defaultCity": "Kuala Lumpur"
  },
  {
    "code": "AE",
    "name": "United Arab Emirates",
    "defaultState": "Dubai",
    "defaultCity": "Dubai"
  },
  {
    "code": "LK",
    "name": "Sri Lanka",
    "defaultState": "Western Province",
    "defaultCity": "Colombo"
  },
  {
    "code": "DE",
    "name": "Germany",
    "defaultState": "Berlin",
    "defaultCity": "Berlin"
  },
  {
    "code": "FR",
    "name": "France",
    "defaultState": "Île-de-France",
    "defaultCity": "Paris"
  },
  {
    "code": "CH",
    "name": "Switzerland",
    "defaultState": "Zurich",
    "defaultCity": "Zurich"
  },
  {
    "code": "JP",
    "name": "Japan",
    "defaultState": "Kanto",
    "defaultCity": "Tokyo"
  }
];

const DEFAULT_COUNTRY_TZ = {
  'India': '+05:30',
  'United States': '-05:00',
  'United Kingdom': '+00:00',
  'Canada': '-05:00',
  'Australia': '+10:00',
  'Singapore': '+08:00',
  'Malaysia': '+08:00',
  'United Arab Emirates': '+04:00',
  'Sri Lanka': '+05:30',
  'Germany': '+01:00',
  'France': '+01:00',
  'Switzerland': '+01:00',
  'Japan': '+09:00',
};

function formatDms(dec, posDir, negDir) {
  const num = Number(dec);
  if (!Number.isFinite(num)) return '';
  const dir = num >= 0 ? posDir : negDir;
  const abs = Math.abs(num);
  const deg = Math.floor(abs);
  const min = Math.round((abs - deg) * 60);
  const adjDeg = min === 60 ? deg + 1 : deg;
  const adjMin = min === 60 ? 0 : min;
  return `${String(adjDeg).padStart(2, '0')}° ${String(adjMin).padStart(2, '0')}' ${dir}`;
}

function expandCoreSeed(seed) {
  const out = {};
  for (const [country, states] of Object.entries(seed || {})) {
    const defTz = DEFAULT_COUNTRY_TZ[country] || '+00:00';
    const stOut = {};
    for (const [state, rows] of Object.entries(states || {})) {
      stOut[state] = (rows || []).map((row) => {
        const [name, latDec, lonDec, tzOverride] = row;
        return {
          name,
          latDec,
          lonDec,
          lat: formatDms(latDec, 'N', 'S'),
          lon: formatDms(lonDec, 'E', 'W'),
          tz: tzOverride || defTz,
        };
      });
    }
    out[country] = stOut;
  }
  return out;
}

export const GEO_DATA = expandCoreSeed(geoCoreSeed);

/**
 * Remember any city fetched from `/api/geo/*` in the in-memory session index so
 * subsequent synchronous `lookupCoordinates()` / `resolveExactCity()` calls find it instantly.
 */
export function rememberGeoCity(cityObj) {
  if (!cityObj || !cityObj.name) return;
  const country = String(cityObj.country || 'India').trim();
  const state = String(cityObj.otherState || cityObj.state || '').trim() || 'General';
  const latDec = parseCoordinateToDec(cityObj.latDec !== undefined ? cityObj.latDec : cityObj.lat, NaN);
  const lonDec = parseCoordinateToDec(cityObj.lonDec !== undefined ? cityObj.lonDec : cityObj.lon, NaN);
  if (!Number.isFinite(latDec) || !Number.isFinite(lonDec)) return;
  if (!GEO_DATA[country]) GEO_DATA[country] = {};
  if (!GEO_DATA[country][state]) GEO_DATA[country][state] = [];
  const list = GEO_DATA[country][state];
  const low = String(cityObj.name).trim().toLowerCase();
  if (!list.some((c) => (c.name || '').toLowerCase() === low)) {
    list.push({
      name: String(cityObj.name).trim(),
      latDec,
      lonDec,
      lat: formatDms(latDec, 'N', 'S'),
      lon: formatDms(lonDec, 'E', 'W'),
      tz: cityObj.tz || DEFAULT_COUNTRY_TZ[country] || '+05:30',
    });
  }
}

export function parseCoordinateToDec(coord, fallback = 0) {
  if (typeof coord === 'number') return isNaN(coord) ? fallback : coord;
  if (!coord) return fallback;
  const str = String(coord).trim();
  const isLeadingNeg = str.startsWith('-');
  const dmsMatch = str.match(/[+-]?([0-9.]+)[°\s]+([0-9.]+)?['\s]*([0-9.]+)?["\s]*([NSEWnsew])?/);
  if (dmsMatch) {
    const deg = parseFloat(dmsMatch[1] || '0');
    const min = parseFloat(dmsMatch[2] || '0');
    const sec = parseFloat(dmsMatch[3] || '0');
    const dir = (dmsMatch[4] || '').toUpperCase();
    let dec = deg + min / 60 + sec / 3600;
    if (dir === 'S' || dir === 'W' || (!dir && isLeadingNeg)) dec = -dec;
    return isNaN(dec) ? fallback : dec;
  }
  const num = parseFloat(str);
  return isNaN(num) ? fallback : num;
}

/**
 * Strict exact-match city resolver across current state, all states in country, and all countries.
 * Returns { ...cityObj, country, state, latDec, lonDec, matched: true } or null if no exact match.
 */
export function resolveExactCity(cityQuery, country = 'India', state = 'Tamil Nadu') {
  const clean = String(cityQuery || '').replace(/\(.*\)/g, '').split(/[,/-]/)[0].trim().toLowerCase();
  if (!clean) return null;

  const formatHit = (cObj, ctry, st) => ({
    ...cObj,
    country: ctry,
    state: st,
    latDec: parseCoordinateToDec(cObj.latDec !== undefined ? cObj.latDec : cObj.lat, 12.725),
    lonDec: parseCoordinateToDec(cObj.lonDec !== undefined ? cObj.lonDec : cObj.lon, 77.825),
    matched: true,
  });

  // 1. Exact match in current country + state
  const stateCities = GEO_DATA[country]?.[state] || [];
  const hit1 = stateCities.find((c) => (c.name || '').toLowerCase() === clean);
  if (hit1) return formatHit(hit1, country, state);

  // 2. Exact match in any state of current country
  const countryStates = GEO_DATA[country] || {};
  for (const [stName, cities] of Object.entries(countryStates)) {
    const hit2 = cities.find((c) => (c.name || '').toLowerCase() === clean);
    if (hit2) return formatHit(hit2, country, stName);
  }

  // 3. Exact match across all countries
  for (const [ctryName, statesObj] of Object.entries(GEO_DATA)) {
    if (ctryName === country) continue;
    for (const [stName, cities] of Object.entries(statesObj || {})) {
      const hit3 = cities.find((c) => (c.name || '').toLowerCase() === clean);
      if (hit3) return formatHit(hit3, ctryName, stName);
    }
  }

  return null;
}

export function lookupCoordinates(arg1 = 'India', arg2 = 'Tamil Nadu', arg3 = 'Hosur') {
  // Support both (country, state, city) and (city, state, country)
  let country = 'India';
  let state = 'Tamil Nadu';
  let city = 'Hosur';

  if (GEO_DATA[arg1]) {
    country = arg1;
    state = arg2 || 'Tamil Nadu';
    city = arg3 || 'Hosur';
  } else if (GEO_DATA[arg3]) {
    country = arg3;
    state = arg2 || 'Tamil Nadu';
    city = arg1 || 'Hosur';
  } else {
    city = arg1 || 'Hosur';
    state = arg2 || 'Tamil Nadu';
    country = arg3 || 'India';
  }

  // Clean city name (e.g. "Krishnagiri (Tamil Nadu, India)" -> "Krishnagiri")
  const cleanCity = String(city).replace(/\(.*\)/g, '').split(/[,/-]/)[0].trim().toLowerCase();

  const stateData = GEO_DATA[country]?.[state];
  if (stateData) {
    const cityObj = stateData.find((c) => {
      const cLow = c.name.toLowerCase();
      return cLow === cleanCity || cleanCity.includes(cLow) || cLow.includes(cleanCity);
    });
    if (cityObj) {
      return {
        ...cityObj,
        latDec: parseCoordinateToDec(cityObj.latDec !== undefined ? cityObj.latDec : cityObj.lat, 12.725),
        lonDec: parseCoordinateToDec(cityObj.lonDec !== undefined ? cityObj.lonDec : cityObj.lon, 77.825),
      };
    }
  }

  // Fallback scan across all states in country
  const allStates = GEO_DATA[country];
  if (allStates) {
    for (const [stName, cities] of Object.entries(allStates)) {
      const cityObj = cities.find((c) => {
        const cLow = c.name.toLowerCase();
        return cLow === cleanCity || cleanCity.includes(cLow) || cLow.includes(cleanCity);
      });
      if (cityObj) {
        return {
          ...cityObj,
          state: stName,
          latDec: parseCoordinateToDec(cityObj.latDec !== undefined ? cityObj.latDec : cityObj.lat, 12.725),
          lonDec: parseCoordinateToDec(cityObj.lonDec !== undefined ? cityObj.lonDec : cityObj.lon, 77.825),
        };
      }
    }
  }

  // Default Hosur coordinates (Traditional temple benchmark)
  return {
    name: city || 'Hosur',
    lat: "12° 43' 30\" N",
    lon: "77° 49' 30\" E",
    latDec: 12.725,
    lonDec: 77.825,
    tz: '+05:30',
  };
}
