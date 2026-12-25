/**
 * Worldwide City Coordinate & Timezone Search Engine (Tier 2)
 * Powered by `country-state-city` (250 countries, 148,000+ cities worldwide).
 * Builds a compact in-memory search index lazily on first request for sub-10ms global lookup.
 */

const { Country, State, City } = require('country-state-city');

// Common alternate city / country spellings used by Indian & global clients
const QUERY_ALIASES = {
  bangalore: 'bengaluru',
  madras: 'chennai',
  bombay: 'mumbai',
  calcutta: 'kolkata',
  trivandrum: 'thiruvananthapuram',
  cochin: 'kochi',
  trichy: 'tiruchirappalli',
  baroda: 'vadodara',
  pondicherry: 'puducherry',
  calicut: 'kozhikode',
  mysore: 'mysuru',
  mangalore: 'mangaluru',
  poona: 'pune',
  benares: 'varanasi',
  cawnpore: 'kanpur',
  simla: 'shimla',
  gauhati: 'guwahati',
  alleppey: 'alappuzha',
  quilon: 'kollam',
  ooty: 'udhagamandalam',
  tuticorin: 'thoothukudi',
  tanjore: 'thanjavur',
  usa: 'united states',
  us: 'united states',
  uk: 'united kingdom',
  uae: 'united arab emirates',
};

// Standard (non-DST) UTC offsets for multi-timezone countries by state/province code
// so astrological calculations get accurate standard time zones.
const US_STATE_OFFSETS = {
  // Eastern (UTC-5)
  CT: -5, DC: -5, DE: -5, FL: -5, GA: -5, IN: -5, KY: -5, MA: -5, MD: -5, ME: -5,
  MI: -5, NC: -5, NH: -5, NJ: -5, NY: -5, OH: -5, PA: -5, RI: -5, SC: -5, VA: -5, VT: -5, WV: -5,
  // Central (UTC-6)
  AL: -6, AR: -6, IA: -6, IL: -6, KS: -6, LA: -6, MN: -6, MO: -6, MS: -6, ND: -6,
  NE: -6, OK: -6, SD: -6, TN: -6, TX: -6, WI: -6,
  // Mountain (UTC-7)
  AZ: -7, CO: -7, ID: -7, MT: -7, NM: -7, UT: -7, WY: -7,
  // Pacific (UTC-8)
  CA: -8, NV: -8, OR: -8, WA: -8,
  // Alaska & Hawaii
  AK: -9, HI: -10,
  // Territories
  PR: -4, VI: -4, GU: 10, AS: -11,
};

const CA_STATE_OFFSETS = {
  NL: -3.5, NS: -4, NB: -4, PE: -4,
  QC: -5, ON: -5, NU: -5,
  MB: -6, SK: -6,
  AB: -7, NT: -7, YT: -7,
  BC: -8,
};

const AU_STATE_OFFSETS = {
  NSW: 10, ACT: 10, VIC: 10, TAS: 10, QLD: 10,
  SA: 9.5, NT: 9.5,
  WA: 8,
};

const SINGLE_OFFSET_COUNTRIES = {
  IN: 5.5,
  LK: 5.5,
  NP: 5.75,
  CN: 8,
  SG: 8,
  MY: 8,
  HK: 8,
  TW: 8,
  PH: 8,
  JP: 9,
  KR: 9,
  AE: 4,
  OM: 4,
  QA: 3,
  SA: 3,
  KW: 3,
  BH: 3,
  GB: 0,
  IE: 0,
  DE: 1,
  FR: 1,
  CH: 1,
  IT: 1,
  ES: 1,
  NL: 1,
  BE: 1,
  AT: 1,
  SE: 1,
  NO: 1,
  DK: 1,
  NZ: 12,
  ZA: 2,
  KE: 3,
  MU: 4,
  FJ: 12,
  PK: 5,
  BD: 6,
  MM: 6.5,
  TH: 7,
  VN: 7,
};

// Popular hubs shown when user focuses the search box (before typing 2+ chars)
const POPULAR_HUB_KEYS = [
  ['Chennai', 'IN'],
  ['Hosur', 'IN'],
  ['Coimbatore', 'IN'],
  ['Madurai', 'IN'],
  ['Salem', 'IN'],
  ['Tiruchirappalli', 'IN'],
  ['Bengaluru', 'IN'],
  ['Hyderabad', 'IN'],
  ['Mumbai', 'IN'],
  ['New Delhi', 'IN'],
  ['Kochi', 'IN'],
  ['Pune', 'IN'],
  ['Kolkata', 'IN'],
  ['Singapore', 'SG'],
  ['Dubai', 'AE'],
  ['Abu Dhabi', 'AE'],
  ['Doha', 'QA'],
  ['Muscat', 'OM'],
  ['Kuala Lumpur', 'MY'],
  ['Colombo', 'LK'],
  ['London', 'GB'],
  ['New York City', 'US'],
  ['San Francisco', 'US'],
  ['Toronto', 'CA'],
  ['Sydney', 'AU'],
  ['Tokyo', 'JP'],
];

// Country priority tie-breaker for identical city names (e.g. "Salem" -> India before US)
const PRIORITY_COUNTRY_RANK = {
  IN: 1,
  SG: 2,
  MY: 2,
  AE: 2,
  LK: 2,
  US: 3,
  GB: 3,
  CA: 3,
  AU: 3,
  QA: 3,
  OM: 3,
  SA: 3,
  DE: 4,
  FR: 4,
  JP: 4,
};

// World capitals & major global hubs always rank #1 for ambiguous city names
// (e.g., "London" -> UK before Canada, "Paris" -> France before Texas, "Salem" -> India before Oregon)
const MAJOR_WORLD_CITIES = new Set([
  'chennai|IN|Tamil Nadu', 'hosur|IN|Tamil Nadu', 'coimbatore|IN|Tamil Nadu', 'madurai|IN|Tamil Nadu',
  'salem|IN|Tamil Nadu', 'tiruchirappalli|IN|Tamil Nadu', 'vellore|IN|Tamil Nadu', 'erode|IN|Tamil Nadu',
  'tirunelveli|IN|Tamil Nadu', 'thanjavur|IN|Tamil Nadu', 'bengaluru|IN|Karnataka', 'bangalore|IN|Karnataka',
  'mysuru|IN|Karnataka', 'hyderabad|IN|Telangana', 'mumbai|IN|Maharashtra', 'pune|IN|Maharashtra',
  'new delhi|IN|Delhi', 'delhi|IN|Delhi', 'kolkata|IN|West Bengal', 'ahmedabad|IN|Gujarat',
  'kochi|IN|Kerala', 'thiruvananthapuram|IN|Kerala', 'jaipur|IN|Rajasthan', 'lucknow|IN|Uttar Pradesh',
  'chandigarh|IN|Chandigarh', 'visakhapatnam|IN|Andhra Pradesh', 'vijayawada|IN|Andhra Pradesh',
  'london|GB|England', 'birmingham|GB|England', 'manchester|GB|England', 'edinburgh|GB|Scotland',
  'paris|FR|Île-de-France', 'paris|FR|Paris', 'berlin|DE|Berlin', 'munich|DE|Bavaria', 'frankfurt|DE|Hesse',
  'zurich|CH|Zürich', 'geneva|CH|Geneva', 'amsterdam|NL|North Holland', 'rome|IT|Lazio',
  'milan|IT|Lombardy', 'madrid|ES|Madrid', 'barcelona|ES|Catalonia', 'dublin|IE|Leinster',
  'singapore|SG|Singapore', 'dubai|AE|Dubai', 'abu dhabi|AE|Abu Dhabi', 'sharjah|AE|Sharjah',
  'doha|QA|Doha', 'muscat|OM|Muscat', 'riyadh|SA|Riyadh', 'jeddah|SA|Makkah', 'kuwait city|KW|Al Asimah',
  'kuala lumpur|MY|Kuala Lumpur', 'colombo|LK|Western Province', 'jaffna|LK|Northern Province',
  'new york|US|New York', 'new york city|US|New York', 'los angeles|US|California',
  'san francisco|US|California', 'san jose|US|California', 'chicago|US|Illinois',
  'houston|US|Texas', 'dallas|US|Texas', 'austin|US|Texas', 'seattle|US|Washington',
  'boston|US|Massachusetts', 'atlanta|US|Georgia', 'miami|US|Florida', 'washington|US|District of Columbia',
  'toronto|CA|Ontario', 'vancouver|CA|British Columbia', 'montreal|CA|Quebec', 'calgary|CA|Alberta', 'ottawa|CA|Ontario',
  'sydney|AU|New South Wales', 'melbourne|AU|Victoria', 'brisbane|AU|Queensland', 'perth|AU|Western Australia', 'adelaide|AU|South Australia',
  'auckland|NZ|Auckland', 'wellington|NZ|Wellington',
  'tokyo|JP|Tokyo', 'osaka|JP|Osaka', 'seoul|KR|Seoul', 'bangkok|TH|Bangkok', 'hong kong|HK|Hong Kong',
  'nairobi|KE|Nairobi City', 'johannesburg|ZA|Gauteng', 'cape town|ZA|Western Cape',
]);

let indexedCities = null;
let popularCitiesCache = null;

function formatUtcOffsetLabel(offsetHours) {
  const num = Number(offsetHours);
  if (!Number.isFinite(num)) return 'UTC+05:30';
  const sign = num >= 0 ? '+' : '-';
  const abs = Math.abs(num);
  const hrs = Math.floor(abs);
  const mins = Math.round((abs - hrs) * 60);
  return `UTC${sign}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function resolveUtcOffset(countryCode, stateCode, lon, countryOffsets) {
  if (SINGLE_OFFSET_COUNTRIES[countryCode] !== undefined) {
    return SINGLE_OFFSET_COUNTRIES[countryCode];
  }
  if (countryCode === 'US' && US_STATE_OFFSETS[stateCode] !== undefined) {
    return US_STATE_OFFSETS[stateCode];
  }
  if (countryCode === 'CA' && CA_STATE_OFFSETS[stateCode] !== undefined) {
    return CA_STATE_OFFSETS[stateCode];
  }
  if (countryCode === 'AU' && AU_STATE_OFFSETS[stateCode] !== undefined) {
    return AU_STATE_OFFSETS[stateCode];
  }

  if (Array.isArray(countryOffsets) && countryOffsets.length === 1) {
    return countryOffsets[0];
  }

  const approx = Math.round((lon / 15) * 2) / 2;
  if (Array.isArray(countryOffsets) && countryOffsets.length > 1) {
    let best = countryOffsets[0];
    let bestDiff = Math.abs(best - approx);
    for (let i = 1; i < countryOffsets.length; i++) {
      const diff = Math.abs(countryOffsets[i] - approx);
      if (diff < bestDiff) {
        best = countryOffsets[i];
        bestDiff = diff;
      }
    }
    return best;
  }

  return Math.max(-12, Math.min(14, Math.round(lon / 15)));
}

function normalizeText(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function buildWorldCityIndex() {
  if (indexedCities) return indexedCities;

  const countries = Country.getAllCountries();
  const countryMap = new Map();
  for (const c of countries) {
    const uniqueOffsets = [];
    const seen = new Set();
    for (const tz of c.timezones || []) {
      const hrs = Number(tz.gmtOffset) / 3600;
      if (Number.isFinite(hrs) && !seen.has(hrs)) {
        seen.add(hrs);
        uniqueOffsets.push(hrs);
      }
    }
    countryMap.set(c.isoCode, {
      name: c.name,
      lower: normalizeText(c.name),
      offsets: uniqueOffsets,
    });
  }

  const states = State.getAllStates();
  const stateMap = new Map();
  for (const s of states) {
    stateMap.set(`${s.countryCode}_${s.isoCode}`, {
      name: s.name,
      lower: normalizeText(s.name),
    });
  }

  const rawCities = City.getAllCities();
  const list = new Array(rawCities.length);
  let count = 0;

  for (let i = 0; i < rawCities.length; i++) {
    const city = rawCities[i];
    const lat = parseFloat(city.latitude);
    const lon = parseFloat(city.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const cInfo = countryMap.get(city.countryCode) || { name: city.countryCode || '', lower: '', offsets: [] };
    const sInfo = stateMap.get(`${city.countryCode}_${city.stateCode}`) || { name: '', lower: '' };
    const utcOffset = resolveUtcOffset(city.countryCode, city.stateCode, lon, cInfo.offsets);
    const nameLower = normalizeText(city.name);

    const isMajor = MAJOR_WORLD_CITIES.has(`${nameLower}|${city.countryCode}|${sInfo.name}`) ? 0 : 1;

    list[count++] = {
      name: city.name,
      state: sInfo.name,
      country: cInfo.name,
      countryCode: city.countryCode,
      lat: Number(lat.toFixed(5)),
      lon: Number(lon.toFixed(5)),
      utcOffset,
      tzLabel: formatUtcOffsetLabel(utcOffset),
      _nl: nameLower,
      _sl: sInfo.lower,
      _cl: cInfo.lower,
      _cc: (city.countryCode || '').toLowerCase(),
      _mj: isMajor,
      _pr: PRIORITY_COUNTRY_RANK[city.countryCode] || 9,
    };
  }
  list.length = count;

  // Ensure major global city-states or key metro names are present cleanly
  const extraEntries = [
    { name: 'Singapore', state: 'Singapore', country: 'Singapore', countryCode: 'SG', lat: 1.35208, lon: 103.81984, utcOffset: 8 },
    { name: 'New York', state: 'New York', country: 'United States', countryCode: 'US', lat: 40.71278, lon: -74.00597, utcOffset: -5 },
    { name: 'Bangalore', state: 'Karnataka', country: 'India', countryCode: 'IN', lat: 12.9716, lon: 77.5946, utcOffset: 5.5 },
  ];
  for (const ex of extraEntries) {
    const nl = normalizeText(ex.name);
    const exists = list.some((c) => c._nl === nl && c.countryCode === ex.countryCode && c.state === ex.state);
    if (!exists) {
      list.push({
        ...ex,
        tzLabel: formatUtcOffsetLabel(ex.utcOffset),
        _nl: nl,
        _sl: normalizeText(ex.state),
        _cl: normalizeText(ex.country),
        _cc: ex.countryCode.toLowerCase(),
        _mj: 0,
        _pr: PRIORITY_COUNTRY_RANK[ex.countryCode] || 2,
      });
    }
  }

  indexedCities = list;

  // Build curated popular list
  const pop = [];
  for (const [hubName, cc] of POPULAR_HUB_KEYS) {
    const nl = normalizeText(hubName);
    const found = list.find((c) => c._nl === nl && c.countryCode === cc)
      || list.find((c) => c._nl.startsWith(nl) && c.countryCode === cc);
    if (found) pop.push(toPublicCity(found));
  }
  popularCitiesCache = pop;

  return indexedCities;
}

function toPublicCity(item) {
  const parts = [item.name, item.state, item.country].filter(Boolean);
  return {
    name: item.name,
    state: item.state,
    country: item.country,
    countryCode: item.countryCode,
    lat: item.lat,
    lon: item.lon,
    utcOffset: item.utcOffset,
    tzLabel: item.tzLabel,
    displayName: parts.join(', '),
  };
}

function searchWorldCities(rawQuery, rawLimit = 25) {
  const cities = buildWorldCityIndex();
  const limit = Math.max(1, Math.min(50, parseInt(rawLimit, 10) || 25));

  const cleaned = normalizeText(rawQuery).replace(/[,]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return (popularCitiesCache || []).slice(0, limit);
  }

  // Split tokens and expand well-known city/country aliases
  const rawTokens = cleaned.split(' ').filter(Boolean);
  const fullAliased = QUERY_ALIASES[cleaned] || cleaned;
  const tokens = rawTokens.map((t) => QUERY_ALIASES[t] || t);
  const primaryQuery = tokens.length === 1 ? fullAliased : tokens[0];
  const secondaryTokens = tokens.length > 1 ? tokens.slice(1) : [];

  const exactHits = [];
  const prefixHits = [];
  const substringHits = [];
  const multiHits = [];

  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];

    if (secondaryTokens.length === 0) {
      // Single-term or full-phrase match
      if (c._nl === fullAliased || c._nl === cleaned) {
        exactHits.push(c);
      } else if (c._nl.startsWith(fullAliased) || c._nl.startsWith(cleaned)) {
        if (prefixHits.length < 250) prefixHits.push(c);
      } else if (fullAliased.length >= 3 && (c._nl.includes(fullAliased) || c._nl.includes(cleaned))) {
        if (substringHits.length < 180) substringHits.push(c);
      }
    } else {
      // Multi-word query: either full phrase matches city name ("new york", "san francisco", "kuala lumpur")
      // OR first token(s) match city and remaining token(s) match state/country ("salem usa", "london ontario", "dubai uae")
      if (c._nl === fullAliased || c._nl === cleaned) {
        exactHits.push(c);
      } else if (c._nl.startsWith(cleaned) || c._nl.startsWith(fullAliased)) {
        if (prefixHits.length < 200) prefixHits.push(c);
      } else if (c._nl.includes(cleaned) || c._nl.includes(fullAliased)) {
        if (substringHits.length < 120) substringHits.push(c);
      } else if (c._nl.startsWith(primaryQuery) || c._nl.includes(primaryQuery)) {
        const hay = `${c._nl} ${c._sl} ${c._cl} ${c._cc}`;
        let allMatch = true;
        for (let k = 0; k < secondaryTokens.length; k++) {
          if (!hay.includes(secondaryTokens[k])) {
            allMatch = false;
            break;
          }
        }
        if (allMatch && multiHits.length < 150) {
          multiHits.push(c);
        }
      }
    }
  }

  const sortBucket = (arr) => arr.sort((a, b) => {
    if (a._mj !== b._mj) return a._mj - b._mj;
    if (a._pr !== b._pr) return a._pr - b._pr;
    if (a.name.length !== b.name.length) return a.name.length - b.name.length;
    return a.name.localeCompare(b.name);
  });

  sortBucket(exactHits);
  sortBucket(prefixHits);
  sortBucket(multiHits);
  sortBucket(substringHits);

  const combined = [...exactHits, ...prefixHits, ...multiHits, ...substringHits];
  const deduped = [];
  const seenKey = new Set();

  for (let i = 0; i < combined.length && deduped.length < limit; i++) {
    const c = combined[i];
    const key = `${c._nl}|${c._sl}|${c.countryCode}`;
    if (seenKey.has(key)) continue;
    seenKey.add(key);
    deduped.push(toPublicCity(c));
  }

  return deduped;
}

module.exports = {
  searchWorldCities,
  formatUtcOffsetLabel,
};
