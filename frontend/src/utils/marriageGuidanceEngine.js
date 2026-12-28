/**
 * Suddha Thirukanitha Marriage Guidance Engine (Vivaha & Kalathra Jyotish — D1 + D9 Navamsa)
 * Single-horoscope marriage analysis:
 * 1. Marriage Readiness & Strength Score (7th, 2nd, 8th, 12th, D9 Navamsa, Kalathra Karaka)
 * 2. Marriage Timing & Golden Windows (Vimshottari Dasha/Bhukti + Jupiter/Saturn Transit Check)
 * 3. Love vs. Arranged Marriage Indicator
 * 4. Future Spouse Profile, Direction & Jaimini Darakaraka
 * 5. Doshas, Delay Factors & Positive Vivaha Yogas (Chevvai, Rahu-Ketu, Punarphoo, Kalathra, Upapada)
 * 6. Marital Harmony, Longevity & Guidance (2H, 7H, 8H, 12H, D9)
 * 7. Personalized Remedies & Pariharam
 */
import * as Astronomy from 'astronomy-engine';
import { RASHIS, NAKSHATRAS, getPlanetDignityBilingual } from './thirukanithaEngine.js';

export function formatOrdinal(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return String(n ?? '');
  const mod100 = Math.abs(num) % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  const mod10 = Math.abs(num) % 10;
  if (mod10 === 1) return `${num}st`;
  if (mod10 === 2) return `${num}nd`;
  if (mod10 === 3) return `${num}rd`;
  return `${num}th`;
}

// Classical South Indian 27-Nakshatra metadata aligned with Astrojit Matchmaking Portal (backend/astroEngine.js)
// rajju: 0=Paada, 1=Kati(Thodai), 2=Nabhi(Udara), 3=Kantha, 4=Siro(Sirasu)
// rajjuDir: 'Aroha' | 'Avaroha' | 'Center'
// gana: 0=Deva, 1=Manushya, 2=Rakshasa
const RAJJU_NAMES = [
  { en: 'Paada Rajju', ta: 'பாத ரஜ்ஜு' },
  { en: 'Kati Rajju', ta: 'கடி ரஜ்ஜு' },
  { en: 'Nabhi Rajju', ta: 'நாபி ரஜ்ஜு' },
  { en: 'Kantha Rajju', ta: 'கண்ட ரஜ்ஜு' },
  { en: 'Siro Rajju', ta: 'சிரோ ரஜ்ஜு' },
];

const NAKSHATRA_PORUTHAM_META = [
  { rasi: 0,  gana: 0, yoni: 'Horse',    sex: 'M', rajju: 0, dir: 'Aroha' },   // 0  Ashwini
  { rasi: 0,  gana: 1, yoni: 'Elephant', sex: 'M', rajju: 1, dir: 'Aroha' },   // 1  Bharani
  { rasi: 0,  gana: 2, yoni: 'Sheep',    sex: 'F', rajju: 2, dir: 'Aroha' },   // 2  Krittika
  { rasi: 1,  gana: 1, yoni: 'Serpent',  sex: 'M', rajju: 3, dir: 'Aroha' },   // 3  Rohini
  { rasi: 1,  gana: 0, yoni: 'Serpent',  sex: 'F', rajju: 4, dir: 'Center' },  // 4  Mrigashira
  { rasi: 2,  gana: 1, yoni: 'Dog',      sex: 'F', rajju: 3, dir: 'Avaroha' }, // 5  Ardra
  { rasi: 2,  gana: 0, yoni: 'Cat',      sex: 'F', rajju: 2, dir: 'Avaroha' }, // 6  Punarvasu
  { rasi: 3,  gana: 0, yoni: 'Sheep',    sex: 'M', rajju: 1, dir: 'Avaroha' }, // 7  Pushya
  { rasi: 3,  gana: 2, yoni: 'Cat',      sex: 'M', rajju: 0, dir: 'Avaroha' }, // 8  Ashlesha
  { rasi: 4,  gana: 2, yoni: 'Rat',      sex: 'M', rajju: 0, dir: 'Aroha' },   // 9  Magha
  { rasi: 4,  gana: 1, yoni: 'Rat',      sex: 'F', rajju: 1, dir: 'Aroha' },   // 10 Purva Phalguni
  { rasi: 4,  gana: 1, yoni: 'Cow',      sex: 'M', rajju: 2, dir: 'Aroha' },   // 11 Uttara Phalguni
  { rasi: 5,  gana: 0, yoni: 'Buffalo',  sex: 'F', rajju: 3, dir: 'Aroha' },   // 12 Hasta
  { rasi: 5,  gana: 2, yoni: 'Tiger',    sex: 'F', rajju: 4, dir: 'Center' },  // 13 Chitra
  { rasi: 6,  gana: 0, yoni: 'Buffalo',  sex: 'M', rajju: 3, dir: 'Avaroha' }, // 14 Swati
  { rasi: 6,  gana: 2, yoni: 'Tiger',    sex: 'M', rajju: 2, dir: 'Avaroha' }, // 15 Vishakha
  { rasi: 7,  gana: 0, yoni: 'Deer',     sex: 'F', rajju: 1, dir: 'Avaroha' }, // 16 Anuradha
  { rasi: 7,  gana: 2, yoni: 'Deer',     sex: 'M', rajju: 0, dir: 'Avaroha' }, // 17 Jyeshtha
  { rasi: 8,  gana: 2, yoni: 'Dog',      sex: 'M', rajju: 0, dir: 'Aroha' },   // 18 Mula
  { rasi: 8,  gana: 1, yoni: 'Monkey',   sex: 'M', rajju: 1, dir: 'Aroha' },   // 19 Purva Ashadha
  { rasi: 8,  gana: 1, yoni: 'Mongoose', sex: 'M', rajju: 2, dir: 'Aroha' },   // 20 Uttara Ashadha
  { rasi: 9,  gana: 0, yoni: 'Monkey',   sex: 'F', rajju: 3, dir: 'Aroha' },   // 21 Shravana
  { rasi: 9,  gana: 2, yoni: 'Lion',     sex: 'F', rajju: 4, dir: 'Center' },  // 22 Dhanishta
  { rasi: 10, gana: 2, yoni: 'Horse',    sex: 'F', rajju: 3, dir: 'Avaroha' }, // 23 Shatabhisha
  { rasi: 10, gana: 1, yoni: 'Lion',     sex: 'M', rajju: 2, dir: 'Avaroha' }, // 24 Purva Bhadrapada
  { rasi: 11, gana: 1, yoni: 'Cow',      sex: 'F', rajju: 1, dir: 'Avaroha' }, // 25 Uttara Bhadrapada
  { rasi: 11, gana: 0, yoni: 'Elephant', sex: 'F', rajju: 0, dir: 'Avaroha' }, // 26 Revati
];

const ENEMY_YONIS = [
  ['Monkey', 'Goat'], ['Monkey', 'Sheep'],
  ['Lion', 'Elephant'],
  ['Horse', 'Buffalo'],
  ['Cow', 'Tiger'],
  ['Rat', 'Cat'],
  ['Serpent', 'Rat'],
  ['Mongoose', 'Serpent'],
  ['Deer', 'Dog'],
];

// Classical 12 Vedha pairs (exact match with backend/astroEngine.js)
const VEDHAI_PAIRS = [
  [0, 17], [1, 16], [2, 15], [3, 14], [5, 21], [6, 20],
  [7, 19], [8, 18], [9, 26], [10, 25], [11, 24], [12, 23],
];

// Classical Vashya Rasi table (0-indexed Rasis, exact match with backend/astroEngine.js)
const VASHYA_RASI_MAP = {
  0: [4, 7],   // Aries -> Leo, Scorpio
  1: [3, 6],   // Taurus -> Cancer, Libra
  2: [5],      // Gemini -> Virgo
  3: [7, 8],   // Cancer -> Scorpio, Sagittarius
  4: [6, 11],  // Leo -> Libra, Pisces
  5: [1, 11],  // Virgo -> Taurus, Pisces
  6: [9],      // Libra -> Capricorn
  7: [3, 5],   // Scorpio -> Cancer, Virgo
  8: [11],     // Sagittarius -> Pisces
  9: [0, 10],  // Capricorn -> Aries, Aquarius
  10: [11],    // Aquarius -> Pisces
  11: [9],     // Pisces -> Capricorn
};

const SUBHA_SHASHTASHTAKAM_PAIRS = [
  [0, 7], [7, 0],   // Aries & Scorpio
  [1, 6], [6, 1],   // Taurus & Libra
  [2, 9], [9, 2],   // Gemini & Capricorn
  [3, 8], [8, 3],   // Cancer & Sagittarius
  [4, 11], [11, 4], // Leo & Pisces
];

const JANMA_STARS_PERMITTED = new Set([3, 5, 9, 12, 15, 16, 18, 25, 26]); // Rohini, Ardra, Magha, Hasta, Vishakha, Anuradha, Mula, Uttara Bhadrapada, Revati

function hasVedhaiConflict(a, b) {
  return VEDHAI_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

function isEnemyYoniPair(y1, y2) {
  return ENEMY_YONIS.some(([a, b]) => (y1 === a && y2 === b) || (y1 === b && y2 === a));
}

export function getNakshatraLabel(nakIdx, lang = 'en') {
  const n = NAKSHATRAS[((nakIdx % 27) + 27) % 27];
  if (!n) return '---';
  if (lang === 'ta') return n.ta || n.en;
  if (lang === 'hi') return n.hi || n.en;
  if (lang === 'kn') return n.kn || n.en;
  if (lang === 'te') return n.te || n.en;
  if (lang === 'bn') return n.bn || n.en;
  return n.en;
}

function evaluatePartnerNakshatras(nativeNakIdx, nativeRasiIdx, isFemale) {
  const results = [];
  const goodDinaCounts = new Set([2, 4, 6, 8, 9, 11, 13, 15, 18, 20, 24, 26]);
  const mahendraCounts = new Set([4, 7, 10, 13, 16, 19, 22, 25]);
  const goodRashiDist = new Set([1, 3, 4, 7, 10, 11]);
  const devasGroup = new Set(['sun', 'moon', 'mars', 'jupiter']);
  const asurasGroup = new Set(['mercury', 'venus', 'saturn']);

  for (let candIdx = 0; candIdx < 27; candIdx++) {
    const candMeta = NAKSHATRA_PORUTHAM_META[candIdx];
    const candRasi = candMeta.rasi;
    const brideIdx = isFemale ? nativeNakIdx : candIdx;
    const groomIdx = isFemale ? candIdx : nativeNakIdx;
    const brideRasi = isFemale ? nativeRasiIdx : candRasi;
    const groomRasi = isFemale ? candRasi : nativeRasiIdx;
    const brideMeta = NAKSHATRA_PORUTHAM_META[brideIdx];
    const groomMeta = NAKSHATRA_PORUTHAM_META[groomIdx];

    const starDistance = ((groomIdx - brideIdx + 27) % 27) + 1;
    const rasiDiff = ((groomRasi - brideRasi + 12) % 12) + 1;

    // 1. Dina Porutham (1 pt)
    const isJanmaAuspicious = starDistance === 1 && (JANMA_STARS_PERMITTED.has(brideIdx) || JANMA_STARS_PERMITTED.has(groomIdx));
    const dinaPts = (goodDinaCounts.has(starDistance) || isJanmaAuspicious) ? 1 : 0;

    // 2. Gana Porutham (1 / 0.5 / 0)
    let ganaPts = 0;
    if (brideMeta.gana === groomMeta.gana) {
      ganaPts = 1;
    } else if ((brideMeta.gana === 0 && groomMeta.gana === 1) || (brideMeta.gana === 1 && groomMeta.gana === 0)) {
      ganaPts = 0.5;
    } else if (starDistance > 14) {
      ganaPts = 0.5;
    }

    // 3. Mahendra Porutham (1 pt)
    const mahendraPts = mahendraCounts.has(starDistance) ? 1 : 0;

    // 4. Stree Deergham (1 / 0.5 / 0)
    const streePts = starDistance >= 13 ? 1 : starDistance >= 7 ? 0.5 : 0;

    // 5. Yoni Porutham (1 / 0.5 / 0)
    let yoniPts = 0;
    if (brideMeta.yoni === groomMeta.yoni) {
      yoniPts = brideMeta.sex !== groomMeta.sex ? 1 : 0.5;
    } else if (!isEnemyYoniPair(brideMeta.yoni, groomMeta.yoni)) {
      yoniPts = 0.5;
    }

    // 6. Rasi Porutham (1 / 0.5 / 0)
    const isSubhaShashtashtakam =
      (rasiDiff === 6 || rasiDiff === 8) &&
      SUBHA_SHASHTASHTAKAM_PAIRS.some(([b, g]) => groomRasi === b && brideRasi === g);
    let rasiPts = 0;
    if (isSubhaShashtashtakam || goodRashiDist.has(rasiDiff)) {
      rasiPts = 1;
    } else if (rasiDiff === 5 || rasiDiff === 9) {
      rasiPts = 0.5;
    }

    // 7. Rasi Adhipathi Porutham (1 / 0.5 / 0)
    const bLord = SIGN_LORDS[brideRasi];
    const gLord = SIGN_LORDS[groomRasi];
    const lordsFriendly =
      bLord === gLord ||
      (devasGroup.has(bLord) && devasGroup.has(gLord)) ||
      (asurasGroup.has(bLord) && asurasGroup.has(gLord));
    let adhipathiPts = 0;
    if (lordsFriendly) {
      adhipathiPts = 1;
    } else if (bLord === 'jupiter' || gLord === 'jupiter' || bLord === 'mercury' || gLord === 'mercury') {
      adhipathiPts = 0.5;
    }

    // 8. Vashya Porutham (1 / 0)
    const vashyaPts =
      (VASHYA_RASI_MAP[brideRasi] || []).includes(groomRasi) ||
      (VASHYA_RASI_MAP[groomRasi] || []).includes(brideRasi)
        ? 1
        : 0;

    // 9. Rajju Porutham (1 / 0) — Aroha vs Avaroha opposite-direction exception matches backend/astroEngine.js
    const sameRajjuGroup = brideMeta.rajju === groomMeta.rajju;
    const isArohaAvarohaException = sameRajjuGroup && brideMeta.dir !== groomMeta.dir;
    const rajjuOk = !sameRajjuGroup || isArohaAvarohaException;
    const rajjuPts = rajjuOk ? 1 : 0;

    // 10. Vedha Porutham (1 / 0)
    const vedhai = hasVedhaiConflict(brideIdx, groomIdx);
    const vedhaiPts = vedhai ? 0 : 1;

    const score = Math.round((dinaPts + ganaPts + mahendraPts + streePts + yoniPts + rasiPts + adhipathiPts + vashyaPts + rajjuPts + vedhaiPts) * 10) / 10;

    const reasonsEn = [];
    const reasonsTa = [];
    if (!rajjuOk) {
      const rj = RAJJU_NAMES[brideMeta.rajju];
      reasonsEn.push(rj.en);
      reasonsTa.push(rj.ta);
    }
    if (vedhai) {
      reasonsEn.push('Vedhai');
      reasonsTa.push('வேதை');
    }
    if (rasiPts === 0) {
      reasonsEn.push(rasiDiff === 6 || rasiDiff === 8 ? '6/8 Rasi' : '2/12 Rasi');
      reasonsTa.push(rasiDiff === 6 || rasiDiff === 8 ? '6/8 ராசி' : '2/12 ராசி');
    }

    // Zero-contradiction buckets strictly matching UI headers:
    // Uttama: 7.5–10/10 (Rajju & Vedhai clear, auspicious Rasi)
    // Madhyama: 5.5–7/10 (Rajju & Vedhai clear, auspicious Rasi)
    let tier = 'avoid';
    if (rajjuOk && !vedhai && rasiPts > 0 && score >= 7.5) {
      tier = 'uttama';
    } else if (rajjuOk && !vedhai && rasiPts > 0 && score >= 5.5) {
      tier = 'madhyama';
    }

    results.push({
      nakIdx: candIdx,
      rasiIdx: candRasi,
      score,
      tier,
      sameRajju: !rajjuOk,
      vedhai,
      dinaOk: dinaPts > 0,
      rasiOk: rasiPts > 0,
      reasonsEn,
      reasonsTa,
    });
  }

  const uttama = results.filter((r) => r.tier === 'uttama').sort((a, b) => b.score - a.score || (b.dinaOk ? 1 : 0) - (a.dinaOk ? 1 : 0));
  const madhyama = results.filter((r) => r.tier === 'madhyama').sort((a, b) => b.score - a.score || (b.dinaOk ? 1 : 0) - (a.dinaOk ? 1 : 0));
  const avoid = results.filter((r) => r.sameRajju || r.vedhai).slice(0, 8);

  // Best Matching Partner Rasis (ranked by uttama + madhyama star density & Rasi harmony)
  const rasiScores = Array.from({ length: 12 }, (_, rIdx) => {
    const diff = ((rIdx - nativeRasiIdx + 12) % 12) + 1;
    const isSubha = SUBHA_SHASHTASHTAKAM_PAIRS.some(([a, b]) => a === nativeRasiIdx && b === rIdx);
    const isFriendlyAxis = [1, 3, 4, 5, 7, 9, 10, 11].includes(diff) || isSubha;
    const goodStars = results.filter((x) => x.rasiIdx === rIdx && x.tier !== 'avoid').length;
    const uttamaStars = results.filter((x) => x.rasiIdx === rIdx && x.tier === 'uttama').length;
    return {
      rasiIdx: rIdx,
      diff,
      isSubha,
      score: uttamaStars * 3 + goodStars * 2 + (isFriendlyAxis ? 2 : 0),
    };
  })
    .filter((x) => (![2, 6, 8, 12].includes(x.diff) || x.isSubha) && x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  return { uttama, madhyama, avoid, bestRasis: rasiScores };
}

export const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter',
];

export const PLANET_NAMES = {
  sun:     { en: 'Sun',     ta: 'சூரியன்',   hi: 'सूर्य',   kn: 'ಸೂರ್ಯ',  te: 'సూర్యుడు', bn: 'সূর্য' },
  moon:    { en: 'Moon',    ta: 'சந்திரன்',  hi: 'चंद्र',  kn: 'ಚಂದ್ರ',  te: 'చంద్రుడు', bn: 'চন্দ্র' },
  mars:    { en: 'Mars',    ta: 'செவ்வாய்',  hi: 'मंगल',  kn: 'ಮಂಗಳ',  te: 'కుజుడు',   bn: 'মঙ্গল' },
  mercury: { en: 'Mercury', ta: 'புதன்',     hi: 'बुध',    kn: 'ಬುಧ',   te: 'బుధుడు',   bn: 'বুধ' },
  jupiter: { en: 'Jupiter', ta: 'குரு',      hi: 'गुरु',   kn: 'ಗುರು',   te: 'గురువు',   bn: 'বৃহস্পতি' },
  venus:   { en: 'Venus',   ta: 'சுக்கிரன்', hi: 'शुक्र',  kn: 'ಶುಕ್ರ',  te: 'శుక్రుడు', bn: 'শুক্র' },
  saturn:  { en: 'Saturn',  ta: 'சனி',       hi: 'शनि',    kn: 'ಶನಿ',    te: 'శని',      bn: 'শনি' },
  rahu:    { en: 'Rahu',    ta: 'ராகு',      hi: 'राहु',   kn: 'ರಾಹು',  te: 'రాహువు',   bn: 'রাহু' },
  ketu:    { en: 'Ketu',    ta: 'கேது',      hi: 'केतु',   kn: 'ಕೇತು',   te: 'కేతువు',   bn: 'কেতু' },
};

export const RASI_DIRECTIONS = [
  { en: 'East',       ta: 'கிழக்கு',   hi: 'पूर्व',   kn: 'ಪೂರ್ವ',    te: 'తూర్పు',    bn: 'পূর্ব' },   // Aries
  { en: 'South',      ta: 'தெற்கு',     hi: 'दक्षिण',  kn: 'ದಕ್ಷಿಣ',   te: 'దక్షిణం',   bn: 'দক্ষিণ' },  // Taurus
  { en: 'West',       ta: 'மேற்கு',     hi: 'पश्चिम',  kn: 'ಪಶ್ಚಿಮ',   te: 'పడమర',      bn: 'পশ্চিম' },  // Gemini
  { en: 'North',      ta: 'வடக்கு',     hi: 'उत्तर',   kn: 'ಉತ್ತರ',    te: 'ఉత్తరం',    bn: 'উত্তর' },   // Cancer
  { en: 'East',       ta: 'கிழக்கு',   hi: 'पूर्व',   kn: 'ಪೂರ್ವ',    te: 'తూర్పు',    bn: 'পূর্ব' },   // Leo
  { en: 'South',      ta: 'தெற்கு',     hi: 'दक्षिण',  kn: 'ದಕ್ಷಿಣ',   te: 'దక్షిణం',   bn: 'দক্ষিণ' },  // Virgo
  { en: 'West',       ta: 'மேற்கு',     hi: 'पश्चिम',  kn: 'ಪಶ್ಚಿಮ',   te: 'పడమర',      bn: 'পশ্চিম' },  // Libra
  { en: 'North',      ta: 'வடக்கு',     hi: 'उत्तर',   kn: 'ಉತ್ತರ',    te: 'ఉత్తరం',    bn: 'উত্তর' },   // Scorpio
  { en: 'North-East', ta: 'வடகிழக்கு', hi: 'ईशान्य',  kn: 'ಈಶಾನ್ಯ',   te: 'ఈశాన్యం',   bn: 'উত্তর-পূর্ব' }, // Sagittarius
  { en: 'South-East', ta: 'தென்கிழக்கு', hi: 'आग्नेय', kn: 'ಆಗ್ನೇಯ',   te: 'ఆగ్నేయం',   bn: 'দक्षिण-পূর্ব' }, // Capricorn
  { en: 'South-West', ta: 'தென்மேற்கு', hi: 'नैऋत्य',  kn: 'ನೈಋತ್ಯ',   te: 'నైరుతి',    bn: 'দক্ষিণ-পশ্চিম' }, // Aquarius
  { en: 'North-West', ta: 'வடமேற்கு',  hi: 'वायव्य',  kn: 'ವಾಯುವ್ಯ',  te: 'వాయువ్యం',  bn: 'উত্তর-পশ্চিম' }, // Pisces
];

export const SPOUSE_PLANET_PROFILES = {
  sun: {
    traitsEn: 'Confident, dignified, principled, self-respecting, and from a respected family background.',
    traitsTa: 'தன்னம்பிக்கை, கௌரவம், நேர்மை மற்றும் மதிப்புமிக்க குடும்பப் பின்னணி கொண்டவர்.',
    careerEn: 'Government service, administration, medicine, management, or leadership roles.',
    careerTa: 'அரசுப் பணி, நிர்வாகம், மருத்துவம் அல்லது தலைமைப் பொறுப்புகள்.',
    adviceEn: 'Mutual respect and avoiding ego clashes keep the marriage radiant and strong.',
    adviceTa: 'பரஸ்பர மரியாதையும் ஈகோ இல்லாத அணுகுமுறையும் இல்லறத்தை வலுப்படுத்தும்.',
  },
  moon: {
    traitsEn: 'Caring, emotionally warm, family-oriented, intuitive, and gentle in speech.',
    traitsTa: 'அன்பு, பாசம், குடும்பப் பற்று, மென்மையான பேச்சு மற்றும் உணர்வுபூர்வமான குணம்.',
    careerEn: 'Healthcare, hospitality, teaching, HR, counselling, or public-facing professions.',
    careerTa: 'மருத்துவம், விருந்தோம்பல், கல்வி, HR அல்லது மக்கள் தொடர்புத் துறை.',
    adviceEn: 'Consistent emotional reassurance and quality family time deepen lifelong bond.',
    adviceTa: 'அன்பான உரையாடலும் குடும்பத்துடன் செலவிடும் நேரமும் உறவை மேம்படுத்தும்.',
  },
  mars: {
    traitsEn: 'Energetic, protective, decisive, courageous, and straightforward in action.',
    traitsTa: 'சுறுசுறுப்பு, பாதுகாப்பு உணர்வு, துணிச்சல் மற்றும் நேரடியான குணம் கொண்டவர்.',
    careerEn: 'Engineering, defence, surgery, real estate, sports, tech, or entrepreneurship.',
    careerTa: 'பொறியியல், பாதுகாப்பு, அறுவை சிகிச்சை, ரியல் எஸ்டேட் அல்லது தொழில்முனைவு.',
    adviceEn: 'Practice calm communication during disagreements; patience turns passion into devotion.',
    adviceTa: 'கருத்து வேறுபாடுகளில் அமைதியாகப் பேசுவது இல்லற ஒற்றுமையை நிலைநிறுத்தும்.',
  },
  mercury: {
    traitsEn: 'Youthful, articulate, witty, adaptable, intelligent, and communicative.',
    traitsTa: 'இளமையான தோற்றம், புத்திசாலித்தனம், நகைச்சுவை உணர்வு மற்றும் இனிமையான பேச்சு.',
    careerEn: 'IT, software, finance, CA, media, business, analytics, or education.',
    careerTa: 'ஐடி, மென்பொருள், நிதி, CA, ஊடகம், வியாபாரம் அல்லது கல்வித் துறை.',
    adviceEn: 'Open dialogue, shared learning, and travel keep the relationship fresh and joyful.',
    adviceTa: 'வெளிப்படையான பேச்சும் இணைந்து கற்கும் ஆர்வமும் உறவை மகிழ்ச்சியாக வைக்கும்.',
  },
  jupiter: {
    traitsEn: 'Wise, ethical, generous, spiritual, supportive, and deeply committed to family values.',
    traitsTa: 'அறிவு, நன்னடத்தை, தாராள மனப்பான்மை, ஆன்மீகம் மற்றும் குடும்ப மதிப்புகளில் உறுதி.',
    careerEn: 'Law, banking, finance, teaching, advisory, academia, or senior corporate roles.',
    careerTa: 'சட்டம், வங்கி, நிதி, பேராசிரியர், ஆலோசனை அல்லது உயர் நிர்வாகப் பணி.',
    adviceEn: 'Shared dharmic values, gratitude, and mutual counsel bring lasting prosperity.',
    adviceTa: 'நல்லொழுக்கமும் பரஸ்பர ஆலோசனையும் இல்லறத்தில் நீடித்த வளத்தைத் தரும்.',
  },
  venus: {
    traitsEn: 'Charming, artistic, affectionate, refined in taste, and harmony-loving.',
    traitsTa: 'கவர்ச்சியான தோற்றம், கலை உணர்வு, அன்பான சுபாவம் மற்றும் அமைதியை விரும்புபவர்.',
    careerEn: 'Design, fashion, media, architecture, hospitality, luxury, or finance.',
    careerTa: 'வடிவமைப்பு, பேஷன், ஊடகம், கட்டிடக்கலை, விருந்தோம்பல் அல்லது நிதித் துறை.',
    adviceEn: 'Appreciation, romantic gestures, and a peaceful home environment nurture bliss.',
    adviceTa: 'பாராட்டுதலும் அழகான குடும்பச் சூழலும் இல்லற மகிழ்ச்சியை இரட்டிப்பாக்கும்.',
  },
  saturn: {
    traitsEn: 'Mature, loyal, hardworking, dependable, realistic, and deeply responsible.',
    traitsTa: 'முதிர்ச்சி, விசுவாசம், கடின உழைப்பு, நம்பகத்தன்மை மற்றும் பொறுப்புணர்வு கொண்டவர்.',
    careerEn: 'Core engineering, law, operations, infrastructure, government, or long-term business.',
    careerTa: 'பொறியியல், சட்டம், நிர்வாகம், உள்கட்டமைப்பு அல்லது நிலையான தொழில்.',
    adviceEn: 'Patience in the early years rewards you with an exceptionally loyal, enduring bond.',
    adviceTa: 'ஆரம்ப ஆண்டுகளில் பொறுமை காத்தால் வாழ்நாள் முழுவதும் உறுதியான துணை கிடைக்கும்.',
  },
  rahu: {
    traitsEn: 'Modern, ambitious, unconventional, bold, and open to global or cross-cultural outlook.',
    traitsTa: 'நவீன சிந்தனை, உயர்ந்த லட்சியம், துணிச்சல் மற்றும் பரந்த உலகப் பார்வை கொண்டவர்.',
    careerEn: 'Emerging tech, AI, aviation, foreign MNCs, media, research, or international trade.',
    careerTa: 'நவீன தொழில்நுட்பம், AI, வெளிநாட்டு நிறுவனம், ஊடகம் அல்லது சர்வதேச வணிகம்.',
    adviceEn: 'Clarity, honesty, and grounded expectations prevent misunderstandings.',
    adviceTa: 'வெளிப்படைத்தன்மையும் தெளிவான புரிதலும் உறவில் நம்பிக்கையை வளர்க்கும்.',
  },
  ketu: {
    traitsEn: 'Spiritual, introspective, modest, intuitive, and detached from superficial show.',
    traitsTa: 'ஆன்மீக நாட்டம், எளிமை, உள்ளுணர்வு மற்றும் ஆழமான சிந்தனை கொண்டவர்.',
    careerEn: 'Research, healing, spirituality, coding, investigation, or specialized crafts.',
    careerTa: 'ஆராய்ச்சி, மருத்துவம், ஆன்மீகம், மென்பொருள் அல்லது சிறப்புத் திறன் துறைகள்.',
    adviceEn: 'Respecting personal space and sharing spiritual goals builds deep soul connection.',
    adviceTa: 'ஒருவருக்கொருவர் சுதந்திரத்தை மதிப்பதும் ஆன்மீகப் பகிர்வும் ஆழமான பிணைப்பைத் தரும்.',
  },
};

export function getPlanetLabel(id, lang = 'en') {
  const rec = PLANET_NAMES[id];
  if (!rec) return id || '---';
  return rec[lang] || rec.en;
}

export function getRasiLabel(rasiIdx, lang = 'en') {
  const r = RASHIS[rasiIdx];
  if (!r) return '---';
  if (lang === 'ta') return r.ta || r.en;
  if (lang === 'hi') return r.hi || r.en;
  if (lang === 'kn') return r.kn || r.en;
  if (lang === 'te') return r.te || r.en;
  if (lang === 'bn') return r.bn || r.en;
  return r.en;
}

export function getDirectionLabel(rasiIdx, lang = 'en') {
  const d = RASI_DIRECTIONS[((rasiIdx % 12) + 12) % 12];
  return d?.[lang] || d?.en || 'East';
}

function dignityScoreFromKey(rawKey) {
  const k = String(rawKey || '').toLowerCase();
  if (k === 'utcha' || k === 'utcha_aatchi' || k === 'exalted') return 95;
  if (k === 'moolatrikona' || k === 'aatchi' || k === 'own') return 86;
  if (k === 'natpu' || k === 'friend') return 74;
  if (k === 'samam' || k === 'neutral') return 58;
  if (k === 'pagai' || k === 'enemy') return 42;
  if (k === 'neecha' || k === 'neecham' || k === 'debilitated') return 28;
  return 60;
}

function dignityScore(p) {
  if (!p) return 56;
  return dignityScoreFromKey(p.dignityKey);
}

function isBenefic(id) {
  return ['jupiter', 'venus', 'mercury', 'moon'].includes(id);
}

function isMalefic(id) {
  return ['saturn', 'mars', 'rahu', 'ketu', 'sun'].includes(id);
}

function parseDashaDate(str) {
  const s = String(str || '').trim();
  if (!s) return null;
  const parts = s.split(/[-/.]/).map((x) => parseInt(x, 10));
  if (parts.length !== 3 || parts.some((x) => !Number.isFinite(x))) return null;
  let y, m, d;
  if (parts[0] > 1900) {
    [y, m, d] = parts;
  } else {
    [d, m, y] = parts;
  }
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

// Exact Sidereal (Lahiri / Chitrapaksha) Jupiter & Saturn Rasi via VSOP87/JPL astronomy-engine
function getSiderealTransitRasi(dateObj, planet) {
  try {
    const dt = dateObj instanceof Date && !Number.isNaN(dateObj.getTime()) ? dateObj : new Date();
    const astroTime = Astronomy.MakeTime(dt);
    const T = astroTime.tt / 36525.0;
    const tilt = Astronomy.e_tilt(astroTime);
    const ayanamsha = 23.857092 + (5029.0966 * T + 1.11161 * T * T) / 3600.0 + tilt.dpsi / 3600.0;
    const body = planet === 'jupiter' ? Astronomy.Body.Jupiter : Astronomy.Body.Saturn;
    const lamTrop = Astronomy.Ecliptic(Astronomy.GeoVector(body, astroTime, true)).elon;
    const lamSid = ((lamTrop - ayanamsha) % 360 + 360) % 360;
    return Math.floor(lamSid / 30);
  } catch {
    const dy = (dateObj?.getUTCFullYear?.() || new Date().getUTCFullYear()) - 2026;
    if (planet === 'jupiter') return ((2 + Math.floor(dy * 1.0)) % 12 + 12) % 12;
    return ((11 + Math.floor((dy + 0.75) / 2.46)) % 12 + 12) % 12;
  }
}

function doesPlanetAspectRasi(fromRasi, targetRasi, planetId) {
  const diff = ((targetRasi - fromRasi + 12) % 12) + 1;
  if (diff === 1 || diff === 7) return true;
  if (planetId === 'jupiter' && (diff === 5 || diff === 9)) return true;
  if (planetId === 'saturn' && (diff === 3 || diff === 10)) return true;
  if (planetId === 'mars' && (diff === 4 || diff === 8)) return true;
  return false;
}

export function calculateMarriageGuidance(horoscope, birthData = {}) {
  if (!horoscope) return null;

  const summary = horoscope.summary || {};
  const planets = Array.isArray(horoscope.planets) ? horoscope.planets : [];
  const byId = {};
  planets.forEach((p) => {
    if (p?.id) byId[p.id] = p;
  });

  const genderRaw = String(birthData?.gender || summary?.gender || '').toLowerCase();
  const isFemale = genderRaw === 'female' || genderRaw === 'f' || genderRaw === 'பெண்';
  const karakaId = isFemale ? 'jupiter' : 'venus';

  const lagnaRasi = summary.lagnaRasi ?? byId.lagna?.rasi ?? 0;
  const moonRasi = byId.moon?.rasi ?? summary.rasiIndex ?? 0;
  const houseRasi = (h) => (lagnaRasi + h - 1) % 12;
  const houseLord = (h) => SIGN_LORDS[houseRasi(h)];
  const houseOfRasi = (r) => ((r - lagnaRasi + 12) % 12) + 1;

  const savArray =
    horoscope.ashtakavarga?.savPoints ||
    horoscope.ashtakavarga?.sav ||
    horoscope.ashtakavarga?.sarvashtakavarga ||
    horoscope.ashtakavarga?.totals ||
    [];
  const getSavBindus = (rasiIdx) => {
    const num = Number(savArray[rasiIdx]);
    return Number.isFinite(num) && num > 0 ? num : 28;
  };

  // 1. Core Marriage Houses (7th, 2nd, 5th, 8th, 11th, 12th)
  const houseDefs = [
    { h: 7, roleEn: 'Kalathra Sthana — Marriage, Spouse & Partnership', roleTa: 'களத்திர ஸ்தானம் — திருமணம் & வாழ்க்கைத் துணை' },
    { h: 2, roleEn: 'Kutumba Sthana — Family Expansion, Harmony & Wealth', roleTa: 'குடும்ப ஸ்தானம் — குடும்ப ஒற்றுமை & வளம்' },
    { h: 5, roleEn: 'Prema & Puthra — Romance, Affection & Emotional Bond', roleTa: 'காதல் & புத்திரம் — அன்பு, பாசம் & நெருக்கம்' },
    { h: 8, roleEn: 'Mangalya Sthana — Longevity of Marriage & Deep Trust', roleTa: 'மாங்கல்ய ஸ்தானம் — இல்லற ஆயுள் & ஆழமான நம்பிக்கை' },
    { h: 11, roleEn: 'Labha Sthana — Fulfillment of Wishes & Marriage Gain', roleTa: 'லாப ஸ்தானம் — விருப்ப நிறைவேற்றம் & திருமண யோகம்' },
    { h: 12, roleEn: 'Shayana Sukha — Intimacy, Comfort & Foreign Settlement', roleTa: 'சயன சுகம் — இல்லற இன்பம் & வெளிநாட்டு வாழ்க்கை' },
  ];

  const houseAnalysis = houseDefs.map((def) => {
    const rasiIdx = houseRasi(def.h);
    const lordId = SIGN_LORDS[rasiIdx];
    const lordPlanet = byId[lordId];
    const lordHouse = lordPlanet ? houseOfRasi(lordPlanet.rasi) : 1;
    const occupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === rasiIdx);
    const bindus = getSavBindus(rasiIdx);
    const lordDig = dignityScore(lordPlanet);
    const beneficBonus = occupants.some((p) => isBenefic(p.id)) ? 8 : 0;
    const maleficDrag = occupants.filter((p) => ['saturn', 'rahu', 'ketu'].includes(p.id)).length * 6;
    // House-lord placement factor (Kendra/Trikona boost vs 6/8/12 Dusthana moderation; own house in Dusthana is exempt)
    let placementAdj = 0;
    if ([1, 4, 5, 7, 9, 10].includes(lordHouse)) {
      placementAdj = 5;
    } else if ([2, 11].includes(lordHouse)) {
      placementAdj = 2;
    } else if ([6, 8, 12].includes(lordHouse) && lordHouse !== def.h) {
      placementAdj = lordDig >= 85 ? -6 : -12;
    }
    const strength = Math.round(
      Math.min(98, Math.max(25, lordDig * 0.56 + (bindus / 35) * 38 + beneficBonus - maleficDrag + placementAdj))
    );
    return {
      ...def,
      rasiIdx,
      lordId,
      lordPlanet,
      lordHouse,
      occupants,
      bindus,
      strength,
    };
  });

  const h7 = houseAnalysis.find((x) => x.h === 7);
  const h2 = houseAnalysis.find((x) => x.h === 2);
  const h5 = houseAnalysis.find((x) => x.h === 5);
  const h8 = houseAnalysis.find((x) => x.h === 8);
  const h11 = houseAnalysis.find((x) => x.h === 11);
  const h12 = houseAnalysis.find((x) => x.h === 12);

  // 2. D9 Navamsa Analysis
  const d9Boxes = horoscope.charts?.D9 || [];
  let d9LagnaRasi = lagnaRasi;
  const d9PlanetRasi = {};
  d9Boxes.forEach((box) => {
    (box.occupants || []).forEach((occ) => {
      const pid = typeof occ === 'string' ? occ : occ.id;
      if (pid === 'lagna') d9LagnaRasi = box.rasi;
      if (pid) d9PlanetRasi[pid] = box.rasi;
    });
  });
  const d9SeventhRasi = (d9LagnaRasi + 6) % 12;
  const d9SeventhLord = SIGN_LORDS[d9SeventhRasi];
  const d9SeventhOccupants = (d9Boxes.find((b) => b.rasi === d9SeventhRasi)?.occupants || [])
    .map((o) => (typeof o === 'string' ? o : o.id))
    .filter((id) => id && id !== 'lagna' && id !== 'mandi');

  const is7thLordVargottama = Boolean(byId[h7.lordId] && d9PlanetRasi[h7.lordId] === byId[h7.lordId].rasi);
  const isKarakaVargottama = Boolean(byId[karakaId] && d9PlanetRasi[karakaId] === byId[karakaId].rasi);
  const isMoonOrLagnaVargottama =
    d9LagnaRasi === lagnaRasi || Boolean(byId.moon && d9PlanetRasi.moon === byId.moon.rasi);
  const karakaScore = dignityScore(byId[karakaId]);

  // Evaluate actual D9 Navamsa sign dignities (not D1) for the 3 classical Navamsa marriage pillars
  const d9DignityScore = (pid) => {
    const r = d9PlanetRasi[pid];
    if (typeof r !== 'number') return dignityScore(byId[pid]);
    return dignityScoreFromKey(getPlanetDignityBilingual(pid, r)?.key);
  };
  const d1H7LordInD9Score = d9DignityScore(h7.lordId);
  const d9H7LordInD9Score = d9DignityScore(d9SeventhLord);
  const karakaInD9Score = d9DignityScore(karakaId);

  const d9HasBenefic = d9SeventhOccupants.some(isBenefic);
  const d9MaleficCount = d9SeventhOccupants.filter((id) => ['saturn', 'mars', 'rahu', 'ketu'].includes(id)).length;
  const d9OccAdj = (d9HasBenefic ? 8 : d9MaleficCount === 0 ? 3 : 0) - d9MaleficCount * 8;
  const d9VargottamaBonus =
    (is7thLordVargottama ? 12 : 0) +
    (isKarakaVargottama ? 10 : 0) +
    (isMoonOrLagnaVargottama ? 4 : 0);

  const d9Strength = Math.min(
    98,
    Math.max(
      25,
      Math.round(
        d1H7LordInD9Score * 0.40 +
        d9H7LordInD9Score * 0.35 +
        karakaInD9Score * 0.25 +
        d9OccAdj +
        d9VargottamaBonus
      )
    )
  );

  // 3. Overall Marriage Readiness & Strength Index
  const marriageScore = Math.min(
    97,
    Math.max(
      38,
      Math.round(h7.strength * 0.34 + d9Strength * 0.24 + karakaScore * 0.20 + h2.strength * 0.12 + h8.strength * 0.10)
    )
  );

  // 4. Doshas & Delay Factors
  const doshas = [];
  const marsHouse = byId.mars ? houseOfRasi(byId.mars.rasi) : 0;
  const marsFromMoon = byId.mars ? (((byId.mars.rasi - moonRasi + 12) % 12) + 1) : 0;
  const chevvaiHouses = [2, 4, 7, 8, 12];
  const hasChevvaiLagna = chevvaiHouses.includes(marsHouse);
  const hasChevvaiMoon = chevvaiHouses.includes(marsFromMoon);

  const marsDignityKey = String(byId.mars?.dignityKey || '').toLowerCase();
  const marsStrongDignity = ['aatchi', 'own', 'utcha', 'exalted', 'moolatrikona'].includes(marsDignityKey);
  const marsJupiterBless = Boolean(
    byId.mars &&
    byId.jupiter &&
    (byId.mars.rasi === byId.jupiter.rasi || doesPlanetAspectRasi(byId.jupiter.rasi, byId.mars.rasi, 'jupiter'))
  );
  const marsIsLagnaLord = SIGN_LORDS[lagnaRasi] === 'mars'; // Aries (0) or Scorpio (7) Lagna
  const marsInCancerOrLeo = byId.mars && (byId.mars.rasi === 3 || byId.mars.rasi === 4);
  const chevvaiCancelled = Boolean(
    byId.mars && (marsStrongDignity || marsJupiterBless || marsIsLagnaLord || marsInCancerOrLeo)
  );

  if (hasChevvaiLagna || hasChevvaiMoon) {
    const cancelReasonsEn = [];
    const cancelReasonsTa = [];
    if (marsStrongDignity) {
      cancelReasonsEn.push('strong own/exalted sign dignity');
      cancelReasonsTa.push('ஆட்சி/உச்ச பலம்');
    }
    if (marsJupiterBless) {
      cancelReasonsEn.push('benefic Jupiter aspect/conjunction');
      cancelReasonsTa.push('குருவின் சுப பார்வை/சேர்க்கை');
    }
    if (marsIsLagnaLord) {
      cancelReasonsEn.push('Mars being the Lagna Lord (Lagnesha exception)');
      cancelReasonsTa.push('லக்னாதிபதியாக செவ்வாய் அமைவது');
    }
    if (marsInCancerOrLeo) {
      cancelReasonsEn.push(`Mars placed in ${getRasiLabel(byId.mars.rasi, 'en')} (classical sign exception)`);
      cancelReasonsTa.push(`${getRasiLabel(byId.mars.rasi, 'ta')} ராசியில் அமைவது (சாஸ்திர விதிவிலக்கு)`);
    }

    const chevvaiTagEn =
      hasChevvaiLagna && hasChevvaiMoon
        ? `Mars in ${marsHouse}H from Lagna / ${marsFromMoon}H from Moon`
        : hasChevvaiLagna
        ? `Mars in ${marsHouse}H`
        : `Mars in ${marsFromMoon}H from Moon`;
    const chevvaiTagTa =
      hasChevvaiLagna && hasChevvaiMoon
        ? `லக்னத்திற்கு ${marsHouse}-ம் / ராசிக்கு ${marsFromMoon}-ம் வீட்டில் செவ்வாய்`
        : hasChevvaiLagna
        ? `செவ்வாய் ${marsHouse}-ம் வீடு`
        : `ராசிக்கு ${marsFromMoon}-ம் வீட்டில் செவ்வாய்`;
    const chevvaiHouseEn = hasChevvaiLagna
      ? `${formatOrdinal(marsHouse)} house from Lagna`
      : `${formatOrdinal(marsFromMoon)} house from Moon`;
    const chevvaiHouseTa = hasChevvaiLagna
      ? `லக்னத்திற்கு ${marsHouse}-ம் வீட்டில்`
      : `சந்திர ராசிக்கு ${marsFromMoon}-ம் வீட்டில்`;

    doshas.push({
      id: 'chevvai',
      severity: chevvaiCancelled ? 'mild' : 'moderate',
      titleEn: chevvaiCancelled
        ? `Chevvai (Manglik) Dosha — Mitigated / Mild (${chevvaiTagEn})`
        : `Chevvai (Manglik) Dosha Present (${chevvaiTagEn})`,
      titleTa: chevvaiCancelled
        ? `செவ்வாய் தோஷம் — நிவர்த்தி / மிதமானது (${chevvaiTagTa})`
        : `செவ்வாய் தோஷம் உள்ளது (${chevvaiTagTa})`,
      descEn: chevvaiCancelled
        ? `Mars occupies a Manglik position (${chevvaiHouseEn}), but ${cancelReasonsEn.join(' and ')} classically softens its harsh intensity. Match with balanced Paavasamyam.`
        : `Mars in ${chevvaiHouseEn} (2/4/7/8/12 axis) creates high energy in relationships. Matching with a balanced Manglik/Paavasamyam chart ensures harmony.`,
      descTa: chevvaiCancelled
        ? `செவ்வாய் ${chevvaiHouseTa} இருந்தாலும், ${cancelReasonsTa.join(' மற்றும் ')} காரணமாக தோஷத்தின் தீவிரம் பெருமளவு குறைகிறது; சம பாவசாம்ய பொருத்தம் பார்க்கவும்.`
        : `செவ்வாய் ${chevvaiHouseTa} (2/4/7/8/12) இருப்பதால் பொருத்தமான செவ்வாய்/பாவசாம்ய ஜாதகத்துடன் இணைவது சிறந்த இல்லற அமைதியைத் தரும்.`,
    });
  }

  const rahuHouse = byId.rahu ? houseOfRasi(byId.rahu.rasi) : 0;
  const ketuHouse = byId.ketu ? houseOfRasi(byId.ketu.rasi) : 0;
  if ([1, 7, 2, 8].includes(rahuHouse) || [1, 7, 2, 8].includes(ketuHouse)) {
    doshas.push({
      id: 'rahu_ketu',
      severity: 'moderate',
      titleEn: `Rahu–Ketu Axis in Marriage Houses (Rahu ${rahuHouse}H / Ketu ${ketuHouse}H)`,
      titleTa: `ராகு-கேது தோஷ அமைப்பு (ராகு ${rahuHouse}-ம் வீடு / கேது ${ketuHouse}-ம் வீடு)`,
      descEn: 'Nodal placement across 1–7 or 2–8 axis can cause unconventional partner choices or delays in finalizing proposals.',
      descTa: '1-7 அல்லது 2-8 அச்சில் ராகு-கேது இருப்பது வரன் முடிவதில் தாமதம் அல்லது வித்தியாசமான துணையைக் குறிக்கும்.',
    });
  }

  const saturnHouse = byId.saturn ? houseOfRasi(byId.saturn.rasi) : 0;
  const saturnAspects7th = Boolean(byId.saturn && doesPlanetAspectRasi(byId.saturn.rasi, h7.rasiIdx, 'saturn'));
  const saturnOn7thLord = Boolean(
    byId.saturn &&
    byId[h7.lordId] &&
    (byId.saturn.rasi === byId[h7.lordId].rasi || doesPlanetAspectRasi(byId.saturn.rasi, byId[h7.lordId].rasi, 'saturn'))
  );
  const saturnMoonConj = Boolean(
    byId.saturn &&
    byId.moon &&
    (byId.saturn.rasi === byId.moon.rasi || doesPlanetAspectRasi(byId.saturn.rasi, byId.moon.rasi, 'saturn'))
  );
  const hasSaturnDelay = saturnHouse === 7 || saturnAspects7th || saturnOn7thLord;
  const has7thLordDusthana = [6, 8, 12].includes(h7.lordHouse);
  const isDelayed = hasSaturnDelay || has7thLordDusthana;

  if (hasSaturnDelay) {
    doshas.push({
      id: 'delay',
      severity: 'mild',
      titleEn: saturnMoonConj
        ? 'Saturn Delay & Punarphoo Influence (Mature & Stable Timing Yoga)'
        : 'Saturn Influence on 7th House / Lord (Delayed yet Stable Marriage)',
      titleTa: saturnMoonConj
        ? 'சனி-சந்திர புனர்பூ & தாமத திருமண அமைப்பு'
        : '7-ம் வீடு / அதிபதியுடன் சனி தொடர்பு (தாமதமானாலும் நிலையான திருமணம்)',
      descEn: 'Saturn connects with the 7th house or 7th lord; it does not deny marriage, but matures expectations and rewards steady effort with a loyal, long-lasting spouse.',
      descTa: 'சனி 7-ம் பாவம் அல்லது 7-ம் அதிபதியுடன் தொடர்பு கொள்வதால் திருமணம் சற்று தாமதமானாலும் விசுவாசமான, நீடித்த இல்லறம் அமையும்.',
    });
  }

  if (has7thLordDusthana) {
    const h7LordStrong = ['utcha', 'exalted', 'aatchi', 'own', 'moolatrikona'].includes(
      String(h7.lordPlanet?.dignityKey || '').toLowerCase()
    );
    const h7LordEn = getPlanetLabel(h7.lordId, 'en');
    const h7LordTa = getPlanetLabel(h7.lordId, 'ta');
    doshas.push({
      id: 'dusthana_7l',
      severity: h7LordStrong ? 'mild' : 'moderate',
      titleEn: `7th Lord ${h7LordEn} in ${formatOrdinal(h7.lordHouse)} House${h7LordStrong ? ' (Exalted/Strong — Gradual Maturity)' : ' (Dusthana Delay Factor)'}`,
      titleTa: `7-ம் அதிபதி ${h7LordTa} ${h7.lordHouse}-ம் வீட்டில் அமைவு${h7LordStrong ? ' (உச்ச/ஆட்சி பலம் — தாமதமானாலும் சுபம்)' : ' (மறைவு ஸ்தான தாமத காரணி)'}`,
      descEn:
        h7.lordHouse === 12
          ? h7LordStrong
            ? `7th Lord ${h7LordEn} is placed in the 12th house (Shayana/Foreign sthana) in strong dignity, which may delay proposal finalization initially but supports comfort, harmony, or a distant/overseas spouse connection.`
            : `7th Lord ${h7LordEn} in the 12th house indicates gradual timing and often points to a spouse from a distant city or overseas link; thorough horoscope matching is advised.`
          : h7LordStrong
          ? `7th Lord ${h7LordEn} occupies the ${formatOrdinal(h7.lordHouse)} house with strong sign dignity, moderating initial delays and building lasting resilience in marriage.`
          : `7th Lord ${h7LordEn} in the ${formatOrdinal(h7.lordHouse)} house (Dusthana) can cause delays or extra scrutiny before finalizing proposals; D9 strength and proper compatibility matching bring stability.`,
      descTa:
        h7.lordHouse === 12
          ? h7LordStrong
            ? `7-ம் அதிபதி ${h7LordTa} 12-ம் வீட்டில் (சயன/வெளிநாட்டு ஸ்தானம்) உச்ச/ஆட்சி பலத்துடன் உள்ளதால் ஆரம்பத்தில் சற்று தாமதமானாலும் நல்ல இல்லற சுகம் மற்றும் வெளிமாநில/வெளிநாட்டு வரன் யோகம் உண்டாகும்.`
            : `7-ம் அதிபதி ${h7LordTa} 12-ம் வீட்டில் இருப்பதால் வரன் முடிவதில் சற்று தாமதமும் தொலைதூர/வெளிநாட்டுத் தொடர்புள்ள துணையும் அமைய வாய்ப்புள்ளது.`
          : h7LordStrong
          ? `7-ம் அதிபதி ${h7LordTa} ${h7.lordHouse}-ம் வீட்டில் பலத்துடன் இருப்பதால் ஆரம்பத் தடைகள் விலகி நிலையான திருமண வாழ்க்கை அமையும்.`
          : `7-ம் அதிபதி ${h7LordTa} ${h7.lordHouse}-ம் மறைவு ஸ்தானத்தில் உள்ளதால் வரன் தேர்வில் கூடுதல் கவனம் மற்றும் துல்லியமான பொருத்தம் அவசியம்.`,
    });
  }

  if (doshas.length === 0) {
    doshas.push({
      id: 'clean',
      severity: 'clear',
      titleEn: 'No Major Kalathra / Manglik Dosha Detected',
      titleTa: 'முக்கிய களத்திர / செவ்வாய் தோஷங்கள் இல்லை',
      descEn: 'The 7th house axis is free from heavy nodal or Mars afflictions, supporting smooth proposal finalization.',
      descTa: '7-ம் வீட்டு அச்சு கடுமையான தோஷங்கள் இன்றி சுத்தமாக உள்ளதால் திருமண முயற்சிகள் எளிதில் கைகூடும்.',
    });
  }

  // 5. Positive Marriage Yogas
  const yogas = [];
  if (is7thLordVargottama || isKarakaVargottama) {
    yogas.push({
      titleEn: 'Vargottama Kalathra Yoga (D1–D9 Alignment)',
      titleTa: 'வர்க்கோத்தம களத்திர யோகம் (ராசி & நவாம்ச பலம்)',
      descEn: 'Strong alignment between D1 Rasi and D9 Navamsa promises deep marital stability and support.',
      descTa: 'ராசி மற்றும் நவாம்சத்தில் ஒரே பலம் இருப்பது நீடித்த இல்லற ஒற்றுமையையும் வளத்தையும் தரும்.',
    });
  }
  if (byId.jupiter && doesPlanetAspectRasi(byId.jupiter.rasi, h7.rasiIdx, 'jupiter')) {
    yogas.push({
      titleEn: 'Guru Drishti on 7th House (Divine Protection)',
      titleTa: '7-ம் வீட்டில் குரு பார்வை (குரு பலம்)',
      descEn: 'Jupiter’s benefic glance on the 7th house cancels minor afflictions and blesses a wise, supportive partner.',
      descTa: 'குரு பகவானின் சுப பார்வை 7-ம் வீட்டில் விழுவதால் தோஷங்கள் விலகி நல்ல குணமுள்ள துணை அமையும்.',
    });
  }
  if ([1, 2, 4, 5, 7, 9, 10, 11].includes(h7.lordHouse)) {
    yogas.push({
      titleEn: 'Bhagya After Marriage (Post-Wedding Prosperity)',
      titleTa: 'திருமணத்திற்குப் பின் அதிர்ஷ்ட யோகம்',
      descEn: `7th Lord in the ${formatOrdinal(h7.lordHouse)} house activates career, financial growth, and social status after marriage.`,
      descTa: `7-ம் அதிபதி ${h7.lordHouse}-ம் வீட்டில் அமைந்திருப்பதால் திருமணத்திற்குப் பிறகு தொழில் மற்றும் பொருளாதார உயர்வு உண்டாகும்.`,
    });
  }
  if (h7.bindus >= 28) {
    yogas.push({
      titleEn: `Strong Sarvashtakavarga in 7th House (${h7.bindus} Bindus)`,
      titleTa: `7-ம் வீட்டில் உயர்ந்த அஷ்டகவர்க்க பரல்கள் (${h7.bindus} பரல்கள்)`,
      descEn: '28+ SAV bindus in the 7th house confirm strong partnership support and mutual fulfillment.',
      descTa: '7-ம் வீட்டில் 28+ பரல்கள் இருப்பது இல்லற நிறைவையும் கணவன்-மனைவி ஒற்றுமையையும் உறுதி செய்கிறது.',
    });
  }
  if (yogas.length === 0) {
    yogas.push({
      titleEn: 'Steady Kutumba & Partnership Potential',
      titleTa: 'நிலையான குடும்ப & இல்லற யோகம்',
      descEn: 'Balanced planetary placements support a harmonious marriage with right matchmaking and timing.',
      descTa: 'சரியான பொருத்தமும் நல்ல காலமும் அமையும்போது அமைதியான, மகிழ்ச்சியான இல்லற வாழ்க்கை அமையும்.',
    });
  }

  // 6. Love vs. Arranged Marriage Indicator
  let loveScore = 36;
  const h5Lord = h5.lordId;
  const h7Lord = h7.lordId;
  const h9Lord = houseLord(9);
  const h11Lord = h11.lordId;

  const p5 = byId[h5Lord];
  const p7 = byId[h7Lord];
  const pVenus = byId.venus;
  const pMars = byId.mars;
  const pRahu = byId.rahu;

  // 5th & 7th lord conjunction or mutual aspect or exchange
  if (p5 && p7 && (p5.rasi === p7.rasi || h5.lordHouse === 7 || h7.lordHouse === 5)) loveScore += 24;
  // Venus with Mars or Rahu or in 5th/7th
  if (pVenus && pMars && pVenus.rasi === pMars.rasi) loveScore += 14;
  if (pVenus && pRahu && pVenus.rasi === pRahu.rasi) loveScore += 16;
  if (pVenus && [5, 7, 11].includes(houseOfRasi(pVenus.rasi))) loveScore += 10;
  if (rahuHouse === 5 || rahuHouse === 7) loveScore += 12;
  if (h7.lordHouse === 11 || h11.lordHouse === 7) loveScore += 8;
  // Traditional / Arranged boosters
  let arrangedScore = 52;
  if (byId.jupiter && doesPlanetAspectRasi(byId.jupiter.rasi, h7.rasiIdx, 'jupiter')) arrangedScore += 18;
  if (byId[h9Lord] && (houseOfRasi(byId[h9Lord].rasi) === 7 || h7.lordHouse === 9 || h7.lordHouse === 2)) arrangedScore += 16;
  if (h2.strength >= 68) arrangedScore += 10;

  const totalLA = loveScore + arrangedScore;
  const lovePct = Math.min(88, Math.max(15, Math.round((loveScore / totalLA) * 100)));
  const arrangedPct = 100 - lovePct;

  let marriageTypeEn = 'Arranged Marriage (Family-Guided)';
  let marriageTypeTa = 'நிச்சயிக்கப்பட்ட திருமணம் (பெற்றோர் சம்மதம்)';
  if (lovePct >= 58) {
    marriageTypeEn = 'Strong Love Marriage / Self-Choice Yoga';
    marriageTypeTa = 'காதல் திருமண யோகம் (சுய விருப்பம்)';
  } else if (lovePct >= 44) {
    marriageTypeEn = 'Love-cum-Arranged (Known Circle / Family-Approved Love)';
    marriageTypeTa = 'காதல்-நிச்சயிக்கப்பட்ட திருமணம் (அறிமுக வட்டம் / பெற்றோர் ஆசி)';
  }

  // 7. Jaimini Darakaraka (lowest degree within sign among 7 Charakarakas: Sun..Saturn)
  const charaIds = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
  let darakaraka = null;
  charaIds.forEach((id) => {
    const pl = byId[id];
    if (!pl) return;
    const degInSign = typeof pl.degree === 'number' ? pl.degree : (typeof pl.longitude === 'number' ? pl.longitude % 30 : 15);
    if (!darakaraka || degInSign < darakaraka.degInSign) {
      darakaraka = {
        id,
        degInSign,
        planet: pl,
        rasiIdx: pl.rasi,
        house: houseOfRasi(pl.rasi),
        profile: SPOUSE_PLANET_PROFILES[id] || SPOUSE_PLANET_PROFILES.venus,
      };
    }
  });

  const karakaPlanet = byId[karakaId] || null;
  const karakaInfo = {
    id: karakaId,
    rasiIdx: karakaPlanet ? karakaPlanet.rasi : null,
    house: karakaPlanet ? houseOfRasi(karakaPlanet.rasi) : null,
    dignityEn: karakaPlanet?.dignityEn || '',
    dignityTa: karakaPlanet?.dignityTa || '',
    profile: SPOUSE_PLANET_PROFILES[karakaId] || SPOUSE_PLANET_PROFILES.venus,
  };

  // Dominant Spouse Significator: 7th occupant > 7th Lord > D9 7th Lord > Darakaraka
  const primarySpousePlanetId =
    (h7.occupants[0]?.id && SPOUSE_PLANET_PROFILES[h7.occupants[0].id] ? h7.occupants[0].id : null) ||
    h7.lordId ||
    darakaraka?.id ||
    'venus';
  const spouseProfile = SPOUSE_PLANET_PROFILES[primarySpousePlanetId] || SPOUSE_PLANET_PROFILES.venus;

  // Favorable Direction of Spouse (from 7th House Rasi & 7th Lord Rasi)
  const dir1Rasi = h7.rasiIdx;
  const dir2Rasi = byId[h7.lordId]?.rasi ?? d9SeventhRasi;
  const isDistantSpouse = [9, 12, 3].includes(h7.lordHouse) || [9, 12].includes(rahuHouse);

  // 8. Marriage Timing & Golden Windows (Vimshottari Dasha/Bhukti + Exact Sidereal Jupiter/Saturn Transit)
  const marriageTriggerPlanets = new Set([h7.lordId, h2.lordId, h11.lordId, karakaId, d9SeventhLord, 'venus', 'jupiter', 'rahu']);
  const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
  const nowYear = new Date().getFullYear();

  const describeBhuktiRole = (pId) => {
    const rolesEn = [];
    const rolesTa = [];
    if (pId === h7.lordId) { rolesEn.push('7th Lord'); rolesTa.push('7-ம் அதிபதி'); }
    if (pId === karakaId) { rolesEn.push('Kalathra Karaka'); rolesTa.push('களத்திர காரகன்'); }
    if (pId === d9SeventhLord && pId !== h7.lordId) { rolesEn.push('D9 7th Lord'); rolesTa.push('நவாம்ச 7-ம் அதிபதி'); }
    if (pId === h2.lordId && pId !== h7.lordId) { rolesEn.push('2nd Lord'); rolesTa.push('2-ம் அதிபதி'); }
    if (pId === h11.lordId && !rolesEn.length) { rolesEn.push('11th Lord'); rolesTa.push('11-ம் அதிபதி'); }
    if (pId === 'venus' && !rolesEn.length) { rolesEn.push('natural Shukra'); rolesTa.push('சுக்கிரன்'); }
    if (pId === 'jupiter' && !rolesEn.length) { rolesEn.push('benefic Guru'); rolesTa.push('சுப குரு'); }
    if (pId === 'rahu' && !rolesEn.length) { rolesEn.push('Rahu nodal trigger'); rolesTa.push('ராகு யோக தூண்டுதல்'); }
    const pl = byId[pId];
    const pHouse = pl ? houseOfRasi(pl.rasi) : null;
    if (!rolesEn.length && pHouse) {
      rolesEn.push(`${formatOrdinal(pHouse)}-house planet`);
      rolesTa.push(`${pHouse}-ம் வீட்டு கிரகம்`);
    }
    return {
      en: rolesEn.slice(0, 2).join(' / ') || getPlanetLabel(pId, 'en'),
      ta: rolesTa.slice(0, 2).join(' / ') || getPlanetLabel(pId, 'ta'),
    };
  };

  const candidateWindows = [];
  dashaTable.forEach((md) => {
    const mdId = String(md?.mahadashaLord?.id || md?.lord?.id || '').toLowerCase();
    const mdScore = marriageTriggerPlanets.has(mdId) ? 2 : 1;
    const bhuktis = Array.isArray(md?.bhuktis) ? md.bhuktis : [];
    bhuktis.forEach((b) => {
      if (b.isPastToday) return;
      const bObj = b.bhuktiLord && typeof b.bhuktiLord === 'object' ? b.bhuktiLord : null;
      const bId = String(bObj?.id || '').toLowerCase();
      const startDt = parseDashaDate(b.startDate);
      const endDt = parseDashaDate(b.endDate);
      const startYear = startDt ? startDt.getUTCFullYear() : (parseInt(String(b.startDate || '').slice(-4), 10) || nowYear);
      if (startYear > nowYear + 9) return;

      const midDt = startDt && endDt
        ? new Date(Math.round((startDt.getTime() + endDt.getTime()) / 2))
        : new Date(Date.UTC(startYear, 6, 1));

      const isBhuktiTrigger = marriageTriggerPlanets.has(bId);
      const jupSign = getSiderealTransitRasi(midDt, 'jupiter');
      const satSign = getSiderealTransitRasi(midDt, 'saturn');
      const jupBless =
        doesPlanetAspectRasi(jupSign, h7.rasiIdx, 'jupiter') ||
        doesPlanetAspectRasi(jupSign, lagnaRasi, 'jupiter') ||
        doesPlanetAspectRasi(jupSign, moonRasi, 'jupiter');
      const satBless =
        doesPlanetAspectRasi(satSign, h7.rasiIdx, 'saturn') ||
        doesPlanetAspectRasi(satSign, lagnaRasi, 'saturn');

      const rawDoubleTransit = jupBless && satBless;
      // Golden Double-Transit requires BOTH transit alignment AND an active marriage-trigger Dasha or Bhukti
      const isGolden = rawDoubleTransit && (isBhuktiTrigger || mdScore >= 2);
      const isPeak = !isGolden && isBhuktiTrigger && (jupBless || satBless || mdScore >= 2);

      let priority =
        (isGolden ? 10 : 0) +
        (isPeak ? 6 : 0) +
        mdScore +
        (isBhuktiTrigger ? 3 : 0) +
        (jupBless ? 2 : 0) +
        (satBless ? 1 : 0);
      if (b.isOngoingToday) priority += 1;

      const bLabelEn = getPlanetLabel(bId, 'en');
      const bLabelTa = getPlanetLabel(bId, 'ta');
      const role = describeBhuktiRole(bId);
      const jupNameEn = getRasiLabel(jupSign, 'en');
      const jupNameTa = getRasiLabel(jupSign, 'ta');
      const satNameEn = getRasiLabel(satSign, 'en');
      const satNameTa = getRasiLabel(satSign, 'ta');

      let reasonEn;
      let reasonTa;
      if (isGolden) {
        reasonEn = `Golden Vivaha Window: ${bLabelEn} (${role.en}) activates marriage while transit Jupiter (${jupNameEn}) & Saturn (${satNameEn}) bless 7H/Lagna.`;
        reasonTa = `தங்க திருமணக் காலம்: ${bLabelTa} (${role.ta}) புக்தியுடன் கோச்சார குரு (${jupNameTa}) & சனி (${satNameTa}) இரட்டை பலம்.`;
      } else if (isPeak) {
        reasonEn = jupBless
          ? `Peak Vivaha Window: ${bLabelEn} (${role.en}) Bhukti receives direct Guru Balam from Jupiter in ${jupNameEn}.`
          : `Strong Vivaha Window: ${bLabelEn} (${role.en}) Bhukti supported by Saturn transit in ${satNameEn} activating marriage commitments.`;
        reasonTa = jupBless
          ? `உச்ச திருமணக் காலம்: ${bLabelTa} (${role.ta}) புக்தியுடன் ${jupNameTa} குருவின் நேரடி குரு பலம்.`
          : `சிறந்த திருமணக் காலம்: ${bLabelTa} (${role.ta}) புக்தியுடன் ${satNameTa} சனி கோச்சார ஆதரவு.`;
      } else if (isBhuktiTrigger) {
        reasonEn = `Supportive Bhukti: ${bLabelEn} (${role.en}) favors proposals, engagement discussions, and matchmaking progress.`;
        reasonTa = `சாதக புக்தி: ${bLabelTa} (${role.ta}) வரன் பேச்சுவார்த்தை மற்றும் நிச்சயதார்த்த முயற்சிகளுக்கு துணை நிற்கும்.`;
      } else if (rawDoubleTransit) {
        reasonEn = `Transit-Assisted Window: Jupiter (${jupNameEn}) & Saturn (${satNameEn}) support marriage, though ${bLabelEn} (${role.en}) is a neutral Bhukti — good for active search & shortlisting.`;
        reasonTa = `கோச்சார ஆதரவு காலம்: குரு (${jupNameTa}) & சனி (${satNameTa}) சாதகமாக இருப்பினும் ${bLabelTa} (${role.ta}) சம புக்தி — வரன் தேடல் & பொருத்த ஆய்வுக்கு ஏற்றது.`;
      } else if (jupBless) {
        reasonEn = `Guru-Supported Prep: Transit Jupiter in ${jupNameEn} aids proposal discovery during ${bLabelEn} (${role.en}) Bhukti.`;
        reasonTa = `குரு பல ஆதரவு: ${jupNameTa} குரு கோச்சாரம் ${bLabelTa} (${role.ta}) புக்தியில் நல்ல வரன்களை அறிமுகப்படுத்தும்.`;
      } else {
        reasonEn = `Preparation Phase: ${bLabelEn} (${role.en}) Bhukti is best used for profile readiness, compatibility checks & remedies.`;
        reasonTa = `தயாரிப்பு காலம்: ${bLabelTa} (${role.ta}) புக்தியில் வரன் தேடல், ஜாதக பொருத்தம் & பரிகாரங்கள் மேற்கொள்ளலாம்.`;
      }

      candidateWindows.push({
        mdId,
        bId,
        startDate: b.startDate || '',
        endDate: b.endDate || '',
        isOngoingToday: Boolean(b.isOngoingToday),
        isBhuktiTrigger,
        isPeak,
        doubleTransit: isGolden,
        hasTransitAlignment: rawDoubleTransit,
        jupBless,
        satBless,
        jupSign,
        satSign,
        priority,
        reasonEn,
        reasonTa,
      });
    });
  });

  const timingWindows = candidateWindows.slice(0, 6);
  const peakWindow = [...timingWindows].sort((a, b) => b.priority - a.priority)[0] || null;

  // 9. Personalized Remedies & Pariharam
  const remedies = [];
  if (hasChevvaiLagna || hasChevvaiMoon) {
    remedies.push({
      icon: 'flame',
      titleEn: 'Lord Murugan / Vaitheeswaran Koil & Tuesday Prayer',
      titleTa: 'முருகப்பெருமான் / வைத்தீஸ்வரன் கோவில் & செவ்வாய் வழிபாடு',
      descEn: 'Offer red flowers to Lord Murugan on Tuesdays and recite Subrahmanya Bhujangam or Skanda Shashti Kavacham.',
      descTa: 'செவ்வாய்க்கிழமை முருகப்பெருமானுக்கு செவ்வரளி சாற்றி கந்த சஷ்டி கவசம் பாராயணம் செய்யவும்.',
    });
  }
  if ([1, 7, 2, 8].includes(rahuHouse) || [1, 7, 2, 8].includes(ketuHouse)) {
    remedies.push({
      icon: 'sparkles',
      titleEn: 'Sri Kalahasti / Thirunageswaram Rahu-Ketu Shanthi',
      titleTa: 'திருநாகேஸ்வரம் / ஸ்ரீ காளஹஸ்தி ராகு-கேது பரிகாரம்',
      descEn: 'Light a ghee lamp to Goddess Durga during Rahu Kalam on Fridays/Tuesdays to remove proposal delays.',
      descTa: 'வெள்ளி/செவ்வாய் ராகு காலத்தில் துர்க்கை அம்மனுக்கு நெய் தீபம் ஏற்றி வழிபடவும்.',
    });
  }
  if (isDelayed) {
    remedies.push({
      icon: 'temple',
      titleEn: 'Thirumanancheri & Swayamvara Parvathi Homam / Sloka',
      titleTa: 'திருமணஞ்சேரி தரிசனம் & சுயம்வர பார்வதி மந்திரம்',
      descEn: 'Chant Swayamvara Parvathi Mantra or visit Thirumanancheri / Lord Shiva-Parvati temple on Mondays/Pradosham.',
      descTa: 'திங்கள் / பிரதோஷ நாளில் சிவன்-பார்வதி தரிசனம் அல்லது திருமணஞ்சேரி வழிபாடு தாமதத்தை நீக்கும்.',
    });
  }
  remedies.push({
    icon: 'heart',
    titleEn: isFemale ? 'Thursday Guru (Dakshinamurthy) Blessings' : 'Friday Mahalakshmi / Shukra Preethi',
    titleTa: isFemale ? 'வியாழன் குரு (தட்சிணாமூர்த்தி) வழிபாடு' : 'வெள்ளி மகாலட்சுமி / சுக்கிரன் வழிபாடு',
    descEn: isFemale
      ? 'Offer yellow flowers and chana dal at a Dakshinamurthy / Brihaspati shrine on Thursdays to strengthen Kalathra Karaka Jupiter.'
      : 'Offer white flowers to Goddess Mahalakshmi on Fridays and donate white sweets/rice to strengthen Kalathra Karaka Venus.',
    descTa: isFemale
      ? 'வியாழக்கிழமை தட்சிணாமூர்த்திக்கு மஞ்சள் மலர் & கொண்டைக்கடலை மாலை சாற்றி வழிபடுவது களத்திர காரகன் குருவை வலுப்படுத்தும்.'
      : 'வெள்ளிக்கிழமை மகாலட்சுமிக்கு வெண்மை மலர்கள் சாற்றி அன்னதானம் செய்வது களத்திர காரகன் சுக்கிரனை வலுப்படுத்தும்.',
  });

  // 10. Ideal Partner Blueprint (Matching Nakshatras, Rasis, Dosha Match Rule, Dasha Sandhi & Wedding Months)
  const nativeNakIdx =
    typeof byId.moon?.nakshatraIndex === 'number'
      ? byId.moon.nakshatraIndex
      : typeof summary.nakshatraIndex === 'number'
      ? summary.nakshatraIndex
      : Math.floor(((byId.moon?.longitude || 0) % 360) / (360 / 27));

  const partnerMatch = evaluatePartnerNakshatras(nativeNakIdx, moonRasi, isFemale);

  // Next Mahadasha transition for Dasha Sandhi caution
  const activeMdIdx = dashaTable.findIndex((d) => d.isOngoingToday);
  const activeMd = activeMdIdx >= 0 ? dashaTable[activeMdIdx] : null;
  const nextMd = activeMdIdx >= 0 && dashaTable[activeMdIdx + 1] ? dashaTable[activeMdIdx + 1] : null;
  const dashaSandhiCautionEn = activeMd?.endDate
    ? `Current Mahadasha ends around ${activeMd.endDate}${nextMd ? ` (transitions to ${getPlanetLabel(String(nextMd.mahadashaLord?.id || nextMd.lord?.id || '').toLowerCase(), 'en')})` : ''}. Verify partner does not change Mahadasha within ±18 months of this date.`
    : 'Always verify both charts do not undergo a Mahadasha change within ±18 months of each other.';
  const dashaSandhiCautionTa = activeMd?.endDate
    ? `தற்போதைய மகா தசை ${activeMd.endDate} அன்று முடிகிறது. இந்தத் தேதிக்கு ±18 மாதங்களுக்குள் துணைவருக்கு தசா மாற்றம் (தசா சந்தி) இல்லாமல் பார்த்துக் கொள்ளவும்.`
    : 'இருவரின் ஜாதகத்திலும் ±18 மாதங்களுக்குள் ஒரே சமயத்தில் மகா தசா மாற்றம் (தசா சந்தி) வராமல் சரிபார்க்கவும்.';

  const chevvaiMatchRuleEn =
    hasChevvaiLagna || hasChevvaiMoon
      ? chevvaiCancelled
        ? 'Mild / Cancelled Chevvai — Compatible with Non-Manglik or Mild Chevvai charts (check Paavasamyam).'
        : 'Equal Chevvai (Manglik) match recommended — Partner should have Mars/Saturn/Rahu in 2, 4, 7, 8, or 12 for Dosha balance.'
      : 'No Chevvai Dosha — Prefer a Non-Manglik partner (or cancelled/mild Chevvai with balanced Paavasamyam).';
  const chevvaiMatchRuleTa =
    hasChevvaiLagna || hasChevvaiMoon
      ? chevvaiCancelled
        ? 'மிதமான / நிவர்த்தியான செவ்வாய் — சுத்த ஜாதகம் அல்லது மிதமான தோஷ ஜாதகத்துடன் இணைக்கலாம்.'
        : 'சம செவ்வாய் தோஷ ஜாதகம் பரிந்துரைக்கப்படுகிறது (2, 4, 7, 8, 12-ல் செவ்வாய்/சனி/ராகு சமநிலை).'
      : 'செவ்வாய் தோஷம் இல்லை — சுத்த ஜாதகம் (அல்லது நிவர்த்தியான தோஷ ஜாதகம்) மிகவும் ஏற்றது.';

  const rahuKetuRuleEn =
    [1, 7, 2, 8].includes(rahuHouse) || [1, 7, 2, 8].includes(ketuHouse)
      ? 'Rahu–Ketu in 1/7 or 2/8 — Match with similar Rahu–Ketu placement or strong Guru Balam / Paavasamyam balance.'
      : 'Rahu–Ketu axis is clean — No special Sarpa Dosha pairing restriction required.';
  const rahuKetuRuleTa =
    [1, 7, 2, 8].includes(rahuHouse) || [1, 7, 2, 8].includes(ketuHouse)
      ? '1/7 அல்லது 2/8-ல் ராகு-கேது உள்ளது — சமமான ராகு-கேது அமைப்பு அல்லது குரு பார்வை உள்ள வரன் ஏற்றது.'
      : 'ராகு-கேது அச்சு சுத்தமாக உள்ளது — சர்ப்ப தோஷத் தடை இல்லை.';

  const idealAgeGapEn =
    hasSaturnDelay || primarySpousePlanetId === 'saturn'
      ? isFemale
        ? '3 to 6 years older (mature, settled partner)'
        : '2 to 5 years younger (mature & balanced outlook)'
      : isFemale
      ? '1 to 4 years older (compatible peer mindset)'
      : '1 to 4 years younger (cheerful & harmonious match)';
  const idealAgeGapTa =
    hasSaturnDelay || primarySpousePlanetId === 'saturn'
      ? isFemale
        ? '3 முதல் 6 வயது மூத்தவர் (முதிர்ச்சியான துணை)'
        : '2 முதல் 5 வயது இளையவர் (பொறுப்பான துணை)'
      : isFemale
      ? '1 முதல் 4 வயது மூத்தவர் (இணக்கமான மனநிலை)'
      : '1 முதல் 4 வயது இளையவர் (மகிழ்ச்சியான பொருத்தம்)';

  const partnerBlueprint = {
    nativeNakIdx,
    nativeRasiIdx: moonRasi,
    uttamaNakshatras: partnerMatch.uttama,
    madhyamaNakshatras: partnerMatch.madhyama,
    avoidNakshatras: partnerMatch.avoid,
    bestRasis: partnerMatch.bestRasis,
    chevvaiMatchRuleEn,
    chevvaiMatchRuleTa,
    rahuKetuRuleEn,
    rahuKetuRuleTa,
    dashaSandhiCautionEn,
    dashaSandhiCautionTa,
    idealAgeGapEn,
    idealAgeGapTa,
    auspiciousMonthsEn: 'Thai (Jan–Feb), Masi (Feb–Mar), Panguni (Mar–Apr), Vaikasi (May–Jun), Aani (Jun–Jul), Avani (Aug–Sep) & Karthigai (Nov–Dec)',
    auspiciousMonthsTa: 'தை, மாசி, பங்குனி, வைகாசி, ஆனி, ஆவணி & கார்த்திகை (சுப முகூர்த்த மாதங்கள்)',
    luckyDaysEn: isFemale ? 'Thursday, Monday, Wednesday & Friday' : 'Friday, Monday, Wednesday & Thursday',
    luckyDaysTa: isFemale ? 'வியாழன், திங்கள், புதன் & வெள்ளி' : 'வெள்ளி, திங்கள், புதன் & வியாழன்',
  };

  // Quick Verdict Tags
  const timingTagEn = isDelayed ? 'Gradual / Mature Marriage Timing' : marriageScore >= 72 ? 'Timely & Smooth Marriage' : 'Moderate — Right Effort Needed';
  const timingTagTa = isDelayed ? 'சற்று தாமதமானாலும் நிலையானது' : marriageScore >= 72 ? 'உரிய காலத்தில் சுப திருமணம்' : 'மிதமானது — முயற்சி & பரிகாரம் தேவை';

  return {
    isFemale,
    karakaId,
    karakaInfo,
    karakaScore,
    lagnaRasi,
    moonRasi,
    marriageScore,
    d9Strength,
    timingTagEn,
    timingTagTa,
    houseAnalysis,
    h7,
    h2,
    h5,
    h8,
    h11,
    h12,
    d9Boxes,
    d9LagnaRasi,
    d9SeventhRasi,
    d9SeventhLord,
    d9SeventhOccupants,
    is7thLordVargottama,
    isKarakaVargottama,
    lovePct,
    arrangedPct,
    marriageTypeEn,
    marriageTypeTa,
    darakaraka,
    primarySpousePlanetId,
    spouseProfile,
    dir1Rasi,
    dir2Rasi,
    isDistantSpouse,
    doshas,
    yogas,
    timingWindows,
    peakWindow,
    remedies,
    partnerBlueprint,
  };
}
