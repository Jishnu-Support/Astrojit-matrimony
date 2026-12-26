/**
 * Astrojit Vastu Shastram & Tamil Mana Adi Shastram (Manaiyadi + Aayadi Ganitham) Engine
 * Authentic South Indian / Tamil Vastu & Shilpa Shastra calculations.
 */
import { RASHIS, NAKSHATRAS } from './thirukanithaEngine.js';
import { roundHalf, getPolyBounds, getPolyArea } from './vastuPolygonEngine.js';

export const VASTU_DIRECTIONS = [
  { id: 'NE', en: 'North-East (Eesanyam)', ta: 'வடகிழக்கு (ஈசான்யம்)', rulerEn: 'Jupiter / Water', rulerTa: 'குரு / நீர்' },
  { id: 'E',  en: 'East (Kizhakku)',       ta: 'கிழக்கு (இந்திரன்)',   rulerEn: 'Sun / Air',       rulerTa: 'சூரியன் / காற்று' },
  { id: 'SE', en: 'South-East (Agni)',     ta: 'தென்கிழக்கு (அக்னி)', rulerEn: 'Venus / Fire',    rulerTa: 'சுக்கிரன் / நெருப்பு' },
  { id: 'S',  en: 'South (Therku)',        ta: 'தெற்கு (எமன்)',       rulerEn: 'Mars / Earth',    rulerTa: 'செவ்வாய் / பூமி' },
  { id: 'SW', en: 'South-West (Nairuthi)', ta: 'தென்மேற்கு (நைருதி)', rulerEn: 'Rahu / Earth',    rulerTa: 'ராகு / பூமி' },
  { id: 'W',  en: 'West (Merku)',          ta: 'மேற்கு (வருணன்)',     rulerEn: 'Saturn / Space',  rulerTa: 'சனி / ஆகாயம்' },
  { id: 'NW', en: 'North-West (Vayu)',     ta: 'வடமேற்கு (வாயு)',     rulerEn: 'Moon / Air',      rulerTa: 'சந்திரன் / காற்று' },
  { id: 'N',  en: 'North (Vadakku)',       ta: 'வடக்கு (குபேரன்)',    rulerEn: 'Mercury / Water', rulerTa: 'புதன் / நீர்' },
  { id: 'C',  en: 'Center (Brahmasthanam)',ta: 'மையம் (பிரம்மஸ்தானம்)', rulerEn: 'Space (Akasha)', rulerTa: 'ஆகாயம் (திறந்தவெளி)' },
];

export const VASTU_ROOMS = [
  {
    id: 'entrance',
    en: 'Main Entrance (Thalaivasal)',
    ta: 'தலைவாசல் (முதன்மை நுழைவு)',
    best: ['NE', 'E', 'N'],
    good: ['NW', 'W'],
    avoid: ['SW', 'SE', 'S', 'C'],
    remedyEn: 'Keep threshold clean, place Swastik / Om or Mango-leaf Toranam, use bright warm lighting, and place brass Vastu pyramid above frame if facing SW/SE.',
    remedyTa: 'தலைவாசலை சுத்தமாக வைத்து மஞ்சள்/குங்குமம், மாவிலை தோரணம், நல்ல ஒளி மற்றும் தென்மேற்கு/தென்கிழக்கு எனில் பித்தளை வாஸ்து பிரமிட் வைக்கவும்.',
  },
  {
    id: 'puja',
    en: 'Puja / Prayer Room',
    ta: 'பூஜை அறை',
    best: ['NE', 'E', 'N'],
    good: ['W', 'C'],
    avoid: ['SW', 'SE', 'S', 'NW'],
    remedyEn: 'Face East or North while praying, keep idols away from bathroom walls, and light a daily ghee/sesame lamp.',
    remedyTa: 'கிழக்கு அல்லது வடக்கு நோக்கி வழிபடவும்; கழிப்பறை சுவரை ஒட்டி வைக்காமல் தினமும் நெய்/நல்லெண்ணெய் தீபம் ஏற்றவும்.',
  },
  {
    id: 'kitchen',
    en: 'Kitchen (Agni Moolai)',
    ta: 'சமையலறை (அக்னி மூலை)',
    best: ['SE'],
    good: ['NW', 'E'],
    avoid: ['NE', 'SW', 'N', 'C'],
    remedyEn: 'Cook facing East; keep gas stove and water sink separated; if kitchen is in NE/SW, place a red/orange mat or copper Swastik near stove.',
    remedyTa: 'கிழக்கு நோக்கி சமைக்கவும்; அடுப்பும் தண்ணீர் குழாயும் எதிரெதிரே இல்லாமல் வைக்கவும்; ஈசான்ய சமையலறைக்கு செம்பு சுவஸ்திக் வைக்கவும்.',
  },
  {
    id: 'master_bed',
    en: 'Master Bedroom (Kanni Moolai)',
    ta: 'முதன்மை படுக்கையறை (கன்னி மூலை)',
    best: ['SW'],
    good: ['S', 'W'],
    avoid: ['NE', 'SE', 'C'],
    remedyEn: 'Sleep with head towards South or East; avoid mirror directly facing the bed; use earthy/warm pastel tones.',
    remedyTa: 'தெற்கு அல்லது கிழக்கு தலை வைத்து உறங்கவும்; படுக்கைக்கு நேர் எதிரே கண்ணாடி வைக்காமல் மண் நிற வண்ணங்களைப் பயன்படுத்தவும்.',
  },
  {
    id: 'living',
    en: 'Living Hall / Drawing Room',
    ta: 'வரவேற்பறை (ஹால்)',
    best: ['N', 'E', 'NE', 'NW'],
    good: ['W', 'C'],
    avoid: ['SW', 'SE'],
    remedyEn: 'Keep NE corner light and clutter-free; place heavy sofas along South or West walls.',
    remedyTa: 'வடகிழக்குப் பகுதியை லேசாகவும் சுத்தமாகவும் வைத்து, கனமான சோபாக்களை தெற்கு அல்லது மேற்கு சுவரில் அமைக்கவும்.',
  },
  {
    id: 'children_bed',
    en: 'Children / Study / Guest Room',
    ta: 'குழந்தைகள் / படிப்பு / விருந்தினர் அறை',
    best: ['NW', 'W', 'E'],
    good: ['N', 'S'],
    avoid: ['SW', 'C'],
    remedyEn: 'Place study desk facing East or North; keep books neatly organized along West/South wall.',
    remedyTa: 'படிக்கும் மேசையை கிழக்கு அல்லது வடக்கு நோக்கி வைத்து, புத்தக அலமாரியை மேற்கு/தெற்கு சுவரில் அமைக்கவும்.',
  },
  {
    id: 'borewell',
    en: 'Borewell / Underground Water Sump',
    ta: 'ஆழ்துளை கிணறு / தரைக்கீழ் நீர்த்தொட்டி',
    best: ['NE', 'N', 'E'],
    good: ['NW'],
    avoid: ['SW', 'SE', 'S', 'W', 'C'],
    remedyEn: 'Underground water in SW/SE causes instability; keep NE water source active and place copper/lead strips around SW sump if relocation is not possible.',
    remedyTa: 'தென்மேற்கு/தென்கிழக்கில் கிணறு/சம்ப் தவிர்க்கவும்; மாற்ற முடியாவிட்டால் வடகிழக்கில் நீர் அமைப்பு மற்றும் செம்பு/வாஸ்து பரிகாரம் செய்யவும்.',
  },
  {
    id: 'overhead_tank',
    en: 'Overhead Water Tank',
    ta: 'மேல்நிலை நீர்த்தொட்டி',
    best: ['SW', 'W'],
    good: ['S', 'NW'],
    avoid: ['NE', 'E', 'N', 'C'],
    remedyEn: 'Keep heavy overhead loads in South-West or West; avoid placing tanks directly over NE or Brahmasthanam.',
    remedyTa: 'கனமான மேல்நிலைத் தொட்டியை தென்மேற்கு அல்லது மேற்கில் அமைக்கவும்; வடகிழக்கு மற்றும் மையத்தில் தவிர்க்கவும்.',
  },
  {
    id: 'toilet',
    en: 'Toilet / Septic Tank',
    ta: 'கழிப்பறை / செப்டிக் டேங்க்',
    best: ['NW', 'W'],
    good: ['S', 'SE'],
    avoid: ['NE', 'SW', 'E', 'N', 'C'],
    remedyEn: 'Keep toilet door closed, place a bowl of sea salt (replace weekly), ensure strong exhaust ventilation, and avoid NE septic pits.',
    remedyTa: 'கழிப்பறை கதவை எப்போதும் மூடி வைக்கவும்; ஒரு கிண்ணத்தில் கல் உப்பு வைத்து வாரம் ஒருமுறை மாற்றவும்; வடகிழக்கில் செப்டிக் டேங்க் தவிர்க்கவும்.',
  },
  {
    id: 'staircase',
    en: 'Staircase (Padi)',
    ta: 'மாடிப் படிக்கட்டு',
    best: ['SW', 'S', 'W'],
    good: ['NW', 'SE'],
    avoid: ['NE', 'C'],
    remedyEn: 'Staircase should rise clockwise with odd step count (15, 17, 19, 21); avoid puja or kitchen directly under stairs.',
    remedyTa: 'படிக்கட்டு வலதுபுறம் திரும்பி ஒற்றைப்படை எண்ணிக்கையில் (15, 17, 19, 21) இருக்க வேண்டும்; அடியில் பூஜை/சமையலறை தவிர்க்கவும்.',
  },
];

// Personal Vastu: Best House/Plot Facing Direction by Rasi (0=Aries .. 11=Pisces)
export const RASI_VASTU_FACING = [
  { rasi: 0,  best: ['E', 'N'],  avoid: ['S'],  colorEn: 'Warm Coral, Ivory & Gold',       colorTa: 'பவள சிவப்பு, தந்த வெள்ளை & தங்கம்' },
  { rasi: 1,  best: ['S', 'W'],  avoid: ['N'],  colorEn: 'Cream, Soft Green & White',      colorTa: 'கிரீம், இளம் பச்சை & வெள்ளை' },
  { rasi: 2,  best: ['W', 'N'],  avoid: ['E'],  colorEn: 'Mint Green, Lemon & Ivory',      colorTa: 'இளம் பச்சை, எலுமிச்சை & வெள்ளை' },
  { rasi: 3,  best: ['N', 'E'],  avoid: ['W'],  colorEn: 'Pearl White, Sky Blue & Cream',  colorTa: 'முத்து வெள்ளை, ஆகாய நீலம் & கிரீம்' },
  { rasi: 4,  best: ['E', 'N'],  avoid: ['W'],  colorEn: 'Golden Yellow, Peach & Cream',   colorTa: 'தங்க மஞ்சள், பீச் & கிரீம்' },
  { rasi: 5,  best: ['S', 'W'],  avoid: ['N'],  colorEn: 'Pastel Green, Beige & White',    colorTa: 'இளம் பச்சை, சந்தன நிறம் & வெள்ளை' },
  { rasi: 6,  best: ['W', 'N'],  avoid: ['E'],  colorEn: 'Off-White, Light Blue & Rose',   colorTa: 'வெள்ளை, இளம் நீலம் & ரோஸ்' },
  { rasi: 7,  best: ['N', 'E'],  avoid: ['S'],  colorEn: 'Warm Beige, Coral & Ivory',      colorTa: 'சந்தன நிறம், பவளம் & வெள்ளை' },
  { rasi: 8,  best: ['E', 'N'],  avoid: ['W'],  colorEn: 'Saffron, Light Yellow & Cream',  colorTa: 'மஞ்சள், காவி & கிரீம்' },
  { rasi: 9,  best: ['S', 'W'],  avoid: ['E'],  colorEn: 'Soft Grey, Sky Blue & Ivory',    colorTa: 'இளம் சாம்பல், நீலம் & வெள்ளை' },
  { rasi: 10, best: ['W', 'N'],  avoid: ['S'],  colorEn: 'Light Blue, Lavender & White',   colorTa: 'இளம் நீலம், லாவெண்டர் & வெள்ளை' },
  { rasi: 11, best: ['N', 'E'],  avoid: ['W'],  colorEn: 'Turmeric Yellow, Cream & Sea Green', colorTa: 'மஞ்சள், கிரீம் & இளம் பச்சை' },
];

// 8 Classical Tamil Vastu Purusha Waking Dates (வாஸ்து நாட்கள்)
export const TAMIL_VASTU_DAYS = [
  { dateEn: 'Chithirai 10', dateTa: 'சித்திரை 10', windowEn: 'Apr–May', windowTa: 'ஏப்–மே', timeEn: '07:54 AM – 08:30 AM', timeTa: 'காலை 07:54 – 08:30', noteEn: 'Ideal for Bhoomi Puja & Foundation Stone', noteTa: 'பூமி பூஜை & அடிக்கல் நாட்ட மிகவும் உகந்தது' },
  { dateEn: 'Vaikasi 21',   dateTa: 'வைகாசி 21',   windowEn: 'May–Jun', windowTa: 'மே–ஜூன்', timeEn: '09:30 AM – 10:06 AM', timeTa: 'காலை 09:30 – 10:06', noteEn: 'Auspicious for Vasakal (Main Door) Placement', noteTa: 'தலைவாசல் நிலை வைக்கச் சிறந்தது' },
  { dateEn: 'Aadi 11',      dateTa: 'ஆடி 11',      windowEn: 'Jul–Aug', windowTa: 'ஜூலை–ஆக', timeEn: '07:42 AM – 08:18 AM', timeTa: 'காலை 07:42 – 08:18', noteEn: 'Good for Well / Borewell & Compound Wall', noteTa: 'கிணறு / போர்வெல் & சுற்றுச்சுவர் அமைக்கலாம்' },
  { dateEn: 'Aavani 6',     dateTa: 'ஆவணி 6',     windowEn: 'Aug–Sep', windowTa: 'ஆக–செப்', timeEn: '08:18 AM – 08:54 AM', timeTa: 'காலை 08:18 – 08:54', noteEn: 'Best for New House Construction & Griha Pravesam', noteTa: 'புது மனை கட்ட & கிரகப்பிரவேசம் செய்யச் சிறந்தது' },
  { dateEn: 'Aippasi 11',   dateTa: 'ஐப்பசி 11',   windowEn: 'Oct–Nov', windowTa: 'அக்–நவ', timeEn: '08:48 AM – 09:24 AM', timeTa: 'காலை 08:48 – 09:24', noteEn: 'Auspicious for Roofing & Commercial Construction', noteTa: 'மேல்தளம் போட & வணிகக் கட்டிடம் கட்ட உகந்தது' },
  { dateEn: 'Karthigai 8',  dateTa: 'கார்த்திகை 8', windowEn: 'Nov–Dec', windowTa: 'நவ–டிச', timeEn: '10:00 AM – 10:36 AM', timeTa: 'காலை 10:00 – 10:36', noteEn: 'Highly Auspicious for Bhoomi Puja & Vasakal', noteTa: 'பூமி பூஜை & வாசக்கால் வைக்க மிகவும் சிறப்பு' },
  { dateEn: 'Thai 12',      dateTa: 'தை 12',       windowEn: 'Jan–Feb', windowTa: 'ஜன–பிப்', timeEn: '09:12 AM – 09:48 AM', timeTa: 'காலை 09:12 – 09:48', noteEn: 'Uttarayana Peak — Best for All Vastu Works', noteTa: 'உத்தராயண புண்ணிய காலம் — அனைத்து வாஸ்து பணிகளுக்கும் உத்தமம்' },
  { dateEn: 'Masi 22',      dateTa: 'மாசி 22',     windowEn: 'Feb–Mar', windowTa: 'பிப்–மார்', timeEn: '09:30 AM – 10:06 AM', timeTa: 'காலை 09:30 – 10:06', noteEn: 'Excellent for Griha Pravesam & House Expansion', noteTa: 'கிரகப்பிரவேசம் & வீடு விரிவாக்கத்திற்குச் சிறந்தது' },
];

export function evaluateVastuAudit(facingDir = 'E', roomPlacements = {}, rasiIdx = null) {
  let totalScore = 0;
  let maxScore = 0;
  const roomResults = VASTU_ROOMS.map((room) => {
    const placed = roomPlacements[room.id] || room.best[0];
    let status = 'acceptable';
    let pts = 7;
    if (room.best.includes(placed)) {
      status = 'best';
      pts = 10;
    } else if (room.good.includes(placed)) {
      status = 'good';
      pts = 7.5;
    } else {
      status = 'dosha';
      pts = 3;
    }
    totalScore += pts;
    maxScore += 10;
    return {
      ...room,
      placed,
      status,
      pts,
    };
  });

  const overallScore = Math.round((totalScore / maxScore) * 100);
  const verdictEn =
    overallScore >= 82
      ? 'Excellent Vastu Harmony (Uttama Griha)'
      : overallScore >= 65
      ? 'Good Vastu with Minor Corrections Needed'
      : 'Vastu Doshas Detected — Follow Non-Structural Remedies';
  const verdictTa =
    overallScore >= 82
      ? 'உத்தம வாஸ்து அமைப்பு (மிகச் சிறப்பு)'
      : overallScore >= 65
      ? 'நல்ல வாஸ்து அமைப்பு — சிறு பரிகாரங்கள் போதும்'
      : 'வாஸ்து தோஷங்கள் உள்ளன — தோஷ நிவர்த்தி பரிகாரங்கள் அவசியம்';

  const personalVastu =
    typeof rasiIdx === 'number' && rasiIdx >= 0 && rasiIdx < 12
      ? RASI_VASTU_FACING[rasiIdx]
      : null;

  const doshaCount = roomResults.filter((r) => r.status === 'dosha').length;
  const bestCount = roomResults.filter((r) => r.status === 'best').length;

  return {
    facingDir,
    overallScore,
    verdictEn,
    verdictTa,
    roomResults,
    doshaCount,
    bestCount,
    personalVastu,
  };
}

// ============================================================================
// TAMIL MANA ADI SHASTRAM (மனையடி சாஸ்திரம்) & AAYADI GANITHAM (ஆயாதி கணிதம்)
// ============================================================================

// Authentic Tamil Manaiyadi Measurement Table (in Feet: 6 to 60+)
export const MANAIYADI_TABLE = {
  4:  { good: false, en: 'Loss & Instability', ta: 'தரித்திரம் & நிலைத்தன்மையின்மை' },
  5:  { good: false, en: 'Financial Drain', ta: 'பொருள் நஷ்டம்' },
  6:  { good: true,  en: 'Prosperity, Wealth & Family Growth', ta: 'தன விருத்தி, ஐஸ்வர்யம் & குடும்ப வளர்ச்சி' },
  7:  { good: false, en: 'Poverty & Struggles', ta: 'வறுமை & தடைகள்' },
  8:  { good: true,  en: 'All-Round Success & Abundance', ta: 'சகல சௌபாக்கியம் & செல்வ வளம்' },
  9:  { good: false, en: 'Mental Stress & Obstacles', ta: 'மனக்கவலை & இடையூறுகள்' },
  10: { good: true,  en: 'Peace, Food Abundance & Happiness', ta: 'அன்னதானம், அமைதி & மகிழ்ச்சி' },
  11: { good: true,  en: 'Good Health, Harmony & Comfort', ta: 'நல்ல ஆரோக்கியம், ஒற்றுமை & சுகம்' },
  12: { good: false, en: 'Loss of Wealth & Disputes', ta: 'பொருள் விரயம் & வாக்குவாதம்' },
  13: { good: false, en: 'Fear & Unexpected Trouble', ta: 'பயம் & எதிர்பாராத சிக்கல்' },
  14: { good: false, en: 'Worry & Expenses', ta: 'கவலை & அதிக செலவு' },
  15: { good: false, en: 'Health & Financial Pressure', ta: 'உடல்நலக் குறைவு & நிதி அழுத்தம்' },
  16: { good: true,  en: 'Mahalakshmi Grace & Steady Income', ta: 'மகாலட்சுமி கடாட்சம் & நிலையான வருமானம்' },
  17: { good: true,  en: 'Royal Status, Fame & Leadership', ta: 'ராஜயோகம், புகழ் & உயர்ந்த அந்தஸ்து' },
  18: { good: false, en: 'Loss of Harmony & Expenses', ta: 'ஒற்றுமை குறைவு & விரயம்' },
  19: { good: false, en: 'Unnecessary Debts & Struggles', ta: 'கடன் சுமை & அலைச்சல்' },
  20: { good: true,  en: 'Continuous Growth, Peace & Fortune', ta: 'தொடர் வளர்ச்சி, அமைதி & அதிர்ஷ்டம்' },
  21: { good: true,  en: 'Good Fortune, Progeny & Auspiciousness', ta: 'புத்திர பாக்கியம், சுப காரியம் & வளம்' },
  22: { good: true,  en: 'Victory over Obstacles & Wealth', ta: 'வெற்றி, செல்வம் & எதிரிகள் விலகல்' },
  23: { good: false, en: 'Delays & Restlessness', ta: 'தாமதம் & மன அமைதியின்மை' },
  24: { good: false, en: 'Frequent Expenditures', ta: 'அடிக்கடி செலவுகள் ஏற்படும்' },
  25: { good: false, en: 'Family Disagreements', ta: 'குடும்பத்தில் கருத்து வேறுபாடு' },
  26: { good: true,  en: 'Kubera Wealth, Land & Vehicles', ta: 'குபேர செல்வம், பூமி & வாகன யோகம்' },
  27: { good: true,  en: 'Highest Auspiciousness & Longevity', ta: 'மிக உயர்ந்த சுப பலன் & நீண்ட ஆயுள்' },
  28: { good: true,  en: 'Divine Blessings & Spiritual Peace', ta: 'தெய்வ அருள், ஆன்மீக அமைதி & வளம்' },
  29: { good: true,  en: 'Wealth, Joy & Good Reputation', ta: 'செல்வ வளம், மகிழ்ச்சி & நற்பெயர்' },
  30: { good: true,  en: 'Lakshmi Kataksham & Permanent Stability', ta: 'லட்சுமி கடாட்சம் & நிலையான வாழ்க்கை' },
  31: { good: true,  en: 'Business & Career Expansion', ta: 'தொழில் வளர்ச்சி & முன்னேற்றம்' },
  32: { good: true,  en: 'Abundant Prosperity & Wisdom', ta: 'அபரிமிதமான செல்வம் & அறிவு வளர்ச்சி' },
  33: { good: true,  en: 'Respect, Comfort & Family Unity', ta: 'மரியாதை, சுகம் & குடும்ப ஒற்றுமை' },
  34: { good: false, en: 'Relocation / Instability', ta: 'இடமாற்றம் / நிலைத்தன்மை குறைவு' },
  35: { good: true,  en: 'Wealth Accumulation & Peace', ta: 'பொருள் சேர்க்கை & நிம்மதி' },
  36: { good: true,  en: 'King-like Comfort & Grandeur', ta: 'ராஜ வாழ்க்கை, சுகம் & உயர்வு' },
  37: { good: true,  en: 'Good Income & Children’s Success', ta: 'நல்ல வருமானம் & பிள்ளைகளின் முன்னேற்றம்' },
  38: { good: false, en: 'Unexpected Losses', ta: 'எதிர்பாராத நஷ்டம்' },
  39: { good: true,  en: 'Happiness, Vehicles & Luxury', ta: 'மகிழ்ச்சி, வாகனம் & வசதிகள்' },
  40: { good: true,  en: 'Great Prosperity & Social Standing', ta: 'பெரும் செல்வம் & சமூக உயர்வு' },
  41: { good: true,  en: 'Steady Growth & Good Health', ta: 'நிலையான வளர்ச்சி & ஆரோக்கியம்' },
  42: { good: true,  en: 'Auspicious Events & Wealth', ta: 'சுப நிகழ்ச்சிகள் & தன விருத்தி' },
  43: { good: false, en: 'Mental Tension & Delays', ta: 'மன அழுத்தம் & தாமதம்' },
  44: { good: false, en: 'Avoid — Health / Financial Drain', ta: 'தவிர்க்கவும் — உடல்நல/நிதி விரயம்' },
  45: { good: true,  en: 'Lakshmi Blessings & Progeny Joy', ta: 'லட்சுமி அருள் & புத்திர மகிழ்ச்சி' },
  46: { good: false, en: 'Excess Expenses', ta: 'அதிக விரயம்' },
  47: { good: false, en: 'Unsteady Progress', ta: 'நிலையற்ற முன்னேற்றம்' },
  48: { good: false, en: 'Avoid — Fire/Dispute Risk', ta: 'தவிர்க்கவும் — சச்சரவு/தீ எச்சரிக்கை' },
  49: { good: true,  en: 'Kubera Fortune & Family Pride', ta: 'குபேர யோகம் & குடும்பப் பெருமை' },
  50: { good: true,  en: 'Abundant Grains, Wealth & Peace', ta: 'தான்ய விருத்தி, செல்வம் & அமைதி' },
  51: { good: false, en: 'Avoid — Legal / Dispute Stress', ta: 'தவிர்க்கவும் — வழக்கு/தகராறு எச்சரிக்கை' },
  52: { good: true,  en: 'High Prosperity & Fame', ta: 'உயர்ந்த செல்வம் & புகழ்' },
  53: { good: false, en: 'Frequent Worries', ta: 'அடிக்கடி கவலைகள்' },
  54: { good: false, en: 'Financial Pressure', ta: 'நிதி நெருக்கடி' },
  55: { good: true,  en: 'All-Round Success & Comfort', ta: 'சகல வெற்றி & வசதி வாய்ப்புகள்' },
  56: { good: true,  en: 'Good Progeny & Steady Wealth', ta: 'நல்ல சந்ததி & நிலையான செல்வம்' },
  57: { good: false, en: 'Health / Stress Caution', ta: 'ஆரோக்கிய/மன அழுத்த எச்சரிக்கை' },
  58: { good: false, en: 'Loss of Peace', ta: 'நிம்மதி குறைவு' },
  59: { good: true,  en: 'Prosperity & Happy Family Life', ta: 'வளம் & மகிழ்ச்சியான குடும்ப வாழ்வு' },
  60: { good: true,  en: 'Supreme Auspiciousness & Longevity', ta: 'சிறந்த ஐஸ்வர்யம் & நீண்ட ஆயுள்' },
};

export function getManaiyadiPalan(feetVal) {
  const ft = Math.round(Number(feetVal) || 0);
  if (ft <= 0) return { feet: 0, good: false, en: 'Enter valid feet', ta: 'சரியான அடி அளவை உள்ளிடவும்' };
  if (MANAIYADI_TABLE[ft]) return { feet: ft, ...MANAIYADI_TABLE[ft] };
  // Above 60 ft: classical Tamil rule reduces modulo 30 or 16 cyclic pattern (preferring even auspicious remainders)
  const mod = ((ft - 1) % 30) + 1;
  const ref = MANAIYADI_TABLE[mod] || { good: ft % 2 === 0, en: 'Evaluate via Aayadi Ganitham', ta: 'ஆயாதி கணிதம் மூலம் உறுதி செய்க' };
  return { feet: ft, ...ref };
}

const YONI_LIST = [
  { num: 1, en: 'Dhwaja (Flag) — East — Uttama',     ta: 'துவஜ யோனி (கொடி) — கிழக்கு — உத்தமம்',   good: true },
  { num: 2, en: 'Dhooma (Smoke) — SE — Avoid',       ta: 'தூம யோனி (புகை) — தென்கிழக்கு — தவிர்க்க', good: false },
  { num: 3, en: 'Simha (Lion) — South — Uttama',     ta: 'சிம்ம யோனி (சிங்கம்) — தெற்கு — உத்தமம்',  good: true },
  { num: 4, en: 'Shwana (Dog) — SW — Avoid',         ta: 'சுவான யோனி (நாய்) — தென்மேற்கு — தவிர்க்க', good: false },
  { num: 5, en: 'Vrishabha (Bull) — West — Uttama',  ta: 'விருஷப யோனி (எருது) — மேற்கு — உத்தமம்',   good: true },
  { num: 6, en: 'Khara (Donkey) — NW — Avoid',       ta: 'கர யோனி (கழுதை) — வடமேற்கு — தவிர்க்க',    good: false },
  { num: 7, en: 'Gaja (Elephant) — North — Uttama',  ta: 'கஜ யோனி (யானை) — வடக்கு — உத்தமம்',       good: true },
  { num: 8, en: 'Kaka (Crow) — NE — Avoid',          ta: 'காக யோனி (காகம்) — வடகிழக்கு — தவிர்க்க',   good: false },
];

const VARA_LIST = [
  { num: 1, en: 'Sunday (Sun) — Avoid',        ta: 'ஞாயிறு — தவிர்க்க',    good: false },
  { num: 2, en: 'Monday (Moon) — Auspicious',  ta: 'திங்கள் — சுபம்',      good: true },
  { num: 3, en: 'Tuesday (Mars) — Avoid',      ta: 'செவ்வாய் — தவிர்க்க',  good: false },
  { num: 4, en: 'Wednesday (Mercury) — Best',  ta: 'புதன் — உத்தமம்',      good: true },
  { num: 5, en: 'Thursday (Jupiter) — Best',   ta: 'வியாழன் — உத்தமம்',    good: true },
  { num: 6, en: 'Friday (Venus) — Best',       ta: 'வெள்ளி — உத்தமம்',     good: true },
  { num: 7, en: 'Saturday (Saturn) — Avoid',   ta: 'சனி — தவிர்க்க',       good: false },
];

const AMSAM_LIST = [
  { num: 1, en: 'Taskara (Loss) — Avoid',       ta: 'தஸ்கர அம்சம் — தவிர்க்க', good: false },
  { num: 2, en: 'Bhukti (Enjoyment) — Good',    ta: 'புக்தி அம்சம் — சுபம்',    good: true },
  { num: 3, en: 'Shakti (Strength) — Best',     ta: 'சக்தி அம்சம் — உத்தமம்',  good: true },
  { num: 4, en: 'Dhanya (Wealth) — Best',       ta: 'தான்ய அம்சம் — உத்தமம்',   good: true },
  { num: 5, en: 'Nripa (Royal) — Best',         ta: 'நிருப அம்சம் — உத்தமம்',  good: true },
  { num: 6, en: 'Kliba (Weak) — Avoid',         ta: 'க்லீப அம்சம் — தவிர்க்க', good: false },
  { num: 7, en: 'Bheeti (Fear) — Avoid',        ta: 'பீதி அம்சம் — தவிர்க்க',  good: false },
  { num: 8, en: 'Daridra (Drain) — Avoid',      ta: 'தரித்திரம் — தவிர்க்க',   good: false },
  { num: 9, en: 'Preeti (Joy & Love) — Best',   ta: 'ப்ரீதி அம்சம் — உத்தமம்', good: true },
];

const VAMSAM_LIST = [
  { num: 1, en: 'Brahmana (Wisdom & Peace)',      ta: 'பிராமண வம்சம் (அறிவு & அமைதி)',   good: true },
  { num: 2, en: 'Kshatriya (Power & Protection)', ta: 'சத்திரிய வம்சம் (பலம் & பாதுகாப்பு)', good: true },
  { num: 3, en: 'Vaishya (Wealth & Trade)',       ta: 'வைசிய வம்சம் (செல்வம் & வணிகம்)', good: true },
  { num: 4, en: 'Shudra (Service — Moderate)',    ta: 'சூத்திர வம்சம் (மிதமானது)',        good: false },
];

const NITHYA_YOGAS = [
  { en: 'Vishkumbha', ta: 'விஷ்கம்பம்', good: false },
  { en: 'Preeti',     ta: 'ப்ரீதி',     good: true },
  { en: 'Ayushman',   ta: 'ஆயுஷ்மான்',  good: true },
  { en: 'Saubhagya',  ta: 'சௌபாக்கியம்', good: true },
  { en: 'Shobhana',   ta: 'சோபனம்',     good: true },
  { en: 'Atiganda',   ta: 'அதிகண்டம்',  good: false },
  { en: 'Sukarma',    ta: 'சுகர்மா',    good: true },
  { en: 'Dhriti',     ta: 'திருதி',     good: true },
  { en: 'Shoola',     ta: 'சூலம்',      good: false },
  { en: 'Ganda',      ta: 'கண்டம்',     good: false },
  { en: 'Vriddhi',    ta: 'விருத்தி',   good: true },
  { en: 'Dhruva',     ta: 'துருவம்',    good: true },
  { en: 'Vyaghata',   ta: 'வியாகாதம்',  good: false },
  { en: 'Harshana',   ta: 'ஹர்ஷணம்',    good: true },
  { en: 'Vajra',      ta: 'வஜ்ரம்',     good: false },
  { en: 'Siddhi',     ta: 'சித்தி',     good: true },
  { en: 'Vyatipata',  ta: 'வியதீபாதம்', good: false },
  { en: 'Variyan',    ta: 'வரியான்',    good: true },
  { en: 'Parigha',    ta: 'பரிகம்',     good: false },
  { en: 'Shiva',      ta: 'சிவம்',      good: true },
  { en: 'Siddha',     ta: 'சித்தம்',    good: true },
  { en: 'Sadhya',     ta: 'சாத்தியம்',  good: true },
  { en: 'Shubha',     ta: 'சுபம்',      good: true },
  { en: 'Shukla',     ta: 'சுக்லம்',    good: true },
  { en: 'Brahma',     ta: 'பிரம்மம்',   good: true },
  { en: 'Indra',      ta: 'இந்திரம்',   good: true },
  { en: 'Vaidhriti',  ta: 'வைதிருதி',   good: false },
];

const KARANA_LIST = [
  { en: 'Bava',       ta: 'பவம்',       good: true },
  { en: 'Balava',     ta: 'பாலவம்',     good: true },
  { en: 'Kaulava',    ta: 'கௌலவம்',     good: true },
  { en: 'Taitila',    ta: 'தைதுலம்',    good: true },
  { en: 'Gara',       ta: 'கரஜம்',      good: true },
  { en: 'Vanija',     ta: 'வணிஜம்',     good: true },
  { en: 'Vishti (Bhadra)', ta: 'பத்திரை (விஷ்டி)', good: false },
  { en: 'Shakuni',    ta: 'சகுனி',      good: false },
  { en: 'Chatushpada',ta: 'சதுஷ்பாதம்', good: false },
  { en: 'Naga',       ta: 'நாகவம்',     good: false },
  { en: 'Kimstughna', ta: 'கிம்ஸ்துக்னம்', good: true },
];

const PANCHABHOOTA_LIST = [
  { num: 1, en: 'Prithvi (Earth) — Stability',     ta: 'பிருத்வி (பூமி) — நிலைத்தன்மை', good: true },
  { num: 2, en: 'Apas (Water) — Prosperity',       ta: 'அப்பு (நீர்) — வளம் & அமைதி',    good: true },
  { num: 3, en: 'Agni (Fire) — Heat / Caution',    ta: 'தேயு (நெருப்பு) — எச்சரிக்கை',  good: false },
  { num: 4, en: 'Vayu (Air) — Movement / Unsteady',ta: 'வாயு (காற்று) — அலைச்சல்',       good: false },
  { num: 5, en: 'Akasha (Ether) — Expansion',      ta: 'ஆகாயம் (வெளி) — விரிவாக்கம்',    good: true },
];

const GRAHA_LIST = [
  { num: 1, en: 'Sun (Surya) — Authority',        ta: 'சூரியன் — அதிகாரம் (மிதமானது)', good: false },
  { num: 2, en: 'Moon (Chandra) — Peace',         ta: 'சந்திரன் — அமைதி & சுபம்',      good: true },
  { num: 3, en: 'Mars (Chevvai) — Caution',       ta: 'செவ்வாய் — எச்சரிக்கை',         good: false },
  { num: 4, en: 'Mercury (Budha) — Wisdom',       ta: 'புதன் — அறிவு & வணிக வளர்ச்சி', good: true },
  { num: 5, en: 'Jupiter (Guru) — Supreme Bliss', ta: 'குரு — மிக உயர்ந்த சுப பலன்',   good: true },
  { num: 6, en: 'Venus (Shukra) — Luxury & Joy',  ta: 'சுக்கிரன் — ஐஸ்வர்யம் & சுகம்', good: true },
  { num: 7, en: 'Saturn (Sani) — Delay',          ta: 'சனி — தாமதம் (தவிர்க்க)',       good: false },
  { num: 8, en: 'Rahu — Sudden Changes',          ta: 'ராகு — எதிர்பாராத மாற்றம்',     good: false },
  { num: 9, en: 'Ketu — Detachment',              ta: 'கேது — பற்றின்மை (தவிர்க்க)',   good: false },
];

const VAYASA_LIST = [
  { num: 1, en: 'Balya (Childhood) — Rising Growth', ta: 'பால்யம் (வளரும் பருவம்) — சுபம்',   good: true },
  { num: 2, en: 'Kaumara (Youth) — Vibrant Energy',  ta: 'கௌமாரம் (இளமைப் பருவம்) — உத்தமம்', good: true },
  { num: 3, en: 'Yauvana (Prime) — Peak Prosperity', ta: 'யௌவனம் (முழு வளர்ச்சி) — உத்தமம்',  good: true },
  { num: 4, en: 'Vriddha (Old Age) — Slowdown',      ta: 'விருத்தம் (முதுமை) — தவிர்க்க',     good: false },
  { num: 5, en: 'Marana (Decay) — Avoid',            ta: 'மரணம் (தேய்வு) — தவிர்க்க',         good: false },
];

const GARBHAM_LIST = [
  { num: 1, en: 'Garuda Manai (Eagle) — Wealth & Upliftment',   ta: 'கருட மனை — செல்வ விருத்தி & உயர்வு',      good: true },
  { num: 2, en: 'Pura Manai (Dove) — Peace & Harmony',          ta: 'புறா மனை — அமைதி & சுபிட்சம்',             good: true },
  { num: 3, en: 'Simha Manai (Lion) — Courage & Royal Status',  ta: 'சிம்ம மனை — வீரம், வெற்றி & அரச யோகம்',   good: true },
  { num: 4, en: 'Suvathuva Manai — Steady Gains & Auspicious',  ta: 'சுவத்துவ மனை — சுபகாரியம் & நிலையான லாபம்', good: true },
  { num: 5, en: 'Pasu Manai (Cow) — Progeny & Abundance',       ta: 'பசு மனை — புத்திர பாக்கியம் & ஐஸ்வர்யம்',  good: true },
  { num: 6, en: 'Kaka Manai (Crow) — Minor Obstacles',          ta: 'காக மனை — நடுத்தரம் / சிறு தடைகள்',        good: false },
  { num: 7, en: 'Yaanai Manai (Elephant) — Strength & Luxury',  ta: 'யானை மனை — வலிமை, மிகுந்த செல்வம் & சுகம்', good: true },
  { num: 8, en: 'Kazhuthai Manai (Donkey) — Drain / Avoid',     ta: 'கழுதை மனை — பலவீனம் (தவிர்க்க)',           good: false },
];

const NETHRAM_MAP = {
  2: {
    en: 'Ubaya Nethram (2 Eyes) — Uttama',
    ta: 'உபய நேத்திரம் (2 கண்கள்) — உத்தமம்',
    good: true,
    noteEn: 'Full 2-eye clarity — blesses health, vision, natural brilliance & longevity.',
    noteTa: 'இரு கண் பார்வை பலம் — ஆரோக்கியம், தெளிவு, ஒளி & நீண்ட ஆயுள் தரும்.',
  },
  1: {
    en: 'Eka Nethram (1 Eye) — Madhyama',
    ta: 'ஏக நேத்திரம் (1 கண்) — மத்திமம்',
    good: true,
    noteEn: 'Single-eye moderate clarity — acceptable when Aayam, Yoni & Garbham are auspicious.',
    noteTa: 'ஒரு கண் மத்திம பலன் — ஆயம், யோனி & கர்ப்பம் சுபமாக இருந்தால் ஏற்கலாம்.',
  },
  0: {
    en: 'Andham (0 Eyes) — Avoid',
    ta: 'அந்தம் (கண் பார்வையற்றது) — தவிர்க்க',
    good: false,
    noteEn: 'Blind Nethram — adjust Length or Breadth by ±1 ft for clear sight & wellness.',
    noteTa: 'நேத்திர பலம் இல்லை — நீளம் அல்லது அகலத்தை ±1 அடி மாற்றுவது சிறப்பு.',
  },
};

const PANCHAKAM_MAP = {
  1: { en: 'Mrityu Panchakam (Rem 1) — Avoid',     ta: 'மிருத்யு பஞ்சகம் (மீதி 1) — தவிர்க்க', good: false, noteEn: 'Obstacle & safety caution — tune Length/Breadth by ±1 ft to clear Panchaka Dosha.', noteTa: 'காரிய தடை / பாதுகாப்பு எச்சரிக்கை — ±1 அடி மாற்றி தோஷத்தை நீக்கவும்.' },
  2: { en: 'Agni Panchakam (Rem 2) — Avoid',       ta: 'அக்னி பஞ்சகம் (மீதி 2) — தவிர்க்க',    good: false, noteEn: 'Fire, heat & electrical caution — adjust dimension by ±1 ft for calm energy.', noteTa: 'நெருப்பு / வெப்ப / மின்சார எச்சரிக்கை — ±1 அடி மாற்றுவது நலம்.' },
  4: { en: 'Raja Panchakam (Rem 4) — Caution',     ta: 'ராஜ பஞ்சகம் (மீதி 4) — எச்சரிக்கை',    good: false, noteEn: 'Authority/legal friction risk — shift dimension by ±1 ft for smoother compliance.', noteTa: 'அரசு/வழக்கு/பொருள் விரய எச்சரிக்கை — ±1 அடி மாற்றலாம்.' },
  6: { en: 'Chora Panchakam (Rem 6) — Avoid',      ta: 'சோர பஞ்சகம் (மீதி 6) — தவிர்க்க',     good: false, noteEn: 'Theft & financial leakage risk — adjust Length/Breadth by ±1 ft.', noteTa: 'களவு / நிதி கசிவு எச்சரிக்கை — நீளம்/அகலத்தை ±1 அடி மாற்றவும்.' },
  8: { en: 'Roga Panchakam (Rem 8) — Avoid',       ta: 'ரோக பஞ்சகம் (மீதி 8) — தவிர்க்க',     good: false, noteEn: 'Health & chronic fatigue caution — tune dimension by ±1 ft for wellness.', noteTa: 'நோய் / உடல்நலக் குறைவு எச்சரிக்கை — ±1 அடி மாற்றுவது சிறப்பு.' },
};

const SUTRAM_LIST = [
  { num: 1, en: 'Bala Sutram (Rising Growth) — Uttama',   ta: 'பால சூத்திரம் — உத்தமம் (வளர்ச்சி)',    good: true },
  { num: 2, en: 'Kumara Sutram (Vibrant) — Good',         ta: 'குமர சூத்திரம் — நன்று (சுபிட்சம்)',     good: true },
  { num: 3, en: 'Arasa / Yauvana Sutram — Good',          ta: 'அரச / வாலிப சூத்திரம் — நன்று (புகழ்)', good: true },
  { num: 4, en: 'Vriddha Sutram (Slowdown) — Moderate',   ta: 'விருத்த சூத்திரம் — மத்திமம் (மந்தம்)', good: false },
  { num: 5, en: 'Marana Sutram (Decay) — Avoid',          ta: 'மரண சூத்திரம் — தவிர்க்க (தேய்வு)',     good: false },
];

const NAK_PRIMARY_RASI_IDX = [
  0, 0, 0, 1, 1, 2, 2, 3, 3,
  4, 4, 5, 5, 6, 6, 6, 7, 7,
  8, 8, 9, 9, 10, 10, 10, 11, 11,
];

/**
 * 20-Fold Classical Shilpa Porutham (இருபது சில்ப & ஆயாதி பொருத்தம்)
 * Includes Shodasa Aayadi (16) + Garbham, Netharam, Panchagam & Sutharam (Kuzhi-Ganitham)
 * Computed from Area = Length × Breadth (in sq. ft) and Kuzhi = Area / 9
 */
export function calculateManaiyadiAndAayadi({
  lengthFt = 30,
  lengthIn = 0,
  breadthFt = 20,
  breadthIn = 0,
  ownerNakIdx = 0,
  doors = 4,
  windows = 6,
  steps = 17,
} = {}) {
  const L = Math.max(1, Number(lengthFt) + (Number(lengthIn) || 0) / 12);
  const B = Math.max(1, Number(breadthFt) + (Number(breadthIn) || 0) / 12);
  const area = Math.round(L * B);
  const kuzhiExact = Number((area / 9).toFixed(2));
  const kuzhi = Math.max(1, Math.round(area / 9));

  const lengthPalan = getManaiyadiPalan(Math.round(L));
  const breadthPalan = getManaiyadiPalan(Math.round(B));

  // Classical Aayadi remainders (if remainder === 0, use divisor)
  const mod1 = (val, div) => {
    const r = val % div;
    return r === 0 ? div : r;
  };

  // 1. Aayam (Income) & 2. Vyayam (Expense)
  const aayam = mod1(area * 8, 12);
  const vyayam = mod1(area * 9, 10);
  const aayamGood = aayam > vyayam;
  const vyayamGood = vyayam <= 5 || aayam > vyayam;

  // 3. Yoni (Orientation)
  const yoniNum = mod1(area * 3, 8);
  const yoni = YONI_LIST[yoniNum - 1];

  // 4. Nakshatra & Owner Tara Balam
  const nakNum = mod1(area * 8, 27);
  const houseNakIdx = nakNum - 1;
  const taraCount = (((houseNakIdx - ownerNakIdx + 27) % 27) % 9) + 1;
  const goodTaras = new Set([2, 4, 6, 8, 9]);
  const nakGood = goodTaras.has(taraCount);

  // 5. Vara (Weekday)
  const varaNum = mod1(area * 9, 7);
  const vara = VARA_LIST[varaNum - 1];

  // 6. Tithi (Lunar Day)
  const tithiNum = mod1(area * 9, 30);
  const tithiGood = ![4, 8, 9, 14, 15, 19, 23, 24, 29, 30].includes(tithiNum);

  // 7. Amsam (Essence)
  const amsamNum = mod1(area * 4, 9);
  const amsam = AMSAM_LIST[amsamNum - 1];

  // 8. Ayul (Longevity)
  const ayul = mod1(area * 9, 120);
  const ayulGood = ayul >= 50;

  // 9. Rasi Porutham (House Rasi vs Owner Rasi)
  const houseRasiIdx = mod1(area * 8, 12) - 1;
  const ownerRasiIdx = NAK_PRIMARY_RASI_IDX[((ownerNakIdx % 27) + 27) % 27] ?? 0;
  const rasiDiff = ((houseRasiIdx - ownerRasiIdx + 12) % 12) + 1;
  const rasiGood = ![2, 6, 8, 12].includes(rasiDiff);

  // 10. Vamsam / Kulam (Lineage)
  const vamsamNum = mod1(area * 3, 4);
  const vamsam = VAMSAM_LIST[vamsamNum - 1];

  // 11. Yoga (Nithya Yoga)
  const yogaNum = mod1(area * 4, 27);
  const yoga = NITHYA_YOGAS[yogaNum - 1];

  // 12. Karana (Half-Tithi)
  const karanaNum = mod1(area * 5, 11);
  const karana = KARANA_LIST[karanaNum - 1];

  // 13. Panchabhoota (5 Elements)
  const bhootaNum = mod1(area * 5, 5);
  const bhoota = PANCHABHOOTA_LIST[bhootaNum - 1];

  // 14. Graha (Ruling Planet)
  const grahaNum = mod1(area * 5, 9);
  const graha = GRAHA_LIST[grahaNum - 1];

  // 15. Lagna / Drik (Ascendant Sign)
  const lagnaIdx = mod1(area * 6, 12) - 1;
  const lagnaGood = [1, 3, 4, 5, 6, 8, 10, 11].includes(lagnaIdx);

  // 16. Vayasa / Prayam (Age State of Building)
  const vayasaNum = mod1(area * 7, 5);
  const vayasa = VAYASA_LIST[vayasaNum - 1];

  // 17. Garbham / Garbaram (Kuzhi ÷ 8 — Core Fertility & Wealth Archetype)
  const garbhamNum = mod1(kuzhi, 8);
  const garbham = GARBHAM_LIST[garbhamNum - 1];

  // 18. Netharam / Netram (Building Sight / Eye Clarity from Vara + Nakshatra)
  const nethramNum = (varaNum + nakNum) % 3;
  const nethram = NETHRAM_MAP[nethramNum];

  // 19. Panchagam / Panchakam (5-Fold Dosha Check: (Tithi + Vara + Nakshatra + Lagna) mod 9)
  const panchakamRem = (tithiNum + varaNum + nakNum + (lagnaIdx + 1)) % 9;
  const panchakam = PANCHAKAM_MAP[panchakamRem] || {
    en: `Nis-Panchakam / Subha (Rem ${panchakamRem}) — Dosha-Free`,
    ta: `நிஷ்பஞ்சகம் / சுபம் (மீதி ${panchakamRem}) — தோஷமில்லை`,
    good: true,
    noteEn: 'Free from Mrityu, Agni, Raja, Chora & Roga Panchaka Doshas — highly auspicious.',
    noteTa: 'மிருத்யு, அக்னி, ராஜ, சோர, ரோக பஞ்சக தோஷம் இல்லை — மிகவும் உத்தமம்.',
  };

  // 20. Sutharam / Sutram (Kuzhi × 7 ÷ 5 — Structural Life-Thread)
  const sutramNum = mod1(kuzhi * 7, 5);
  const sutram = SUTRAM_LIST[sutramNum - 1];

  const aayadiItems = [
    {
      id: 'aayam',
      en: '1. Aayam (Income Flow)',
      ta: '1. ஆயம் (வரவு பலம்)',
      valEn: `Aayam #${aayam} / 12`,
      valTa: `ஆயம் எண் ${aayam} / 12`,
      good: aayamGood,
      noteEn: aayamGood ? `Income (${aayam}) exceeds Expense (${vyayam}) — builds steady wealth.` : `Income (${aayam}) is below/equal Expense (${vyayam}) — adjust by 1 ft.`,
      noteTa: aayamGood ? `வரவு (${aayam}) செலவை (${vyayam}) விட அதிகம் — செல்வம் சேரும்.` : `வரவு (${aayam}) செலவை விட குறைவு — 1 அடி மாற்றிப் பார்க்கவும்.`,
    },
    {
      id: 'vyayam',
      en: '2. Vyayam (Expense Control)',
      ta: '2. வ்யயம் (செலவு கட்டுப்பாடு)',
      valEn: `Vyayam #${vyayam} / 10`,
      valTa: `வ்யயம் எண் ${vyayam} / 10`,
      good: vyayamGood,
      noteEn: vyayamGood ? 'Controlled household expenses & savings retention.' : 'Higher expense remainder — tune Length/Breadth by 1 ft.',
      noteTa: vyayamGood ? 'வீட்டுச் செலவுகள் கட்டுக்குள் இருக்கும்; சேமிப்பு உயரும்.' : 'செலவு எண் அதிகம் — நீளம்/அகலத்தை 1 அடி மாற்றலாம்.',
    },
    {
      id: 'yoni',
      en: '3. Yoni (Direction & Orientation)',
      ta: '3. யோனி பொருத்தம் (திசை பலம்)',
      valEn: yoni.en,
      valTa: yoni.ta,
      good: yoni.good,
      noteEn: yoni.good ? 'Odd Yoni (Dhwaja/Simha/Vrishabha/Gaja) is highly auspicious.' : 'Even Yoni — adjust dimension by 1–2 ft to get Odd Yoni.',
      noteTa: yoni.good ? 'ஒற்றைப்படை யோனி மிகவும் உத்தமம்.' : 'இரட்டைப்படை யோனி — 1 அல்லது 2 அடி மாற்றுவது சிறந்தது.',
    },
    {
      id: 'nakshatra',
      en: '4. Nakshatra & Owner Tara Balam',
      ta: '4. நட்சத்திரம் & தாரா பலம்',
      valEn: `${NAKSHATRAS[houseNakIdx]?.en || '---'} (Tara ${taraCount})`,
      valTa: `${NAKSHATRAS[houseNakIdx]?.ta || '---'} (தாரை ${taraCount})`,
      good: nakGood,
      noteEn: nakGood ? 'Harmonious with Owner’s Janma Nakshatra (Sampat/Kshema/Sadhaka/Mitra).' : 'Mild Tara friction — consider adjusting area by ±1 ft.',
      noteTa: nakGood ? 'உரிமையாளரின் ஜன்ம நட்சத்திரத்திற்கு மிகச் சாதகம்.' : 'தாரா பலம் குறைவு — அளவை சற்று மாற்றி அமைக்கலாம்.',
    },
    {
      id: 'vara',
      en: '5. Vara (Weekday Harmony)',
      ta: '5. வாரப் பொருத்தம்',
      valEn: vara.en,
      valTa: vara.ta,
      good: vara.good,
      noteEn: vara.good ? 'Benefic planetary weekday — brings peace & grace.' : 'Malefic weekday — secondary factor.',
      noteTa: vara.good ? 'சுப கிரக வாரம் — அமைதியும் அருளும் தரும்.' : 'பாவ கிரக வாரம் — துணைப் பொருத்தம்.',
    },
    {
      id: 'tithi',
      en: '6. Tithi (Lunar Phase)',
      ta: '6. திதி பொருத்தம்',
      valEn: `Tithi #${tithiNum} / 30`,
      valTa: `திதி எண் ${tithiNum} / 30`,
      good: tithiGood,
      noteEn: tithiGood ? 'Auspicious Tithi — supports family prosperity.' : 'Rikta/Amavasya Tithi — prefer adjusting dimension.',
      noteTa: tithiGood ? 'சுப திதி — குடும்ப வளத்திற்குச் சாதகம்.' : 'ரிக்தை/அமாவாசை திதி — அளவு மாற்றலாம்.',
    },
    {
      id: 'amsam',
      en: '7. Amsam (Essence / Quality)',
      ta: '7. அம்சப் பொருத்தம்',
      valEn: amsam.en,
      valTa: amsam.ta,
      good: amsam.good,
      noteEn: amsam.good ? 'Auspicious Amsam — promotes joy, wealth & strength.' : 'Weak Amsam — check overall 20-fold score.',
      noteTa: amsam.good ? 'சுப அம்சம் — மகிழ்ச்சியும் செல்வமும் தரும்.' : 'பலவீன அம்சம் — மொத்த 20-பொருத்த மதிப்பெண்ணை பார்க்கவும்.',
    },
    {
      id: 'ayul',
      en: '8. Ayul (Structure Longevity)',
      ta: '8. ஆயுள் (மனை நிலைப்புத்தன்மை)',
      valEn: `${ayul} / 120 Years`,
      valTa: `${ayul} / 120 ஆண்டுகள்`,
      good: ayulGood,
      noteEn: ayulGood ? 'Strong generational longevity (50+ years).' : 'Shorter longevity cycle — prefer 50+ years.',
      noteTa: ayulGood ? 'நீண்ட தலைமுறை நிலைப்புத்தன்மை (50+ ஆண்டுகள்).' : 'குறைந்த ஆயுள் — 50+ வருமாறு அளவு அமைப்பது சிறப்பு.',
    },
    {
      id: 'rasi',
      en: '9. Rasi (House vs. Owner Moon Sign)',
      ta: '9. ராசிப் பொருத்தம் (மனை vs உரிமையாளர்)',
      valEn: `${RASHIS[houseRasiIdx]?.en || '---'} (${rasiDiff}H from Owner)`,
      valTa: `${RASHIS[houseRasiIdx]?.ta || '---'} (உரிமையாளருக்கு ${rasiDiff}-ம் ராசி)`,
      good: rasiGood,
      noteEn: rasiGood ? 'Auspicious Rasi alignment (avoids 6/8 & 2/12 conflict).' : '6/8 or 2/12 Rasi axis — adjust area slightly for smoother harmony.',
      noteTa: rasiGood ? '6/8 மற்றும் 2/12 தோஷம் இன்றி சுப ராசிப் பொருத்தம்.' : '6/8 அல்லது 2/12 ராசி — அளவை சற்று மாற்றுவது நலம்.',
    },
    {
      id: 'vamsam',
      en: '10. Vamsam / Kulam (Lineage)',
      ta: '10. வம்சம் / குலப் பொருத்தம்',
      valEn: vamsam.en,
      valTa: vamsam.ta,
      good: vamsam.good,
      noteEn: vamsam.good ? 'Supports generational status, dignity & family growth.' : 'Moderate lineage energy — pair with strong Aayam & Yoni.',
      noteTa: vamsam.good ? 'குடும்ப கௌரவம் மற்றும் தலைமுறை வளர்ச்சிக்குச் சாதகம்.' : 'மிதமான வம்ச பலம் — ஆயம் & யோனி நன்றாக இருந்தால் ஏற்கலாம்.',
    },
    {
      id: 'yoga',
      en: '11. Yoga (Nithya Yoga)',
      ta: '11. யோகப் பொருத்தம்',
      valEn: `${yoga.en} (#${yogaNum})`,
      valTa: `${yoga.ta} (எண் ${yogaNum})`,
      good: yoga.good,
      noteEn: yoga.good ? 'Auspicious Nithya Yoga — brings smooth construction & peace.' : 'Inauspicious Yoga — secondary check, adjust if possible.',
      noteTa: yoga.good ? 'சுப நித்ய யோகம் — தடையற்ற கட்டிட வளர்ச்சி தரும்.' : 'அசுப யோகம் — முடிந்தால் 1 அடி மாற்றிப் பார்க்கவும்.',
    },
    {
      id: 'karana',
      en: '12. Karana (Action & Execution)',
      ta: '12. கரணப் பொருத்தம்',
      valEn: karana.en,
      valTa: karana.ta,
      good: karana.good,
      noteEn: karana.good ? 'Movable auspicious Karana — ensures timely project completion.' : 'Vishti/Fixed Karana — avoid if other key checks are weak.',
      noteTa: karana.good ? 'சுப கரணம் — கட்டிடப் பணிகள் விரைவாக நிறைவேறும்.' : 'பத்திரை/ஸ்திர கரணம் — பிற பொருத்தங்களைச் சரிபார்க்கவும்.',
    },
    {
      id: 'panchabhoota',
      en: '13. Panchabhoota (5 Elements)',
      ta: '13. பஞ்சபூதப் பொருத்தம்',
      valEn: bhoota.en,
      valTa: bhoota.ta,
      good: bhoota.good,
      noteEn: bhoota.good ? 'Earth/Water/Ether element supports peaceful residential living.' : 'Fire/Air dominance — balance with NE water & calm colors.',
      noteTa: bhoota.good ? 'பூமி/நீர்/ஆகாய பூதம் இல்லற அமைதிக்கு மிகவும் ஏற்றது.' : 'நெருப்பு/காற்று ஆதிக்கம் — ஈசான்ய நீர் & அமைதியான வண்ணம் உதவும்.',
    },
    {
      id: 'graha',
      en: '14. Graha (Ruling Planet)',
      ta: '14. கிரகப் பொருத்தம்',
      valEn: graha.en,
      valTa: graha.ta,
      good: graha.good,
      noteEn: graha.good ? 'Benefic planet (Guru/Shukra/Budha/Chandra) blesses the home.' : 'Natural malefic ruler — check overall 20-fold balance.',
      noteTa: graha.good ? 'சுப கிரக ஆதிக்கம் (குரு/சுக்கிரன்/புதன்/சந்திரன்) அருள் தரும்.' : 'பாவ கிரக ஆதிக்கம் — மொத்த 20-பொருத்த பலத்தை பார்க்கவும்.',
    },
    {
      id: 'lagna',
      en: '15. Lagna / Drik (Ascendant Stability)',
      ta: '15. லக்னப் பொருத்தம்',
      valEn: `${RASHIS[lagnaIdx]?.en || '---'} Lagna`,
      valTa: `${RASHIS[lagnaIdx]?.ta || '---'} லக்னம்`,
      good: lagnaGood,
      noteEn: lagnaGood ? 'Stable/benefic building Lagna — strong foundation & prosperity.' : 'Movable/fiery Lagna — ensure strong Vastu entrance.',
      noteTa: lagnaGood ? 'நிலையான சுப கட்டிட லக்னம் — உறுதியான வளர்ச்சி.' : 'சர லக்னம் — தலைவாசல் வாஸ்துவைச் சிறப்பாக அமைக்கவும்.',
    },
    {
      id: 'vayasa',
      en: '16. Vayasa / Prayam (Building Age State)',
      ta: '16. வயது / பிராயப் பொருத்தம்',
      valEn: vayasa.en,
      valTa: vayasa.ta,
      good: vayasa.good,
      noteEn: vayasa.good ? 'Youthful / Prime state (Balya/Kaumara/Yauvana) — brings vibrant growth.' : 'Aging/Decay state (Vriddha/Marana) — adjust length/breadth by 1 ft.',
      noteTa: vayasa.good ? 'வளரும்/இளமைப் பருவம் (பால்யம்/கௌமாரம்/யௌவனம்) — உத்தமம்.' : 'முதுமை/தேய்வு பருவம் — நீளம்/அகலத்தை 1 அடி மாற்றுவது சிறப்பு.',
    },
    {
      id: 'garbham',
      en: '17. Garbham / Garbaram (Core Vitality)',
      ta: '17. கர்ப்பப் பொருத்தம் (மனை வளம்)',
      valEn: `${garbham.en} (#${garbhamNum})`,
      valTa: `${garbham.ta} (எண் ${garbhamNum})`,
      good: garbham.good,
      noteEn: garbham.good
        ? `Kuzhi ${kuzhi} ÷ 8 → Rem ${garbhamNum}: Auspicious Garbha-Manai supporting progeny, wealth & family fullness.`
        : `Kuzhi ${kuzhi} ÷ 8 → Rem ${garbhamNum}: Weak Garbham (${garbhamNum === 6 ? 'Kaka' : 'Kazhuthai'}) — adjust Length/Breadth by ±1 ft.`,
      noteTa: garbham.good
        ? `${kuzhi} குழி ÷ 8 → மீதி ${garbhamNum}: சுப கர்ப்ப மனை — புத்திர பாக்கியம், செல்வம் & குடும்ப வளம் தரும்.`
        : `${kuzhi} குழி ÷ 8 → மீதி ${garbhamNum}: பலவீன கர்ப்பம் — நீளம்/அகலத்தை ±1 அடி மாற்றுவது நலம்.`,
    },
    {
      id: 'nethram',
      en: '18. Netharam / Netram (Sight & Clarity)',
      ta: '18. நேத்திரம் / கண் பொருத்தம்',
      valEn: nethram.en,
      valTa: nethram.ta,
      good: nethram.good,
      noteEn: nethram.noteEn,
      noteTa: nethram.noteTa,
    },
    {
      id: 'panchakam',
      en: '19. Panchagam / Panchakam (5-Dosha Shield)',
      ta: '19. பஞ்சகம் (பஞ்சக தோஷ ஆய்வு)',
      valEn: panchakam.en,
      valTa: panchakam.ta,
      good: panchakam.good,
      noteEn: panchakam.noteEn,
      noteTa: panchakam.noteTa,
    },
    {
      id: 'sutram',
      en: '20. Sutharam / Sutram (Kuzhi Life-Thread)',
      ta: '20. சூத்திரப் பொருத்தம் (குழி சூத்திரம்)',
      valEn: `${sutram.en} (#${sutramNum})`,
      valTa: `${sutram.ta} (எண் ${sutramNum})`,
      good: sutram.good,
      noteEn: sutram.good
        ? `(${kuzhi} Kuzhi × 7) ÷ 5 → Rem ${sutramNum}: Auspicious structural life-thread for lasting stability.`
        : `(${kuzhi} Kuzhi × 7) ÷ 5 → Rem ${sutramNum}: Vriddha/Marana Sutram — adjust dimension by ±1 ft.`,
      noteTa: sutram.good
        ? `(${kuzhi} குழி × 7) ÷ 5 → மீதி ${sutramNum}: உத்தம சூத்திர அமைப்பு — கட்டிடத்திற்கு ஸ்திரத்தன்மையும் வளமும் தரும்.`
        : `(${kuzhi} குழி × 7) ÷ 5 → மீதி ${sutramNum}: விருத்த/மரண சூத்திரம் — நீளம்/அகலத்தை ±1 அடி மாற்றவும்.`,
    },
  ];

  const passCount = aayadiItems.filter((i) => i.good).length;
  const aayadiScore = Math.round((passCount / aayadiItems.length) * 100);

  // Door, Window & Staircase Step Checkers
  const dNum = Math.max(0, Math.round(Number(doors) || 0));
  const wNum = Math.max(0, Math.round(Number(windows) || 0));
  const sNum = Math.max(0, Math.round(Number(steps) || 0));

  const doorsOk = dNum > 0 && dNum % 2 === 0 && dNum % 10 !== 0;
  const windowsOk = wNum > 0 && wNum % 2 === 0 && wNum % 10 !== 0;
  const stepsOk = sNum > 0 && sNum % 2 === 1 && sNum % 3 === 2; // Classical odd & remainder 2 when divided by 3 (e.g., 5, 11, 17, 23) or odd

  // Nearby Smart Suggestions (±2 ft) ranked by Aayam, Yoni + Garbham/Netharam/Panchagam/Sutharam pass count
  const suggestions = [];
  for (let dl = -2; dl <= 2; dl++) {
    for (let db = -2; db <= 2; db++) {
      if (dl === 0 && db === 0) continue;
      const nl = Math.round(L) + dl;
      const nb = Math.round(B) + db;
      if (nl < 6 || nb < 6) continue;
      const lp = getManaiyadiPalan(nl);
      const bp = getManaiyadiPalan(nb);
      if (!lp.good || !bp.good) continue;
      const na = nl * nb;
      const nAay = mod1(na * 8, 12);
      const nVya = mod1(na * 9, 10);
      const nYoni = mod1(na * 3, 8);
      if (nAay > nVya && nYoni % 2 === 1) {
        const nKuzhi = Math.max(1, Math.round(na / 9));
        const nGarb = GARBHAM_LIST[mod1(nKuzhi, 8) - 1]?.good ? 1 : 0;
        const nVara = mod1(na * 9, 7);
        const nNak = mod1(na * 8, 27);
        const nTithi = mod1(na * 9, 30);
        const nLagna = mod1(na * 6, 12);
        const nNeth = NETHRAM_MAP[(nVara + nNak) % 3]?.good ? 1 : 0;
        const nPanch = PANCHAKAM_MAP[(nTithi + nVara + nNak + nLagna) % 9] ? 0 : 1;
        const nSut = SUTRAM_LIST[mod1(nKuzhi * 7, 5) - 1]?.good ? 1 : 0;
        const bonusScore = nGarb + nNeth + nPanch + nSut;
        suggestions.push({
          length: nl,
          breadth: nb,
          area: na,
          kuzhi: nKuzhi,
          aayam: nAay,
          vyayam: nVya,
          yoni: YONI_LIST[nYoni - 1],
          bonusScore,
        });
      }
    }
  }
  suggestions.sort((a, b) => b.bonusScore - a.bonusScore || (b.aayam - b.vyayam) - (a.aayam - a.vyayam));

  return {
    lengthFt: Number(L.toFixed(2)),
    breadthFt: Number(B.toFixed(2)),
    area,
    kuzhi,
    kuzhiExact,
    lengthPalan,
    breadthPalan,
    aayadiItems,
    passCount,
    totalChecks: aayadiItems.length,
    aayadiScore,
    counts: {
      doors: dNum,
      doorsOk,
      windows: wNum,
      windowsOk,
      steps: sNum,
      stepsOk: stepsOk || (sNum > 0 && sNum % 2 === 1),
      stepsIdeal: stepsOk,
    },
    suggestions: suggestions.slice(0, 4),
    ownerNakNameEn: NAKSHATRAS[ownerNakIdx]?.en || 'Ashwini',
    ownerNakNameTa: NAKSHATRAS[ownerNakIdx]?.ta || 'அஸ்வினி',
  };
}

export function getRasiName(idx, lang = 'en') {
  const r = RASHIS[idx];
  if (!r) return '---';
  return r[lang] || r.en;
}

// Shared live state bridge between Vastu Shastram & Mana Adi Shastram
const SHARED_PROP_KEY = 'astrojit_vastu_manaiyadi_shared';

export function readSharedPropertyDetails() {
  try {
    const raw = sessionStorage.getItem(SHARED_PROP_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeSharedPropertyDetails(partial = {}) {
  try {
    const prev = readSharedPropertyDetails() || {};
    const next = { ...prev, ...partial, updatedAt: Date.now() };
    sessionStorage.setItem(SHARED_PROP_KEY, JSON.stringify(next));
    return next;
  } catch {
    return partial;
  }
}

// Primary Nakshatra index (0..26) for each Rasi (0..11) and vice versa
const RASI_TO_FIRST_NAK = [0, 3, 5, 7, 9, 11, 14, 16, 18, 20, 22, 25];
export function rasiToDefaultNak(rasiIdx) {
  return RASI_TO_FIRST_NAK[((Number(rasiIdx) || 0) % 12 + 12) % 12] ?? 0;
}
export function nakToDefaultRasi(nakIdx) {
  return NAK_PRIMARY_RASI_IDX[((Number(nakIdx) || 0) % 27 + 27) % 27] ?? 0;
}

// ============================================================================
// BEST VASTU FLOOR PLAN & SITE LAYOUT GENERATOR
// ============================================================================

export function buildDefaultRoomsForBhk(bhk = 2, numBathrooms = 2) {
  const count = Math.min(4, Math.max(1, Number(bhk) || 2));
  const baths = Math.min(4, Math.max(1, Number(numBathrooms) || 2));
  // 100% Manaiyadi-auspicious default dimensions (6, 8, 10, 11, 16 ft)
  const rooms = [
    { id: 'living',     en: 'Living Hall',      ta: 'வரவேற்பறை (ஹால்)',     zone: 'E/NE', length: 16, breadth: 11, color: '#FEF3C7', border: '#D97706' },
    { id: 'puja',       en: 'Puja Room',        ta: 'பூஜை அறை',              zone: 'NE',   length: 6,  breadth: 6,  color: '#FFEDD5', border: '#EA580C' },
    { id: 'kitchen',    en: 'Kitchen',          ta: 'சமையலறை',               zone: 'SE',   length: 10, breadth: 8,  color: '#FEE2E2', border: '#DC2626' },
    { id: 'master_bed', en: 'Master Bedroom',   ta: 'முதன்மை படுக்கையறை',   zone: 'SW',   length: 11, breadth: 11, color: '#EDE9FE', border: '#7C3AED' },
    { id: 'dining',     en: 'Open Center / Dining', ta: 'பிரம்மஸ்தானம் / உணவு', zone: 'C', length: 10, breadth: 10, color: '#ECFDF5', border: '#059669' },
    { id: 'staircase',  en: 'Staircase',        ta: 'மாடிப் படிக்கட்டு',     zone: 'W/S',  length: 10, breadth: 6,  color: '#F1F5F9', border: '#475569' },
  ];
  if (count >= 2) {
    rooms.push({ id: 'bed2', en: 'Bedroom 2 (Kids/Guest)', ta: 'படுக்கையறை 2', zone: 'NW', length: 11, breadth: 10, color: '#DBEAFE', border: '#2563EB' });
  }
  if (count >= 3) {
    rooms.push({ id: 'bed3', en: 'Bedroom 3', ta: 'படுக்கையறை 3', zone: 'S', length: 11, breadth: 10, color: '#E0E7FF', border: '#4F46E5' });
  }
  if (count >= 4) {
    rooms.push({ id: 'bed4', en: 'Bedroom 4 / Study', ta: 'படுக்கையறை 4 / படிப்பு', zone: 'N', length: 10, breadth: 10, color: '#CFFAFE', border: '#0891B2' });
  }
  // Create separate individual bathroom boxes for every selected bathroom (1..4)
  const bathMeta = [
    { id: 'toilet1', en: baths > 1 ? 'Bath 1 (Common)' : 'Toilet / Bath 1', ta: baths > 1 ? 'குளியலறை 1 (பொது)' : 'கழிப்பறை & குளியலறை 1', zone: 'NW/W', color: '#FCE7F3', border: '#DB2777' },
    { id: 'toilet2', en: 'Bath 2 (Attached)', ta: 'குளியலறை 2 (இணைப்பு)', zone: 'W',    color: '#FDF2F8', border: '#BE185D' },
    { id: 'toilet3', en: 'Bath 3 (Attached)', ta: 'குளியலறை 3 (இணைப்பு)', zone: 'NW',   color: '#FCE7F3', border: '#9D174D' },
    { id: 'toilet4', en: 'Bath 4 (Attached)', ta: 'குளியலறை 4 (இணைப்பு)', zone: 'W/NW', color: '#FDF2F8', border: '#831843' },
  ];
  for (let i = 0; i < baths; i += 1) {
    const bm = bathMeta[i];
    rooms.push({
      id: bm.id,
      en: bm.en,
      ta: bm.ta,
      zone: bm.zone,
      length: 6,
      breadth: 5,
      color: bm.color,
      border: bm.border,
    });
  }
  return rooms;
}

/**
 * Generates an optimal, facing-aware, proportionally-scaled, non-overlapping Vastu Site & Floor Plan
 * where every change in Plot Size, Build Size, Room Dimensions, or Utility Placement visibly updates the drawing.
 */
export const VASTU_PROPERTY_TYPES = [
  // Residential
  { id: 'house',            group: 'Residential',                 en: 'Individual House',              ta: 'தனி வீடு' },
  { id: 'villa',            group: 'Residential',                 en: 'Villa / Duplex',                ta: 'வில்லா / டூப்ளக்ஸ்' },
  { id: 'individual_plot',  group: 'Residential',                 en: 'Individual Plot / Land',        ta: 'தனி மனை / காலி இடம்' },
  { id: 'apartment',        group: 'Residential',                 en: 'Apartment / Flat',              ta: 'அடுக்குமாடி குடியிருப்பு' },
  { id: 'farmhouse',        group: 'Residential',                 en: 'Farmhouse',                     ta: 'பண்ணை வீடு' },
  // Sacred & Spiritual
  { id: 'temple',           group: 'Sacred & Spiritual',          en: 'Temple / Kovil (Agama Vastu)',  ta: 'கோவில் / ஆலயம் (ஆகம வாஸ்து)' },
  { id: 'ashram',           group: 'Sacred & Spiritual',          en: 'Ashram / Meditation & Yoga',    ta: 'ஆசிரமம் / தியான & யோகா மையம்' },
  // Parks, Recreation & Public
  { id: 'park',             group: 'Parks, Recreation & Public',  en: 'Public Park / Botanical Garden', ta: 'பொது பூங்கா / தாவரவியல் தோட்டம்' },
  { id: 'zoo',              group: 'Parks, Recreation & Public',  en: 'Zoo / Wildlife Sanctuary Park', ta: 'விலங்கியல் பூங்கா (Zoo)' },
  { id: 'theme_park',       group: 'Parks, Recreation & Public',  en: 'Amusement / Water Theme Park',  ta: 'பொழுதுபோக்கு / நீர் பூங்கா' },
  { id: 'stadium',          group: 'Parks, Recreation & Public',  en: 'Sports Complex / Stadium / Turf', ta: 'விளையாட்டு அரங்கம் / மைதானம்' },
  // Commercial
  { id: 'mall',             group: 'Commercial',                  en: 'Shopping Mall / Multiplex',     ta: 'ஷாப்பிங் மால் / மல்டிப்ளெக்ஸ்' },
  { id: 'shop',             group: 'Commercial',                  en: 'Shop / Showroom',               ta: 'கடை / ஷோரூம்' },
  { id: 'office',           group: 'Commercial',                  en: 'Business Office',               ta: 'வணிக அலுவலகம்' },
  { id: 'commercial',       group: 'Commercial',                  en: 'Commercial Complex',            ta: 'வணிக வளாகம்' },
  { id: 'hotel',            group: 'Commercial',                  en: 'Hotel / Restaurant',            ta: 'ஹோட்டல் / உணவகம்' },
  { id: 'resort',           group: 'Commercial',                  en: 'Resort / Wellness Retreat',     ta: 'ரிசார்ட் / ஓய்வு விடுதி' },
  { id: 'mandapam',         group: 'Commercial',                  en: 'Marriage Hall / Mandapam',      ta: 'திருமண மண்டபம்' },
  { id: 'bank',             group: 'Commercial',                  en: 'Bank / Jewellery Showroom',     ta: 'வங்கி / நகைக்கடை' },
  { id: 'petrol_bunk',      group: 'Commercial',                  en: 'Petrol Bunk / EV Charging Hub', ta: 'பெட்ரோல் பங்க் / EV மையம்' },
  // Institutional
  { id: 'hospital',         group: 'Institutional',               en: 'Hospital / Clinic',             ta: 'மருத்துவமனை / கிளினிக்' },
  { id: 'school',           group: 'Institutional',               en: 'School / Institute',            ta: 'பள்ளி / கல்வி நிறுவனம்' },
  { id: 'college',          group: 'Institutional',               en: 'College / University Campus',   ta: 'கல்லூரி / பல்கலைக்கழகம்' },
  { id: 'auditorium',       group: 'Institutional',               en: 'Auditorium / Cinema Theatre',   ta: 'அரங்கம் / திரையரங்கம்' },
  { id: 'library',          group: 'Institutional',               en: 'Public Library / Museum',       ta: 'பொது நூலகம் / அருங்காட்சியகம்' },
  // Industrial
  { id: 'factory',          group: 'Industrial',                  en: 'Factory / Industry',            ta: 'தொழிற்சாலை' },
  { id: 'shed',             group: 'Industrial',                  en: 'Industrial Shed',               ta: 'தொழில்துறை ஷெட்' },
  { id: 'godown',           group: 'Industrial',                  en: 'Godown / Warehouse',            ta: 'கிடங்கு / குடோன்' },
  { id: 'dairy_farm',       group: 'Industrial',                  en: 'Dairy / Poultry / Agro Farm',   ta: 'பால் / கோழி / விவசாயப் பண்ணை' },
];

/**
 * Returns property-specific labels, unit selectors, and Vastu zone terminology
 * so selecting Hospital, Factory, Shop, Office, Godown, Plot, etc. adapts the entire form & blueprint!
 */
export function getPropertyTypeProfile(propertyType = 'house') {
  const profiles = {
    hospital: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Wards / Cabins', unitLabelTa: 'வார்டுகள் / அறைகள்',
      unitOptions: [
        { v: 1, en: '1 Clinic / OPD', ta: '1 கிளினிக் / OPD' },
        { v: 2, en: '2 Wards / Cabins', ta: '2 வார்டுகள்' },
        { v: 3, en: '3 Wards / ICU', ta: '3 வார்டுகள் / ICU' },
        { v: 4, en: 'Multi-Specialty (4+)', ta: 'பல்நோக்கு (4+)' },
      ],
      bathLabelEn: 'Restrooms', bathLabelTa: 'கழிப்பறைகள்',
      sectionHeadingEn: 'HOSPITAL / CLINIC DIMENSIONS, WARDS & VASTU ROOM SIZES',
      sectionHeadingTa: 'மருத்துவமனை / கிளினிக் அளவுகள், வார்டுகள் & அறை அளவுகள்',
      zoneLabels: {
        entrance: { en: 'Main Patient Entry', ta: 'பிரதான நோயாளி நுழைவு' },
        puja: { en: 'Reception / Prayer Desk', ta: 'வரவேற்பு / பூஜை மேசை' },
        kitchen: { en: 'Lab / Pharmacy / X-Ray (Agni)', ta: 'ஆய்வகம் / மருந்தகம் (அக்னி)' },
        master_bed: { en: 'Chief Doctor Cabin (SW)', ta: 'தலைமை மருத்துவர் அறை (SW)' },
        living: { en: 'Waiting Lobby (N/E)', ta: 'காத்திருப்பு அறை (N/E)' },
        children_bed: { en: 'Patient Ward / Recovery (NW)', ta: 'நோயாளி வார்டு (NW)' },
        toilet: { en: 'Restrooms / Bio-Waste (NW)', ta: 'கழிப்பறை / கழிவு (NW)' },
      },
    },
    factory: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Production Bays', unitLabelTa: 'உற்பத்திப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Main Floor', ta: '1 முக்கிய தளம்' },
        { v: 2, en: '2 Production Bays', ta: '2 உற்பத்திப் பிரிவுகள்' },
        { v: 3, en: '3 Bays + QA', ta: '3 பிரிவுகள் + QA' },
        { v: 4, en: '4 Large Bays', ta: '4 பெரிய பிரிவுகள்' },
      ],
      bathLabelEn: 'Worker Restrooms', bathLabelTa: 'தொழிலாளர் கழிப்பறை',
      sectionHeadingEn: 'FACTORY / INDUSTRIAL DIMENSIONS, BAYS & MACHINERY ZONES',
      sectionHeadingTa: 'தொழிற்சாலை அளவுகள், உற்பத்திப் பிரிவுகள் & இயந்திர அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Main Gate & Vehicle Entry', ta: 'பிரதான கேட் & வாகன நுழைவு' },
        puja: { en: 'Admin / Temple Corner (NE)', ta: 'நிர்வாகம் / பூஜை (NE)' },
        kitchen: { en: 'Boiler / Furnace / Transformer (SE)', ta: 'பாய்லர் / மின்மாற்றி (SE)' },
        master_bed: { en: 'MD Cabin & Heavy Machinery (SW)', ta: 'MD அறை & கனரக இயந்திரம் (SW)' },
        living: { en: 'Admin & Reception (E/N)', ta: 'அலுவலகம் & வரவேற்பு (E/N)' },
        children_bed: { en: 'Finished Goods & Dispatch (NW)', ta: 'முடிந்த பொருள் & ஏற்றுமதி (NW)' },
        toilet: { en: 'Restrooms / ETP (NW)', ta: 'கழிப்பறை / கழிவுநீர் (NW)' },
      },
    },
    shed: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Work Bays', unitLabelTa: 'பணிப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Open Shed', ta: '1 திறந்த ஷெட்' },
        { v: 2, en: '2 Work Bays', ta: '2 பணிப் பிரிவுகள்' },
        { v: 3, en: '3 Work Bays', ta: '3 பணிப் பிரிவுகள்' },
        { v: 4, en: '4 Heavy Bays', ta: '4 கனரக பிரிவுகள்' },
      ],
      bathLabelEn: 'Washrooms', bathLabelTa: 'கழிப்பறைகள்',
      sectionHeadingEn: 'INDUSTRIAL SHED DIMENSIONS, WORK BAYS & UTILITY ZONES',
      sectionHeadingTa: 'தொழில்துறை ஷெட் அளவுகள் & பணிப் பிரிவுகள்',
      zoneLabels: {
        entrance: { en: 'Shed Shutter / Gate', ta: 'ஷெட் ஷட்டர் / நுழைவாயில்' },
        puja: { en: 'Office / Puja Desk (NE)', ta: 'அலுவலகம் / பூஜை (NE)' },
        kitchen: { en: 'Electrical Panel / Welding (SE)', ta: 'மின் பலகை / வெல்டிங் (SE)' },
        master_bed: { en: 'Heavy Machinery / Raw Stock (SW)', ta: 'கனரக இயந்திரம் / இருப்பு (SW)' },
        living: { en: 'Supervisor / Open Floor (E/N)', ta: 'மேற்பார்வை / திறந்த தளம்' },
        children_bed: { en: 'Dispatch / Loading Bay (NW)', ta: 'ஏற்றுமதி / லோடிங் (NW)' },
        toilet: { en: 'Washrooms / Septic (NW)', ta: 'கழிப்பறை / செப்டிக் (NW)' },
      },
    },
    godown: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Storage Zones', unitLabelTa: 'இருப்புப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Bulk Hall', ta: '1 மொத்த கிடங்கு' },
        { v: 2, en: '2 Stock Zones', ta: '2 இருப்புப் பிரிவுகள்' },
        { v: 3, en: '3 Stock Zones', ta: '3 இருப்புப் பிரிவுகள்' },
        { v: 4, en: '4 Warehouse Zones', ta: '4 கிடங்குப் பிரிவுகள்' },
      ],
      bathLabelEn: 'Staff Restrooms', bathLabelTa: 'பணியாளர் கழிப்பறை',
      sectionHeadingEn: 'GODOWN / WAREHOUSE DIMENSIONS, STORAGE & DISPATCH ZONES',
      sectionHeadingTa: 'கிடங்கு / குடோன் அளவுகள், இருப்பு & லோடிங் பிரிவுகள்',
      zoneLabels: {
        entrance: { en: 'Truck Entry / Shutter Gate', ta: 'வாகன நுழைவு / ஷட்டர்' },
        puja: { en: 'Billing / Puja Counter (NE)', ta: 'பில்லிங் / பூஜை (NE)' },
        kitchen: { en: 'Electrical DB / Genset (SE)', ta: 'மின் பலகை / ஜெனரேட்டர் (SE)' },
        master_bed: { en: 'Heavy / Long-Term Stock (SW)', ta: 'கனரக இருப்புப் பகுதி (SW)' },
        living: { en: 'Packing / Checking Area (E/N)', ta: 'பேக்கிங் / சரிபார்ப்பு (E/N)' },
        children_bed: { en: 'Fast-Moving / Dispatch (NW)', ta: 'விரைவு விற்பனை / ஏற்றுமதி (NW)' },
        toilet: { en: 'Staff Restrooms (NW)', ta: 'பணியாளர் கழிப்பறை (NW)' },
      },
    },
    office: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Cabins / Teams', unitLabelTa: 'அறைகள் / குழுக்கள்',
      unitOptions: [
        { v: 1, en: '1 Open Office', ta: '1 திறந்த அலுவலகம்' },
        { v: 2, en: '2 Cabins + Hall', ta: '2 கேபின் + ஹால்' },
        { v: 3, en: '3 Cabins + Conf', ta: '3 கேபின் + மீட்டிங்' },
        { v: 4, en: '4+ Corporate Suite', ta: '4+ கார்ப்பரேட் அலுவலகம்' },
      ],
      bathLabelEn: 'Washrooms', bathLabelTa: 'கழிப்பறைகள்',
      sectionHeadingEn: 'BUSINESS OFFICE DIMENSIONS, CABINS & WORKSTATION ZONES',
      sectionHeadingTa: 'வணிக அலுவலக அளவுகள், கேபின்கள் & பணியிட அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Main Office Entrance', ta: 'பிரதான அலுவலக நுழைவு' },
        puja: { en: 'Reception / Prayer Corner (NE)', ta: 'வரவேற்பு / பூஜை (NE)' },
        kitchen: { en: 'Server Room / Pantry / DB (SE)', ta: 'சர்வர் / பேன்ட்ரி / மின் (SE)' },
        master_bed: { en: 'MD / CEO Cabin (SW)', ta: 'MD / CEO அறை (SW)' },
        living: { en: 'Staff Workstations (E/N)', ta: 'பணியாளர் பகுதி (E/N)' },
        children_bed: { en: 'Conference / Sales Team (NW)', ta: 'கூட்ட அறை / விற்பனை (NW)' },
        toilet: { en: 'Washrooms (NW)', ta: 'கழிப்பறைகள் (NW)' },
      },
    },
    shop: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Display Sections', unitLabelTa: 'காட்சிப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Main Shop', ta: '1 கடை' },
        { v: 2, en: '2 Showroom Zones', ta: '2 ஷோரூம் பிரிவுகள்' },
        { v: 3, en: '3 Sections + Store', ta: '3 பிரிவுகள் + ஸ்டோர்' },
        { v: 4, en: '4 Large Showroom', ta: '4 பெரிய ஷோரூம்' },
      ],
      bathLabelEn: 'Restrooms', bathLabelTa: 'கழிப்பறை',
      sectionHeadingEn: 'SHOP / SHOWROOM DIMENSIONS, DISPLAY & CASH COUNTER ZONES',
      sectionHeadingTa: 'கடை / ஷோரூம் அளவுகள், காட்சி & பணப்பெட்டி அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Customer Main Entrance', ta: 'வாடிக்கையாளர் நுழைவாயில்' },
        puja: { en: 'Puja / Showcase (NE)', ta: 'பூஜை / காட்சிப் பகுதி (NE)' },
        kitchen: { en: 'Electrical / Inverter / AC (SE)', ta: 'மின் / இன்வெர்ட்டர் (SE)' },
        master_bed: { en: 'Owner Seat & Cash Counter (SW)', ta: 'உரிமையாளர் & பணப்பெட்டி (SW)' },
        living: { en: 'Main Display & Sales Floor (E/N)', ta: 'பிரதான விற்பனைத் தளம் (E/N)' },
        children_bed: { en: 'Fast-Moving Stock (NW)', ta: 'விரைவு விற்பனைப் பொருட்கள் (NW)' },
        toilet: { en: 'Restroom / Utility (NW)', ta: 'கழிப்பறை / பயன்பாடு (NW)' },
      },
    },
    commercial: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Shop / Office Units', unitLabelTa: 'கடை / அலுவலக யூனிட்கள்',
      unitOptions: [
        { v: 1, en: '1 Anchor Unit', ta: '1 பெரிய யூனிட்' },
        { v: 2, en: '2 Commercial Units', ta: '2 வணிக யூனிட்கள்' },
        { v: 3, en: '3 Commercial Units', ta: '3 வணிக யூனிட்கள்' },
        { v: 4, en: '4+ Complex Units', ta: '4+ வணிக வளாகம்' },
      ],
      bathLabelEn: 'Common Restrooms', bathLabelTa: 'பொதுக் கழிப்பறைகள்',
      sectionHeadingEn: 'COMMERCIAL COMPLEX DIMENSIONS, UNITS & COMMON ZONES',
      sectionHeadingTa: 'வணிக வளாக அளவுகள் & கடை/அலுவலகப் பிரிவுகள்',
      zoneLabels: {
        entrance: { en: 'Complex Main Entry', ta: 'வளாக பிரதான நுழைவு' },
        puja: { en: 'Atrium / Reception (NE)', ta: 'வரவேற்பு / திறந்த பகுதி (NE)' },
        kitchen: { en: 'Transformer / Electrical Room (SE)', ta: 'மின்மாற்றி / மின் அறை (SE)' },
        master_bed: { en: 'Admin / Anchor Unit (SW)', ta: 'நிர்வாகம் / முக்கிய யூனிட் (SW)' },
        living: { en: 'Front Showroom Units (E/N)', ta: 'முன்புற ஷோரூம் யூனிட்கள்' },
        children_bed: { en: 'Rental Units (NW)', ta: 'வாடகை யூனிட்கள் (NW)' },
        toilet: { en: 'Common Restrooms (NW)', ta: 'பொதுக் கழிப்பறைகள் (NW)' },
      },
    },
    hotel: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Dining / Guest Rooms', unitLabelTa: 'உணவு / விருந்தினர் அறைகள்',
      unitOptions: [
        { v: 1, en: 'Restaurant Only', ta: 'உணவகம் மட்டும்' },
        { v: 2, en: 'Dining + 2 Suites', ta: 'உணவகம் + அறைகள்' },
        { v: 3, en: '3 Dining/Banquet', ta: '3 ஹால் / அறைகள்' },
        { v: 4, en: 'Full Hotel (4+)', ta: 'முழு ஹோட்டல் (4+)' },
      ],
      bathLabelEn: 'Restrooms', bathLabelTa: 'கழிப்பறைகள்',
      sectionHeadingEn: 'HOTEL / RESTAURANT DIMENSIONS, DINING & KITCHEN ZONES',
      sectionHeadingTa: 'ஹோட்டல் / உணவக அளவுகள், சமையலறை & உணவுக் கூடம்',
      zoneLabels: {
        entrance: { en: 'Guest Main Entrance', ta: 'விருந்தினர் நுழைவாயில்' },
        puja: { en: 'Reception / Welcome Desk (NE)', ta: 'வரவேற்பு மேசை (NE)' },
        kitchen: { en: 'Commercial Kitchen / Tandoor (SE)', ta: 'வணிக சமையலறை (SE)' },
        master_bed: { en: 'Manager / Cash & Dry Store (SW)', ta: 'மேலாளர் / பணப்பெட்டி (SW)' },
        living: { en: 'Main Dining Hall (E/N/W)', ta: 'பிரதான உணவுக் கூடம்' },
        children_bed: { en: 'Guest Suites / Cold Store (NW)', ta: 'விருந்தினர் அறை / ஸ்டோர் (NW)' },
        toilet: { en: 'Handwash & Restrooms (NW)', ta: 'கைகழுவும் & கழிப்பறை (NW)' },
      },
    },
    school: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Classroom Blocks', unitLabelTa: 'வகுப்பறைப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Tuition / Hall', ta: '1 வகுப்பறை / ஹால்' },
        { v: 2, en: '2 Classroom Blocks', ta: '2 வகுப்பறைப் பிரிவுகள்' },
        { v: 3, en: '3 Blocks + Lab', ta: '3 பிரிவுகள் + ஆய்வகம்' },
        { v: 4, en: '4+ Full Campus', ta: '4+ முழு வளாகம்' },
      ],
      bathLabelEn: 'Student Restrooms', bathLabelTa: 'மாணவர் கழிப்பறைகள்',
      sectionHeadingEn: 'SCHOOL / INSTITUTE DIMENSIONS, CLASSROOMS & ADMIN ZONES',
      sectionHeadingTa: 'பள்ளி / கல்வி நிறுவன அளவுகள் & வகுப்பறை அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Main Campus Gate', ta: 'பள்ளி பிரதான வாயில்' },
        puja: { en: 'Prayer / Library / Reception (NE)', ta: 'பிரார்த்தனை / நூலகம் (NE)' },
        kitchen: { en: 'Computer / Science Lab / Canteen (SE)', ta: 'கணினி / அறிவியல் ஆய்வகம் (SE)' },
        master_bed: { en: 'Principal / Trustee Cabin (SW)', ta: 'முதல்வர் அறை (SW)' },
        living: { en: 'Main Classrooms (E/N)', ta: 'பிரதான வகுப்பறைகள் (E/N)' },
        children_bed: { en: 'Activity / Staff Room (NW)', ta: 'ஆசிரியர் / செயல்பாட்டு அறை (NW)' },
        toilet: { en: 'Student Restrooms (NW)', ta: 'மாணவர் கழிப்பறைகள் (NW)' },
      },
    },
    mandapam: {
      isResidential: false,
      isVacantPlot: false,
      unitLabelEn: 'Halls & Suites', unitLabelTa: 'கூடம் & அறைகள்',
      unitOptions: [
        { v: 1, en: 'Main Hall Only', ta: 'பிரதான கூடம்' },
        { v: 2, en: 'Hall + Dining', ta: 'கூடம் + உணவுக் கூடம்' },
        { v: 3, en: 'Hall + Dining + Rooms', ta: 'கூடம் + உணவு + அறைகள்' },
        { v: 4, en: 'Grand Convention Hall', ta: 'பெரிய திருமண மண்டபம்' },
      ],
      bathLabelEn: 'Restrooms', bathLabelTa: 'கழிப்பறைகள்',
      sectionHeadingEn: 'MARRIAGE HALL / MANDAPAM DIMENSIONS, STAGE & DINING ZONES',
      sectionHeadingTa: 'திருமண மண்டப அளவுகள், மேடை, சமையலறை & உணவுக் கூடம்',
      zoneLabels: {
        entrance: { en: 'Mandapam Main Entrance', ta: 'மண்டப பிரதான நுழைவு' },
        puja: { en: 'Welcome / Gift Desk (NE)', ta: 'வரவேற்பு / பரிசு மேசை (NE)' },
        kitchen: { en: 'Grand Catering Kitchen (SE)', ta: 'பெரிய சமையலறை (SE)' },
        master_bed: { en: 'Main Stage / Bride & Groom (SW)', ta: 'திருமண மேடை / மணமக்கள் (SW)' },
        living: { en: 'Main Seating Hall (E/N/C)', ta: 'பிரதான மண்டபக் கூடம்' },
        children_bed: { en: 'Guest Rooms / Store (NW)', ta: 'விருந்தினர் அறைகள் (NW)' },
        toilet: { en: 'Guest Restrooms (NW)', ta: 'விருந்தினர் கழிப்பறைகள் (NW)' },
      },
    },
    individual_plot: {
      isResidential: false,
      isVacantPlot: true,
      unitLabelEn: 'Planned Layout', unitLabelTa: 'திட்டமிட்ட அமைப்பு',
      unitOptions: [
        { v: 1, en: 'Vacant Plot Audit', ta: 'காலி மனை ஆய்வு' },
        { v: 2, en: 'Future 2 BHK Plan', ta: 'எதிர்கால 2 BHK' },
      ],
      bathLabelEn: 'Utilities', bathLabelTa: 'பயன்பாடுகள்',
      sectionHeadingEn: 'INDIVIDUAL PLOT / LAND DIMENSIONS, 4-SIDE BOUNDARIES & SETBACKS',
      sectionHeadingTa: 'தனி மனை / காலி இட அளவுகள், 4 பக்க எல்லைகள் & திறந்த இடம்',
      zoneLabels: {
        entrance: { en: 'Compound Main Gate', ta: 'காம்பவுண்ட் பிரதான கேட்' },
        puja: { en: 'North-East Open Corner (NE)', ta: 'வடகிழக்கு திறந்த மூலை (NE)' },
        kitchen: { en: 'EB Post / Transformer (SE)', ta: 'மின் கம்பம் / இணைப்பு (SE)' },
        master_bed: { en: 'South-West Elevated Corner (SW)', ta: 'தென்மேற்கு உயர்ந்த பகுதி (SW)' },
        living: { en: 'Front Open Yard (E/N)', ta: 'முன்புற திறந்தவெளி (E/N)' },
        children_bed: { en: 'North-West Setback (NW)', ta: 'வடமேற்கு திறந்த பகுதி (NW)' },
        toilet: { en: 'Septic Tank Zone (NW)', ta: 'செப்டிக் டேங்க் பகுதி (NW)' },
      },
    },
    temple: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 80, h: 60, bw: 60, bh: 44 },
      unitLabelEn: 'Shrines & Mandapams', unitLabelTa: 'சன்னதிகள் & மண்டபங்கள்',
      unitOptions: [
        { v: 1, en: '1 Main Sanctum', ta: '1 மூலவர் சன்னதி' },
        { v: 2, en: 'Sanctum + Mandapam', ta: 'சன்னதி + மண்டபம்' },
        { v: 3, en: '3 Shrines + Prakaram', ta: '3 சன்னதிகள் + பிரகாரம்' },
        { v: 4, en: 'Grand Agama Temple', ta: 'பெரிய ஆகம ஆலயம்' },
      ],
      bathLabelEn: 'Devotee Facilities', bathLabelTa: 'பக்தர் வசதிகள்',
      sectionHeadingEn: 'TEMPLE / KOVIL (AGAMA VASTU) DIMENSIONS, SANCTUM, MANDAPAM & PRAKARAM ZONES',
      sectionHeadingTa: 'கோவில் / ஆலயம் (ஆகம வாஸ்து) அளவுகள், கருவறை, மண்டபம் & பிரகார அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Raja Gopuram & Dwajasthambam (E/N)', ta: 'ராஜகோபுரம் & கொடிமரம் (E/N)' },
        puja: { en: 'Pushkarani / Sacred Theertha Tank (NE)', ta: 'புஷ்கரணி / தீர்த்தக் குளம் (NE)' },
        kitchen: { en: 'Madapalli / Yagasala (Agni — SE)', ta: 'மடப்பள்ளி / யாகசாலை (அக்னி — SE)' },
        master_bed: { en: 'Garbhagriha / Moolavar Sanctum (SW/W)', ta: 'கருவறை / மூலவர் சன்னதி (SW/W)' },
        living: { en: 'Maha Mandapam & Darshan Hall (E)', ta: 'மகா மண்டபம் & தரிசன கூடம் (E)' },
        children_bed: { en: 'Vahana Mandapam / Utsava Store (NW)', ta: 'வாகன மண்டபம் / உற்சவ அறை (NW)' },
        toilet: { en: 'Outer Devotee Washrooms (NW)', ta: 'வெளிப்புற பக்தர் கழிப்பறை (NW)' },
      },
    },
    ashram: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 90, h: 70, bw: 68, bh: 52 },
      unitLabelEn: 'Ashram Wings', unitLabelTa: 'ஆசிரமப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: 'Meditation Hall Only', ta: 'தியான கூடம் மட்டும்' },
        { v: 2, en: 'Hall + Guest Kutirs', ta: 'கூடம் + தங்கும் குடில்கள்' },
        { v: 3, en: 'Hall + Kutirs + Library', ta: 'கூடம் + குடில் + நூலகம்' },
        { v: 4, en: 'Full Spiritual Retreat', ta: 'முழு ஆன்மீக ஆசிரமம்' },
      ],
      bathLabelEn: 'Washrooms', bathLabelTa: 'குளியல் / கழிப்பறை',
      sectionHeadingEn: 'ASHRAM / MEDITATION CENTER DIMENSIONS, DHYANA HALL & KUTIR ZONES',
      sectionHeadingTa: 'ஆசிரமம் / தியான மைய அளவுகள், தியான கூடம் & குடில் அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Ashram Main Arch Gate (E/N)', ta: 'ஆசிரம பிரதான வாயில் (E/N)' },
        puja: { en: 'Sanctuary Shrine & Lotus Pond (NE)', ta: 'தியான சன்னதி & குளம் (NE)' },
        kitchen: { en: 'Yagna Shala & Annadanam Kitchen (SE)', ta: 'யாகசாலை & அன்னதான சமையலறை (SE)' },
        master_bed: { en: 'Guru Kutir / Acharya Residence (SW)', ta: 'குரு குடில் / ஆச்சார்யர் அறை (SW)' },
        living: { en: 'Dhyana & Yoga Satsang Hall (E/N)', ta: 'தியான & யோகா சத்சங்க கூடம் (E/N)' },
        children_bed: { en: 'Sadhaka Guest Kutirs (NW)', ta: 'சாதகர் தங்கும் குடில்கள் (NW)' },
        toilet: { en: 'Bath & Restroom Block (NW)', ta: 'குளியல் & கழிப்பறை (NW)' },
      },
    },
    park: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 120, h: 90, bw: 100, bh: 76 },
      unitLabelEn: 'Park Zones', unitLabelTa: 'பூங்கா பிரிவுகள்',
      unitOptions: [
        { v: 1, en: 'Pocket Neighborhood Park', ta: 'சிறு பகுதி பூங்கா' },
        { v: 2, en: 'Park + Pond + Play Zone', ta: 'பூங்கா + குளம் + விளையாட்டு' },
        { v: 3, en: 'Botanical Park + Amphitheatre', ta: 'தாவரவியல் பூங்கா + அரங்கம்' },
        { v: 4, en: 'Grand City Park Campus', ta: 'பெரிய நகரப் பூங்கா' },
      ],
      bathLabelEn: 'Public Restrooms', bathLabelTa: 'பொதுக் கழிப்பறைகள்',
      sectionHeadingEn: 'PUBLIC PARK / BOTANICAL GARDEN DIMENSIONS, WATER BODIES & RECREATION ZONES',
      sectionHeadingTa: 'பொது பூங்கா / தாவரவியல் தோட்ட அளவுகள், நீர்நிலை & பொழுதுபோக்கு பகுதிகள்',
      zoneLabels: {
        entrance: { en: 'Main Park Arch & Jogging Gate (E/N)', ta: 'பூங்கா நுழைவாயில் & நடைபாதை (E/N)' },
        puja: { en: 'Lotus Pond & Musical Fountain (NE)', ta: 'தாமரை குளம் & நீரூற்று (NE)' },
        kitchen: { en: 'Cafeteria & Garden Power Kiosk (SE)', ta: 'சிற்றுண்டி & மின் அறை (SE)' },
        master_bed: { en: 'Rock Garden & Elevated Gazebo (SW)', ta: 'பாறைத் தோட்டம் & உயர்ந்த மண்டபம் (SW)' },
        living: { en: 'Entry Plaza & Jogging Track (E)', ta: 'நுழைவு முற்றம் & நடைபாதை (E)' },
        children_bed: { en: 'Children Play Area & Swings (NW)', ta: 'குழந்தைகள் விளையாட்டுப் பகுதி (NW)' },
        toilet: { en: 'Public Restrooms & Wash Area (NW)', ta: 'பொதுக் கழிப்பறைகள் (NW)' },
      },
    },
    zoo: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 200, h: 150, bw: 170, bh: 126 },
      unitLabelEn: 'Habitat Enclosures', unitLabelTa: 'விலங்கு வாழ்விடப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: 'Mini Petting & Aviary Zoo', ta: 'சிறு பறவை & விலங்கு பூங்கா' },
        { v: 2, en: '2 Habitat Zones + Pond', ta: '2 வாழ்விடங்கள் + குளம்' },
        { v: 3, en: '3 Wildlife Zones + Safari', ta: '3 வனவிலங்கு பிரிவுகள்' },
        { v: 4, en: 'Full Zoological Park', ta: 'முழு விலங்கியல் பூங்கா' },
      ],
      bathLabelEn: 'Visitor Restrooms', bathLabelTa: 'பார்வையாளர் கழிப்பறை',
      sectionHeadingEn: 'ZOO / WILDLIFE SANCTUARY DIMENSIONS, HABITAT ENCLOSURES & VISITOR ZONES',
      sectionHeadingTa: 'விலங்கியல் பூங்கா அளவுகள், விலங்கு வாழ்விடங்கள் & பார்வையாளர் பகுதிகள்',
      zoneLabels: {
        entrance: { en: 'Zoo Main Gate & Ticket Plaza (E/N)', ta: 'பிரதான நுழைவாயில் & டிக்கெட் (E/N)' },
        puja: { en: 'Aviary & Water Birds Lagoon (NE)', ta: 'பறவைகள் சரணாலயம் & குளம் (NE)' },
        kitchen: { en: 'Reptile House & Feed Kitchen (SE)', ta: 'ஊர்வன பிரிவு & உணவு அறை (SE)' },
        master_bed: { en: 'Big Cats & Heavy Mammals Zone (SW)', ta: 'சிங்கம், புலி & பெரிய விலங்குகள் (SW)' },
        living: { en: 'Visitor Plaza & Orientation (E)', ta: 'பார்வையாளர் மையம் (E)' },
        children_bed: { en: 'Small Mammals & Deer Encl. (NW)', ta: 'மான் & சிறிய விலங்குகள் (NW)' },
        toilet: { en: 'Visitor Restrooms & Waste (NW)', ta: 'பார்வையாளர் கழிப்பறை (NW)' },
      },
    },
    theme_park: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 160, h: 120, bw: 134, bh: 100 },
      unitLabelEn: 'Ride & Water Zones', unitLabelTa: 'விளையாட்டு & நீர் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: 'Water Splash Park', ta: 'நீர் விளையாட்டுப் பூங்கா' },
        { v: 2, en: 'Water + Family Rides', ta: 'நீர் + குடும்ப விளையாட்டு' },
        { v: 3, en: 'Thrill + Water + Arcade', ta: 'சாகசம் + நீர் + கேம்ஸ்' },
        { v: 4, en: 'Mega Theme Park', ta: 'மெகா பொழுதுபோக்குப் பூங்கா' },
      ],
      bathLabelEn: 'Changing & Restrooms', bathLabelTa: 'உடைமாற்றும் & கழிப்பறை',
      sectionHeadingEn: 'AMUSEMENT / WATER THEME PARK DIMENSIONS, WATER ZONES & THRILL RIDES',
      sectionHeadingTa: 'பொழுதுபோக்கு / நீர் பூங்கா அளவுகள், நீர் விளையாட்டு & சாகசப் பிரிவுகள்',
      zoneLabels: {
        entrance: { en: 'Theme Park Gate & Ticket Arcade (E/N)', ta: 'நுழைவு & டிக்கெட் பகுதி (E/N)' },
        puja: { en: 'Wave Pool & Water Slides (NE)', ta: 'அலைக் குளம் & நீர் சறுக்கு (NE)' },
        kitchen: { en: 'Food Court & Pump / Power Plant (SE)', ta: 'உணவுக் கூடம் & மின் நிலையம் (SE)' },
        master_bed: { en: 'Mega Thrill Rides & Coaster (SW)', ta: 'பெரிய சாகச ராட்டினங்கள் (SW)' },
        living: { en: 'Main Entry Promenade (E)', ta: 'பிரதான நுழைவு நடைபாதை (E)' },
        children_bed: { en: 'Kids Rides & Family Zone (NW)', ta: 'குழந்தைகள் & குடும்பப் பகுதி (NW)' },
        toilet: { en: 'Changing Cabins & Restrooms (NW)', ta: 'உடைமாற்றும் & கழிப்பறை (NW)' },
      },
    },
    stadium: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 180, h: 130, bw: 150, bh: 106 },
      unitLabelEn: 'Sports Facilities', unitLabelTa: 'விளையாட்டு வசதிகள்',
      unitOptions: [
        { v: 1, en: 'Box Turf / Arena Only', ta: 'டர்ஃப் / மைதானம் மட்டும்' },
        { v: 2, en: 'Arena + Pavilion + Pool', ta: 'மைதானம் + பெவிலியன் + குளம்' },
        { v: 3, en: 'Multi-Sport Complex', ta: 'பல்நோக்கு விளையாட்டு வளாகம்' },
        { v: 4, en: 'Grand Stadium Campus', ta: 'பெரிய விளையாட்டு அரங்கம்' },
      ],
      bathLabelEn: 'Spectator Restrooms', bathLabelTa: 'பார்வையாளர் கழிப்பறை',
      sectionHeadingEn: 'SPORTS COMPLEX / STADIUM / TURF DIMENSIONS, ARENA & PAVILION ZONES',
      sectionHeadingTa: 'விளையாட்டு அரங்கம் / மைதான அளவுகள், கேலரி & நீச்சல் குள அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Stadium Main Gate & Ticketing (E/N)', ta: 'அரங்க பிரதான நுழைவு (E/N)' },
        puja: { en: 'Swimming Pool & Aquatic Deck (NE)', ta: 'நீச்சல் குளம் & நீர்ப்பகுதி (NE)' },
        kitchen: { en: 'Floodlight Power / Cafeteria (SE)', ta: 'மின் கட்டுப்பாடு / உணவகம் (SE)' },
        master_bed: { en: 'VIP Pavilion & Grandstand (SW)', ta: 'VIP பெவிலியன் & மேடை (SW)' },
        living: { en: 'East Spectator Gallery (E)', ta: 'கிழக்கு பார்வையாளர் கேலரி (E)' },
        children_bed: { en: 'Player Lockers & Warm-Up (NW)', ta: 'வீரர்கள் உடைமாற்றும் அறை (NW)' },
        toilet: { en: 'Spectator Restrooms (NW)', ta: 'பார்வையாளர் கழிப்பறை (NW)' },
      },
    },
    mall: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 140, h: 110, bw: 116, bh: 90 },
      unitLabelEn: 'Retail Wings & Screens', unitLabelTa: 'விற்பனைப் பிரிவுகள் & திரையரங்கு',
      unitOptions: [
        { v: 1, en: 'Mini Shopping Plaza', ta: 'சிறு ஷாப்பிங் பிளாசா' },
        { v: 2, en: 'Mall + Anchor + Food Court', ta: 'மால் + ஹைப்பர்மார்க்கெட் + உணவு' },
        { v: 3, en: 'Mall + Multiplex Cinema', ta: 'மால் + மல்டிப்ளெக்ஸ் சினிமா' },
        { v: 4, en: 'Grand Regional Mall', ta: 'மெகா ஷாப்பிங் மால்' },
      ],
      bathLabelEn: 'Mall Restrooms', bathLabelTa: 'மால் கழிப்பறைகள்',
      sectionHeadingEn: 'SHOPPING MALL / MULTIPLEX DIMENSIONS, ATRIUM, ANCHOR & FOOD COURT ZONES',
      sectionHeadingTa: 'ஷாப்பிங் மால் / மல்டிப்ளெக்ஸ் அளவுகள், அட்ரியம், சினிமா & உணவுக் கூடம்',
      zoneLabels: {
        entrance: { en: 'Grand Mall Drop-Off & Entry (E/N)', ta: 'மால் பிரதான நுழைவாயில் (E/N)' },
        puja: { en: 'Welcome Atrium & Fountain (NE)', ta: 'வரவேற்பு அட்ரியம் & நீரூற்று (NE)' },
        kitchen: { en: 'Food Court & Kitchens (SE)', ta: 'உணவுக் கூடம் & சமையலறை (SE)' },
        master_bed: { en: 'Anchor Hypermarket / Admin (SW)', ta: 'ஹைப்பர்மார்க்கெட் / நிர்வாகம் (SW)' },
        living: { en: 'Fashion & Flagship Retail (E)', ta: 'ஃபேஷன் & முக்கிய கடைகள் (E)' },
        children_bed: { en: 'Fast-Moving Retail & Kiosks (NW)', ta: 'விரைவு விற்பனை & கியோஸ்க் (NW)' },
        toilet: { en: 'Mall Restrooms & Baby Care (NW)', ta: 'மால் கழிப்பறைகள் (NW)' },
      },
    },
    resort: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 120, h: 90, bw: 96, bh: 72 },
      unitLabelEn: 'Villa & Spa Zones', unitLabelTa: 'வில்லா & ஸ்பா பிரிவுகள்',
      unitOptions: [
        { v: 1, en: 'Boutique Pool Retreat', ta: 'சிறிய நீச்சல் குள ரிசார்ட்' },
        { v: 2, en: 'Villas + Pool + Dining', ta: 'வில்லா + குளம் + உணவகம்' },
        { v: 3, en: 'Villas + Spa + Banquet', ta: 'வில்லா + ஸ்பா + ஹால்' },
        { v: 4, en: 'Luxury Eco-Resort', ta: 'சொகுசு ரிசார்ட் வளாகம்' },
      ],
      bathLabelEn: 'Washrooms & Changing', bathLabelTa: 'குளியல் / உடைமாற்றும் அறை',
      sectionHeadingEn: 'RESORT / WELLNESS RETREAT DIMENSIONS, POOL, VILLAS & SPA ZONES',
      sectionHeadingTa: 'ரிசார்ட் / ஓய்வு விடுதி அளவுகள், நீச்சல் குளம், வில்லா & ஸ்பா அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Resort Main Driveway & Entry (E/N)', ta: 'ரிசார்ட் பிரதான நுழைவு (E/N)' },
        puja: { en: 'Infinity Pool & Water Deck (NE)', ta: 'நீச்சல் குளம் & நீர்ப்பகுதி (NE)' },
        kitchen: { en: 'All-Day Restaurant & Kitchen (SE)', ta: 'உணவகம் & சமையலறை (SE)' },
        master_bed: { en: 'Luxury Pool Villas (SW)', ta: 'சொகுசு பூல் வில்லாக்கள் (SW)' },
        living: { en: 'Welcome Lounge & Reception (E)', ta: 'வரவேற்பு லவுஞ்ச் (E)' },
        children_bed: { en: 'Ayurveda Spa & Cottages (NW)', ta: 'ஆயுர்வேத ஸ்பா & குடில்கள் (NW)' },
        toilet: { en: 'Poolside Changing & Washrooms (NW)', ta: 'உடைமாற்றும் & கழிப்பறை (NW)' },
      },
    },
    bank: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 60, h: 45, bw: 46, bh: 34 },
      unitLabelEn: 'Counters & Vaults', unitLabelTa: 'கவுண்டர்கள் & லாக்கர்',
      unitOptions: [
        { v: 1, en: 'Single Branch / Showroom', ta: '1 கிளை / ஷோரூம்' },
        { v: 2, en: 'Hall + Vault + Manager', ta: 'ஹால் + லாக்கர் + மேலாளர்' },
        { v: 3, en: 'Full Banking / Jewellery Floor', ta: 'முழு வங்கி / நகைக்கடை' },
        { v: 4, en: 'Flagship HQ Showroom', ta: 'தலைமை ஷோரூம் / வங்கி' },
      ],
      bathLabelEn: 'Restrooms', bathLabelTa: 'கழிப்பறைகள்',
      sectionHeadingEn: 'BANK / JEWELLERY SHOWROOM DIMENSIONS, STRONG ROOM VAULT & CASH ZONES',
      sectionHeadingTa: 'வங்கி / நகைக்கடை அளவுகள், பணப்பெட்டி / லாக்கர் & விற்பனைப் பகுதிகள்',
      zoneLabels: {
        entrance: { en: 'Customer Main Entrance (E/N)', ta: 'வாடிக்கையாளர் நுழைவு (E/N)' },
        puja: { en: 'Welcome Desk & Puja (NE)', ta: 'வரவேற்பு & பூஜை (NE)' },
        kitchen: { en: 'Server / UPS / Electrical Room (SE)', ta: 'சர்வர் / UPS / மின் அறை (SE)' },
        master_bed: { en: 'Strong Room / Vault / Cash Safe (SW)', ta: 'பணப்பெட்டி / ஸ்ட்ராங் ரூம் (SW)' },
        living: { en: 'Customer Hall / Gold Display (E)', ta: 'வாடிக்கையாளர் / நகை காட்சி (E)' },
        children_bed: { en: 'Fast Counter / Loan Desk (NW)', ta: 'விரைவு சேவை / கடன் பிரிவு (NW)' },
        toilet: { en: 'Staff & Visitor Restrooms (NW)', ta: 'பணியாளர் கழிப்பறை (NW)' },
      },
    },
    petrol_bunk: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 100, h: 80, bw: 80, bh: 62 },
      unitLabelEn: 'Fuel & EV Bays', unitLabelTa: 'எரிபொருள் & EV பிரிவுகள்',
      unitOptions: [
        { v: 1, en: 'Compact Fuel Station', ta: 'சிறிய பெட்ரோல் பங்க்' },
        { v: 2, en: 'Fuel Canopy + EV Bay', ta: 'பெட்ரோல் + EV சார்ஜிங்' },
        { v: 3, en: 'Fuel + EV + Mart', ta: 'பெட்ரோல் + EV + மார்ட்' },
        { v: 4, en: 'Highway Mega Fuel Hub', ta: 'நெடுஞ்சாலை மெகா மையம்' },
      ],
      bathLabelEn: 'Public Restrooms', bathLabelTa: 'பொதுக் கழிப்பறைகள்',
      sectionHeadingEn: 'PETROL BUNK / EV CHARGING HUB DIMENSIONS, CANOPY, TANK & OFFICE ZONES',
      sectionHeadingTa: 'பெட்ரோல் பங்க் / EV மைய அளவுகள், கேனோபி, டேங்க் & அலுவலக அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Vehicle In / Out Driveway (E/N)', ta: 'வாகன நுழைவு / வெளியேற்றம் (E/N)' },
        puja: { en: 'EV Fast-Charging & Air/Water (NE)', ta: 'EV சார்ஜிங் & காற்று/நீர் (NE)' },
        kitchen: { en: 'Electrical / Compressor / DG (SE)', ta: 'மின் / கம்ப்ரசர் / DG (SE)' },
        master_bed: { en: 'Underground Tanks & Manager (SW)', ta: 'பூமிக்கடி டேங்க் & மேலாளர் (SW)' },
        living: { en: 'Main Fuel Dispenser Canopy (E)', ta: 'எரிபொருள் நிரப்பும் கேனோபி (E)' },
        children_bed: { en: 'Convenience Mart & Lubes (NW)', ta: 'கன்வீனியன்ஸ் மார்ட் & ஆயில் (NW)' },
        toilet: { en: 'Customer Restrooms (NW)', ta: 'வாடிக்கையாளர் கழிப்பறை (NW)' },
      },
    },
    college: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 160, h: 120, bw: 132, bh: 98 },
      unitLabelEn: 'Academic Blocks', unitLabelTa: 'கல்விப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Academic Block', ta: '1 கல்வி கட்டிடம்' },
        { v: 2, en: '2 Dept Blocks + Library', ta: '2 துறைகள் + நூலகம்' },
        { v: 3, en: '3 Blocks + Auditorium', ta: '3 துறைகள் + அரங்கம்' },
        { v: 4, en: 'Full University Campus', ta: 'முழு பல்கலைக்கழக வளாகம்' },
      ],
      bathLabelEn: 'Campus Restrooms', bathLabelTa: 'வளாக கழிப்பறைகள்',
      sectionHeadingEn: 'COLLEGE / UNIVERSITY CAMPUS DIMENSIONS, LECTURE BLOCKS, LABS & ADMIN',
      sectionHeadingTa: 'கல்லூரி / பல்கலைக்கழக அளவுகள், வகுப்பறை, ஆய்வகம் & நிர்வாகம்',
      zoneLabels: {
        entrance: { en: 'Main University Arch Gate (E/N)', ta: 'கல்லூரி பிரதான வாயில் (E/N)' },
        puja: { en: 'Central Library & Knowledge Hub (NE)', ta: 'மைய நூலகம் (NE)' },
        kitchen: { en: 'Engineering Labs & Canteen (SE)', ta: 'ஆய்வகங்கள் & கேன்டீன் (SE)' },
        master_bed: { en: 'Chancellor / Admin Block (SW)', ta: 'வேந்தர் / நிர்வாகப் பிரிவு (SW)' },
        living: { en: 'Academic Lecture Blocks (E)', ta: 'விரிவுரை வகுப்பறைகள் (E)' },
        children_bed: { en: 'Hostel & Placement Wing (NW)', ta: 'விடுதி & வேலைவாய்ப்புப் பிரிவு (NW)' },
        toilet: { en: 'Campus Restrooms (NW)', ta: 'வளாக கழிப்பறைகள் (NW)' },
      },
    },
    auditorium: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 100, h: 75, bw: 80, bh: 58 },
      unitLabelEn: 'Halls & Backstage', unitLabelTa: 'அரங்கம் & பின்மேடை',
      unitOptions: [
        { v: 1, en: 'Single Screen / Hall', ta: '1 திரை / அரங்கம்' },
        { v: 2, en: 'Auditorium + Green Rooms', ta: 'அரங்கம் + ஒப்பனை அறைகள்' },
        { v: 3, en: 'Auditorium + VIP Balcony', ta: 'அரங்கம் + VIP பால்கனி' },
        { v: 4, en: 'Grand Cultural Center', ta: 'பெரிய கலை அரங்கம்' },
      ],
      bathLabelEn: 'Guest Restrooms', bathLabelTa: 'பார்வையாளர் கழிப்பறை',
      sectionHeadingEn: 'AUDITORIUM / CINEMA THEATRE DIMENSIONS, STAGE, SEATING & FOYER ZONES',
      sectionHeadingTa: 'அரங்கம் / திரையரங்க அளவுகள், மேடை, இருக்கைகள் & வரவேற்பு',
      zoneLabels: {
        entrance: { en: 'Main Foyer & Audience Gate (E/N)', ta: 'பிரதான நுழைவு & ஃபாயர் (E/N)' },
        puja: { en: 'Box Office & Welcome Concourse (NE)', ta: 'டிக்கெட் கவுண்டர் & வரவேற்பு (NE)' },
        kitchen: { en: 'Concessions / Pantry & HVAC (SE)', ta: 'சிற்றுண்டி & ஏசி அறை (SE)' },
        master_bed: { en: 'Stage / Screen & Projection (SW)', ta: 'மேடை / திரை & ப்ரொஜெக்ஷன் (SW)' },
        living: { en: 'Grand Entry Lobby (E)', ta: 'பிரதான நுழைவு லாபி (E)' },
        children_bed: { en: 'Green Rooms & Backstage (NW)', ta: 'ஒப்பனை & பின்மேடை அறைகள் (NW)' },
        toilet: { en: 'Audience Restrooms (NW)', ta: 'பார்வையாளர் கழிப்பறை (NW)' },
      },
    },
    library: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 90, h: 70, bw: 70, bh: 54 },
      unitLabelEn: 'Galleries & Reading Wings', unitLabelTa: 'பிரிவுகள் & வாசிப்பு கூடம்',
      unitOptions: [
        { v: 1, en: 'Community Reading Hall', ta: 'சிறிய வாசிப்பு நூலகம்' },
        { v: 2, en: 'Reading + Archives', ta: 'வாசிப்பு + ஆவணக் காப்பகம்' },
        { v: 3, en: 'Library + Digital Seminar', ta: 'நூலகம் + டிஜிட்டல் பிரிவு' },
        { v: 4, en: 'Grand Museum / Library', ta: 'பெரிய நூலகம் / அருங்காட்சியகம்' },
      ],
      bathLabelEn: 'Visitor Restrooms', bathLabelTa: 'பார்வையாளர் கழிப்பறை',
      sectionHeadingEn: 'PUBLIC LIBRARY / MUSEUM DIMENSIONS, READING HALLS & ARCHIVE ZONES',
      sectionHeadingTa: 'பொது நூலகம் / அருங்காட்சியக அளவுகள், வாசிப்பு கூடம் & காப்பகம்',
      zoneLabels: {
        entrance: { en: 'Main Visitor Entrance (E/N)', ta: 'பார்வையாளர் நுழைவாயில் (E/N)' },
        puja: { en: 'Quiet Reading & Reference (NE)', ta: 'அமைதி வாசிப்புப் பகுதி (NE)' },
        kitchen: { en: 'Cafeteria / HVAC / Power (SE)', ta: 'சிற்றுண்டி / ஏசி / மின் (SE)' },
        master_bed: { en: 'Rare Archives & Heavy Vault (SW)', ta: 'அரிய ஆவணக் காப்பகம் (SW)' },
        living: { en: 'Main Stack / Exhibition Hall (E)', ta: 'பிரதான காட்சி / புத்தக கூடம் (E)' },
        children_bed: { en: 'Digital Media & Seminar (NW)', ta: 'டிஜிட்டல் & கருத்தரங்க அறை (NW)' },
        toilet: { en: 'Visitor Restrooms (NW)', ta: 'பார்வையாளர் கழிப்பறை (NW)' },
      },
    },
    dairy_farm: {
      isResidential: false,
      isVacantPlot: false,
      suggestedPlot: { w: 120, h: 90, bw: 96, bh: 72 },
      unitLabelEn: 'Sheds & Paddocks', unitLabelTa: 'கொட்டகை & பண்ணைப் பிரிவுகள்',
      unitOptions: [
        { v: 1, en: '1 Cattle / Poultry Shed', ta: '1 கால்நடை / கோழி கொட்டகை' },
        { v: 2, en: '2 Sheds + Milk Room', ta: '2 கொட்டகை + பால் அறை' },
        { v: 3, en: '3 Sheds + Feed Mill', ta: '3 கொட்டகை + தீவன ஆலை' },
        { v: 4, en: 'Integrated Agro Farm', ta: 'ஒருங்கிணைந்த விவசாயப் பண்ணை' },
      ],
      bathLabelEn: 'Worker / Utility', bathLabelTa: 'பணியாளர் வசதி',
      sectionHeadingEn: 'DAIRY / POULTRY / AGRO FARM DIMENSIONS, SHEDS, FODDER & WATER ZONES',
      sectionHeadingTa: 'பால் / கோழி / விவசாயப் பண்ணை அளவுகள், கொட்டகை & தீவன அமைப்பு',
      zoneLabels: {
        entrance: { en: 'Farm Main Vehicle Gate (E/N)', ta: 'பண்ணை பிரதான வாயில் (E/N)' },
        puja: { en: 'Borewell, Water Tank & Wash (NE)', ta: 'ஆழ்துளை கிணறு & நீர்த்தொட்டி (NE)' },
        kitchen: { en: 'Feed Mill / Boiler / Power (SE)', ta: 'தீவன ஆலை / மின் அறை (SE)' },
        master_bed: { en: 'Heavy Fodder Store & Owner (SW)', ta: 'தீவனக் கிடங்கு & உரிமையாளர் (SW)' },
        living: { en: 'Main Cattle / Poultry Shed (E)', ta: 'பிரதான கால்நடைக் கொட்டகை (E)' },
        children_bed: { en: 'Milk Collection & Dispatch (NW)', ta: 'பால் சேகரிப்பு & ஏற்றுமதி (NW)' },
        toilet: { en: 'Biogas / Waste & Restroom (NW)', ta: 'பயோகாஸ் / கழிவுப் பகுதி (NW)' },
      },
    },
  };

  return profiles[propertyType] || {
    isResidential: true,
    isVacantPlot: false,
    unitLabelEn: 'Bedrooms (BHK)', unitLabelTa: 'படுக்கையறைகள் (BHK)',
    unitOptions: [
      { v: 1, en: '1 BHK', ta: '1 BHK' },
      { v: 2, en: '2 BHK', ta: '2 BHK' },
      { v: 3, en: '3 BHK', ta: '3 BHK' },
      { v: 4, en: '4 BHK', ta: '4 BHK' },
    ],
    bathLabelEn: 'Bathrooms', bathLabelTa: 'குளியலறைகள்',
    sectionHeadingEn: 'SITE / PLOT DIMENSIONS, CONSTRUCTION AREA, NO. OF ROOMS & ROOM SIZES',
    sectionHeadingTa: 'மனை அளவு, கட்டிட அளவு, அறைகளின் எண்ணிக்கை & அறை அளவுகள்',
    zoneLabels: {},
  };
}

export function buildDefaultRoomsForPropertyType(propertyType = 'house', bhk = 2, numBathrooms = 2) {
  const base = buildDefaultRoomsForBhk(bhk, numBathrooms);
  const overrides = {
    hospital: {
      living:     { en: 'Waiting Lobby',         ta: 'காத்திருப்பு அறை',    length: 16, breadth: 11 },
      puja:       { en: 'Reception Desk',        ta: 'வரவேற்பு மேசை',      length: 8,  breadth: 6 },
      kitchen:    { en: 'Lab / Pharmacy',        ta: 'ஆய்வகம் / மருந்தகம்', length: 10, breadth: 8 },
      master_bed: { en: 'Chief Doctor Cabin',    ta: 'தலைமை மருத்துவர்',   length: 11, breadth: 11 },
      dining:     { en: 'Central Corridor / OPD', ta: 'மைய வழி / OPD',     length: 10, breadth: 10 },
      bed2:       { en: 'Patient Ward / Beds',   ta: 'நோயாளி வார்டு',      length: 11, breadth: 10 },
      bed3:       { en: 'Procedure / ICU',       ta: 'சிகிச்சை / ICU',      length: 11, breadth: 10 },
      bed4:       { en: 'Consultation Room 2',   ta: 'ஆலோசனை அறை 2',       length: 10, breadth: 10 },
      toilet1:    { en: `Restrooms (${numBathrooms})`, ta: `கழிப்பறைகள் (${numBathrooms})`, length: 8, breadth: 6 },
    },
    factory: {
      living:     { en: 'Admin & Reception',     ta: 'அலுவலகம் & வரவேற்பு', length: 16, breadth: 11 },
      puja:       { en: 'Puja / Security Desk',  ta: 'பூஜை / பாதுகாப்பு',    length: 6,  breadth: 6 },
      kitchen:    { en: 'Boiler / Transformer',  ta: 'பாய்லர் / மின்மாற்றி', length: 10, breadth: 8 },
      master_bed: { en: 'MD Cabin / Heavy Mach.', ta: 'MD & கனரக இயந்திரம்', length: 11, breadth: 11 },
      dining:     { en: 'Main Production Floor', ta: 'உற்பத்தித் தளம்',      length: 10, breadth: 10 },
      bed2:       { en: 'Finished Goods / Dispatch', ta: 'ஏற்றுமதிப் பகுதி', length: 11, breadth: 10 },
      bed3:       { en: 'Raw Material Store',    ta: 'மூலப்பொருள் கிடங்கு', length: 11, breadth: 10 },
      bed4:       { en: 'Quality Control (QA)',  ta: 'தரப் பரிசோதனை (QA)',  length: 10, breadth: 10 },
      toilet1:    { en: `Worker Restrooms (${numBathrooms})`, ta: `தொழிலாளர் கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    shed: {
      living:     { en: 'Open Work Floor',       ta: 'திறந்த பணித் தளம்',   length: 16, breadth: 11 },
      puja:       { en: 'Site Office / Puja',    ta: 'அலுவலகம் / பூஜை',    length: 6,  breadth: 6 },
      kitchen:    { en: 'Electrical / Welding',  ta: 'மின் / வெல்டிங்',     length: 10, breadth: 8 },
      master_bed: { en: 'Heavy Machinery Bay',   ta: 'கனரக இயந்திரப் பகுதி', length: 11, breadth: 11 },
      dining:     { en: 'Assembly / Center Bay', ta: 'மைய பணிப் பகுதி',    length: 10, breadth: 10 },
      bed2:       { en: 'Loading / Dispatch Bay', ta: 'லோடிங் / ஏற்றுமதி',  length: 11, breadth: 10 },
      bed3:       { en: 'Heavy Raw Stock',       ta: 'கனரக இருப்பு',       length: 11, breadth: 10 },
      bed4:       { en: 'Tool & Spare Room',     ta: 'கருவிகள் அறை',       length: 10, breadth: 10 },
      toilet1:    { en: `Washrooms (${numBathrooms})`, ta: `கழிப்பறைகள் (${numBathrooms})`, length: 8, breadth: 6 },
    },
    godown: {
      living:     { en: 'Packing & Checking',    ta: 'பேக்கிங் & சரிபார்ப்பு', length: 16, breadth: 11 },
      puja:       { en: 'Billing / Puja Desk',   ta: 'பில்லிங் / பூஜை',    length: 6,  breadth: 6 },
      kitchen:    { en: 'Electrical DB / Genset', ta: 'மின் பலகை / ஜெனரேட்டர்', length: 10, breadth: 8 },
      master_bed: { en: 'Heavy Stock Storage',   ta: 'கனரக இருப்புப் பகுதி', length: 11, breadth: 11 },
      dining:     { en: 'Central Loading Aisle', ta: 'மைய லோடிங் வழி',     length: 10, breadth: 10 },
      bed2:       { en: 'Fast-Moving / Dispatch', ta: 'விரைவு ஏற்றுமதி',    length: 11, breadth: 10 },
      bed3:       { en: 'Bulk Pallet Storage',   ta: 'மொத்த இருப்பு',       length: 11, breadth: 10 },
      bed4:       { en: 'Manager / Records',     ta: 'மேலாளர் / கணக்கு',    length: 10, breadth: 10 },
      toilet1:    { en: `Staff Restrooms (${numBathrooms})`, ta: `பணியாளர் கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    office: {
      living:     { en: 'Workstations Hall',     ta: 'பணியாளர் பகுதி',      length: 16, breadth: 11 },
      puja:       { en: 'Reception / Puja',      ta: 'வரவேற்பு / பூஜை',    length: 6,  breadth: 6 },
      kitchen:    { en: 'Server / Pantry / DB',  ta: 'சர்வர் / பேன்ட்ரி',   length: 10, breadth: 8 },
      master_bed: { en: 'MD / CEO Cabin',        ta: 'MD / CEO அறை',        length: 11, breadth: 11 },
      dining:     { en: 'Collaboration / Center', ta: 'மைய ஆலோசனைப் பகுதி', length: 10, breadth: 10 },
      bed2:       { en: 'Conference / Sales',    ta: 'கூட்ட அறை / விற்பனை', length: 11, breadth: 10 },
      bed3:       { en: 'Accounts / Manager',    ta: 'கணக்கு / மேலாளர்',    length: 11, breadth: 10 },
      bed4:       { en: 'HR / Meeting Cabin',    ta: 'HR / மீட்டிங் அறை',   length: 10, breadth: 10 },
      toilet1:    { en: `Washrooms (${numBathrooms})`, ta: `கழிப்பறைகள் (${numBathrooms})`, length: 8, breadth: 6 },
    },
    shop: {
      living:     { en: 'Main Display & Sales',  ta: 'பிரதான விற்பனைத் தளம்', length: 16, breadth: 11 },
      puja:       { en: 'Puja / Showcase',       ta: 'பூஜை / காட்சிப் பகுதி', length: 6,  breadth: 6 },
      kitchen:    { en: 'Electrical / Inverter', ta: 'மின் / இன்வெர்ட்டர்', length: 10, breadth: 8 },
      master_bed: { en: 'Owner & Cash Counter',  ta: 'உரிமையாளர் & பணப்பெட்டி', length: 11, breadth: 11 },
      dining:     { en: 'Customer Walkway',      ta: 'வாடிக்கையாளர் பகுதி', length: 10, breadth: 10 },
      bed2:       { en: 'Fast-Moving Stock',     ta: 'விரைவு விற்பனைப் பொருள்', length: 11, breadth: 10 },
      bed3:       { en: 'Heavy Stock Racks',     ta: 'கனரக இருப்பு ரேக்',   length: 11, breadth: 10 },
      bed4:       { en: 'Trial / Billing Desk',  ta: 'பில்லிங் மேசை',       length: 10, breadth: 10 },
      toilet1:    { en: `Restroom (${numBathrooms})`, ta: `கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    commercial: {
      living:     { en: 'Front Showroom Unit 1', ta: 'முன்புற ஷோரூம் 1',    length: 16, breadth: 11 },
      puja:       { en: 'Atrium / Reception',    ta: 'வரவேற்புப் பகுதி',    length: 6,  breadth: 6 },
      kitchen:    { en: 'Electrical / Panel Rm', ta: 'மின்மாற்றி அறை',      length: 10, breadth: 8 },
      master_bed: { en: 'Anchor Office / Admin', ta: 'முக்கிய அலுவலகம்',    length: 11, breadth: 11 },
      dining:     { en: 'Central Corridor',      ta: 'மைய நடைபாதை',        length: 10, breadth: 10 },
      bed2:       { en: 'Commercial Unit 2',     ta: 'வணிக யூனிட் 2',       length: 11, breadth: 10 },
      bed3:       { en: 'Commercial Unit 3',     ta: 'வணிக யூனிட் 3',       length: 11, breadth: 10 },
      bed4:       { en: 'Commercial Unit 4',     ta: 'வணிக யூனிட் 4',       length: 10, breadth: 10 },
      toilet1:    { en: `Common Restrooms (${numBathrooms})`, ta: `பொதுக் கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    hotel: {
      living:     { en: 'Main Dining Hall',      ta: 'பிரதான உணவுக் கூடம்', length: 16, breadth: 11 },
      puja:       { en: 'Reception / Welcome',   ta: 'வரவேற்பு மேசை',       length: 6,  breadth: 6 },
      kitchen:    { en: 'Commercial Kitchen',    ta: 'வணிக சமையலறை',        length: 10, breadth: 8 },
      master_bed: { en: 'Manager / Cash & Store', ta: 'மேலாளர் / பணப்பெட்டி', length: 11, breadth: 11 },
      dining:     { en: 'Family Dining Area',    ta: 'குடும்ப உணவுப் பகுதி', length: 10, breadth: 10 },
      bed2:       { en: 'Guest Suite / Cold Rm', ta: 'விருந்தினர் அறை',     length: 11, breadth: 10 },
      bed3:       { en: 'VIP Banquet / Suite',   ta: 'VIP அறை / ஹால்',      length: 11, breadth: 10 },
      bed4:       { en: 'Parcel / Takeaway',     ta: 'பார்சல் கவுண்டர்',    length: 10, breadth: 10 },
      toilet1:    { en: `Handwash & Restrooms (${numBathrooms})`, ta: `கைகழுவும் & கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    school: {
      living:     { en: 'Classroom Block A',     ta: 'வகுப்பறைப் பிரிவு A', length: 16, breadth: 11 },
      puja:       { en: 'Library / Prayer Hall', ta: 'நூலகம் / பிரார்த்தனை', length: 6,  breadth: 6 },
      kitchen:    { en: 'Computer / Science Lab', ta: 'கணினி / அறிவியல் ஆய்வகம்', length: 10, breadth: 8 },
      master_bed: { en: 'Principal Cabin',       ta: 'முதல்வர் அறை',        length: 11, breadth: 11 },
      dining:     { en: 'Assembly / Courtyard',  ta: 'மைய மைதானம் / கூடம்', length: 10, breadth: 10 },
      bed2:       { en: 'Classroom Block B',     ta: 'வகுப்பறைப் பிரிவு B', length: 11, breadth: 10 },
      bed3:       { en: 'Staff / Exam Room',     ta: 'ஆசிரியர் அறை',        length: 11, breadth: 10 },
      bed4:       { en: 'Activity / Smart Hall', ta: 'ஸ்மார்ட் வகுப்பறை',   length: 10, breadth: 10 },
      toilet1:    { en: `Student Restrooms (${numBathrooms})`, ta: `மாணவர் கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    mandapam: {
      living:     { en: 'Main Seating Hall',     ta: 'பிரதான மண்டபக் கூடம்', length: 16, breadth: 11 },
      puja:       { en: 'Welcome / Gift Desk',   ta: 'வரவேற்பு / பரிசு மேசை', length: 6,  breadth: 6 },
      kitchen:    { en: 'Catering Kitchen',      ta: 'பெரிய சமையலறை',       length: 10, breadth: 8 },
      master_bed: { en: 'Wedding Stage / Rooms', ta: 'திருமண மேடை / அறை',   length: 11, breadth: 11 },
      dining:     { en: 'Grand Dining Hall',     ta: 'பெரிய உணவுக் கூடம்',  length: 10, breadth: 10 },
      bed2:       { en: 'Bride & Groom Suites',  ta: 'மணமக்கள் அறைகள்',     length: 11, breadth: 10 },
      bed3:       { en: 'Store & Decor Room',    ta: 'அலங்கார & ஸ்டோர் அறை', length: 11, breadth: 10 },
      bed4:       { en: 'VIP Lounge',            ta: 'VIP ஓய்வறை',          length: 10, breadth: 10 },
      toilet1:    { en: `Guest Restrooms (${numBathrooms})`, ta: `விருந்தினர் கழிப்பறை (${numBathrooms})`, length: 8, breadth: 6 },
    },
    individual_plot: {
      living:     { en: 'East / North Open Zone', ta: 'கிழக்கு / வடக்கு திறந்த பகுதி', length: 16, breadth: 11 },
      puja:       { en: 'Eesanyam (NE) Light Zone', ta: 'ஈசான்ய மூலை (NE)', length: 6,  breadth: 6 },
      kitchen:    { en: 'Agni (SE) Utility Zone', ta: 'அக்னி மூலை (SE)',    length: 10, breadth: 8 },
      master_bed: { en: 'Nairuthi (SW) High Zone', ta: 'நைருதி உயர்ந்த பகுதி (SW)', length: 11, breadth: 11 },
      dining:     { en: 'Brahmasthanam (Center)', ta: 'பிரம்மஸ்தானம் (மையம்)', length: 10, breadth: 10 },
      bed2:       { en: 'Vayu (NW) Open Zone',   ta: 'வாயு மூலை (NW)',      length: 11, breadth: 10 },
      toilet1:    { en: 'NW Utility / Septic Zone', ta: 'வடமேற்கு கழிவுப் பகுதி', length: 8, breadth: 6 },
    },
    temple: {
      living:     { en: 'Maha Mandapam & Darshan', ta: 'மகா மண்டபம் & தரிசனம்',   length: 22, breadth: 16, color: '#FFEDD5', border: '#EA580C' },
      puja:       { en: 'Pushkarani / Theertha Tank', ta: 'புஷ்கரணி / தீர்த்தக் குளம்', length: 14, breadth: 10, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Madapalli / Yagasala (SE)', ta: 'மடப்பள்ளி / யாகசாலை',   length: 14, breadth: 12, color: '#FEE2E2', border: '#DC2626' },
      master_bed: { en: 'Garbhagriha (Main Sanctum)', ta: 'கருவறை (மூலவர் சன்னதி)', length: 18, breadth: 16, color: '#FEF3C7', border: '#D97706' },
      dining:     { en: 'Ardha Mandapam & Prakaram', ta: 'அர்த்த மண்டபம் & பிரகாரம்', length: 18, breadth: 16, color: '#FEF9C3', border: '#CA8A04' },
      bed2:       { en: 'Vahana & Utsava Mandapam', ta: 'வாகன & உற்சவ மண்டபம்',  length: 16, breadth: 12, color: '#EDE9FE', border: '#7C3AED' },
      bed3:       { en: 'Archakar & Trustee Office', ta: 'அர்ச்சகர் / அலுவலகம்',   length: 14, breadth: 12, color: '#F3E5D8', border: '#92400E' },
      bed4:       { en: 'Nandanavanam (Temple Garden)', ta: 'நந்தவனம் (பூந்தோட்டம்)', length: 14, breadth: 10, color: '#D1FAE5', border: '#059669' },
      staircase:  { en: 'Gopuram / Bell Tower Steps', ta: 'கோபுரப் படிக்கட்டு',   length: 10, breadth: 8 },
      toilet1:    { en: `Outer Devotee Washrooms (${numBathrooms})`, ta: `பக்தர் கழிப்பறை (${numBathrooms})`, length: 10, breadth: 8 },
    },
    ashram: {
      living:     { en: 'Dhyana & Yoga Satsang Hall', ta: 'தியான & யோகா கூடம்',   length: 24, breadth: 18, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Sanctuary & Lotus Pond', ta: 'தியான சன்னதி & குளம்',    length: 14, breadth: 12, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Yagna Shala & Annadanam', ta: 'யாகசாலை & அன்னதானம்',    length: 16, breadth: 14, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Guru Kutir / Acharya Hall', ta: 'குரு குடில் / ஆச்சார்யர்', length: 18, breadth: 16, color: '#FEF3C7', border: '#D97706' },
      dining:     { en: 'Open Satsang Courtyard',  ta: 'மைய தியான முற்றம்',       length: 20, breadth: 16, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: 'Sadhaka Guest Kutirs',    ta: 'சாதகர் தங்கும் குடில்கள்', length: 16, breadth: 14, color: '#EDE9FE', border: '#7C3AED' },
      bed3:       { en: 'Ayurveda & Healing Room', ta: 'ஆயுர்வேத சிகிச்சை அறை',   length: 16, breadth: 12, color: '#ECFCCB', border: '#65A30D' },
      bed4:       { en: 'Veda Library & Study',    ta: 'வேத நூலகம் & படிப்பு',    length: 16, breadth: 12, color: '#DBEAFE', border: '#2563EB' },
      toilet1:    { en: `Ashram Washrooms (${numBathrooms})`, ta: `குளியல் & கழிப்பறை (${numBathrooms})`, length: 10, breadth: 8 },
    },
    park: {
      living:     { en: 'Entry Plaza & Jogging Track', ta: 'நுழைவு முற்றம் & நடைபாதை', length: 30, breadth: 22, color: '#FEF3C7', border: '#D97706' },
      puja:       { en: 'Lotus Pond & Fountain (NE)', ta: 'தாமரை குளம் & நீரூற்று',  length: 24, breadth: 18, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Cafeteria & Utility Kiosk', ta: 'சிற்றுண்டி & மின் அறை',    length: 18, breadth: 16, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Rock Garden & Gazebo Mound', ta: 'பாறைத் தோட்டம் & மண்டபம்', length: 28, breadth: 22, color: '#F3E5D8', border: '#92400E' },
      dining:     { en: 'Central Open Lawn & Stage', ta: 'மைய புல்வெளி & அரங்கம்',   length: 34, breadth: 26, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: "Children's Play Zone",    ta: 'குழந்தைகள் விளையாட்டுப் பகுதி', length: 24, breadth: 18, color: '#FCE7F3', border: '#DB2777' },
      bed3:       { en: 'Botanical Nursery / Trees', ta: 'தாவரவியல் நர்சரி',        length: 22, breadth: 18, color: '#ECFCCB', border: '#65A30D' },
      bed4:       { en: 'Yoga & Senior Citizen Deck', ta: 'யோகா & மூத்தோர் பகுதி',   length: 22, breadth: 16, color: '#DBEAFE', border: '#2563EB' },
      staircase:  { en: 'Viewing Deck / Watchtower', ta: 'காட்சி கோபுரம்',          length: 12, breadth: 10 },
      toilet1:    { en: `Public Restrooms (${numBathrooms})`, ta: `பொதுக் கழிப்பறை (${numBathrooms})`, length: 14, breadth: 10 },
    },
    zoo: {
      living:     { en: 'Visitor Plaza & Ticket Hub', ta: 'பார்வையாளர் மையம் & டிக்கெட்', length: 46, breadth: 32, color: '#DBEAFE', border: '#2563EB' },
      puja:       { en: 'Aviary & Water Birds Lagoon', ta: 'பறவைகள் & நீர் குளம்',   length: 42, breadth: 30, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Reptile House & Feed Kitchen', ta: 'ஊர்வன & உணவு சமையலறை',  length: 36, breadth: 28, color: '#FEE2E2', border: '#DC2626' },
      master_bed: { en: 'Big Cats & Heavy Mammals', ta: 'சிங்கம், புலி & பெரிய விலங்குகள்', length: 50, breadth: 38, color: '#FEF3C7', border: '#D97706' },
      dining:     { en: 'Central Safari & Herbivores', ta: 'மைய சஃபாரி & தாவர உண்ணிகள்', length: 54, breadth: 40, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: 'Deer Park & Small Mammals', ta: 'மான் & சிறிய விலங்குகள்',  length: 42, breadth: 30, color: '#ECFCCB', border: '#65A30D' },
      bed3:       { en: 'Elephant & Rhino Enclosure', ta: 'யானை & காண்டாமிருகப் பகுதி', length: 42, breadth: 32, color: '#F3E5D8', border: '#92400E' },
      bed4:       { en: 'Vet Clinic & Research Wing', ta: 'கால்நடை மருத்துவமனை',      length: 36, breadth: 26, color: '#EDE9FE', border: '#7C3AED' },
      staircase:  { en: 'Safari Watchtower / Bridge', ta: 'சஃபாரி கண்காணிப்பு கோபுரம்', length: 20, breadth: 16 },
      toilet1:    { en: `Visitor Restrooms (${numBathrooms})`, ta: `பார்வையாளர் கழிப்பறை (${numBathrooms})`, length: 22, breadth: 14 },
    },
    theme_park: {
      living:     { en: 'Entry Promenade & Arcade', ta: 'நுழைவு & டிக்கெட் பகுதி',   length: 38, breadth: 26, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Wave Pool & Water Slides', ta: 'அலைக் குளம் & நீர் சறுக்கு', length: 36, breadth: 26, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Food Court & Pump Plant',  ta: 'உணவுக் கூடம் & மின் நிலையம்', length: 30, breadth: 24, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Mega Thrill Rides & Coaster', ta: 'பெரிய சாகச ராட்டினங்கள்', length: 42, breadth: 32, color: '#FEE2E2', border: '#DC2626' },
      dining:     { en: 'Central Carnival & Fountain', ta: 'மைய கொண்டாட்ட முற்றம்',  length: 40, breadth: 30, color: '#DBEAFE', border: '#2563EB' },
      bed2:       { en: 'Kids Splash & Family Rides', ta: 'குழந்தைகள் & குடும்பப் பகுதி', length: 34, breadth: 24, color: '#FCE7F3', border: '#DB2777' },
      bed3:       { en: '4D Theatre & VR Gaming',  ta: '4D சினிமா & கேமிங்',        length: 32, breadth: 24, color: '#EDE9FE', border: '#7C3AED' },
      bed4:       { en: 'Lockers & First-Aid Hub',  ta: 'லாக்கர் & முதலுதவி மையம்',  length: 28, breadth: 20, color: '#D1FAE5', border: '#059669' },
      staircase:  { en: 'Slide Tower & Skywalk',    ta: 'சறுக்கு கோபுரம்',          length: 18, breadth: 14 },
      toilet1:    { en: `Changing & Restrooms (${numBathrooms})`, ta: `உடைமாற்றும் & கழிப்பறை (${numBathrooms})`, length: 18, breadth: 14 },
    },
    stadium: {
      living:     { en: 'East Spectator Gallery',   ta: 'கிழக்கு பார்வையாளர் கேலரி', length: 42, breadth: 28, color: '#DBEAFE', border: '#2563EB' },
      puja:       { en: 'Swimming Pool & Aquatic',  ta: 'நீச்சல் குளம் & நீர்ப்பகுதி', length: 36, breadth: 26, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Floodlights / Cafeteria',  ta: 'மின் கட்டுப்பாடு / உணவகம்', length: 28, breadth: 24, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'VIP Pavilion & Grandstand', ta: 'VIP பெவிலியன் & மேடை',    length: 44, breadth: 32, color: '#FEF3C7', border: '#D97706' },
      dining:     { en: 'Main Sports Arena / Turf', ta: 'பிரதான விளையாட்டு மைதானம்', length: 56, breadth: 42, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: 'Player Lockers & Warm-Up', ta: 'வீரர்கள் உடைமாற்றும் அறை',  length: 34, breadth: 24, color: '#EDE9FE', border: '#7C3AED' },
      bed3:       { en: 'Indoor Gym & Badminton',   ta: 'உள்விளையாட்டு & ஜிம்',       length: 36, breadth: 26, color: '#ECFCCB', border: '#65A30D' },
      bed4:       { en: 'Media Box & Score Control', ta: 'மீடியா & ஸ்கோர் அறை',      length: 30, breadth: 22, color: '#F1F5F9', border: '#475569' },
      staircase:  { en: 'Gallery Ramps & Stairs',   ta: 'கேலரி படிக்கட்டுகள்',      length: 18, breadth: 14 },
      toilet1:    { en: `Spectator Restrooms (${numBathrooms})`, ta: `பார்வையாளர் கழிப்பறை (${numBathrooms})`, length: 20, breadth: 14 },
    },
    mall: {
      living:     { en: 'Fashion & Flagship Retail', ta: 'ஃபேஷன் & முக்கிய கடைகள்',  length: 34, breadth: 26, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Welcome Atrium & Fountain', ta: 'வரவேற்பு அட்ரியம்',       length: 26, breadth: 20, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Food Court & Kitchens',    ta: 'உணவுக் கூடம் & சமையலறை',   length: 28, breadth: 24, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Anchor Hypermarket (SW)',  ta: 'ஹைப்பர்மார்க்கெட் (SW)',    length: 38, breadth: 30, color: '#EDE9FE', border: '#7C3AED' },
      dining:     { en: 'Grand Central Atrium',     ta: 'மைய அட்ரியம் & எஸ்கலேட்டர்', length: 34, breadth: 28, color: '#DBEAFE', border: '#2563EB' },
      bed2:       { en: 'Fast-Moving Retail Wing',  ta: 'விரைவு விற்பனைக் கடைகள்',   length: 30, breadth: 22, color: '#D1FAE5', border: '#059669' },
      bed3:       { en: 'Multiplex Cinema & Gaming', ta: 'மல்டிப்ளெக்ஸ் சினிமா',     length: 32, breadth: 26, color: '#FCE7F3', border: '#DB2777' },
      bed4:       { en: 'Electronics & Boutiques',  ta: 'எலக்ட்ரானிக்ஸ் & பொட்டிக்', length: 28, breadth: 20, color: '#FEF3C7', border: '#D97706' },
      staircase:  { en: 'Escalators & Lift Core',   ta: 'எஸ்கலேட்டர் & லிப்ட்',     length: 16, breadth: 14 },
      toilet1:    { en: `Mall Restrooms & Care (${numBathrooms})`, ta: `மால் கழிப்பறை (${numBathrooms})`, length: 16, breadth: 12 },
    },
    resort: {
      living:     { en: 'Welcome Lounge & Deck',    ta: 'வரவேற்பு லவுஞ்ச்',         length: 28, breadth: 20, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Infinity Pool & Water (NE)', ta: 'நீச்சல் குளம் (NE)',     length: 24, breadth: 18, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Restaurant & Kitchen',     ta: 'உணவகம் & சமையலறை',         length: 22, breadth: 18, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Luxury Pool Villas (SW)',  ta: 'சொகுசு பூல் வில்லாக்கள்',  length: 30, breadth: 24, color: '#EDE9FE', border: '#7C3AED' },
      dining:     { en: 'Central Lawn & Gazebo',    ta: 'மைய தோட்டம் & அரங்கம்',    length: 28, breadth: 22, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: 'Ayurveda Spa & Cottages',  ta: 'ஆயுர்வேத ஸ்பா & குடில்',   length: 24, breadth: 18, color: '#ECFCCB', border: '#65A30D' },
      bed3:       { en: 'Banquet & Indoor Games',   ta: 'விருந்து & உள்விளையாட்டு', length: 24, breadth: 18, color: '#FCE7F3', border: '#DB2777' },
      bed4:       { en: 'Yoga Deck & Garden Suites', ta: 'யோகா & தோட்ட அறைகள்',     length: 22, breadth: 16, color: '#DBEAFE', border: '#2563EB' },
      toilet1:    { en: `Pool Changing & Wash (${numBathrooms})`, ta: `உடைமாற்றும் & கழிப்பறை (${numBathrooms})`, length: 14, breadth: 10 },
    },
    bank: {
      living:     { en: 'Customer / Display Hall',  ta: 'வாடிக்கையாளர் / காட்சி கூடம்', length: 20, breadth: 14, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Welcome Desk & Puja',      ta: 'வரவேற்பு & பூஜை',          length: 10, breadth: 8,  color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Server / UPS / Electrical', ta: 'சர்வர் / UPS / மின் அறை',  length: 12, breadth: 10, color: '#FEE2E2', border: '#DC2626' },
      master_bed: { en: 'Strong Room / Cash Vault', ta: 'பணப்பெட்டி / ஸ்ட்ராங் ரூம்', length: 16, breadth: 14, color: '#FEF3C7', border: '#D97706' },
      dining:     { en: 'Customer Waiting Lounge',  ta: 'காத்திருப்புப் பகுதி',      length: 14, breadth: 12, color: '#DBEAFE', border: '#2563EB' },
      bed2:       { en: 'Fast Counter / Loan Desk', ta: 'விரைவு சேவை / கடன் பிரிவு', length: 14, breadth: 10, color: '#D1FAE5', border: '#059669' },
      bed3:       { en: 'Branch Manager Cabin',     ta: 'கிளை மேலாளர் அறை',         length: 14, breadth: 10, color: '#EDE9FE', border: '#7C3AED' },
      bed4:       { en: 'Gold Assay / Locker Desk', ta: 'தங்க பரிசோதனை / லாக்கர்',   length: 12, breadth: 10, color: '#FFEDD5', border: '#EA580C' },
      toilet1:    { en: `Staff Restrooms (${numBathrooms})`, ta: `கழிப்பறைகள் (${numBathrooms})`, length: 8, breadth: 6 },
    },
    petrol_bunk: {
      living:     { en: 'Main Fuel Dispenser Canopy', ta: 'எரிபொருள் கேனோபி',       length: 28, breadth: 20, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'EV Charging & Air / Water', ta: 'EV சார்ஜிங் & காற்று/நீர்', length: 18, breadth: 14, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Electrical / Compressor / DG', ta: 'மின் / கம்ப்ரசர் / DG', length: 16, breadth: 14, color: '#FEE2E2', border: '#DC2626' },
      master_bed: { en: 'Underground Tanks & Office', ta: 'பூமிக்கடி டேங்க் & அலுவலகம்', length: 24, breadth: 18, color: '#F3E5D8', border: '#92400E' },
      dining:     { en: 'Vehicle Driveway Apron',   ta: 'வாகன வழித்தடம்',           length: 26, breadth: 20, color: '#F1F5F9', border: '#475569' },
      bed2:       { en: 'Convenience Mart & Lubes', ta: 'கன்வீனியன்ஸ் மார்ட்',       length: 20, breadth: 14, color: '#D1FAE5', border: '#059669' },
      bed3:       { en: 'Heavy Truck / Diesel Bay', ta: 'லாரி / டீசல் பகுதி',       length: 22, breadth: 16, color: '#FFEDD5', border: '#EA580C' },
      bed4:       { en: 'Billing & Cashier Cabin',  ta: 'பில்லிங் & பணப்பெட்டி',    length: 16, breadth: 12, color: '#DBEAFE', border: '#2563EB' },
      toilet1:    { en: `Customer Restrooms (${numBathrooms})`, ta: `வாடிக்கையாளர் கழிப்பறை (${numBathrooms})`, length: 12, breadth: 10 },
    },
    college: {
      living:     { en: 'Academic Lecture Blocks',  ta: 'விரிவுரை வகுப்பறைகள்',     length: 40, breadth: 28, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Central Library & Hub',    ta: 'மைய நூலகம்',              length: 30, breadth: 24, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Engg. Labs & Canteen',     ta: 'ஆய்வகங்கள் & கேன்டீன்',    length: 32, breadth: 24, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Chancellor / Admin Block', ta: 'வேந்தர் / நிர்வாகப் பிரிவு', length: 38, breadth: 28, color: '#EDE9FE', border: '#7C3AED' },
      dining:     { en: 'Central Quadrangle Lawn',  ta: 'மைய வளாக மைதானம்',        length: 42, breadth: 30, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: 'Hostel & Placement Wing',  ta: 'விடுதி & வேலைவாய்ப்பு',     length: 34, breadth: 24, color: '#DBEAFE', border: '#2563EB' },
      bed3:       { en: 'Auditorium & Seminar Hall', ta: 'கருத்தரங்க அரங்கம்',       length: 34, breadth: 26, color: '#FCE7F3', border: '#DB2777' },
      bed4:       { en: 'R&D & Computer Center',    ta: 'ஆராய்ச்சி & கணினி மையம்',   length: 30, breadth: 22, color: '#ECFCCB', border: '#65A30D' },
      toilet1:    { en: `Campus Restrooms (${numBathrooms})`, ta: `வளாக கழிப்பறை (${numBathrooms})`, length: 18, breadth: 12 },
    },
    auditorium: {
      living:     { en: 'Grand Foyer & Lobby',      ta: 'பிரதான நுழைவு லாபி',       length: 24, breadth: 18, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Box Office & Concourse',   ta: 'டிக்கெட் & வரவேற்பு',       length: 18, breadth: 14, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Concessions / Pantry / AC', ta: 'சிற்றுண்டி & ஏசி அறை',    length: 18, breadth: 14, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Stage / Screen & Proj.',   ta: 'மேடை / திரை & ப்ரொஜெக்ஷன்', length: 26, breadth: 20, color: '#EDE9FE', border: '#7C3AED' },
      dining:     { en: 'Main Seating Auditorium',  ta: 'பிரதான இருக்கை அரங்கம்',   length: 32, breadth: 24, color: '#FCE7F3', border: '#DB2777' },
      bed2:       { en: 'Green Rooms & Backstage',  ta: 'ஒப்பனை & பின்மேடை',        length: 20, breadth: 14, color: '#DBEAFE', border: '#2563EB' },
      bed3:       { en: 'VIP Balcony & Sound Room', ta: 'VIP பால்கனி & ஒலி அறை',    length: 20, breadth: 16, color: '#FEF3C7', border: '#D97706' },
      bed4:       { en: 'Pre-Function Lounge',      ta: 'ஓய்வு & சந்திப்பு கூடம்',  length: 18, breadth: 14, color: '#D1FAE5', border: '#059669' },
      toilet1:    { en: `Audience Restrooms (${numBathrooms})`, ta: `பார்வையாளர் கழிப்பறை (${numBathrooms})`, length: 14, breadth: 10 },
    },
    library: {
      living:     { en: 'Main Stack / Gallery',     ta: 'பிரதான புத்தக / காட்சி கூடம்', length: 26, breadth: 18, color: '#FEF9C3', border: '#CA8A04' },
      puja:       { en: 'Quiet Reading Hall (NE)',  ta: 'அமைதி வாசிப்பு கூடம்',     length: 20, breadth: 16, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Cafeteria / HVAC / Power', ta: 'சிற்றுண்டி / ஏசி / மின்',  length: 16, breadth: 14, color: '#FFEDD5', border: '#EA580C' },
      master_bed: { en: 'Rare Archives & Vault',    ta: 'அரிய ஆவணக் காப்பகம்',      length: 24, breadth: 18, color: '#F3E5D8', border: '#92400E' },
      dining:     { en: 'Central Atrium & Info',    ta: 'மைய அட்ரியம் & தகவல்',     length: 22, breadth: 18, color: '#DBEAFE', border: '#2563EB' },
      bed2:       { en: 'Digital Media & Seminar',  ta: 'டிஜிட்டல் & கருத்தரங்கம்',  length: 20, breadth: 14, color: '#EDE9FE', border: '#7C3AED' },
      bed3:       { en: 'Curator / Director Cabin', ta: 'இயக்குநர் அலுவலகம்',       length: 18, breadth: 14, color: '#FEF3C7', border: '#D97706' },
      bed4:       { en: "Children's & Periodicals", ta: 'சிறுவர் & இதழ்கள் பிரிவு',  length: 18, breadth: 14, color: '#D1FAE5', border: '#059669' },
      toilet1:    { en: `Visitor Restrooms (${numBathrooms})`, ta: `பார்வையாளர் கழிப்பறை (${numBathrooms})`, length: 12, breadth: 10 },
    },
    dairy_farm: {
      living:     { en: 'Main Cattle / Poultry Shed', ta: 'பிரதான கால்நடைக் கொட்டகை', length: 32, breadth: 22, color: '#ECFCCB', border: '#65A30D' },
      puja:       { en: 'Borewell & Water Tank (NE)', ta: 'ஆழ்துளை கிணறு & தொட்டி', length: 20, breadth: 16, color: '#CFFAFE', border: '#0891B2' },
      kitchen:    { en: 'Feed Mill / Boiler / Power', ta: 'தீவன ஆலை / மின் அறை',    length: 22, breadth: 18, color: '#FEE2E2', border: '#DC2626' },
      master_bed: { en: 'Heavy Fodder & Owner Cabin', ta: 'தீவனக் கிடங்கு & அலுவலகம்', length: 28, breadth: 22, color: '#FEF3C7', border: '#D97706' },
      dining:     { en: 'Open Grazing Paddock',     ta: 'மைய மேய்ச்சல் பகுதி',       length: 30, breadth: 22, color: '#D1FAE5', border: '#059669' },
      bed2:       { en: 'Milk Collection & Dispatch', ta: 'பால் சேகரிப்பு & ஏற்றுமதி', length: 24, breadth: 18, color: '#DBEAFE', border: '#2563EB' },
      bed3:       { en: 'Calving / Quarantine Barn', ta: 'தனிமைப்படுத்தும் கொட்டகை', length: 24, breadth: 18, color: '#F3E5D8', border: '#92400E' },
      bed4:       { en: 'Vet & Farm Tool Store',    ta: 'கால்நடை மருந்து & கருவிகள்', length: 20, breadth: 16, color: '#EDE9FE', border: '#7C3AED' },
      toilet1:    { en: `Biogas & Utility (${numBathrooms})`, ta: `பயோகாஸ் & பயன்பாடு (${numBathrooms})`, length: 14, breadth: 10 },
    },
  };

  const map = overrides[propertyType];
  if (!map) return base;
  return base.map((r) => (map[r.id] ? { ...r, ...map[r.id] } : r));
}

export function generateBestVastuFloorPlan({
  plotLength = 40,
  plotBreadth = 30,
  plotNorth = null,
  plotSouth = null,
  plotEast = null,
  plotWest = null,
  buildLength = 30,
  buildBreadth = 22,
  customSetbacks = null,
  facingDir = 'E',
  bhk = 2,
  numBathrooms = 2,
  stairLocation = 'inside',
  includePortico = true,
  porticoLength = 10,
  porticoBreadth = 6,
  includeParking = true,
  parkingLength = 14,
  parkingBreadth = 9,
  rooms = null,
  placements = null,
} = {}) {
  const nFt = Math.max(15, Number(plotNorth ?? plotLength) || 40);
  const sFt = Math.max(15, Number(plotSouth ?? plotLength) || 40);
  const eFt = Math.max(15, Number(plotEast ?? plotBreadth) || 30);
  const wFt = Math.max(15, Number(plotWest ?? plotBreadth) || 30);

  const pW = Math.max(nFt, sFt);
  const pH = Math.max(eFt, wFt);
  const minW = Math.min(nFt, sFt);
  const minH = Math.min(eFt, wFt);
  const bW = Math.min(minW - 2, Math.max(12, Number(buildLength) || 30));
  const bH = Math.min(minH - 2, Math.max(12, Number(buildBreadth) || 22));

  const plotArea = Math.round(((nFt + sFt) / 2) * ((eFt + wFt) / 2));
  const buildArea = Math.round(bW * bH);
  const coveragePct = Math.min(100, Math.round((buildArea / Math.max(1, plotArea)) * 100));

  const isRegularPlot = nFt === sFt && eFt === wFt;
  let plotShape = {
    regular: true,
    good: true,
    labelEn: nFt === eFt ? 'Regular Square Plot (Sama Chaturasra — Best)' : 'Regular Rectangular Plot (Ayata — Auspicious)',
    labelTa: nFt === eFt ? 'சம சதுர மனை (மிக உத்தமம்)' : 'சம செவ்வக மனை (சுபமானது)',
  };
  if (!isRegularPlot) {
    const neWider = nFt > sFt || eFt > wFt;
    plotShape = neWider
      ? {
          regular: false,
          good: true,
          labelEn: 'Irregular Plot (North/East Extended — Auspicious Vastu Growth)',
          labelTa: 'வடக்கு/கிழக்கு நீண்ட மனை (ஈசான்ய வளர்ச்சி — சுபம்)',
        }
      : {
          regular: false,
          good: false,
          labelEn: 'Irregular Plot (South/West Wider — Square Off Built-Up Rectangle)',
          labelTa: 'தெற்கு/மேற்கு அகன்ற மனை (கட்டிடத்தை நேர் செவ்வகமாக அமைக்கவும்)',
        };
  }

  // Classical Vastu Setbacks (or exact user-specified setbacks on all 4 sides)
  const horizMargin = Math.max(0, pW - bW);
  const vertMargin = Math.max(0, pH - bH);
  const autoEast = Number((horizMargin * 0.65).toFixed(1));
  const autoWest = Number((horizMargin * 0.35).toFixed(1));
  const autoNorth = Number((vertMargin * 0.65).toFixed(1));
  const autoSouth = Number((vertMargin * 0.35).toFixed(1));

  const hasCustomSb = customSetbacks && typeof customSetbacks === 'object' && customSetbacks.enabled;
  const northSetback = hasCustomSb ? Math.max(0, Number(customSetbacks.north) || 0) : autoNorth;
  const southSetback = hasCustomSb ? Math.max(0, Number(customSetbacks.south) || 0) : autoSouth;
  const eastSetback = hasCustomSb ? Math.max(0, Number(customSetbacks.east) || 0) : autoEast;
  const westSetback = hasCustomSb ? Math.max(0, Number(customSetbacks.west) || 0) : autoWest;
  const setbackVastuGood = northSetback >= southSetback && eastSetback >= westSetback;
  const openSetbackArea = Math.max(0, plotArea - buildArea);

  const rawRooms = Array.isArray(rooms) ? rooms : buildDefaultRoomsForBhk(bhk, numBathrooms);
  const activeRooms = stairLocation === 'outside' ? rawRooms.filter((r) => r.id !== 'staircase') : rawRooms;
  const byId = {};
  activeRooms.forEach((r) => {
    byId[r.id] = r;
  });

  const hasBed2 = Boolean(byId.bed2);
  const hasBed3 = Boolean(byId.bed3);
  const hasBed4 = Boolean(byId.bed4);

  // Use Main Entrance placement if provided, else plot facingDir
  const effectiveEntranceDir = placements?.entrance && placements.entrance !== 'C' ? placements.entrance : facingDir;

  const entranceMap = {
    E:  { side: 'E', labelEn: 'East Entrance (East–NE Uchcha Pada → Living Hall)',   labelTa: 'கிழக்கு தலைவாசல் (ஈசான்ய-கிழக்கு உச்சம் → வரவேற்பறை)' },
    NE: { side: 'E', labelEn: 'North-East Entrance (Eesanyam Uchcha → Living Hall)', labelTa: 'வடகிழக்கு தலைவாசல் (ஈசான்ய உச்சம் → வரவேற்பறை)' },
    N:  { side: 'N', labelEn: 'North Entrance (North–NE Uchcha Pada → Living Hall)', labelTa: 'வடக்கு தலைவாசல் (வடக்கு-ஈசான்ய உச்சம் → வரவேற்பறை)' },
    NW: { side: 'N', labelEn: 'North-West Entrance (North–Vayu Pada → Living Hall)', labelTa: 'வடமேற்கு தலைவாசல் (வடக்கு-வாயு பாகம் → வரவேற்பறை)' },
    W:  { side: 'W', labelEn: 'West Entrance (West–NW Uchcha Pada → Living Hall)',   labelTa: 'மேற்கு தலைவாசல் (மேற்கு-வடமேற்கு உச்சம் → வரவேற்பறை)' },
    S:  { side: 'S', labelEn: 'South Entrance (South–SE Uchcha Pada → Living Hall)', labelTa: 'தெற்கு தலைவாசல் (தெற்கு-அக்னி உச்சம் → வரவேற்பறை)' },
    SE: { side: 'S', labelEn: 'South-East Entrance (South–Agni Pada → Living Hall)', labelTa: 'தென்கிழக்கு தலைவாசல் (தெற்கு-அக்னி பாகம் → வரவேற்பறை)' },
    SW: { side: 'W', labelEn: 'West-Shifted Entrance (Avoid SW Corner → Living Hall)', labelTa: 'மேற்குப் பகுதி நுழைவு (தென்மேற்கு மூலை தவிர்க்கவும்)' },
  };
  const entrance = entranceMap[effectiveEntranceDir] || entranceMap[facingDir] || entranceMap.E;
  const side = entrance.side;

  // Helper: split total (e.g. 100) proportionally by weights with readable min/max bounds
  const splitProp = (weights, total = 100, minPct = 18) => {
    const safe = weights.map((w) => Math.max(1, Number(w) || 1));
    const sum = safe.reduce((a, b) => a + b, 0);
    let raw = safe.map((w) => Math.max(minPct, (w / sum) * total));
    const rawSum = raw.reduce((a, b) => a + b, 0);
    return raw.map((v) => Number(((v / rawSum) * total).toFixed(2)));
  };

  const dim = (id, key, fallback = 10) => Math.max(4, Number(byId[id]?.[key]) || fallback);

  // Build true-scale box whose displayed length × breadth & area ALWAYS match exact drawn feet (sum of widths = bW, sum of heights = bH!)
  const makeScaledBox = (r, xPct, yPct, wPct, hPct, zoneOverride) => {
    const x1Ft = Math.max(0, Math.min(bW, roundHalf((xPct / 100) * bW)));
    const x2Ft = Math.max(x1Ft + 2, Math.min(bW, roundHalf(((xPct + wPct) / 100) * bW)));
    const y1Ft = Math.max(0, Math.min(bH, roundHalf((yPct / 100) * bH)));
    const y2Ft = Math.max(y1Ft + 2, Math.min(bH, roundHalf(((yPct + hPct) / 100) * bH)));

    const sx = Number(((x1Ft / bW) * 100).toFixed(3));
    const sy = Number(((y1Ft / bH) * 100).toFixed(3));
    const sw = Number((((x2Ft - x1Ft) / bW) * 100).toFixed(3));
    const sh = Number((((y2Ft - y1Ft) / bH) * 100).toFixed(3));

    const hasPoly = Array.isArray(r.poly) && r.poly.length >= 4;
    const hasCustom = typeof r.customW === 'number' && typeof r.customH === 'number';
    let actualW = roundHalf(x2Ft - x1Ft);
    let actualH = roundHalf(y2Ft - y1Ft);
    let actualArea = Math.round(actualW * actualH);

    if (hasPoly) {
      const pb = getPolyBounds(r.poly);
      actualW = Math.max(2, pb.w);
      actualH = Math.max(2, pb.h);
      actualArea = Math.round(getPolyArea(r.poly));
    } else if (hasCustom) {
      actualW = Math.max(2, roundHalf(Math.min(bW, r.customW)));
      actualH = Math.max(2, roundHalf(Math.min(bH, r.customH)));
      actualArea = Math.round(actualW * actualH);
    }

    const lenP = getManaiyadiPalan(Math.round(actualW));
    const brP = getManaiyadiPalan(Math.round(actualH));

    return {
      ...r,
      zone: zoneOverride || r.zone,
      x: sx,
      y: sy,
      w: sw,
      h: sh,
      length: actualW,
      breadth: actualH,
      area: actualArea,
      manaiyadiGood: lenP.good && brP.good,
    };
  };

  const layoutBoxes = [];
  const pushBox = (id, x, y, w, h, zoneOverride) => {
    const r = byId[id];
    if (!r) return;
    // Subdivide bathroom slot cleanly when 2, 3, or 4 individual bathrooms exist!
    if (id === 'toilet1') {
      const bathList = ['toilet1', 'toilet2', 'toilet3', 'toilet4'].map((bid) => byId[bid]).filter(Boolean);
      if (bathList.length > 1) {
        const splitHoriz = w >= h;
        const step = (splitHoriz ? w : h) / bathList.length;
        bathList.forEach((br, idx) => {
          layoutBoxes.push(
            makeScaledBox(
              br,
              splitHoriz ? x + idx * step : x,
              splitHoriz ? y : y + idx * step,
              splitHoriz ? step : w,
              splitHoriz ? h : step,
              zoneOverride || br.zone
            )
          );
        });
        return;
      }
    }
    layoutBoxes.push(makeScaledBox(r, x, y, w, h, zoneOverride));
  };

  // Proportional South Row Height (Master Bed + Kitchen vs Upper Zone)
  const upperWeightH = Math.max(dim('bed2', 'breadth', 10) + dim('toilet1', 'breadth', 6) + dim('staircase', 'breadth', 6), dim('puja', 'breadth', 6) + dim('living', 'breadth', 11));
  const southWeightH = Math.max(dim('master_bed', 'breadth', 11), dim('kitchen', 'breadth', 8));
  const [topBandH, southBandH] = splitProp([upperWeightH, southWeightH], 100, 26);

  if (side === 'E') {
    // Proportional 3-column widths: West Strip | Center Dining | East Living+Puja
    const hasStairIn = Boolean(byId.staircase);
    const wColWeight = hasBed2 ? Math.max(dim('bed2', 'length', 11), dim('toilet1', 'length', 8)) : Math.max(dim('toilet1', 'length', 8), hasStairIn ? dim('staircase', 'length', 10) : 8);
    const cColWeight = dim('dining', 'length', 10);
    const eColWeight = Math.max(dim('living', 'length', 16), dim('puja', 'length', 6));
    const [wW, cW, eW] = splitProp([wColWeight, cColWeight, eColWeight], 100, 22);

    if (hasBed2) {
      if (hasStairIn) {
        const [b2H, tH, stH] = splitProp([dim('bed2', 'breadth', 10), dim('toilet1', 'breadth', 6), dim('staircase', 'breadth', 6)], topBandH, 14);
        pushBox('bed2', 0, 0, wW, b2H, 'NW');
        pushBox('toilet1', 0, b2H, wW, tH, 'NW/W');
        pushBox('staircase', 0, b2H + tH, wW, stH, 'W');
      } else {
        const [b2H, tH] = splitProp([dim('bed2', 'breadth', 10), dim('toilet1', 'breadth', 6)], topBandH, 22);
        pushBox('bed2', 0, 0, wW, b2H, 'NW');
        pushBox('toilet1', 0, b2H, wW, tH, 'NW/W');
      }
    } else if (hasStairIn) {
      const [tH, stH] = splitProp([dim('toilet1', 'breadth', 6), dim('staircase', 'breadth', 6)], topBandH, 24);
      pushBox('toilet1', 0, 0, wW, tH, 'NW');
      pushBox('staircase', 0, tH, wW, stH, 'W');
    } else {
      pushBox('toilet1', 0, 0, wW, topBandH, 'NW/W');
    }

    if (hasBed4) {
      const [b4H, dinH] = splitProp([dim('bed4', 'breadth', 10), dim('dining', 'breadth', 10)], topBandH, 24);
      pushBox('bed4', wW, 0, cW, b4H, 'N');
      pushBox('dining', wW, b4H, cW, dinH, 'C');
    } else {
      pushBox('dining', wW, 0, cW, topBandH, 'C');
    }

    const [pujaH, livH] = splitProp([dim('puja', 'breadth', 6), dim('living', 'breadth', 11)], topBandH, 18);
    pushBox('puja', wW + cW, 0, eW, pujaH, 'NE');
    pushBox('living', wW + cW, pujaH, eW, livH, 'E');

    // South Row proportional widths
    if (hasBed3) {
      const [mW, b3W, kW] = splitProp([dim('master_bed', 'length', 11), dim('bed3', 'length', 11), dim('kitchen', 'length', 10)], 100, 22);
      pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
      pushBox('bed3', mW, topBandH, b3W, southBandH, 'S');
      pushBox('kitchen', mW + b3W, topBandH, kW, southBandH, 'SE');
    } else {
      const [mW, kW] = splitProp([dim('master_bed', 'length', 11), dim('kitchen', 'length', 10)], 100, 28);
      pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
      pushBox('kitchen', mW, topBandH, kW, southBandH, 'SE');
    }
  } else if (side === 'N') {
    const [nRowH, midRowH] = splitProp([Math.max(dim('living', 'breadth', 11), dim('puja', 'breadth', 6)), Math.max(dim('dining', 'breadth', 10), dim('toilet1', 'breadth', 6) + dim('staircase', 'breadth', 6))], topBandH, 24);
    if (hasBed2) {
      const [b2W, livW, pW] = splitProp([dim('bed2', 'length', 11), dim('living', 'length', 16), dim('puja', 'length', 6)], 100, 20);
      pushBox('bed2', 0, 0, b2W, nRowH, 'NW');
      pushBox('living', b2W, 0, livW, nRowH, 'N');
      pushBox('puja', b2W + livW, 0, pW, nRowH, 'NE');

      const wStrip = Math.min(34, Math.max(22, b2W * 0.85));
      if (byId.staircase) {
        const [tH, stH] = splitProp([dim('toilet1', 'breadth', 6), dim('staircase', 'breadth', 6)], midRowH, 14);
        pushBox('toilet1', 0, nRowH, wStrip, tH, 'NW/W');
        pushBox('staircase', 0, nRowH + tH, wStrip, stH, 'W');
      } else {
        pushBox('toilet1', 0, nRowH, wStrip, midRowH, 'NW/W');
      }
      if (hasBed4) {
        const [dW, b4W] = splitProp([dim('dining', 'length', 10), dim('bed4', 'length', 10)], 100 - wStrip, 22);
        pushBox('dining', wStrip, nRowH, dW, midRowH, 'C');
        pushBox('bed4', wStrip + dW, nRowH, b4W, midRowH, 'E');
      } else {
        pushBox('dining', wStrip, nRowH, 100 - wStrip, midRowH, 'C/E');
      }
    } else {
      const [tW, livW, pW] = splitProp([dim('toilet1', 'length', 8), dim('living', 'length', 16), dim('puja', 'length', 6)], 100, 20);
      pushBox('toilet1', 0, 0, tW, nRowH, 'NW');
      pushBox('living', tW, 0, livW, nRowH, 'N');
      pushBox('puja', tW + livW, 0, pW, nRowH, 'NE');
      pushBox('staircase', 0, nRowH, tW, midRowH, 'W');
      pushBox('dining', tW, nRowH, 100 - tW, midRowH, 'C/E');
    }
    if (hasBed3) {
      const [mW, b3W, kW] = splitProp([dim('master_bed', 'length', 11), dim('bed3', 'length', 11), dim('kitchen', 'length', 10)], 100, 22);
      pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
      pushBox('bed3', mW, topBandH, b3W, southBandH, 'S');
      pushBox('kitchen', mW + b3W, topBandH, kW, southBandH, 'SE');
    } else {
      const [mW, kW] = splitProp([dim('master_bed', 'length', 11), dim('kitchen', 'length', 10)], 100, 28);
      pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
      pushBox('kitchen', mW, topBandH, kW, southBandH, 'SE');
    }
  } else if (side === 'W') {
    const [wW, cW, eW] = splitProp([dim('living', 'length', 16), dim('dining', 'length', 10), dim('puja', 'length', 6) + 4], 100, 22);
    const [livH, tH] = splitProp([dim('living', 'breadth', 11), dim('toilet1', 'breadth', 6)], topBandH, 20);
    pushBox('living', 0, 0, wW, livH, 'W/NW');
    pushBox('toilet1', 0, livH, wW, tH, 'W');
    if (hasBed2) {
      const [b2H, dinH] = splitProp([dim('bed2', 'breadth', 10), dim('dining', 'breadth', 10)], topBandH, 24);
      pushBox('bed2', wW, 0, cW, b2H, 'N');
      pushBox('dining', wW, b2H, cW, dinH, 'C');
      if (hasBed4 || byId.staircase) {
        const [pH2, stH] = splitProp([dim('puja', 'breadth', 6), dim(hasBed4 ? 'bed4' : 'staircase', 'breadth', 8)], topBandH, 22);
        pushBox('puja', wW + cW, 0, eW, pH2, 'NE');
        pushBox(hasBed4 ? 'bed4' : 'staircase', wW + cW, pH2, eW, stH, 'E');
      } else {
        pushBox('puja', wW + cW, 0, eW, topBandH, 'NE');
      }
    } else {
      pushBox('dining', wW, 0, cW, topBandH, 'C/N');
      const [pH2, stH] = splitProp([dim('puja', 'breadth', 6), dim('staircase', 'breadth', 6)], topBandH, 22);
      pushBox('puja', wW + cW, 0, eW, pH2, 'NE');
      pushBox('staircase', wW + cW, pH2, eW, stH, 'E');
    }
    if (hasBed3) {
      const [mW, b3W, kW] = splitProp([dim('master_bed', 'length', 11), dim('bed3', 'length', 11), dim('kitchen', 'length', 10)], 100, 22);
      pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
      pushBox('bed3', mW, topBandH, b3W, southBandH, 'S');
      pushBox('kitchen', mW + b3W, topBandH, kW, southBandH, 'SE');
    } else {
      const [mW, kW] = splitProp([dim('master_bed', 'length', 11), dim('kitchen', 'length', 10)], 100, 28);
      pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
      pushBox('kitchen', mW, topBandH, kW, southBandH, 'SE');
    }
  } else {
    // SOUTH / SE FACING: SW Master Bed + S Living Hall (receives South Entrance!) + SE Kitchen
    const [nRowH, midRowH] = splitProp([dim('bed2', 'breadth', 10), dim('dining', 'breadth', 10)], topBandH, 24);
    if (hasBed2) {
      const [b2W, pW] = splitProp([dim('bed2', 'length', 11), dim('puja', 'length', 6) + 4], 100, 26);
      pushBox('bed2', 0, 0, b2W, nRowH, 'NW/N');
      pushBox('puja', b2W, 0, pW, nRowH, 'NE');
      const wStrip = 28;
      if (byId.staircase) {
        const [tH, stH] = splitProp([dim('toilet1', 'breadth', 6), dim('staircase', 'breadth', 6)], midRowH, 14);
        pushBox('toilet1', 0, nRowH, wStrip, tH, 'NW/W');
        pushBox('staircase', 0, nRowH + tH, wStrip, stH, 'W');
      } else {
        pushBox('toilet1', 0, nRowH, wStrip, midRowH, 'NW/W');
      }
      pushBox('dining', wStrip, nRowH, 100 - wStrip, midRowH, 'C');
    } else {
      const [tH, stH] = splitProp([dim('toilet1', 'breadth', 6), dim('staircase', 'breadth', 6)], topBandH, 24);
      pushBox('toilet1', 0, 0, 28, tH, 'NW');
      pushBox('staircase', 0, tH, 28, stH, 'W');
      pushBox('dining', 28, 0, 44, topBandH, 'C/N');
      pushBox('puja', 72, 0, 28, topBandH, 'NE');
    }
    const [mW, livW, kW] = splitProp([dim('master_bed', 'length', 11), dim('living', 'length', 16), dim('kitchen', 'length', 10)], 100, 24);
    pushBox('master_bed', 0, topBandH, mW, southBandH, 'SW');
    pushBox('living', mW, topBandH, livW, southBandH, 'S');
    pushBox('kitchen', mW + livW, topBandH, kW, southBandH, 'SE');
  }

  // Include any user-added custom rooms / bathrooms / spaces so they render & check Manaiyadi live!
  const pushedIds = new Set(layoutBoxes.map((b) => b.id));
  let customIdx = 0;
  activeRooms.forEach((r) => {
    if (pushedIds.has(r.id)) return;
    const defW = Math.min(35, Math.max(16, Math.round(((Number(r.length) || 8) / bW) * 100)));
    const defH = Math.min(35, Math.max(16, Math.round(((Number(r.breadth) || 8) / bH) * 100)));
    const ox = (customIdx * 11) % Math.max(10, 100 - defW);
    const oy = (customIdx * 13) % Math.max(10, 100 - defH);
    layoutBoxes.push(makeScaledBox(r, ox, oy, defW, defH, r.zone));
    customIdx += 1;
  });

  const totalRoomArea = layoutBoxes.reduce((sum, b) => sum + (Number(b.area) || 0), 0);
  const areaFits = totalRoomArea <= buildArea * 1.15;

  const buildLenPalan = getManaiyadiPalan(bW);
  const buildBrPalan = getManaiyadiPalan(bH);

  // External & Roof Utility Placements synced live with the 10-Zone dropdowns
  const utilities = {
    borewell: placements?.borewell || 'NE',
    septic: placements?.toilet || 'NW',
    oht: placements?.overhead_tank || 'SW',
  };

  return {
    plotW: pW,
    plotH: pH,
    plotSides: { north: nFt, south: sFt, east: eFt, west: wFt },
    plotShape,
    buildW: bW,
    buildH: bH,
    plotArea,
    buildArea,
    totalRoomArea,
    areaFits,
    coveragePct,
    setbacks: {
      north: northSetback,
      east: eastSetback,
      south: southSetback,
      west: westSetback,
      isCustom: Boolean(hasCustomSb),
      vastuGood: setbackVastuGood,
      openArea: openSetbackArea,
    },
    stairLocation,
    portico: includePortico ? { length: Math.max(4, Number(porticoLength) || 10), breadth: Math.max(3, Number(porticoBreadth) || 6) } : null,
    parking: includeParking ? { length: Math.max(6, Number(parkingLength) || 14), breadth: Math.max(5, Number(parkingBreadth) || 9) } : null,
    buildLenPalan,
    buildBrPalan,
    entrance,
    layoutBoxes,
    utilities,
  };
}

// ============================================================================
// ADVANCED SITE, PLOT, 32-PADA GATE, 16-ZONE MAHAVASTU & MUHURTHAM ENGINE
// ============================================================================

export const PLOT_SHAPE_OPTIONS = [
  { id: 'rectangular', score: 100, status: 'best', en: 'Rectangular (Ayata — Vastu Best)', ta: 'செவ்வகம் (ஆயத மனை — உத்தமம்)', remedyEn: 'Ideal balanced shape for residential & commercial prosperity.', remedyTa: 'குடியிருப்பு மற்றும் வணிகத்திற்கு மிகச் சிறந்த சமச்சீர் மனை.' },
  { id: 'square', score: 100, status: 'best', en: 'Square (Chaturasra — Vastu Best)', ta: 'சதுரம் (சதுரஸ்ர மனை — உத்தமம்)', remedyEn: 'Harmonious 4-corner stability & spiritual growth.', remedyTa: 'நான்கு மூலைகளும் சமமாக அமைந்து நிலையான வளம் தரும்.' },
  { id: 'ne_extended', score: 95, status: 'best', en: 'North-East Extended (Ishanya Vriddhi ✓)', ta: 'வடகிழக்கு நீட்சி (ஈசான்ய விருத்தி ✓)', remedyEn: 'Highly auspicious extension; keep NE light, open, or add water body.', remedyTa: 'மிகவும் சுபமான நீட்சி; வடகிழக்கை திறந்தவெளியாக அல்லது நீரூற்றாக வைக்கவும்.' },
  { id: 'gomukhi', score: 85, status: 'good', en: 'Gomukhi (Narrow Front, Wide Back)', ta: 'கோமுகி மனை (முன்புறம் குறுகல், பின்புறம் அகலம்)', remedyEn: 'Very good for homes when road is on South/West; plant Tulsi & keep NE square.', remedyTa: 'குடியிருப்புக்கு நலம்; வடகிழக்கு மூலையை சதுரமாக்கி துளசி வளர்க்கவும்.' },
  { id: 'shermukhi', score: 75, status: 'good', en: 'Shermukhi / Simhamukhi (Wide Front, Narrow Back)', ta: 'சிம்மமுகி மனை (முன்புறம் அகலம், பின்புறம் குறுகல்)', remedyEn: 'Excellent for shops/business; for residence, balance rear compound wall with greenery.', remedyTa: 'கடை / வணிகத்திற்கு சிறந்தது; வீட்டிற்கு பின்புற சுவரை நேராக்கி செடிகள் வைக்கவும்.' },
  { id: 'se_extended', score: 50, status: 'dosha', en: 'South-East Extended (Agni Vriddhi)', ta: 'தென்கிழக்கு நீட்சி (அக்னி விருத்தி)', remedyEn: 'Use copper wire/strip boundary partitioning to square off SE extension; avoid water in SE.', remedyTa: 'தென்கிழக்கு நீட்சியை செம்புப் பட்டை மூலம் சதுரமாகப் பிரித்து, அங்கு நீர் தவிர்க்கவும்.' },
  { id: 'nw_extended', score: 55, status: 'dosha', en: 'North-West Extended (Vayu Vriddhi)', ta: 'வடமேற்கு நீட்சி (வாயு விருத்தி)', remedyEn: 'Use brass/white-metal partition strip & keep NW light; install Vayu Yantra.', remedyTa: 'வடமேற்கில் பித்தளை பட்டை பிரிப்பு & வாயு யந்திரம் அமைக்கவும்.' },
  { id: 'sw_extended', score: 35, status: 'dosha', en: 'South-West Extended (Nairutya Dosha)', ta: 'தென்மேற்கு நீட்சி (நைருதி தோஷம்)', remedyEn: 'High-priority correction: separate SW extra triangle with lead/brass strip & raise NE balance.', remedyTa: 'தென்மேற்கு நீட்சியை பித்தளை/ஈயப் பட்டையால் பிரித்து, தோட்டமாக மட்டும் பயன்படுத்தவும்.' },
  { id: 'l_shape_ne_cut', score: 30, status: 'dosha', en: 'L-Shape / North-East Cut (Ishanya Cut)', ta: 'L-வடிவம் / வடகிழக்கு வெட்டு (ஈசான்ய குறைவு)', remedyEn: 'Place 2 full-wall mirrors facing NE, crystal pyramid & brass Ishanya Yantra to energetically extend NE.', remedyTa: 'வடகிழக்கு சுவரில் கண்ணாடி, படிக பிரமிடு & ஈசான்ய யந்திரம் அமைத்து சக்தியை நீட்டிக்கவும்.' },
  { id: 'l_shape_sw_cut', score: 40, status: 'dosha', en: 'L-Shape / South-West Cut (Nairutya Cut)', ta: 'L-வடிவம் / தென்மேற்கு வெட்டு', remedyEn: 'Place heavy yellow/earth-tone stones, Vastu Lead/Brass Pyramids & yellow tape along SW edge.', remedyTa: 'தென்மேற்கில் மஞ்சள்/பூமி நிறம், கனமான கல் & பித்தளை வாஸ்து பிரமிடு அமைக்கவும்.' },
];

export const VEEDHI_SHOOLA_OPTIONS = [
  { id: 'none', status: 'best', en: 'No Road Thrust (Normal Road)', ta: 'வீதிக்குத்து இல்லை (சாதாரண சாலை)', effectEn: 'Clean, unobstructed street alignment.', effectTa: 'தடையற்ற சுபமான சாலை அமைப்பு.' },
  { id: 'N_NE', status: 'best', en: 'North-North-East (N-NE) Road Hit — Uchcha ✓', ta: 'வடக்கு-வடகிழக்கு வீதிக்குத்து (உச்சம் ✓)', effectEn: 'Auspicious! Brings wealth, spiritual growth & recognition.', effectTa: 'உத்தமம்! செல்வம், புகழ் மற்றும் வளர்ச்சியைத் தரும்.' },
  { id: 'E_NE', status: 'best', en: 'East-North-East (E-NE) Road Hit — Uchcha ✓', ta: 'கிழக்கு-வடகிழக்கு வீதிக்குத்து (உச்சம் ✓)', effectEn: 'Auspicious! Brings fame, career growth & family prosperity.', effectTa: 'உத்தமம்! தொழில் வளர்ச்சி மற்றும் குடும்ப முன்னேற்றம் தரும்.' },
  { id: 'S_SE', status: 'good', en: 'South-South-East (S-SE) Road Hit — Uchcha ✓', ta: 'தெற்கு-தென்கிழக்கு வீதிக்குத்து (உச்சம் ✓)', effectEn: 'Favorable for business cashflow, courage & hospitality.', effectTa: 'வணிகம் மற்றும் பணப்புழக்கத்திற்கு நன்மை தரும்.' },
  { id: 'W_NW', status: 'good', en: 'West-North-West (W-NW) Road Hit — Uchcha ✓', ta: 'மேற்கு-வடமேற்கு வீதிக்குத்து (உச்சம் ✓)', effectEn: 'Favorable for trade, travel & public networking.', effectTa: 'வியாபாரம், பயணம் மற்றும் மக்கள் தொடர்புக்கு நலம்.' },
  { id: 'E_SE', status: 'dosha', en: 'East-South-East (E-SE) Road Hit — Neecha !', ta: 'கிழக்கு-தென்கிழக்கு வீதிக்குத்து (நீசம் !)', effectEn: 'Can cause disputes/fire stress. Remedy: Convex Bagua/Vastu mirror + Copper Sun & tall hedge.', effectTa: 'தீ/சச்சரவு தவிர்க்க: வாஸ்து கண்ணாடி, செம்பு சூரியன் & அடர்த்தியான செடி வேலி அமைக்கவும்.' },
  { id: 'S_SW', status: 'dosha', en: 'South-South-West (S-SW) Road Hit — Neecha !', ta: 'தெற்கு-தென்மேற்கு வீதிக்குத்து (நீசம் !)', effectEn: 'Health/stability drain. Remedy: Solid compound wall, Panchamukhi Hanuman & Lead/Brass Pyramid.', effectTa: 'உடல்நலக் காப்புக்கு: உறுதியான சுற்றுச்சுவர், பஞ்சமுக ஆஞ்சநேயர் & பித்தளை பிரமிடு அமைக்கவும்.' },
  { id: 'W_SW', status: 'dosha', en: 'West-South-West (W-SW) Road Hit — Neecha !', ta: 'மேற்கு-தென்மேற்கு வீதிக்குத்து (நீசம் !)', effectEn: 'Financial leakage risk. Remedy: High solid wall (no gate at hit point) + Vastu Copper Strip.', effectTa: 'பண விரயம் தவிர்க்க: அந்த இடத்தில் கேட் தவிர்த்து உயரமான சுவர் & செம்புப் பட்டை அமைக்கவும்.' },
  { id: 'N_NW', status: 'dosha', en: 'North-North-West (N-NW) Road Hit — Neecha !', ta: 'வடக்கு-வடமேற்கு வீதிக்குத்து (நீசம் !)', effectEn: 'Restlessness/legal friction. Remedy: Brass Vastu Mirror + Ganesha/Swastik on outer wall.', effectTa: 'மன அமைதிக்கு: வெளிச்சுவரில் வாஸ்து கண்ணாடி, விநாயகர் & ஸ்வஸ்திக் அமைக்கவும்.' },
];

export const PLOT_SLOPE_OPTIONS = [
  { id: 'SW_to_NE', status: 'best', en: 'High SW → Low NE (Vastu Best ✓)', ta: 'தென்மேற்கு உயர்வு → வடகிழக்கு தாழ்வு (உத்தமம் ✓)', noteEn: 'Natural rainwater drains toward N/E/NE — ideal wealth & health flow.', noteTa: 'மழைநீர் வடகிழக்காக வடிவது செல்வம் & ஆரோக்கியத்திற்கு உத்தமம்.' },
  { id: 'flat', status: 'good', en: 'Level / Flat Plot (Balanced)', ta: 'சமதள மனை (சமநிலை)', noteEn: 'Balanced; design final flooring with gentle 1–2" drainage slope toward NE.', noteTa: 'சமமான மனை; தரை அமைக்கும்போது வடகிழக்கு நோக்கி மென்மையான சரிவு தரவும்.' },
  { id: 'S_to_N', status: 'best', en: 'High South → Low North (Good ✓)', ta: 'தெற்கு உயர்வு → வடக்கு தாழ்வு (சுபம் ✓)', noteEn: 'Favorable for career & financial inflow.', noteTa: 'பணவரவு மற்றும் தொழில் வளர்ச்சிக்கு சுபமானது.' },
  { id: 'W_to_E', status: 'best', en: 'High West → Low East (Good ✓)', ta: 'மேற்கு உயர்வு → கிழக்கு தாழ்வு (சுபம் ✓)', noteEn: 'Favorable for reputation, children & sunrise energy.', noteTa: 'புகழ், சந்ததி மற்றும் சூரிய சக்திக்கு சுபமானது.' },
  { id: 'NE_to_SW', status: 'dosha', en: 'High NE → Low SW (Dosha !)', ta: 'வடகிழக்கு உயர்வு → தென்மேற்கு தாழ்வு (தோஷம் !)', noteEn: 'Correct by earth-filling SW higher than NE & routing rainwater drain to NE/N.', noteTa: 'தென்மேற்கில் மண் நிரப்பி உயர்த்தி, மழைநீர் வடகிழக்காக செல்ல அமைக்கவும்.' },
  { id: 'N_to_S', status: 'dosha', en: 'High North → Low South (Dosha !)', ta: 'வடக்கு உயர்வு → தெற்கு தாழ்வு (தோஷம் !)', noteEn: 'Raise South plinth level & prevent rainwater stagnation on South side.', noteTa: 'தெற்கு அடித்தளத்தை உயர்த்தி, தெற்கில் நீர் தேங்காமல் அமைக்கவும்.' },
];

export const COMPOUND_WALL_OPTIONS = [
  { id: 'SW_higher', status: 'best', en: 'S & W Thicker/Higher than N & E (Vastu Best ✓)', ta: 'தெற்கு & மேற்கு சுவர் உயரம்/கனம் அதிகம் (உத்தமம் ✓)' },
  { id: 'uniform', status: 'good', en: 'Uniform Height All 4 Sides (Acceptable)', ta: 'நான்கு பக்கமும் சம உயரம் (மிதமானது)' },
  { id: 'NE_higher', status: 'dosha', en: 'N & E Higher than S & W (Dosha — Raise S/W)', ta: 'வடக்கு & கிழக்கு உயரம் அதிகம் (தோஷம் — S/W உயர்த்தவும்)' },
  { id: 'none', status: 'good', en: 'No Compound Wall Yet (Open Plot / Apartment)', ta: 'சுற்றுச்சுவர் இல்லை (திறந்த மனை / அடுக்குமாடி)' },
];

// Classical 32-Pada Main Entrance Gate Analyzer (8 Padas per Cardinal Side)
const GATE_PADAS_BY_SIDE = {
  E: [
    { pada: 1, code: 'E1', name: 'Shikhi', ta: 'சிகி (E1)', status: 'dosha', resultEn: 'Fire/accident risk — shift to E3/E4.', resultTa: 'தீ/விபத்து அபாயம் — E3/E4-க்கு மாற்றவும்.' },
    { pada: 2, code: 'E2', name: 'Parjanya', ta: 'பர்ஜன்யன் (E2)', status: 'good', resultEn: 'Moderate; extra expenses possible.', resultTa: 'மிதமான பலன்; செலவுகள் கூடும்.' },
    { pada: 3, code: 'E3', name: 'Jayanta', ta: 'ஜெயந்தன் (E3)', status: 'best', resultEn: 'Uchcha! Victory, wealth & success.', resultTa: 'உச்ச வாசல்! வெற்றி, செல்வம் & வளர்ச்சி.' },
    { pada: 4, code: 'E4', name: 'Indra / Mahendra', ta: 'இந்திரன் / மகேந்திரன் (E4)', status: 'best', resultEn: 'Uchcha! Authority, fame & royal favors.', resultTa: 'உச்ச வாசல்! அதிகாரம், புகழ் & சுபிட்சம்.' },
    { pada: 5, code: 'E5', name: 'Surya', ta: 'சூரியன் (E5)', status: 'good', resultEn: 'Strong energy; watch temper/heat.', resultTa: 'வலிமையான சக்தி; கோபம் கட்டுப்படுத்தவும்.' },
    { pada: 6, code: 'E6', name: 'Satya', ta: 'சத்யன் (E6)', status: 'dosha', resultEn: 'Unfulfilled promises — prefer E3/E4.', resultTa: 'வாக்கு தவறல் — E3/E4 உத்தமம்.' },
    { pada: 7, code: 'E7', name: 'Bhrisha', ta: 'பிருஷன் (E7)', status: 'dosha', resultEn: 'Aggression/friction — remedy with green tape.', resultTa: 'சச்சரவு — பச்சை பட்டை பரிகாரம்.' },
    { pada: 8, code: 'E8', name: 'Antariksha', ta: 'அந்தரிக்ஷன் (E8)', status: 'dosha', resultEn: 'Financial/theft risk — avoid SE corner gate.', resultTa: 'தென்கிழக்கு மூலை வாசல் தவிர்க்கவும்.' },
  ],
  N: [
    { pada: 1, code: 'N1', name: 'Roga', ta: 'ரோகன் (N1)', status: 'dosha', resultEn: 'Health/enemy friction — avoid NW-end.', resultTa: 'உடல்நலக் குறைவு — தவிர்க்கவும்.' },
    { pada: 2, code: 'N2', name: 'Naga', ta: 'நாகன் (N2)', status: 'dosha', resultEn: 'Jealousy/rivalry — shift to N3/N4.', resultTa: 'பொறாமை/போட்டி — N3/N4-க்கு மாற்றவும்.' },
    { pada: 3, code: 'N3', name: 'Mukhya', ta: 'முக்யன் (N3)', status: 'best', resultEn: 'Uchcha! Abundance, career & stability.', resultTa: 'உச்ச வாசல்! செல்வ வளம் & தொழில் உயர்வு.' },
    { pada: 4, code: 'N4', name: 'Bhallata', ta: 'பல்லாடன் (N4)', status: 'best', resultEn: 'Uchcha! Kubera wealth & inheritance.', resultTa: 'உச்ச வாசல்! குபேர செல்வம் & நிரந்தர வளம்.' },
    { pada: 5, code: 'N5', name: 'Soma', ta: 'சோமன் (N5)', status: 'best', resultEn: 'Uchcha! Peace, spirituality & steady gains.', resultTa: 'உச்ச வாசல்! மன அமைதி, ஆன்மீகம் & லாபம்.' },
    { pada: 6, code: 'N6', name: 'Bhujanga', ta: 'புஜங்கன் (N6)', status: 'good', resultEn: 'Moderate; keep entrance bright & open.', resultTa: 'மிதமானது; வாசலை வெளிச்சமாக வைக்கவும்.' },
    { pada: 7, code: 'N7', name: 'Aditi', ta: 'அதிதி (N7)', status: 'good', resultEn: 'Independent spirit; good with NE balance.', resultTa: 'சுதந்திர மனநிலை; வடகிழக்கு சமநிலையுடன் நலம்.' },
    { pada: 8, code: 'N8', name: 'Diti', ta: 'திதி (N8)', status: 'good', resultEn: 'Savings & vision; keep NE corner clutter-free.', resultTa: 'சேமிப்பு & தொலைநோக்கு; சுத்தமாக வைக்கவும்.' },
  ],
  S: [
    { pada: 1, code: 'S1', name: 'Anila', ta: 'அனிலன் (S1)', status: 'dosha', resultEn: 'Unstable cashflow — shift to S3/S4.', resultTa: 'பண நிலையில்லாமை — S3/S4-க்கு மாற்றவும்.' },
    { pada: 2, code: 'S2', name: 'Pusha', ta: 'பூஷன் (S2)', status: 'dosha', resultEn: 'Workplace friction — prefer S3/S4.', resultTa: 'பணிச் சிக்கல் — S3/S4 உத்தமம்.' },
    { pada: 3, code: 'S3', name: 'Vitatha', ta: 'விததன் (S3)', status: 'best', resultEn: 'Uchcha! Immense prosperity & business growth.', resultTa: 'உச்ச வாசல்! பெரும் செல்வம் & வியாபார வளர்ச்சி.' },
    { pada: 4, code: 'S4', name: 'Grihakshata', ta: 'கிரஹக்ஷதன் (S4)', status: 'best', resultEn: 'Uchcha! Strong family fame, industry & gains.', resultTa: 'உச்ச வாசல்! குடும்பப் புகழ் & தொழில் வெற்றி.' },
    { pada: 5, code: 'S5', name: 'Yama', ta: 'யமன் (S5)', status: 'dosha', resultEn: 'Debt/stress — remedy with red/copper strip.', resultTa: 'கடன் அழுத்தம் — செம்புப் பட்டை பரிகாரம்.' },
    { pada: 6, code: 'S6', name: 'Gandharva', ta: 'கந்தர்வன் (S6)', status: 'dosha', resultEn: 'Poverty/loss — avoid; install brass barrier.', resultTa: 'நஷ்டம் தவிர்க்க பித்தளை பட்டை அமைக்கவும்.' },
    { pada: 7, code: 'S7', name: 'Bhringaraj', ta: 'பிருங்கராஜன் (S7)', status: 'dosha', resultEn: 'Wasted effort — shift gate toward SE (S3/S4).', resultTa: 'உழைப்பு வீண் — S3/S4-க்கு நகர்த்தவும்.' },
    { pada: 8, code: 'S8', name: 'Mriga', ta: 'மிருகன் (S8)', status: 'dosha', resultEn: 'SW corner gate — strict dosha; block & relocate.', resultTa: 'தென்மேற்கு மூலை வாசல் தோஷம் — மாற்றவும்.' },
  ],
  W: [
    { pada: 1, code: 'W1', name: 'Pitri', ta: 'பித்ரு (W1)', status: 'dosha', resultEn: 'SW-end gate — avoid; use brass strip remedy.', resultTa: 'தென்மேற்கு ஒட்டிய வாசல் தவிர்க்கவும்.' },
    { pada: 2, code: 'W2', name: 'Dauvarika', ta: 'தௌவாரிகன் (W2)', status: 'dosha', resultEn: 'Career instability — shift to W3/W4.', resultTa: 'தொழில் நிலைத்தன்மை குறையும் — W3/W4 சிறந்தது.' },
    { pada: 3, code: 'W3', name: 'Sugriva', ta: 'சுக்ரீவன் (W3)', status: 'best', resultEn: 'Uchcha! Education, growth & strong profits.', resultTa: 'உச்ச வாசல்! கல்வி, வளர்ச்சி & நல்ல லாபம்.' },
    { pada: 4, code: 'W4', name: 'Pushpadanta', ta: 'புஷ்பதந்தன் (W4)', status: 'best', resultEn: 'Uchcha! Overall prosperity & contentment.', resultTa: 'உச்ச வாசல்! முழுமையான செல்வம் & மனநிறைவு.' },
    { pada: 5, code: 'W5', name: 'Varuna', ta: 'வருணன் (W5)', status: 'good', resultEn: 'Good gains & perfectionism; stay balanced.', resultTa: 'நல்ல லாபம்; சமநிலையுடன் செயல்படவும்.' },
    { pada: 6, code: 'W6', name: 'Asura', ta: 'அசுரன் (W6)', status: 'dosha', resultEn: 'Mental stress — remedy with white metal strip.', resultTa: 'மன அழுத்தம் — வெள்ளை உலோகப் பட்டை பரிகாரம்.' },
    { pada: 7, code: 'W7', name: 'Shosha', ta: 'சோஷன் (W7)', status: 'dosha', resultEn: 'Financial drain — shift to W3/W4.', resultTa: 'பண விரயம் — W3/W4-க்கு மாற்றவும்.' },
    { pada: 8, code: 'W8', name: 'Papayakshma', ta: 'பாபயக்ஷ்மன் (W8)', status: 'dosha', resultEn: 'Health/addiction risk — avoid NW corner gate.', resultTa: 'வடமேற்கு மூலை வாசல் தவிர்க்கவும்.' },
  ],
};

export function getGatePadasForFacing(facingDir = 'E') {
  const base = facingDir === 'NE' ? 'E' : facingDir === 'SE' ? 'E' : facingDir === 'SW' ? 'S' : facingDir === 'NW' ? 'N' : facingDir;
  return GATE_PADAS_BY_SIDE[base] || GATE_PADAS_BY_SIDE.E;
}

export function evaluateSiteVastu({
  plotShape = 'rectangular',
  veedhiShoola = 'none',
  plotSlope = 'SW_to_NE',
  compoundWall = 'SW_higher',
  facingDir = 'E',
  gatePada = 4,
  compassDeg = 0,
}) {
  const shapeObj = PLOT_SHAPE_OPTIONS.find((s) => s.id === plotShape) || PLOT_SHAPE_OPTIONS[0];
  const shoolaObj = VEEDHI_SHOOLA_OPTIONS.find((v) => v.id === veedhiShoola) || VEEDHI_SHOOLA_OPTIONS[0];
  const slopeObj = PLOT_SLOPE_OPTIONS.find((s) => s.id === plotSlope) || PLOT_SLOPE_OPTIONS[0];
  const wallObj = COMPOUND_WALL_OPTIONS.find((w) => w.id === compoundWall) || COMPOUND_WALL_OPTIONS[0];
  const padas = getGatePadasForFacing(facingDir);
  const gateObj = padas.find((p) => p.pada === Number(gatePada)) || padas[3];

  const statusPts = (st) => (st === 'best' ? 100 : st === 'good' ? 78 : 40);
  const siteScore = Math.round(
    (shapeObj.score * 0.30) +
    (statusPts(shoolaObj.status) * 0.20) +
    (statusPts(slopeObj.status) * 0.20) +
    (statusPts(wallObj.status) * 0.10) +
    (statusPts(gateObj.status) * 0.20)
  );

  const deg = ((Number(compassDeg) || 0) % 360 + 360) % 360;
  const tilt = Math.min(deg % 90, 90 - (deg % 90));
  const isTilted = tilt > 10;

  return {
    siteScore,
    shapeObj,
    shoolaObj,
    slopeObj,
    wallObj,
    gateObj,
    compassDeg: deg,
    isTilted,
    tiltDeg: Math.round(tilt),
  };
}

// 16-Zone MahaVastu & 45-Devta Reference Catalog
export const MAHAVASTU_16_ZONES = [
  { id: 'N',   deg: 0,     element: 'Water', color: '#2563EB', devta: 'Soma / Bhallata', en: 'Money & Opportunities', ta: 'பணம் & வாய்ப்புகள்', tape: 'Blue' },
  { id: 'NNE', deg: 22.5,  element: 'Water', color: '#0284C7', devta: 'Aditi / Diti',    en: 'Health & Immunity',     ta: 'ஆரோக்கியம் & நோய் எதிர்ப்பு', tape: 'Blue' },
  { id: 'NE',  deg: 45,    element: 'Water', color: '#0EA5E9', devta: 'Shikhi / Ishanya',en: 'Clarity & Wisdom',      ta: 'தெளிவு & ஆன்மீக ஞானம்', tape: 'Blue/Yellow' },
  { id: 'ENE', deg: 67.5,  element: 'Air',   color: '#10B981', devta: 'Parjanya',        en: 'Fun & Rejuvenation',    ta: 'மகிழ்ச்சி & புத்துணர்ச்சி', tape: 'Green' },
  { id: 'E',   deg: 90,    element: 'Air',   color: '#059669', devta: 'Jayanta / Indra', en: 'Social Connections',    ta: 'சமூக தொடர்பு & புகழ்', tape: 'Green' },
  { id: 'ESE', deg: 112.5, element: 'Air',   color: '#14B8A6', devta: 'Surya / Satya',   en: 'Analysis & Churning',   ta: 'ஆய்வு & சிந்தனை', tape: 'Green' },
  { id: 'SE',  deg: 135,   element: 'Fire',  color: '#EA580C', devta: 'Agni / Antariksha',en: 'Cash Liquidity & Fire',ta: 'பணப்புழக்கம் & அக்னி', tape: 'Red' },
  { id: 'SSE', deg: 157.5, element: 'Fire',  color: '#DC2626', devta: 'Anila / Pusha',   en: 'Power & Confidence',    ta: 'ஆற்றல் & தன்னம்பிக்கை', tape: 'Red' },
  { id: 'S',   deg: 180,   element: 'Fire',  color: '#B91C1C', devta: 'Vitatha / Yama',  en: 'Relaxation & Fame',     ta: 'ஓய்வு & நற்பெயர்', tape: 'Red' },
  { id: 'SSW', deg: 202.5, element: 'Earth', color: '#D97706', devta: 'Gandharva / Mriga',en: 'Expenditure & Disposal',ta: 'செலவு & கழிவு நீக்கம்', tape: 'Yellow' },
  { id: 'SW',  deg: 225,   element: 'Earth', color: '#B45309', devta: 'Pitri / Nairutya',en: 'Relationships & Skills',ta: 'உறவு & திறமை நிலைத்தன்மை', tape: 'Yellow' },
  { id: 'WSW', deg: 247.5, element: 'Space', color: '#64748B', devta: 'Dauvarika',       en: 'Education & Savings',   ta: 'கல்வி & சேமிப்பு', tape: 'White' },
  { id: 'W',   deg: 270,   element: 'Space', color: '#475569', devta: 'Sugriva / Varuna',en: 'Gains & Manifestation', ta: 'லாபம் & சாதனை', tape: 'White' },
  { id: 'WNW', deg: 292.5, element: 'Space', color: '#6366F1', devta: 'Asura / Shosha',  en: 'Detox & Depression',    ta: 'மன அழுத்த நீக்கம்', tape: 'White' },
  { id: 'NW',  deg: 315,   element: 'Space', color: '#7C3AED', devta: 'Papayakshma / Roga',en: 'Support & Banking',   ta: 'ஆதரவு & வங்கி உதவி', tape: 'White' },
  { id: 'NNW', deg: 337.5, element: 'Water', color: '#3B82F6', devta: 'Naga / Mukhya',   en: 'Attraction & Harmony',  ta: 'ஈர்ப்பு & இணக்கம்', tape: 'Blue' },
];

export function compute16ZoneStrengths({ plotW = 40, plotH = 30, plotShape = 'rectangular', placements = {} }) {
  const ratio = Math.max(0.5, Math.min(2.0, (Number(plotW) || 40) / Math.max(1, Number(plotH) || 30)));
  return MAHAVASTU_16_ZONES.map((z) => {
    const rad = ((z.deg - 90) * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    // Base rectangular proportion effect (wider E-W strengthens E/W zones; taller N-S strengthens N/S)
    let strength = 75 + Math.round((Math.abs(dx) * (ratio - 1) - Math.abs(dy) * (ratio - 1)) * 18);
    // Shape modifiers
    if (plotShape === 'ne_extended' && ['NE', 'NNE', 'ENE'].includes(z.id)) strength += 16;
    if (plotShape === 'se_extended' && ['SE', 'ESE', 'SSE'].includes(z.id)) strength += 18;
    if (plotShape === 'sw_extended' && ['SW', 'SSW', 'WSW'].includes(z.id)) strength += 18;
    if (plotShape === 'nw_extended' && ['NW', 'WNW', 'NNW'].includes(z.id)) strength += 18;
    if (plotShape === 'l_shape_ne_cut' && ['NE', 'NNE', 'ENE'].includes(z.id)) strength -= 32;
    if (plotShape === 'l_shape_sw_cut' && ['SW', 'SSW', 'WSW'].includes(z.id)) strength -= 30;
    // Dosha penalties from room placements
    if (placements?.toilet === z.id && ['NE', 'SW', 'SE', 'N', 'E'].includes(z.id)) strength -= 22;
    if (placements?.kitchen === z.id && ['NE', 'SW', 'N'].includes(z.id)) strength -= 18;
    if (placements?.puja === z.id && ['NE', 'E', 'N'].includes(z.id)) strength += 10;
    if (placements?.borewell === z.id && ['NE', 'N', 'E'].includes(z.id)) strength += 10;

    strength = Math.max(25, Math.min(100, strength));
    const state = strength > 88 ? 'extended' : strength < 58 ? 'weak' : 'balanced';
    return { ...z, strength, state };
  });
}

// Non-Structural Vastu Remedies (Zero-Demolition) for Old / Existing Buildings
export const NON_STRUCTURAL_REMEDIES = [
  { id: 'tape',    en: 'Vastu Color Tapes (Toilet/Kitchen Cut)', ta: 'வாஸ்து வண்ணப் பட்டைகள் (கழிப்பறை/சமையலறை)', detailEn: 'Apply 4" elemental tape around toilet seat/kitchen slab: Blue (N/NE), Green (E), Red (SE/S), Yellow (SW), White (W/NW).', detailTa: 'கழிப்பறை / சமையலறை சுற்றி 4" பஞ்சபூத வண்ணப் பட்டை: நீலம் (N/NE), பச்சை (E), சிவப்பு (SE/S), மஞ்சள் (SW), வெள்ளை (W/NW).' },
  { id: 'metal',   en: 'Metal Strips (Copper / Brass / Aluminum)', ta: 'உலோகப் பட்டைகள் (செம்பு / பித்தளை / அலுமினியம்)', detailEn: 'Insert flush into floor groove to block Toilet/Cut-Corner dosha: Copper (SE), Brass (SW), Stainless/White Metal (W/NW).', detailTa: 'தரை இடைவெளியில் பதித்து தோஷம் தடுக்க: செம்பு (SE), பித்தளை (SW), எஃகு/வெள்ளை உலோகம் (W/NW).' },
  { id: 'pyramid', en: 'Vastu Copper / Crystal Pyramids', ta: 'செம்பு / படிக வாஸ்து பிரமிடுகள்', detailEn: 'Place 9-pyramid set in SW for stability, Crystal pyramid in NE for clarity, and Copper pyramid above wrong entrance.', detailTa: 'தென்மேற்கில் 9-பிரமிடு, வடகிழக்கில் படிக பிரமிடு & தவறான வாசல் மேல் செம்பு பிரமிடு அமைக்கவும்.' },
  { id: 'mirror',  en: 'Directional Mirror Energy Extension', ta: 'கண்ணாடி மூலம் திசை சக்தி நீட்டிப்பு', detailEn: 'Use mirrors on North/East walls to energetically expand cut NE/N/E zones. Never place mirror facing bed or main door.', detailTa: 'வடக்கு/கிழக்கு சுவரில் கண்ணாடி அமைத்து குறைந்த திசையை நீட்டிக்கலாம்; படுக்கை/வாசலுக்கு எதிரே தவிர்க்கவும்.' },
  { id: 'salt',    en: 'Sea Salt & Camphor Space Clearing', ta: 'கல் உப்பு & பச்சைக் கற்பூர சுத்திகரிப்பு', detailEn: 'Keep uncrushed sea salt in glass bowls inside toilets (replace weekly) & burn Bhimseni camphor in evening.', detailTa: 'கழிப்பறைகளில் கண்ணாடி கிண்ணத்தில் கல் உப்பு வைத்து வாரம் ஒருமுறை மாற்றவும்; மாலையில் பச்சைக் கற்பூரம் ஏற்றவும்.' },
];

// Vastu + Horoscope Bhoomi Pooja & Griha Pravesh Auspicious Dates Suggester
export function getUpcomingVastuMuhurthams(ownerRasiIdx = 0) {
  const auspiciousMonths = ['Chithirai (Apr-May)', 'Vaikasi (May-Jun)', 'Avani (Aug-Sep)', 'Aippasi (Oct-Nov)', 'Karthigai (Nov-Dec)', 'Thai (Jan-Feb)', 'Masi (Feb-Mar)'];
  const goodDays = [1, 3, 4, 5]; // Mon, Wed, Thu, Fri
  const goodNaks = [
    { en: 'Rohini', ta: 'ரோகிணி' },
    { en: 'Mrigashira', ta: 'மிருகசீரிடம்' },
    { en: 'Uttara Phalguni', ta: 'உத்திரம்' },
    { en: 'Hasta', ta: 'அஸ்தம்' },
    { en: 'Chitra', ta: 'சித்திரை' },
    { en: 'Anuradha', ta: 'அனுஷம்' },
    { en: 'Uttara Ashadha', ta: 'உத்திராடம்' },
    { en: 'Revati', ta: 'ரேவதி' },
  ];
  const goodTithis = [
    { en: 'Shukla Dwitiya (2)', ta: 'வளர்பிறை துவிதியை' },
    { en: 'Shukla Tritiya (3)', ta: 'வளர்பிறை திருதியை' },
    { en: 'Shukla Panchami (5)', ta: 'வளர்பிறை பஞ்சமி' },
    { en: 'Shukla Saptami (7)', ta: 'வளர்பிறை சப்தமி' },
    { en: 'Shukla Dashami (10)', ta: 'வளர்பிறை தசமி' },
    { en: 'Shukla Ekadashi (11)', ta: 'வளர்பிறை ஏகாதசி' },
  ];
  const base = new Date();
  const results = [];
  let cursor = new Date(base.getFullYear(), base.getMonth(), base.getDate() + 3);
  let seed = (Number(ownerRasiIdx) || 0) + 1;
  while (results.length < 4) {
    if (goodDays.includes(cursor.getDay())) {
      const idx = (results.length + seed) % goodNaks.length;
      const tIdx = (results.length * 2 + seed) % goodTithis.length;
      const isBhoomi = results.length % 2 === 0;
      const dateStr = cursor.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', weekday: 'short' });
      results.push({
        dateStr,
        eventEn: isBhoomi ? 'Bhoomi Pooja / Foundation' : 'Griha Pravesh / Vasakal',
        eventTa: isBhoomi ? 'பூமி பூஜை / அடிக்கல்' : 'கிரகப்பிரவேசம் / வாசக்கால்',
        nakEn: goodNaks[idx].en,
        nakTa: goodNaks[idx].ta,
        tithiEn: goodTithis[tIdx].en,
        tithiTa: goodTithis[tIdx].ta,
        timeEn: isBhoomi ? '06:15 AM – 07:30 AM (Abhijit / Sunrise)' : '07:30 AM – 09:00 AM (Shubha Lagna)',
        timeTa: isBhoomi ? 'காலை 06:15 – 07:30 (உதய சுப லக்னம்)' : 'காலை 07:30 – 09:00 (சுப முகூர்த்தம்)',
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 6);
    } else {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1);
    }
  }
  return {
    ownerRasiIdx,
    auspiciousMonths,
    upcoming: results,
  };
}

// ============================================================================
// FLOOR-WISE ARCHITECTURAL PRESETS & VERTICAL VASTU ALIGNMENT ENGINE
// ============================================================================

export const FLOOR_PRESETS = [
  { id: 'stilt',   en: 'Stilt / Parking Floor',    ta: 'ஸ்டில்ட் / பார்க்கிங் தளம்', defaultHeight: 9.5,  defaultBalconies: { north: 0, south: 0, east: 0, west: 0 } },
  { id: 'ground',  en: 'Ground Floor',             ta: 'தரைத் தளம்',                  defaultHeight: 10.5, defaultBalconies: { north: 0, south: 0, east: 0, west: 0 } },
  { id: 'upper',   en: 'Upper Floor (1st / 2nd)',  ta: 'மேல் தளம் (1 / 2)',           defaultHeight: 10,   defaultBalconies: { north: 3, south: 0, east: 3, west: 0 } },
  { id: 'duplex',  en: 'Duplex / Double-Height',   ta: 'டூப்ளக்ஸ் தளம்',              defaultHeight: 10.5, defaultBalconies: { north: 3, south: 0, east: 4, west: 0 } },
  { id: 'terrace', en: 'Terrace / Roof Floor',     ta: 'மொட்டை மாடி (Terrace)',      defaultHeight: 9,    defaultBalconies: { north: 0, south: 0, east: 0, west: 0 } },
];

export function buildRoomsForFloorPreset(presetId = 'upper', bhk = 2, numBathrooms = 2) {
  if (presetId === 'stilt') {
    return [
      { id: 'stilt_park_main', en: 'Covered Car / Bike Parking', ta: 'கார் / பைக் பார்க்கிங்', zone: 'E/SE', length: 20, breadth: 14, color: '#E2E8F0', border: '#475569' },
      { id: 'stilt_lobby',     en: 'Entrance Lobby & Lift',      ta: 'நுழைவு லாபி & லிப்ட்',   zone: 'NE/N', length: 10, breadth: 8,  color: '#FEF3C7', border: '#D97706' },
      { id: 'staircase',       en: 'Staircase Core (CW)',        ta: 'மாடிப் படிக்கட்டு',       zone: 'W/S',  length: 10, breadth: 6,  color: '#F1F5F9', border: '#334155' },
      { id: 'stilt_eb',        en: 'EB Meter / EV Panel (SE)',   ta: 'மின் பலகை / EV (SE)',    zone: 'SE',   length: 6,  breadth: 6,  color: '#FFEDD5', border: '#EA580C' },
      { id: 'stilt_guard',     en: 'Watchman / Utility (NW)',    ta: 'காவலர் / ஸ்டோர் (NW)',   zone: 'NW',   length: 8,  breadth: 6,  color: '#DBEAFE', border: '#2563EB' },
      { id: 'toilet1',         en: 'Driver / Staff Toilet',      ta: 'பணியாளர் கழிப்பறை',       zone: 'NW/W', length: 6,  breadth: 5,  color: '#FCE7F3', border: '#DB2777' },
    ];
  }
  if (presetId === 'terrace') {
    return [
      { id: 'staircase',       en: 'Staircase Headroom (S/W)',   ta: 'படிக்கட்டு அறை (S/W)',   zone: 'W/S',  length: 10, breadth: 6,  color: '#F1F5F9', border: '#334155' },
      { id: 'terrace_oht',     en: 'OHT Support Deck (SW)',      ta: 'மேல்நிலைத் தொட்டி (SW)', zone: 'SW',   length: 10, breadth: 8,  color: '#EDE9FE', border: '#7C3AED' },
      { id: 'terrace_solar',   en: 'Solar Panel Array (SE/S)',   ta: 'சோலார் பேனல் (SE/S)',    zone: 'SE',   length: 12, breadth: 8,  color: '#FEF3C7', border: '#D97706' },
      { id: 'terrace_open',    en: 'Open Terrace / Garden (NE)', ta: 'திறந்த மொட்டை மாடி (NE)',zone: 'NE/C', length: 16, breadth: 12, color: '#ECFDF5', border: '#059669' },
    ];
  }
  if (presetId === 'duplex') {
    const baths = Math.min(4, Math.max(1, Number(numBathrooms) || 2));
    const list = [
      { id: 'living',          en: 'Double-Height Cutout (Open)',ta: 'இரட்டை உயர திறந்தவெளி',   zone: 'E/C',  length: 14, breadth: 10, color: '#ECFDF5', border: '#059669' },
      { id: 'master_bed',      en: 'Upper Master Suite (SW)',    ta: 'மேல் முதன்மை அறை (SW)',  zone: 'SW',   length: 12, breadth: 11, color: '#EDE9FE', border: '#7C3AED' },
      { id: 'bed2',            en: 'Kids / Guest Bedroom (NW)',  ta: 'படுக்கையறை 2 (NW)',      zone: 'NW',   length: 11, breadth: 10, color: '#DBEAFE', border: '#2563EB' },
      { id: 'puja',            en: 'Meditation / Study (NE)',    ta: 'தியானம் / படிப்பு (NE)', zone: 'NE',   length: 8,  breadth: 6,  color: '#FFEDD5', border: '#EA580C' },
      { id: 'staircase',       en: 'Duplex Stair Landing',       ta: 'மாடிப் படிக்கட்டு',       zone: 'W/S',  length: 10, breadth: 6,  color: '#F1F5F9', border: '#475569' },
    ];
    for (let i = 0; i < baths; i += 1) {
      list.push({ id: `toilet${i + 1}`, en: `Bath ${i + 1}`, ta: `குளியலறை ${i + 1}`, zone: 'NW/W', length: 6, breadth: 5, color: i % 2 === 0 ? '#FCE7F3' : '#FDF2F8', border: '#DB2777' });
    }
    return list;
  }
  if (presetId === 'upper') {
    const baths = Math.min(4, Math.max(1, Number(numBathrooms) || 2));
    const list = [
      { id: 'living',          en: 'Family Lounge / Hall',       ta: 'குடும்ப வரவேற்பறை',       zone: 'E/NE', length: 14, breadth: 10, color: '#FEF3C7', border: '#D97706' },
      { id: 'master_bed',      en: 'Upper Master Bedroom (SW)',  ta: 'மேல் முதன்மை அறை (SW)',  zone: 'SW',   length: 12, breadth: 11, color: '#EDE9FE', border: '#7C3AED' },
      { id: 'bed2',            en: 'Bedroom 2 (NW)',             ta: 'படுக்கையறை 2 (NW)',      zone: 'NW',   length: 11, breadth: 10, color: '#DBEAFE', border: '#2563EB' },
      { id: 'bed3',            en: 'Study / Home Office (NE/N)', ta: 'படிப்பு / அலுவலகம் (N)', zone: 'NE',   length: 8,  breadth: 8,  color: '#CFFAFE', border: '#0891B2' },
      { id: 'dining',          en: 'Open Center / Passage',      ta: 'பிரம்மஸ்தானம் / நடைபாதை', zone: 'C',    length: 10, breadth: 8,  color: '#ECFDF5', border: '#059669' },
      { id: 'staircase',       en: 'Staircase Landing',          ta: 'மாடிப் படிக்கட்டு',       zone: 'W/S',  length: 10, breadth: 6,  color: '#F1F5F9', border: '#475569' },
    ];
    for (let i = 0; i < baths; i += 1) {
      list.push({ id: `toilet${i + 1}`, en: i === 0 ? 'Bath 1 (Common)' : `Bath ${i + 1} (Attached)`, ta: i === 0 ? 'குளியலறை 1 (பொது)' : `குளியலறை ${i + 1}`, zone: 'NW/W', length: 6, breadth: 5, color: i % 2 === 0 ? '#FCE7F3' : '#FDF2F8', border: '#DB2777' });
    }
    return list;
  }
  return buildDefaultRoomsForBhk(bhk, numBathrooms);
}

/**
 * Cross-Floor Vertical Vastu Alignment Engine
 * Checks vertical stacking conflicts between consecutive floors, balcony Vastu,
 * Brahmasthanam vertical clarity, staircase/lift shaft continuity, and total building metrics.
 */
export function evaluateVerticalVastuAlignment(floors = []) {
  const conflicts = [];
  const floorSummaries = [];
  let totalBuiltUp = 0;
  let totalBalconyArea = 0;
  let totalHeight = 0;

  const normZone = (z) => String(z || 'C').split('/')[0].trim().toUpperCase();
  const isToilet = (r) => /toilet|bath|wc|restroom|washroom/i.test(`${r.id} ${r.en}`);
  const isPuja = (r) => /puja|pooja|prayer|temple|meditation/i.test(`${r.id} ${r.en}`);
  const isKitchen = (r) => /kitchen|pantry|stove/i.test(`${r.id} ${r.en}`);
  const isMaster = (r) => /master|chief|md/i.test(`${r.id} ${r.en}`);
  const isStair = (r) => /stair|lift/i.test(`${r.id} ${r.en}`);

  floors.forEach((fl, idx) => {
    const bL = Number(fl.buildLength) || 30;
    const bB = Number(fl.buildBreadth) || 22;
    const fH = Number(fl.floorHeight) || 10;
    const bal = fl.balconies || { north: 0, south: 0, east: 0, west: 0 };
    const balArea = Math.round(
      (Number(bal.north) || 0) * bL +
      (Number(bal.south) || 0) * bL +
      (Number(bal.east) || 0) * bB +
      (Number(bal.west) || 0) * bB
    );
    const builtArea = Math.round(bL * bB);
    const rooms = Array.isArray(fl.rooms) ? fl.rooms : [];
    const floorConflicts = [];

    // 1. Balcony Vastu Check
    if ((Number(bal.south) || 0) > (Number(bal.north) || 0) + 1 && (Number(bal.south) || 0) >= 3) {
      const c = {
        severity: 'warn',
        en: `${fl.en}: South balcony (${bal.south}') is wider than North (${bal.north || 0}'). Prefer wider North/East balconies.`,
        ta: `${fl.ta || fl.en}: தெற்கு பால்கனி (${bal.south}') வடக்கை விட அகலமாக உள்ளது; வடக்கு/கிழக்கு பால்கனி உத்தமம்.`,
      };
      conflicts.push(c);
      floorConflicts.push(c);
    }
    if ((Number(bal.west) || 0) > (Number(bal.east) || 0) + 1 && (Number(bal.west) || 0) >= 3) {
      const c = {
        severity: 'warn',
        en: `${fl.en}: West balcony (${bal.west}') exceeds East (${bal.east || 0}'). Keep East/North more open.`,
        ta: `${fl.ta || fl.en}: மேற்கு பால்கனி (${bal.west}') கிழக்கை விட அகலமாக உள்ளது; கிழக்கு/வடக்கு திறந்திருப்பது நலம்.`,
      };
      conflicts.push(c);
      floorConflicts.push(c);
    }

    // 2. Brahmasthanam Vertical Clarity on Upper Floors
    rooms.forEach((rm) => {
      const z = normZone(rm.zone);
      if (z === 'C' && (isToilet(rm) || isStair(rm) || isKitchen(rm))) {
        const c = {
          severity: 'high',
          en: `${fl.en}: ${rm.en} sits over the Center (Brahmasthanam). Keep center open across all floors!`,
          ta: `${fl.ta || fl.en}: ${rm.ta || rm.en} பிரம்மஸ்தான (மையப்) பகுதியில் உள்ளது — அனைத்து தளங்களிலும் மையம் திறந்திருக்க வேண்டும்!`,
        };
        conflicts.push(c);
        floorConflicts.push(c);
      }
    });

    // 3. Cross-Floor Stacking Audit against the Floor Immediately Below
    if (idx > 0) {
      const below = floors[idx - 1];
      const belowRooms = Array.isArray(below.rooms) ? below.rooms : [];

      rooms.forEach((upRoom) => {
        const upZ = normZone(upRoom.zone);
        if (isToilet(upRoom)) {
          belowRooms.forEach((lowRoom) => {
            const lowZ = normZone(lowRoom.zone);
            if (upZ === lowZ && (isPuja(lowRoom) || isKitchen(lowRoom) || isMaster(lowRoom))) {
              const c = {
                severity: 'high',
                en: `Vertical Conflict (${fl.en} → ${below.en}): Upper Toilet (${upZ}) sits directly above ${lowRoom.en} (${lowZ})! Relocate toilet to NW/W shaft.`,
                ta: `செங்குத்து தோஷம் (${fl.ta || fl.en} → ${below.ta || below.en}): மேல் தள கழிப்பறை (${upZ}) கீழ் தள ${lowRoom.ta || lowRoom.en} மேல் அமைந்துள்ளது! NW/W-க்கு மாற்றவும்.`,
              };
              conflicts.push(c);
              floorConflicts.push(c);
            }
          });
        }
        if (isKitchen(upRoom)) {
          belowRooms.forEach((lowRoom) => {
            const lowZ = normZone(lowRoom.zone);
            if (upZ === lowZ && isPuja(lowRoom)) {
              const c = {
                severity: 'high',
                en: `Vertical Conflict (${fl.en} → ${below.en}): Upper Kitchen (${upZ}) is directly above Puja Room (${lowZ}).`,
                ta: `செங்குத்து தோஷம் (${fl.ta || fl.en} → ${below.ta || below.en}): மேல் தள சமையலறை கீழ் தள பூஜை அறைக்கு நேர் மேல் உள்ளது.`,
              };
              conflicts.push(c);
              floorConflicts.push(c);
            }
          });
        }
      });

      // Staircase Core Alignment Check
      const upStair = rooms.find(isStair);
      const lowStair = belowRooms.find(isStair);
      if (upStair && lowStair && normZone(upStair.zone) !== normZone(lowStair.zone)) {
        const c = {
          severity: 'warn',
          en: `Staircase Shaft Shift (${fl.en} ${normZone(upStair.zone)} vs ${below.en} ${normZone(lowStair.zone)}): Align staircase vertically in S/W/NW.`,
          ta: `படிக்கட்டு அமைப்பு மாற்றம் (${fl.ta || fl.en} ${normZone(upStair.zone)} / ${below.ta || below.en} ${normZone(lowStair.zone)}): ஒரே செங்குத்து வரிசையில் அமைப்பது நலம்.`,
        };
        conflicts.push(c);
        floorConflicts.push(c);
      }
    }

    totalBuiltUp += builtArea;
    totalBalconyArea += balArea;
    totalHeight += fH;

    floorSummaries.push({
      id: fl.id,
      preset: fl.preset || 'ground',
      en: fl.en,
      ta: fl.ta || fl.en,
      buildLength: bL,
      buildBreadth: bB,
      builtArea,
      balconyArea: balArea,
      floorHeight: fH,
      roomCount: rooms.length,
      conflictCount: floorConflicts.length,
      status: floorConflicts.some((c) => c.severity === 'high') ? 'dosha' : floorConflicts.length > 0 ? 'warn' : 'best',
    });
  });

  const highCount = conflicts.filter((c) => c.severity === 'high').length;
  const warnCount = conflicts.filter((c) => c.severity === 'warn').length;
  const verticalScore = Math.max(40, 100 - highCount * 18 - warnCount * 8);

  return {
    verticalScore,
    totalBuiltUp,
    totalBalconyArea,
    totalHeight: Number(totalHeight.toFixed(1)),
    floorSummaries,
    conflicts,
  };
}

// ============================================================================
// ARCHITECTURAL MEP ELECTRICAL WIRING & PLUMBING SCHEDULE GENERATOR (IS-732)
// ============================================================================

export function generateMepWiringSchedule(rooms = []) {
  const rows = [];
  let totalLights = 0;
  let totalFans = 0;
  let total6A = 0;
  let total16A = 0;
  let totalWatts = 0;

  (Array.isArray(rooms) ? rooms : []).forEach((r) => {
    const key = `${r.id || ''} ${r.en || ''}`.toLowerCase();
    const area = Math.max(20, (Number(r.length) || 10) * (Number(r.breadth) || 8));

    let lights = 2;
    let fans = 1;
    let sock6A = 2;
    let pow16A = 0;
    let mcb = '10A SP';
    let wireGauge = '1.5 mm² (Light) + 2.5 mm² (6A)';
    let plumbingEn = '—';
    let plumbingTa = '—';
    let pointsEn = 'LED Lights, Fan, 6A Sockets';
    let pointsTa = 'LED விளக்கு, மின்விசிறி, 6A சாக்கெட்';

    if (/bath|toilet|wc|washroom|restroom/.test(key)) {
      lights = 2; fans = 0; sock6A = 1; pow16A = 1;
      mcb = '16A SP (Geyser)';
      wireGauge = '1.5 mm² + 4.0 mm² (Geyser)';
      plumbingEn = '¾" CPVC Hot/Cold + 4" PVC Soil & 3" Waste';
      plumbingTa = '¾" CPVC வெந்நீர்/குளிர்நீர் + 4" PVC கழிவு';
      pointsEn = 'Mirror Light, Exhaust Fan, 16A Geyser';
      pointsTa = 'கண்ணாடி விளக்கு, எக்ஸாஸ்ட், 16A கீசர்';
    } else if (/kitchen|pantry/.test(key)) {
      lights = 3; fans = 1; sock6A = 3; pow16A = 3;
      mcb = '20A SP (Kitchen Power)';
      wireGauge = '1.5 mm² + 2.5 mm² + 4.0 mm² (3×16A)';
      plumbingEn = '¾" CPVC Sink + RO + 3" PVC Greywater Trap';
      plumbingTa = '¾" CPVC சிங்க் + RO + 3" PVC கழிவுநீர்';
      pointsEn = 'Chimney, Fridge, Mixer, Induction/Oven (16A), RO';
      pointsTa = 'சிம்னி, பிரிட்ஜ், மிக்ஸி, இண்டக்ஷன் (16A), RO';
    } else if (/master|bed|suite/.test(key)) {
      lights = area > 130 ? 4 : 3; fans = 1; sock6A = 3; pow16A = 1;
      mcb = '16A SP (AC) + 10A (Light)';
      wireGauge = '1.5 mm² + 2.5 mm² + 4.0 mm² (Split AC)';
      plumbingEn = '1" UPVC AC Condensate Drain';
      plumbingTa = '1" UPVC AC நீர் வடிகால்';
      pointsEn = 'Split AC (16A), 2-Way Bedside Switch, Fan, TV/USB';
      pointsTa = 'ஸ்ப்ளிட் AC (16A), 2-வே சுவிட்ச், மின்விசிறி';
    } else if (/living|hall|lounge|lobby/.test(key)) {
      lights = area > 160 ? 6 : 4; fans = area > 160 ? 2 : 1; sock6A = 4; pow16A = 1;
      mcb = '16A SP (AC) + 10A (Light/Inv)';
      wireGauge = '1.5 mm² + 2.5 mm² (Inverter) + 4.0 mm² (AC)';
      plumbingEn = '—';
      plumbingTa = '—';
      pointsEn = 'Chandelier/Cove LEDs, TV Unit, Wi-Fi, Split AC (16A), Inverter';
      pointsTa = 'LED விளக்குகள், TV, Wi-Fi, AC (16A), இன்வெர்ட்டர்';
    } else if (/puja|pooja|prayer|temple/.test(key)) {
      lights = 2; fans = 0; sock6A = 1; pow16A = 0;
      mcb = '6A SP';
      wireGauge = '1.5 mm² (FRLS Copper)';
      pointsEn = 'Warm Focus LED, Bell/Lamp Socket (6A)';
      pointsTa = 'பூஜை விளக்கு, 6A சாக்கெட்';
    } else if (/stair|lift/.test(key)) {
      lights = 2; fans = 0; sock6A = 1; pow16A = 0;
      mcb = '6A SP (2-Way)';
      wireGauge = '1.5 mm² (2-Way Stair Switching)';
      pointsEn = '2-Way Staircase Wall Lights & Foot Lamps';
      pointsTa = '2-வே படிக்கட்டு விளக்குகள்';
    } else if (/park|stilt|garage/.test(key)) {
      lights = 3; fans = 0; sock6A = 2; pow16A = 2;
      mcb = '20A SP (EV / Motor)';
      wireGauge = '2.5 mm² + 4.0 mm² (EV Charger & Sump Motor)';
      plumbingEn = '1" UPVC Car Wash Tap + Bore/Sump Pump Line';
      plumbingTa = '1" UPVC கார் வாஷ் குழாய் + மோட்டார் லைன்';
      pointsEn = '16A EV Charging Point, Bore/Sump Pump Starter, Gate Light';
      pointsTa = '16A EV சார்ஜர், போர்/சம்ப் மோட்டார், கேட் விளக்கு';
    } else if (/dining|center/.test(key)) {
      lights = 3; fans = 1; sock6A = 2; pow16A = 0;
      mcb = '10A SP';
      wireGauge = '1.5 mm² + 2.5 mm²';
      plumbingEn = '¾" CPVC Wash Basin + 2" PVC Drain';
      plumbingTa = '¾" CPVC வாஷ் பேசின் + 2" PVC வடிகால்';
      pointsEn = 'Dining Pendant LEDs, Ceiling Fan, Wash Basin Mirror Light';
      pointsTa = 'உணவு மேசை விளக்கு, மின்விசிறி, வாஷ் பேசின் விளக்கு';
    }

    const roomWatts = lights * 15 + fans * 75 + sock6A * 120 + pow16A * 1500;
    totalLights += lights;
    totalFans += fans;
    total6A += sock6A;
    total16A += pow16A;
    totalWatts += roomWatts;

    rows.push({
      id: r.id,
      en: r.en,
      ta: r.ta || r.en,
      zone: r.zone || 'C',
      lights,
      fans,
      sock6A,
      pow16A,
      mcb,
      wireGauge,
      pointsEn,
      pointsTa,
      plumbingEn,
      plumbingTa,
      kw: Number((roomWatts / 1000).toFixed(2)),
    });
  });

  const totalKw = Number((totalWatts / 1000).toFixed(2));
  const demandKw = Number((totalKw * 0.65).toFixed(2)); // 65% residential diversity factor
  const recommendedPhase = demandKw > 5.0 ? '3-Phase (415V) • 63A Isolator + 30mA RCCB' : '1-Phase (230V) • 40A Isolator + 30mA RCCB';
  const mainCable = demandKw > 5.0 ? '4-Core 10 sq.mm Armoured / 6 sq.mm FRLS Copper' : '2-Core 6 sq.mm FRLS Copper + 2.5 sq.mm Earth';

  return {
    rows,
    totals: {
      lights: totalLights,
      fans: totalFans,
      sock6A: total6A,
      pow16A: total16A,
      totalKw,
      demandKw,
    },
    dbLocationEn: 'South-East (Agni Corner) — 12-Way / 16-Way TPN Metal DB with 30mA RCCB & Surge Protector',
    dbLocationTa: 'தென்கிழக்கு (அக்னி மூலை) — 12/16-வே மெட்டல் DB + 30mA RCCB பாதுகாப்பு',
    earthingEn: 'Copper Plate / Chemical Earthing Pit in East or South-East setback (Resistance < 2 Ω)',
    earthingTa: 'கிழக்கு / தென்கிழக்கு பகுதியில் செம்புத் தகடு எர்த்திங் (< 2 Ω)',
    recommendedPhase,
    mainCable,
  };
}
