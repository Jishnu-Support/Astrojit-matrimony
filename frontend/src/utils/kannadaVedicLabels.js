/**
 * Authentic Kannada Jyotisha (ಕನ್ನಡ ಜ್ಯೋತಿಷ್ಯ) Vedic Chart & Astrological Constants
 * Used across South Indian charts, North Indian SVG diamond charts, Guidance dossiers,
 * Horoscope 1-Pager / Multi-Page prints, and Print Headers.
 */

export const SHORT_PLANET_KN = {
  lagna: 'ಲಗ್ನ',
  asc: 'ಲಗ್ನ',
  sun: 'ಸೂ',
  moon: 'ಚಂ',
  mars: 'ಕು',
  mercury: 'ಬು',
  jupiter: 'ಗು',
  venus: 'ಶು',
  saturn: 'ಶ',
  rahu: 'ರಾ',
  ketu: 'ಕೇ',
  mandi: 'ಮಾ',
};

export const FULL_PLANET_KN = {
  lagna: 'ಲಗ್ನ',
  asc: 'ಲಗ್ನ',
  sun: 'ಸೂರ್ಯ',
  moon: 'ಚಂದ್ರ',
  mars: 'ಕುಜ',
  mercury: 'ಬುಧ',
  jupiter: 'ಗುರು',
  venus: 'ಶುಕ್ರ',
  saturn: 'ಶನಿ',
  rahu: 'ರಾಹು',
  ketu: 'ಕೇತು',
  mandi: 'ಮಾಂದಿ',
};

export const RASHIS_KN = [
  'ಮೇಷ',
  'ವೃಷಭ',
  'ಮಿಥುನ',
  'ಕರ್ಕಾಟಕ',
  'ಸಿಂಹ',
  'ಕನ್ಯಾ',
  'ತುಲಾ',
  'ವೃಶ್ಚಿಕ',
  'ಧನು',
  'ಮಕರ',
  'ಕುಂಭ',
  'ಮೀನ',
];

export const SHORT_RASI_KN = [
  'ಮೇಷ',
  'ವೃಷ',
  'ಮಿಥು',
  'ಕರ್ಕ',
  'ಸಿಂಹ',
  'ಕನ್ಯಾ',
  'ತುಲಾ',
  'ವೃಶ್ಚಿ',
  'ಧನು',
  'ಮಕರ',
  'ಕುಂಭ',
  'ಮೀನ',
];

export const NAKSHATRAS_KN = [
  'ಅಶ್ವಿನಿ',
  'ಭರಣಿ',
  'ಕೃತ್ತಿಕಾ',
  'ರೋಹಿಣಿ',
  'ಮೃಗಶಿರಾ',
  'ಆರ್ದ್ರಾ',
  'ಪುನರ್ವಸು',
  'ಪುಷ್ಯ',
  'ಆಶ್ಲೇಷಾ',
  'ಮಘಾ',
  'ಪೂರ್ವ ಫಲ್ಗುಣಿ',
  'ಉತ್ತರ ಫಲ್ಗುಣಿ',
  'ಹಸ್ತ',
  'ಚಿತ್ರಾ',
  'ಸ್ವಾತಿ',
  'ವಿಶಾಖಾ',
  'ಅನುರಾಧಾ',
  'ಜ್ಯೇಷ್ಠಾ',
  'ಮೂಲ',
  'ಪೂರ್ವಾಷಾಢ',
  'ಉತ್ತರಾಷಾಢ',
  'ಶ್ರವಣ',
  'ಧನಿಷ್ಠಾ',
  'ಶತಭಿಷಾ',
  'ಪೂರ್ವಭಾದ್ರಪದ',
  'ಉತ್ತರಭಾದ್ರಪದ',
  'ರೇವತಿ',
];

export const WEEKDAYS_KN = [
  'ಭಾನುವಾರ',
  'ಸೋಮವಾರ',
  'ಮಂಗಳವಾರ',
  'ಬುಧವಾರ',
  'ಗುರುವಾರ',
  'ಶುಕ್ರವಾರ',
  'ಶನಿವಾರ',
];

export const DIGNITY_KN = {
  exalted: 'ಉಚ್ಚ',
  debilitated: 'ನೀಚ',
  own: 'ಸ್ವಕ್ಷೇತ್ರ',
  'own sign': 'ಸ್ವಕ್ಷೇತ್ರ',
  moolatrikona: 'ಮೂಲತ್ರಿಕೋಣ',
  friendly: 'ಮಿತ್ರ',
  neutral: 'ಸಮ',
  enemy: 'ಶತ್ರು',
  retrograde: 'ವಕ್ರ',
  combust: 'ಅಸ್ತಂಗತ',
  vargottama: 'ವರ್ಗೋತ್ತಮ',
};

const TOKEN_TO_KN = {
  asc: 'ಲಗ್ನ',
  lag: 'ಲಗ್ನ',
  lagna: 'ಲಗ್ನ',
  sun: 'ಸೂ',
  su: 'ಸೂ',
  moo: 'ಚಂ',
  moon: 'ಚಂ',
  mo: 'ಚಂ',
  mar: 'ಕು',
  mars: 'ಕು',
  ma: 'ಕು',
  mer: 'ಬು',
  mercury: 'ಬು',
  me: 'ಬು',
  jup: 'ಗು',
  jupiter: 'ಗು',
  ju: 'ಗು',
  ven: 'ಶು',
  venus: 'ಶು',
  ve: 'ಶು',
  sat: 'ಶ',
  saturn: 'ಶ',
  sa: 'ಶ',
  rah: 'ರಾ',
  rahu: 'ರಾ',
  ra: 'ರಾ',
  ket: 'ಕೇ',
  ketu: 'ಕೇ',
  ke: 'ಕೇ',
  man: 'ಮಾ',
  mandi: 'ಮಾ',
  gul: 'ಮಾ',
};

/**
 * Translate a single chart occupant token like "Asc", "1-Lag", "Moo", "Mar(R)", "Ven (R)"
 * into clean Kannada Jyotisha notation (e.g., "ಲಗ್ನ", "1-ಲಗ್ನ", "ಚಂ", "ಕು(ವ)").
 */
export function translateChartTokenToKn(token) {
  if (!token || typeof token !== 'string') return token || '';
  const trimmed = token.trim();
  if (!trimmed) return trimmed;
  // Already Kannada
  if (/[\u0C80-\u0CFF]/.test(trimmed)) return trimmed;

  // Handle optional leading house/prefix like "1-Lag" or "★ "
  const m = trimmed.match(/^([★*]?\s*(?:\d+-)?)([A-Za-z]+)(.*)$/);
  if (!m) return trimmed;
  const [, prefix, word, suffix] = m;
  const knWord = TOKEN_TO_KN[word.toLowerCase()];
  if (!knWord) return trimmed;

  let knSuffix = suffix || '';
  knSuffix = knSuffix.replace(/\(R\)/gi, '(ವ)').replace(/\bR\b/g, 'ವ');
  return `${prefix}${knWord}${knSuffix}`;
}

/**
 * Translate a chart center title/subtitle like "Rasi Chart (D1)", "D9 Navamsa", "D10 Dasamsa"
 */
export function translateChartTitleToKn(text) {
  if (!text || typeof text !== 'string') return text || '';
  if (/[\u0C80-\u0CFF]/.test(text)) return text;
  const map = {
    'd1 rasi chart': 'D1 ರಾಶಿ ಚಕ್ರ',
    'rasi chart (d1)': 'ರಾಶಿ ಚಕ್ರ (D1)',
    'rasi chart': 'ರಾಶಿ ಚಕ್ರ',
    'd9 navamsa chart': 'D9 ನವಾಂಶ ಚಕ್ರ',
    'navamsa chart (d9)': 'ನವಾಂಶ ಚಕ್ರ (D9)',
    'navamsa chart': 'ನವಾಂಶ ಚಕ್ರ',
    'd10 dasamsa chart': 'D10 ದಶಾಂಶ ಚಕ್ರ',
    'dasamsa chart (d10)': 'ದಶಾಂಶ ಚಕ್ರ (D10)',
    'd24 siddhamsa chart': 'D24 ಸಿದ್ಧಾಂಶ ಚಕ್ರ',
    'siddhamsa chart (d24)': 'ಸಿದ್ಧಾಂಶ ಚಕ್ರ (D24)',
    'd6 shashtamsa': 'D6 ಷಷ್ಠಾಂಶ',
    'd30 trimshamsa': 'D30 ತ್ರಿಂಶಾಂಶ',
    'd10 highlighted': '10ನೇ ಮನೆ ಹೈಲೈಟ್',
    '7h highlighted': '7ನೇ ಮನೆ ಹೈಲೈಟ್',
    '10h highlighted': '10ನೇ ಮನೆ ಹೈಲೈಟ್',
    '5h / 4h highlighted': '4ನೇ / 5ನೇ ಮನೆ ಹೈಲೈಟ್',
    '6h / 8h highlighted': '6ನೇ / 8ನೇ ಮನೆ ಹೈಲೈಟ್',
  };
  const exact = map[text.trim().toLowerCase()];
  if (exact) return exact;

  // Replace Lagna: <Rasi> or 7th House: <Rasi>
  let out = text;
  out = out
    .replace(/\bD1 Rasi Chart\b/gi, 'D1 ರಾಶಿ ಚಕ್ರ')
    .replace(/\bD9 Navamsa Chart\b/gi, 'D9 ನವಾಂಶ ಚಕ್ರ')
    .replace(/\bD10 Dasamsa\b/gi, 'D10 ದಶಾಂಶ')
    .replace(/\bD24 Siddhamsa\b/gi, 'D24 ಸಿದ್ಧಾಂಶ')
    .replace(/\bRasi Chart\b/gi, 'ರಾಶಿ ಚಕ್ರ')
    .replace(/\bNavamsa Chart\b/gi, 'ನವಾಂಶ ಚಕ್ರ')
    .replace(/\bDasamsa Chart\b/gi, 'ದಶಾಂಶ ಚಕ್ರ')
    .replace(/\bSiddhamsa Chart\b/gi, 'ಸಿದ್ಧಾಂಶ ಚಕ್ರ')
    .replace(/\bLagna:/gi, 'ಲಗ್ನ:')
    .replace(/\b7th House:/gi, '7ನೇ ಮನೆ:')
    .replace(/\b10th House:/gi, '10ನೇ ಮನೆ:')
    .replace(/\bD9 7th:/gi, 'D9 7ನೇ ಮನೆ:')
    .replace(/\bBindus\b/gi, 'ಬಿಂದುಗಳು')
    .replace(/\bHighlighted\b/gi, 'ಹೈಲೈಟ್');

  const rasiPairs = [
    ['Aries', 'ಮೇಷ'], ['Taurus', 'ವೃಷಭ'], ['Gemini', 'ಮಿಥುನ'], ['Cancer', 'ಕರ್ಕಾಟಕ'],
    ['Leo', 'ಸಿಂಹ'], ['Virgo', 'ಕನ್ಯಾ'], ['Libra', 'ತುಲಾ'], ['Scorpio', 'ವೃಶ್ಚಿಕ'],
    ['Sagittarius', 'ಧನು'], ['Capricorn', 'ಮಕರ'], ['Aquarius', 'ಕುಂಭ'], ['Pisces', 'ಮೀನ'],
    ['Sun', 'ಸೂರ್ಯ'], ['Moon', 'ಚಂದ್ರ'], ['Mars', 'ಕುಜ'], ['Mercury', 'ಬುಧ'],
    ['Jupiter', 'ಗುರು'], ['Venus', 'ಶುಕ್ರ'], ['Saturn', 'ಶನಿ'], ['Rahu', 'ರಾಹು'], ['Ketu', 'ಕೇತು'],
  ];
  for (const [en, kn] of rasiPairs) {
    out = out.replace(new RegExp(`\\b${en}\\b`, 'gi'), kn);
  }
  return out;
}

export function getPlanetKn(idOrName) {
  if (!idOrName) return '';
  const k = String(idOrName).trim().toLowerCase();
  return FULL_PLANET_KN[k] || idOrName;
}

export function getRasiKn(idx) {
  if (typeof idx === 'number' && idx >= 0 && idx < 12) return RASHIS_KN[idx];
  return '';
}

export function getNakshatraKn(idx) {
  if (typeof idx === 'number' && idx >= 0 && idx < 27) return NAKSHATRAS_KN[idx];
  return '';
}
