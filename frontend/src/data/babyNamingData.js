// Comprehensive Vedic Baby Naming (Namakaranam) Engine & 108-Pada Name Bank
// Provides:
// - Exact Rasi mapping for all 108 Padas (correctly handles all 9 split-Rasi Nakshatras)
// - Classical 27 Nakshatras x 4 Padas Namakshara syllables (English & Tamil)
// - Authentic Pada-exact Boy & Girl names with English & Tamil meanings for EVERY single Pada (108/108)
// - Thirukanitha Birth Profile calculation (Lagna, Moon Rasi, Nakshatra, Pada, Tithi, Tamil Date, Dasha Balance)
// - Classical Gandanta / Moola / Ashlesha / Jyeshtha & Birth Tithi Shanti evaluation
// - Live Panchangam-verified Namakaranam Muhurtham date evaluation (Weekday + Star + Tithi)
// - Syllable-safe Baby Name compliance checker & Chaldean/Pythagorean Spelling Optimizer

import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS } from '../utils/thirukanithaEngine.js';
import {
  AUSPICIOUS_COMPOUNDS,
  analyzeChaldeanText,
} from '../utils/numerologyEngine.js';
import { evaluateNumberWithAstro } from '../utils/astroNumerologyEngine.js';
import { EXTENDED_BABY_NAMES, classifyBabyNameStyle } from './babyNamesExtendedBank.js';
import { MULTI_STYLE_NAME_BANK } from './nameSuggestionsBank.js';

export const NAKSHATRA_LORDS_9 = [
  { en: 'Ketu', ta: 'கேது' },
  { en: 'Venus', ta: 'சுக்கிரன்' },
  { en: 'Sun', ta: 'சூரியன்' },
  { en: 'Moon', ta: 'சந்திரன்' },
  { en: 'Mars', ta: 'செவ்வாய்' },
  { en: 'Rahu', ta: 'ராகு' },
  { en: 'Jupiter', ta: 'குரு' },
  { en: 'Saturn', ta: 'சனி' },
  { en: 'Mercury', ta: 'புதன்' },
];

export const RASI_LORDS_12 = [
  { en: 'Mars', ta: 'செவ்வாய்' },      // 0 Aries
  { en: 'Venus', ta: 'சுக்கிரன்' },    // 1 Taurus
  { en: 'Mercury', ta: 'புதன்' },      // 2 Gemini
  { en: 'Moon', ta: 'சந்திரன்' },      // 3 Cancer
  { en: 'Sun', ta: 'சூரியன்' },        // 4 Leo
  { en: 'Mercury', ta: 'புதன்' },      // 5 Virgo
  { en: 'Venus', ta: 'சுக்கிரன்' },    // 6 Libra
  { en: 'Mars', ta: 'செவ்வாய்' },      // 7 Scorpio
  { en: 'Jupiter', ta: 'குரு' },       // 8 Sagittarius
  { en: 'Saturn', ta: 'சனி' },         // 9 Capricorn
  { en: 'Saturn', ta: 'சனி' },         // 10 Aquarius
  { en: 'Jupiter', ta: 'குரு' },       // 11 Pisces
];

const WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAYS_TA = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];

// Auspicious stars for Namakaranam ceremony per Muhurtha Chintamani & South Indian Panchangam
const AUSPICIOUS_NAMING_STARS = new Set([0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26]);
// Avoided Tithis: Rikta (4,9,14,19,24,29), Ashtami (8,23), Amavasya (30)
const AVOID_NAMING_TITHIS = new Set([4, 8, 9, 14, 19, 23, 24, 29, 30]);
// Auspicious weekdays: Mon (1), Wed (3), Thu (4), Fri (5)
const AUSPICIOUS_NAMING_WEEKDAYS = new Set([1, 3, 4, 5]);

/**
 * Exact Vedic Rasi index (0..11) for any Nakshatra (0..26) and Pada (1..4).
 * Correctly resolves all 9 split-Rasi Nakshatras (e.g. Krittika P1=Aries, P2-4=Taurus).
 */
export function getRasiIdxForNakshatraPada(nakIdx, pada = 1) {
  const safeNak = Math.max(0, Math.min(26, Number(nakIdx) || 0));
  const safePada = Math.max(1, Math.min(4, Number(pada) || 1));
  return Math.floor((safeNak * 4 + (safePada - 1)) / 9);
}

export function getNakshatraLord(nakIdx) {
  const safeNak = Math.max(0, Math.min(26, Number(nakIdx) || 0));
  return NAKSHATRA_LORDS_9[safeNak % 9];
}

export function getRasiLord(rasiIdx) {
  const safeRasi = Math.max(0, Math.min(11, Number(rasiIdx) || 0));
  return RASI_LORDS_12[safeRasi];
}

// Helper to build compact name objects
const n = (name, meaningEn, meaningTa) => ({ name, meaningEn, meaningTa });

/**
 * Complete 27 Nakshatras x 4 Padas (108 Padas) Namakshara & Authentic Name Bank.
 * Every boy and girl name in each Pada starts strictly with that Pada's syllable.
 */
export const VEDIC_BABY_NAMING_27 = [
  {
    idx: 0, en: 'Ashwini', ta: 'அஸ்வினி',
    padas: [
      {
        pada: 1, en: 'Chu', ta: 'சு', prefixes: ['chu', 'choo', 'chud'],
        boys: [n('Chudamani', 'Crest jewel', 'சூடாமணி'), n('Chulamani', 'Crown gem', 'மகுட ரத்தினம்'), n('Chudalan', 'Crowned with grace', 'மகுடதாரி'), n('Chudith', 'Bright & sharp', 'ஒளிமிக்கவன்')],
        girls: [n('Chudamani', 'Jewel of the crown', 'சூடாமணி'), n('Chulika', 'Graceful crest', 'அழகிய மகுடம்'), n('Chudala', 'Wise & radiant', 'ஞானவதி'), n('Chumki', 'Sparkling gem', 'ஒளிரும் மணி')],
      },
      {
        pada: 2, en: 'Che', ta: 'சே', prefixes: ['che', 'chai', 'se'],
        boys: [n('Chetan', 'Conscious, lively', 'உயிர்ப்புள்ளவன்'), n('Chezhiyan', 'Prosperous, Pandyan title', 'செழியன், வளமானவன்'), n('Cheraman', 'Chera monarch', 'சேரமான்'), n('Chellappa', 'Beloved elder', 'செல்லப்பா')],
        girls: [n('Chetana', 'Awareness, vitality', 'விழிப்புணர்வு'), n('Chellammal', 'Dear & cherished', 'செல்லம்மாள்'), n('Chethna', 'Life energy', 'உயிர் சக்தி'), n('Chendur', 'Sacred Tiruchendur', 'செந்தூர்')],
      },
      {
        pada: 3, en: 'Cho', ta: 'சோ', prefixes: ['cho', 'so'],
        boys: [n('Cholan', 'Chola emperor', 'சோழன்'), n('Chokkanathan', 'Lord Sundareswarar', 'சொக்கநாதன்'), n('Chozhan', 'Valiant ruler', 'வீர சோழன்'), n('Chokalingam', 'Lord Shiva of Madurai', 'சொக்கலிங்கம்')],
        girls: [n('Chozhani', 'Chola princess', 'சோழ இளவரசி'), n('Chokki', 'Graceful & charming', 'அழகியவள்'), n('Chothika', 'Luminous lamp', 'ஒளி தீபம்'), n('Chonali', 'Golden & graceful', 'பொன் போன்றவள்')],
      },
      {
        pada: 4, en: 'La', ta: 'லா', prefixes: ['la', 'laa'],
        boys: [n('Lakshman', 'Prosperous, brother of Rama', 'லட்சுமணன்'), n('Lalit', 'Graceful, charming', 'அழகியவன்'), n('Lakshith', 'Distinguished, focused', 'இலக்குடையவன்'), n('Lavith', 'Lord Shiva, lovable', 'அன்பிற்குரியவன்')],
        girls: [n('Lakshmi', 'Goddess of wealth', 'மகாலட்சுமி'), n('Lavanya', 'Grace, beauty', 'லாவண்யா, அழகு'), n('Lalitha', 'Goddess Tripura Sundari', 'லலிதாம்பிகை'), n('Lakshitha', 'Distinguished, blessed', 'சிறப்புமிக்கவள்')],
      },
    ],
  },
  {
    idx: 1, en: 'Bharani', ta: 'பரணி',
    padas: [
      {
        pada: 1, en: 'Li', ta: 'லி', prefixes: ['li', 'lee'],
        boys: [n('Likhith', 'Written by destiny', 'எழுத்தறிஞன்'), n('Lingesh', 'Lord Shiva', 'லிங்கேஸ்வரன்'), n('Lithesh', 'Graceful lord', 'அழகிய தலைவன்'), n('Lishanth', 'Peaceful & noble', 'அமைதியானவன்')],
        girls: [n('Likhitha', 'Graceful scholar', 'கல்விச் செல்வி'), n('Lishika', 'Delicate beauty', 'மென்மையானவள்'), n('Liyana', 'Tender & radiant', 'இனிமையானவள்'), n('Lipika', 'Sacred script', 'எழுத்தழகி')],
      },
      {
        pada: 2, en: 'Lu', ta: 'லு', prefixes: ['lu', 'loo'],
        boys: [n('Luv', 'Son of Lord Rama', 'லவன்'), n('Luvith', 'Beloved & noble', 'அன்பானவன்'), n('Lubdhak', 'Bright star Sirius', 'ஒளி நட்சத்திரம்'), n('Luvkush', 'Twin heirs of Ayodhya', 'லவகுசன்')],
        girls: [n('Luvya', 'Lovable & pure', 'அன்பிற்குரியவள்'), n('Luvina', 'Pure & graceful', 'தூய்மையானவள்'), n('Luhana', 'Enchanting', 'கவர்ச்சியானவள்'), n('Lushika', 'Luminous & bright', 'பிரகாசமானவள்')],
      },
      {
        pada: 3, en: 'Le', ta: 'லே', prefixes: ['le', 'lee', 'lai'],
        boys: [n('Lekhraj', 'King of learning', 'கல்வி அரசன்'), n('Lekhan', 'Learned author', 'அறிஞன்'), n('Lenish', 'Calm & steadfast', 'அமைதியானவன்'), n('Lekhith', 'Destined for greatness', 'சிறப்புடையவன்')],
        girls: [n('Lekha', 'Sacred writing, streak of light', 'லேகா, ஒளிக்கீற்று'), n('Leela', 'Divine play', 'லீலா, இறை விளையாட்டு'), n('Leelavathi', 'Graceful & devoted', 'லீலாவதி'), n('Lekshmi', 'Goddess of prosperity', 'லட்சுமி')],
      },
      {
        pada: 4, en: 'Lo', ta: 'லோ', prefixes: ['lo', 'lau'],
        boys: [n('Lokesh', 'Lord of the worlds', 'லோகேஷ், உலக நாயகன்'), n('Lohith', 'Lord Murugan / Mars, crimson', 'லோஹித், முருகன்'), n('Lokanathan', 'Lord of the universe', 'லோகநாதன்'), n('Lohitaksh', 'Lord Vishnu', 'விஷ்ணு')],
        girls: [n('Lochana', 'Bright-eyed goddess', 'லோசனா, அழகிய கண்கள்'), n('Lohitha', 'Goddess Lakshmi, auspicious', 'லோஹிதா'), n('Lokeshwari', 'Queen of the universe', 'லோகேஸ்வரி'), n('Lopitha', 'Graceful & pure', 'அழகியவள்')],
      },
    ],
  },
  {
    idx: 2, en: 'Krittika', ta: 'கார்த்திகை',
    padas: [
      {
        pada: 1, en: 'A', ta: 'அ', prefixes: ['a', 'aa'],
        boys: [n('Aarav', 'Peaceful & wise', 'அமைதியான, ஞானமுள்ள'), n('Arjun', 'Bright, heroic', 'அர்ஜுன், வீரன்'), n('Aravind', 'Sacred lotus', 'அரவிந்த், தாமரை'), n('Adhvik', 'Unique, unmatched', 'தனித்துவமானவன்'), n('Akshath', 'Unbreakable, sacred', 'அட்சதை, அழியாதவன்')],
        girls: [n('Ananya', 'Incomparable', 'அனன்யா, இணையற்றவள்'), n('Aadhya', 'First power, Goddess Durga', 'ஆதி சக்தி'), n('Aaradhya', 'Worshipped, blessed', 'வணங்கத்தக்கவள்'), n('Abinaya', 'Graceful expression', 'அபிநயா'), n('Akshaya', 'Everlasting prosperity', 'அக்ஷயா')],
      },
      {
        pada: 2, en: 'I / Ee', ta: 'இ / ஈ', prefixes: ['i', 'ee'],
        boys: [n('Ishaan', 'Lord Shiva, North-East', 'ஈசானன், சிவன்'), n('Iniyan', 'Sweet & kind', 'இனியன்'), n('Ilango', 'Noble Tamil prince', 'இளங்கோ'), n('Indrajith', 'Victorious warrior', 'இந்திரஜித்')],
        girls: [n('Iniya', 'Sweet & pleasant', 'இனியா, இனிமையானவள்'), n('Ishwarya', 'Wealth & grace', 'ஐஸ்வர்யா, செல்வம்'), n('Indhumathi', 'Full moon', 'இந்துமதி'), n('Isha', 'Goddess Parvati, protector', 'ஈஷா')],
      },
      {
        pada: 3, en: 'U', ta: 'உ', prefixes: ['u', 'oo'],
        boys: [n('Udhay', 'Rising Sun', 'உதயம், சூரியன்'), n('Udhayan', 'Dawn of success', 'உதயன்'), n('Utkarsh', 'Prosperity, elevation', 'உயர்வு'), n('Ulaganathan', 'Lord of the world', 'உலகநாதன்')],
        girls: [n('Uma', 'Goddess Parvati', 'உமா, பார்வதி'), n('Uthra', 'Superior, star Uttara', 'உத்ரா'), n('Udhaya', 'Sunrise, radiance', 'உதயா'), n('Urvashi', 'Celestial grace', 'ஊர்வசி')],
      },
      {
        pada: 4, en: 'E / Ea', ta: 'எ / ஏ', prefixes: ['e', 'ea'],
        boys: [n('Eswar', 'Supreme Lord Shiva', 'ஈஸ்வரன்'), n('Ezhilan', 'Handsome, graceful', 'எழிலன்'), n('Eshaan', 'Lord of prosperity', 'ஈசானன்'), n('Elangovan', 'Classic Tamil poet-prince', 'இளங்கோவன்')],
        girls: [n('Ezhil', 'Pure beauty', 'எழில், அழகு'), n('Eshwari', 'Goddess Parvati', 'ஈஸ்வரி'), n('Ezhilarasi', 'Queen of grace', 'எழிலரசி'), n('Ekta', 'Unity & harmony', 'ஒற்றுமை')],
      },
    ],
  },
  {
    idx: 3, en: 'Rohini', ta: 'ரோகிணி',
    padas: [
      {
        pada: 1, en: 'O', ta: 'ஒ / ஓ', prefixes: ['o', 'om'],
        boys: [n('Omkar', 'Sacred sound Om', 'ஓம்காரம்'), n('Ojas', 'Vitality, brilliance', 'ஒளி, ஆற்றல்'), n('Omprakash', 'Divine light of Om', 'ஓம் பிரகாஷ்'), n('Oviyan', 'Master artist', 'ஓவியன்')],
        girls: [n('Oviya', 'Beautiful painting', 'ஓவியா'), n('Ojaswini', 'Radiant & strong', 'ஒளிமிக்கவள்'), n('Omsree', 'Auspicious Om', 'ஓம்ஸ்ரீ'), n('Oorja', 'Pure energy', 'ஆற்றல்')],
      },
      {
        pada: 2, en: 'Va', ta: 'வா', prefixes: ['va', 'vaa', 'wa'],
        boys: [n('Vasanth', 'Spring season', 'வசந்த்'), n('Varun', 'Lord of waters', 'வருண்'), n('Vallavan', 'Skilled & mighty', 'வல்லவன்'), n('Vamsi', 'Flute of Krishna', 'வம்சி')],
        girls: [n('Varsha', 'Blessing of rain', 'வர்ஷா'), n('Vani', 'Goddess Saraswati', 'வாணி, சரஸ்வதி'), n('Vasundhara', 'Mother Earth', 'வசுந்தரா'), n('Vaishnavi', 'Goddess Lakshmi/Shakti', 'வைஷ்ணவி')],
      },
      {
        pada: 3, en: 'Vi', ta: 'வி', prefixes: ['vi', 'vee'],
        boys: [n('Vikram', 'Valor & wisdom', 'விக்ரம், வீரம்'), n('Vihaan', 'First ray of dawn', 'விடியல்'), n('Vishnu', 'Lord Mahavishnu', 'விஷ்ணு'), n('Vinay', 'Humility & discipline', 'வினய்'), n('Vignesh', 'Lord Ganesha', 'விக்னேஷ்')],
        girls: [n('Vidya', 'Sacred knowledge', 'வித்யா, கல்வி'), n('Vimala', 'Pure & spotless', 'விமலா'), n('Vishali', 'Broad-minded, grand', 'விசாலி'), n('Vinitha', 'Humble & graceful', 'வினிதா')],
      },
      {
        pada: 4, en: 'Vu', ta: 'வு', prefixes: ['vu', 'voo', 'vy', 'vr'],
        boys: [n('Vushal', 'Great & expansive', 'பெரியவன்'), n('Vuraj', 'Radiant ruler', 'ஒளி அரசன்'), n('Vrishank', 'Lord Shiva', 'சிவபெருமான்'), n('Vuyyur', 'Steadfast & noble', 'நிலையானவன்')],
        girls: [n('Vrinda', 'Sacred Tulasi, Goddess Radha', 'பிருந்தா, துளசி'), n('Vrunda', 'Goddess Lakshmi', 'விருந்தா'), n('Vushali', 'Prosperous & wise', 'வளமானவள்'), n('Vruthi', 'Graceful nature', 'நல்லியல்பு')],
      },
    ],
  },
  {
    idx: 4, en: 'Mrigashira', ta: 'மிருகசீரிஷம்',
    padas: [
      {
        pada: 1, en: 'Ve', ta: 'வே', prefixes: ['ve', 'vai'],
        boys: [n('Velan', 'Lord Murugan', 'வேலன், முருகன்'), n('Venkatesh', 'Lord Balaji', 'வெங்கடேஷ்'), n('Vedanth', 'Vedic wisdom', 'வேதாந்தம்'), n('Vetrivel', 'Victorious spear of Murugan', 'வெற்றிவேல்')],
        girls: [n('Veda', 'Sacred Vedas', 'வேதா'), n('Vennila', 'Bright full moon', 'வெண்ணிலா'), n('Vedika', 'Sacred altar, consciousness', 'வேதிகா'), n('Velvizhi', 'Graceful eyes', 'வேல்விழி')],
      },
      {
        pada: 2, en: 'Vo', ta: 'வோ', prefixes: ['vo', 'voh'],
        boys: [n('Vohith', 'Noble & steadfast', 'உயர்ந்தவன்'), n('Voman', 'Protected by grace', 'அருள் பெற்றவன்'), n('Voshith', 'Radiant & auspicious', 'ஒளிமிக்கவன்'), n('Vokesh', 'Lord of speech', 'வாக்கீசன்')],
        girls: [n('Vohini', 'Graceful & serene', 'அமைதியானவள்'), n('Voshika', 'Bright & blessed', 'ஒளிமிக்கவள்'), n('Vonalika', 'Sweet melody', 'இனிமையானவள்'), n('Vomika', 'Divine radiance', 'தெய்வீக ஒளி')],
      },
      {
        pada: 3, en: 'Ka', ta: 'கா', prefixes: ['ka', 'kaa'],
        boys: [n('Karthik', 'Lord Murugan', 'கார்த்திக், முருகன்'), n('Kavin', 'Handsome, poetic', 'கவின், அழகிய'), n('Kathir', 'Ray of sunlight', 'கதிர்'), n('Kannan', 'Lord Krishna', 'கண்ணன்')],
        girls: [n('Kavya', 'Poetry, epic grace', 'காவியா'), n('Kaveri', 'Sacred river Kaveri', 'காவேரி'), n('Kalyani', 'Auspicious Goddess Parvati', 'கல்யாணி'), n('Kamakshi', 'Goddess of Kanchipuram', 'காமாக்ஷி')],
      },
      {
        pada: 4, en: 'Ki', ta: 'கி', prefixes: ['ki', 'kee'],
        boys: [n('Kiran', 'Beam of light', 'கிரண், ஒளிக்கதிர்'), n('Kishore', 'Youthful Lord Krishna', 'கிஷோர்'), n('Kiruba', 'Divine grace', 'கிருபா'), n('Kirthik', 'Fame & Murugan', 'கீர்த்திக்')],
        girls: [n('Keerthana', 'Devotional hymn', 'கீர்த்தனா'), n('Keerthi', 'Fame & glory', 'கீர்த்தி'), n('Kiruthika', 'Star Krittika', 'கிருத்திகா'), n('Kishori', 'Young & graceful Radha', 'கிஷோரி')],
      },
    ],
  },
  {
    idx: 5, en: 'Ardra', ta: 'திருவாதிரை',
    padas: [
      {
        pada: 1, en: 'Ku', ta: 'கு', prefixes: ['ku', 'koo'],
        boys: [n('Kumaran', 'Lord Murugan', 'குமரன், முருகன்'), n('Kugan', 'Lord Subramanya', 'குகன்'), n('Kunal', 'Lotus, golden bird', 'குணால்'), n('Kushal', 'Clever & prosperous', 'குஷால்')],
        girls: [n('Kumudha', 'White lotus', 'குமுதா'), n('Kundhavi', 'Chola princess', 'குந்தவை'), n('Kuzhalini', 'Sweet as flute', 'குழலினி'), n('Kumari', 'Goddess Kanyakumari', 'குமாரி')],
      },
      {
        pada: 2, en: 'Gha / Ka', ta: 'க / க்ஷ', prefixes: ['gha', 'ga', 'ka'],
        boys: [n('Ghanashyam', 'Lord Krishna', 'கனசியாம்'), n('Gaurav', 'Honour & dignity', 'கௌரவம்'), n('Gajanan', 'Lord Ganesha', 'கஜானனன்'), n('Kamalesh', 'Lord Vishnu', 'கமலேஷ்')],
        girls: [n('Ghanavi', 'Graceful & melodious', 'கனவி'), n('Gayathri', 'Sacred Gayatri Mantra', 'காயத்ரி'), n('Kamali', 'Lotus goddess', 'கமலி'), n('Gagana', 'Sky, expansive', 'ககனா')],
      },
      {
        pada: 3, en: 'Nga / Cha', ta: 'ங / ச', prefixes: ['nga', 'cha', 'sa'],
        boys: [n('Charan', 'Sacred feet, humble', 'சரண்'), n('Chandru', 'Moon, serene', 'சந்துரு'), n('Chanakya', 'Master strategist', 'சாணக்கியன்'), n('Chaitanya', 'Divine consciousness', 'சைதன்யா')],
        girls: [n('Charulatha', 'Graceful creeper', 'சாருலதா'), n('Chandra', 'Radiant Moon', 'சந்திரா'), n('Charanya', 'Refuge of grace', 'சரண்யா'), n('Chaitra', 'First auspicious month', 'சைத்ரா')],
      },
      {
        pada: 4, en: 'Chha', ta: 'ச / சா', prefixes: ['chha', 'cha', 'sha'],
        boys: [n('Chhatrapati', 'Noble protector', 'சத்திரபதி'), n('Chhandak', 'Rhythmic & joyful', 'சந்தக்'), n('Chandrahas', 'Smiling like the moon', 'சந்திரஹாஸ்'), n('Chaitesh', 'Lord of consciousness', 'சைதேஷ்')],
        girls: [n('Chhaya', 'Soothing shade, Sun consort', 'சாயா'), n('Chhavi', 'Radiant reflection', 'சவி'), n('Charitha', 'Virtuous character', 'சரிதா'), n('Chanchala', 'Lively & bright', 'சஞ்சலா')],
      },
    ],
  },
  {
    idx: 6, en: 'Punarvasu', ta: 'புனர்பூசம்',
    padas: [
      {
        pada: 1, en: 'Ke', ta: 'கே', prefixes: ['ke', 'kai'],
        boys: [n('Keshav', 'Lord Krishna/Vishnu', 'கேசவன்'), n('Kedar', 'Lord Shiva of Kedarnath', 'கேதார்'), n('Keshavan', 'Radiant Lord Vishnu', 'கேசவன்'), n('Kethu', 'Banner of victory', 'கேது')],
        girls: [n('Keshika', 'Graceful & blessed', 'கேஷிகா'), n('Kethaki', 'Fragrant flower', 'கேதகி'), n('Keshini', 'Graceful goddess', 'கேஷினி'), n('Keya', 'Monsoon blossom', 'கேயா')],
      },
      {
        pada: 2, en: 'Ko', ta: 'கோ', prefixes: ['ko', 'kau'],
        boys: [n('Kovalan', 'Classic Tamil hero', 'கோவலன்'), n('Koushik', 'Sage Vishwamitra', 'கௌசிக்'), n('Koteshwar', 'Supreme Lord Shiva', 'கோடீஸ்வரர்'), n('Kovidh', 'Wise scholar', 'அறிஞன்')],
        girls: [n('Komal', 'Tender & gentle', 'கோமல்'), n('Kousalya', 'Mother of Lord Rama', 'கௌசல்யா'), n('Kokila', 'Sweet cuckoo voice', 'கோகிலா'), n('Kothai', 'Andal, garland of flowers', 'கோதை')],
      },
      {
        pada: 3, en: 'Ha', ta: 'ஹா', prefixes: ['ha', 'haa'],
        boys: [n('Harish', 'Lord Vishnu & Shiva', 'ஹரி ஈசன்'), n('Hari', 'Lord Narayana', 'ஹரி'), n('Harsha', 'Pure joy', 'ஹர்ஷா, மகிழ்ச்சி'), n('Hanumanth', 'Devoted & mighty', 'ஹனுமந்த்')],
        girls: [n('Harini', 'Graceful, Goddess Lakshmi', 'ஹரிணி'), n('Hamsa', 'Sacred swan', 'ஹம்சா'), n('Harshitha', 'Full of joy', 'ஹர்ஷிதா'), n('Hasini', 'Always smiling', 'ஹாசினி')],
      },
      {
        pada: 4, en: 'Hi', ta: 'ஹி', prefixes: ['hi', 'hee'],
        boys: [n('Hitesh', 'Lord of goodness', 'ஹிதேஷ்'), n('Himanshu', 'Cool moon', 'ஹிமான்ஷு'), n('Hiranya', 'Golden radiance', 'ஹிரண்யன்'), n('Hitharth', 'Well-wisher', 'நலம் விரும்பி')],
        girls: [n('Hima', 'Snow-pure, Parvati', 'ஹிமா'), n('Hiranmayi', 'Golden beauty', 'ஹிரண்மயி'), n('Hithashi', 'Kind-hearted', 'ஹிதாஷி'), n('Himaja', 'Daughter of Himalaya, Parvati', 'ஹிமஜா')],
      },
    ],
  },
  {
    idx: 7, en: 'Pushya', ta: 'பூசம்',
    padas: [
      {
        pada: 1, en: 'Hu', ta: 'ஹு', prefixes: ['hu', 'hoo', 'hru'],
        boys: [n('Hruday', 'Kind heart', 'இதயம்'), n('Huvish', 'Noble & valiant', 'உயர்ந்தவன்'), n('Hulas', 'Joy & celebration', 'மகிழ்ச்சி'), n('Hushanth', 'Peaceful & bright', 'அமைதியானவன்')],
        girls: [n('Hrudaya', 'Compassionate heart', 'கருணை உள்ளம்'), n('Huvika', 'Graceful & serene', 'அமைதியானவள்'), n('Hunar', 'Talented & gifted', 'திறமைசாலி'), n('Hushika', 'Cheerful & wise', 'மகிழ்ச்சியானவள்')],
      },
      {
        pada: 2, en: 'He', ta: 'ஹே', prefixes: ['he', 'hai'],
        boys: [n('Hemanth', 'Golden winter season', 'ஹேமந்த்'), n('Hemesh', 'Lord of gold', 'ஹேமேஷ்'), n('Hemachandra', 'Golden moon', 'ஹேமச்சந்திரன்'), n('Heramb', 'Lord Ganesha', 'ஹேரம்ப கணபதி')],
        girls: [n('Hema', 'Golden, Goddess Parvati', 'ஹேமா, பொன்'), n('Hemalatha', 'Golden creeper', 'ஹேமலதா'), n('Hemavathi', 'Golden raga, Parvati', 'ஹேமாவதி'), n('Heshika', 'Golden grace', 'ஹேஷிகா')],
      },
      {
        pada: 3, en: 'Ho', ta: 'ஹோ', prefixes: ['ho', 'hau'],
        boys: [n('Honesh', 'Truthful & noble', 'நேர்மையானவன்'), n('Hoshith', 'Joyful & alert', 'மகிழ்ச்சியானவன்'), n('Hotra', 'Sacred Vedic offering', 'ஹோத்ரா'), n('Hovish', 'Blessed with prosperity', 'வளமானவன்')],
        girls: [n('Hoshika', 'Bright & joyful', 'ஒளிமிக்கவள்'), n('Honika', 'Sweet & gracious', 'இனிமையானவள்'), n('Hovitha', 'Auspicious & pure', 'சுபமானவள்'), n('Holika', 'Sacred festival glow', 'ஒளி சுடர்')],
      },
      {
        pada: 4, en: 'Da', ta: 'டா / தா', prefixes: ['da', 'daa', 'dha'],
        boys: [n('Daksh', 'Capable, brilliant', 'தக்ஷ், திறமைசாலி'), n('Dharshan', 'Divine vision', 'தரிசனம்'), n('Damodar', 'Lord Krishna', 'தாமோதரன்'), n('Danush', 'Sacred bow', 'தனுஷ்')],
        girls: [n('Dakshayani', 'Goddess Parvati', 'தாட்சாயணி'), n('Darshini', 'One who blesses with vision', 'தர்ஷினி'), n('Damayanti', 'Graceful queen', 'தமயந்தி'), n('Dayanidhi', 'Ocean of compassion', 'தயாநிதி')],
      },
    ],
  },
  {
    idx: 8, en: 'Ashlesha', ta: 'ஆயில்யம்',
    padas: [
      {
        pada: 1, en: 'Di', ta: 'டி / தி', prefixes: ['di', 'dee', 'dhi', 'dhee'],
        boys: [n('Dinesh', 'Lord of the day, Sun', 'தினேஷ், சூரியன்'), n('Divakar', 'Radiant Sun', 'திவாகர்'), n('Dheeraj', 'Courage & patience', 'தீரஜ்'), n('Dipesh', 'Lord of light', 'தீபேஷ்')],
        girls: [n('Divya', 'Divine radiance', 'திவ்யா'), n('Diya', 'Sacred lamp', 'தியா, தீபம்'), n('Deepika', 'Little glowing lamp', 'தீபிகா'), n('Disha', 'Direction, auspicious path', 'திஷா')],
      },
      {
        pada: 2, en: 'Du', ta: 'டு / து', prefixes: ['du', 'doo', 'dhu'],
        boys: [n('Durai', 'Noble leader', 'துரை'), n('Dushyanth', 'Heroic king', 'துஷ்யந்த்'), n('Durgesh', 'Lord of fortress', 'துர்கேஷ்'), n('Duvith', 'Bright & pure', 'தூயவன்')],
        girls: [n('Durga', 'Goddess Durga', 'துர்க்கா'), n('Durgadevi', 'Invincible Mother', 'துர்க்காதேவி'), n('Dulari', 'Beloved daughter', 'அன்பு மகள்'), n('Duvika', 'Graceful & serene', 'அமைதியானவள்')],
      },
      {
        pada: 3, en: 'De', ta: 'டே / தே', prefixes: ['de', 'dai', 'dhe'],
        boys: [n('Dev', 'Divine lord', 'தேவ்'), n('Devan', 'Celestial, godly', 'தேவன்'), n('Devansh', 'Part of the divine', 'தேவாம்சம்'), n('Devesh', 'Lord of gods, Shiva', 'தேவேஷ்')],
        girls: [n('Devika', 'Little goddess', 'தேவிகா'), n('Deepa', 'Luminous lamp', 'தீபா'), n('Devayani', 'Celestial grace', 'தேவயானி'), n('Devasena', 'Consort of Lord Murugan', 'தெய்வானை')],
      },
      {
        pada: 4, en: 'Do', ta: 'டோ / தோ', prefixes: ['do', 'dau'],
        boys: [n('Doran', 'Precious gift', 'அரிய பரிசு'), n('Doshith', 'Clear-minded & noble', 'தெளிவானவன்'), n('Dorai', 'Respected chief', 'துரை'), n('Dovish', 'Blessed & peaceful', 'அமைதியானவன்')],
        girls: [n('Doyel', 'Melodious songbird', 'இனிய குரல்'), n('Dolika', 'Graceful & gentle', 'மென்மையானவள்'), n('Doshika', 'Pure & bright', 'தூய்மையானவள்'), n('Donika', 'Noble & radiant', 'உயர்ந்தவள்')],
      },
    ],
  },
  {
    idx: 9, en: 'Magha', ta: 'மகம்',
    padas: [
      {
        pada: 1, en: 'Ma', ta: 'மா', prefixes: ['ma', 'maa'],
        boys: [n('Madhav', 'Lord Krishna', 'மாதவன்'), n('Manoj', 'Born of the mind', 'மனோஜ்'), n('Mahesh', 'Supreme Lord Shiva', 'மகேஷ்'), n('Mayuran', 'Lord Murugan', 'மயூரன்')],
        girls: [n('Madhavi', 'Spring creeper, Lakshmi', 'மாதவி'), n('Malini', 'Fragrant garland', 'மாலினி'), n('Mahalakshmi', 'Goddess of wealth', 'மகாலட்சுமி'), n('Manasa', 'Serene mind, Goddess', 'மானசா')],
      },
      {
        pada: 2, en: 'Mi', ta: 'மி', prefixes: ['mi', 'mee'],
        boys: [n('Mithran', 'Friend, radiant Sun', 'மித்ரன், சூரியன்'), n('Mithun', 'Harmonious union', 'மிதுன்'), n('Milan', 'Auspicious meeting', 'மிலன்'), n('Mihir', 'Bright Sun', 'மிஹிர்')],
        girls: [n('Mithra', 'Friendly, solar grace', 'மித்ரா'), n('Meenakshi', 'Goddess of Madurai', 'மீனாட்சி'), n('Meera', 'Devotee of Krishna', 'மீரா'), n('Mirunalini', 'Lotus stem', 'மிருணாளினி')],
      },
      {
        pada: 3, en: 'Mu', ta: 'மு', prefixes: ['mu', 'moo'],
        boys: [n('Murugan', 'Lord Kartikeya', 'முருகன்'), n('Mukund', 'Lord Vishnu, liberator', 'முகுந்தன்'), n('Mugilan', 'Rain cloud, generous', 'முகிலன்'), n('Murali', 'Flute of Krishna', 'முரளி')],
        girls: [n('Muktha', 'Luminous pearl', 'முக்தா, முத்து'), n('Mullai', 'Sacred jasmine', 'முல்லை'), n('Muthulakshmi', 'Pearl of Lakshmi', 'முத்துலட்சுமி'), n('Mugil', 'Soft raincloud', 'முகில்')],
      },
      {
        pada: 4, en: 'Me', ta: 'மே', prefixes: ['me', 'mai'],
        boys: [n('Meghanathan', 'Lord of the clouds', 'மேகநாதன்'), n('Meenakshi Sundaram', 'Lord Sundareswarar', 'மீனாட்சி சுந்தரம்'), n('Medhansh', 'Born with intellect', 'அறிவாற்றல்'), n('Meyyappan', 'Lord of truth', 'மெய்யப்பன்')],
        girls: [n('Megha', 'Blessed raincloud', 'மேகா'), n('Menaka', 'Celestial beauty', 'மேனகா'), n('Medha', 'Wisdom, Goddess Saraswati', 'மேதா, அறிவு'), n('Meghna', 'Graceful river', 'மேக்னா')],
      },
    ],
  },
  {
    idx: 10, en: 'Purva Phalguni', ta: 'பூரம்',
    padas: [
      {
        pada: 1, en: 'Mo', ta: 'மோ', prefixes: ['mo', 'mau'],
        boys: [n('Mohan', 'Enchanting Krishna', 'மோகன்'), n('Mouli', 'Crown of Shiva', 'மௌலி'), n('Mokshith', 'Liberated & serene', 'மோக்ஷித்'), n('Mohith', 'Charming & beloved', 'மோஹித்')],
        girls: [n('Mohana', 'Charming & graceful', 'மோகனா'), n('Moksha', 'Spiritual liberation', 'மோக்ஷா'), n('Monika', 'Wise advisor', 'மோனிகா'), n('Mounika', 'Peaceful silence', 'மௌனிகா')],
      },
      {
        pada: 2, en: 'Ta', ta: 'டா / தா', prefixes: ['ta', 'taa', 'tha'],
        boys: [n('Tarun', 'Youthful & vibrant', 'தருண்'), n('Tanish', 'Ambition & jewel', 'தனிஷ்'), n('Thamizh', 'Classical Tamil', 'தமிழ்'), n('Tharun', 'Evergreen youth', 'தருண்')],
        girls: [n('Tanvi', 'Delicate, Goddess Durga', 'தன்வி'), n('Tharini', 'Goddess Parvati, saviour', 'தாரிணி'), n('Thara', 'Shining star', 'தாரா, நட்சத்திரம்'), n('Tamizharasi', 'Queen of Tamil', 'தமிழரசி')],
      },
      {
        pada: 3, en: 'Ti', ta: 'டி / தி', prefixes: ['ti', 'tee', 'thi'],
        boys: [n('Tilak', 'Auspicious sacred mark', 'திலக்'), n('Thirumal', 'Lord Mahavishnu', 'திருமால்'), n('Thiru', 'Sacred prosperity', 'திரு'), n('Tirth', 'Holy pilgrimage', 'தீர்த்தம்')],
        girls: [n('Thilaga', 'Auspicious mark', 'திலகா'), n('Thilothama', 'Supreme beauty', 'திலோத்தமா'), n('Tisha', 'Happiness & grace', 'திஷா'), n('Thiyashini', 'Radiant & pure', 'தியாஷினி')],
      },
      {
        pada: 4, en: 'Tu', ta: 'டு / து', prefixes: ['tu', 'too', 'thu'],
        boys: [n('Tushar', 'Pure morning dew', 'துஷார்'), n('Tulasidas', 'Devotee of Rama', 'துளசிதாஸ்'), n('Thulasiram', 'Sacred Tulasi & Rama', 'துளசிராம்'), n('Tuvish', 'Strong & radiant', 'வலிமையானவன்')],
        girls: [n('Tulasi', 'Sacred holy basil', 'துளசி'), n('Tuhina', 'Morning snow/dew', 'துஹினா'), n('Turanya', 'Swift & graceful', 'துரண்யா'), n('Tushitha', 'Content & joyful', 'மகிழ்ச்சியானவள்')],
      },
    ],
  },
  {
    idx: 11, en: 'Uttara Phalguni', ta: 'உத்திரம்',
    padas: [
      {
        pada: 1, en: 'Te', ta: 'டே / தே', prefixes: ['te', 'the', 'tai'],
        boys: [n('Tejas', 'Radiant brilliance', 'தேஜஸ், ஒளி'), n('Tejesh', 'Lord of splendour', 'தேஜேஷ்'), n('Thennavan', 'Pandyan king', 'தென்னவன்'), n('Tejveer', 'Radiant warrior', 'ஒளி வீரன்')],
        girls: [n('Tejaswini', 'Radiant & powerful', 'தேஜஸ்வினி'), n('Thenmozhi', 'Honey-sweet speech', 'தேன்மொழி'), n('Tejal', 'Luminous glow', 'தேஜல்'), n('Thenral', 'Cool southern breeze', 'தென்றல்')],
      },
      {
        pada: 2, en: 'To', ta: 'டோ / தோ', prefixes: ['to', 'tho'],
        boys: [n('Toshith', 'Pleased & satisfied', 'மகிழ்ச்சியானவன்'), n('Thondaiman', 'Noble Tamil chieftain', 'தொண்டைமான்'), n('Toshan', 'Bringer of joy', 'மகிழ்ச்சி தருபவன்'), n('Toran', 'Auspicious gateway', 'தோரணம்')],
        girls: [n('Toshani', 'Goddess Durga, satisfying', 'தோஷனி'), n('Toshika', 'Joyful & calm', 'மகிழ்ச்சியானவள்'), n('Thogai', 'Graceful peacock plume', 'தோகை'), n('Torani', 'Auspicious welcome', 'தோரணி')],
      },
      {
        pada: 3, en: 'Pa', ta: 'பா', prefixes: ['pa', 'paa', 'pr'],
        boys: [n('Parthiban', 'Valiant prince Arjuna', 'பார்த்திபன்'), n('Pranav', 'Sacred syllable Om', 'பிரணவம் (ஓம்)'), n('Praveen', 'Skilled & wise', 'பிரவீன்'), n('Pavan', 'Pure breeze', 'பவன்')],
        girls: [n('Pavithra', 'Pure & sacred', 'பவித்ரா'), n('Pallavi', 'New tender leaf', 'பல்லவி'), n('Padmavathi', 'Goddess Lakshmi', 'பத்மாவதி'), n('Parvathi', 'Goddess Parvati', 'பார்வதி')],
      },
      {
        pada: 4, en: 'Pi', ta: 'பி', prefixes: ['pi', 'pee', 'pri'],
        boys: [n('Piyush', 'Divine nectar', 'பியூஷ், அமிர்தம்'), n('Pinakin', 'Lord Shiva', 'பினாகின்'), n('Prithvi', 'Steadfast Earth', 'பிருத்வி'), n('Pritam', 'Beloved', 'பிரியமானவன்')],
        girls: [n('Priya', 'Beloved & dear', 'பிரியா'), n('Priyadharshini', 'Pleasing to behold', 'பிரியதர்ஷினி'), n('Piyali', 'Graceful tree', 'பியாலி'), n('Pingala', 'Goddess Lakshmi', 'பிங்களா')],
      },
    ],
  },
  {
    idx: 12, en: 'Hasta', ta: 'ஹஸ்தம்',
    padas: [
      {
        pada: 1, en: 'Pu', ta: 'பூ', prefixes: ['pu', 'poo'],
        boys: [n('Pugazh', 'Fame & glory', 'புகழ்'), n('Pugazhendhi', 'Carrier of fame', 'புகழேந்தி'), n('Punit', 'Pure & sacred', 'புனிதன்'), n('Purushotham', 'Supreme Lord Vishnu', 'புருஷோத்தமன்')],
        girls: [n('Poornima', 'Full moon night', 'பூர்ணிமா'), n('Pooja', 'Sacred worship', 'பூஜா'), n('Punitha', 'Pure & virtuous', 'புனிதா'), n('Poonguzhali', 'Flower-adorned beauty', 'பூங்குழலி')],
      },
      {
        pada: 2, en: 'Sha', ta: 'ஷா / சா', prefixes: ['sha', 'sa'],
        boys: [n('Sharath', 'Autumn clarity', 'சரத்'), n('Shanmugam', 'Six-faced Lord Murugan', 'சண்முகம்'), n('Shankar', 'Lord Shiva', 'சங்கர்'), n('Shashank', 'Radiant Moon', 'சசாங்க்')],
        girls: [n('Shalini', 'Modest & graceful', 'ஷாலினி'), n('Shanthi', 'Deep peace', 'சாந்தி'), n('Sharanya', 'Refuge, Goddess Durga', 'சரண்யா'), n('Sharmila', 'Protected & joyful', 'ஷர்மிளா')],
      },
      {
        pada: 3, en: 'Na / Naa', ta: 'ண / நா', prefixes: ['na', 'naa'],
        boys: [n('Nandha', 'Joyful, father of Krishna', 'நந்தன்'), n('Naveen', 'Ever new & fresh', 'நவீன்'), n('Narayanan', 'Lord Mahavishnu', 'நாராயணன்'), n('Naren', 'King of men', 'நரேன்')],
        girls: [n('Nandhini', 'Delightful, Goddess Durga', 'நந்தினி'), n('Nayana', 'Graceful eyes', 'நயனா'), n('Nalini', 'Sacred lotus', 'நளினி'), n('Navya', 'Praiseworthy & fresh', 'நவ்யா')],
      },
      {
        pada: 4, en: 'Tha', ta: 'தா', prefixes: ['tha', 'ta'],
        boys: [n('Tharun', 'Youthful & vibrant', 'தருண்'), n('Tharani', 'Sun, protector', 'தரணி'), n('Thangaraj', 'Golden king', 'தங்கராஜ்'), n('Thavish', 'Strong & heavenly', 'தவிஷ்')],
        girls: [n('Tharini', 'Goddess Parvati', 'தாரிணி'), n('Tharika', 'Shining star', 'தாரிகா'), n('Thangam', 'Pure gold', 'தங்கம்'), n('Thanya', 'Blessed & grateful', 'தன்யா')],
      },
    ],
  },
  {
    idx: 13, en: 'Chitra', ta: 'சித்திரை',
    padas: [
      {
        pada: 1, en: 'Pe', ta: 'பே', prefixes: ['pe', 'pai'],
        boys: [n('Perumal', 'Supreme Lord Vishnu', 'பெருமாள்'), n('Periyanayagam', 'Great leader', 'பெரியநாயகம்'), n('Peshwanth', 'Noble guide', 'வழிகாட்டி'), n('Peyalwar', 'Sacred Vaishnava saint', 'பேயாழ்வார்')],
        girls: [n('Pechiammal', 'Protective Mother Goddess', 'பேச்சியம்மாள்'), n('Periyanayaki', 'Goddess Parvati', 'பெரியநாயகி'), n('Peralagi', 'Supreme beauty', 'பேரழகி'), n('Pehal', 'Graceful beginning', 'நல்ல தொடக்கம்')],
      },
      {
        pada: 2, en: 'Po', ta: 'போ', prefixes: ['po', 'pau'],
        boys: [n('Ponnambalam', 'Golden hall of Chidambaram', 'பொன்னம்பலம்'), n('Ponraj', 'Golden monarch', 'பொன்ராஜ்'), n('Ponnusamy', 'Golden lord', 'பொன்னுசாமி'), n('Porselvan', 'Golden prosperity', 'பொற்செல்வன்')],
        girls: [n('Ponni', 'Sacred Kaveri, golden', 'பொன்னி'), n('Poomani', 'Flower jewel', 'பூமணி'), n('Ponmozhi', 'Golden words', 'பொன்மொழி'), n('Pournami', 'Full moon', 'பௌர்ணமி')],
      },
      {
        pada: 3, en: 'Ra', ta: 'ரா', prefixes: ['ra', 'raa'],
        boys: [n('Raghav', 'Lord Rama', 'ராகவன்'), n('Rajesh', 'King of kings', 'ராஜேஷ்'), n('Rakesh', 'Lord of full moon', 'ராகேஷ்'), n('Ramanan', 'Delightful Lord Rama', 'ரமணன்')],
        girls: [n('Radha', 'Prosperity, consort of Krishna', 'ராதா'), n('Ramya', 'Delightful & beautiful', 'ரம்யா'), n('Ragini', 'Classical melody', 'ராகினி'), n('Ranjani', 'Giver of joy', 'ரஞ்சனி')],
      },
      {
        pada: 4, en: 'Ri', ta: 'ரி', prefixes: ['ri', 'ree'],
        boys: [n('Rishi', 'Vedic sage, seer', 'ரிஷி, ஞானி'), n('Rithvik', 'Sacred Vedic priest', 'ரித்விக்'), n('Rishabh', 'Noble & virtuous', 'ரிஷப்'), n('Rithesh', 'Lord of truth', 'ரிதேஷ்')],
        girls: [n('Riya', 'Graceful singer', 'ரியா'), n('Rithika', 'Stream of joy', 'ரித்திகா'), n('Rishika', 'Saintly & wise', 'ரிஷிகா'), n('Ridhima', 'Full of love', 'ரிதிமா')],
      },
    ],
  },
  {
    idx: 14, en: 'Swati', ta: 'சுவாதி',
    padas: [
      {
        pada: 1, en: 'Ru', ta: 'ரு', prefixes: ['ru', 'roo'],
        boys: [n('Rudra', 'Lord Shiva', 'ருத்ரன்'), n('Rudransh', 'Part of Lord Shiva', 'ருத்ராம்சம்'), n('Rupesh', 'Lord of beauty', 'ரூபேஷ்'), n('Ruchir', 'Bright & charming', 'ஒளிமிக்கவன்')],
        girls: [n('Rukmini', 'Consort of Krishna', 'ருக்மணி'), n('Rupali', 'Graceful beauty', 'ரூபாலி'), n('Ruchitha', 'Bright & luminous', 'ருச்சிதா'), n('Rudrani', 'Goddess Parvati', 'ருத்ராணி')],
      },
      {
        pada: 2, en: 'Re', ta: 'ரே', prefixes: ['re', 'rai'],
        boys: [n('Revant', 'Son of Sun God', 'ரேவந்த்'), n('Reyansh', 'Ray of divine light', 'ஒளிக்கதிர்'), n('Renish', 'Lord of radiance', 'ரேனிஷ்'), n('Revanth', 'Swift & prosperous', 'ரேவந்த்')],
        girls: [n('Revathi', 'Prosperous star Revati', 'ரேவதி'), n('Rekha', 'Auspicious line', 'ரேகா'), n('Renuka', 'Mother Goddess', 'ரேணுகா'), n('Reshma', 'Silken & soft', 'ரேஷ்மா')],
      },
      {
        pada: 3, en: 'Ro', ta: 'ரோ', prefixes: ['ro', 'rau'],
        boys: [n('Rohan', 'Ascending, healing', 'ரோஹன், உயர்வு'), n('Rohit', 'First rays of Sun', 'ரோஹித்'), n('Roshan', 'Illuminated & bright', 'ரோஷன்'), n('Ronesh', 'Joyful leader', 'ரோனேஷ்')],
        girls: [n('Roshini', 'Radiant brightness', 'ரோஷினி, ஒளி'), n('Rohini', 'Star of growth, Moon consort', 'ரோகிணி'), n('Roja', 'Fragrant rose', 'ரோஜா'), n('Roshna', 'Shining light', 'பிரகாசம்')],
      },
      {
        pada: 4, en: 'Ta', ta: 'தா', prefixes: ['ta', 'taa', 'tha'],
        boys: [n('Tamil', 'Classical Tamil', 'தமிழ்'), n('Tanish', 'Precious jewel', 'தனிஷ்'), n('Tarak', 'Star, protector', 'தாரக்'), n('Tanmay', 'Deeply absorbed', 'தன்மய்')],
        girls: [n('Tanvi', 'Graceful, Goddess Durga', 'தன்வி'), n('Tamizh', 'Sweet Tamil', 'தமிழ்'), n('Tanya', 'Of noble family', 'தன்யா'), n('Tara', 'Guiding star', 'தாரா')],
      },
    ],
  },
  {
    idx: 15, en: 'Vishakha', ta: 'விசாகம்',
    padas: [
      {
        pada: 1, en: 'Ti', ta: 'தி', prefixes: ['ti', 'thi', 'tee'],
        boys: [n('Thirumal', 'Lord Vishnu', 'திருமால்'), n('Thirumurugan', 'Lord Murugan', 'திருமுருகன்'), n('Tilak', 'Sacred mark', 'திலக்'), n('Thiyagarajan', 'Lord Shiva of Tiruvarur', 'தியாகராஜன்')],
        girls: [n('Thilaga', 'Auspicious forehead mark', 'திலகா'), n('Thilakavathi', 'Virtuous & blessed', 'திலகவதி'), n('Tisha', 'Joyful & auspicious', 'திஷா'), n('Thirumagal', 'Goddess Lakshmi', 'திருமகள்')],
      },
      {
        pada: 2, en: 'Tu', ta: 'து', prefixes: ['tu', 'thu', 'too'],
        boys: [n('Tushar', 'Pure dew', 'துஷார்'), n('Thulasi', 'Sacred basil', 'துளசி'), n('Tushanth', 'Peaceful & calm', 'அமைதியானவன்'), n('Turag', 'Swift & energetic', 'வேகமானவன்')],
        girls: [n('Thulasi', 'Sacred holy basil', 'துளசி'), n('Tuhina', 'Morning dew', 'துஹினா'), n('Tushara', 'Cool & serene', 'துஷாரா'), n('Tushika', 'Peaceful grace', 'துஷிகா')],
      },
      {
        pada: 3, en: 'Te', ta: 'தே', prefixes: ['te', 'the', 'tai'],
        boys: [n('Tejas', 'Splendour & glow', 'தேஜஸ்'), n('Thennarasu', 'Southern king', 'தென்னரசு'), n('Tejdeep', 'Lamp of brilliance', 'ஒளி விளக்கு'), n('Tejash', 'Radiant energy', 'தேஜஷ்')],
        girls: [n('Tejaswini', 'Luminous & bright', 'தேஜஸ்வினி'), n('Thenmozhi', 'Sweet as honey', 'தேன்மொழி'), n('Thendral', 'Gentle breeze', 'தென்றல்'), n('Tejal', 'Radiant', 'தேஜல்')],
      },
      {
        pada: 4, en: 'To', ta: 'தோ', prefixes: ['to', 'tho'],
        boys: [n('Toshith', 'Joyful & content', 'மகிழ்ச்சியானவன்'), n('Thozhan', 'True companion', 'தோழன்'), n('Toshav', 'Cheerful & wise', 'தோஷவ்'), n('Toran', 'Auspicious arch', 'தோரணம்')],
        girls: [n('Toshani', 'Goddess Durga', 'தோஷனி'), n('Thogai', 'Graceful peacock', 'தோகை'), n('Toshitha', 'Content & serene', 'மகிழ்ச்சியானவள்'), n('Toshika', 'Delightful', 'தோஷிகா')],
      },
    ],
  },
  {
    idx: 16, en: 'Anuradha', ta: 'அனுஷம்',
    padas: [
      {
        pada: 1, en: 'Na', ta: 'நா', prefixes: ['na', 'naa'],
        boys: [n('Nandha', 'Blissful & prosperous', 'நந்தன்'), n('Narayanan', 'Lord Vishnu', 'நாராயணன்'), n('Naveen', 'Fresh & modern', 'நவீன்'), n('Nagaraj', 'King of serpents, Shiva', 'நாகராஜ்')],
        girls: [n('Nandhini', 'Joyful, Goddess Durga', 'நந்தினி'), n('Nalini', 'Sacred lotus', 'நளினி'), n('Narmada', 'Sacred river', 'நர்மதா'), n('Natchathira', 'Shining star', 'நட்சத்திரா')],
      },
      {
        pada: 2, en: 'Ni', ta: 'நி', prefixes: ['ni', 'nee'],
        boys: [n('Nithin', 'Master of ethics', 'நிதின், நீதிமான்'), n('Nikhil', 'Complete & whole', 'நிகில்'), n('Nihal', 'Gratified & happy', 'நிஹால்'), n('Niranjan', 'Spotless Lord Shiva', 'நிரஞ்சன்')],
        girls: [n('Nithya', 'Eternal, Goddess Parvati', 'நித்யா'), n('Nila', 'Radiant moonlight', 'நிலா'), n('Nivedha', 'Sacred offering', 'நிவேதா'), n('Niharika', 'Dewdrops, star cluster', 'நிஹாரிகா')],
      },
      {
        pada: 3, en: 'Nu', ta: 'நு', prefixes: ['nu', 'noo'],
        boys: [n('Nutan', 'New & innovative', 'புதியவன்'), n('Nuhith', 'Noble & guided', 'வழிகாட்டப்பட்டவன்'), n('Nupur', 'Melodious anklet', 'சிலம்பு ஒலி'), n('Nuvin', 'Fresh & wise', 'புத்திசாலி')],
        girls: [n('Nutan', 'Fresh & new', 'புதியவள்'), n('Nupur', 'Graceful anklet chime', 'நூபுர்'), n('Nuthana', 'Ever fresh', 'நூதனா'), n('Nuvika', 'Pure & bright', 'தூய்மையானவள்')],
      },
      {
        pada: 4, en: 'Ne', ta: 'நே', prefixes: ['ne', 'nai'],
        boys: [n('Nehal', 'Grateful & blessed', 'நேஹால்'), n('Nethran', 'Observant, sharp eyes', 'நேத்ரன்'), n('Nesar', 'Loving & affectionate', 'நேசன்'), n('Nehru', 'Canal of prosperity', 'நேரு')],
        girls: [n('Neha', 'Affection & rain', 'நேஹா'), n('Nethra', 'Graceful eyes, leader', 'நேத்ரா'), n('Neela', 'Sapphire blue', 'நீலா'), n('Nethravathi', 'Sacred river', 'நேத்ராவதி')],
      },
    ],
  },
  {
    idx: 17, en: 'Jyeshtha', ta: 'கேட்டை',
    padas: [
      {
        pada: 1, en: 'No', ta: 'நோ', prefixes: ['no', 'nau'],
        boys: [n('Nohan', 'Noble & gracious', 'உயர்ந்தவன்'), n('Noshith', 'Pure & peaceful', 'அமைதியானவன்'), n('Nolan', 'Valiant champion', 'வீரன்'), n('Novin', 'Fresh & luminous', 'புதிய ஒளி')],
        girls: [n('Nomika', 'Graceful & noble', 'நோமிகா'), n('Noshika', 'Radiant & calm', 'அமைதியானவள்'), n('Noyonika', 'Expressive eyes', 'அழகிய கண்கள்'), n('Novitha', 'Ever fresh & bright', 'புதிய ஒளி')],
      },
      {
        pada: 2, en: 'Ya', ta: 'யா', prefixes: ['ya', 'yaa'],
        boys: [n('Yashwanth', 'Glorious & famous', 'யஷ்வந்த், புகழ்மிக்க'), n('Yadhav', 'Lineage of Krishna', 'யாதவ்'), n('Yash', 'Fame & victory', 'யஷ், புகழ்'), n('Yazhan', 'Master of Tamil harp', 'யாழன்')],
        girls: [n('Yamuna', 'Sacred river Yamuna', 'யமுனா'), n('Yazhini', 'Melodious Tamil harp', 'யாழினி'), n('Yashoda', 'Mother of Krishna', 'யசோதா'), n('Yamini', 'Serene starlit night', 'யாமினி')],
      },
      {
        pada: 3, en: 'Yi', ta: 'யி', prefixes: ['yi', 'yee'],
        boys: [n('Yishanth', 'Peaceful & blessed', 'அமைதியானவன்'), n('Yishwanth', 'Victorious & noble', 'வெற்றியாளன்'), n('Yithish', 'Lord of wisdom', 'ஞானத் தலைவன்'), n('Yiraj', 'Radiant ruler', 'ஒளி அரசன்')],
        girls: [n('Yishika', 'Graceful & serene', 'அழகியவள்'), n('Yithra', 'Blessed journey', 'சுப பயணம்'), n('Yishitha', 'Superior & gifted', 'சிறந்தவள்'), n('Yiranya', 'Golden & bright', 'பொன் போன்றவள்')],
      },
      {
        pada: 4, en: 'Yu', ta: 'யு', prefixes: ['yu', 'yoo'],
        boys: [n('Yuvan', 'Youthful Lord Shiva', 'யுவன்'), n('Yuvaraj', 'Crown prince', 'யுவராஜ்'), n('Yugesh', 'Lord of the ages', 'யுகேஷ்'), n('Yudhishthir', 'Firm in dharma', 'யுதிஷ்டிரன்')],
        girls: [n('Yuvashree', 'Youthful prosperity', 'யுவஸ்ரீ'), n('Yuvika', 'Young & graceful', 'யுவிகா'), n('Yugitha', 'Timeless grace', 'யுகிதா'), n('Yuthika', 'Fragrant jasmine', 'யுதிகா')],
      },
    ],
  },
  {
    idx: 18, en: 'Mula', ta: 'மூலம்',
    padas: [
      {
        pada: 1, en: 'Ye', ta: 'யே', prefixes: ['ye', 'yai'],
        boys: [n('Yeshwanth', 'Glorious achiever', 'யஷ்வந்த்'), n('Yegnesh', 'Lord of sacred Yagna', 'யக்ஞேஷ்'), n('Yesh', 'Success & honour', 'புகழ்'), n('Yethish', 'Lord of ascetics', 'யதீஷ்')],
        girls: [n('Yeshitha', 'Famous & successful', 'புகழ்மிக்கவள்'), n('Yegnavathi', 'Sacred & devoted', 'யக்ஞவதி'), n('Yelini', 'Graceful & radiant', 'ஒளிமிக்கவள்'), n('Yethika', 'Pure & virtuous', 'தூய்மையானவள்')],
      },
      {
        pada: 2, en: 'Yo', ta: 'யோ', prefixes: ['yo', 'yau'],
        boys: [n('Yogesh', 'Lord of Yoga, Shiva', 'யோகேஷ்'), n('Yoganand', 'Bliss of Yoga', 'யோகானந்த்'), n('Yogeswaran', 'Supreme Yogi', 'யோகேஸ்வரன்'), n('Yogendra', 'Master of Yoga', 'யோகேந்திரன்')],
        girls: [n('Yogitha', 'Focused & spiritual', 'யோகிதா'), n('Yogeshwari', 'Goddess Durga', 'யோகேஸ்வரி'), n('Yojana', 'Thoughtful & wise', 'யோஜனா'), n('Yogamaya', 'Divine spiritual power', 'யோகமாயா')],
      },
      {
        pada: 3, en: 'Bha / Ba', ta: 'பா', prefixes: ['bha', 'ba', 'baa'],
        boys: [n('Bharath', 'Noble emperor of India', 'பரத்'), n('Balaji', 'Lord Venkateswara', 'பாலாஜி'), n('Bhargav', 'Lord Shiva, radiant', 'பார்கவ்'), n('Balamurugan', 'Young Lord Murugan', 'பாலமுருகன்')],
        girls: [n('Bhavani', 'Goddess Parvati', 'பவானி'), n('Bhargavi', 'Goddess Lakshmi', 'பார்கவி'), n('Bhanu', 'Radiant Sun', 'பானு'), n('Bhavya', 'Grand & auspicious', 'பவ்யா')],
      },
      {
        pada: 4, en: 'Bhi / Bi', ta: 'பீ / பி', prefixes: ['bhi', 'bi', 'bee', 'bhee'],
        boys: [n('Bhishma', 'Steadfast & noble', 'பீஷ்மர்'), n('Bipin', 'Lush sacred grove', 'பிபின்'), n('Bimal', 'Pure & spotless', 'விமல்'), n('Bhimsen', 'Mighty & valiant', 'பீமசேனன்')],
        girls: [n('Bindhu', 'Sacred centre point', 'பிந்து'), n('Bimala', 'Pure Goddess', 'விமலா'), n('Bini', 'Modest & graceful', 'பினி'), n('Bindiya', 'Auspicious sacred dot', 'பிந்தியா')],
      },
    ],
  },
  {
    idx: 19, en: 'Purva Ashadha', ta: 'பூராடம்',
    padas: [
      {
        pada: 1, en: 'Bhu / Bu', ta: 'பூ', prefixes: ['bhu', 'bu', 'bhoo'],
        boys: [n('Bhuvan', 'The universe, palace', 'புவன்'), n('Bhoopathi', 'Lord of the earth', 'பூபதி'), n('Bhuvanesh', 'Lord Vishnu/Shiva', 'புவனேஷ்'), n('Bhupesh', 'King of the earth', 'பூபேஷ்')],
        girls: [n('Bhuvana', 'Mother Earth, Goddess', 'புவனா'), n('Bhuvaneshwari', 'Queen of the universe', 'புவனேஸ்வரி'), n('Bhoomika', 'Mother Earth, strong base', 'பூமிகா'), n('Bhuvitha', 'Heavenly grace', 'புவிதா')],
      },
      {
        pada: 2, en: 'Dha', ta: 'தா', prefixes: ['dha', 'da'],
        boys: [n('Dhanush', 'Sacred bow', 'தனுஷ்'), n('Dharma', 'Righteousness', 'தர்மா'), n('Dharshan', 'Divine sight', 'தரிசனம்'), n('Dhananjay', 'Arjuna, winner of wealth', 'தனஞ்செயன்')],
        girls: [n('Dhanya', 'Blessed & fortunate', 'தன்யா'), n('Dharani', 'Mother Earth', 'தரணி'), n('Dharshini', 'Graceful vision', 'தர்ஷினி'), n('Dhanashree', 'Goddess of wealth', 'தனஸ்ரீ')],
      },
      {
        pada: 3, en: 'Pha / Pa', ta: 'பா', prefixes: ['pha', 'pa', 'fa'],
        boys: [n('Phalgun', 'Born in Phalguna, Arjuna', 'பல்குனன்'), n('Phanish', 'Lord of cosmic energy', 'பணீஷ்'), n('Paramanand', 'Supreme bliss', 'பரமானந்த்'), n('Pavan', 'Pure & sacred breeze', 'பவன்')],
        girls: [n('Phalguni', 'Auspicious full moon', 'பல்குனி'), n('Padma', 'Sacred lotus, Lakshmi', 'பத்மா'), n('Pavithra', 'Pure & holy', 'பவித்ரா'), n('Parimala', 'Divine fragrance', 'பரிமளா')],
      },
      {
        pada: 4, en: 'Dha / Da', ta: 'டா / தா', prefixes: ['dha', 'da'],
        boys: [n('Dhairya', 'Courage & fortitude', 'தைரியம்'), n('Dhanvin', 'Lord Rama / Shiva', 'தன்வின்'), n('Daksh', 'Skilled & brilliant', 'தக்ஷ்'), n('Dharmesh', 'Lord of dharma', 'தர்மேஷ்')],
        girls: [n('Dhanvi', 'Wealthy & prosperous', 'தன்வி'), n('Dharini', 'Protector of Earth', 'தாரிணி'), n('Dhanalakshmi', 'Goddess of wealth', 'தனலட்சுமி'), n('Dakshina', 'Auspicious offering', 'தக்ஷிணா')],
      },
    ],
  },
  {
    idx: 20, en: 'Uttara Ashadha', ta: 'உத்திராடம்',
    padas: [
      {
        pada: 1, en: 'Bhe / Be', ta: 'பே', prefixes: ['bhe', 'be', 'bha'],
        boys: [n('Bheeshma', 'Mighty & steadfast', 'பீஷ்மர்'), n('Bheema', 'Strong & valiant', 'பீமன்'), n('Bharani', 'Precious star', 'பரணி'), n('Bhavesh', 'Lord of the world', 'பவேஷ்')],
        girls: [n('Bhela', 'Graceful jasmine', 'பேலா'), n('Bharathi', 'Goddess of learning', 'பாரதி'), n('Bhavana', 'Pure devotion', 'பாவனா'), n('Bheeshma', 'Resolute & noble', 'பீஷ்மா')],
      },
      {
        pada: 2, en: 'Bho / Bo', ta: 'போ', prefixes: ['bho', 'bo'],
        boys: [n('Bhoominathan', 'Lord of the Earth', 'பூமிநாதன்'), n('Bhojaraj', 'Scholarly king Bhoja', 'போஜராஜன்'), n('Bodhan', 'Awakening wisdom', 'போதன்'), n('Bhooshan', 'Precious ornament', 'பூஷண்')],
        girls: [n('Bhoomi', 'Mother Earth', 'பூமி'), n('Bodhini', 'Awakener of wisdom', 'போதினி'), n('Bhoomija', 'Goddess Sita', 'பூமிஜா'), n('Bhooshitha', 'Adorned with grace', 'பூஷிதா')],
      },
      {
        pada: 3, en: 'Ja', ta: 'ஜா', prefixes: ['ja', 'jaa'],
        boys: [n('Jagadish', 'Lord of the universe', 'ஜெகதீஷ்'), n('Jagan', 'The world', 'ஜெகன்'), n('Jayakumar', 'Victorious prince', 'ஜெயக்குமார்'), n('Janarthanan', 'Lord Vishnu', 'ஜனார்த்தனன்')],
        girls: [n('Janani', 'Mother, creator', 'ஜனனி, தாய்'), n('Jaya', 'Victory, Goddess Durga', 'ஜெயா'), n('Jagruthi', 'Awakening & awareness', 'ஜாக்ருதி'), n('Janaki', 'Goddess Sita', 'ஜானகி')],
      },
      {
        pada: 4, en: 'Ji', ta: 'ஜி', prefixes: ['ji', 'jee'],
        boys: [n('Jithesh', 'Lord of victory', 'ஜிதேஷ்'), n('Jeevan', 'Life & vitality', 'ஜீவன்'), n('Jignesh', 'Curiosity for knowledge', 'ஜிக்னேஷ்'), n('Jithu', 'Victorious', 'வெற்றியாளன்')],
        girls: [n('Jeevitha', 'Full of life', 'ஜீவிதா'), n('Jivika', 'Source of life', 'ஜீவிகா'), n('Jisha', 'High spirit', 'ஜிஷா'), n('Jigyasa', 'Thirst for wisdom', 'அறிவுத் தேடல்')],
      },
    ],
  },
  {
    idx: 21, en: 'Shravana', ta: 'திருவோணம்',
    padas: [
      {
        pada: 1, en: 'Ju / Khi', ta: 'ஜு / கி', prefixes: ['ju', 'khi', 'ki', 'kee', 'jee'],
        boys: [n('Jugal', 'Harmonious pair', 'ஜுகல்'), n('Kishore', 'Youthful Krishna', 'கிஷோர்'), n('Kiran', 'Ray of light', 'கிரண்'), n('Jeevanand', 'Bliss of life', 'ஜீவானந்த்')],
        girls: [n('Juhi', 'Fragrant jasmine', 'ஜூஹி'), n('Keerthana', 'Sacred song', 'கீர்த்தனா'), n('Kirthika', 'Auspicious star', 'கிருத்திகா'), n('Jeevitha', 'Radiant life', 'ஜீவிதா')],
      },
      {
        pada: 2, en: 'Je / Khu', ta: 'ஜே / கு', prefixes: ['je', 'khu', 'ku', 'ja'],
        boys: [n('Jeyanth', 'Victorious', 'ஜெயந்த்'), n('Jeeva', 'Immortal soul', 'ஜீவா'), n('Kumaran', 'Lord Murugan', 'குமரன்'), n('Khushal', 'Happy & prosperous', 'குஷால்')],
        girls: [n('Jeyashree', 'Goddess of victory', 'ஜெயஸ்ரீ'), n('Khushi', 'Pure happiness', 'குஷி'), n('Kumudha', 'White lotus', 'குமுதா'), n('Jeevika', 'Life-giving', 'ஜீவிகா')],
      },
      {
        pada: 3, en: 'Jo / Khe', ta: 'ஜோ / கே', prefixes: ['jo', 'khe', 'ke', 'jyo'],
        boys: [n('Jyothish', 'Light of astrology', 'ஜோதிஷ்'), n('Jothimani', 'Luminous gem', 'ஜோதிமணி'), n('Keshav', 'Lord Vishnu', 'கேசவன்'), n('Khemraj', 'King of welfare', 'கேம்ராஜ்')],
        girls: [n('Jothi', 'Sacred flame of light', 'ஜோதி'), n('Jyothika', 'Brilliant radiance', 'ஜோதிகா'), n('Keshika', 'Graceful', 'கேஷிகா'), n('Jothilakshmi', 'Radiant Lakshmi', 'ஜோதிலட்சுமி')],
      },
      {
        pada: 4, en: 'Gha / Kho', ta: 'கா / கோ', prefixes: ['gha', 'kho', 'go', 'ko', 'ka'],
        boys: [n('Gokul', 'Sacred home of Krishna', 'கோகுல்'), n('Govind', 'Lord Krishna', 'கோவிந்தன்'), n('Ghanashyam', 'Lord Krishna', 'கனசியாம்'), n('Karthik', 'Lord Murugan', 'கார்த்திக்')],
        girls: [n('Gowri', 'Goddess Parvati', 'கௌரி'), n('Kausalya', 'Mother of Rama', 'கௌசல்யா'), n('Gomathi', 'Sacred river', 'கோமதி'), n('Gopika', 'Devoted to Krishna', 'கோபிகா')],
      },
    ],
  },
  {
    idx: 22, en: 'Dhanishta', ta: 'அவிட்டம்',
    padas: [
      {
        pada: 1, en: 'Ga', ta: 'கா', prefixes: ['ga', 'gaa'],
        boys: [n('Ganesh', 'Lord Vigneshwara', 'கணேஷ்'), n('Gautham', 'Enlightened sage', 'கௌதம்'), n('Gajendra', 'King of elephants', 'கஜேந்திரன்'), n('Gagan', 'Vast sky', 'ககன்')],
        girls: [n('Gayathri', 'Vedic mother mantra', 'காயத்ரி'), n('Ganga', 'Sacred river Ganga', 'கங்கா'), n('Gargi', 'Learned Vedic sage', 'கார்கி'), n('Gauri', 'Goddess Parvati', 'கௌரி')],
      },
      {
        pada: 2, en: 'Gi', ta: 'கி', prefixes: ['gi', 'gee'],
        boys: [n('Girish', 'Lord of mountains, Shiva', 'கிரீஷ்'), n('Giridhar', 'Lord Krishna', 'கிரிதரன்'), n('Gireesh', 'Lord Shiva', 'கிரீஸ்'), n('Githansh', 'Essence of Gita', 'கீதாம்சம்')],
        girls: [n('Gita', 'Sacred Bhagavad Gita', 'கீதா'), n('Girija', 'Daughter of mountains, Parvati', 'கிரிஜா'), n('Gitanjali', 'Offering of songs', 'கீதாஞ்சலி'), n('Gishika', 'Graceful melody', 'கிஷிகா')],
      },
      {
        pada: 3, en: 'Gu', ta: 'கு', prefixes: ['gu', 'goo'],
        boys: [n('Guhan', 'Lord Murugan', 'குகன்'), n('Guruprasad', 'Blessing of Guru', 'குருபிரசாத்'), n('Gunasekar', 'Crowned with virtues', 'குணசேகர்'), n('Gurumurthy', 'Divine teacher', 'குருமூர்த்தி')],
        girls: [n('Gunasundari', 'Virtuous beauty', 'குணசுந்தரி'), n('Gunavathi', 'Full of noble qualities', 'குணவதி'), n('Guhapriya', 'Dear to Murugan', 'குகப்பிரியா'), n('Gunjana', 'Sweet hum', 'குஞ்சனா')],
      },
      {
        pada: 4, en: 'Ge', ta: 'கே', prefixes: ['ge', 'gee'],
        boys: [n('Geetesh', 'Lord of melody', 'கீதேஷ்'), n('Geyan', 'Wise & musical', 'அறிவுடையவன்'), n('Gethin', 'Steadfast', 'நிலையானவன்'), n('Geethan', 'Melodious song', 'கீதன்')],
        girls: [n('Geetha', 'Sacred song', 'கீதா'), n('Geethika', 'Sweet little song', 'கீதிகா'), n('Geethanjali', 'Garland of hymns', 'கீதாஞ்சலி'), n('Geethalakshmi', 'Melodious Lakshmi', 'கீதாலட்சுமி')],
      },
    ],
  },
  {
    idx: 23, en: 'Shatabhisha', ta: 'சதயம்',
    padas: [
      {
        pada: 1, en: 'Go', ta: 'கோ', prefixes: ['go', 'gau'],
        boys: [n('Govind', 'Lord Krishna', 'கோவிந்தன்'), n('Gokul', 'Abode of Krishna', 'கோகுல்'), n('Gopal', 'Protector, Krishna', 'கோபால்'), n('Gopinath', 'Lord of devotees', 'கோபிநாத்')],
        girls: [n('Gomathi', 'Sacred river Gomati', 'கோமதி'), n('Gopika', 'Pure devotee', 'கோபிகா'), n('Godavari', 'Sacred river', 'கோதாவரி'), n('Gowri', 'Goddess Parvati', 'கௌரி')],
      },
      {
        pada: 2, en: 'Sa', ta: 'சா', prefixes: ['sa', 'saa'],
        boys: [n('Sanjay', 'Triumphant & victorious', 'சஞ்சய்'), n('Santhosh', 'Deep contentment', 'சந்தோஷ்'), n('Saravanan', 'Lord Murugan', 'சரவணன்'), n('Sathish', 'Lord of truth', 'சதீஷ்')],
        girls: [n('Sahana', 'Patience, serene raga', 'சஹானா'), n('Sandhya', 'Sacred twilight', 'சந்தியா'), n('Sangeetha', 'Divine music', 'சங்கீதா'), n('Saraswathi', 'Goddess of wisdom', 'சரஸ்வதி')],
      },
      {
        pada: 3, en: 'Si', ta: 'சி', prefixes: ['si', 'see', 'shi', 'sri'],
        boys: [n('Siddharth', 'Accomplished soul', 'சித்தார்த்தன்'), n('Siva', 'Lord Shiva', 'சிவா'), n('Sivakumar', 'Lord Murugan', 'சிவகுமார்'), n('Srinivas', 'Abode of Lakshmi', 'ஸ்ரீனிவாஸ்')],
        girls: [n('Sindhu', 'Sacred river & ocean', 'சிந்து'), n('Srinidhi', 'Treasure of Lakshmi', 'ஸ்ரீநிதி'), n('Sivagami', 'Goddess Parvati', 'சிவகாமி'), n('Sita', 'Goddess Sita', 'சீதா')],
      },
      {
        pada: 4, en: 'Su', ta: 'சு', prefixes: ['su', 'soo'],
        boys: [n('Surya', 'Radiant Sun God', 'சூர்யா'), n('Sundar', 'Graceful Lord Shiva', 'சுந்தர்'), n('Suresh', 'Lord of gods', 'சுரேஷ்'), n('Subramanian', 'Lord Murugan', 'சுப்பிரமணியன்')],
        girls: [n('Subha', 'Auspicious & blessed', 'சுபா'), n('Sujatha', 'Well-born & noble', 'சுஜாதா'), n('Sumathi', 'Wise mind', 'சுமதி'), n('Suganya', 'Virtuous & graceful', 'சுகன்யா')],
      },
    ],
  },
  {
    idx: 24, en: 'Purva Bhadrapada', ta: 'பூரட்டாதி',
    padas: [
      {
        pada: 1, en: 'Se', ta: 'சே', prefixes: ['se', 'sai'],
        boys: [n('Senthil', 'Lord Murugan of Tiruchendur', 'செந்தில்'), n('Selvam', 'Abundant wealth', 'செல்வம்'), n('Sekar', 'Crown crest', 'சேகர்'), n('Seshadri', 'Sacred hill of Tirumala', 'சேஷாத்ரி')],
        girls: [n('Selvi', 'Prosperous & blessed', 'செல்வி'), n('Seetha', 'Goddess Sita', 'சீதா'), n('Semmalar', 'Red lotus flower', 'செம்மலர்'), n('Senbagam', 'Fragrant champaka', 'செண்பகம்')],
      },
      {
        pada: 2, en: 'So', ta: 'சோ', prefixes: ['so', 'sau', 'sow'],
        boys: [n('Somesh', 'Lord Shiva, Moon-crested', 'சோமேஷ்'), n('Somasundaram', 'Lord Shiva of Madurai', 'சோமசுந்தரம்'), n('Sohan', 'Charming & radiant', 'சோகன்'), n('Sourav', 'Divine fragrance', 'சௌரவ்')],
        girls: [n('Sowmya', 'Gentle & serene', 'சௌம்யா'), n('Sonal', 'Pure gold', 'சோனல்'), n('Soundarya', 'Divine beauty', 'சௌந்தர்யா'), n('Sowbagya', 'Auspicious fortune', 'சௌபாக்கியம்')],
      },
      {
        pada: 3, en: 'Da', ta: 'தா', prefixes: ['da', 'daa', 'dha'],
        boys: [n('Daksh', 'Capable & brilliant', 'தக்ஷ்'), n('Dharshan', 'Divine vision', 'தரிசனம்'), n('Damodar', 'Lord Krishna', 'தாமோதரன்'), n('Dhanush', 'Sacred bow', 'தனுஷ்')],
        girls: [n('Dhanya', 'Blessed & fortunate', 'தன்யா'), n('Dharani', 'Mother Earth', 'தரணி'), n('Dakshina', 'Auspicious grace', 'தக்ஷிணா'), n('Darshana', 'Auspicious sight', 'தர்ஷனா')],
      },
      {
        pada: 4, en: 'Di', ta: 'தி', prefixes: ['di', 'dee', 'dhi', 'dhee'],
        boys: [n('Dinesh', 'Radiant Sun', 'தினேஷ்'), n('Divakar', 'Lord of light', 'திவாகர்'), n('Dipak', 'Auspicious lamp', 'தீபக்'), n('Dheepan', 'Illuminating lamp', 'தீபன்')],
        girls: [n('Divya', 'Divine brightness', 'திவ்யா'), n('Diya', 'Glowing lamp', 'தியா'), n('Deepika', 'Gentle lamp', 'தீபிகா'), n('Dheeksha', 'Sacred initiation', 'தீக்ஷா')],
      },
    ],
  },
  {
    idx: 25, en: 'Uttara Bhadrapada', ta: 'உத்திரட்டாதி',
    padas: [
      {
        pada: 1, en: 'Du', ta: 'து', prefixes: ['du', 'doo', 'dhu'],
        boys: [n('Durai', 'Noble leader', 'துரை'), n('Durgesh', 'Lord of protection', 'துர்கேஷ்'), n('Dushyanth', 'Heroic monarch', 'துஷ்யந்த்'), n('Durairaj', 'Respected king', 'துரைராஜ்')],
        girls: [n('Durga', 'Goddess Durga', 'துர்க்கா'), n('Durgashree', 'Grace of Durga', 'துர்க்காஸ்ரீ'), n('Duvika', 'Pure & bright', 'துவிகா'), n('Dulari', 'Cherished daughter', 'அன்பு மகள்')],
      },
      {
        pada: 2, en: 'Tha', ta: 'த', prefixes: ['tha', 'ta'],
        boys: [n('Tharun', 'Youthful & energetic', 'தருண்'), n('Thamizh', 'Classical Tamil', 'தமிழ்'), n('Thangavel', 'Golden spear of Murugan', 'தங்கவேல்'), n('Tharani', 'Radiant Sun', 'தரணி')],
        girls: [n('Tharini', 'Goddess Parvati', 'தாரிணி'), n('Thara', 'Shining star', 'தாரா'), n('Thamarai', 'Sacred lotus', 'தாமரை'), n('Thamizhselvi', 'Prosperous Tamil', 'தமிழ்ச்செல்வி')],
      },
      {
        pada: 3, en: 'Jha / Gna', ta: 'ஞ / ஜ', prefixes: ['jha', 'gna', 'ja', 'nya'],
        boys: [n('Gnanavel', 'Spear of wisdom, Murugan', 'ஞானவேல்'), n('Gnanasekar', 'Crown of wisdom', 'ஞானசேகர்'), n('Jayanth', 'Victorious', 'ஜெயந்த்'), n('Gnanesh', 'Lord of wisdom', 'ஞானேஷ்')],
        girls: [n('Gnanambal', 'Mother of wisdom', 'ஞானாம்பாள்'), n('Jhanvi', 'Sacred river Ganga', 'ஜான்வி'), n('Gnanasundari', 'Wisdom & beauty', 'ஞானசுந்தரி'), n('Jharna', 'Pure mountain stream', 'ஜர்னா')],
      },
      {
        pada: 4, en: 'Da / Gya', ta: 'தா / ஞா', prefixes: ['da', 'dha', 'gya', 'gna'],
        boys: [n('Dhanush', 'Sacred bow', 'தனுஷ்'), n('Dharma', 'Righteous path', 'தர்மா'), n('Gyanesh', 'Lord of knowledge', 'ஞானேஷ்'), n('Dayalan', 'Compassionate', 'தயாளன்')],
        girls: [n('Dhanya', 'Blessed & grateful', 'தன்யா'), n('Daya', 'Pure compassion', 'தயா'), n('Gyanavi', 'Wise & enlightened', 'ஞானவி'), n('Dakshayani', 'Goddess Parvati', 'தாட்சாயணி')],
      },
    ],
  },
  {
    idx: 26, en: 'Revati', ta: 'ரேவதி',
    padas: [
      {
        pada: 1, en: 'De', ta: 'தே', prefixes: ['de', 'dhe', 'dai'],
        boys: [n('Dev', 'Divine lord', 'தேவ்'), n('Devan', 'Celestial & noble', 'தேவன்'), n('Devesh', 'Lord of gods', 'தேவேஷ்'), n('Devendra', 'King of devas', 'தேவேந்திரன்')],
        girls: [n('Devika', 'Little goddess', 'தேவிகா'), n('Deepa', 'Glowing lamp', 'தீபா'), n('Devaki', 'Mother of Krishna', 'தேவகி'), n('Devasena', 'Consort of Murugan', 'தெய்வானை')],
      },
      {
        pada: 2, en: 'Do', ta: 'தோ', prefixes: ['do', 'dau'],
        boys: [n('Dorairaj', 'Noble king', 'துரைராஜ்'), n('Doran', 'Precious gift', 'அரிய பரிசு'), n('Doshith', 'Calm & clear', 'தெளிவானவன்'), n('Dovish', 'Peaceful & blessed', 'அமைதியானவன்')],
        girls: [n('Doyel', 'Sweet melody', 'இனிய குரல்'), n('Dolika', 'Gentle & graceful', 'மென்மையானவள்'), n('Donika', 'Noble & radiant', 'உயர்ந்தவள்'), n('Doshika', 'Pure & bright', 'தூய்மையானவள்')],
      },
      {
        pada: 3, en: 'Cha', ta: 'சா', prefixes: ['cha', 'sa'],
        boys: [n('Charan', 'Humble & devoted', 'சரண்'), n('Chandru', 'Serene Moon', 'சந்துரு'), n('Chandrasekar', 'Lord Shiva', 'சந்திரசேகர்'), n('Chaitanya', 'Pure consciousness', 'சைதன்யா')],
        girls: [n('Charulatha', 'Graceful creeper', 'சாருலதா'), n('Charanya', 'Refuge of grace', 'சரண்யா'), n('Chandrika', 'Cool moonlight', 'சந்திரிகா'), n('Chaitra', 'Auspicious spring', 'சைத்ரா')],
      },
      {
        pada: 4, en: 'Chi', ta: 'சி', prefixes: ['chi', 'chee'],
        boys: [n('Chidambaram', 'Sacred abode of Nataraja', 'சிதம்பரம்'), n('Chiranjeevi', 'Blessed with long life', 'சிரஞ்சீவி'), n('Chinmay', 'Full of pure awareness', 'சின்மய்'), n('Chirag', 'Shining lamp', 'சிராக்')],
        girls: [n('Chitra', 'Radiant picture, star', 'சித்ரா'), n('Chinmayi', 'Blissful consciousness', 'சின்மயி'), n('Chitralekha', 'Celestial beauty', 'சித்ரலேகா'), n('Chithra', 'Bright & artistic', 'சித்ரா')],
      },
    ],
  },
];

/**
 * Classical Gandanta, Moola, Ashlesha, Jyeshtha & Birth Tithi Shanti evaluation.
 */
export function evaluateBabyShanti(nakIdx, pada = 1, birthProfile = null) {
  const safeNak = Math.max(0, Math.min(26, Number(nakIdx) || 0));
  const safePada = Math.max(1, Math.min(4, Number(pada) || 1));

  let base = { hasDosha: false, level: 'none', titleEn: '', titleTa: '', descEn: '', descTa: '' };

  if (safeNak === 0 && safePada === 1) {
    base = {
      hasDosha: true,
      level: 'mild',
      titleEn: 'Ashwini Pada 1 (Gandanta)',
      titleTa: 'அஸ்வினி 1-ம் பாதம் (கண்டாந்தம்)',
      descEn: 'Mild Gandanta at Aries 0°–3°20\'. Perform simple Ashwini Nakshatra Shanti / Navagraha Archana before Namakaranam.',
      descTa: 'மேஷம் 0°–3°20\' கண்டாந்த அமைப்பு. பெயர் சூட்டும் முன் எளிய அஸ்வினி நட்சத்திர சாந்தி / நவக்கிரக அர்ச்சனை செய்வது நன்று.',
    };
  } else if (safeNak === 8) {
    base = {
      hasDosha: true,
      level: safePada >= 2 ? 'important' : 'mild',
      titleEn: `Ashlesha Nakshatra Shanti (Pada ${safePada})`,
      titleTa: `ஆயில்யம் நட்சத்திர சாந்தி (${safePada}-ம் பாதம்)`,
      descEn: safePada === 4
        ? 'Ashlesha Pada 4 ends in Gandanta (Cancer 26°40\'–30°). Perform Ashlesha Shanti & Sarpa/Naga Puja before Namakaranam.'
        : 'Ashlesha belongs to the Abhukta/Sarpa group. Traditional Ashlesha Shanti (Naga Puja & Ghee/Sesame Danam) is auspicious for child and family well-being.',
      descTa: safePada === 4
        ? 'ஆயில்யம் 4-ம் பாதம் கண்டாந்த அமைப்பாகும். பெயர் சூட்டுவதற்கு முன் ஆயில்யம் நட்சத்திர சாந்தி & நாக பூஜை செய்வது அவசியம்.'
        : 'ஆயில்யம் சர்ப்ப நட்சத்திரம் என்பதால் குழந்தை மற்றும் குடும்ப நலனுக்காக ஆயில்யம் சாந்தி & எள்/நெய் தானம் செய்வது உத்தமம்.',
    };
  } else if (safeNak === 9 && safePada === 1) {
    base = {
      hasDosha: true,
      level: 'important',
      titleEn: 'Magha Pada 1 (Gandanta)',
      titleTa: 'மகம் 1-ம் பாதம் (கண்டாந்தம்)',
      descEn: 'Magha Pada 1 (Leo 0°–3°20\') falls in Gandanta. Perform Magha Nakshatra Shanti & Ganesha/Pitru Puja before naming.',
      descTa: 'மகம் 1-ம் பாதம் கண்டாந்த அமைப்பாகும். மகம் நட்சத்திர சாந்தி மற்றும் விநாயகர்/பித்ரு வழிபாடு செய்வது நன்று.',
    };
  } else if (safeNak === 17) {
    base = {
      hasDosha: true,
      level: safePada === 4 ? 'important' : 'mild',
      titleEn: `Jyeshtha Nakshatra Shanti (Pada ${safePada})`,
      titleTa: `கேட்டை நட்சத்திர சாந்தி (${safePada}-ம் பாதம்)`,
      descEn: safePada === 4
        ? 'Jyeshtha Pada 4 (Scorpio 26°40\'–30°) is Gandanta. Perform Jyeshtha Shanti & Indra/Vishnu Puja before naming.'
        : 'Jyeshtha belongs to the Gandanta/Moola Shanti group. Simple Jyeshtha Shanti & Vishnu Sahasranamam Archana brings strong protection.',
      descTa: safePada === 4
        ? 'கேட்டை 4-ம் பாதம் கண்டாந்த அமைப்பாகும். பெயர் சூட்டுவதற்கு முன் கேட்டை சாந்தி & பெருமாள் அர்ச்சனை செய்வது அவசியம்.'
        : 'கேட்டை நட்சத்திரத்திற்கு எளிய நட்சத்திர சாந்தி & விஷ்ணு வழிபாடு செய்வது குழந்தைக்கு மிகுந்த நன்மை தரும்.',
    };
  } else if (safeNak === 18) {
    base = {
      hasDosha: true,
      level: safePada === 1 ? 'important' : 'mild',
      titleEn: `Mula Nakshatra Shanti (Pada ${safePada})`,
      titleTa: `மூலம் நட்சத்திர சாந்தி (${safePada}-ம் பாதம்)`,
      descEn: safePada === 1
        ? 'Mula Pada 1 (Sagittarius 0°–3°20\') is Gandanta. Classical texts advise performing Moola Shanti Homa & Rudrabhishekam before naming.'
        : `Mula Pada ${safePada} belongs to the Moola group. Performing Moola Nakshatra Shanti & Hanuman/Ganesha Puja brings harmony and prosperity.`,
      descTa: safePada === 1
        ? 'மூலம் 1-ம் பாதம் கண்டாந்த அமைப்பாகும். சாஸ்திரப்படி மூலம் சாந்தி ஹோமம் மற்றும் ருத்ராபிஷேகம் செய்த பின் நாமகரணம் செய்வது மிகச் சிறந்தது.'
        : `மூலம் ${safePada}-ம் பாதத்திற்கு எளிய மூலம் நட்சத்திர சாந்தி & ஆஞ்சநேயர்/விநாயகர் வழிபாடு செய்வது குடும்ப வளம் தரும்.`,
    };
  } else if (safeNak === 26 && safePada === 4) {
    base = {
      hasDosha: true,
      level: 'important',
      titleEn: 'Revati Pada 4 (Gandanta)',
      titleTa: 'ரேவதி 4-ம் பாதம் (கண்டாந்தம்)',
      descEn: 'Revati Pada 4 (Pisces 26°40\'–30°) is Gandanta. Perform Revati Nakshatra Shanti & Vishnu/Ganesha Puja before naming.',
      descTa: 'ரேவதி 4-ம் பாதம் கண்டாந்த அமைப்பாகும். ரேவதி நட்சத்திர சாந்தி & விநாயகர்/பெருமாள் வழிபாடு செய்வது நன்று.',
    };
  }

  const tithiNum = Number(birthProfile?.tithiNum || 0);
  const tithiStr = String(birthProfile?.tithiNameEn || '').toLowerCase();
  const hasTithiDosha =
    tithiNum === 14 ||
    tithiNum === 29 ||
    tithiNum === 30 ||
    tithiStr.includes('amavasya') ||
    tithiStr.includes('chaturdashi');

  return {
    ...base,
    hasTithiDosha,
    tithiEn: birthProfile?.tithiNameEn || '',
    tithiTa: birthProfile?.tithiNameTa || '',
  };
}

/**
 * Compute exact Thirukanitha Birth Profile for Baby Naming.
 */
export function computeBabyBirthProfile({ dob, dobTime, lat = 13.0827, lon = 80.2707, utcOffset = 5.5, placeName = 'Chennai' }) {
  if (!dob || !dobTime) return null;
  try {
    const horo = calculateThirukanithaHoroscope({
      name: 'Baby',
      dob,
      dobTime,
      lat: Number(lat) || 13.0827,
      lon: Number(lon) || 80.2707,
      utcOffset: Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 5.5,
      placeName: placeName || 'Chennai',
      city: placeName || 'Chennai',
    });
    if (!horo) return null;

    const moon = horo.planets?.find((p) => p.id === 'moon');
    const lagna = horo.planets?.find((p) => p.id === 'lagna');
    const nakIdx = typeof horo.summary?.moonNak === 'number'
      ? horo.summary.moonNak
      : (typeof moon?.nakshatra === 'number' ? moon.nakshatra : 0);
    const pada = typeof horo.summary?.moonPada === 'number'
      ? horo.summary.moonPada
      : (typeof moon?.pada === 'number' ? moon.pada : 1);
    const rasiIdx = typeof horo.summary?.moonRasi === 'number'
      ? horo.summary.moonRasi
      : getRasiIdxForNakshatraPada(nakIdx, pada);
    const lagnaIdx = typeof horo.summary?.lagnaRasi === 'number'
      ? horo.summary.lagnaRasi
      : (typeof lagna?.rasi === 'number' ? lagna.rasi : 0);

    return {
      nakIdx,
      pada,
      rasiIdx,
      lagnaIdx,
      tithiNum: horo.summary?.tithiNum || horo.summary?.tithi?.tithiNum || 0,
      tithiNameEn: horo.summary?.tithiNameEn || horo.summary?.tithi?.fullNameEn || '',
      tithiNameTa: horo.summary?.tithiNameTa || horo.summary?.tithi?.fullNameTa || '',
      weekdayEn: horo.summary?.weekday?.en || '',
      weekdayTa: horo.summary?.weekday?.ta || '',
      dashaBalanceEn: horo.summary?.dashaBalance?.textEn || '',
      dashaBalanceTa: horo.summary?.dashaBalance?.textTa || '',
      tamilDate: horo.summary?.tamilDate || null,
    };
  } catch {
    return null;
  }
}

/**
 * Compute traditional Namakaranam Muhurtham dates with LIVE Thirukanitha Weekday, Star & Tithi evaluation.
 */
export function computeNamakaranamDates(dobStr, lat = 13.0827, lon = 80.2707, utcOffset = 5.5) {
  if (!dobStr || !/^\d{4}-\d{2}-\d{2}$/.test(dobStr)) return [];
  const baseDate = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(baseDate.getTime())) return [];

  const milestones = [
    { day: 10, offset: 9, labelEn: '10th Day (Dashami)', labelTa: '10-ம் நாள் (தசம தினம்)' },
    { day: 11, offset: 10, labelEn: '11th Day (Ekadasha)', labelTa: '11-ம் நாள் (ஏகாதச தினம்)' },
    { day: 12, offset: 11, labelEn: '12th Day (Dwadasha — Classic)', labelTa: '12-ம் நாள் (துவாதச தினம் — உத்தமம்)' },
    { day: 16, offset: 15, labelEn: '16th Day (Punyahavachanam)', labelTa: '16-ம் நாள் (புண்யாஹவாசனம்)' },
    { day: 28, offset: 27, labelEn: '28th Day (Janma Star Return)', labelTa: '28-ம் நாள் (ஜென்ம நட்சத்திரம்)' },
    { day: 100, offset: 99, labelEn: '100th Day (Shatadina)', labelTa: '100-ம் நாள் (சததினம்)' },
  ];

  return milestones.map((m) => {
    const dt = new Date(baseDate.getTime());
    dt.setDate(dt.getDate() + m.offset);
    const y = dt.getFullYear();
    const mo = String(dt.getMonth() + 1).padStart(2, '0');
    const da = String(dt.getDate()).padStart(2, '0');
    const iso = `${y}-${mo}-${da}`;
    const fmt = `${da}-${mo}-${y}`;
    const dow = dt.getDay();

    let starIdx = null;
    let starEn = '';
    let starTa = '';
    let tithiNum = 0;
    let tithiEn = '';
    let tithiTa = '';

    try {
      const h = calculateThirukanithaHoroscope({
        name: 'Namakaranam',
        dob: iso,
        dobTime: '09:00',
        lat: Number(lat) || 13.0827,
        lon: Number(lon) || 80.2707,
        utcOffset: Number.isFinite(Number(utcOffset)) ? Number(utcOffset) : 5.5,
      });
      starIdx = h?.summary?.moonNak ?? null;
      starEn = starIdx !== null ? (NAKSHATRAS[starIdx]?.en || '') : '';
      starTa = starIdx !== null ? (NAKSHATRAS[starIdx]?.ta || '') : '';
      tithiNum = h?.summary?.tithiNum || 0;
      tithiEn = h?.summary?.tithiNameEn || '';
      tithiTa = h?.summary?.tithiNameTa || '';
    } catch {
      // Fallback to weekday-only evaluation if calculation fails
    }

    const goodWeekday = AUSPICIOUS_NAMING_WEEKDAYS.has(dow);
    const goodStar = starIdx !== null && AUSPICIOUS_NAMING_STARS.has(starIdx);
    const goodTithi = tithiNum > 0 && !AVOID_NAMING_TITHIS.has(tithiNum);
    const score = (goodWeekday ? 1 : 0) + (goodStar ? 1 : 0) + (goodTithi ? 1 : 0);

    let quality = 'caution';
    let badgeEn = 'Verify Hora';
    let badgeTa = 'சுப ஹோரை பார்க்கவும்';
    if (score === 3) {
      quality = 'best';
      badgeEn = 'Highly Auspicious';
      badgeTa = 'மிக உத்தமம்';
    } else if (score === 2 && goodTithi) {
      quality = 'good';
      badgeEn = 'Good Day';
      badgeTa = 'நல்ல நாள்';
    }

    return {
      ...m,
      iso,
      date: fmt,
      weekdayEn: WEEKDAYS_EN[dow],
      weekdayTa: WEEKDAYS_TA[dow],
      starEn,
      starTa,
      tithiEn,
      tithiTa,
      quality,
      badgeEn,
      badgeTa,
    };
  });
}

/**
 * Verify whether a baby name aligns with the active Nakshatra Pada starting syllable.
 */
export function checkBabyNameSyllableMatch(rawName = '', nakIdx = 0, activePada = 1) {
  const clean = String(rawName || '').trim().toLowerCase().replace(/[^a-z]/g, '');
  const nak = VEDIC_BABY_NAMING_27[nakIdx] || VEDIC_BABY_NAMING_27[0];
  const padaObj = nak.padas[(activePada || 1) - 1] || nak.padas[0];

  if (!clean) {
    return { status: 'empty', tone: 'slate', labelEn: '', labelTa: '' };
  }

  const matchesPada = (pObj) =>
    pObj.prefixes.some((pre) => clean.startsWith(pre.toLowerCase()));

  if (matchesPada(padaObj)) {
    return {
      status: 'exact_pada',
      tone: 'emerald',
      labelEn: `Exact Pada ${activePada} Syllable (${padaObj.en}) ✓`,
      labelTa: `சரியான ${activePada}-ம் பாத எழுத்து (${padaObj.ta}) ✓`,
    };
  }

  const otherPada = nak.padas.find((p) => p.pada !== activePada && matchesPada(p));
  if (otherPada) {
    return {
      status: 'same_nakshatra',
      tone: 'amber',
      labelEn: `Matches ${nak.en} Pada ${otherPada.pada} (${otherPada.en}) — Active is Pada ${activePada} (${padaObj.en})`,
      labelTa: `${nak.ta} ${otherPada.pada}-ம் பாத எழுத்து (${otherPada.ta}) — பிறப்பு பாதம் ${activePada} (${padaObj.ta})`,
    };
  }

  return {
    status: 'custom',
    tone: 'orange',
    labelEn: `Custom sound (Active Pada ${activePada} syllable: ${padaObj.en})`,
    labelTa: `தனிப்பட்ட எழுத்து (${activePada}-ம் பாத எழுத்து: ${padaObj.ta} / ${padaObj.en})`,
  };
}

/**
 * Syllable-safe Baby Name Spelling Optimizer.
 * Adjusts middle/ending spelling to hit Auspicious Chaldean/Pythagorean compounds
 * WITHOUT altering the sacred starting syllable (first 2 letters preserved when aligned).
 */
export function generateSyllableSafeBabyOptimizations(baseName = '', dob = '', nakIdx = 0, activePada = 1, system = 'chaldean', astroProfile = null) {
  const trimmed = String(baseName || '').trim();
  if (!trimmed || trimmed.length < 3) return [];
  const hasAstro = Boolean(astroProfile?.valid);
  const astroAvoidSet = new Set(hasAstro ? (astroProfile.chartAvoidNums || []) : []);

  const words = trimmed.split(/\s+/);
  const primary = words[0];
  const suffix = words.length > 1 ? ` ${words.slice(1).join(' ')}` : '';
  const initialCheck = checkBabyNameSyllableMatch(primary, nakIdx, activePada);
  const mustPreservePrefix = initialCheck.status === 'exact_pada';

  // Keep the first 2 characters anchored if the name already matches the Pada syllable
  const head = mustPreservePrefix ? primary.slice(0, 2) : primary.slice(0, 1);
  const tail = primary.slice(head.length);

  const candidates = new Set();

  const tailRules = [
    [/a/i, 'aa'], [/i/i, 'ee'], [/u/i, 'oo'], [/e/i, 'ee'],
    [/aa/i, 'a'], [/ee/i, 'i'], [/oo/i, 'u'],
    [/sh/i, 'ssh'], [/th/i, 't'], [/t/i, 'th'], [/dh/i, 'd'], [/d/i, 'dh'],
    [/n$/i, 'nn'], [/r$/i, 'rr'], [/k$/i, 'kk'], [/l$/i, 'll'], [/s$/i, 'ss'],
    [/y/i, 'i'], [/i/i, 'y'], [/v/i, 'w'], [/h$/i, ''], [/a$/i, 'aa'], [/i$/i, 'ee'],
    [/([a-z])\1/i, '$1'],
  ];

  tailRules.forEach(([re, rep]) => {
    if (re.test(tail)) {
      candidates.add(`${head}${tail.replace(re, rep)}${suffix}`);
    }
  });

  // Gentle auspicious ending adjustments
  ['a', 'i', 'h', 'n'].forEach((ch) => {
    if (!primary.toLowerCase().endsWith(ch)) {
      candidates.add(`${primary}${ch}${suffix}`);
    }
  });

  const results = [];
  const hasDob = Boolean(dob && /^\d{4}-\d{2}-\d{2}$/.test(dob));
  for (const cand of candidates) {
    if (cand.toLowerCase() === trimmed.toLowerCase()) continue;
    // Block triple consecutive letters (e.g., Bhaaarath, Kaaarthik)
    if (/(.)\1\1/i.test(cand)) continue;
    if (mustPreservePrefix && checkBabyNameSyllableMatch(cand, nakIdx, activePada).status !== 'exact_pada') {
      continue;
    }
    const res = analyzeChaldeanText(cand, dob, system);
    if (res.compoundMeta?.rating === 'Caution') continue;
    if (hasAstro && astroAvoidSet.has(res.single)) continue;
    const isGoodCompound = AUSPICIOUS_COMPOUNDS.has(res.compound) || res.compoundMeta?.rating === 'Auspicious';
    if (hasDob && res.compat.score < 80) continue;
    if (!hasDob && !isGoodCompound) continue;
    const astroCheck = hasAstro ? evaluateNumberWithAstro(res.single, res.compat, astroProfile) : null;
    const astroBonus = astroCheck?.tier === 'double_match' ? 18 : astroCheck?.tier === 'astro_strong' ? 10 : astroCheck?.tier === 'supportive' ? 6 : 0;
    results.push({
      name: cand,
      ...res,
      isGoodCompound,
      astroCheck,
      rankScore: res.compat.score + (isGoodCompound ? 14 : 0) + astroBonus,
    });
  }

  return results
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 8);
}

/**
 * Check if a candidate baby name belongs to a given Pada inside a Nakshatra using longest-prefix precision.
 * - Rejects a Pada if another Pada in the same Nakshatra has a STRICTLY LONGER matching prefix
 *   (e.g. 'Priya' matches Uttara Phalguni P4 'pri' rather than P3 'pr').
 * - Allows shared identical prefixes across Padas (e.g. Purva Ashadha P2 & P4 both using 'dha'/'da',
 *   or Dhanishta P2 & P4 both using 'gee') so neither Pada is starved when viewed individually.
 */
function matchesPadaWithLongestPrefix(rawName, nak, targetPada) {
  const clean = String(rawName || '').trim().toLowerCase().replace(/[^a-z]/g, '');
  if (!clean || !nak?.padas) return false;
  let targetBestLen = 0;
  let overallBestLen = 0;
  for (const p of nak.padas) {
    for (const pre of p.prefixes || []) {
      const lp = pre.toLowerCase();
      if (clean.startsWith(lp)) {
        if (lp.length > overallBestLen) overallBestLen = lp.length;
        if (p.pada === targetPada && lp.length > targetBestLen) targetBestLen = lp.length;
      }
    }
  }
  return targetBestLen > 0 && targetBestLen === overallBestLen;
}

/**
 * Retrieve Pada-exact or full-Nakshatra curated baby names scored against the baby's DOB, system & optional D1 Horoscope.
 * Automatically merges the 108-Pada core set with the 1,500+ Extended Baby Names Bank using strict longest-prefix matching.
 */
export function getScoredBabyNameSuggestions({
  nakIdx = 0,
  activePada = 1,
  gender = 'all',
  scope = 'pada', // 'pada' | 'nakshatra'
  dob = '',
  system = 'chaldean',
  filterText = '',
  astroProfile = null,
  initial = '',
}) {
  const nak = VEDIC_BABY_NAMING_27[nakIdx] || VEDIC_BABY_NAMING_27[0];
  const padasToUse = scope === 'nakshatra'
    ? nak.padas
    : [nak.padas[(activePada || 1) - 1] || nak.padas[0]];
  const hasAstro = Boolean(astroProfile?.valid);
  const iniClean = String(initial || '').trim();

  const q = String(filterText || '').trim().toLowerCase();
  const seen = new Set();
  const list = [];

  for (const pObj of padasToUse) {
    const pools = [];
    if (gender === 'all' || gender === 'boy') {
      pools.push(...pObj.boys.map((item) => ({ ...item, gender: 'boy' })));
    }
    if (gender === 'all' || gender === 'girl') {
      pools.push(...pObj.girls.map((item) => ({ ...item, gender: 'girl' })));
    }
    for (const item of EXTENDED_BABY_NAMES) {
      if (gender !== 'all' && item.gender !== gender) continue;
      if (matchesPadaWithLongestPrefix(item.name, nak, pObj.pada)) {
        pools.push(item);
      }
    }
    for (const item of MULTI_STYLE_NAME_BANK) {
      const gMapped = item.gender === 'male' ? 'boy' : 'girl';
      if (gender !== 'all' && gMapped !== gender) continue;
      if (matchesPadaWithLongestPrefix(item.name, nak, pObj.pada)) {
        pools.push({ ...item, gender: gMapped });
      }
    }
    for (const item of pools) {
      const key = `${item.name.toLowerCase()}_${item.gender}`;
      if (seen.has(key)) continue;
      if (q && !item.name.toLowerCase().includes(q) && !item.meaningEn.toLowerCase().includes(q) && !(item.meaningTa || '').toLowerCase().includes(q)) continue;
      seen.add(key);

      const style = classifyBabyNameStyle(item);
      const analysis = analyzeChaldeanText(item.name, dob, system);
      const isGoodCompound = AUSPICIOUS_COMPOUNDS.has(analysis.compound) || analysis.compoundMeta?.rating === 'Auspicious';
      const withInitialRes = iniClean ? analyzeChaldeanText(`${iniClean} ${item.name}`, dob, system) : null;
      const astroCheck = hasAstro ? evaluateNumberWithAstro(analysis.single, analysis.compat, astroProfile) : null;
      const astroBonus = astroCheck?.tier === 'double_match'
        ? 18
        : astroCheck?.tier === 'astro_strong'
          ? 10
          : astroCheck?.tier === 'supportive'
            ? 6
            : astroCheck?.tier === 'caution'
              ? -25
              : 0;
      list.push({
        ...item,
        style,
        pada: pObj.pada,
        syllableEn: pObj.en,
        syllableTa: pObj.ta,
        isActivePada: pObj.pada === activePada,
        ...analysis,
        isGoodCompound,
        withInitialRes,
        astroCheck,
        rankScore: (pObj.pada === activePada ? 20 : 0) + analysis.compat.score + (isGoodCompound ? 12 : 0) + astroBonus,
      });
    }
  }

  return list.sort((a, b) => b.rankScore - a.rankScore);
}

/**
 * 5-Category Multi-Style Baby Name Recommendation Engine (identical structure to Personal Name Check):
 * Categories: 'all' (balanced top showcase) | 'spelling' | 'tamil' | 'sanskrit' | 'stylish' | 'english'
 */
export function getMultiStyleBabyNameRecommendations({
  nakIdx = 0,
  activePada = 1,
  gender = 'all',
  scope = 'pada',
  dob = '',
  system = 'chaldean',
  filterText = '',
  astroProfile = null,
  style = 'all',
  baseName = '',
  initial = '',
  auspiciousOnly = false,
}) {
  const allScored = getScoredBabyNameSuggestions({
    nakIdx,
    activePada,
    gender,
    scope,
    dob,
    system,
    filterText,
    astroProfile,
    initial,
  });

  const passesFilter = (s) => {
    if (!auspiciousOnly) return true;
    if (s.astroCheck?.tier === 'caution') return false;
    if (dob && s.compat.score < 80) return false;
    return true;
  };

  const filtered = allScored.filter(passesFilter);

  const cleanBase = String(baseName || '').trim();
  const iniClean = String(initial || '').trim();
  const spellingFixes = cleanBase.length >= 3
    ? generateSyllableSafeBabyOptimizations(cleanBase, dob, nakIdx, activePada, system, astroProfile)
        .filter(passesFilter)
        .map((opt) => ({
          ...opt,
          style: 'spelling',
          gender: gender === 'all' ? '' : gender,
          pada: activePada,
          meaningEn: 'Syllable-safe spelling adjustment',
          meaningTa: 'முதல் எழுத்து மாறாத எழுத்துத் திருத்தம்',
          withInitialRes: iniClean ? analyzeChaldeanText(`${iniClean} ${opt.name}`, dob, system) : null,
        }))
    : [];

  const tamilList = filtered.filter((s) => s.style === 'tamil');
  const sanskritList = filtered.filter((s) => s.style === 'sanskrit');
  const stylishList = filtered.filter((s) => s.style === 'stylish');
  const englishList = filtered.filter((s) => s.style === 'english');

  const counts = {
    spelling: spellingFixes.length,
    tamil: tamilList.length,
    sanskrit: sanskritList.length,
    stylish: stylishList.length,
    english: englishList.length,
  };

  // Balanced showcase — top 3 from each available category
  const pickedAll = [
    ...spellingFixes.slice(0, 3),
    ...tamilList.slice(0, 3),
    ...sanskritList.slice(0, 3),
    ...stylishList.slice(0, 3),
    ...englishList.slice(0, 3),
  ];
  const seenAll = new Set();
  const allBestItems = pickedAll.filter((it) => {
    const k = `${it.name.toLowerCase()}_${it.gender || ''}`;
    if (seenAll.has(k)) return false;
    seenAll.add(k);
    return true;
  });

  let items = [];
  if (style === 'spelling') {
    items = spellingFixes;
  } else if (style === 'tamil') {
    items = tamilList;
  } else if (style === 'sanskrit') {
    items = sanskritList;
  } else if (style === 'stylish') {
    items = stylishList;
  } else if (style === 'english') {
    items = englishList;
  } else {
    items = allBestItems;
  }

  return {
    items,
    counts: {
      ...counts,
      all: allBestItems.length,
    },
    totalPoolCount: counts.spelling + counts.tamil + counts.sanskrit + counts.stylish + counts.english,
  };
}
