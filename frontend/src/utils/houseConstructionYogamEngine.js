/**
 * Vedic House Construction Yogam (வீடு கட்டும் யோகம் / Griha & Bhoomi Yogam)
 * & Real Astronomical Stage-Wise Construction Timing Engine.
 *
 * Uses Thirukanitha (Lahiri Ayanamsha), D1 + D4 Chaturthamsa, Ashtakavarga SAV,
 * Vimshottari Dasha/Bhukti, Live Gocharam, Owner Tara/Chandrabalam, and
 * astronomy-engine ephemeris (Sun, Moon, Jupiter, Venus combustion check).
 */
import * as Astronomy from 'astronomy-engine';
import { RASHIS, NAKSHATRAS, getAstronomicalSunriseSunset, getVargaSign } from './thirukanithaEngine.js';
import { computeTaraBalam, computeChandrabalam } from './taraChandrabalam.js';

const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter',
];

const PLANET_NAMES = {
  sun: { en: 'Sun', ta: 'சூரியன்' },
  moon: { en: 'Moon', ta: 'சந்திரன்' },
  mars: { en: 'Mars', ta: 'செவ்வாய்' },
  mercury: { en: 'Mercury', ta: 'புதன்' },
  jupiter: { en: 'Jupiter', ta: 'குரு' },
  venus: { en: 'Venus', ta: 'சுக்கிரன்' },
  saturn: { en: 'Saturn', ta: 'சனி' },
  rahu: { en: 'Rahu', ta: 'ராகு' },
  ketu: { en: 'Ketu', ta: 'கேது' },
};

const TITHI_NAMES = [
  { en: 'Pratipada', ta: 'பிரதமை' },
  { en: 'Dwitiya', ta: 'துவிதியை' },
  { en: 'Tritiya', ta: 'திருதியை' },
  { en: 'Chaturthi', ta: 'சதுர்த்தி' },
  { en: 'Panchami', ta: 'பஞ்சமி' },
  { en: 'Shashthi', ta: 'சஷ்டி' },
  { en: 'Saptami', ta: 'சப்தமி' },
  { en: 'Ashtami', ta: 'அஷ்டமி' },
  { en: 'Navami', ta: 'நவமி' },
  { en: 'Dashami', ta: 'தசமி' },
  { en: 'Ekadashi', ta: 'ஏகாதசி' },
  { en: 'Dwadashi', ta: 'துவாதசி' },
  { en: 'Trayodashi', ta: 'திரயோதசி' },
  { en: 'Chaturdashi', ta: 'சதுர்தசி' },
  { en: 'Pournami', ta: 'பௌர்ணமி' },
];

// 12 Tamil Solar Months (index = Sun's sidereal Rasi 0=Mesha/Chithirai .. 11=Meena/Panguni)
export const TAMIL_CONSTRUCTION_MONTHS = [
  { rasi: 0, en: 'Chithirai', ta: 'சித்திரை', gregEn: 'Apr–May', status: 'best', headEn: 'West', headTa: 'மேற்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Peak solar energy — excellent for Bhoomi Puja, foundation & Vasakal.', noteTa: 'பூமி பூஜை, அடிக்கல் & வாசக்கால் வைக்க மிகவும் உகந்தது.' },
  { rasi: 1, en: 'Vaikasi', ta: 'வைகாசி', gregEn: 'May–Jun', status: 'best', headEn: 'North', headTa: 'வடக்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Highly auspicious for starting new house construction & Griha Pravesam.', noteTa: 'புது வீடு கட்டத் தொடங்க & கிரகப்பிரவேசத்திற்கு உத்தம மாதம்.' },
  { rasi: 2, en: 'Aani', ta: 'ஆனி', gregEn: 'Jun–Jul', status: 'moderate', headEn: 'North', headTa: 'வடக்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Permitted for ongoing structural work; avoid major Griha Pravesam if possible.', noteTa: 'தொடர் கட்டுமானப் பணிகளுக்கு ஏற்றது; பெரிய கிரகப்பிரவேசம் தவிர்ப்பது நலம்.' },
  { rasi: 3, en: 'Aadi', ta: 'ஆடி', gregEn: 'Jul–Aug', status: 'avoid', headEn: 'North', headTa: 'வடக்கு', digEn: 'Pause Fresh Starts', digTa: 'புதிய தொடக்கம் தவிர்க்கவும்', noteEn: 'Avoid Bhoomi Puja & Griha Pravesam (Dakshinayana start; only well/compound maintenance).', noteTa: 'தட்சிணாயனத் தொடக்கம் — புது வீடு அடிக்கல் & கிரகப்பிரவேசம் தவிர்க்கவும்.' },
  { rasi: 4, en: 'Aavani', ta: 'ஆவணி', gregEn: 'Aug–Sep', status: 'best', headEn: 'East', headTa: 'கிழக்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Prime month for Bhoomi Puja, Vasakal & Griha Pravesam.', noteTa: 'பூமி பூஜை, வாசக்கால் & கிரகப்பிரவேசத்திற்கு மிகச் சிறந்த மாதம்.' },
  { rasi: 5, en: 'Purattasi', ta: 'புரட்டாசி', gregEn: 'Sep–Oct', status: 'avoid', headEn: 'East', headTa: 'கிழக்கு', digEn: 'Pause Fresh Starts', digTa: 'புதிய தொடக்கம் தவிர்க்கவும்', noteEn: 'Avoid starting fresh house construction or Griha Pravesam (Mahalaya / spiritual month).', noteTa: 'மகாளய / வழிபாட்டு மாதம் — புது அடிக்கல் & கிரகப்பிரவேசம் தவிர்க்கவும்.' },
  { rasi: 6, en: 'Aippasi', ta: 'ஐப்பசி', gregEn: 'Oct–Nov', status: 'best', headEn: 'East', headTa: 'கிழக்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Favorable for foundation, roofing slab casting & commercial buildings.', noteTa: 'அடிக்கல், மேல்தளம் போட & வணிகக் கட்டிடங்களுக்குச் சாதகம்.' },
  { rasi: 7, en: 'Karthigai', ta: 'கார்த்திகை', gregEn: 'Nov–Dec', status: 'best', headEn: 'South', headTa: 'தெற்கு', digEn: 'North-East / South-East', digTa: 'வடகிழக்கு / தென்கிழக்கு', noteEn: 'Very auspicious for Bhoomi Puja, Vasakal & Griha Pravesam.', noteTa: 'பூமி பூஜை, தலைவாசல் & கிரகப்பிரவேசத்திற்கு மிகவும் சுபம்.' },
  { rasi: 8, en: 'Margazhi', ta: 'மார்கழி', gregEn: 'Dec–Jan', status: 'avoid', headEn: 'South', headTa: 'தெற்கு', digEn: 'Pause Fresh Starts', digTa: 'புதிய தொடக்கம் தவிர்க்கவும்', noteEn: 'Shunya / devotional month — strictly avoid Bhoomi Puja & Griha Pravesam.', noteTa: 'சூன்ய / பஜனை மாதம் — பூமி பூஜை & கிரகப்பிரவேசம் கண்டிப்பாக தவிர்க்கவும்.' },
  { rasi: 9, en: 'Thai', ta: 'தை', gregEn: 'Jan–Feb', status: 'best', headEn: 'South', headTa: 'தெற்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Uttarayana peak — supreme month for all construction & Griha Pravesam.', noteTa: 'உத்தராயண புண்ணிய காலம் — அனைத்து கட்டிட & கிரகப்பிரவேசப் பணிகளுக்கும் உத்தமம்.' },
  { rasi: 10, en: 'Masi', ta: 'மாசி', gregEn: 'Feb–Mar', status: 'best', headEn: 'West', headTa: 'மேற்கு', digEn: 'North-East (NE)', digTa: 'வடகிழக்கு (ஈசான்யம்)', noteEn: 'Excellent for Griha Pravesam, home expansion & Vasakal placement.', noteTa: 'கிரகப்பிரவேசம், வாசக்கால் & வீடு விரிவாக்கத்திற்கு மிகச் சிறந்தது.' },
  { rasi: 11, en: 'Panguni', ta: 'பங்குனி', gregEn: 'Mar–Apr', status: 'avoid', headEn: 'West', headTa: 'மேற்கு', digEn: 'Plan & Finish Only', digTa: 'திட்டமிடல் & நிறைவு மட்டும்', noteEn: 'Solar year-end — avoid fresh Bhoomi Puja; finish interiors & plan for Chithirai.', noteTa: 'ஆண்டு இறுதி மாதம் — புதிய அடிக்கல் தவிர்த்து சித்திரையில் தொடங்குவது சிறந்தது.' },
];

const RAHU_SLOT_BY_DAY = [7, 1, 6, 4, 5, 3, 2];

function norm360(x) {
  let r = x % 360;
  if (r < 0) r += 360;
  return r;
}

function angularDiff(a, b) {
  let d = Math.abs(norm360(a) - norm360(b));
  if (d > 180) d = 360 - d;
  return d;
}

function formatHour12(hDec) {
  const hNorm = ((hDec % 24) + 24) % 24;
  let hh = Math.floor(hNorm);
  const mm = Math.round((hNorm - hh) * 60);
  if (mm === 60) hh = (hh + 1) % 24;
  const finalM = mm === 60 ? 0 : mm;
  const ampm = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 || 12;
  return `${String(h12).padStart(2, '0')}:${String(finalM).padStart(2, '0')} ${ampm}`;
}

function dignityScore(p) {
  if (!p) return 56;
  const k = String(p.dignityKey || '').toLowerCase();
  if (k === 'utcha' || k === 'exalted') return 95;
  if (k === 'moolatrikona' || k === 'aatchi' || k === 'own') return 86;
  if (k === 'natpu' || k === 'friend') return 74;
  if (k === 'samam' || k === 'neutral') return 58;
  if (k === 'pagai' || k === 'enemy') return 42;
  if (k === 'neecha' || k === 'neecham' || k === 'debilitated') return 28;
  return 60;
}

function ensureD4Boxes(existingBoxes, planets) {
  if (Array.isArray(existingBoxes) && existingBoxes.some((b) => (b?.occupants || []).length > 0)) {
    return existingBoxes;
  }
  const boxes = Array.from({ length: 12 }, (_, rasi) => ({ rasi, occupants: [] }));
  (planets || []).forEach((p) => {
    if (!p || typeof p.longitude !== 'number') return;
    const r = getVargaSign(p.longitude, 4);
    if (boxes[r]) {
      boxes[r].occupants.push({ id: p.id, isLagna: p.id === 'lagna' || Boolean(p.isLagna) });
    }
  });
  return boxes;
}

/**
 * Compute real astronomical Sun, Moon, Jupiter & Venus sidereal positions at 08:00 AM IST for a given day.
 */
function computeDailyConstructionSky(dateObj, utcOffset = 5.5) {
  const Y = dateObj.getFullYear();
  const M = dateObj.getMonth() + 1;
  const D = dateObj.getDate();
  const UT = 8.0 - utcOffset;
  const utcDate = new Date(Date.UTC(Y, M - 1, D, 0, 0, 0) + UT * 3600000);
  const astroTime = Astronomy.MakeTime(utcDate);
  const T = astroTime.tt / 36525.0;
  const tilt = Astronomy.e_tilt(astroTime);
  const ayanamsha = 23.857092 + (5029.0966 * T + 1.11161 * T * T) / 3600.0 + tilt.dpsi / 3600.0;

  const sunSid = norm360(Astronomy.SunPosition(astroTime).elon - ayanamsha);
  const moonSid = norm360(Astronomy.EclipticGeoMoon(astroTime).lon - ayanamsha);
  const jupSid = norm360(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Jupiter, astroTime, true)).elon - ayanamsha);
  const venSid = norm360(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Venus, astroTime, true)).elon - ayanamsha);

  const sunRasi = Math.floor(sunSid / 30) % 12;
  const moonRasi = Math.floor(moonSid / 30) % 12;
  const moonNakIdx = Math.floor(moonSid / (360 / 27)) % 27;

  const phase = norm360(moonSid - sunSid);
  const tithiNum = Math.floor(phase / 12) + 1; // 1..30
  const isShukla = tithiNum <= 15;
  const tithiInPaksha = isShukla ? tithiNum : tithiNum - 15; // 1..15
  const isAmavasya = tithiNum === 30;
  const isPournami = tithiNum === 15;
  const tithiNameObj = isAmavasya
    ? { en: 'Amavasya', ta: 'அமாவாசை' }
    : TITHI_NAMES[(tithiInPaksha - 1) % 15];
  const pakshaEn = isAmavasya ? '' : (isShukla ? 'Shukla ' : 'Krishna ');
  const pakshaTa = isAmavasya ? '' : (isShukla ? 'வளர்பிறை ' : 'தேய்பிறை ');

  const isGuruCombust = angularDiff(jupSid, sunSid) < 11;
  const isShukraCombust = angularDiff(venSid, sunSid) < 9;

  return {
    sunRasi,
    moonRasi,
    moonNakIdx,
    tithiNum,
    tithiInPaksha,
    isShukla,
    isAmavasya,
    isPournami,
    tithiEn: `${pakshaEn}${tithiNameObj.en}`,
    tithiTa: `${pakshaTa}${tithiNameObj.ta}`,
    isGuruCombust,
    isShukraCombust,
  };
}

/**
 * 1. Compute complete House Construction Yogam (வீடு கட்டும் யோகம்) from Owner's Horoscope.
 */
export function computeHouseConstructionYogam(horoscope, birthData = {}) {
  if (!horoscope) return null;

  const summary = horoscope.summary || {};
  const planets = horoscope.planets || [];
  const byId = {};
  planets.forEach((p) => {
    if (p?.id) byId[p.id] = p;
  });

  const lagnaRasi = summary.lagnaRasi ?? byId.lagna?.rasi ?? 0;
  const moonRasi = summary.moonRasi ?? byId.moon?.rasi ?? 0;
  const houseRasi = (h) => (lagnaRasi + h - 1) % 12;
  const houseLord = (h) => SIGN_LORDS[houseRasi(h)];
  const houseOfRasi = (r) => ((r - lagnaRasi + 12) % 12) + 1;

  const savArray =
    horoscope.ashtakavarga?.savPoints ||
    horoscope.ashtakavarga?.sav ||
    horoscope.ashtakavarga?.sarvashtakavarga ||
    horoscope.ashtakavarga?.totals ||
    [];
  const getSav = (rasiIdx) => {
    const n = Number(savArray[rasiIdx]);
    return Number.isFinite(n) && n > 0 ? n : 28;
  };

  // Core 4H (Griha / Home) + Supporting Houses (2H, 6H, 9H, 11H, 12H)
  const h4Rasi = houseRasi(4);
  const h4Lord = SIGN_LORDS[h4Rasi];
  const h4LordPlanet = byId[h4Lord];
  const h4LordHouse = h4LordPlanet ? houseOfRasi(h4LordPlanet.rasi) : 1;
  const h4Occupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === h4Rasi);
  const h4Bindus = getSav(h4Rasi);
  const h4Benefics = h4Occupants.filter((p) => ['jupiter', 'venus', 'mercury', 'moon'].includes(p.id));
  const h4Malefics = h4Occupants.filter((p) => ['saturn', 'rahu', 'ketu', 'mars'].includes(p.id));
  const h4LordInDusthana = [6, 8, 12].includes(h4LordHouse);
  const h4LordDig = dignityScore(h4LordPlanet);

  const h6Bindus = getSav(houseRasi(6));
  const h11Bindus = getSav(houseRasi(11));
  const h12Bindus = getSav(houseRasi(12));

  const l2 = houseLord(2);
  const l9 = houseLord(9);
  const l11 = houseLord(11);

  // Karakas: Mars (Bhoomi/Construction), Venus (Luxury Home/Comfort), Saturn (Bricks/Structure), Jupiter (Grace)
  const marsDig = dignityScore(byId.mars);
  const marsHouse = byId.mars ? houseOfRasi(byId.mars.rasi) : 1;
  const marsStrength = Math.min(98, Math.max(25, marsDig + ([1, 4, 10, 11].includes(marsHouse) ? 8 : [6, 8, 12].includes(marsHouse) ? -10 : 0)));
  const marsWithRahu = Boolean(byId.mars && byId.rahu && byId.mars.rasi === byId.rahu.rasi);

  const venusDig = dignityScore(byId.venus);
  const venusHouse = byId.venus ? houseOfRasi(byId.venus.rasi) : 1;
  const venusStrength = Math.min(98, Math.max(28, venusDig + ([1, 2, 4, 5, 9, 11].includes(venusHouse) ? 8 : [6, 8, 12].includes(venusHouse) ? -8 : 0)));

  const satDig = dignityScore(byId.saturn);
  const jupDig = dignityScore(byId.jupiter);

  // D4 Chaturthamsa (Dedicated House & Fixed-Assets Divisional Chart)
  const d4Boxes = ensureD4Boxes(horoscope.charts?.D4, planets);
  let d4LagnaRasi = lagnaRasi;
  const d4PlanetRasi = {};
  const d4OccByRasi = {};
  d4Boxes.forEach((box) => {
    const occList = [];
    (box.occupants || []).forEach((occ) => {
      const pid = typeof occ === 'string' ? occ : occ.id;
      if (!pid) return;
      if (pid === 'lagna') d4LagnaRasi = box.rasi;
      else {
        d4PlanetRasi[pid] = box.rasi;
        occList.push(pid);
      }
    });
    d4OccByRasi[box.rasi] = occList;
  });
  const d4H4Rasi = (d4LagnaRasi + 3) % 12;
  const d4H4Lord = SIGN_LORDS[d4H4Rasi];
  const d4H4Occ = (d4OccByRasi[d4H4Rasi] || []).filter((id) => id !== 'mandi');
  const d4L4Rasi = d4PlanetRasi[d4H4Lord];
  const d4L4House = typeof d4L4Rasi === 'number' ? (((d4L4Rasi - d4LagnaRasi + 12) % 12) + 1) : 1;
  const d4L4CoPlanets = typeof d4L4Rasi === 'number'
    ? (d4OccByRasi[d4L4Rasi] || []).filter((id) => id !== d4H4Lord && id !== 'mandi')
    : [];
  const d4L4WithMalefic = d4L4CoPlanets.some((id) => ['rahu', 'ketu', 'saturn', 'mars'].includes(id));
  const d4H4HasMalefic = d4H4Occ.some((id) => ['rahu', 'ketu', 'saturn', 'mars'].includes(id));
  const d4L4InDusthana = [6, 8, 12].includes(d4L4House);

  const d4Score = Math.min(97, Math.max(30, Math.round(
    dignityScore(byId[d4H4Lord]) * 0.50 +
    ([1, 2, 4, 5, 9, 10, 11].includes(d4L4House) ? 35 : 18) +
    (d4H4Occ.some((id) => ['jupiter', 'venus', 'moon', 'mercury'].includes(id)) ? 10 : 0) -
    (d4L4InDusthana ? 12 : 0) -
    (d4L4WithMalefic ? 8 : 0) -
    (d4H4HasMalefic ? 8 : 0)
  )));

  const h4Strength = Math.min(98, Math.max(26, Math.round(
    h4LordDig * 0.45 +
    (h4Bindus / 35) * 38 +
    (h4Benefics.length > 0 ? 10 : 0) +
    ([1, 2, 4, 5, 9, 10, 11].includes(h4LordHouse) ? 8 : 0) -
    (h4LordInDusthana ? 14 : 0) -
    (h4Malefics.some((p) => ['rahu', 'ketu', 'saturn'].includes(p.id)) ? 8 : 0)
  )));

  // Overall House Construction Yogam Score (0-100%)
  const yogamScore = Math.min(97, Math.max(32, Math.round(
    h4Strength * 0.34 +
    d4Score * 0.24 +
    marsStrength * 0.18 +
    venusStrength * 0.14 +
    (h11Bindus / 35) * 10
  )));

  // Verdict Classification
  let verdictTier = 'good';
  let verdictEn = 'Strong Own-House Construction Yogam';
  let verdictTa = 'வலுவான சொந்த வீடு கட்டும் யோகம் உள்ளது';
  if (yogamScore >= 78 && h11Bindus >= 29 && marsStrength >= 68) {
    verdictTier = 'excellent';
    verdictEn = 'Uttama Griha & Multiple-Property Yogam';
    verdictTa = 'உத்தம சொந்த வீடு & பல சொத்து சேர்க்கை யோகம்';
  } else if (yogamScore >= 68) {
    verdictTier = 'good';
    verdictEn = 'Strong Own-House Construction Yogam';
    verdictTa = 'நல்ல சொந்த வீடு கட்டும் யோகம் உள்ளது';
  } else if (yogamScore >= 54) {
    verdictTier = 'moderate';
    verdictEn = 'Moderate Yogam — Ready-Built Flat / Phased Build Advisable';
    verdictTa = 'மிதமான யோகம் — கட்டிய வீடு / திட்டமிட்ட கட்டுமானம் சிறந்தது';
  } else {
    verdictTier = 'caution';
    verdictEn = 'Delayed House Yogam — Joint / Spouse-Name Ownership Recommended';
    verdictTa = 'தாமதமான வீட்டு யோகம் — குடும்ப / துணைவர் பெயரில் பதிவு சிறந்தது';
  }

  // 3 Acquisition Modes (Self-Construct vs Ready-Built vs Joint/Spouse Name) with + & -
  const selfConstructScore = Math.min(97, Math.max(30, Math.round(
    marsStrength * 0.36 + h4Strength * 0.32 + d4Score * 0.22 + satDig * 0.10 - (marsWithRahu ? 12 : 0) - (h4LordInDusthana ? 10 : 0)
  )));
  const readyFlatScore = Math.min(96, Math.max(42, Math.round(
    venusStrength * 0.34 + h4Strength * 0.28 + jupDig * 0.20 + (h11Bindus / 35) * 18
  )));
  const jointOwnershipScore = Math.min(95, Math.max(45, Math.round(
    (h4LordInDusthana || d4L4InDusthana || h4Malefics.length > 0 ? 84 : 66) + (d4L4WithMalefic ? 6 : 0) - (yogamScore >= 80 ? 12 : 0)
  )));

  const buildModes = [
    {
      id: 'self_construct',
      score: selfConstructScore,
      titleEn: 'Buy Plot & Self-Construct House',
      titleTa: 'மனை வாங்கி சொந்தமாக வீடு கட்டுதல்',
      posEn: selfConstructScore >= 70
        ? `Strong Mars (${marsStrength}%) + 4H (${h4Strength}%) & D4 (${d4Score}%) favor purchasing land and constructing your custom Vastu home.`
        : `Phased self-construction works if supervised closely with a fixed-price contract.`,
      posTa: selfConstructScore >= 70
        ? `வலுவான செவ்வாய் (${marsStrength}%), 4H (${h4Strength}%) & D4 (${d4Score}%) மனை வாங்கி சொந்தமாக வீடு கட்ட மிகச் சாதகம்.`
        : `உறுதியான ஒப்பந்தம் & நேரடி மேற்பார்வையுடன் கட்டம் கட்டமாகக் கட்டலாம்.`,
      negEn: selfConstructScore < 65
        ? `Weaker Mars/4H or affliction increases risk of contractor delays, material cost overruns, and mid-build stoppages.`
        : `Self-building demands 10–14 months of active supervision and a 15% contingency buffer above estimates.`,
      negTa: selfConstructScore < 65
        ? `செவ்வாய்/4-ம் வீட்டு அழுத்தம் ஒப்பந்ததாரர் தாமதம், செலவு அதிகரிப்பு & கட்டுமானத் தடையைத் தரலாம்.`
        : `10–14 மாத நேரடி கண்காணிப்பு & மதிப்பீட்டை விட 15% கூடுதல் அவசர நிதி அவசியம்.`,
    },
    {
      id: 'ready_built',
      score: readyFlatScore,
      titleEn: 'Buy Ready-to-Move House / Flat',
      titleTa: 'கட்டிய புது வீடு / அடுக்குமாடி வாங்குதல்',
      posEn: `Venus (${venusStrength}%) & Jupiter (${jupDig}%) support stress-free purchase of a completed Vastu-verified house or apartment.`,
      posTa: `சுக்கிரன் (${venusStrength}%) & குரு (${jupDig}%) சிரமமில்லாமல் வாஸ்து சரிபார்க்கப்பட்ட கட்டிய வீடு/பிளாட் வாங்கச் சாதகம்.`,
      negEn: `Verify UDS land share, RERA/CMDA/DTCP approval, and pre-existing room Vastu before paying advance.`,
      negTa: `முன்பணம் தரும் முன் UDS நிலப் பங்கு, அரசு அங்கீகாரம் & அறைகளின் வாஸ்து அமைப்பைச் சரிபார்க்கவும்.`,
    },
    {
      id: 'joint_spouse',
      score: jointOwnershipScore,
      titleEn: 'Joint / Spouse-Name Ownership',
      titleTa: 'கூட்டுப் பதிவு / வாழ்க்கைத் துணைவர் பெயரில் வீடு',
      posEn: h4LordInDusthana || d4L4InDusthana || d4L4WithMalefic
        ? `4H/D4 shows Dusthana or malefic drag — co-owning or registering with a spouse/family member having stronger 4H smooths loan approval & peace.`
        : `Joint registration adds stamp-duty/tax benefits and combines both partners' Griha Yogam.`,
      posTa: h4LordInDusthana || d4L4InDusthana || d4L4WithMalefic
        ? `4-ம் வீடு/D4 அழுத்தம் உள்ளதால் வலுவான 4-ம் வீடு கொண்ட துணைவர்/குடும்ப உறுப்பினர் பெயரில் கூட்டுப் பதிவு செய்வது மிகச் சிறந்தது.`
        : `கூட்டுப் பதிவு வரிச் சலுகை & இருவரின் வீட்டு யோக பலத்தையும் சேர்த்துத் தரும்.`,
      negEn: `Ensure clear legal succession & check the co-owner's 4th House and Dasha before signing sale deed.`,
      negTa: `பத்திரப்பதிவுக்கு முன் கூட்டு உரிமையாளரின் 4-ம் வீட்டு பலம் & தசா காலத்தையும் சரிபார்ப்பது நலம்.`,
    },
  ].sort((a, b) => b.score - a.score);

  // Positive Yogas (+) & Negative Obstacles/Doshas (-)
  const yogas = [];
  if (byId[h4Lord] && byId[l11] && (byId[h4Lord].rasi === byId[l11].rasi || h4LordHouse === 11 || houseOfRasi(byId[l11].rasi) === 4)) {
    yogas.push({
      titleEn: 'Bhoomi–Labha Griha Yoga (4L–11L)',
      titleTa: 'பூமி–லாப கிரக யோகம் (4L–11L)',
      descEn: `4th Lord (${PLANET_NAMES[h4Lord]?.en}) connects with 11th Gains Lord (${PLANET_NAMES[l11]?.en}) — strong fulfillment of own-house dreams & rising property value.`,
      descTa: `4-ம் அதிபதி (${PLANET_NAMES[h4Lord]?.ta}) & 11-ம் லாப அதிபதி (${PLANET_NAMES[l11]?.ta}) தொடர்பு சொந்த வீடு மற்றும் நில மதிப்பு உயர்வைத் தரும்.`,
    });
  }
  if (byId[h4Lord] && byId[l9] && (byId[h4Lord].rasi === byId[l9].rasi || h4LordHouse === 9 || houseOfRasi(byId[l9].rasi) === 4)) {
    yogas.push({
      titleEn: 'Bhagya–Griha / Ancestral Asset Yoga (4L–9L)',
      titleTa: 'பாக்கிய–கிரக / பூர்வீக சொத்து யோகம் (4L–9L)',
      descEn: 'Fortune house blesses property ownership — supports family land support, smooth documentation & prosperous home.',
      descTa: '9-ம் பாக்கிய வீடு 4-ம் வீட்டை ஆசீர்வதிப்பதால் குடும்ப உதவி & தடையற்ற சொந்த வீடு அமையும்.',
    });
  }
  if (byId[h4Lord] && byId[l2] && (byId[h4Lord].rasi === byId[l2].rasi || h4LordHouse === 2 || houseOfRasi(byId[l2].rasi) === 4)) {
    yogas.push({
      titleEn: 'Dhana–Sukha Capital Yoga (2L–4L)',
      titleTa: 'தன–சுக மூலதன யோகம் (2L–4L)',
      descEn: 'Strong ability to accumulate down-payment savings and convert family wealth into lasting real estate.',
      descTa: 'வீடு கட்டத் தேவையான முன்பணம் & குடும்பச் சேமிப்பை நிரந்தர சொத்தாக மாற்றும் சிறந்த யோகம்.',
    });
  }
  if (marsStrength >= 72) {
    yogas.push({
      titleEn: `Strong Bhoomi Karaka Mars (${marsStrength}%)`,
      titleTa: `வலுவான பூமிகாரகன் செவ்வாய் (${marsStrength}%)`,
      descEn: 'Mars (natural significator of land & construction) is well fortified — brings plot ownership & bold execution.',
      descTa: 'நிலம் மற்றும் கட்டுமானக் காரகன் செவ்வாய் பலமாக உள்ளதால் மனை மற்றும் சொந்த வீடு கட்டும் திறன் சிறக்கும்.',
    });
  }
  if (h4Benefics.length > 0 || venusStrength >= 75) {
    yogas.push({
      titleEn: 'Shubha Griha Comfort Blessing',
      titleTa: 'சுப கிரக ஆடம்பர இல்ல யோகம்',
      descEn: `${h4Benefics.length > 0 ? `${h4Benefics.map((p) => PLANET_NAMES[p.id]?.en).join(', ')} in 4H` : `Strong Venus (${venusStrength}%)`} blesses a peaceful, airy, aesthetically pleasing residence.`,
      descTa: `${h4Benefics.length > 0 ? `4-ம் வீட்டில் சுப கிரகம்` : `வலுவான சுக்கிரன் (${venusStrength}%)`} அமைதியான, அழகிய மற்றும் வசதியான வீட்டைத் தரும்.`,
    });
  }
  if (h4Bindus >= 30) {
    yogas.push({
      titleEn: `High 4th House Ashtakavarga (${h4Bindus} SAV)`,
      titleTa: `உயர்ந்த 4-ம் வீட்டு அஷ்டகவர்க்கம் (${h4Bindus} பரல்கள்)`,
      descEn: '30+ Bindus in 4th House promise sturdy construction, long-term residence comfort, and asset appreciation.',
      descTa: '4-ம் வீட்டில் 30+ பரல்கள் உறுதியான கட்டிடம் & நீண்டகால வீட்டு சுகத்தை உறுதி செய்கின்றன.',
    });
  }
  if (yogas.length === 0) {
    const inGoodHouse = [1, 2, 4, 5, 7, 9, 10, 11].includes(h4LordHouse);
    yogas.push({
      titleEn: inGoodHouse
        ? `Supportive 4th Lord Placement (${h4LordHouse}H)`
        : 'Phased & Joint Ownership Pathway',
      titleTa: inGoodHouse
        ? `ஆதரவான 4-ம் அதிபதி நிலை (${h4LordHouse}-ம் வீடு)`
        : 'திட்டமிட்ட & கூட்டு உரிமை வீட்டு யோகம்',
      descEn: inGoodHouse
        ? `4th Lord (${PLANET_NAMES[h4Lord]?.en}) occupies ${h4LordHouse}H — steady ownership is achievable through disciplined planning and auspicious Dasha–Bhukti timing.`
        : 'House ownership succeeds best by purchasing in joint/spouse name during a Green Dasha–Bhukti window and keeping strict Vastu alignment.',
      descTa: inGoodHouse
        ? `4-ம் அதிபதி (${PLANET_NAMES[h4Lord]?.ta}) ${h4LordHouse}-ம் வீட்டில் உள்ளதால் சரியான தசா–புக்தி & திட்டமிடலுடன் சொந்த வீடு அமையும்.`
        : 'பச்சை தசா–புக்தி காலத்தில் துணைவர்/குடும்ப கூட்டுப் பதிவாக வாஸ்து முறைப்படி வீடு அமைப்பது சிறந்த பலன் தரும்.',
    });
  }

  const obstacles = [];
  if (h4LordInDusthana || h4LordDig <= 42) {
    obstacles.push({
      severity: 'high',
      titleEn: `4th Lord (${PLANET_NAMES[h4Lord]?.en}) Pressure in ${h4LordHouse}H (${h4LordPlanet?.dignityEn || 'Neutral'})`,
      titleTa: `4-ம் அதிபதி (${PLANET_NAMES[h4Lord]?.ta}) ${h4LordHouse}-ம் வீட்டில் அழுத்தம்`,
      descEn: `${h4LordHouse === 6 ? 'Home-loan EMI pressure or minor contractor/neighbor disputes' : h4LordHouse === 8 ? 'Unexpected mid-build pauses or hidden foundation/repair costs' : 'Delayed ownership, living away from hometown, or high construction outflow'} — keep tight legal contracts & consider joint spouse ownership.`,
      descTa: `${h4LordHouse === 6 ? 'வீட்டுக் கடன் EMI சுமை அல்லது ஒப்பந்ததாரர் சிக்கல்' : h4LordHouse === 8 ? 'கட்டுமான இடைநிறுத்தம் அல்லது எதிர்பாராத செலவு' : 'தாமதமான சொந்த வீடு அல்லது செலவு அதிகரிப்பு'} ஏற்படலாம் — எழுத்துப்பூர்வ ஒப்பந்தம் & கூட்டுப் பதிவு நலம்.`,
    });
  }
  if (h4Malefics.some((p) => ['saturn', 'rahu', 'ketu'].includes(p.id))) {
    const namesEn = h4Malefics.map((p) => PLANET_NAMES[p.id]?.en).join(', ');
    const namesTa = h4Malefics.map((p) => PLANET_NAMES[p.id]?.ta).join(', ');
    obstacles.push({
      severity: 'high',
      titleEn: `Construction Delay / Vastu Caution (${namesEn} in 4H)`,
      titleTa: `கட்டுமான தாமத & வாஸ்து எச்சரிக்கை (4-ல் ${namesTa})`,
      descEn: 'Malefic influence in 4H can cause slow construction progress, builder misunderstandings, or Vastu compromises — never skip Bhoomi Puja & strict milestone-linked payments.',
      descTa: '4-ம் வீட்டு அசுப கிரகம் கட்டுமான தாமதம் அல்லது மேஸ்திரி/பில்டர் கருத்து வேறுபாட்டைத் தரலாம் — வேலை முடிந்த பின் கட்டம் கட்டமாகப் பணம் கொடுக்கவும்.',
    });
  }
  if (marsWithRahu || d4L4WithMalefic || d4H4HasMalefic || d4L4InDusthana) {
    obstacles.push({
      severity: 'high',
      titleEn: 'Land Title, Boundary & D4 Documentation Alert',
      titleTa: 'மனை பத்திரம், எல்லை & D4 ஆவண எச்சரிக்கை',
      descEn: `${marsWithRahu ? 'Mars–Rahu conjunction' : 'D4 Chaturthamsa 4H/4L affliction'} warns against unapproved layouts, boundary encroachment, or verbal contractor deals — verify 30-year EC, Patta & legal opinion strictly.`,
      descTa: `${marsWithRahu ? 'செவ்வாய்–ராகு சேர்க்கை' : 'D4 சதுர்த்தாம்ச அழுத்தம்'} அங்கீகாரமற்ற மனை அல்லது ஆவணச் சிக்கலைக் குறிக்கிறது — 30 ஆண்டு EC, பட்டா & சட்ட ஆலோசனை கட்டாயம்.`,
    });
  }
  if (h6Bindus >= h11Bindus || h12Bindus >= h11Bindus) {
    obstacles.push({
      severity: 'medium',
      titleEn: `Budget Overrun & Home-Loan Stress (${h6Bindus} 6H / ${h12Bindus} 12H vs ${h11Bindus} 11H SAV)`,
      titleTa: `பட்ஜெட் அதிகரிப்பு & வீட்டுக் கடன் சுமை எச்சரிக்கை`,
      descEn: 'Construction budgets frequently overshoot by 15–25% — cap home loan EMI strictly under 30–35% of monthly net income and freeze architectural drawings before digging.',
      descTa: 'கட்டுமானச் செலவு 15–25% வரை அதிகரிக்கலாம் — மாத வருமானத்தில் 30–35%-க்குள் EMI வைத்து, வரைபடம் இறுதியான பின்னரே வேலை தொடங்கவும்.',
    });
  }
  if (horoscope.gocharam?.sadeSati?.isActive) {
    obstacles.push({
      severity: 'medium',
      titleEn: 'Sade Sati Construction Pace Warning',
      titleTa: 'ஏழரைச் சனி கட்டுமான நிதான எச்சரிக்கை',
      descEn: 'During Sade Sati, building timelines stretch longer than planned — plan extra buffer months and avoid taking high-interest hand loans to finish roofing.',
      descTa: 'ஏழரைச் சனி காலத்தில் கட்டிடப் பணிகள் எதிர்பார்த்ததை விட மெதுவாக நகரலாம் — அதிக வட்டி கைக்கடன் வாங்காமல் நிதானமாக முடிக்கவும்.',
    });
  }
  if (obstacles.length === 0) {
    obstacles.push({
      severity: 'low',
      titleEn: 'Standard Budget & Supervision Discipline',
      titleTa: 'வழக்கமான பட்ஜெட் & மேற்பார்வை ஒழுங்கு',
      descEn: 'No severe Griha Dosha detected. Still avoid starting excavation in inauspicious Tamil months (Aadi, Purattasi, Margazhi, Panguni) and lock material rates in writing.',
      descTa: 'பெரிய கிரக தோஷம் இல்லை. இருப்பினும் ஆடி, புரட்டாசி, மார்கழி, பங்குனி மாதங்களில் அடிக்கல் தவிர்த்து ஒழுங்கான ஒப்பந்தத்துடன் கட்டவும்.',
    });
  }

  // Multi-Year Construction Timing (6 Upcoming Dasha–Bhukti Periods rolling into Next Mahadasha!)
  const houseFavLords = new Set([h4Lord, d4H4Lord, 'mars', 'venus', l11, l9, l2, 'jupiter']);
  const houseWarnLords = new Set([houseLord(6), houseLord(8), houseLord(12)]);
  const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
  const curMdIdx = Math.max(0, dashaTable.findIndex((d) => d.isOngoingToday));
  const activeMd = dashaTable[curMdIdx] || null;
  const activeMdId = String(activeMd?.lord?.id || '').toLowerCase();
  const curMdBhuktis = Array.isArray(activeMd?.bhuktis) ? activeMd.bhuktis : [];
  const curBhIdx = Math.max(0, curMdBhuktis.findIndex((b) => b.isOngoingToday || !b.isPastToday));

  const combined = [];
  curMdBhuktis.slice(curBhIdx).forEach((b) => {
    combined.push({
      b,
      mdNameEn: activeMd?.lord?.nameEn || PLANET_NAMES[activeMdId]?.en || '',
      mdNameTa: activeMd?.lord?.nameTa || PLANET_NAMES[activeMdId]?.ta || '',
      isNextMd: false,
    });
  });
  let cursorMd = curMdIdx + 1;
  while (combined.length < 6 && cursorMd < dashaTable.length) {
    const nxt = dashaTable[cursorMd];
    const nxtId = String(nxt?.lord?.id || '').toLowerCase();
    for (const b of (nxt?.bhuktis || [])) {
      if (combined.length >= 6) break;
      combined.push({
        b,
        mdNameEn: nxt?.lord?.nameEn || PLANET_NAMES[nxtId]?.en || '',
        mdNameTa: nxt?.lord?.nameTa || PLANET_NAMES[nxtId]?.ta || '',
        isNextMd: true,
      });
    }
    cursorMd += 1;
  }

  const constructionWindows = combined.slice(0, 6).map(({ b, mdNameEn, mdNameTa, isNextMd }) => {
    const bObj = b.bhuktiLord && typeof b.bhuktiLord === 'object' ? b.bhuktiLord : null;
    const bKey = String(bObj?.id || '').toLowerCase();
    const isStrongHouseLord = [h4Lord, d4H4Lord, 'mars', 'venus'].includes(bKey);
    const isFav = houseFavLords.has(bKey);
    const isWarn = houseWarnLords.has(bKey) && !isStrongHouseLord;
    const pDig = dignityScore(byId[bKey]);
    const signal = (isStrongHouseLord && pDig >= 55) || (isFav && pDig >= 70)
      ? 'green'
      : isWarn || pDig < 45
      ? 'red'
      : 'amber';
    return {
      bKey,
      nameEn: bObj?.nameEn || PLANET_NAMES[bKey]?.en || '---',
      nameTa: bObj?.nameTa || PLANET_NAMES[bKey]?.ta || '---',
      mdNameEn,
      mdNameTa,
      isNextMd,
      startDate: b.startDate || '',
      endDate: b.endDate || '',
      isOngoingToday: Boolean(b.isOngoingToday),
      signal,
      posEn: signal === 'green'
        ? 'Prime House-Building Window — Strong planetary backing for Bhoomi Puja, plot purchase, smooth construction & Griha Pravesam.'
        : signal === 'amber'
        ? 'Phased Construction / Planning Window — Good for land scouting, approvals, architectural plans & controlled step-by-step building.'
        : 'Prep & Savings Window — Focus on accumulating down-payment & clearing existing loans before breaking ground.',
      posTa: signal === 'green'
        ? 'சிறந்த வீடு கட்டும் காலம் — மனை வாங்குதல், பூமி பூஜை, தடையற்ற கட்டுமானம் & கிரகப்பிரவேசத்திற்கு மிக உகந்தது.'
        : signal === 'amber'
        ? 'திட்டமிடல் & கட்டம் கட்டமான கட்டுமானக் காலம் — மனை தேர்வு, அரசு அனுமதி & கட்டுப்படுத்தப்பட்ட பணிகளுக்கு நன்று.'
        : 'முன்பணம் சேமிப்புக் காலம் — புதிய கட்டுமானத்தைத் தொடங்கும் முன் நிதி & பழைய கடன்களைச் சீரமைக்கவும்.',
      negEn: signal === 'green'
        ? 'Watch-out: Lock contractor BOQ & finish excavation in an auspicious Tamil month so speed doesn’t sacrifice quality.'
        : signal === 'amber'
        ? 'Watch-out: Avoid hasty borrowing; verify title deeds and keep 15% buffer for material price rises.'
        : 'Negative Risk: Higher chance of construction halts, budget escalations, or loan stress — delay major excavation if possible.',
      negTa: signal === 'green'
        ? 'கவனம்: நல்ல காலத்திலும் எழுத்துப்பூர்வ BOQ ஒப்பந்தம் & சுப தமிழ் மாதத்தில் அடிக்கல் நாட்டுவதை உறுதி செய்யவும்.'
        : signal === 'amber'
        ? 'கவனம்: அவசர கடன் தவிர்த்து பத்திர சரிபார்ப்பு & 15% கூடுதல் பட்ஜெட் கையிருப்பு வைத்திருங்கள்.'
        : 'எதிர்மறை ஆபத்து: கட்டிடப் பணி தடை, பட்ஜெட் அதிகரிப்பு அல்லது கடன் அழுத்தம் வரலாம் — பெரிய அடிக்கல் தள்ளிவைப்பது நலம்.',
    };
  });

  // Live Double-Transit Trigger Check (Jupiter & Saturn over 4H or 4th Lord)
  const gPlanets = horoscope.gocharam?.planets || [];
  const gJup = gPlanets.find((p) => p.id === 'jupiter');
  const gSat = gPlanets.find((p) => p.id === 'saturn');
  const jupLagnaH = gJup ? houseOfRasi(gJup.transitRasi) : 1;
  const satLagnaH = gSat ? houseOfRasi(gSat.transitRasi) : 1;
  const jupActivates4 = [4, 8, 10, 12].includes(jupLagnaH); // 4H placement or 5th/7th/9th aspect onto 4H
  const satActivates4 = [2, 4, 7, 10].includes(satLagnaH); // 4H placement or 3rd/7th/10th aspect onto 4H
  const doubleTransitActive = jupActivates4 && satActivates4;

  const transitVerdict = {
    jupRasiEn: RASHIS[gJup?.transitRasi]?.en || '---',
    jupRasiTa: RASHIS[gJup?.transitRasi]?.ta || '---',
    jupLagnaH,
    jupActivates4,
    satRasiEn: RASHIS[gSat?.transitRasi]?.en || '---',
    satRasiTa: RASHIS[gSat?.transitRasi]?.ta || '---',
    satLagnaH,
    satActivates4,
    doubleTransitActive,
    summaryEn: doubleTransitActive
      ? 'Double Transit Active (Jupiter + Saturn both aspect/activate 4th House!) — Rare, strong current-year trigger to buy/construct a house.'
      : jupActivates4
      ? 'Jupiter Grace on 4th House — Favorable current year for smooth property purchase, loan sanction & construction progress.'
      : satActivates4
      ? 'Saturn Influence on 4th House — Construction is possible but moves steadily/slowly; plan generous timelines and strict budgets.'
      : 'Neutral Current-Year Transit — Plan land scouting, Vastu drawings & savings now; trigger major build during your Green Bhukti.',
    summaryTa: doubleTransitActive
      ? 'குரு–சனி இரட்டைப் பெயர்ச்சி (இருவரும் 4-ம் வீட்டைத் தூண்டுகின்றனர்!) — இந்த ஆண்டே சொந்த வீடு வாங்க/கட்ட மிகவும் அரிய & வலுவான யோகக் காலம்.'
      : jupActivates4
      ? '4-ம் வீட்டில் குரு பார்வை/பலம் — இந்த ஆண்டு வீடு வாங்க, கடன் பெற & கட்டுமானம் தொடங்க மிகச் சாதகம்.'
      : satActivates4
      ? '4-ம் வீட்டில் சனி தாக்கம் — கட்டுமானம் நிதானமாக நடக்கும்; கூடுதல் கால அவகாசமும் கறாரான பட்ஜெட்டும் அவசியம்.'
      : 'சமநிலையான நடப்பு பெயர்ச்சி — இப்போது மனை தேர்வு, வாஸ்து வரைபடம் & நிதித் திட்டமிடல் செய்து பச்சை புக்தியில் கட்டுமானம் தொடங்கவும்.',
  };

  return {
    ownerName: birthData?.name || summary.name || '',
    lagnaRasi,
    moonRasi,
    yogamScore,
    verdictTier,
    verdictEn,
    verdictTa,
    h4RasiEn: RASHIS[h4Rasi]?.en || '---',
    h4RasiTa: RASHIS[h4Rasi]?.ta || '---',
    h4LordEn: PLANET_NAMES[h4Lord]?.en || h4Lord,
    h4LordTa: PLANET_NAMES[h4Lord]?.ta || h4Lord,
    h4LordHouse,
    h4Bindus,
    h4Strength,
    d4Score,
    d4LagnaEn: RASHIS[d4LagnaRasi]?.en || '---',
    d4LagnaTa: RASHIS[d4LagnaRasi]?.ta || '---',
    d4H4LordEn: PLANET_NAMES[d4H4Lord]?.en || d4H4Lord,
    d4H4LordTa: PLANET_NAMES[d4H4Lord]?.ta || d4H4Lord,
    d4L4House,
    marsStrength,
    venusStrength,
    buildModes,
    yogas,
    obstacles,
    activeMd,
    constructionWindows,
    transitVerdict,
  };
}

/**
 * 2. Real Astronomical Stage-Wise Construction Muhurtham & 12-Month Calendar
 * Replaces hardcoded placeholder dates with real astronomy-engine Lahiri calculations!
 */
export function computeAstronomicalConstructionTiming({
  ownerRasiIdx = 0,
  ownerNakIdx = -1,
  lat = 13.0827,
  lon = 80.2707,
  utcOffset = 5.5,
} = {}) {
  const safeRasi = Number.isFinite(Number(ownerRasiIdx)) && Number(ownerRasiIdx) >= 0 && Number(ownerRasiIdx) < 12
    ? Number(ownerRasiIdx)
    : 0;
  // Derive fallback Nakshatra midpoint from Rasi if exact ownerNakIdx wasn't passed
  const safeNak = Number.isFinite(Number(ownerNakIdx)) && Number(ownerNakIdx) >= 0 && Number(ownerNakIdx) < 27
    ? Number(ownerNakIdx)
    : Math.min(26, Math.round(safeRasi * 2.25 + 1));

  const today = new Date();
  const todaySky = computeDailyConstructionSky(today, utcOffset);
  const currentMonthObj = TAMIL_CONSTRUCTION_MONTHS[todaySky.sunRasi] || TAMIL_CONSTRUCTION_MONTHS[0];

  // Auspicious weekday set for construction (Mon=1, Wed=3, Thu=4, Fri=5, plus Sat=6 allowed for foundation/borewell)
  const GOOD_DAYS_GENERAL = new Set([1, 3, 4, 5]);
  // Classical Construction Nakshatras (0-indexed: Rohini=3, Mrigashira=4, Punarvasu=6, Pushya=7, U.Phalguni=11, Hasta=12, Chitra=13, Swati=14, Anuradha=16, U.Ashadha=20, Shravana=21, Dhanishta=22, Shatabhisha=23, U.Bhadra=25, Revati=26)
  const STAGE_DEFS = [
    {
      id: 'bhoomi',
      eventEn: 'Bhoomi Puja & Foundation',
      eventTa: 'பூமி பூஜை & அடிக்கல் நாட்ட',
      naks: new Set([3, 4, 7, 11, 12, 13, 16, 20, 25, 26]),
      allowModerateMonth: false,
      noteEn: 'Start digging from North-East corner after Ganapati & Vastu Puja.',
      noteTa: 'விநாயகர் & வாஸ்து பூஜைக்குப் பின் வடகிழக்கு (ஈசான்யம்) மூலையில் அடிக்கல் தொடங்கவும்.',
    },
    {
      id: 'borewell',
      eventEn: 'Borewell / Sump Excavation',
      eventTa: 'போர்வெல் / நிலத்தடி நீர் தொட்டி',
      naks: new Set([3, 6, 7, 12, 16, 20, 21, 22, 23, 25, 26]), // Watery & fixed/movable stars
      allowModerateMonth: true,
      noteEn: 'Best located in North-East (NE), North-of-NE, or East-of-NE zone.',
      noteTa: 'வடகிழக்கு (ஈசான்யம்) பகுதியில் அமைப்பது வற்றாத நீர் வளம் தரும்.',
    },
    {
      id: 'vasakal',
      eventEn: 'Vasakal (Main Door Frame)',
      eventTa: 'வாசக்கால் (தலைவாசல் நிலை)',
      naks: new Set([3, 4, 7, 11, 12, 13, 16, 20, 25, 26]),
      allowModerateMonth: true,
      noteEn: 'Place teakwood main frame in auspicious pada facing Plot Facing direction.',
      noteTa: 'மனை திசைக்கு ஏற்ற உச்ச பாதத்தில் தேக்கு நிலைவாசல் வைக்கவும்.',
    },
    {
      id: 'roofing',
      eventEn: 'Roofing / Slab Casting',
      eventTa: 'மேல்தளம் / கான்கிரீட் போட',
      naks: new Set([3, 4, 6, 7, 11, 12, 14, 16, 20, 21, 25, 26]),
      allowModerateMonth: true,
      noteEn: 'Cast roof slab in morning Shukla/benefic window with proper curing.',
      noteTa: 'காலை சுப முகூர்த்தத்தில் மேல்தளம் போட கட்டிடம் நீடித்து நிற்கும்.',
    },
    {
      id: 'grihapravesam',
      eventEn: 'Griha Pravesam (Housewarming)',
      eventTa: 'கிரகப்பிரவேசம் (புதுமனை புகுவிழா)',
      naks: new Set([3, 4, 7, 11, 12, 13, 16, 20, 21, 25, 26]), // Classical Dhruva, Mridu, Pushya, Hasta, Chitra & Shravana stars
      allowModerateMonth: false,
      noteEn: 'Avoid Guru/Shukra Moudhyam & inauspicious Tamil months; boil milk facing East.',
      noteTa: 'குரு/சுக்கிர மூடம் & சூன்ய மாதங்களைத் தவிர்த்து கிழக்கு நோக்கிப் பால் காய்ச்சவும்.',
    },
  ];

  // Match strictest milestones first inside the daily loop so rare Shukla-Paksha
  // Griha Pravesam / Bhoomi Puja dates are never starved by broader stages.
  const MATCH_ORDER = [
    STAGE_DEFS[4], // grihapravesam (strictest: best month + Shukla + no Moudhyam)
    STAGE_DEFS[0], // bhoomi (strict: best month + no Moudhyam)
    STAGE_DEFS[2], // vasakal
    STAGE_DEFS[1], // borewell
    STAGE_DEFS[3], // roofing
  ];

  // Scan up to 240 days astronomically to find REAL authentic dates for all 5 stages!
  const GOOD_TITHIS = new Set([2, 3, 5, 7, 10, 11, 13]);
  const stageMatches = {};
  const usedDatesPerStage = new Set();
  const combustionDaysFound = { guru: false, shukra: false };

  for (let offset = 1; offset <= 240; offset++) {
    if (Object.keys(stageMatches).length >= STAGE_DEFS.length) break;
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const dow = d.getDay();
    if (!GOOD_DAYS_GENERAL.has(dow)) continue;

    const sky = computeDailyConstructionSky(d, utcOffset);
    if (sky.isGuruCombust) combustionDaysFound.guru = true;
    if (sky.isShukraCombust) combustionDaysFound.shukra = true;

    // Exclude Amavasya, Rikta (4,9,14), Ashtami (8), Pratipada (1), Chaturdashi
    if (sky.isAmavasya || !GOOD_TITHIS.has(sky.tithiInPaksha)) continue;

    const monthMeta = TAMIL_CONSTRUCTION_MONTHS[sky.sunRasi];
    if (!monthMeta || monthMeta.status === 'avoid') continue;

    // Personal Owner Tara Balam & Chandrabalam check!
    const tara = computeTaraBalam(safeNak, sky.moonNakIdx);
    const chandra = computeChandrabalam(safeRasi, sky.moonRasi);
    if (chandra?.isChandrashtamam || tara?.quality === 'avoid') continue;

    // Compute exact morning window avoiding weekday Rahu Kalam
    const srss = getAstronomicalSunriseSunset(d.getFullYear(), d.getMonth() + 1, d.getDate(), lat, lon, utcOffset);
    const slotLen = srss.dinamana / 8;
    const rahuStart = srss.tSunrise + RAHU_SLOT_BY_DAY[dow] * slotLen;
    const rahuEnd = rahuStart + slotLen;
    let winStart = Math.max(6.25, srss.tSunrise + 0.25);
    let winEnd = winStart + 1.5;
    if (winStart < rahuEnd && winEnd > rahuStart) {
      winStart = rahuEnd + 0.1;
      winEnd = winStart + 1.5;
    }

    const dateIso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', weekday: 'short' });

    for (const st of MATCH_ORDER) {
      if (stageMatches[st.id]) continue;
      if (!st.allowModerateMonth && monthMeta.status !== 'best') continue;
      if (st.id === 'grihapravesam' && (sky.isGuruCombust || sky.isShukraCombust || !sky.isShukla)) continue;
      if (st.id === 'bhoomi' && (sky.isGuruCombust || sky.isShukraCombust)) continue;
      if (!st.naks.has(sky.moonNakIdx)) continue;
      // Prefer distinct dates across stages for richer schedule
      if (usedDatesPerStage.has(dateIso) && offset < 120) continue;

      usedDatesPerStage.add(dateIso);
      stageMatches[st.id] = {
        id: st.id,
        dateIso,
        dateStr,
        eventEn: st.eventEn,
        eventTa: st.eventTa,
        monthEn: monthMeta.en,
        monthTa: monthMeta.ta,
        nakEn: NAKSHATRAS[sky.moonNakIdx]?.en || '---',
        nakTa: NAKSHATRAS[sky.moonNakIdx]?.ta || '---',
        tithiEn: sky.tithiEn,
        tithiTa: sky.tithiTa,
        taraEn: tara?.en || 'Good',
        taraTa: tara?.ta || 'நன்று',
        chandraHouse: chandra?.house || 1,
        timeEn: `${formatHour12(winStart)} – ${formatHour12(winEnd)} (Shubha Lagna)`,
        timeTa: `${formatHour12(winStart)} – ${formatHour12(winEnd)} (சுப முகூர்த்தம்)`,
        noteEn: st.noteEn,
        noteTa: st.noteTa,
      };
      break;
    }
  }

  const upcomingStages = STAGE_DEFS.map((st) => stageMatches[st.id]).filter(Boolean);

  // Timing Caution Warnings (Current month / Moudhyam alerts)
  const timingAlerts = [];
  if (currentMonthObj.status === 'avoid') {
    timingAlerts.push({
      severity: 'high',
      en: `Current Tamil Month is ${currentMonthObj.en} (${currentMonthObj.gregEn}) — Traditionally avoided for fresh Bhoomi Puja & Griha Pravesam. Plan drawings now and start in the next auspicious month.`,
      ta: `தற்போதைய தமிழ் மாதம் ${currentMonthObj.ta} (${currentMonthObj.gregEn}) — புதிய பூமி பூஜை & கிரகப்பிரவேசம் தவிர்க்க வேண்டிய மாதம். அடுத்த சுப மாதத்தில் தொடங்குங்கள்.`,
    });
  }
  if (todaySky.isGuruCombust || todaySky.isShukraCombust) {
    timingAlerts.push({
      severity: 'high',
      en: `${todaySky.isGuruCombust ? 'Guru Moudhyam (Jupiter Combust)' : 'Shukra Moudhyam (Venus Combust)'} is active today — strictly avoid Bhoomi Puja & Griha Pravesam until combustion clears (dates below automatically skip Moudhyam).`,
      ta: `தற்போது ${todaySky.isGuruCombust ? 'குரு மூடம் (அஸ்தமனம்)' : 'சுக்கிர மூடம் (அஸ்தமனம்)'} உள்ளது — மூடம் முடியும் வரை பூமி பூஜை & கிரகப்பிரவேசம் தவிர்க்கவும் (கீழே உள்ள தேதிகள் மூடம் நீக்கியவை).`,
    });
  }

  return {
    currentMonth: currentMonthObj,
    months12: TAMIL_CONSTRUCTION_MONTHS,
    upcomingStages,
    timingAlerts,
    todaySky,
  };
}
