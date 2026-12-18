/**
 * Zero-dependency Indic Script (Tamil, Devanagari/Hindi, Kannada, Telugu, Bengali)
 * to Clean English (Latin) Name Transliterator.
 * Preserves already-English names unchanged.
 */

const TAMIL_VOWELS = {
  'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ee', 'உ': 'u', 'ஊ': 'oo',
  'எ': 'e', 'ஏ': 'e', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'o', 'ஔ': 'au', 'ஃ': 'h'
};

const TAMIL_CONSONANTS = {
  'க': 'k', 'ங': 'ng', 'ச': 's', 'ஞ': 'nj', 'ட': 't', 'ண': 'n',
  'த': 'th', 'ந': 'n', 'ன': 'n', 'ப': 'p', 'ம': 'm', 'ய': 'y',
  'ர': 'r', 'ற': 'r', 'ல': 'l', 'ள': 'l', 'ழ': 'zh', 'வ': 'v',
  'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h'
};

const TAMIL_SIGNS = {
  'ா': 'a', 'ி': 'i', 'ீ': 'ee', 'ு': 'u', 'ூ': 'oo',
  'ெ': 'e', 'ே': 'e', 'ை': 'ai', 'ொ': 'o', 'ோ': 'o', 'ௌ': 'au',
  '்': '' // pulli (virama) suppresses inherent 'a'
};

// Generic Devanagari / Kannada / Telugu / Bengali base tables
const DEVANAGARI_VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ee', 'उ': 'u', 'ऊ': 'oo',
  'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au'
};
const DEVANAGARI_CONSONANTS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'ng',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'ny',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh',
  'ष': 'sh', 'स': 's', 'ह': 'h', 'ळ': 'l'
};
const DEVANAGARI_SIGNS = {
  'ा': 'a', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo',
  'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au',
  'ं': 'n', 'ः': 'h', 'ँ': 'n', '्': ''
};

const KANNADA_VOWELS = {
  'ಅ': 'a', 'ಆ': 'aa', 'ಇ': 'i', 'ಈ': 'ee', 'ಉ': 'u', 'ಊ': 'oo',
  'ಎ': 'e', 'ಏ': 'e', 'ಐ': 'ai', 'ಒ': 'o', 'ಓ': 'o', 'ಔ': 'au'
};
const KANNADA_CONSONANTS = {
  'ಕ': 'k', 'ಖ': 'kh', 'ಗ': 'g', 'ಘ': 'gh', 'ಙ': 'ng',
  'ಚ': 'ch', 'ಛ': 'chh', 'ಜ': 'j', 'ಝ': 'jh', 'ಞ': 'ny',
  'ಟ': 't', 'ಠ': 'th', 'ಡ': 'd', 'ಢ': 'dh', 'ಣ': 'n',
  'ತ': 't', 'ಥ': 'th', 'ದ': 'd', 'ಧ': 'dh', 'ನ': 'n',
  'ಪ': 'p', 'ಫ': 'ph', 'ಬ': 'b', 'ಭ': 'bh', 'ಮ': 'm',
  'ಯ': 'y', 'ರ': 'r', 'ಲ': 'l', 'ವ': 'v', 'ಶ': 'sh',
  'ಷ': 'sh', 'ಸ': 's', 'ಹ': 'h', 'ಳ': 'l'
};
const KANNADA_SIGNS = {
  'ಾ': 'a', 'ಿ': 'i', 'ೀ': 'ee', 'ು': 'u', 'ೂ': 'oo',
  'ೃ': 'ri', 'ೆ': 'e', 'ೇ': 'e', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'o', 'ೌ': 'au',
  'ಂ': 'n', 'ಃ': 'h', '್': ''
};

const TELUGU_VOWELS = {
  'అ': 'a', 'ఆ': 'aa', 'ఇ': 'i', 'ఈ': 'ee', 'ఉ': 'u', 'ఊ': 'oo',
  'ఎ': 'e', 'ఏ': 'e', 'ఐ': 'ai', 'ఒ': 'o', 'ఓ': 'o', 'ఔ': 'au'
};
const TELUGU_CONSONANTS = {
  'క': 'k', 'ఖ': 'kh', 'గ': 'g', 'ఘ': 'gh', 'ఙ': 'ng',
  'చ': 'ch', 'ఛ': 'chh', 'జ': 'j', 'ఝ': 'jh', 'ఞ': 'ny',
  'ట': 't', 'ఠ': 'th', 'డ': 'd', 'ఢ': 'dh', 'ణ': 'n',
  'త': 't', 'థ': 'th', 'ద': 'd', 'ధ': 'dh', 'న': 'n',
  'ప': 'p', 'ఫ': 'ph', 'బ': 'b', 'భ': 'bh', 'మ': 'm',
  'య': 'y', 'ర': 'r', 'ల': 'l', 'వ': 'v', 'శ': 'sh',
  'ష': 'sh', 'స': 's', 'హ': 'h', 'ళ': 'l'
};
const TELUGU_SIGNS = {
  'ా': 'a', 'ి': 'i', 'ీ': 'ee', 'ు': 'u', 'ూ': 'oo',
  'ృ': 'ri', 'ె': 'e', 'ే': 'e', 'ై': 'ai', 'ొ': 'o', 'ో': 'o', 'ౌ': 'au',
  'ం': 'n', 'ః': 'h', '్': ''
};

const BENGALI_VOWELS = {
  'অ': 'a', 'আ': 'aa', 'ই': 'i', 'ঈ': 'ee', 'উ': 'u', 'ঊ': 'oo',
  'এ': 'e', 'ঐ': 'ai', 'ও': 'o', 'ঔ': 'au'
};
const BENGALI_CONSONANTS = {
  'ক': 'k', 'খ': 'kh', 'গ': 'g', 'ঘ': 'gh', 'ঙ': 'ng',
  'চ': 'ch', 'ছ': 'chh', 'জ': 'j', 'ঝ': 'jh', 'ঞ': 'ny',
  'ট': 't', 'ঠ': 'th', 'ড': 'd', 'ঢ': 'dh', 'ণ': 'n',
  'ত': 't', 'থ': 'th', 'দ': 'd', 'ধ': 'dh', 'ন': 'n',
  'প': 'p', 'ফ': 'ph', 'ব': 'b', 'ভ': 'bh', 'ম': 'm',
  'য': 'y', 'র': 'r', 'ল': 'l', 'শ': 'sh', 'ষ': 'sh',
  'স': 's', 'হ': 'h', 'ড়': 'r', 'য়': 'y'
};
const BENGALI_SIGNS = {
  'া': 'a', 'ি': 'i', 'ী': 'ee', 'ু': 'u', 'ূ': 'oo',
  'ৃ': 'ri', 'ে': 'e', 'ৈ': 'ai', 'ো': 'o', 'ৌ': 'au',
  'ং': 'ng', 'ঃ': 'h', 'ঁ': 'n', '্': ''
};

const ALL_VOWELS = {
  ...TAMIL_VOWELS,
  ...DEVANAGARI_VOWELS,
  ...KANNADA_VOWELS,
  ...TELUGU_VOWELS,
  ...BENGALI_VOWELS
};

const ALL_CONSONANTS = {
  ...TAMIL_CONSONANTS,
  ...DEVANAGARI_CONSONANTS,
  ...KANNADA_CONSONANTS,
  ...TELUGU_CONSONANTS,
  ...BENGALI_CONSONANTS
};

const ALL_SIGNS = {
  ...TAMIL_SIGNS,
  ...DEVANAGARI_SIGNS,
  ...KANNADA_SIGNS,
  ...TELUGU_SIGNS,
  ...BENGALI_SIGNS
};

const INDIC_REGEX = /[\u0900-\u0D7F]/;

function titleCase(str) {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Converts Indic-script names (e.g. "சிவா", "கார்த்திக்", "अर्जुन") into clean English Latin names.
 * Leaves already-English strings completely unchanged.
 */
export function toEnglishName(raw) {
  if (!raw || typeof raw !== 'string') return raw || '';
  const trimmed = raw.trim();
  if (!trimmed || !INDIC_REGEX.test(trimmed)) return trimmed;

  // Handle common Tamil conjuncts first
  const normalized = trimmed
    .replace(/ஸ்ரீ/g, 'Sri')
    .replace(/க்ஷ/g, 'ksha')
    .replace(/ட்சு/g, 'ksh')
    .replace(/ட்ச/g, 'ksha');

  let out = '';
  const chars = Array.from(normalized);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const next = chars[i + 1];

    if (ALL_CONSONANTS[ch]) {
      let base = ALL_CONSONANTS[ch];
      // Natural Tamil pronunciation nuances (intervocalic voicing for 'க'->'g'/'k', 'ட'->'d', 'ப'->'b')
      if (ch === 'ட' && i > 0 && chars[i - 1] !== ' ' && chars[i - 1] !== '்') {
        base = 'd';
      }
      if (next && ALL_SIGNS[next] !== undefined) {
        out += base + ALL_SIGNS[next];
        i++; // consume vowel sign or pulli
      } else {
        out += base + 'a';
      }
    } else if (ALL_VOWELS[ch]) {
      out += ALL_VOWELS[ch];
    } else if (ALL_SIGNS[ch] !== undefined) {
      out += ALL_SIGNS[ch];
    } else {
      out += ch;
    }
  }

  return titleCase(out.replace(/thth/gi, 'th'));
}
