/**
 * Worldwide City Coordinate & Timezone Search Engine (Tier 2)
 * Powered by `country-state-city` (250 countries, 148,000+ cities worldwide).
 * Builds a compact in-memory search index lazily on first request, then releases
 * raw `country-state-city` JSON modules from `require.cache` to keep VPS RAM lean.
 */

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
  'mexico city': 'ciudad de mexico',
  'sao paulo': 'sao paulo',
  'rio de janeiro': 'rio de janeiro',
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

const fs = require('fs');
const path = require('path');

let indexedCities = null;
let popularCitiesCache = null;
let countriesCatalogCache = null;
let statesByCountryIdx = null;
let countryIdxMapCache = null;
let stateIdxMapCache = null;
let countryOffsetsByIdxCache = null;
let countryMetaByIdx = [];
let countryNameList = [];
let countryLowerList = [];
let countryCodeList = [];
let countryCodeLowerList = [];
let countryPriorityList = [];
let stateNameList = [];
let stateLowerList = [];

function resolveCscAssetPath(fileName) {
  try {
    const pkgDir = path.dirname(require.resolve('country-state-city/package.json'));
    const assetPath = path.join(pkgDir, 'lib', 'assets', fileName);
    if (fs.existsSync(assetPath)) return assetPath;
  } catch {
    // fallback handled by caller
  }
  return null;
}

const PINNED_COUNTRY_ORDER = ['IN', 'US', 'GB', 'CA', 'AU', 'SG', 'MY', 'AE', 'LK', 'DE', 'FR', 'CH', 'JP'];
const PINNED_COUNTRY_RANK = Object.fromEntries(PINNED_COUNTRY_ORDER.map((c, i) => [c, i]));

function formatUtcTzSigned(offsetHours) {
  const num = Number(offsetHours);
  if (!Number.isFinite(num)) return '+05:30';
  const sign = num >= 0 ? '+' : '-';
  const abs = Math.abs(num);
  const hrs = Math.floor(abs);
  const mins = Math.round((abs - hrs) * 60);
  return `${sign}${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function formatUtcOffsetLabel(offsetHours) {
  return `UTC${formatUtcTzSigned(offsetHours)}`;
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

/**
 * Lightweight catalog loader: loads ONLY 250 countries (93 KB) + 4,963 states (542 KB)
 * in ~20ms & ~50MB RAM without touching the 148,000-city dataset!
 */
function ensureCountriesAndStatesCatalog() {
  if (countriesCatalogCache && statesByCountryIdx && countryIdxMapCache && stateIdxMapCache) {
    return countriesCatalogCache;
  }

  let countries = null;
  let states = null;
  const countryJsonPath = resolveCscAssetPath('country.json');
  const stateJsonPath = resolveCscAssetPath('state.json');

  if (countryJsonPath && stateJsonPath) {
    countries = JSON.parse(fs.readFileSync(countryJsonPath, 'utf8'));
    states = JSON.parse(fs.readFileSync(stateJsonPath, 'utf8'));
  } else {
    const { Country, State } = require('country-state-city');
    countries = Country.getAllCountries();
    states = State.getAllStates();
  }

  const countryIdxMap = new Map();
  const countryOffsetsByIdx = [];
  countryMetaByIdx = [null];
  countryNameList = [''];
  countryLowerList = [''];
  countryCodeList = [''];
  countryCodeLowerList = [''];
  countryPriorityList = [9];
  countryOffsetsByIdx.push([]);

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
    const idx = countryNameList.length;
    const cLat = parseFloat(c.latitude);
    const cLon = parseFloat(c.longitude);
    const defaultUtc = resolveUtcOffset(
      c.isoCode,
      '',
      Number.isFinite(cLon) ? cLon : 0,
      uniqueOffsets
    );
    countryIdxMap.set(c.isoCode, idx);
    countryNameList.push(c.name);
    countryLowerList.push(normalizeText(c.name));
    countryCodeList.push(c.isoCode);
    countryCodeLowerList.push((c.isoCode || '').toLowerCase());
    countryPriorityList.push(PRIORITY_COUNTRY_RANK[c.isoCode] || 9);
    countryOffsetsByIdx.push(uniqueOffsets);
    countryMetaByIdx.push({
      code: c.isoCode,
      name: c.name,
      lat: Number.isFinite(cLat) ? Number(cLat.toFixed(5)) : 0,
      lon: Number.isFinite(cLon) ? Number(cLon.toFixed(5)) : 0,
      utcOffset: defaultUtc,
      tz: formatUtcTzSigned(defaultUtc),
    });
  }

  const stateIdxMap = new Map();
  statesByCountryIdx = new Map();
  stateNameList = [''];
  stateLowerList = [''];
  for (const s of states) {
    const idx = stateNameList.length;
    stateIdxMap.set(`${s.countryCode}_${s.isoCode}`, idx);
    stateNameList.push(s.name);
    stateLowerList.push(normalizeText(s.name));
    const cIdx = countryIdxMap.get(s.countryCode) || 0;
    if (cIdx > 0) {
      if (!statesByCountryIdx.has(cIdx)) statesByCountryIdx.set(cIdx, []);
      statesByCountryIdx.get(cIdx).push({ idx, name: s.name, code: s.isoCode });
    }
  }
  for (const [, stArr] of statesByCountryIdx.entries()) {
    stArr.sort((a, b) => a.name.localeCompare(b.name));
  }

  countryIdxMapCache = countryIdxMap;
  stateIdxMapCache = stateIdxMap;
  countryOffsetsByIdxCache = countryOffsetsByIdx;

  // Build full 250-country catalog (13 familiar top countries pinned first, then all remaining countries A-Z)
  countriesCatalogCache = countryMetaByIdx
    .slice(1)
    .map((meta, i) => {
      const cIdx = i + 1;
      const stList = statesByCountryIdx.get(cIdx) || [];
      const pinnedIdx = PINNED_COUNTRY_RANK[meta.code];
      return {
        ...meta,
        isPinned: pinnedIdx !== undefined,
        stateCount: stList.length,
        _rank: pinnedIdx !== undefined ? pinnedIdx : 999,
      };
    })
    .sort((a, b) => (a._rank !== b._rank ? a._rank - b._rank : a.name.localeCompare(b.name)))
    .map(({ _rank, ...clean }) => clean);

  return countriesCatalogCache;
}

function buildWorldCityIndex() {
  if (indexedCities) return indexedCities;

  ensureCountriesAndStatesCatalog();
  const countryIdxMap = countryIdxMapCache;
  const stateIdxMap = stateIdxMapCache;
  const countryOffsetsByIdx = countryOffsetsByIdxCache;

  const cityJsonPath = resolveCscAssetPath('city.json');
  let rawCities = null;
  let isTupleFormat = false;
  if (cityJsonPath) {
    rawCities = JSON.parse(fs.readFileSync(cityJsonPath, 'utf8'));
    isTupleFormat = Array.isArray(rawCities[0]);
  } else {
    const { City } = require('country-state-city');
    rawCities = City.getAllCities();
  }

  const list = new Array(rawCities.length);
  let count = 0;

  for (let i = 0; i < rawCities.length; i++) {
    const city = rawCities[i];
    const cityName = isTupleFormat ? city[0] : city.name;
    const countryCode = isTupleFormat ? city[1] : city.countryCode;
    const stateCode = isTupleFormat ? city[2] : city.stateCode;
    const lat = parseFloat(isTupleFormat ? city[3] : city.latitude);
    const lon = parseFloat(isTupleFormat ? city[4] : city.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const cIdx = countryIdxMap.get(countryCode) || 0;
    const sIdx = stateIdxMap.get(`${countryCode}_${stateCode}`) || 0;
    const utcOffset = resolveUtcOffset(countryCode, stateCode, lon, countryOffsetsByIdx[cIdx]);
    const nameLower = normalizeText(cityName);
    const isMajor = MAJOR_WORLD_CITIES.has(`${nameLower}|${countryCode}|${stateNameList[sIdx]}`) ? 0 : 1;

    // Compact 8-slot tuple keeps memory footprint minimal on small VPS containers
    list[count++] = [
      cityName,
      nameLower,
      sIdx,
      cIdx,
      Number(lat.toFixed(5)),
      Number(lon.toFixed(5)),
      utcOffset,
      isMajor,
    ];
  }
  list.length = count;

  // Ensure major global city-states or key metro names are present cleanly
  const extraEntries = [
    { name: 'Singapore', state: 'Singapore', countryCode: 'SG', lat: 1.35208, lon: 103.81984, utcOffset: 8 },
    { name: 'New York', state: 'New York', countryCode: 'US', lat: 40.71278, lon: -74.00597, utcOffset: -5 },
    { name: 'Bangalore', state: 'Karnataka', countryCode: 'IN', lat: 12.9716, lon: 77.5946, utcOffset: 5.5 },
  ];
  for (const ex of extraEntries) {
    const nl = normalizeText(ex.name);
    const cIdx = countryIdxMap.get(ex.countryCode) || 0;
    let sIdx = stateNameList.indexOf(ex.state);
    if (sIdx < 0) {
      sIdx = stateNameList.length;
      stateNameList.push(ex.state);
      stateLowerList.push(normalizeText(ex.state));
    }
    const exists = list.some((c) => c[1] === nl && c[3] === cIdx && stateNameList[c[2]] === ex.state);
    if (!exists) {
      list.push([ex.name, nl, sIdx, cIdx, ex.lat, ex.lon, ex.utcOffset, 0]);
    }
  }

  indexedCities = list;

  // Build curated popular list
  const pop = [];
  for (const [hubName, cc] of POPULAR_HUB_KEYS) {
    const nl = normalizeText(hubName);
    const cIdx = countryIdxMap.get(cc) || 0;
    const found = list.find((c) => c[1] === nl && c[3] === cIdx && c[7] === 0)
      || list.find((c) => c[1] === nl && c[3] === cIdx)
      || list.find((c) => c[1].startsWith(nl) && c[3] === cIdx);
    if (found) pop.push(toPublicCity(found));
  }
  popularCitiesCache = pop;

  // Release raw country-state-city JSON payloads from Node's require cache (~100MB RAM saved)
  try {
    for (const key of Object.keys(require.cache)) {
      if (key.includes('country-state-city')) {
        delete require.cache[key];
      }
    }
  } catch {
    // non-fatal
  }

  return indexedCities;
}

function toPublicCity(item) {
  const name = item[0];
  const state = stateNameList[item[2]] || '';
  const country = countryNameList[item[3]] || '';
  const countryCode = countryCodeList[item[3]] || '';
  const lat = item[4];
  const lon = item[5];
  const utcOffset = item[6];
  const tz = formatUtcTzSigned(utcOffset);
  const parts = [name, state, country].filter(Boolean);
  return {
    name,
    state,
    country,
    countryCode,
    lat,
    lon,
    latDec: lat,
    lonDec: lon,
    utcOffset,
    tz,
    tzLabel: `UTC${tz}`,
    displayName: parts.join(', '),
  };
}

function findCountryIdx(countryQuery) {
  ensureCountriesAndStatesCatalog();
  const raw = normalizeText(countryQuery);
  if (!raw) return -1;
  const aliased = QUERY_ALIASES[raw] || raw;
  for (let i = 1; i < countryNameList.length; i++) {
    if (countryLowerList[i] === aliased || countryLowerList[i] === raw || countryCodeLowerList[i] === raw) {
      return i;
    }
  }
  return -1;
}

function getAllWorldCountries() {
  return ensureCountriesAndStatesCatalog() || [];
}

function getWorldStatesForCountry(countryQuery) {
  const cIdx = findCountryIdx(countryQuery);
  if (cIdx <= 0) return { country: countryQuery || '', countryCode: '', states: [] };
  const stArr = statesByCountryIdx?.get(cIdx) || [];
  // Deduplicate by state name
  const seen = new Set();
  const states = [];
  for (const s of stArr) {
    if (!seen.has(s.name)) {
      seen.add(s.name);
      states.push(s.name);
    }
  }
  return {
    country: countryNameList[cIdx],
    countryCode: countryCodeList[cIdx],
    states,
  };
}

function getWorldCitiesForState(countryQuery, stateQuery = '', rawQuery = '', rawLimit = 80) {
  const cities = buildWorldCityIndex();
  const cIdx = findCountryIdx(countryQuery);
  if (cIdx <= 0) return [];

  const limit = Math.max(1, Math.min(200, parseInt(rawLimit, 10) || 80));
  const targetStateNorm = normalizeText(stateQuery);
  const q = normalizeText(rawQuery);
  const aliasedQ = QUERY_ALIASES[q] || q;

  // Match all state indices for this country whose normalized name equals targetStateNorm
  const matchingStateIdxs = new Set();
  if (targetStateNorm) {
    const stArr = statesByCountryIdx?.get(cIdx) || [];
    for (const s of stArr) {
      if (normalizeText(s.name) === targetStateNorm) matchingStateIdxs.add(s.idx);
    }
  }

  const inStateExact = [];
  const inStatePrefix = [];
  const inStateSub = [];
  const otherStateHits = [];

  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];
    if (c[3] !== cIdx) continue;
    const inTargetState = !targetStateNorm || matchingStateIdxs.size === 0 || matchingStateIdxs.has(c[2]);
    const nl = c[1];

    if (!q) {
      if (inTargetState) {
        inStatePrefix.push(c);
      }
      continue;
    }

    const isExact = nl === aliasedQ || nl === q;
    const isPrefix = nl.startsWith(aliasedQ) || nl.startsWith(q);
    const isSub = nl.includes(aliasedQ) || nl.includes(q);
    if (!isExact && !isPrefix && !isSub) continue;

    if (inTargetState) {
      if (isExact) inStateExact.push(c);
      else if (isPrefix) inStatePrefix.push(c);
      else inStateSub.push(c);
    } else if (otherStateHits.length < 40) {
      otherStateHits.push(c);
    }
  }

  const sortByImportance = (arr) => arr.sort((a, b) => {
    if (a[7] !== b[7]) return a[7] - b[7];
    return a[0].localeCompare(b[0]);
  });

  sortByImportance(inStateExact);
  sortByImportance(inStatePrefix);
  sortByImportance(inStateSub);
  sortByImportance(otherStateHits);

  const primary = [...inStateExact, ...inStatePrefix, ...inStateSub];
  const combined = primary.length > 0 ? primary : otherStateHits;

  const deduped = [];
  const seen = new Set();
  for (let i = 0; i < combined.length && deduped.length < limit; i++) {
    const c = combined[i];
    const key = `${c[1]}|${c[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const pub = toPublicCity(c);
    if (primary.length === 0 && targetStateNorm && pub.state && normalizeText(pub.state) !== targetStateNorm) {
      pub.otherState = pub.state;
    }
    deduped.push(pub);
  }

  // Fallback to country centroid for tiny island nations / territories with 0 listed cities
  if (deduped.length === 0 && !q) {
    const meta = countryMetaByIdx[cIdx];
    if (meta) {
      deduped.push({
        name: meta.name,
        state: stateQuery || meta.name,
        country: meta.name,
        countryCode: meta.code,
        lat: meta.lat,
        lon: meta.lon,
        latDec: meta.lat,
        lonDec: meta.lon,
        utcOffset: meta.utcOffset,
        tz: meta.tz,
        tzLabel: `UTC${meta.tz}`,
        displayName: meta.name,
      });
    }
  }

  return deduped;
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
    const nl = c[1];

    if (secondaryTokens.length === 0) {
      if (nl === fullAliased || nl === cleaned) {
        exactHits.push(c);
      } else if (nl.startsWith(fullAliased) || nl.startsWith(cleaned)) {
        if (prefixHits.length < 250) prefixHits.push(c);
      } else if (fullAliased.length >= 3 && (nl.includes(fullAliased) || nl.includes(cleaned))) {
        if (substringHits.length < 180) substringHits.push(c);
      }
    } else {
      if (nl === fullAliased || nl === cleaned) {
        exactHits.push(c);
      } else if (nl.startsWith(cleaned) || nl.startsWith(fullAliased)) {
        if (prefixHits.length < 200) prefixHits.push(c);
      } else if (nl.includes(cleaned) || nl.includes(fullAliased)) {
        if (substringHits.length < 120) substringHits.push(c);
      } else if (nl.startsWith(primaryQuery) || nl.includes(primaryQuery)) {
        const hay = `${nl} ${stateLowerList[c[2]]} ${countryLowerList[c[3]]} ${countryCodeLowerList[c[3]]}`;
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
    if (a[7] !== b[7]) return a[7] - b[7];
    const prA = countryPriorityList[a[3]];
    const prB = countryPriorityList[b[3]];
    if (prA !== prB) return prA - prB;
    if (a[0].length !== b[0].length) return a[0].length - b[0].length;
    return a[0].localeCompare(b[0]);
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
    const key = `${c[1]}|${c[2]}|${c[3]}`;
    if (seenKey.has(key)) continue;
    seenKey.add(key);
    deduped.push(toPublicCity(c));
  }

  return deduped;
}

module.exports = {
  searchWorldCities,
  getAllWorldCountries,
  getWorldStatesForCountry,
  getWorldCitiesForState,
  formatUtcOffsetLabel,
  formatUtcTzSigned,
};
