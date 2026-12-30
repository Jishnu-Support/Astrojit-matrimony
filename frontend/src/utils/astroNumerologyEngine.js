// Vedic Astro-Numerology Engine (ஜோதிட எண் கணிதம்)
// Cross-checks Numerology numbers (1–9) against the native's exact Thirukanitha D1 Birth Horoscope:
// - Lagna Lord (1H), Poorva Punya (5H), Bhagya (9H), Karma (10H), Labha (11H)
// - Yogi (Supreme Prosperity) vs. Avayogi (Obstruction) point
// - D1 Planetary Dignity (Ucham / Aatchi / Natpu / Samam / Pagai / Neecham)
// - Dusthana (6th / 8th / 12th) placement & Badhaka / Functional Malefic lordship
// - Running Vimshottari Mahadasha & Bhukti planet alignment

import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from './thirukanithaEngine.js';
import { PLANET_INFO, computeDobNumbers, getCompatibilityWithDob } from './numerologyEngine.js';

export const PLANET_ID_TO_NUM = {
  sun: 1,
  moon: 2,
  jupiter: 3,
  rahu: 4,
  mercury: 5,
  venus: 6,
  ketu: 7,
  saturn: 8,
  mars: 9,
};

export const NUM_TO_PLANET_ID = {
  1: 'sun',
  2: 'moon',
  3: 'jupiter',
  4: 'rahu',
  5: 'mercury',
  6: 'venus',
  7: 'ketu',
  8: 'saturn',
  9: 'mars',
};

// Sign index (0..11) -> Ruling Planet ID
const SIGN_RULERS = [
  'mars',    // 0 Aries
  'venus',   // 1 Taurus
  'mercury', // 2 Gemini
  'moon',    // 3 Cancer
  'sun',     // 4 Leo
  'mercury', // 5 Virgo
  'venus',   // 6 Libra
  'mars',    // 7 Scorpio
  'jupiter', // 8 Sagittarius
  'saturn',  // 9 Capricorn
  'saturn',  // 10 Aquarius
  'jupiter', // 11 Pisces
];

// Classical 27 Nakshatras x 4 Padas starting syllables (Namakshar)
export const NAKSHATRA_PADA_SYLLABLES_EN = [
  ['Chu', 'Che', 'Cho', 'La'],   // 0 Ashwini
  ['Li', 'Lu', 'Le', 'Lo'],      // 1 Bharani
  ['A', 'I', 'U', 'E'],          // 2 Krittika
  ['O', 'Va', 'Vi', 'Vu'],       // 3 Rohini
  ['Ve', 'Vo', 'Ka', 'Ki'],      // 4 Mrigashira
  ['Ku', 'Gha', 'Ng', 'Chha'],   // 5 Ardra
  ['Ke', 'Ko', 'Ha', 'Hi'],      // 6 Punarvasu
  ['Hu', 'He', 'Ho', 'Da'],      // 7 Pushya
  ['Di', 'Du', 'De', 'Do'],      // 8 Ashlesha
  ['Ma', 'Mi', 'Mu', 'Me'],      // 9 Magha
  ['Mo', 'Ta', 'Ti', 'Tu'],      // 10 Purva Phalguni
  ['Te', 'To', 'Pa', 'Pi'],      // 11 Uttara Phalguni
  ['Pu', 'Sha', 'Na', 'Tha'],    // 12 Hasta
  ['Pe', 'Po', 'Ra', 'Ri'],      // 13 Chitra
  ['Ru', 'Re', 'Ro', 'Ta'],      // 14 Swati
  ['Ti', 'Tu', 'Te', 'To'],      // 15 Vishakha
  ['Na', 'Ni', 'Nu', 'Ne'],      // 16 Anuradha
  ['No', 'Ya', 'Yi', 'Yu'],      // 17 Jyeshtha
  ['Ye', 'Yo', 'Bha', 'Bhi'],    // 18 Mula
  ['Bhu', 'Dha', 'Pha', 'Dha'],  // 19 Purva Ashadha
  ['Bhe', 'Bho', 'Ja', 'Ji'],    // 20 Uttara Ashadha
  ['Ju', 'Je', 'Jo', 'Gha'],     // 21 Shravana
  ['Ga', 'Gi', 'Gu', 'Ge'],      // 22 Dhanishta
  ['Go', 'Sa', 'Si', 'Su'],      // 23 Shatabhisha
  ['Se', 'So', 'Da', 'Di'],      // 24 Purva Bhadrapada
  ['Du', 'Tha', 'Jha', 'Da'],    // 25 Uttara Bhadrapada
  ['De', 'Do', 'Cha', 'Chi'],    // 26 Revati
];

export const NAKSHATRA_PADA_SYLLABLES_TA = [
  ['சு', 'சே', 'சோ', 'லா'],
  ['லி', 'லு', 'லே', 'லோ'],
  ['அ', 'இ', 'உ', 'எ'],
  ['ஓ', 'வா', 'வி', 'வு'],
  ['வே', 'வோ', 'கா', 'கி'],
  ['கு', 'க', 'ஞ', 'ச'],
  ['கே', 'கோ', 'ஹா', 'ஹி'],
  ['ஹு', 'ஹே', 'ஹோ', 'டா'],
  ['டி', 'டு', 'டே', 'டோ'],
  ['மா', 'மி', 'மு', 'மே'],
  ['மோ', 'டா', 'டி', 'டு'],
  ['டே', 'டோ', 'பா', 'பி'],
  ['பு', 'ஷ', 'ண', 'ட'],
  ['பே', 'போ', 'ரா', 'ரி'],
  ['ரு', 'ரே', 'ரோ', 'தா'],
  ['தி', 'து', 'தே', 'தோ'],
  ['நா', 'நி', 'நு', 'நே'],
  ['நோ', 'யா', 'யி', 'யு'],
  ['யே', 'யோ', 'பா', 'பி'],
  ['பு', 'தா', 'பா', 'டா'],
  ['பே', 'போ', 'ஜா', 'ஜி'],
  ['ஜு', 'ஜே', 'ஜோ', 'க'],
  ['கா', 'கி', 'கு', 'கே'],
  ['கோ', 'சா', 'சி', 'சு'],
  ['சே', 'சோ', 'தா', 'தி'],
  ['து', 'தா', 'ஜா', 'தா'],
  ['தே', 'தோ', 'சா', 'சி'],
];

function buildSyllablePrefixes(syl = '') {
  const s = String(syl || '').toLowerCase().trim();
  if (!s) return [];
  const out = new Set([s]);
  if (s.startsWith('chh')) out.add('ch' + s.slice(3));
  if (s.startsWith('ch')) out.add('c' + s.slice(2));
  if (s.startsWith('sh')) out.add('s' + s.slice(2));
  if (s.startsWith('bh')) out.add('b' + s.slice(2));
  if (s.startsWith('dh')) out.add('d' + s.slice(2));
  if (s.startsWith('th')) out.add('t' + s.slice(2));
  if (s.startsWith('gh')) out.add('g' + s.slice(2));
  if (s.startsWith('jh')) out.add('j' + s.slice(2));
  if (s.startsWith('ph')) { out.add('p' + s.slice(2)); out.add('f' + s.slice(2)); }
  if (s.startsWith('v')) out.add('w' + s.slice(1));
  if (s === 'a') { out.add('aa'); }
  if (s === 'i') { out.add('ee'); out.add('y'); }
  if (s === 'u') { out.add('oo'); }
  if (s.endsWith('i') && s.length >= 2) out.add(s.slice(0, -1) + 'ee');
  if (s.endsWith('u') && s.length >= 2) out.add(s.slice(0, -1) + 'oo');
  return [...out];
}

/**
 * Check if a candidate name starts with the native's exact Birth Nakshatra Pada syllable (or star syllable).
 */
export function matchNameToNakshatraSyllables(rawName = '', astroProfile = null) {
  if (!rawName || !astroProfile?.valid) return null;
  const clean = String(rawName || '').trim().toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return null;

  const padaSylEn = astroProfile.padaSyllableEn || '';
  const padaSylTa = astroProfile.padaSyllableTa || '';
  if (padaSylEn) {
    const prefixes = buildSyllablePrefixes(padaSylEn);
    if (prefixes.some((p) => clean.startsWith(p))) {
      return { matchType: 'pada', syllableEn: padaSylEn, syllableTa: padaSylTa };
    }
  }

  const allEn = astroProfile.starSyllablesEn || [];
  const allTa = astroProfile.starSyllablesTa || [];
  for (let i = 0; i < allEn.length; i++) {
    const prefixes = buildSyllablePrefixes(allEn[i]);
    if (prefixes.some((p) => clean.startsWith(p))) {
      return { matchType: 'star', syllableEn: allEn[i], syllableTa: allTa[i] || allEn[i] };
    }
  }
  return null;
}

function normalizePlanetNameToId(raw = '') {
  const s = String(raw || '').toLowerCase().trim();
  if (!s) return null;
  if (s.includes('sun') || s.includes('surya')) return 'sun';
  if (s.includes('moon') || s.includes('chandra')) return 'moon';
  if (s.includes('jup') || s.includes('guru')) return 'jupiter';
  if (s.includes('rahu')) return 'rahu';
  if (s.includes('merc') || s.includes('budh')) return 'mercury';
  if (s.includes('ven') || s.includes('shukra') || s.includes('sukra')) return 'venus';
  if (s.includes('ketu')) return 'ketu';
  if (s.includes('sat') || s.includes('shani') || s.includes('sani')) return 'saturn';
  if (s.includes('mar') || s.includes('mangal') || s.includes('kuja')) return 'mars';
  return null;
}

function parsePlanetList(str = '') {
  return String(str || '')
    .split(/[,/&]+/)
    .map((tok) => normalizePlanetNameToId(tok))
    .filter(Boolean);
}

/**
 * Compute full Astro-Numerology D1 Horoscope Suitability Profile for Numbers 1–9.
 */
export function computeAstroNumerologyProfile({
  dob = '',
  dobTime = '',
  lat = 13.0827,
  lon = 80.2707,
  utcOffset = 5.5,
  placeName = 'Chennai',
} = {}) {
  if (!dob || !dobTime || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;

  try {
    const horo = calculateThirukanithaHoroscope({
      name: 'Native',
      dob,
      dobTime,
      lat: Number(lat) || 13.0827,
      lon: Number(lon) || 80.2707,
      utcOffset: Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 5.5,
      placeName: placeName || 'Chennai',
      city: placeName || 'Chennai',
    });
    if (!horo) return null;

    const dobInfo = computeDobNumbers(dob);
    const lagnaRasi = horo.summary?.lagnaRasi ?? 0;
    const moonRasi = horo.summary?.moonRasi ?? 0;
    const moonNak = horo.summary?.moonNak ?? 0;
    const moonPada = horo.summary?.moonPada ?? 1;

    // House lordships (1..12) from Lagna
    const housesRuledBy = {
      sun: [], moon: [], mars: [], mercury: [], jupiter: [], venus: [], saturn: [], rahu: [], ketu: [],
    };
    for (let h = 1; h <= 12; h++) {
      const signIdx = (lagnaRasi + h - 1) % 12;
      const ruler = SIGN_RULERS[signIdx];
      if (housesRuledBy[ruler]) housesRuledBy[ruler].push(h);
    }

    const lagnaRoles = horo.summary?.lagnaRoles || {};
    const subharSet = new Set(parsePlanetList(lagnaRoles.subharEn));
    const asubharSet = new Set(parsePlanetList(lagnaRoles.asubharEn));
    const badhakaId = normalizePlanetNameToId(lagnaRoles.badhakaEn);

    const yogiAvayogi = horo.summary?.yogiAvayogi || {};
    const yogiId = normalizePlanetNameToId(yogiAvayogi.yogiEn);
    const avayogiId = normalizePlanetNameToId(yogiAvayogi.avayogiEn);

    const curDasha = horo.summary?.currentDashaToday || null;
    const mdId = curDasha?.mahadasha?.id || null;
    const bhId = curDasha?.bhukti?.id || null;

    const planetMap = {};
    for (const p of horo.planets || []) {
      if (p?.id) planetMap[p.id] = p;
    }

    const numberMatrix = {};
    const numberRows = [];

    for (let num = 1; num <= 9; num++) {
      const pid = NUM_TO_PLANET_ID[num];
      const pObj = planetMap[pid] || null;
      const pMeta = PLANET_INFO[num];
      const rasiIdx = typeof pObj?.rasi === 'number' ? pObj.rasi : null;
      const houseNum = rasiIdx !== null ? ((rasiIdx - lagnaRasi + 12) % 12) + 1 : null;
      const dignityKey = pObj?.dignityKey || 'samam';
      const dignityEn = pObj?.dignityEn || 'Neutral';
      const dignityTa = pObj?.dignity || pObj?.dignityTa || 'சமம்';
      const ruledHouses = housesRuledBy[pid] || [];

      const isLagnaLord = ruledHouses.includes(1);
      const isFifthLord = ruledHouses.includes(5);
      const isNinthLord = ruledHouses.includes(9);
      const isTenthLord = ruledHouses.includes(10);
      const isTrikonaLord = isLagnaLord || isFifthLord || isNinthLord;
      const isDusthanaLord = !isTrikonaLord && ruledHouses.some((h) => h === 6 || h === 8 || h === 12);
      const isYogi = yogiId === pid;
      const isAvayogi = avayogiId === pid;
      const isBadhaka = badhakaId === pid && !isLagnaLord && !isNinthLord;
      const isSubhar = subharSet.has(pid);
      const isAsubhar = asubharSet.has(pid) && !isTrikonaLord;
      const isRunningMd = mdId === pid;
      const isRunningBh = bhId === pid;
      const isExalted = dignityKey === 'utcha' || dignityKey === 'utcha_aatchi' || dignityKey === 'ucham';
      const isOwnSign = dignityKey === 'aatchi' || dignityKey === 'utcha_aatchi';
      const isExaltedOrOwn = isExalted || isOwnSign;
      const isDebilitated = dignityKey === 'neecha' || dignityKey === 'neecham';
      const isEnemySign = dignityKey === 'pagai';
      const inGoodHouse = houseNum !== null && [1, 2, 4, 5, 7, 9, 10, 11].includes(houseNum);
      const inDusthanaHouse = houseNum !== null && [6, 8, 12].includes(houseNum);

      let score = 0;
      const posTagsEn = [];
      const posTagsTa = [];
      const warnTagsEn = [];
      const warnTagsTa = [];

      if (isLagnaLord) { score += 30; posTagsEn.push('Lagna Lord (1H)'); posTagsTa.push('லக்னாதிபதி (1H)'); }
      if (isNinthLord) { score += 28; posTagsEn.push('Bhagya Lord (9H)'); posTagsTa.push('பாக்கியாதிபதி (9H)'); }
      if (isFifthLord) { score += 25; posTagsEn.push('Poorva Punya (5H)'); posTagsTa.push('பூர்வ புண்ணியாதிபதி (5H)'); }
      if (isTenthLord && !isTrikonaLord) { score += 16; posTagsEn.push('Karma Lord (10H)'); posTagsTa.push('கர்மாதிபதி (10H)'); }
      if (isYogi) { score += 28; posTagsEn.push('Yogi Planet'); posTagsTa.push('யோகி கிரகம்'); }
      if (isSubhar && !isTrikonaLord) { score += 14; posTagsEn.push('Lagna Benefic'); posTagsTa.push('லக்ன சுபர்'); }

      if (isExalted) { score += 20; posTagsEn.push('Exalted (Ucham)'); posTagsTa.push('உச்சம்'); }
      else if (isOwnSign) { score += 16; posTagsEn.push('Own Sign (Aatchi)'); posTagsTa.push('ஆட்சி'); }
      else if (dignityKey === 'natpu') { score += 6; }
      else if (isEnemySign) { score -= 6; }

      if (inGoodHouse && !isDebilitated && !isEnemySign) { score += 8; }
      if (isRunningMd) { score += 6; posTagsEn.push('Running Mahadasha'); posTagsTa.push('நடப்பு தசை'); }
      else if (isRunningBh) { score += 4; posTagsEn.push('Running Bhukti'); posTagsTa.push('நடப்பு புக்தி'); }

      if (isAvayogi) { score -= 45; warnTagsEn.push('Avayogi Obstruction'); warnTagsTa.push('அவயோகி கிரகம்'); }
      if (isDebilitated) { score -= 36; warnTagsEn.push('Debilitated (Neecham)'); warnTagsTa.push('நீசம்'); }
      if (inDusthanaHouse && !isExaltedOrOwn && !isLagnaLord) {
        score -= 18;
        warnTagsEn.push(`Placed in ${houseNum}th House`);
        warnTagsTa.push(`${houseNum}-ம் மறைவு வீடு`);
      }
      if (isDusthanaLord || isAsubhar) {
        score -= 18;
        warnTagsEn.push(ruledHouses.length ? `Functional Malefic (${ruledHouses.map((h) => `${h}H`).join('/')})` : 'Functional Malefic');
        warnTagsTa.push(ruledHouses.length ? `லக்ன அசுபர் (${ruledHouses.map((h) => `${h}H`).join('/')})` : 'லக்ன அசுபர்');
      }
      if (isBadhaka) {
        score -= 10;
        warnTagsEn.push('Badhaka Lord');
        warnTagsTa.push('பாதகாதிபதி');
      }

      let astroStatus = 'neutral';
      let verdictEn = 'Chart Neutral';
      let verdictTa = 'ஜாதக சமநிலை';
      if (isAvayogi || isDebilitated || score <= -15) {
        astroStatus = 'avoid';
        verdictEn = 'Chart Caution';
        verdictTa = 'ஜாதக எச்சரிக்கை';
      } else if (score >= 22) {
        astroStatus = 'power';
        verdictEn = 'Horoscope Power ★';
        verdictTa = 'ஜாதக யோக எண் ★';
      } else if (score >= 6) {
        astroStatus = 'supportive';
        verdictEn = 'Chart Supportive ✓';
        verdictTa = 'ஜாதக ஆதரவு ✓';
      }

      const dobCompat = getCompatibilityWithDob(num, dobInfo);
      const isDoubleMatch = dobCompat.score >= 80 && (astroStatus === 'power' || astroStatus === 'supportive');

      const row = {
        num,
        planetId: pid,
        planetEn: pMeta.en,
        planetTa: pMeta.ta,
        rasiIdx,
        rasiEn: rasiIdx !== null ? (RASHIS[rasiIdx]?.en || '—') : '—',
        rasiTa: rasiIdx !== null ? (RASHIS[rasiIdx]?.ta || '—') : '—',
        houseNum,
        ruledHouses,
        dignityKey,
        dignityEn,
        dignityTa,
        isYogi,
        isAvayogi,
        isRunningMd,
        isRunningBh,
        isDebilitated,
        astroScore: score,
        astroStatus, // 'power' | 'supportive' | 'neutral' | 'avoid'
        verdictEn,
        verdictTa,
        dobCompat,
        isDoubleMatch,
        posTagsEn,
        posTagsTa,
        warnTagsEn,
        warnTagsTa,
        primaryReasonEn: warnTagsEn[0] || posTagsEn[0] || (houseNum ? `House ${houseNum} • ${dignityEn}` : dignityEn),
        primaryReasonTa: warnTagsTa[0] || posTagsTa[0] || (houseNum ? `${houseNum}-ம் வீடு • ${dignityTa}` : dignityTa),
      };

      numberMatrix[num] = row;
      numberRows.push(row);
    }

    const doubleMatchNums = numberRows
      .filter((r) => r.isDoubleMatch)
      .sort((a, b) => (b.astroScore * 1.5 + b.dobCompat.score) - (a.astroScore * 1.5 + a.dobCompat.score))
      .map((r) => r.num);

    const astroPowerNums = numberRows
      .filter((r) => r.astroStatus === 'power')
      .sort((a, b) => b.astroScore - a.astroScore)
      .map((r) => r.num);

    const astroSupportiveNums = numberRows
      .filter((r) => r.astroStatus === 'power' || r.astroStatus === 'supportive')
      .sort((a, b) => (b.astroScore * 1.5 + b.dobCompat.score) - (a.astroScore * 1.5 + a.dobCompat.score))
      .map((r) => r.num);

    const chartAvoidNums = numberRows
      .filter((r) => r.astroStatus === 'avoid')
      .sort((a, b) => a.astroScore - b.astroScore)
      .map((r) => r.num);

    const strictTargetNums = doubleMatchNums.length > 0 ? doubleMatchNums : astroSupportiveNums;
    const strictModeTier = doubleMatchNums.length > 0 ? 'double_match' : 'astro_supportive';
    const starSyllablesEn = NAKSHATRA_PADA_SYLLABLES_EN[moonNak] || [];
    const starSyllablesTa = NAKSHATRA_PADA_SYLLABLES_TA[moonNak] || [];
    const padaIdx = Math.max(0, Math.min(3, (Number(moonPada) || 1) - 1));
    const padaSyllableEn = starSyllablesEn[padaIdx] || '';
    const padaSyllableTa = starSyllablesTa[padaIdx] || '';

    return {
      valid: true,
      dob,
      dobTime,
      placeName,
      lagnaRasi,
      lagnaEn: RASHIS[lagnaRasi]?.en || '—',
      lagnaTa: RASHIS[lagnaRasi]?.ta || '—',
      moonRasi,
      moonRasiEn: RASHIS[moonRasi]?.en || '—',
      moonRasiTa: RASHIS[moonRasi]?.ta || '—',
      moonNak,
      moonPada,
      nakshatraNameEn: NAKSHATRAS[moonNak]?.en || '—',
      nakshatraNameTa: NAKSHATRAS[moonNak]?.ta || '—',
      nakshatraEn: `${NAKSHATRAS[moonNak]?.en || '—'} (Pada ${moonPada})`,
      nakshatraTa: `${NAKSHATRAS[moonNak]?.ta || '—'} (${moonPada}-ம் பாதம்)`,
      padaSyllableEn,
      padaSyllableTa,
      starSyllablesEn,
      starSyllablesTa,
      yogiNum: yogiId ? PLANET_ID_TO_NUM[yogiId] : null,
      yogiEn: yogiAvayogi.yogiEn || '—',
      yogiTa: yogiAvayogi.yogiTa || '—',
      avayogiNum: avayogiId ? PLANET_ID_TO_NUM[avayogiId] : null,
      avayogiEn: yogiAvayogi.avayogiEn || '—',
      avayogiTa: yogiAvayogi.avayogiTa || '—',
      runningDashaEn: curDasha?.textEn || '—',
      runningDashaTa: curDasha?.textTa || '—',
      mdNum: mdId ? PLANET_ID_TO_NUM[mdId] : null,
      bhNum: bhId ? PLANET_ID_TO_NUM[bhId] : null,
      numberMatrix,
      numberRows,
      doubleMatchNums,
      astroPowerNums,
      astroSupportiveNums,
      strictTargetNums,
      strictModeTier,
      chartAvoidNums,
    };
  } catch {
    return null;
  }
}

/**
 * Evaluate any single Numerology digit (1..9) alongside its DOB compatibility & D1 Horoscope profile.
 */
export function evaluateNumberWithAstro(singleDigit, dobCompat, astroProfile) {
  if (!astroProfile?.valid || !singleDigit) return null;
  const entry = astroProfile.numberMatrix?.[singleDigit];
  if (!entry) return null;

  const conciseWarnEn = entry.isAvayogi
    ? 'Avayogi'
    : entry.isDebilitated
      ? 'Debilitated'
      : entry.primaryReasonEn;
  const conciseWarnTa = entry.isAvayogi
    ? 'அவயோகி'
    : entry.isDebilitated
      ? 'நீசம்'
      : entry.primaryReasonTa;

  if (entry.astroStatus === 'avoid') {
    return {
      tier: 'caution',
      tone: 'rose',
      badgeEn: `Chart Caution · ${conciseWarnEn}`,
      badgeTa: `ஜாதக எச்சரிக்கை · ${conciseWarnTa}`,
      shortEn: `Caution · ${conciseWarnEn}`,
      shortTa: `எச்சரிக்கை · ${conciseWarnTa}`,
      detailEn: `${entry.planetEn} (${entry.rasiEn}, ${entry.houseNum}H · ${entry.dignityEn}) — ${entry.primaryReasonEn}`,
      detailTa: `${entry.planetTa} (${entry.rasiTa}, ${entry.houseNum}H · ${entry.dignityTa}) — ${entry.primaryReasonTa}`,
      entry,
    };
  }

  if (dobCompat?.score >= 80 && (entry.astroStatus === 'power' || entry.astroStatus === 'supportive')) {
    return {
      tier: 'double_match',
      tone: 'emerald',
      badgeEn: 'Horoscope Match',
      badgeTa: 'ஜாதகப் பொருத்தம்',
      shortEn: 'Horoscope Match',
      shortTa: 'ஜாதகப் பொருத்தம்',
      detailEn: `${entry.planetEn} (${entry.rasiEn}, ${entry.houseNum}H · ${entry.dignityEn}) — ${entry.primaryReasonEn}`,
      detailTa: `${entry.planetTa} (${entry.rasiTa}, ${entry.houseNum}H · ${entry.dignityTa}) — ${entry.primaryReasonTa}`,
      entry,
    };
  }

  if (entry.astroStatus === 'power') {
    return {
      tier: 'astro_strong',
      tone: 'emerald',
      badgeEn: 'Chart Strong',
      badgeTa: 'ஜாதக பலம்',
      shortEn: 'Chart Strong',
      shortTa: 'ஜாதக பலம்',
      detailEn: `${entry.planetEn} (${entry.rasiEn}, ${entry.houseNum}H · ${entry.dignityEn}) — ${entry.primaryReasonEn}`,
      detailTa: `${entry.planetTa} (${entry.rasiTa}, ${entry.houseNum}H · ${entry.dignityTa}) — ${entry.primaryReasonTa}`,
      entry,
    };
  }

  if (entry.astroStatus === 'supportive') {
    return {
      tier: 'supportive',
      tone: 'emerald',
      badgeEn: 'Chart Supportive',
      badgeTa: 'ஜாதக ஆதரவு',
      shortEn: 'Chart Supportive',
      shortTa: 'ஜாதக ஆதரவு',
      detailEn: `${entry.planetEn} (${entry.rasiEn}, ${entry.houseNum}H · ${entry.dignityEn}) — ${entry.primaryReasonEn}`,
      detailTa: `${entry.planetTa} (${entry.rasiTa}, ${entry.houseNum}H · ${entry.dignityTa}) — ${entry.primaryReasonTa}`,
      entry,
    };
  }

  return {
    tier: 'neutral',
    tone: 'amber',
    badgeEn: 'Chart Neutral',
    badgeTa: 'சமநிலை',
    shortEn: 'Chart Neutral',
    shortTa: 'சமநிலை',
    detailEn: `${entry.planetEn} (${entry.rasiEn}, ${entry.houseNum}H · ${entry.dignityEn}) — ${entry.primaryReasonEn}`,
    detailTa: `${entry.planetTa} (${entry.rasiTa}, ${entry.houseNum}H · ${entry.dignityTa}) — ${entry.primaryReasonTa}`,
    entry,
  };
}
