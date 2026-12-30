// Multi-Style Auspicious Name Suggestion Engine for Astrojit Numerology
// Strict Quality Gate: Never suggests Unfavorable (<80%) or Caution compounds (11,12,13,16,18,22,26,28,29,35,38,43,44,48,52,58,62,68).
// Covers 5 clean categories:
//  1. 'spelling'  — Meaningful phonetic spelling fixes & dignified Sri/Sree/Devi/Raj combos (zero gibberish/triple letters)
//  2. 'tamil'     — Classical & melodic Pure Tamil names (EN & TA meanings)
//  3. 'sanskrit'  — Classical Vedic / Sanskrit spiritual names (EN & TA meanings)
//  4. 'stylish'   — Contemporary, short, stylish modern Indian-global names
//  5. 'english'   — Crisp English / international-friendly names
// Plus optional With-Initial & Astro-Numerology (D1 Horoscope) compatibility cross-check.

import {
  AUSPICIOUS_COMPOUNDS,
  analyzeChaldeanText,
  computeDobNumbers,
  computeLoShuGrid,
  getCompatibilityWithDob,
} from '../utils/numerologyEngine.js';
import { evaluateNumberWithAstro, matchNameToNakshatraSyllables } from '../utils/astroNumerologyEngine.js';

export const CAUTION_COMPOUNDS = new Set([
  11, 12, 13, 16, 18, 22, 26, 28, 29, 35, 38, 43, 44, 48, 52, 58, 62, 68,
]);

export const NAME_STYLE_META = {
  spelling: { id: 'spelling', en: 'Spelling Fix', ta: 'எழுத்துத் திருத்தம்', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-700' },
  tamil: { id: 'tamil', en: 'Tamil', ta: 'தமிழ்', badgeClass: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/50 dark:text-rose-200 dark:border-rose-700' },
  sanskrit: { id: 'sanskrit', en: 'Sanskrit', ta: 'சமஸ்கிருதம்', badgeClass: 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/50 dark:text-orange-200 dark:border-orange-700' },
  stylish: { id: 'stylish', en: 'Stylish', ta: 'நவீன பெயர்', badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-700' },
  english: { id: 'english', en: 'English', ta: 'ஆங்கிலம்', badgeClass: 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/50 dark:text-sky-200 dark:border-sky-700' },
};

const mk = (name, gender, style, meaningEn, meaningTa) => ({
  name,
  gender, // 'male' | 'female'
  style,  // 'tamil' | 'sanskrit' | 'stylish' | 'english'
  meaningEn,
  meaningTa,
});

export const MULTI_STYLE_NAME_BANK = [
  // =========================================================================
  // 1. PURE TAMIL NAMES (தமிழ்) — Broad A–Z Male & Female Bank
  // =========================================================================
  mk('Aadhiran', 'male', 'tamil', 'Radiant like the Sun', 'ஆதிரன், சூரியன்'),
  mk('Anban', 'male', 'tamil', 'Loving & affectionate', 'அன்பன்'),
  mk('Arivu', 'male', 'tamil', 'Pure wisdom', 'அறிவு'),
  mk('Chezhiyan', 'male', 'tamil', 'Prosperous Pandyan prince', 'செழியன்'),
  mk('Cholan', 'male', 'tamil', 'Valiant Chola monarch', 'சோழன்'),
  mk('Ezhilan', 'male', 'tamil', 'Handsome & graceful', 'எழிலன்'),
  mk('Ilango', 'male', 'tamil', 'Noble Tamil poet-prince', 'இளங்கோ'),
  mk('Iniyan', 'male', 'tamil', 'Sweet & gentle', 'இனியன்'),
  mk('Kathir', 'male', 'tamil', 'Ray of sunlight', 'கதிர்'),
  mk('Kavin', 'male', 'tamil', 'Handsome & poetic', 'கவின்'),
  mk('Kumaran', 'male', 'tamil', 'Lord Murugan', 'குமரன்'),
  mk('Madhan', 'male', 'tamil', 'Charming & graceful', 'மதன்'),
  mk('Magizhan', 'male', 'tamil', 'Always joyful', 'மகிழன்'),
  mk('Manimaran', 'male', 'tamil', 'Gem-like valiant prince', 'மணிமாறன்'),
  mk('Mayuran', 'male', 'tamil', 'Peacock-rider Murugan', 'மயூரன்'),
  mk('Mithran', 'male', 'tamil', 'True friend, Sun', 'மித்ரன்'),
  mk('Mugilan', 'male', 'tamil', 'Generous raincloud', 'முகிலன்'),
  mk('Murugan', 'male', 'tamil', 'Lord Kartikeya', 'முருகன்'),
  mk('Nalan', 'male', 'tamil', 'Virtuous & benevolent', 'நலன்'),
  mk('Nesar', 'male', 'tamil', 'Compassionate friend', 'நேசர்'),
  mk('Oviyan', 'male', 'tamil', 'Master artist', 'ஓவியன்'),
  mk('Pari', 'male', 'tamil', 'Generous Tamil king', 'பாரி'),
  mk('Pugazh', 'male', 'tamil', 'Fame & glory', 'புகழ்'),
  mk('Selvan', 'male', 'tamil', 'Prosperous & blessed', 'செல்வன்'),
  mk('Senthil', 'male', 'tamil', 'Lord Murugan of Tiruchendur', 'செந்தில்'),
  mk('Tamizh', 'male', 'tamil', 'Classical Tamil heritage', 'தமிழ்'),
  mk('Thennavan', 'male', 'tamil', 'Southern Pandyan monarch', 'தென்னவன்'),
  mk('Thirumal', 'male', 'tamil', 'Lord Mahavishnu', 'திருமால்'),
  mk('Udhayan', 'male', 'tamil', 'Rising Sun', 'உதயன்'),
  mk('Vallavan', 'male', 'tamil', 'Skilled & mighty', 'வல்லவன்'),
  mk('Velan', 'male', 'tamil', 'Lord Murugan', 'வேலன்'),
  mk('Vetrivel', 'male', 'tamil', 'Victorious spear', 'வெற்றிவேல்'),
  mk('Yazhan', 'male', 'tamil', 'Master of Tamil harp', 'யாழன்'),

  mk('Abinaya', 'female', 'tamil', 'Graceful classical expression', 'அபிநயா'),
  mk('Amudha', 'female', 'tamil', 'Sacred nectar', 'அமுதா'),
  mk('Anbarasi', 'female', 'tamil', 'Queen of affection', 'அன்பரசி'),
  mk('Ezhil', 'female', 'tamil', 'Pure natural beauty', 'எழில்'),
  mk('Ilakiya', 'female', 'tamil', 'Classical literature', 'இலக்கியா'),
  mk('Iniya', 'female', 'tamil', 'Sweet & pleasant', 'இனியா'),
  mk('Kani', 'female', 'tamil', 'Sweet fruit, gentle', 'கனி'),
  mk('Kaveri', 'female', 'tamil', 'Sacred river Kaveri', 'காவேரி'),
  mk('Kayal', 'female', 'tamil', 'Graceful fish-shaped eyes', 'கயல்'),
  mk('Kothai', 'female', 'tamil', 'Garland of blossoms, Andal', 'கோதை'),
  mk('Kundhavi', 'female', 'tamil', 'Chola royal princess', 'குந்தவை'),
  mk('Kuzhalini', 'female', 'tamil', 'Melodious as flute', 'குழலினி'),
  mk('Madhini', 'female', 'tamil', 'Sweet & bright moon', 'மதினி'),
  mk('Magizhi', 'female', 'tamil', 'Pure happiness', 'மகிழி'),
  mk('Malar', 'female', 'tamil', 'Blooming flower', 'மலர்'),
  mk('Manimegalai', 'female', 'tamil', 'Classic Tamil heroine', 'மணிமேகலை'),
  mk('Mathi', 'female', 'tamil', 'Wise & radiant Moon', 'மதி'),
  mk('Mayili', 'female', 'tamil', 'Graceful peacock', 'மயிலி'),
  mk('Mullai', 'female', 'tamil', 'Fragrant forest jasmine', 'முல்லை'),
  mk('Nila', 'female', 'tamil', 'Cool radiant moonlight', 'நிலா'),
  mk('Oviya', 'female', 'tamil', 'Beautiful work of art', 'ஓவியா'),
  mk('Ponni', 'female', 'tamil', 'Golden river Kaveri', 'பொன்னி'),
  mk('Poonguzhali', 'female', 'tamil', 'Flower-adorned grace', 'பூங்குழலி'),
  mk('Selvi', 'female', 'tamil', 'Prosperous daughter', 'செல்வி'),
  mk('Semmalar', 'female', 'tamil', 'Red lotus blossom', 'செம்மலர்'),
  mk('Tamizhini', 'female', 'tamil', 'Sweet essence of Tamil', 'தமிழினி'),
  mk('Thamarai', 'female', 'tamil', 'Sacred lotus', 'தாமரை'),
  mk('Thenmozhi', 'female', 'tamil', 'Honey-sweet speech', 'தேன்மொழி'),
  mk('Thendral', 'female', 'tamil', 'Cool southern breeze', 'தென்றல்'),
  mk('Vennila', 'female', 'tamil', 'Bright full moon', 'வெண்ணிலா'),
  mk('Velvizhi', 'female', 'tamil', 'Bright graceful eyes', 'வேல்விழி'),
  mk('Yazhini', 'female', 'tamil', 'Melodious Tamil harp', 'யாழினி'),

  // =========================================================================
  // 2. SANSKRIT / VEDIC NAMES (சமஸ்கிருதம்) — Broad A–Z Male & Female Bank
  // =========================================================================
  mk('Aarav', 'male', 'sanskrit', 'Peaceful, serene wisdom', 'அமைதி & ஞானம்'),
  mk('Aditya', 'male', 'sanskrit', 'Radiant Sun God', 'ஆதித்யா, சூரியன்'),
  mk('Akshath', 'male', 'sanskrit', 'Unbreakable, sacred rice', 'அட்சதை, அழியாதவன்'),
  mk('Anirudh', 'male', 'sanskrit', 'Unstoppable, Lord Vishnu', 'அனிருத்'),
  mk('Arjun', 'male', 'sanskrit', 'Bright, heroic prince', 'அர்ஜுன்'),
  mk('Bharath', 'male', 'sanskrit', 'Noble emperor of Bharat', 'பரத்'),
  mk('Chaitanya', 'male', 'sanskrit', 'Divine consciousness', 'சைதன்யா'),
  mk('Daksh', 'male', 'sanskrit', 'Skilled & brilliant', 'தக்ஷ்'),
  mk('Devan', 'male', 'sanskrit', 'Celestial, divine', 'தேவன்'),
  mk('Dharshan', 'male', 'sanskrit', 'Auspicious vision', 'தரிசனம்'),
  mk('Dhruv', 'male', 'sanskrit', 'Steadfast Pole Star', 'துருவன்'),
  mk('Ganesh', 'male', 'sanskrit', 'Lord Vigneshwara', 'கணேஷ்'),
  mk('Gautham', 'male', 'sanskrit', 'Enlightened Vedic sage', 'கௌதம்'),
  mk('Harish', 'male', 'sanskrit', 'Lord Vishnu & Shiva', 'ஹரி ஈசன்'),
  mk('Ishaan', 'male', 'sanskrit', 'Lord Shiva, North-East', 'ஈசானன்'),
  mk('Jagadish', 'male', 'sanskrit', 'Lord of the universe', 'ஜெகதீஷ்'),
  mk('Karthik', 'male', 'sanskrit', 'Lord Murugan', 'கார்த்திக்'),
  mk('Keshav', 'male', 'sanskrit', 'Lord Krishna / Vishnu', 'கேசவன்'),
  mk('Lakshman', 'male', 'sanskrit', 'Prosperous & devoted', 'லட்சுமணன்'),
  mk('Madhav', 'male', 'sanskrit', 'Sweet as spring, Krishna', 'மாதவன்'),
  mk('Mahesh', 'male', 'sanskrit', 'Supreme Lord Shiva', 'மகேஷ்'),
  mk('Manoj', 'male', 'sanskrit', 'Born of the mind', 'மனோஜ்'),
  mk('Mukund', 'male', 'sanskrit', 'Lord Vishnu, liberator', 'முகுந்தன்'),
  mk('Narayan', 'male', 'sanskrit', 'Lord Mahavishnu', 'நாராயணன்'),
  mk('Nikhil', 'male', 'sanskrit', 'Complete & whole', 'நிகில்'),
  mk('Omkar', 'male', 'sanskrit', 'Sacred cosmic Om', 'ஓம்காரம்'),
  mk('Pranav', 'male', 'sanskrit', 'Sacred syllable Om', 'பிரணவம்'),
  mk('Raghav', 'male', 'sanskrit', 'Lord Rama', 'ராகவன்'),
  mk('Rishi', 'male', 'sanskrit', 'Vedic seer & sage', 'ரிஷி, ஞானி'),
  mk('Rudra', 'male', 'sanskrit', 'Lord Shiva', 'ருத்ரன்'),
  mk('Siddharth', 'male', 'sanskrit', 'Accomplished soul', 'சித்தார்த்தன்'),
  mk('Surya', 'male', 'sanskrit', 'Radiant Sun God', 'சூர்யா'),
  mk('Tejas', 'male', 'sanskrit', 'Luminous brilliance', 'தேஜஸ்'),
  mk('Varun', 'male', 'sanskrit', 'Lord of cosmic waters', 'வருண்'),
  mk('Vedanth', 'male', 'sanskrit', 'Vedic philosophy & truth', 'வேதாந்தம்'),
  mk('Vikram', 'male', 'sanskrit', 'Valor & wisdom', 'விக்ரம்'),
  mk('Vishnu', 'male', 'sanskrit', 'Preserver of the universe', 'விஷ்ணு'),
  mk('Yashwanth', 'male', 'sanskrit', 'Glorious & renowned', 'யஷ்வந்த்'),
  mk('Yogesh', 'male', 'sanskrit', 'Master of Yoga, Shiva', 'யோகேஷ்'),

  mk('Aadhya', 'female', 'sanskrit', 'First power, Goddess Durga', 'ஆதி சக்தி'),
  mk('Aaradhya', 'female', 'sanskrit', 'Worshipped & revered', 'வணங்கத்தக்கவள்'),
  mk('Ananya', 'female', 'sanskrit', 'Incomparable, unique', 'அனன்யா'),
  mk('Bhargavi', 'female', 'sanskrit', 'Goddess Lakshmi', 'பார்கவி'),
  mk('Bhavani', 'female', 'sanskrit', 'Goddess Parvati', 'பவானி'),
  mk('Charulatha', 'female', 'sanskrit', 'Graceful creeper', 'சாருலதா'),
  mk('Devika', 'female', 'sanskrit', 'Little Goddess', 'தேவிகா'),
  mk('Dhanya', 'female', 'sanskrit', 'Blessed & fortunate', 'தன்யா'),
  mk('Gayathri', 'female', 'sanskrit', 'Vedic Mother Mantra', 'காயத்ரி'),
  mk('Gowri', 'female', 'sanskrit', 'Goddess Parvati', 'கௌரி'),
  mk('Harini', 'female', 'sanskrit', 'Graceful Goddess Lakshmi', 'ஹரிணி'),
  mk('Janani', 'female', 'sanskrit', 'Mother & creator', 'ஜனனி'),
  mk('Kalyani', 'female', 'sanskrit', 'Auspicious Goddess', 'கல்யாணி'),
  mk('Kavya', 'female', 'sanskrit', 'Classical poetry', 'காவியா'),
  mk('Keerthana', 'female', 'sanskrit', 'Sacred devotional hymn', 'கீர்த்தனா'),
  mk('Lakshmi', 'female', 'sanskrit', 'Goddess of abundance', 'லட்சுமி'),
  mk('Lalitha', 'female', 'sanskrit', 'Goddess Tripura Sundari', 'லலிதா'),
  mk('Madhavi', 'female', 'sanskrit', 'Spring blossom, Lakshmi', 'மாதவி'),
  mk('Mahalakshmi', 'female', 'sanskrit', 'Supreme Goddess of wealth', 'மகாலட்சுமி'),
  mk('Malini', 'female', 'sanskrit', 'Fragrant garland', 'மாலினி'),
  mk('Manasa', 'female', 'sanskrit', 'Serene mind, Goddess', 'மானசா'),
  mk('Medha', 'female', 'sanskrit', 'Wisdom, Goddess Saraswati', 'மேதா'),
  mk('Meenakshi', 'female', 'sanskrit', 'Goddess of Madurai', 'மீனாட்சி'),
  mk('Mithra', 'female', 'sanskrit', 'Friendly solar grace', 'மித்ரா'),
  mk('Nandhini', 'female', 'sanskrit', 'Delightful Goddess Durga', 'நந்தினி'),
  mk('Nithya', 'female', 'sanskrit', 'Eternal grace', 'நித்யா'),
  mk('Padma', 'female', 'sanskrit', 'Sacred lotus', 'பத்மா'),
  mk('Pavithra', 'female', 'sanskrit', 'Pure & sanctified', 'பவித்ரா'),
  mk('Radha', 'female', 'sanskrit', 'Prosperity & devotion', 'ராதா'),
  mk('Revathi', 'female', 'sanskrit', 'Wealthy star Revati', 'ரேவதி'),
  mk('Sahana', 'female', 'sanskrit', 'Patience & serene raga', 'சஹானா'),
  mk('Shruti', 'female', 'sanskrit', 'Vedic revelation & melody', 'சுருதி'),
  mk('Srinidhi', 'female', 'sanskrit', 'Treasure of Lakshmi', 'ஸ்ரீநிதி'),
  mk('Tanvi', 'female', 'sanskrit', 'Delicate Goddess Durga', 'தன்வி'),
  mk('Vaishnavi', 'female', 'sanskrit', 'Goddess Shakti / Lakshmi', 'வைஷ்ணவி'),
  mk('Vidya', 'female', 'sanskrit', 'Sacred knowledge', 'வித்யா'),
  mk('Yamuna', 'female', 'sanskrit', 'Sacred river Yamuna', 'யமுனா'),

  // =========================================================================
  // 3. STYLISH / MODERN INDIAN-GLOBAL NAMES — Broad A–Z Male & Female Bank
  // =========================================================================
  mk('Aadvik', 'male', 'stylish', 'Unique & trailblazing', 'தனித்துவமானவன்'),
  mk('Aarush', 'male', 'stylish', 'First ray of winter sun', 'முதல் சூரியக் கதிர்'),
  mk('Advait', 'male', 'stylish', 'Non-dual, one of a kind', 'இணையற்றவன்'),
  mk('Arhaan', 'male', 'stylish', 'Noble ruler, dignified', 'உயர்ந்த தலைவன்'),
  mk('Ayaan', 'male', 'stylish', 'Gift of God, auspicious path', 'இறைப் பரிசு'),
  mk('Darsh', 'male', 'stylish', 'Handsome, Lord Krishna', 'அழகிய தரிசனம்'),
  mk('Devansh', 'male', 'stylish', 'Part of the divine', 'தேவாம்சம்'),
  mk('Hriday', 'male', 'stylish', 'Pure heart', 'இதயம்'),
  mk('Kabir', 'male', 'stylish', 'Great mystic & poet', 'கபீர், பெரியவர்'),
  mk('Kian', 'male', 'stylish', 'Grace of God, royal', 'இறையருள், அரசன்'),
  mk('Krish', 'male', 'stylish', 'Modern form of Krishna', 'கிருஷ்ணன்'),
  mk('Maanav', 'male', 'stylish', 'Noble & humane', 'மானவ்'),
  mk('Mihir', 'male', 'stylish', 'Bright radiant Sun', 'மிஹிர்'),
  mk('Mivaan', 'male', 'stylish', 'Ray of bright sunlight', 'ஒளிக்கதிர்'),
  mk('Moksh', 'male', 'stylish', 'Spiritual freedom', 'மோக்ஷம்'),
  mk('Neev', 'male', 'stylish', 'Strong foundation', 'வலுவான அடித்தளம்'),
  mk('Nirvaan', 'male', 'stylish', 'Ultimate bliss', 'நிர்வாணம்'),
  mk('Parth', 'male', 'stylish', 'Arjuna, prince of earth', 'பார்த்தன்'),
  mk('Prisha', 'female', 'stylish', 'Beloved gift of God', 'இறை அன்பு'),
  mk('Reyansh', 'male', 'stylish', 'Ray of divine light', 'ஒளிக்கதிர்'),
  mk('Riaan', 'male', 'stylish', 'Little king', 'இளவரசன்'),
  mk('Rohan', 'male', 'stylish', 'Ascending to heights', 'ரோஹன்'),
  mk('Ruhan', 'male', 'stylish', 'Kind-hearted & spiritual', 'கருணையானவன்'),
  mk('Samarth', 'male', 'stylish', 'Capable & powerful', 'சமர்த்தன்'),
  mk('Shaurya', 'male', 'stylish', 'Bravery & valour', 'சௌரியம், வீரம்'),
  mk('Shivansh', 'male', 'stylish', 'Part of Lord Shiva', 'சிவாம்சம்'),
  mk('Tanish', 'male', 'stylish', 'Precious jewel, ambition', 'தனிஷ்'),
  mk('Veer', 'male', 'stylish', 'Courageous hero', 'வீரன்'),
  mk('Viaan', 'male', 'stylish', 'Full of life & energy', 'உயிர்ப்புள்ளவன்'),
  mk('Vihaan', 'male', 'stylish', 'Dawn of a new era', 'விடியல்'),
  mk('Vivaan', 'male', 'stylish', 'Full of life, Krishna', 'விவான்'),
  mk('Yug', 'male', 'stylish', 'Timeless era', 'யுகம்'),
  mk('Yuvan', 'male', 'stylish', 'Youthful & vibrant', 'யுவன்'),
  mk('Zayan', 'male', 'stylish', 'Graceful & hospitable', 'அழகிய பண்பு'),

  mk('Aanya', 'female', 'stylish', 'Inexhaustible grace', 'ஆன்யா'),
  mk('Aira', 'female', 'stylish', 'Noble & breezy', 'ஐரா'),
  mk('Alisha', 'female', 'stylish', 'Protected by God', 'அலிஷா'),
  mk('Amaira', 'female', 'stylish', 'Eternally beautiful', 'அமைரா'),
  mk('Anvi', 'female', 'stylish', 'Goddess Lakshmi', 'அன்வி'),
  mk('Avni', 'female', 'stylish', 'Mother Earth', 'அவ்னி'),
  mk('Diya', 'female', 'stylish', 'Radiant lamp', 'தியா'),
  mk('Inaya', 'female', 'stylish', 'Care & empathy', 'இனாயா'),
  mk('Ira', 'female', 'stylish', 'Goddess Saraswati, Earth', 'இரா'),
  mk('Jiya', 'female', 'stylish', 'Sweetheart, radiant soul', 'ஜியா'),
  mk('Kiara', 'female', 'stylish', 'Clear, bright & luminous', 'கியாரா'),
  mk('Kyra', 'female', 'stylish', 'Sun-like, noble lady', 'கைரா'),
  mk('Maira', 'female', 'stylish', 'Beloved, swift & bright', 'மைரா'),
  mk('Mayra', 'female', 'stylish', 'Beloved & admirable', 'மயிரா'),
  mk('Meeraa', 'female', 'stylish', 'Devoted, prosperous ocean', 'மீரா (நவீன எழுத்து)'),
  mk('Miraya', 'female', 'stylish', 'Devotee of Lord Krishna', 'மிராயா'),
  mk('Mishka', 'female', 'stylish', 'Gift of pure love', 'மிஷ்கா'),
  mk('Myra', 'female', 'stylish', 'Sweet, extraordinary', 'மைரா'),
  mk('Navya', 'female', 'stylish', 'Fresh & praiseworthy', 'நவ்யா'),
  mk('Nisha', 'female', 'stylish', 'Serene night', 'நிஷா'),
  mk('Nyra', 'female', 'stylish', 'Beauty of Goddess Saraswati', 'நைரா'),
  mk('Pari', 'female', 'stylish', 'Graceful fairy', 'பரி'),
  mk('Rhea', 'female', 'stylish', 'Graceful flowing singer', 'ரியா'),
  mk('Riya', 'female', 'stylish', 'Graceful & melodious', 'ரியா'),
  mk('Saanvi', 'female', 'stylish', 'Goddess Lakshmi', 'சான்வி'),
  mk('Samaira', 'female', 'stylish', 'Enchanting & protected', 'சமைரா'),
  mk('Shanaya', 'female', 'stylish', 'First ray of Sun', 'ஷனாயா'),
  mk('Siya', 'female', 'stylish', 'Goddess Sita', 'சியா'),
  mk('Tanya', 'female', 'stylish', 'Of noble heritage', 'தன்யா'),
  mk('Trisha', 'female', 'stylish', 'Noble desire & aspiration', 'திரிஷா'),
  mk('Vanya', 'female', 'stylish', 'Gracious gift of God', 'வன்யா'),
  mk('Zoya', 'female', 'stylish', 'Alive & radiant', 'சோயா'),

  // =========================================================================
  // 4. ENGLISH / INTERNATIONAL-FRIENDLY NAMES — Broad A–Z Male & Female Bank
  // =========================================================================
  mk('Aaron', 'male', 'english', 'Exalted, strong mountain', 'உயர்ந்தவன்'),
  mk('Adam', 'male', 'english', 'Son of the earth', 'ஆதம்'),
  mk('Alan', 'male', 'english', 'Harmony & noble stone', 'நல்லிணக்கம்'),
  mk('Alex', 'male', 'english', 'Defender & protector', 'பாதுகாவலர்'),
  mk('Aryan', 'male', 'english', 'Noble & honorable', 'உயர்ந்த பண்பாளன்'),
  mk('Caleb', 'male', 'english', 'Devoted & bold', 'நம்பிக்கையானவன்'),
  mk('Daniel', 'male', 'english', 'Wise & just', 'ஞானமும் நீதியும்'),
  mk('David', 'male', 'english', 'Beloved leader', 'அன்பிற்குரியவன்'),
  mk('Dylan', 'male', 'english', 'Son of the sea', 'கடல் போன்ற பரந்த மனம்'),
  mk('Eric', 'male', 'english', 'Eternal ruler', 'நிலையான தலைவன்'),
  mk('Ethan', 'male', 'english', 'Firm, strong & enduring', 'உறுதியானவன்'),
  mk('Evan', 'male', 'english', 'Gracious & noble', 'கருணையானவன்'),
  mk('Jason', 'male', 'english', 'Healer & helper', 'நலம் தருபவன்'),
  mk('Joel', 'male', 'english', 'Strong in faith', 'நம்பிக்கை மிக்கவன்'),
  mk('Kevin', 'male', 'english', 'Handsome & kind', 'அழகும் கருணையும்'),
  mk('Leo', 'male', 'english', 'Brave as a lion', 'சிங்கம் போன்ற தைரியம்'),
  mk('Liam', 'male', 'english', 'Resolute protector', 'உறுதியான காவலன்'),
  mk('Lucas', 'male', 'english', 'Bringer of light', 'ஒளி தருபவன்'),
  mk('Mark', 'male', 'english', 'Dedicated & bold', 'துணிவானவன்'),
  mk('Martin', 'male', 'english', 'Courageous & steady', 'தைரியமானவன்'),
  mk('Max', 'male', 'english', 'The greatest', 'மிகச் சிறந்தவன்'),
  mk('Milan', 'male', 'english', 'Gracious & unifying', 'நல்லிணக்கம்'),
  mk('Nathan', 'male', 'english', 'Precious gift', 'அரிய பரிசு'),
  mk('Neil', 'male', 'english', 'Champion & cloud', 'வெற்றியாளன்'),
  mk('Noah', 'male', 'english', 'Peace, rest & comfort', 'அமைதி தருபவன்'),
  mk('Owen', 'male', 'english', 'Noble-born youth', 'உயர் குடிப் பிறப்பு'),
  mk('Paul', 'male', 'english', 'Humble & wise', 'பணிவானவன்'),
  mk('Ray', 'male', 'english', 'Wise protector, beam of light', 'ஒளிக்கதிர்'),
  mk('Ryan', 'male', 'english', 'Little king, ambitious', 'இளவரசன்'),
  mk('Sam', 'male', 'english', 'Heard & blessed', 'ஆசி பெற்றவன்'),
  mk('Victor', 'male', 'english', 'Conqueror & victor', 'வெற்றியாளன்'),

  mk('Alice', 'female', 'english', 'Noble & truthful', 'உயர்ந்தவள்'),
  mk('Alma', 'female', 'english', 'Nurturing soul', 'அன்பான ஆன்மா'),
  mk('Anna', 'female', 'english', 'Full of grace', 'அருள் நிறைந்தவள்'),
  mk('Aria', 'female', 'english', 'Noble melody', 'இனிய இசை'),
  mk('Bella', 'female', 'english', 'Beautiful & radiant', 'அழகியவள்'),
  mk('Clara', 'female', 'english', 'Clear, bright & famous', 'தெளிவான ஒளி'),
  mk('Elena', 'female', 'english', 'Shining torch of light', 'பிரகாசமான ஒளி'),
  mk('Ella', 'female', 'english', 'Radiant light', 'ஒளிமிக்கவள்'),
  mk('Emma', 'female', 'english', 'Universal & complete', 'முழுமையானவள்'),
  mk('Eva', 'female', 'english', 'Giver of life', 'உயிர்ப்புள்ளவள்'),
  mk('Grace', 'female', 'english', 'Divine elegance & charm', 'கருணை & நளினம்'),
  mk('Hannah', 'female', 'english', 'Favoured & gracious', 'அருள் பெற்றவள்'),
  mk('Iris', 'female', 'english', 'Rainbow of harmony', 'வானவில்'),
  mk('Julia', 'female', 'english', 'Youthful & luminous', 'இளமையானவள்'),
  mk('Lara', 'female', 'english', 'Protective & cheerful', 'மகிழ்ச்சியானவள்'),
  mk('Lina', 'female', 'english', 'Tender & devoted', 'மென்மையானவள்'),
  mk('Maya', 'female', 'english', 'Creative energy, dream', 'மாயா, படைப்பாற்றல்'),
  mk('Mia', 'female', 'english', 'Beloved & wished-for', 'மிக அன்பானவள்'),
  mk('Mina', 'female', 'english', 'Precious gem, love', 'விலைமதிப்பற்ற மணி'),
  mk('Mira', 'female', 'english', 'Admirable, ocean, peace', 'அமைதி & கடல்'),
  mk('Mona', 'female', 'english', 'Noble & wise advisor', 'உயர்ந்த அறிவுரை'),
  mk('Nina', 'female', 'english', 'Gracious & dreaming', 'கருணையானவள்'),
  mk('Nora', 'female', 'english', 'Honour & shining light', 'கௌரவ ஒளி'),
  mk('Olivia', 'female', 'english', 'Symbol of peace', 'அமைதியின் சின்னம்'),
  mk('Rina', 'female', 'english', 'Joyful melody', 'மகிழ்ச்சி இசை'),
  mk('Rose', 'female', 'english', 'Blooming rose', 'ரோஜா மலர்'),
  mk('Sara', 'female', 'english', 'Princess, noble lady', 'இளவரசி'),
  mk('Sonia', 'female', 'english', 'Golden wisdom', 'பொன் ஞானம்'),
  mk('Sophia', 'female', 'english', 'Pure wisdom', 'மெய்ஞானம்'),
  mk('Tara', 'female', 'english', 'Shining guiding star', 'வழிகாட்டும் நட்சத்திரம்'),
  mk('Vera', 'female', 'english', 'Truth & steadfast faith', 'உண்மை & நம்பிக்கை'),
];

function isCleanPronounceableSpelling(cand) {
  if (!cand || cand.length < 3) return false;
  // Block triple consecutive identical letters (e.g. Meeera, Kaaarthik)
  if (/(.)\1\1/i.test(cand)) return false;
  // Block awkward non-pronounceable vowel mashups created by naive suffixing
  if (/(ae|ao|eo|oa|iaa|eaa|aae|aai|aao)$/i.test(cand)) return false;
  return true;
}

function isStrictlyAuspicious(res, hasDob) {
  if (!res || !res.compound) return false;
  if (CAUTION_COMPOUNDS.has(res.compound)) return false;
  if (hasDob && res.compat.score < 80) return false;
  if (!hasDob && !AUSPICIOUS_COMPOUNDS.has(res.compound) && res.compoundMeta?.rating !== 'Auspicious') return false;
  return true;
}

function deterministicTieScore(seedStr = '', name = '') {
  const input = `${seedStr}|${String(name || '').toLowerCase()}`;
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 800) / 100; // 0.00 .. 7.99 — breaks flat ties deterministically per native
}

function buildStrictTargetContext(dob = '', astroProfile = null, cleanBase = '') {
  const dobInfo = computeDobNumbers(dob);
  const loShu = dobInfo.valid ? computeLoShuGrid(dob) : null;
  const missingSet = new Set(loShu?.missing || []);
  const hasAstro = Boolean(astroProfile?.valid);
  const astroAvoidSet = new Set(hasAstro ? (astroProfile.chartAvoidNums || []) : []);

  let strictTargetNums = [];
  let strictAllowedSet = null;
  let dual96Nums = [];
  let good82Nums = [];

  if (dobInfo.valid) {
    for (let n = 1; n <= 9; n++) {
      const c = getCompatibilityWithDob(n, dobInfo);
      if (c.score >= 96) dual96Nums.push(n);
      if (c.score >= 80) good82Nums.push(n);
    }
    const byLoShu = (a, b) => (missingSet.has(b) ? 1 : 0) - (missingSet.has(a) ? 1 : 0);
    dual96Nums.sort(byLoShu);
    good82Nums.sort(byLoShu);
  }

  if (hasAstro) {
    strictTargetNums = Array.isArray(astroProfile.strictTargetNums) && astroProfile.strictTargetNums.length > 0
      ? [...astroProfile.strictTargetNums]
      : (good82Nums.filter((n) => !astroAvoidSet.has(n)));
    strictAllowedSet = new Set(strictTargetNums);
  } else if (dobInfo.valid) {
    strictTargetNums = dual96Nums.length > 0 ? dual96Nums : good82Nums;
    strictAllowedSet = new Set(good82Nums);
  }

  const missingRemedyNums = strictTargetNums.filter((n) => missingSet.has(n));
  const seedKey = [
    dob || '',
    dobInfo.birthNum || '',
    dobInfo.lifePathNum || '',
    hasAstro ? astroProfile.lagnaRasi : '',
    hasAstro ? astroProfile.moonNak : '',
    hasAstro ? astroProfile.moonPada : '',
    hasAstro ? astroProfile.yogiNum : '',
    cleanBase.toLowerCase(),
  ].join('|');

  return {
    dobInfo,
    missingSet,
    hasAstro,
    astroAvoidSet,
    strictTargetNums,
    strictAllowedSet,
    dual96Set: new Set(dual96Nums),
    good82Set: new Set(good82Nums),
    missingRemedyNums,
    seedKey,
  };
}

function computeCandidateRankScore({
  res,
  isRoyalCompound,
  withInitialRes,
  astroCheck,
  astroProfile,
  nakMatch,
  ctx,
  sameStartBonus = 0,
  name = '',
  hasSpacePenalty = false,
}) {
  const dobScore = ctx.dobInfo.valid
    ? (res.compat.score >= 96 ? 96 : res.compat.score >= 80 ? 68 : 40)
    : 75;

  let astroScoreWeight = 0;
  let yogiBonus = 0;
  let dashaBonus = 0;
  if (ctx.hasAstro && astroProfile?.numberMatrix?.[res.single]) {
    const entry = astroProfile.numberMatrix[res.single];
    astroScoreWeight = Math.round((entry.astroScore || 0) * 0.65);
    if (astroProfile.yogiNum === res.single) yogiBonus = 18;
    if (astroProfile.mdNum === res.single) dashaBonus = 10;
    else if (astroProfile.bhNum === res.single) dashaBonus = 5;
  } else if (astroCheck?.tier === 'double_match') {
    astroScoreWeight = 22;
  }

  const nakBonus = nakMatch?.matchType === 'pada' ? 24 : nakMatch?.matchType === 'star' ? 10 : 0;
  const loShuBonus = ctx.missingSet.has(res.single) ? 12 : 0;
  const royalBonus = isRoyalCompound ? 14 : 3;
  let initBonus = 0;
  if (withInitialRes) {
    if (CAUTION_COMPOUNDS.has(withInitialRes.compound)) initBonus = -12;
    else if (withInitialRes.compat.score >= 80 && (!ctx.hasAstro || !ctx.astroAvoidSet.has(withInitialRes.single))) initBonus = 10;
  }
  const tie = deterministicTieScore(ctx.seedKey, name);

  return dobScore
    + astroScoreWeight
    + yogiBonus
    + dashaBonus
    + nakBonus
    + loShuBonus
    + royalBonus
    + initBonus
    + sameStartBonus
    + tie
    - (hasSpacePenalty ? 2 : 0);
}

function pickTopBalanced(sortedList, limit = 3) {
  if (sortedList.length <= limit) return sortedList;
  const picked = [];
  const usedSingles = new Set();
  for (const item of sortedList) {
    if (picked.length >= limit) break;
    if (!usedSingles.has(item.single)) {
      picked.push(item);
      usedSingles.add(item.single);
    }
  }
  if (picked.length < limit) {
    const pickedNames = new Set(picked.map((x) => x.name.toLowerCase()));
    for (const item of sortedList) {
      if (picked.length >= limit) break;
      if (!pickedNames.has(item.name.toLowerCase())) {
        picked.push(item);
        pickedNames.add(item.name.toLowerCase());
      }
    }
  }
  return picked;
}

/**
 * Generate ONLY meaningful, pronounceable spelling corrections & dignified prefix/suffix combos.
 * Strictly filters out Caution compounds, <80% DOB friction, and Horoscope Avoid numbers.
 */
export function generateMeaningfulSpellingFixes(rawName = '', dob = '', gender = 'male', system = 'chaldean', initial = '', astroProfile = null) {
  const trimmed = String(rawName || '').trim();
  if (!trimmed || trimmed.length < 2) return [];

  const normGender = gender === 'female' ? 'female' : gender === 'male' ? 'male' : 'all';
  const ctx = buildStrictTargetContext(dob, astroProfile, trimmed);
  const words = trimmed.split(/\s+/);
  const primary = words[0];
  const rest = words.slice(1).join(' ');
  const suffix = rest ? ` ${rest}` : '';
  const iniClean = String(initial || '').trim();

  const candidateList = [];
  const seen = new Set([trimmed.toLowerCase()]);

  const pushCand = (cand, noteEn, noteTa) => {
    const clean = cand.replace(/\s+/g, ' ').trim();
    if (!clean || seen.has(clean.toLowerCase())) return;
    const firstWord = clean.split(' ')[0];
    if (!isCleanPronounceableSpelling(firstWord)) return;
    seen.add(clean.toLowerCase());
    candidateList.push({ name: clean, meaningEn: noteEn, meaningTa: noteTa });
  };

  // 1. Clean Indian phonetic spelling swaps (single-word)
  const phoneticRules = [
    [/ee/i, 'i', 'Crisp phonetic vowel shift (ee → i)', 'சுத்தமான எழுத்து மாற்றம் (ee → i)'],
    [/ee/i, 'ea', 'Soft phonetic shift (ee → ea)', 'மென்மையான எழுத்து மாற்றம் (ee → ea)'],
    [/i/i, 'ee', 'Elongated phonetic vowel (i → ee)', 'ஒலி நீட்டிப்பு (i → ee)'],
    [/i/i, 'y', 'Stylish phonetic shift (i → y)', 'நவீன எழுத்து மாற்றம் (i → y)'],
    [/y/i, 'i', 'Classic phonetic shift (y → i)', 'மரபு எழுத்து மாற்றம் (y → i)'],
    [/aa/i, 'a', 'Streamlined vowel (aa → a)', 'எளிய எழுத்து மாற்றம் (aa → a)'],
    [/a(?!a)/i, 'aa', 'Vedic elongated vowel (a → aa)', 'தீர்க்க எழுத்து மாற்றம் (a → aa)'],
    [/oo/i, 'u', 'Crisp phonetic shift (oo → u)', 'சுத்தமான எழுத்து மாற்றம் (oo → u)'],
    [/u(?!u)/i, 'oo', 'Elongated phonetic shift (u → oo)', 'ஒலி நீட்டிப்பு (u → oo)'],
    [/th/i, 't', 'Crisp consonant shift (th → t)', 'மென்மையான எழுத்து மாற்றம் (th → t)'],
    [/t(?!h)/i, 'th', 'Classic Sanskrit phonetic (t → th)', 'சமஸ்கிருத ஒலிப்பு (t → th)'],
    [/dh/i, 'd', 'Streamlined consonant (dh → d)', 'எளிய எழுத்து மாற்றம் (dh → d)'],
    [/d(?!h)/i, 'dh', 'Vedic aspirated consonant (d → dh)', 'வேத ஒலிப்பு (d → dh)'],
    [/sh/i, 's', 'Clean phonetic shift (sh → s)', 'எளிய எழுத்து மாற்றம் (sh → s)'],
    [/v/i, 'w', 'Harmonic consonant shift (v → w)', 'ஒலி சமநிலை மாற்றம் (v → w)'],
    [/ph/i, 'f', 'Modern phonetic shift (ph → f)', 'நவீன ஒலிப்பு (ph → f)'],
    [/([lnrks])(?=[aeiou])/i, '$1$1', 'Harmonic consonant balance', 'சமநிலை மெய்யெழுத்து மாற்றம்'],
    [/([a-z])\1/i, '$1', 'Simplified double letter', 'இரட்டை எழுத்து சுருக்கம்'],
  ];

  for (const [re, rep, enNote, taNote] of phoneticRules) {
    if (re.test(primary)) {
      let nextWord = primary.replace(re, rep);
      if (primary[0] && primary[0] === primary[0].toUpperCase() && nextWord[0]) {
        nextWord = nextWord[0].toUpperCase() + nextWord.slice(1);
      }
      if (/([^lns])\1$/i.test(nextWord)) continue;
      pushCand(`${nextWord}${suffix}`, enNote, taNote);
    }
  }

  if (/[aiu]$/i.test(primary) && !/h$/i.test(primary)) {
    pushCand(`${primary}h${suffix}`, 'Graceful silent-H harmonic lift', 'அமைதியான H எழுத்து சமநிலை');
  }
  if (/a$/i.test(primary) && !/aa$/i.test(primary)) {
    pushCand(`${primary}a${suffix}`, 'Auspicious vowel extension', 'சுப உயிரெழுத்து நீட்டிப்பு');
  }

  // 2. Respectful Vedic Prefix & Second-Name Combos (strictly gender-matched!)
  const combos = [
    [`Sri ${trimmed}`, 'Auspicious Vedic prefix (preserves exact spelling)', 'சுப "ஸ்ரீ" முன்னொட்டு (அசல் பெயர் மாறாமல்)'],
    [`Sree ${trimmed}`, 'Lakshmi vibration prefix (preserves exact spelling)', 'சுப "ஸ்ரீ" முன்னொட்டு (அசல் பெயர் மாறாமல்)'],
    [`Sai ${trimmed}`, 'Spiritual Sai blessing prefix', 'ஆன்மீக "சாய்" முன்னொட்டு'],
    [`${trimmed} Sri`, 'Auspicious Sri harmonic suffix', 'சுப "ஸ்ரீ" பின்னொட்டு'],
    [`${trimmed} Sree`, 'Prosperous Sree harmonic suffix', 'வளமான "ஸ்ரீ" பின்னொட்டு'],
  ];
  if (normGender !== 'male') {
    combos.push(
      [`${trimmed} Devi`, 'Dignified classical female suffix', 'மங்களகரமான "தேவி" பின்னொட்டு'],
      [`${trimmed} Priya`, 'Graceful female harmonic suffix', 'இனிய "பிரியா" பின்னொட்டு'],
      [`${trimmed} Shree`, 'Abundance & grace suffix', 'செல்வ வள "ஸ்ரீ" பின்னொட்டு'],
    );
  }
  if (normGender !== 'female') {
    combos.push(
      [`${trimmed} Raj`, 'Royal leadership harmonic suffix', 'தலைமைப் பண்பு "ராஜ்" பின்னொட்டு'],
      [`${trimmed} Dev`, 'Divine masculine harmonic suffix', 'தெய்வீக "தேவ்" பின்னொட்டு'],
      [`${trimmed} Kumar`, 'Classic respectful suffix', 'மரபு "குமார்" பின்னொட்டு'],
    );
  }

  for (const [comboName, enNote, taNote] of combos) {
    if (trimmed.toLowerCase().includes(comboName.replace(trimmed, '').trim().toLowerCase())) continue;
    pushCand(comboName, enNote, taNote);
  }

  const strictEvaluated = [];
  const fallbackEvaluated = [];
  for (const item of candidateList) {
    const res = analyzeChaldeanText(item.name, dob, system);
    if (!isStrictlyAuspicious(res, ctx.dobInfo.valid)) continue;
    if (ctx.hasAstro && ctx.astroAvoidSet.has(res.single)) continue;

    const isRoyalCompound = AUSPICIOUS_COMPOUNDS.has(res.compound);
    const withInitialRes = iniClean ? analyzeChaldeanText(`${iniClean} ${item.name}`, dob, system) : null;
    const astroCheck = ctx.hasAstro ? evaluateNumberWithAstro(res.single, res.compat, astroProfile) : null;
    const nakMatch = ctx.hasAstro ? matchNameToNakshatraSyllables(item.name, astroProfile) : null;
    const fillsLoShu = ctx.missingSet.has(res.single);

    const record = {
      ...item,
      style: 'spelling',
      gender: normGender === 'all' ? 'unisex' : normGender,
      ...res,
      isRoyalCompound,
      withInitialRes,
      astroCheck,
      nakMatch,
      fillsLoShu,
      rankScore: computeCandidateRankScore({
        res,
        isRoyalCompound,
        withInitialRes,
        astroCheck,
        astroProfile,
        nakMatch,
        ctx,
        name: item.name,
        hasSpacePenalty: item.name.includes(' '),
      }),
    };

    if (!ctx.hasAstro || !ctx.strictAllowedSet || ctx.strictAllowedSet.size === 0 || ctx.strictAllowedSet.has(res.single)) {
      strictEvaluated.push(record);
    } else {
      fallbackEvaluated.push(record);
    }
  }

  const chosen = strictEvaluated.length > 0 ? strictEvaluated : fallbackEvaluated;
  return chosen.sort((a, b) => b.rankScore - a.rankScore).slice(0, 12);
}

/**
 * Master 5-Category Auspicious Name Recommendation Engine.
 * Strictly follows Gender, DOB (Birth # + Life Path # + Lo Shu missing digits),
 * and D1 Horoscope (Strict Double-Match planets, exact astroScore, Yogi, Running Dasha,
 * and Janma Nakshatra Pada syllables) so every native gets genuinely personalized suggestions.
 */
export function getMultiStyleNameRecommendations({
  baseName = '',
  dob = '',
  system = 'chaldean',
  style = 'all',
  gender = 'male',
  matchStartLetter = false,
  initial = '',
  astroProfile = null,
}) {
  const normGender = gender === 'female' ? 'female' : gender === 'male' ? 'male' : 'all';
  const cleanBase = String(baseName || '').trim();
  const baseFirstWord = cleanBase.split(/\s+/)[0]?.toLowerCase() || '';
  const baseFirstChar = cleanBase.match(/[A-Za-z]/)?.[0]?.toUpperCase() || '';
  const iniClean = String(initial || '').trim();
  const ctx = buildStrictTargetContext(dob, astroProfile, cleanBase);

  // 1. Meaningful Spelling Fixes (strictly gender-matched + DOB & Horoscope filtered)
  const spellingFixes = cleanBase
    ? generateMeaningfulSpellingFixes(cleanBase, dob, normGender, system, iniClean, astroProfile)
    : [];

  // 2. Curated Multi-Style Bank (Tamil, Sanskrit, Stylish, English)
  const evaluatePool = (styleFilter) => {
    const strictMatches = [];
    const broaderMatches = [];

    for (const item of MULTI_STYLE_NAME_BANK) {
      if (styleFilter !== 'all' && item.style !== styleFilter) continue;
      if (normGender !== 'all' && item.gender !== normGender) continue;
      if (cleanBase && (item.name.toLowerCase() === cleanBase.toLowerCase() || (baseFirstWord && item.name.toLowerCase() === baseFirstWord))) continue;
      if (matchStartLetter && baseFirstChar && !item.name.toUpperCase().startsWith(baseFirstChar)) continue;

      const res = analyzeChaldeanText(item.name, dob, system);
      if (!isStrictlyAuspicious(res, ctx.dobInfo.valid)) continue;
      if (ctx.hasAstro && ctx.astroAvoidSet.has(res.single)) continue;

      const isRoyalCompound = AUSPICIOUS_COMPOUNDS.has(res.compound);
      const sameStartBonus = baseFirstChar && item.name.toUpperCase().startsWith(baseFirstChar) ? 6 : 0;
      const withInitialRes = iniClean ? analyzeChaldeanText(`${iniClean} ${item.name}`, dob, system) : null;
      const astroCheck = ctx.hasAstro ? evaluateNumberWithAstro(res.single, res.compat, astroProfile) : null;
      const nakMatch = ctx.hasAstro ? matchNameToNakshatraSyllables(item.name, astroProfile) : null;
      const fillsLoShu = ctx.missingSet.has(res.single);

      const record = {
        ...item,
        ...res,
        isRoyalCompound,
        withInitialRes,
        astroCheck,
        nakMatch,
        fillsLoShu,
        rankScore: computeCandidateRankScore({
          res,
          isRoyalCompound,
          withInitialRes,
          astroCheck,
          astroProfile,
          nakMatch,
          ctx,
          sameStartBonus,
          name: item.name,
        }),
      };

      if (ctx.hasAstro) {
        // Strict Horoscope Gate: MUST be in strictTargetNums (Double-Match power/supportive planets)
        if (!ctx.strictAllowedSet || ctx.strictAllowedSet.size === 0 || ctx.strictAllowedSet.has(res.single)) {
          strictMatches.push(record);
        } else {
          broaderMatches.push(record);
        }
      } else if (ctx.dobInfo.valid && ctx.dual96Set.size >= 2) {
        // Strict DOB Dual-Harmony Gate: strongly prioritize 96% dual-friendly numbers
        if (ctx.dual96Set.has(res.single)) {
          strictMatches.push(record);
        } else {
          broaderMatches.push(record);
        }
      } else {
        strictMatches.push(record);
      }
    }

    strictMatches.sort((a, b) => b.rankScore - a.rankScore);
    broaderMatches.sort((a, b) => b.rankScore - a.rankScore);

    if (ctx.hasAstro) {
      return strictMatches.length > 0 ? strictMatches : broaderMatches;
    }
    if (strictMatches.length >= 3) {
      return strictMatches;
    }
    return [...strictMatches, ...broaderMatches];
  };

  const tamilList = evaluatePool('tamil');
  const sanskritList = evaluatePool('sanskrit');
  const stylishList = evaluatePool('stylish');
  const englishList = evaluatePool('english');

  const counts = {
    spelling: spellingFixes.length,
    tamil: tamilList.length,
    sanskrit: sanskritList.length,
    stylish: stylishList.length,
    english: englishList.length,
  };

  const pickedAll = [
    ...spellingFixes.slice(0, 3),
    ...pickTopBalanced(tamilList, 3),
    ...pickTopBalanced(sanskritList, 3),
    ...pickTopBalanced(stylishList, 3),
    ...pickTopBalanced(englishList, 3),
  ];
  const seenAll = new Set();
  const allBestItems = pickedAll.filter((it) => {
    const k = it.name.toLowerCase();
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

  const activeCriteria = {
    gender: normGender,
    dobValid: ctx.dobInfo.valid,
    birthNum: ctx.dobInfo.birthNum || null,
    lifePathNum: ctx.dobInfo.lifePathNum || null,
    hasAstro: ctx.hasAstro,
    lagnaEn: ctx.hasAstro ? astroProfile.lagnaEn : '',
    lagnaTa: ctx.hasAstro ? astroProfile.lagnaTa : '',
    yogiNum: ctx.hasAstro ? astroProfile.yogiNum : null,
    yogiEn: ctx.hasAstro ? astroProfile.yogiEn : '',
    yogiTa: ctx.hasAstro ? astroProfile.yogiTa : '',
    nakshatraEn: ctx.hasAstro ? astroProfile.nakshatraEn : '',
    nakshatraTa: ctx.hasAstro ? astroProfile.nakshatraTa : '',
    padaSyllableEn: ctx.hasAstro ? astroProfile.padaSyllableEn : '',
    padaSyllableTa: ctx.hasAstro ? astroProfile.padaSyllableTa : '',
    targetNums: ctx.strictTargetNums,
    missingRemedyNums: ctx.missingRemedyNums,
  };

  return {
    items,
    counts: { ...counts, all: allBestItems.length },
    totalPoolCount: counts.spelling + counts.tamil + counts.sanskrit + counts.stylish + counts.english,
    baseFirstChar,
    activeCriteria,
  };
}
