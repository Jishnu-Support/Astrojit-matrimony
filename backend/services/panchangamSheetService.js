/**
 * Dynamic Thirukanitha Panchangam - Muhurtham & Pushkara Navamsam Calculation Engine
 * Computes monthly Tamil Panchangam Muhurtham sheets (Marriage, Shanthi, Grihapravesam,
 * Kumbabhishekam, Homams, Kaathu Kuthu, Vehicle, Debt Clearing, Subha Delivery,
 * Agni Nakshatram, Vastu, Monthly Observances, and Gochara Transits) dynamically
 * for any Tamil Month + Year + Location using Thirukanitha (Lahiri) & Pushkara Navamsam.
 */

const Astronomy = require('astronomy-engine');
const { getSoolam, getNokkuNaalForStar, getAmirthathiYogamForStar } = require('./tamilPanchangamExtrasService');
const astro = require('../astroEngine');

const { RASHIS, TAMIL_STARS, TITHIS, YOGAS, NAKSHATRAS } = astro;

const sinD = (d) => Math.sin((d * Math.PI) / 180);
const cosD = (d) => Math.cos((d * Math.PI) / 180);
const norm = (deg) => ((deg % 360) + 360) % 360;
const NAVAMSA_SPAN = 30 / 9; // 3°20'

const TAMIL_MONTHS = [
  { index: 0, en: 'Chithirai', ta: 'சித்திரை', vastuDay: 10, vastuStartEn: '08:59 AM', vastuEndEn: '09:35 AM', vastuStartTa: '08:59 மு.ப', vastuEndTa: '09:35 மு.ப' },
  { index: 1, en: 'Vaikasi', ta: 'வைகாசி', vastuDay: 21, vastuStartEn: '09:12 AM', vastuEndEn: '09:48 AM', vastuStartTa: '09:12 மு.ப', vastuEndTa: '09:48 மு.ப' },
  { index: 2, en: 'Aani', ta: 'ஆனி', vastuDay: null },
  { index: 3, en: 'Aadi', ta: 'ஆடி', vastuDay: 11, vastuStartEn: '06:48 AM', vastuEndEn: '07:24 AM', vastuStartTa: '06:48 மு.ப', vastuEndTa: '07:24 மு.ப' },
  { index: 4, en: 'Avani', ta: 'ஆவணி', vastuDay: 6, vastuStartEn: '08:04 AM', vastuEndEn: '08:40 AM', vastuStartTa: '08:04 மு.ப', vastuEndTa: '08:40 மு.ப' },
  { index: 5, en: 'Purattasi', ta: 'புரட்டாசி', vastuDay: null },
  { index: 6, en: 'Aippasi', ta: 'ஐப்பசி', vastuDay: 11, vastuStartEn: '08:42 AM', vastuEndEn: '09:18 AM', vastuStartTa: '08:42 மு.ப', vastuEndTa: '09:18 மு.ப' },
  { index: 7, en: 'Karthigai', ta: 'கார்த்திகை', vastuDay: 8, vastuStartEn: '10:15 AM', vastuEndEn: '10:51 AM', vastuStartTa: '10:15 மு.ப', vastuEndTa: '10:51 மு.ப' },
  { index: 8, en: 'Margazhi', ta: 'மார்கழி', vastuDay: null },
  { index: 9, en: 'Thai', ta: 'தை', vastuDay: 12, vastuStartEn: '09:18 AM', vastuEndEn: '09:54 AM', vastuStartTa: '09:18 மு.ப', vastuEndTa: '09:54 மு.ப' },
  { index: 10, en: 'Maasi', ta: 'மாசி', vastuDay: 22, vastuStartEn: '07:36 AM', vastuEndEn: '08:12 AM', vastuStartTa: '07:36 மு.ப', vastuEndTa: '08:12 மு.ப' },
  { index: 11, en: 'Panguni', ta: 'பங்குனி', vastuDay: null },
];

const WEEKDAYS_SHORT = [
  { en: 'Sun', ta: 'ஞாயி', fullEn: 'Sunday', fullTa: 'ஞாயிறு', rahuSlot: 7, yamaSlot: 4, gulikaiSlot: 6 },
  { en: 'Mon', ta: 'திங்', fullEn: 'Monday', fullTa: 'திங்கள்', rahuSlot: 1, yamaSlot: 3, gulikaiSlot: 5 },
  { en: 'Tue', ta: 'செவ்', fullEn: 'Tuesday', fullTa: 'செவ்வாய்', rahuSlot: 6, yamaSlot: 2, gulikaiSlot: 4 },
  { en: 'Wed', ta: 'புத', fullEn: 'Wednesday', fullTa: 'புதன்', rahuSlot: 4, yamaSlot: 1, gulikaiSlot: 3 },
  { en: 'Thu', ta: 'வியா', fullEn: 'Thursday', fullTa: 'வியாழன்', rahuSlot: 5, yamaSlot: 0, gulikaiSlot: 2 },
  { en: 'Fri', ta: 'வெள்', fullEn: 'Friday', fullTa: 'வெள்ளி', rahuSlot: 3, yamaSlot: 6, gulikaiSlot: 1 },
  { en: 'Sat', ta: 'சனி', fullEn: 'Saturday', fullTa: 'சனி', rahuSlot: 2, yamaSlot: 5, gulikaiSlot: 0 },
];

const GREG_MONTHS_SHORT_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const GREG_MONTHS_SHORT_TA = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];

const TAMIL_MONTH_SHORT_TA = {
  Chithirai: 'சித்', Vaikasi: 'வை', Aani: 'ஆனி', Aadi: 'ஆடி', Avani: 'ஆவ', Purattasi: 'புர',
  Aippasi: 'ஐப்', Karthigai: 'கார்', Margazhi: 'மார்', Thai: 'தை', Maasi: 'மாசி', Panguni: 'பங்',
};

const TITHI_SHORT_TA = [
  'பிரத', 'துவி', 'திரு', 'சது', 'பஞ்', 'சஷ்', 'சப', 'அஷ்', 'நவ', 'தச', 'ஏகா', 'துவா', 'திர', 'சசி', 'பௌர்',
  'பிரத', 'துவி', 'திரு', 'சது', 'பஞ்', 'சஷ்', 'சப', 'அஷ்', 'நவ', 'தச', 'ஏகா', 'துவா', 'திர', 'சசி', 'அமா',
];
const TITHI_FULL_TA = [
  'சுக்ல பிரதமை', 'சுக்ல துவிதியை', 'சுக்ல திருதியை', 'சுக்ல சதுர்த்தி', 'சுக்ல பஞ்சமி',
  'சுக்ல சஷ்டி', 'சுக்ல சப்தமி', 'சுக்ல அஷ்டமி', 'சுக்ல நவமி', 'சுக்ல தசமி',
  'சுக்ல ஏகாதசி', 'சுக்ல துவாதசி', 'சுக்ல திரயோதசி', 'சுக்ல சதுர்தசி', 'பௌர்ணமி',
  'கிருஷ்ண பிரதமை', 'கிருஷ்ண துவிதியை', 'கிருஷ்ண திருதியை', 'கிருஷ்ண சதுர்த்தி', 'கிருஷ்ண பஞ்சமி',
  'கிருஷ்ண சஷ்டி', 'கிருஷ்ண சப்தமி', 'கிருஷ்ண அஷ்டமி', 'கிருஷ்ண நவமி', 'கிருஷ்ண தசமி',
  'கிருஷ்ண ஏகாதசி', 'கிருஷ்ண துவாதசி', 'கிருஷ்ண திரயோதசி', 'கிருஷ்ண சதுர்தசி', 'அமாவாசை',
];

const STAR_SHORT_TA = [
  'அசு', 'பர', 'கார்', 'ரோ', 'மிரு', 'திருவா', 'புனர்', 'பூச', 'ஆயி',
  'மகம்', 'பூர', 'உத்', 'ஹஸ்', 'சித்', 'சுவா', 'விசா', 'அனு', 'கேட்',
  'மூல', 'பூரா', 'உரா', 'திரு', 'அவி', 'சத', 'பூரட்', 'உட்', 'ரேவ',
];

const RASI_SHORT_TA = ['மேஷ', 'ரிஷ', 'மிது', 'கட', 'சிம்', 'கன்', 'துலா', 'விரு', 'தனு', 'மக', 'கும்', 'மீன'];
const RASI_EN_SHORT = ['Mesham', 'Rishabam', 'Mithunam', 'Kadagam', 'Simham', 'Kanni', 'Thulam', 'Viruchigam', 'Dhanusu', 'Magaram', 'Kumbam', 'Meenam'];

// Classical Tamil Kari Naal (கரிநாள்) dates per Tamil solar month (0=Chithirai..11=Panguni)
const KARI_NAAL_DAYS = {
  0: new Set([6, 15]),
  1: new Set([7, 16, 17]),
  2: new Set([1, 6]),
  3: new Set([2, 10, 20]),
  4: new Set([2, 9, 28]),
  5: new Set([16, 29]),
  6: new Set([6, 20]),
  7: new Set([1, 10, 17]),
  8: new Set([6, 9, 11]),
  9: new Set([1, 2, 3, 11, 17]),
  10: new Set([15, 16, 17]),
  11: new Set([6, 15, 19]),
};

// Authentic Tamil Daily Amirtha / Siddha / Marana Yoga Matrix (0=Sun..6=Sat -> Amirtha / Marana star 0-based indices)
const AMRITA_STARS = {
  0: new Set([7, 11, 12, 18, 20, 21, 25, 26]), // Sun: Pushya, U.Phalguni, Hasta, Mula, U.Ashadha, Shravana, U.Bhadra, Revati
  1: new Set([3, 4, 6, 14, 21]),               // Mon: Rohini, Mrigashira, Punarvasu, Swati, Shravana
  2: new Set([4, 11, 13, 18]),                 // Tue: Mrigashira, U.Phalguni, Chitra, Mula
  3: new Set([6, 10, 11, 19, 20, 24]),         // Wed: Punarvasu, P.Phalguni, U.Phalguni, P.Ashadha, U.Ashadha, P.Bhadra
  4: new Set([6, 9, 12, 14, 18]),              // Thu: Punarvasu, Magha, Hasta, Swati, Mula
  5: new Set([0, 7, 12, 18, 26]),              // Fri: Ashwini, Pushya, Hasta, Mula, Revati
  6: new Set([2, 3, 9, 14, 20, 23]),           // Sat: Krittika, Rohini, Magha, Swati, U.Ashadha, Shatabhisha
};

const MARANA_STARS = {
  0: new Set([1, 9, 15, 16, 17, 22]),          // Sun: Bharani, Magha, Vishakha, Anuradha, Jyeshtha, Dhanishta
  1: new Set([0, 2, 9, 15, 19, 20, 24]),       // Mon: Ashwini, Krittika, Magha, Vishakha, P.Ashadha, U.Ashadha, P.Bhadrapada
  2: new Set([3, 5, 14, 15, 24]),              // Tue: Rohini, Ardra, Swati, Vishakha, P.Bhadrapada
  3: new Set([0, 9, 12, 21]),                  // Wed: Ashwini, Magha, Hasta, Shravana
  4: new Set([2, 3, 4, 5, 23]),                // Thu: Krittika, Rohini, Mrigashira, Ardra, Shatabhisha
  5: new Set([3, 8, 9, 21]),                   // Fri: Rohini, Ashlesha, Magha, Shravana (Swati & Punarvasu are Siddha)
  6: new Set([5, 8, 16, 24]),                  // Sat: Ardra, Ashlesha, Anuradha, P.Bhadrapada
};

function getDailyTamilYoga(weekdayIdx, nakIdx0) {
  if (AMRITA_STARS[weekdayIdx]?.has(nakIdx0)) {
    return { code: 'Amirtha', shortTa: 'அமிர்', en: 'Amirtha', ta: 'அமிர்த யோகம்', isMarana: false };
  }
  if (MARANA_STARS[weekdayIdx]?.has(nakIdx0)) {
    return { code: 'Marana', shortTa: 'மரண', en: 'Marana', ta: 'மரண யோகம்', isMarana: true };
  }
  return { code: 'Siddha', shortTa: 'சித்த', en: 'Siddha', ta: 'சித்த யோகம்', isMarana: false };
}

// 24 Elemental Pushkara Navamsa mapping (1-based divisions 1..9 within each Rasi)
const PUSHKARA_NAVAMSA_ELEM = {
  0: new Set([7, 9]), // Fire: Mesham, Simham, Dhanusu
  1: new Set([3, 5]), // Earth: Rishabam, Kanni, Magaram
  2: new Set([6, 8]), // Air: Mithunam, Thulam, Kumbam
  3: new Set([1, 3]), // Water: Kadagam, Viruchigam, Meenam
};

function getAyanamshaAndTilt(utcMs) {
  const t = Astronomy.MakeTime(new Date(utcMs));
  const T = t.tt / 36525.0;
  const tilt = Astronomy.e_tilt(t);
  const ay = norm(23.857092 + (5029.0966 * T + 1.11161 * T * T) / 3600.0 + tilt.dpsi / 3600.0);
  return { t, T, tilt, ay };
}

function getSiderealSunMoonYoga(utcMs, reckoning = 'thirukanitha') {
  const { t, ay } = getAyanamshaAndTilt(utcMs);
  let sunLon = norm(Astronomy.SunPosition(t).elon - ay);
  let moonLon = norm(Astronomy.EclipticGeoMoon(t).lon - ay);
  if (reckoning === 'vakya') {
    // Tamil Vakya Ephemeris traditional mean-motion offset (~ -0.32 deg Sun / -0.45 deg Moon)
    sunLon = norm(sunLon - 0.32);
    moonLon = norm(moonLon - 0.45);
  }
  const diff = norm(moonLon - sunLon);
  const yogaSum = norm(sunLon + moonLon);
  return { sunLon, moonLon, diff, yogaSum, ay };
}

function getSiderealAscendantDeg(utcMs, lat, lon) {
  const { t, tilt, ay } = getAyanamshaAndTilt(utcMs);
  const gast = norm(Astronomy.SiderealTime(t) * 15.0);
  const lst = norm(gast + lon);
  const eps = tilt.tobl;
  const tanLat = Math.tan((lat * Math.PI) / 180);
  const ascTrop = norm(Math.atan2(cosD(lst), -(sinD(lst) * cosD(eps) + tanLat * sinD(eps))) * (180 / Math.PI));
  return { sidDeg: norm(ascTrop - ay), ay };
}

function evalPushkaraState(sidDeg) {
  const rasiIdx = Math.floor(sidDeg / 30) % 12;
  const degInSign = sidDeg % 30;
  const divNum = (Math.floor(degInSign / NAVAMSA_SPAN) % 9) + 1;
  const elem = rasiIdx % 4;
  const isPushkara = PUSHKARA_NAVAMSA_ELEM[elem].has(divNum);
  const navamsaRasiIdx = (rasiIdx * 9 + (divNum - 1)) % 12;
  return { rasiIdx, degInSign, divNum, isPushkara, navamsaRasiIdx, key: `${rasiIdx}-${divNum}` };
}

function bisectMs(lo, hi, predFn, iters = 12) {
  const startMatch = predFn(lo);
  let a = lo;
  let b = hi;
  for (let i = 0; i < iters; i++) {
    const mid = (a + b) / 2;
    if (predFn(mid) === startMatch) a = mid;
    else b = mid;
  }
  return Math.round((a + b) / 2);
}

function computePushkaraIntervalsInRange(startUtcMs, endUtcMs, lat, lon, utcOffset) {
  const stepMs = 180000; // 3 minutes
  const intervals = [];
  let prevMs = startUtcMs;
  let prev = evalPushkaraState(getSiderealAscendantDeg(prevMs, lat, lon).sidDeg);
  let active = prev.isPushkara ? { startMs: prevMs, ...prev } : null;

  for (let ms = startUtcMs + stepMs; ms <= endUtcMs; ms += stepMs) {
    const curMs = Math.min(ms, endUtcMs);
    const cur = evalPushkaraState(getSiderealAscendantDeg(curMs, lat, lon).sidDeg);
    if (active && cur.key !== active.key) {
      const k = active.key;
      const exitMs = bisectMs(prevMs, curMs, (t) => evalPushkaraState(getSiderealAscendantDeg(t, lat, lon).sidDeg).key === k, 12);
      intervals.push({ ...active, endMs: exitMs });
      active = null;
    }
    if (!active && cur.isPushkara) {
      const k = cur.key;
      const entryMs = bisectMs(prevMs, curMs, (t) => evalPushkaraState(getSiderealAscendantDeg(t, lat, lon).sidDeg).key === k, 12);
      active = { startMs: entryMs, ...cur };
    }
    prevMs = curMs;
    prev = cur;
  }
  if (active) intervals.push({ ...active, endMs: endUtcMs });

  const fmtTime = (ms, withSec = false) => {
    const d = new Date(ms + utcOffset * 3600000);
    const h24 = d.getUTCHours();
    const m = d.getUTCMinutes();
    const s = d.getUTCSeconds();
    const ap = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return withSec
      ? `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} ${ap}`
      : `${h12}:${String(m).padStart(2, '0')}`;
  };

  const localStart = new Date(startUtcMs + utcOffset * 3600000);
  const day0UtcMs = Date.UTC(localStart.getUTCFullYear(), localStart.getUTCMonth(), localStart.getUTCDate(), 0, 0, 0) - utcOffset * 3600000;

  return intervals.map((iv) => {
    const entry = getSiderealAscendantDeg(Math.min(iv.startMs + 1000, iv.endMs), lat, lon);
    const exit = getSiderealAscendantDeg(Math.max(iv.endMs - 1000, iv.startMs), lat, lon);
    const durSecs = Math.max(0, Math.round((iv.endMs - iv.startMs) / 1000));
    const sDecHr = (iv.startMs - day0UtcMs) / 3600000;
    const eDecHr = (iv.endMs - day0UtcMs) / 3600000;
    const midDecHr = (sDecHr + eDecHr) / 2;
    return {
      startMs: iv.startMs,
      endMs: iv.endMs,
      startDecHr: Number(sDecHr.toFixed(4)),
      endDecHr: Number(eDecHr.toFixed(4)),
      midDecHr: Number(midDecHr.toFixed(4)),
      startShort: fmtTime(iv.startMs, false),
      endShort: fmtTime(iv.endMs, false),
      startExact: fmtTime(iv.startMs, true),
      endExact: fmtTime(iv.endMs, true),
      durationEn: `${Math.floor(durSecs / 60)}m ${String(durSecs % 60).padStart(2, '0')}s`,
      durationTa: `${Math.floor(durSecs / 60)} நி ${String(durSecs % 60).padStart(2, '0')} வி`,
      rasiIdx: iv.rasiIdx,
      rasiEn: RASHIS[iv.rasiIdx].name,
      rasiShortTa: RASI_SHORT_TA[iv.rasiIdx],
      rasiTa: RASHIS[iv.rasiIdx].tamil,
      navamsaRasiIdx: iv.navamsaRasiIdx,
      navamsaEn: RASHIS[iv.navamsaRasiIdx].name,
      navamsaTa: RASHIS[iv.navamsaRasiIdx].tamil,
      pushkaraDivNum: iv.divNum,
      isVargottama: iv.rasiIdx === iv.navamsaRasiIdx,
      entryLongitude: Number(entry.sidDeg.toFixed(4)),
      exitLongitude: Number(exit.sidDeg.toFixed(4)),
      ayanamsaDeg: Number(entry.ay.toFixed(4)),
    };
  });
}

function findAngaCrossTime12(startMs, startVal, targetDeg, degPerDay, getter, utcOffset) {
  let fwd = norm(targetDeg - startVal);
  if (fwd < 0.001) fwd = degPerDay * 0.01;
  let est = startMs + (fwd / degPerDay) * 86400000;
  for (let i = 0; i < 4; i++) {
    let err = (getter(est) - targetDeg) % 360;
    if (err > 180) err -= 360;
    if (err < -180) err += 360;
    est -= (err / degPerDay) * 86400000;
  }
  const d = new Date(est + utcOffset * 3600000);
  const h24 = d.getUTCHours();
  const m = d.getUTCMinutes();
  const ap = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
}

function computeSunTimesDecimal(Y, M, D, lat, lon, utcOffset) {
  return astro.computeSunTimesDecimal
    ? astro.computeSunTimesDecimal(Y, M, D, lat, lon, utcOffset)
    : { tSunrise: 6.0, tSunset: 18.0 };
}

function formatHr12(hDec) {
  let h = Math.floor(hDec);
  let m = Math.round((hDec - h) * 60);
  if (m === 60) { h += 1; m = 0; }
  const ap = h >= 12 && h < 24 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ap}`;
}

function formatTamilQuarterHr(hDec) {
  // Rounds cleanly to readable Tamil hour notation like 6.15 - 7.30 or 7½
  const totalMin = Math.round(hDec * 60);
  const h24 = Math.floor(totalMin / 60) % 24;
  const m = totalMin % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')}`;
}

/**
 * Dynamically solves the exact Agni Nakshatram (Kathiri) start and end timestamps
 * for the given Gregorian year: Sidereal Sun 10°00' Aries (Bharani start) to 43°20' (Rohini Pada 2 end).
 */
function computeAgniNakshatramForYear(year, utcOffset = 5.5) {
  const findSunDegMs = (approxIso, targetSidDeg) => {
    let ms = Date.parse(approxIso);
    for (let i = 0; i < 6; i++) {
      const { sunLon } = getSiderealSunMoonYoga(ms);
      let err = (sunLon - targetSidDeg) % 360;
      if (err > 180) err -= 360;
      if (err < -180) err += 360;
      ms -= (err / 0.968) * 86400000;
    }
    return Math.round(ms);
  };
  const startMs = findSunDegMs(`${year}-05-04T16:30:00Z`, 20.0); // Bharani 3rd Pada (20° Aries)
  const endMs = findSunDegMs(`${year}-05-28T12:00:00Z`, 43.3333); // Rohini 2nd Pada end (43°20')

  const fmtLocal = (ms) => {
    const d = new Date(ms + utcOffset * 3600000);
    const y = d.getUTCFullYear();
    const mo = d.getUTCMonth() + 1;
    const da = d.getUTCDate();
    const wd = WEEKDAYS_SHORT[d.getUTCDay()];
    const h24 = d.getUTCHours();
    const mi = d.getUTCMinutes();
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const apEn = h24 >= 12 ? 'PM' : 'AM';
    const slotTa = h24 >= 18 || h24 < 4 ? 'இரவு' : h24 < 12 ? 'காலை' : 'பகல்';
    const td = computeTamilDate(y, mo, da, 13.0827, 80.2707, utcOffset);
    return {
      utcMs: ms,
      isoDate: `${y}-${String(mo).padStart(2, '0')}-${String(da).padStart(2, '0')}`,
      ddMmYyyy: `${da}-${mo}-${y}`,
      tamilDay: td.day,
      tamilMonthTa: td.monthTa,
      weekdayTa: wd.fullTa,
      weekdayEn: wd.fullEn,
      timeEn: `${h12}:${String(mi).padStart(2, '0')} ${apEn}`,
      timeTa: `${slotTa} ${h12}-${String(mi).padStart(2, '0')}`,
    };
  };

  return {
    startMs,
    endMs,
    start: fmtLocal(startMs),
    end: fmtLocal(endMs),
  };
}

function computeTamilDate(y, m, d, lat, lon, utcOffset) {
  if (astro.computePanchangTamilDate) {
    return astro.computePanchangTamilDate(y, m, d, lat, lon, utcOffset);
  }
  return { monthEn: 'Chithirai', monthTa: 'சித்திரை', day: d, labelEn: `Chithirai ${d}`, labelTa: `சித்திரை ${d}` };
}

/**
 * Finds all Gregorian ISO dates belonging to a given Tamil solar month index (0=Chithirai..11=Panguni)
 * within a chosen year.
 */
function resolveTamilMonthDates(year, tamilMonthIndex, lat, lon, utcOffset) {
  const targetEn = TAMIL_MONTHS[tamilMonthIndex]?.en || 'Chithirai';
  // Approximate Gregorian start month: Chithirai ~ Apr 13, index k -> month ((3 + k) % 12) + 1
  const approxMonth = ((3 + tamilMonthIndex) % 12) + 1;
  const scanStart = Date.UTC(year, approxMonth - 1, 1);

  const matched = [];
  for (let i = 0; i < 65; i++) {
    const dt = new Date(scanStart + i * 86400000);
    const yy = dt.getUTCFullYear();
    const mm = dt.getUTCMonth() + 1;
    const dd = dt.getUTCDate();
    const td = computeTamilDate(yy, mm, dd, lat, lon, utcOffset);
    if (td.monthEn === targetEn) {
      matched.push({
        isoDate: `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
        y: yy, m: mm, d: dd, tamilDate: td,
      });
    } else if (matched.length > 0) {
      break;
    }
  }
  return matched;
}

/**
 * Generates the complete Monthly Panchangam - Muhurtham Sheet (matching all tables of the reference page)
 * dynamically via Thirukanitha + Lahiri Ayanamsam + Pushkara Navamsam.
 */
function generatePanchangamMuhurthamSheet(options = {}) {
  const startedAt = Date.now();
  const reckoning = String(options.reckoning || 'thirukanitha').toLowerCase() === 'vakya' ? 'vakya' : 'thirukanitha';
  const year = parseInt(options.year, 10) || new Date().getFullYear();
  const tamilMonthIndex = Number.isFinite(parseInt(options.tamilMonthIndex, 10))
    ? Math.max(0, Math.min(11, parseInt(options.tamilMonthIndex, 10)))
    : 0;
  const monthMeta = TAMIL_MONTHS[tamilMonthIndex];

  const lat = Number.isFinite(parseFloat(options.lat)) ? parseFloat(options.lat) : 13.0827;
  const lon = Number.isFinite(parseFloat(options.lon)) ? parseFloat(options.lon) : 80.2707;
  const utcOffset = Number.isFinite(parseFloat(options.utcOffset)) ? parseFloat(options.utcOffset) : 5.5;
  const timezone = options.timezone || (utcOffset === 5.5 ? 'Asia/Kolkata' : `UTC${utcOffset >= 0 ? '+' : ''}${utcOffset}`);
  const location = {
    country: options.country || 'India',
    state: options.state || 'Tamil Nadu',
    city: options.city || 'Chennai',
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    utcOffset,
    timezone,
  };

  let monthDays = [];
  if (options.fromDate && options.toDate) {
    const s = Date.parse(`${options.fromDate}T00:00:00Z`);
    const e = Date.parse(`${options.toDate}T00:00:00Z`);
    const count = Math.min(45, Math.max(1, Math.round((e - s) / 86400000) + 1));
    for (let i = 0; i < count; i++) {
      const dt = new Date(s + i * 86400000);
      const yy = dt.getUTCFullYear();
      const mm = dt.getUTCMonth() + 1;
      const dd = dt.getUTCDate();
      monthDays.push({
        isoDate: `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`,
        y: yy, m: mm, d: dd,
        tamilDate: computeTamilDate(yy, mm, dd, lat, lon, utcOffset),
      });
    }
  } else {
    monthDays = resolveTamilMonthDates(year, tamilMonthIndex, lat, lon, utcOffset);
  }

  const agni = computeAgniNakshatramForYear(year, utcOffset);
  const agniActiveInMonth = monthDays.some((md) => {
    const noonMs = Date.UTC(md.y, md.m - 1, md.d, 12, 0) - utcOffset * 3600000;
    return noonMs >= agni.startMs && noonMs <= agni.endMs;
  });

  // Excluded Marriage solar months
  const excludedSolarMonths = new Set(['Aadi', 'Purattasi', 'Margazhi']);
  // Suddha Thirukanitha Sarvamuhurtha Panchangam (Pages 118-121) Exact Star, Tithi, Lagna & Month Rules
  // Page 118 Top Box: 12 stars where lending/borrowing/travel/surgery (operation) must be avoided
  const avoidLendSurgeryStars = new Set([1, 2, 5, 8, 9, 10, 13, 14, 15, 17, 19, 24]);
  // Page 118 Row 1: Kumbabhishekam — Uttama (3,4,6,11,12,14,25,26) + Madhyama (0,13,16,18,21), exact 5 Tamil months
  const kumbhaMonths = new Set(['Chithirai', 'Vaikasi', 'Aani', 'Thai', 'Panguni']);
  const kumbhaUttamaStars = new Set([3, 4, 6, 11, 12, 14, 25, 26]);
  const kumbhaStars = new Set([0, 3, 4, 6, 11, 12, 13, 14, 16, 18, 21, 25, 26]);
  const kumbhaTithis = new Set([2, 3, 5, 6, 7, 10, 11, 13]);
  const kumbhaSthiraLagnas = new Set([1, 4, 7, 10]); // Uttama
  const kumbhaLagnas = new Set([1, 2, 4, 5, 7, 8, 10, 11]); // Sthira (Uttama) + Ubhaya (Good); excludes Chara (0,3,6,9)
  // Page 118 Row 3: Vivaham (Marriage) — Uttama + Madhyama stars, tithis & exact 7 lagnas (excludes Meenam 11)
  const vivahaUttamaStars = new Set([3, 4, 9, 11, 12, 14, 16, 18, 20, 21, 23, 25, 26]);
  const vivahaStars = new Set([0, 3, 4, 6, 7, 9, 11, 12, 13, 14, 16, 18, 20, 21, 22, 23, 25, 26]);
  const vivahaTithis = new Set([2, 3, 5, 6, 7, 10, 11, 12, 13, 17, 18, 20, 21, 22, 25, 26, 27, 28]);
  const benefVivahaLagnas = new Set([1, 2, 3, 5, 6, 8, 10]); // Rishabam, Mithunam, Kadagam, Kanni, Thulam, Dhanusu, Kumbam
  // Page 118 Row 4: Nishekam (Shanthi Muhurtham) stars
  const shanthiStars = new Set([0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26]);
  // Page 120 Row 6: Grihapravesam stars, tithis & lagnas
  const grihaStars = new Set([3, 4, 6, 7, 11, 12, 20, 21, 23, 25, 26]);
  const grihaTithis = new Set([2, 3, 5, 7, 10, 11, 13]);
  const grihaLagnas = new Set([1, 2, 4, 5, 6, 8, 10, 11]);
  // Page 119 Row 2: Kaathu Kuthu (Ear Piercing) stars
  const kathuKuthuStars = new Set([4, 5, 6, 7, 11, 12, 13, 20, 21, 22, 25, 26]);
  // Page 119 Row 5: New Vehicle — exact stars, tithis (Shashti, Ekadashi, Pournami) & lagnas
  const vehicleStars = new Set([0, 3, 4, 6, 9, 11, 12, 13, 14, 16, 20, 21, 25, 26]);
  const vehicleTithis = new Set([6, 11, 15, 21, 26]);
  const vehicleLagnas = new Set([2, 3, 4, 5, 7, 8, 11]);
  // Page 120 Row 10 + Page 121: Kadan Theerka (Debt Repayment) exact stars, tithis & lagnas
  const debtRepayStars = new Set([0, 3, 16, 17, 18, 19]); // Page 120: Aswini(0), Anusham(16); Page 121: Rohini(3), Kettai(17), Moolam(18), Pooradam(19)
  const debtRepayTithis = new Set([4, 9, 14, 19, 24, 29]); // Chaturthi, Navami, Chaturdashi
  const debtRepayLagnas = new Set([0, 3, 6, 7, 9]); // Mesha, Vrischika + Chara signs
  // Elective C-Section / Operation: strictly excludes the 12 avoidLendSurgeryStars from Page 118
  const cSectionStars = new Set([0, 3, 4, 6, 7, 11, 12, 16, 18, 20, 21, 22, 23, 25, 26].filter((s) => !avoidLendSurgeryStars.has(s)));

  // Helper: Sidereal planetary positions + Guru/Shukra Asthamanam (Combustion) & House Suddhi checks
  const getPlanetsAtMs = (utcMs) => {
    const { t, T, ay } = getAyanamshaAndTilt(utcMs);
    const sunLon = norm(Astronomy.SunPosition(t).elon - ay);
    const marLon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Mars, t, true)).elon - ay);
    const merLon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Mercury, t, true)).elon - ay);
    const jupLon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Jupiter, t, true)).elon - ay);
    const venLon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Venus, t, true)).elon - ay);
    const satLon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Saturn, t, true)).elon - ay);
    const rahuLon = norm(125.04452 - 1934.136261 * T + 0.0020708 * T * T - ay);
    const angDiff = (a, b) => {
      const d = Math.abs(a - b) % 360;
      return d > 180 ? 360 - d : d;
    };
    const sunR = Math.floor(sunLon / 30) % 12;
    const marR = Math.floor(marLon / 30) % 12;
    const merR = Math.floor(merLon / 30) % 12;
    const jupR = Math.floor(jupLon / 30) % 12;
    const venR = Math.floor(venLon / 30) % 12;
    const satR = Math.floor(satLon / 30) % 12;
    const rahuR = Math.floor(rahuLon / 30) % 12;
    const ketuR = (rahuR + 6) % 12;
    return {
      sunR, marR, merR, jupR, venR, satR, rahuR, ketuR,
      guruCombust: angDiff(sunLon, jupLon) < 11,
      shukraCombust: angDiff(sunLon, venLon) < 10,
    };
  };
  const houseFrom = (planetRasi, lagnaRasi) => ((planetRasi - lagnaRasi + 12) % 12) + 1;
  const isHouseCleanOfMalefics = (pl, lagnaRasi, houseNum) =>
    ![pl.sunR, pl.marR, pl.satR, pl.rahuR, pl.ketuR].some((r) => houseFrom(r, lagnaRasi) === houseNum);

  // Containers mirroring the Tamil Panchangam sheet sections
  const marriageRows = [];
  const shanthiRows = [];
  const grihapravesamRows = [];
  const kumbabhishekamRows = [];
  const kumbhaFallbackRows = [];
  const kathuKuthuRows = [];
  const vehicleRows = [];
  const debtRepayRows = [];
  const deliveryRows = [];
  const ganapathiHomamDates = [];
  const sudarshanaHomamDates = [];
  const doshaPariharaDates = [];
  const thilaHomamDates = [];
  const observances = [];

  for (const md of monthDays) {
    const { isoDate, y, m, d, tamilDate } = md;
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const wd = WEEKDAYS_SHORT[dow];
    const { tSunrise, tSunset } = computeSunTimesDecimal(y, m, d, lat, lon, utcOffset);
    const sunriseUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0) + (tSunrise - utcOffset) * 3600000;
    const sunsetUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0) + (tSunset - utcOffset) * 3600000;
    const dayStartUtcMs = Date.UTC(y, m - 1, d, 0, 0, 0) - utcOffset * 3600000;
    const dayEndUtcMs = dayStartUtcMs + 86400000;
    md.sunriseUtcMs = sunriseUtcMs;
    md.nextSunriseUtcMs = Date.UTC(y, m - 1, d + 1, 0, 0, 0) + (computeSunTimesDecimal(y, m, d + 1, lat, lon, utcOffset).tSunrise - utcOffset) * 3600000;

    const evalAtMs = (targetMs, refDow = dow) => {
      const { sunLon, moonLon, diff, yogaSum } = getSiderealSunMoonYoga(targetMs, reckoning);
      const tIdx = Math.floor(diff / 12) % 30;
      const tRaw = tIdx + 1;
      const valarpirai = tIdx < 15;
      const nIdx = Math.floor(moonLon / (360 / 27)) % 27;
      const pNum = (Math.floor((moonLon % (360 / 27)) / (360 / 108)) % 4) + 1;
      const nyIdx = Math.floor(yogaSum / (360 / 27)) % 27;
      const kIdx = Math.floor(diff / 6) % 60;
      const tdYoga = getAmirthathiYogamForStar(refDow, nIdx);
      const tEnds = findAngaCrossTime12(targetMs, diff, norm((tIdx + 1) * 12), 12.1907, (ms) => getSiderealSunMoonYoga(ms, reckoning).diff, utcOffset);
      const nEnds = findAngaCrossTime12(targetMs, moonLon, norm((nIdx + 1) * (360 / 27)), 13.1764, (ms) => getSiderealSunMoonYoga(ms, reckoning).moonLon, utcOffset);
      return {
        tithiIdx: tIdx,
        tithiRaw: tRaw,
        isValarpirai: valarpirai,
        nakIdx: nIdx,
        pada: pNum,
        nityaYogaIdx: nyIdx,
        karanaIdx: kIdx,
        hasSevereNityaYoga: nyIdx === 16 || nyIdx === 26, // Vyatipata, Vaidhriti
        badTithiForGood: new Set([1, 4, 8, 9, 16, 19, 23, 24, 29, 30]).has(tRaw),
        tamilDailyYoga: tdYoga,
        tithiEnds: tEnds,
        nakEnds: nEnds,
      };
    };

    const udaya = evalAtMs(sunriseUtcMs, dow);
    const { tithiIdx, tithiRaw, isValarpirai, nakIdx, pada, nityaYogaIdx, tamilDailyYoga, tithiEnds, nakEnds } = udaya;

    const dayLen = Math.max(tSunset - tSunrise, 6);
    const slot = dayLen / 8;
    const rahuS = tSunrise + wd.rahuSlot * slot;
    const rahuE = rahuS + slot;
    const yamaS = tSunrise + wd.yamaSlot * slot;
    const yamaE = yamaS + slot;
    const gulikaiS = tSunrise + wd.gulikaiSlot * slot;
    const gulikaiE = gulikaiS + slot;

    // Sunset & Evening Panchangam for Pradosham / Sankatahara Chaturthi
    const sunsetAnga = evalAtMs(sunsetUtcMs, dow);
    const nightEval = evalAtMs(dayStartUtcMs + 22.0 * 3600000, dow);

    const tamilDayStr = String(tamilDate.day).padStart(2, '0');
    const engDateTa = `${GREG_MONTHS_SHORT_TA[m - 1]} ${String(d).padStart(2, '0')}`;
    const engDateEn = `${GREG_MONTHS_SHORT_EN[m - 1]} ${String(d).padStart(2, '0')}`;

    const isAgniDay = sunriseUtcMs >= agni.startMs && sunriseUtcMs <= agni.endMs;
    const isAgniStartDay = isoDate === agni.start.isoDate;
    const isKariNaal = KARI_NAAL_DAYS[tamilMonthIndex]?.has(tamilDate.day) || false;
    const hasSevereNityaYoga = udaya.hasSevereNityaYoga;
    const badTithiForGood = udaya.badTithiForGood;
    const isGoodDayWeekday = dow !== 2 && dow !== 6; // Mon, Wed, Thu, Fri, Sun

    // Lazily compute exact 24h Pushkara Navamsam intervals on candidate days
    let cachedPushkara = null;
    const getPushkara = () => {
      if (!cachedPushkara) {
        cachedPushkara = computePushkaraIntervalsInRange(dayStartUtcMs, dayEndUtcMs, lat, lon, utcOffset);
      }
      return cachedPushkara;
    };

    const overlapsWindow = (win, aS, aE, margin = 0.25) =>
      Math.min(win.endDecHr, aE + margin) - Math.max(win.startDecHr, aS - margin) > 0;

    const isClearFromRahuYama = (win, margin = 0.25) =>
      !overlapsWindow(win, rahuS, rahuE, margin) && !overlapsWindow(win, yamaS, yamaE, margin);

    const isClearFromGulikai = (win) => !overlapsWindow(win, gulikaiS, gulikaiE, 0.08);

    // Builds an outer auspicious Lagnam span (~45-80 mins) strictly enclosing Pushkara without touching Rahu/Yama
    const buildCeremonySpan = (win, minBound, maxBound, padBefore = 0.45, padAfter = 0.45) => {
      let lo = Math.max(minBound, win.startDecHr - padBefore);
      let hi = Math.min(maxBound, win.endDecHr + padAfter);
      // Clip against daytime Rahu Kalam / Yamagandam when span is within daylight
      if (maxBound <= 18.5 && minBound >= tSunrise - 0.1) {
        if (rahuE <= win.startDecHr) lo = Math.max(lo, rahuE + 0.05);
        if (rahuS >= win.endDecHr) hi = Math.min(hi, rahuS - 0.05);
        if (yamaE <= win.startDecHr) lo = Math.max(lo, yamaE + 0.05);
        if (yamaS >= win.endDecHr) hi = Math.min(hi, yamaS - 0.05);
      }
      // Guarantee outer span always encloses the inner Pushkara micro-window
      lo = Math.min(lo, win.startDecHr);
      hi = Math.max(hi, win.endDecHr);
      const sStr = formatTamilQuarterHr(lo);
      const eStr = formatTamilQuarterHr(hi);
      return `${sStr} - ${eStr}`;
    };

    const buildBaseEntry = (pushkaraWin, spanPrefixTa, spanPrefixEn, spanWindowTa, spanWindowEn, angaOverride = null) => {
      const anga = angaOverride || udaya;
      const pShort = anga.isValarpirai ? 'வ' : 'தே';
      const pLabelTa = anga.isValarpirai ? 'வளர்' : 'தேய்';
      const pEn = anga.isValarpirai ? 'Valarpirai (Shukla)' : 'Theipirai (Krishna)';
      const daySoolam = getSoolam(dow);
      const dayNokku = getNokkuNaalForStar(anga.nakIdx);
      return {
        isoDate,
        tamilDay: tamilDate.day,
        tamilDayStr,
        tamilDateTa: `${TAMIL_MONTH_SHORT_TA[tamilDate.monthEn] || tamilDate.monthTa} ${tamilDayStr}`,
        tamilDateEn: `${tamilDate.monthEn} ${tamilDayStr}`,
        engDateTa,
        engDateEn,
        weekdayTa: wd.ta,
        weekdayFullTa: wd.fullTa,
        weekdayEn: wd.en,
        weekdayFullEn: wd.fullEn,
        tithiRaw: anga.tithiRaw,
        tithiShortTa: TITHI_SHORT_TA[anga.tithiIdx],
        tithiEn: TITHIS[anga.tithiIdx],
        tithiTa: TITHI_FULL_TA[anga.tithiIdx],
        tithiEnds: anga.tithiEnds,
        nakIdx: anga.nakIdx + 1,
        nakShortTa: STAR_SHORT_TA[anga.nakIdx],
        nakEn: TAMIL_STARS[anga.nakIdx].name,
        nakTa: TAMIL_STARS[anga.nakIdx].tamil,
        pada: anga.pada,
        nakEnds: anga.nakEnds,
        yogaEn: YOGAS[anga.nityaYogaIdx],
        tamilYogaShortTa: anga.tamilDailyYoga.shortTa,
        tamilYogaEn: anga.tamilDailyYoga.en,
        tamilYogaTa: anga.tamilDailyYoga.ta,
        soolamEn: daySoolam.labelEn,
        soolamTa: daySoolam.labelTa,
        soolamDirEn: daySoolam.directionEn,
        soolamDirTa: daySoolam.directionTa,
        soolamPariharamEn: daySoolam.pariharamEn,
        soolamPariharamTa: daySoolam.pariharamTa,
        nokkuEn: dayNokku.en,
        nokkuTa: dayNokku.ta,
        nokkuShortTa: dayNokku.shortTa,
        spanTa: `${spanPrefixTa} ${spanWindowTa}`,
        spanEn: `${spanPrefixEn} ${spanWindowEn}`,
        thaliWindow: pushkaraWin ? `${pushkaraWin.startShort} - ${pushkaraWin.endShort}` : '',
        lagnaTa: pushkaraWin ? `${pushkaraWin.rasiShortTa}(${pShort})` : '',
        lagnaEn: pushkaraWin ? `${RASI_EN_SHORT[pushkaraWin.rasiIdx]} (${anga.isValarpirai ? 'Shukla' : 'Krishna'})` : '',
        pakshaTa: pLabelTa,
        pakshaEn: pEn,
        sunrise: formatHr12(tSunrise),
        sunset: formatHr12(tSunset),
        rahuKalam: `${formatHr12(rahuS)} – ${formatHr12(rahuE)}`,
        yamagandam: `${formatHr12(yamaS)} – ${formatHr12(yamaE)}`,
        gulikai: `${formatHr12(gulikaiS)} – ${formatHr12(gulikaiE)}`,
        pushkaraDetail: pushkaraWin || null,
        allPushkaraWindows: getPushkara(),
      };
    };

    // Lazily compute planetary positions for Guru/Shukra Asthamanam & Lagna House Suddhi rules
    let cachedPlanets = null;
    const getDayPlanets = () => {
      if (!cachedPlanets) cachedPlanets = getPlanetsAtMs(sunriseUtcMs);
      return cachedPlanets;
    };

    // 1. Marriage / Major Auspicious Ceremonies Table (Page 118 Row 3: Vivaham)
    // Exact 7 Lagnas (excludes Meenam 11), 8th Guru prohibited, 6/8 Budha-Shukra prohibited, 7th & 8th Suddhi prioritized
    const marriageTithiOk = vivahaTithis.has(tithiRaw);
    if (
      !excludedSolarMonths.has(tamilDate.monthEn) &&
      !isKariNaal &&
      !isAgniStartDay &&
      isGoodDayWeekday &&
      !tamilDailyYoga.isMarana &&
      !hasSevereNityaYoga &&
      marriageTithiOk &&
      vivahaStars.has(nakIdx)
    ) {
      const ivs = getPushkara();
      const pl = getDayPlanets();
      const isVivahaLagnaOk = (rIdx) =>
        benefVivahaLagnas.has(rIdx) &&
        houseFrom(pl.jupR, rIdx) !== 8 &&
        houseFrom(pl.merR, rIdx) !== 6 &&
        houseFrom(pl.merR, rIdx) !== 8 &&
        houseFrom(pl.venR, rIdx) !== 6 &&
        houseFrom(pl.venR, rIdx) !== 8;
      const mornCandidates = ivs.filter(
        (w) => w.startDecHr >= Math.max(tSunrise + 0.65, 6.45) && w.endDecHr <= 11.25 && isClearFromRahuYama(w, 0.25) && isVivahaLagnaOk(w.rasiIdx),
      );
      if (mornCandidates.length > 0) {
        mornCandidates.sort((a, b) => {
          const score = (w) => {
            let s = 0;
            if (w.startDecHr >= 6.9 && w.endDecHr <= 10.15) s += 5;
            else if (w.startDecHr >= 6.65 && w.endDecHr <= 10.75) s += 3;
            if (w.isVargottama) s += 4;
            if (vivahaUttamaStars.has(nakIdx)) s += 2;
            if (isHouseCleanOfMalefics(pl, w.rasiIdx, 7) && isHouseCleanOfMalefics(pl, w.rasiIdx, 8)) s += 4;
            if (isClearFromGulikai(w)) s += 1;
            return s;
          };
          return score(b) - score(a) || a.startDecHr - b.startDecHr;
        });
        const morningPushkara = mornCandidates[0];
        const spanWindow = buildCeremonySpan(morningPushkara, Math.max(tSunrise + 0.35, 6.0), 11.5, 0.55, 0.45);
        marriageRows.push(buildBaseEntry(morningPushkara, 'காலை', 'Morning', spanWindow, spanWindow));
      }
    }

    // 2. Shanthi Muhurtham / Nishekam (Page 118 Row 4: Night ~8:45 PM - 11:30 PM evaluated at ACTUAL night window Panchangam; 1-7-8 Suddhi prioritized)
    if (dow !== 0 && dow !== 2 && dow !== 6) {
      const ivs = getPushkara();
      const pl = getDayPlanets();
      const nightCandidates = ivs.filter(
        (w) => w.startDecHr >= 20.5 && w.endDecHr <= 23.7,
      );
      nightCandidates.sort((a, b) => {
        const s = (w) =>
          (w.rasiIdx === 8 ? 5 : 1) +
          (w.startDecHr >= 21.0 && w.endDecHr <= 23.25 ? 3 : 0) +
          (isHouseCleanOfMalefics(pl, w.rasiIdx, 1) && isHouseCleanOfMalefics(pl, w.rasiIdx, 7) && isHouseCleanOfMalefics(pl, w.rasiIdx, 8) ? 4 : 0);
        return s(b) - s(a) || a.startDecHr - b.startDecHr;
      });
      const nightPushkara = nightCandidates[0];
      if (nightPushkara && shanthiRows.length < 7) {
        const nAnga = evalAtMs((nightPushkara.startMs + nightPushkara.endMs) / 2, dow);
        const shanthiTithiOk = vivahaTithis.has(nAnga.tithiRaw);
        if (!nAnga.tamilDailyYoga.isMarana && !nAnga.hasSevereNityaYoga && shanthiTithiOk && shanthiStars.has(nAnga.nakIdx)) {
          const spanWindow = buildCeremonySpan(nightPushkara, 20.5, 23.75, 0.45, 0.45);
          shanthiRows.push(buildBaseEntry(nightPushkara, 'இரவு', 'Night', spanWindow, spanWindow, nAnga));
        }
      }
    }

    // 3. Grihapravesam (Page 120 Row 6: Valarpirai, exact stars/tithis/lagnas, no Guru/Shukra Asthamanam, 8-12 Suddhi prioritized)
    if (
      isValarpirai &&
      !isAgniDay &&
      !isAgniStartDay &&
      !isKariNaal &&
      !excludedSolarMonths.has(tamilDate.monthEn) &&
      dow !== 2 && dow !== 6 &&
      !tamilDailyYoga.isMarana &&
      !hasSevereNityaYoga &&
      grihaTithis.has(tithiRaw) &&
      grihaStars.has(nakIdx)
    ) {
      const pl = getDayPlanets();
      if (!pl.guruCombust && !pl.shukraCombust) {
        const ivs = getPushkara();
        const grihaCandidates = ivs.filter(
          (w) => w.startDecHr >= 3.75 && w.endDecHr <= tSunrise + 1.25 && grihaLagnas.has(w.rasiIdx) && (w.endDecHr <= tSunrise + 0.1 || isClearFromRahuYama(w, 0.2)),
        );
        grihaCandidates.sort((a, b) => {
          const sc = (w) => (isHouseCleanOfMalefics(pl, w.rasiIdx, 8) && isHouseCleanOfMalefics(pl, w.rasiIdx, 12) ? 4 : 0) + (w.isVargottama ? 2 : 0);
          return sc(b) - sc(a) || a.startDecHr - b.startDecHr;
        });
        const earlyPushkara = grihaCandidates[0];
        if (earlyPushkara) {
          const spanWindow = buildCeremonySpan(earlyPushkara, 3.75, tSunrise + 1.35, 0.35, 0.45);
          grihapravesamRows.push(buildBaseEntry(earlyPushkara, 'அதிகாலை', 'Early Morning', spanWindow, spanWindow));
        }
      }
    }

    // 4. Kumbabhishekam (Page 118 Row 1: exact 5 Tamil months, Valarpirai, exact 13 stars/tithis, no Guru/Shukra Asthamanam, Sthira+Ubhaya Lagnas)
    if (
      kumbhaMonths.has(tamilDate.monthEn) &&
      isValarpirai &&
      !isAgniDay &&
      !isAgniStartDay &&
      !isKariNaal &&
      [0, 1, 3, 4, 5].includes(dow) &&
      !tamilDailyYoga.isMarana &&
      !hasSevereNityaYoga &&
      kumbhaTithis.has(tithiRaw) &&
      kumbhaStars.has(nakIdx)
    ) {
      const pl = getDayPlanets();
      if (!pl.guruCombust && !pl.shukraCombust) {
        const ivs = getPushkara();
        const kumbhaCandidates = ivs.filter(
          (w) => w.startDecHr >= 6.5 && w.endDecHr <= 10.75 && kumbhaLagnas.has(w.rasiIdx) && isClearFromRahuYama(w, 0.2),
        );
        kumbhaCandidates.sort((a, b) => {
          const sc = (w) =>
            (kumbhaSthiraLagnas.has(w.rasiIdx) ? 5 : 2) +
            (isHouseCleanOfMalefics(pl, w.rasiIdx, 8) && isHouseCleanOfMalefics(pl, w.rasiIdx, 12) ? 3 : 0) +
            (w.isVargottama ? 2 : 0);
          return sc(b) - sc(a) || a.startDecHr - b.startDecHr;
        });
        const kumbhaWin = kumbhaCandidates[0];
        if (kumbhaWin) {
          const spanWindow = buildCeremonySpan(kumbhaWin, 6.25, 11.0, 0.45, 0.55);
          const entry = buildBaseEntry(kumbhaWin, 'காலை', 'Morning', spanWindow, spanWindow);
          if ((tamilDailyYoga.code === 'Amirtha' || kumbhaUttamaStars.has(nakIdx)) && kumbabhishekamRows.length < 4) {
            kumbabhishekamRows.push(entry);
          } else if (kumbhaFallbackRows.length < 3) {
            kumbhaFallbackRows.push(entry);
          }
        }
      }
    }

    // 5. Kaathu Kuthu (Page 119 Row 2: excludes Tue/Sat & Kari Naal, 8th Suddhi, avoids Tithi/Nakshatra change during window)
    if (!isKariNaal && [0, 1, 3, 4, 5].includes(dow) && !tamilDailyYoga.isMarana && !hasSevereNityaYoga && vivahaTithis.has(tithiRaw) && kathuKuthuStars.has(nakIdx)) {
      const ivs = getPushkara();
      const pl = getDayPlanets();
      const kkCandidates = ivs.filter((w) => {
        if (w.startDecHr < 7.0 || w.endDecHr > 12.0 || !isClearFromRahuYama(w, 0.25)) return false;
        const wStartAnga = evalAtMs(w.startMs, dow);
        const wEndAnga = evalAtMs(w.endMs, dow);
        return wStartAnga.tithiRaw === wEndAnga.tithiRaw && wStartAnga.nakIdx === wEndAnga.nakIdx;
      });
      kkCandidates.sort((a, b) => {
        const sc = (w) => (isHouseCleanOfMalefics(pl, w.rasiIdx, 8) ? 4 : 0) + (w.isVargottama ? 2 : 0);
        return sc(b) - sc(a) || a.startDecHr - b.startDecHr;
      });
      const mWin = kkCandidates[0];
      if (mWin && kathuKuthuRows.length < 6) {
        const spanWindow = buildCeremonySpan(mWin, 6.75, 12.25, 0.45, 0.45);
        kathuKuthuRows.push(buildBaseEntry(mWin, 'காலை', 'Morning', spanWindow, spanWindow));
      }
    }

    // 5b. New Vehicle / Puthu Vahanam (Page 119 Row 5: exact stars, Shashti/Ekadashi/Pournami tithis, exact 7 lagnas)
    if (!isKariNaal && [0, 1, 3, 4, 5].includes(dow) && !tamilDailyYoga.isMarana && !hasSevereNityaYoga && vehicleTithis.has(tithiRaw) && vehicleStars.has(nakIdx)) {
      const ivs = getPushkara();
      if (vehicleRows.length < 5) {
        const vehWin = ivs.find((w) => w.startDecHr >= Math.max(tSunrise + 0.4, 6.2) && w.endDecHr <= 11.25 && vehicleLagnas.has(w.rasiIdx) && isClearFromRahuYama(w, 0.2));
        if (vehWin) {
          const spanWindow = buildCeremonySpan(vehWin, Math.max(tSunrise + 0.25, 6.0), 11.5, 0.4, 0.5);
          vehicleRows.push(buildBaseEntry(vehWin, 'காலை', 'Morning', spanWindow, spanWindow));
        }
      }
    }

    // 6. Kadan Theerka / Debt Repayment (Page 120 Row 10 + Page 121: Sun/Tue/Sat, Chaturthi/Navami/Chaturdashi or exact stars, strict Mesha/Vrischika/Chara Lagnas)
    if (!tamilDailyYoga.isMarana && !hasSevereNityaYoga && [0, 2, 6].includes(dow)) {
      const ivs = getPushkara();
      const noonWin = ivs.find((w) => w.startDecHr >= 10.5 && w.endDecHr <= 15.0 && debtRepayLagnas.has(w.rasiIdx) && w.endDecHr > w.startDecHr && isClearFromRahuYama(w, 0.2));
      if (noonWin && debtRepayRows.length < 7) {
        const nAnga = evalAtMs((noonWin.startMs + noonWin.endMs) / 2, dow);
        if (!nAnga.tamilDailyYoga.isMarana && !nAnga.hasSevereNityaYoga && (debtRepayTithis.has(nAnga.tithiRaw) || debtRepayStars.has(nAnga.nakIdx))) {
          const spanWindow = buildCeremonySpan(noonWin, 10.5, 15.0, 0.35, 0.55);
          debtRepayRows.push(buildBaseEntry(noonWin, 'பகல்', 'Midday', spanWindow, spanWindow, nAnga));
        }
      }
    }

    // 7. Subha Delivery / Elective C-Section Muhurtham (Morning / Midday Clear Rishabha / Mithuna Priority)
    if (!tamilDailyYoga.isMarana && !hasSevereNityaYoga && !badTithiForGood && cSectionStars.has(nakIdx)) {
      const ivs = getPushkara();
      const delCandidates = ivs.filter(
        (w) => w.startDecHr >= Math.max(tSunrise + 0.75, 6.5) && w.endDecHr <= 11.75 && isClearFromRahuYama(w, 0.2) && [1, 2, 3, 4, 8, 11].includes(w.rasiIdx),
      );
      delCandidates.sort((a, b) => {
        const pScore = (w) => ((w.rasiIdx === 1 || w.rasiIdx === 2) ? 4 : 0) + (w.isVargottama ? 2 : 0) + (w.startDecHr >= 7.0 && w.endDecHr <= 11.0 ? 2 : 0);
        return pScore(b) - pScore(a) || a.startDecHr - b.startDecHr;
      });
      const delWin = delCandidates[0];
      if (delWin) {
        const spanWindow = buildCeremonySpan(delWin, Math.max(tSunrise + 0.5, 6.5), 11.75, 0.4, 0.45);
        deliveryRows.push(buildBaseEntry(delWin, 'காலை/பகல்', 'Morning', spanWindow, spanWindow));
      }
    }

    // 8. Mini Homam / Puja Lists
    if (!tamilDailyYoga.isMarana && !hasSevereNityaYoga && !badTithiForGood && dow !== 2 && dow !== 6) {
      if (ganapathiHomamDates.length < 10) ganapathiHomamDates.push(buildBaseEntry(null, '', '', '', ''));
      if ([0, 3, 4, 5].includes(dow) && sudarshanaHomamDates.length < 8) sudarshanaHomamDates.push(buildBaseEntry(null, '', '', '', ''));
    }
    if (!tamilDailyYoga.isMarana && !hasSevereNityaYoga && (tithiRaw === 5 || tithiRaw === 7 || tithiRaw === 10 || tithiRaw === 11 || tithiRaw === 15 || tithiRaw === 20 || tithiRaw === 22 || tithiRaw === 26 || dow === 0 || dow === 3 || dow === 5) && doshaPariharaDates.length < 11) {
      doshaPariharaDates.push(buildBaseEntry(null, '', '', '', ''));
    }
    if ((tithiRaw === 30 || tithiRaw === 23 || tithiRaw === 24 || tithiRaw === 28 || tithiRaw === 29 || nakIdx === 1 || nakIdx === 9) && thilaHomamDates.length < 9) {
      thilaHomamDates.push(buildBaseEntry(null, '', '', '', ''));
    }

    // 9. Monthly Festivals & Astronomical Observances
    if (tamilDate.day === 1) {
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: tamilDate.monthEn === 'Chithirai' ? 'தமிழ் புத்தாண்டு / சித்திரை மாதப் பிறப்பு' : `${tamilDate.monthTa} மாதப் பிறப்பு`,
        titleEn: tamilDate.monthEn === 'Chithirai' ? 'Tamil New Year / Chithirai Month Begins' : `${tamilDate.monthEn} Tamil Solar Month Begins`,
        descTa: `${tamilDate.monthTa} 1 (${d}-${m}-${y}) ${wd.fullTa} — சூரிய பகவான் ${RASHIS[monthMeta.index].tamil} ராசியில் பிரவேசிக்கும் புண்ணிய நாள்.`,
        descEn: `${tamilDate.monthEn} 1 (${d}-${m}-${y}, ${wd.fullEn}) — Sun enters sidereal ${RASHIS[monthMeta.index].name}.`,
      });
    }
    if (tamilDate.monthEn === 'Chithirai' && (tithiRaw === 3 || sunsetAnga.tithiRaw === 3)) {
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: 'அக்ஷய திருதியை',
        titleEn: 'Akshaya Tritiya',
        descTa: `சித்திரை ${tamilDate.day} (${d}-${m}-${y}) ${wd.fullTa} — அக்ஷய திருதியை. தான தர்மம், மங்களப் பொருட்கள் வாங்கச் சிறந்த சுப நாள்.`,
        descEn: `Chithirai ${tamilDate.day} (${d}-${m}-${y}, ${wd.fullEn}) — Akshaya Tritiya, sacred day for charity and auspicious beginnings.`,
      });
    }
    if (tithiRaw === 15) {
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: tamilDate.monthEn === 'Chithirai' ? 'சித்ரா பௌர்ணமி' : `${tamilDate.monthTa} பௌர்ணமி`,
        titleEn: tamilDate.monthEn === 'Chithirai' ? 'Chitra Pournami' : `${tamilDate.monthEn} Pournami`,
        descTa: `${tamilDate.monthTa} ${tamilDate.day} (${d}-${m}-${y}) ${wd.fullTa} — பௌர்ணமி வழிபாடு & சத்யநாராயண பூஜைக்கு உகந்த நாள்.`,
        descEn: `${tamilDate.monthEn} ${tamilDate.day} (${d}-${m}-${y}, ${wd.fullEn}) — Full Moon (Pournami) worship day.`,
      });
    }
    if (tithiRaw === 30) {
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: 'அமாவாசை (பித்ரு தர்ப்பணம்)',
        titleEn: 'Amavasya (Pitru Tarpanam)',
        descTa: `${tamilDate.monthTa} ${tamilDate.day} (${d}-${m}-${y}) ${wd.fullTa} — முன்னோர் வழிபாடு & திலஹோமத்திற்குரிய நாள்.`,
        descEn: `${tamilDate.monthEn} ${tamilDate.day} (${d}-${m}-${y}, ${wd.fullEn}) — New Moon day for ancestral rituals.`,
      });
    }
    if (sunsetAnga.tithiRaw === 13 || sunsetAnga.tithiRaw === 28) {
      const isShuklaPradosham = sunsetAnga.tithiRaw === 13;
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: isShuklaPradosham ? 'சுக்ல பிரதோஷம்' : 'கிருஷ்ண பிரதோஷம்',
        titleEn: isShuklaPradosham ? 'Shukla Pradosham' : 'Krishna Pradosham',
        descTa: `${tamilDate.monthTa} ${tamilDate.day} (${d}-${m}-${y}) ${wd.fullTa} — மாலை பிரதோஷ சிவ வழிபாடு.`,
        descEn: `${tamilDate.monthEn} ${tamilDate.day} (${d}-${m}-${y}, ${wd.fullEn}) — Evening Pradosham Shiva worship.`,
      });
    }
    if (tithiRaw === 11 || tithiRaw === 26) {
      const isShuklaEka = tithiRaw === 11;
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: isShuklaEka ? 'சுக்ல ஏகாதசி விரதம்' : 'கிருஷ்ண ஏகாதசி விரதம்',
        titleEn: isShuklaEka ? 'Shukla Ekadashi Vrat' : 'Krishna Ekadashi Vrat',
        descTa: `${tamilDate.monthTa} ${tamilDate.day} (${d}-${m}-${y}) ${wd.fullTa} — பெருமாள் வழிபாடு மற்றும் ஏகாதசி உபவாச நாள்.`,
        descEn: `${tamilDate.monthEn} ${tamilDate.day} (${d}-${m}-${y}, ${wd.fullEn}) — Sacred Ekadashi fasting and Vishnu worship day.`,
      });
    }
    if (nightEval.tithiRaw === 19) {
      observances.push({
        tamilDateStr: `${tamilDate.monthTa} ${tamilDate.day}`,
        gregDateStr: `${d}-${m}-${y}`,
        weekdayTa: wd.fullTa,
        weekdayEn: wd.fullEn,
        titleTa: 'சங்கடஹர சதுர்த்தி',
        titleEn: 'Sankatahara Chaturthi',
        descTa: `${tamilDate.monthTa} ${tamilDate.day} (${d}-${m}-${y}) ${wd.fullTa} — இரவு சந்திர தரிசனம் & விநாயகர் வழிபாடு.`,
        descEn: `${tamilDate.monthEn} ${tamilDate.day} (${d}-${m}-${y}, ${wd.fullEn}) — Ganesha Sankatahara Chaturthi worship.`,
      });
    }
  }

  if (kumbabhishekamRows.length === 0 && kumbhaFallbackRows.length > 0) {
    kumbabhishekamRows.push(...kumbhaFallbackRows);
  }

  // Compute Monthly Planetary Positions (at Day 1 Sunrise) & Suryodaya-to-Suryodaya In-Month Rasi Transits
  const firstMd = monthDays[0];
  const lastMd = monthDays[monthDays.length - 1];

  const basePlanets = firstMd ? getPlanetsAtMs(firstMd.sunriseUtcMs) : {};
  const transits = [];
  const planetLabels = [
    { key: 'sunR', en: 'Sun', ta: 'சூரி' },
    { key: 'marR', en: 'Mars', ta: 'செவ்' },
    { key: 'merR', en: 'Mercury', ta: 'புத' },
    { key: 'venR', en: 'Venus', ta: 'சுக்' },
    { key: 'jupR', en: 'Jupiter', ta: 'குரு' },
    { key: 'satR', en: 'Saturn', ta: 'சனி' },
  ];

  // Scan each Tamil Hindu day from sunriseUtcMs to nextSunriseUtcMs
  for (let i = 0; i < monthDays.length; i++) {
    const md = monthDays[i];
    const startP = i === 0 ? getPlanetsAtMs(md.sunriseUtcMs - 86400000) : getPlanetsAtMs(md.sunriseUtcMs);
    const endP = getPlanetsAtMs(md.nextSunriseUtcMs);
    for (const pl of planetLabels) {
      // On day 0, record Sun Sankranti (ingress into the Tamil solar month's sign) + any day-0 transit
      const checkSolarDay0 = i === 0 && pl.key === 'sunR' && startP[pl.key] !== basePlanets[pl.key];
      if (checkSolarDay0) {
        const newRasi = basePlanets[pl.key];
        transits.push({
          tamilDay: md.tamilDate.day,
          isoDate: md.isoDate,
          planetEn: pl.en,
          planetTa: pl.ta,
          rasiIdx: newRasi,
          rasiShortTa: RASI_SHORT_TA[newRasi],
          rasiEn: RASHIS[newRasi].name,
          labelTa: `${md.tamilDate.day}-${RASI_SHORT_TA[newRasi]}-${pl.ta}`,
          labelEn: `${md.tamilDate.day} • ${pl.en} → ${RASHIS[newRasi].name}`,
        });
      }
      if (pl.key === 'sunR' && i > 0) continue; // Next solar ingress belongs to Day 1 of the following Tamil month
      if (endP[pl.key] !== (i === 0 ? basePlanets[pl.key] : startP[pl.key])) {
        const newRasi = endP[pl.key];
        transits.push({
          tamilDay: md.tamilDate.day,
          isoDate: md.isoDate,
          planetEn: pl.en,
          planetTa: pl.ta,
          rasiIdx: newRasi,
          rasiShortTa: RASI_SHORT_TA[newRasi],
          rasiEn: RASHIS[newRasi].name,
          labelTa: `${md.tamilDate.day}-${RASI_SHORT_TA[newRasi]}-${pl.ta}`,
          labelEn: `${md.tamilDate.day} • ${pl.en} → ${RASHIS[newRasi].name}`,
        });
      }
    }
  }

  // Vastu date inside this Tamil month
  const vastuDayMatch = monthMeta.vastuDay
    ? monthDays.find((md) => md.tamilDate.day === monthMeta.vastuDay)
    : null;
  const vastuInfo = vastuDayMatch
    ? {
        tamilDay: vastuDayMatch.tamilDate.day,
        tamilMonthTa: vastuDayMatch.tamilDate.monthTa,
        tamilMonthEn: vastuDayMatch.tamilDate.monthEn,
        gregorianDDMMYYYY: `${vastuDayMatch.d}-${vastuDayMatch.m}-${vastuDayMatch.y}`,
        weekdayTa: WEEKDAYS_SHORT[new Date(Date.UTC(vastuDayMatch.y, vastuDayMatch.m - 1, vastuDayMatch.d)).getUTCDay()].fullTa,
        weekdayEn: WEEKDAYS_SHORT[new Date(Date.UTC(vastuDayMatch.y, vastuDayMatch.m - 1, vastuDayMatch.d)).getUTCDay()].fullEn,
        timeEn: `${monthMeta.vastuStartEn} – ${monthMeta.vastuEndEn}`,
        timeTa: `${monthMeta.vastuStartTa} – ${monthMeta.vastuEndTa}`,
      }
    : null;

  return {
    config: {
      reckoning,
      method: reckoning === 'vakya' ? 'Tamil Ephemeris (Vakya) • Pushkara Navamsam' : 'Thirukanitha (Drik) • Pushkara Navamsam',
      ayanamsa: reckoning === 'vakya' ? 'Tamil Vakya Panchangam' : 'Lahiri / Chitrapaksha',
      zodiac: 'Sidereal / Nirayana',
      year,
      tamilMonthIndex,
      tamilMonthEn: monthMeta.en,
      tamilMonthTa: monthMeta.ta,
      fromDate: firstMd?.isoDate || null,
      toDate: lastMd?.isoDate || null,
      totalDays: monthDays.length,
      elapsedMs: Date.now() - startedAt,
    },
    location,
    agniNakshatram: {
      activeInMonth: agniActiveInMonth,
      ...agni,
    },
    vastuInfo,
    tables: {
      marriage: marriageRows,
      shanthi: shanthiRows,
      grihapravesam: grihapravesamRows,
      kumbabhishekam: kumbabhishekamRows,
      kathuKuthu: kathuKuthuRows,
      vehicle: vehicleRows,
      debtRepay: debtRepayRows,
      delivery: deliveryRows,
      ganapathiHomam: ganapathiHomamDates,
      sudarshanaHomam: sudarshanaHomamDates,
      doshaParihara: doshaPariharaDates,
      thilaHomam: thilaHomamDates,
    },
    observances: observances.slice(0, 10),
    gochara: {
      initialPositions: {
        Sun: basePlanets.sunR,
        Mars: basePlanets.marR,
        Mercury: basePlanets.merR,
        Jupiter: basePlanets.jupR,
        Venus: basePlanets.venR,
        Saturn: basePlanets.satR,
        Rahu: basePlanets.rahuR,
        Ketu: basePlanets.ketuR,
      },
      transits,
    },
  };
}

module.exports = {
  TAMIL_MONTHS,
  generatePanchangamMuhurthamSheet,
  computePushkaraIntervalsInRange,
  computeAgniNakshatramForYear,
};
