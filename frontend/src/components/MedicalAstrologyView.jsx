import React, { useMemo, useState } from 'react';
import {
  Activity, HeartPulse, Printer, ShieldAlert, Sparkles, Stethoscope,
  Sun, AlertTriangle, BarChart3, Clock, Filter, Compass
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import { printElementById } from '../utils/printHelper';

const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'
];

const SHADBALA_REQ_RUPAS = {
  sun: 5.0,
  moon: 6.0,
  mars: 5.0,
  mercury: 7.0,
  jupiter: 6.5,
  venus: 5.5,
  saturn: 5.0
};

const SIGN_BODY_MAP = [
  { en: 'Head, Brain, Eyes & Cranium', ta: 'தலை, மூளை, கண்கள் & மண்டை ஓடு', dosha: 'pitta', lord: 'mars' },
  { en: 'Throat, Neck, Thyroid & Vocal Cords', ta: 'தொண்டை, கழுத்து, தைராய்டு & குரல்வளை', dosha: 'kapha', lord: 'venus' },
  { en: 'Lungs, Shoulders, Arms & Nervous System', ta: 'நுரையீரல், தோள்பட்டை, கைகள் & நரம்பு மண்டலம்', dosha: 'vata', lord: 'mercury' },
  { en: 'Chest, Heart, Stomach & Body Fluids', ta: 'மார்பு, இதயம், வயிறு & உடல் திரவங்கள்', dosha: 'kapha', lord: 'moon' },
  { en: 'Heart, Upper Spine, Vitality & Circulation', ta: 'இதயம், மேல் முதுகெலும்பு, உயிர்சக்தி & இரத்த ஓட்டம்', dosha: 'pitta', lord: 'sun' },
  { en: 'Digestive Tract, Intestines & Metabolism', ta: 'செரிமான மண்டலம், குடல் & வளர்சிதை மாற்றம்', dosha: 'vata', lord: 'mercury' },
  { en: 'Kidneys, Lower Back & Hormonal Balance', ta: 'சிறுநீரகம், கீழ் முதுகு & ஹார்மோன் சமநிலை', dosha: 'vata', lord: 'venus' },
  { en: 'Reproductive System, Pelvis & Excretory Organs', ta: 'இனப்பெருக்க உறுப்புகள், இடுப்பு & கழிவு மண்டலம்', dosha: 'kapha', lord: 'mars' },
  { en: 'Hips, Thighs, Liver & Sciatic Nerves', ta: 'இடுப்பு, தொடைகள், கல்லீரல் & நரம்புகள்', dosha: 'pitta', lord: 'jupiter' },
  { en: 'Knees, Bones, Joints, Teeth & Skin', ta: 'முழங்கால், எலும்புகள், மூட்டுகள், பற்கள் & தோல்', dosha: 'vata', lord: 'saturn' },
  { en: 'Ankles, Calves & Blood Circulation', ta: 'கணுக்கால், கால் தசைகள் & இரத்த ஓட்டம்', dosha: 'vata', lord: 'saturn' },
  { en: 'Feet, Lymphatic System & Sleep Quality', ta: 'பாதங்கள், நிணநீர் மண்டலம் & தூக்கம்', dosha: 'kapha', lord: 'jupiter' }
];

const PLANET_HEALTH_PROFILE = {
  sun: {
    en: 'Sun', ta: 'சூரியன்', dosha: 'pitta',
    systemsEn: 'Heart, Eyesight, Bones, Vitality & Immunity',
    systemsTa: 'இதயம், கண் பார்வை, எலும்பு, உயிர்சக்தி & நோய் எதிர்ப்பு சக்தி',
    remedyEn: 'Morning sunlight exposure, Surya Namaskar, and warm balanced meals.',
    remedyTa: 'காலை சூரிய நமஸ்காரம், மிதமான வெயில் & சத்தான உணவு.',
    pariharamEn: 'Sunday: Surya Namaskar, Aditya Hridayam & wheat/jaggery charity.',
    pariharamTa: 'ஞாயிறு: சூரிய நமஸ்காரம், ஆதித்ய ஹ்ருதயம் & கோதுமை தானம்.'
  },
  moon: {
    en: 'Moon', ta: 'சந்திரன்', dosha: 'kapha',
    systemsEn: 'Mind, Emotional Balance, Lungs, Blood & Hydration',
    systemsTa: 'மனம், மன அமைதி, நுரையீரல், இரத்தம் & உடல் நீர்ச்சத்து',
    remedyEn: 'Proper hydration, pranayama/meditation, and consistent sleep timing.',
    remedyTa: 'போதுமான நீர், பிராணாயாமம் & சீரான தூக்க நேரம்.',
    pariharamEn: 'Monday: Chandra/Shiva meditation, cooling hydration & rice/milk charity.',
    pariharamTa: 'திங்கள்: சந்திர தியானம், பால்/அரிசி தானம் & மன அமைதி.'
  },
  mars: {
    en: 'Mars', ta: 'செவ்வாய்', dosha: 'pitta',
    systemsEn: 'Blood Pressure, Muscles, Inflammation & Surgical Risk',
    systemsTa: 'இரத்த அழுத்தம், தசைகள், உடல் சூடு & அறுவை சிகிச்சை எச்சரிக்கை',
    remedyEn: 'Avoid excessive spice/heat, practice cooling breathwork, and regular exercise.',
    remedyTa: 'அதிக காரம்/சூடு தவிர்த்தல், உடற்பயிற்சி & குளிர்ச்சி தரும் உணவு.',
    pariharamEn: 'Tuesday: Subrahmanya/Hanuman prayer, red lentil charity & Sheetali pranayama.',
    pariharamTa: 'செவ்வாய்: முருகன்/அனுமன் வழிபாடு & துவரம் பருப்பு தானம்.'
  },
  mercury: {
    en: 'Mercury', ta: 'புதன்', dosha: 'vata',
    systemsEn: 'Nervous System, Skin, Speech, Stress & Allergies',
    systemsTa: 'நரம்பு மண்டலம், தோல், பேச்சு, மன அழுத்தம் & ஒவ்வாமை',
    remedyEn: 'Green leafy vegetables, digital detox before bed, and mindfulness.',
    remedyTa: 'பச்சை காய்கறிகள், இரவு மன அமைதி & தியானம்.',
    pariharamEn: 'Wednesday: Vishnu Sahasranamam, green gram charity & calm breathing.',
    pariharamTa: 'புதன்: விஷ்ணு சஹஸ்ரநாமம் & பச்சைப் பயறு தானம்.'
  },
  jupiter: {
    en: 'Jupiter', ta: 'குரு', dosha: 'kapha',
    systemsEn: 'Liver, Sugar/Fat Metabolism, Weight & Cellular Growth',
    systemsTa: 'கல்லீரல், சர்க்கரை/கொழுப்பு சமநிலை, உடல் எடை & வளர்ச்சி',
    remedyEn: 'Limit excess sweets/heavy foods, brisk daily walking, and turmeric.',
    remedyTa: 'அதிக இனிப்பு/கொழுப்பு குறைத்தல், தினசரி நடைப்பயிற்சி.',
    pariharamEn: 'Thursday: Dakshinamurthy/Guru prayer, turmeric/chickpea charity & brisk walk.',
    pariharamTa: 'வியாழன்: தட்சிணாமூர்த்தி வழிபாடு & கொண்டைக்கடலை தானம்.'
  },
  venus: {
    en: 'Venus', ta: 'சுக்கிரன்', dosha: 'kapha',
    systemsEn: 'Kidneys, Urinary Tract, Hormones & Reproductive Wellness',
    systemsTa: 'சிறுநீரகம், ஹார்மோன் சமநிலை & இனப்பெருக்க நலம்',
    remedyEn: 'Stay well hydrated, reduce refined sugars, and maintain hygiene.',
    remedyTa: 'போதுமான குடிநீர், சர்க்கரை கட்டுப்பாடு & சீரான வாழ்க்கை முறை.',
    pariharamEn: 'Friday: Mahalakshmi prayer, white rice/curd charity & balanced hydration.',
    pariharamTa: 'வெள்ளி: மகாலட்சுமி வழிபாடு & வெண்மை பொருள் தானம்.'
  },
  saturn: {
    en: 'Saturn', ta: 'சனி', dosha: 'vata',
    systemsEn: 'Joints, Arthritis, Spine, Teeth & Chronic Fatigue',
    systemsTa: 'மூட்டுகள், எலும்பு, முதுகு, பற்கள் & நீண்டகால சோர்வு',
    remedyEn: 'Warm oil massage, gentle stretching/yoga, warm meals, and calcium/Vitamin D.',
    remedyTa: 'எண்ணெய் தேய்த்து குளியல், யோகா, வெதுவெதுப்பான உணவு.',
    pariharamEn: 'Saturday: Sesame oil lamp, Hanuman/Shani prayer & black sesame charity.',
    pariharamTa: 'சனி: எள் தீபம், சனீஸ்வரர் வழிபாடு & எண்ணெய் தேய்த்து குளியல்.'
  },
  rahu: {
    en: 'Rahu', ta: 'இராகு', dosha: 'vata',
    systemsEn: 'Sudden Stress, Anxiety, Allergies & Diagnostic Clarity',
    systemsTa: 'திடீர் மன அழுத்தம், ஒவ்வாமை & துல்லியமான மருத்துவ பரிசோதனை தேவை',
    remedyEn: 'Regular preventive checkups, grounding routines, and avoiding stimulants.',
    remedyTa: 'சீரான மருத்துவ பரிசோதனை, அமைதியான உணவு & தூக்கம்.',
    pariharamEn: 'Durga/Kalabhairava prayer & black gram charity for mental clarity.',
    pariharamTa: 'துர்க்கை வழிபாடு & உளுந்து தானம்.'
  },
  ketu: {
    en: 'Ketu', ta: 'கேது', dosha: 'pitta',
    systemsEn: 'Unexplained Fevers, Skin/Nerve Sensitivity & Immunity',
    systemsTa: 'காரணமற்ற காய்ச்சல், நரம்பு உணர்திறன் & நோய் எதிர்ப்பு சக்தி',
    remedyEn: 'Meditation, clean home-cooked food, and timely medical consultation.',
    remedyTa: 'தியானம், சுத்தமான வீட்டு உணவு & உரிய மருத்துவ ஆலோசனை.',
    pariharamEn: 'Ganesha Atharvashirsha prayer & horse-gram/blanket charity.',
    pariharamTa: 'விநாயகர் வழிபாடு & கொள்ளு தானம்.'
  }
};

const DOSHA_GUIDANCE = {
  vata: {
    en: 'Vata (Air & Space)',
    ta: 'வாதம் (காற்று & ஆகாயம்)',
    traitsEn: 'Prone to dryness, joint stiffness, irregular digestion, anxiety, and light sleep when imbalanced.',
    traitsTa: 'சமநிலை குறையும் போது மூட்டு வலி, வாய்வு, செரிமான ஒழுங்கின்மை, பதட்டம் & தூக்கமின்மை ஏற்படலாம்.',
    dietEn: 'Favor warm, cooked, nourishing foods (ghee, soups, warm milk, cooked grains); limit cold/raw/dry snacks.',
    dietTa: 'சூடான, சமைத்த, நெய்/சூப் கலந்த சத்தான உணவு சிறந்தது; குளிர்ந்த & உலர்ந்த உணவுகளைக் குறைக்கவும்.',
    dinacharyaEn: 'Wake before 6:30 AM, warm sesame oil self-massage (Abhyanga), fixed meal & sleep times.',
    dinacharyaTa: 'காலை 6:30க்குள் எழுதல், வெதுவெதுப்பான நல்லெண்ணெய் மசாஜ் & குறித்த நேர உணவு.',
    yogaEn: 'Anulom Vilom (Nadi Shodhana), Surya Namaskar (slow pace), Pawanmuktasana & Yoga Nidra.',
    yogaTa: 'நாடி சுத்தி பிராணாயாமம், மெதுவான சூரிய நமஸ்காரம் & யோக நித்ரா.'
  },
  pitta: {
    en: 'Pitta (Fire & Water)',
    ta: 'பித்தம் (நெருப்பு & நீர்)',
    traitsEn: 'Prone to acidity, body heat, skin inflammation, blood pressure spikes, and irritability when aggravated.',
    traitsTa: 'அதிகரிக்கும் போது அசிடிட்டி, உடல் சூடு, தோல் எரிச்சல், இரத்த அழுத்தம் & கோபம் ஏற்படலாம்.',
    dietEn: 'Favor cooling, hydrating foods (cucumber, coconut water, sweet fruits, coriander); avoid excessive spice & fried food.',
    dietTa: 'குளிர்ச்சியான உணவுகள் (இளநீர், வெள்ளரி, பழங்கள்) சிறந்தது; அதிக காரம் & எண்ணெய் பலகாரங்களைத் தவிர்க்கவும்.',
    dinacharyaEn: 'Morning walk in cool air, avoid midday sun/overwork, cooling coconut oil scalp massage.',
    dinacharyaTa: 'காலை குளிர் காற்றில் நடைப்பயிற்சி, மதிய வெயில் தவிர்த்தல் & தேங்காய் எண்ணெய் தடவுதல்.',
    yogaEn: 'Sheetali / Sheetkari Pranayama, Chandra Bhedana, Shavasana & gentle stretching.',
    yogaTa: 'சீதளி பிராணாயாமம், சந்திர பேதனம் & சவாசனம்.'
  },
  kapha: {
    en: 'Kapha (Earth & Water)',
    ta: 'கபம் (நிலம் & நீர்)',
    traitsEn: 'Prone to congestion, sinus/phlegm, sluggish metabolism, water retention, and weight gain if sedentary.',
    traitsTa: 'அதிகரிக்கும் போது சளி, சைனஸ், மந்தமான செரிமானம், நீர் தேக்கம் & எடை அதிகரிப்பு ஏற்படலாம்.',
    dietEn: 'Favor light, warm, spiced foods (ginger, pepper, steamed veggies, herbal tea); stay active daily.',
    dietTa: 'இலகுவான, மிளகு/இஞ்சி சேர்த்த சூடான உணவு சிறந்தது; தினசரி உடற்பயிற்சி அவசியம்.',
    dinacharyaEn: 'Wake early (before 6 AM), avoid daytime naps, brisk 30-min morning cardio/walk.',
    dinacharyaTa: 'அதிகாலை எழுதல், பகல் தூக்கம் தவிர்த்தல் & 30 நிமிட வேக நடைப்பயிற்சி.',
    yogaEn: 'Kapalabhati, Bhastrika, Surya Namaskar (brisk rounds) & Trikonasana.',
    yogaTa: 'கபாலபாதி, பஸ்த்ரிகா பிராணாயாமம் & திரிகோணாசனம்.'
  }
};

const ORGAN_SYSTEMS = [
  { id: 'all', en: 'All Systems', ta: 'அனைத்தும்', planets: [], signs: [] },
  { id: 'cardiac', en: 'Cardiac & Blood', ta: 'இதயம் & இரத்தம்', planets: ['sun', 'moon', 'mars'], signs: [3, 4] },
  { id: 'digestion', en: 'Digestion & Liver', ta: 'செரிமானம் & கல்லீரல்', planets: ['mercury', 'jupiter', 'sun'], signs: [5, 8] },
  { id: 'joints', en: 'Joints & Bones', ta: 'மூட்டு & எலும்பு', planets: ['saturn', 'sun'], signs: [9, 10] },
  { id: 'nervous', en: 'Nervous & Stress', ta: 'நரம்பு & மன அழுத்தம்', planets: ['mercury', 'rahu', 'moon'], signs: [2, 5] },
  { id: 'respiratory', en: 'Respiratory & ENT', ta: 'சுவாசம் & தொண்டை', planets: ['moon', 'mercury', 'venus'], signs: [1, 2, 3] },
  { id: 'renal', en: 'Renal & Hormonal', ta: 'சிறுநீரகம் & ஹார்மோன்', planets: ['venus', 'jupiter', 'mars'], signs: [6, 7] },
  { id: 'sleep', en: 'Sleep & Immunity', ta: 'தூக்கம் & நோய் எதிர்ப்பு', planets: ['ketu', 'moon', 'saturn'], signs: [11] }
];

function normalizePlanetId(p) {
  const raw = String(p?.id || p?.key || p?.nameEn || p?.name || '').toLowerCase();
  if (raw.includes('sun') || raw.includes('surya')) return 'sun';
  if (raw.includes('moon') || raw.includes('chandra')) return 'moon';
  if (raw.includes('mars') || raw.includes('kuja') || raw.includes('chev')) return 'mars';
  if (raw.includes('merc') || raw.includes('budh')) return 'mercury';
  if (raw.includes('jup') || raw.includes('guru')) return 'jupiter';
  if (raw.includes('ven') || raw.includes('shuk')) return 'venus';
  if (raw.includes('sat') || raw.includes('shani')) return 'saturn';
  if (raw.includes('rah')) return 'rahu';
  if (raw.includes('ket')) return 'ketu';
  return '';
}

function parseDmyStr(str) {
  if (!str) return null;
  const parts = String(str).split(/[-/.]/).map(Number);
  if (parts.length !== 3) return null;
  const [d, m, y] = parts[0] > 1900 ? [parts[2], parts[1], parts[0]] : parts;
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

export default function MedicalAstrologyView({ horoscope, birthData, lang = 'en' }) {
  const isTa = lang === 'ta';
  const [systemFilter, setSystemFilter] = useState('all');

  const analysis = useMemo(() => {
    if (!horoscope) return null;
    const planets = Array.isArray(horoscope.planets) ? horoscope.planets : [];
    const summary = horoscope.summary || {};
    const lagnaRasi = typeof summary.lagnaRasi === 'number' ? summary.lagnaRasi : 0;
    const moonRasi = typeof summary.moonRasi === 'number' ? summary.moonRasi : 0;
    const lagnaDeg = Number(summary.lagnaLon ?? summary.lagnaDeg ?? (lagnaRasi * 30)) || 0;
    const moonObj = planets.find((p) => normalizePlanetId(p) === 'moon');
    const moonLon = Number(moonObj?.lon ?? moonObj?.siderealLon ?? summary.moonLon ?? (moonRasi * 30)) || 0;

    // 1. Ayurvedic Dosha Score Calculation
    const doshaScores = { vata: 0, pitta: 0, kapha: 0 };
    const addDosha = (d, weight) => {
      if (d && doshaScores[d] !== undefined) doshaScores[d] += weight;
    };

    addDosha(SIGN_BODY_MAP[lagnaRasi]?.dosha, 30);
    addDosha(SIGN_BODY_MAP[moonRasi]?.dosha, 25);

    const normalizedPlanets = planets
      .map((p) => ({ ...p, pid: normalizePlanetId(p) }))
      .filter((p) => p.pid && PLANET_HEALTH_PROFILE[p.pid]);

    normalizedPlanets.forEach((p) => {
      const profile = PLANET_HEALTH_PROFILE[p.pid];
      const weight = (p.pid === 'sun' || p.pid === 'moon') ? 15 : (p.bhava === 1 || p.bhava === 6 || p.bhava === 8) ? 12 : 8;
      addDosha(profile.dosha, weight);
    });

    const totalDosha = Math.max(1, doshaScores.vata + doshaScores.pitta + doshaScores.kapha);
    const doshaPct = {
      vata: Math.round((doshaScores.vata / totalDosha) * 100),
      pitta: Math.round((doshaScores.pitta / totalDosha) * 100),
      kapha: Math.max(0, 100 - Math.round((doshaScores.vata / totalDosha) * 100) - Math.round((doshaScores.pitta / totalDosha) * 100))
    };
    const sortedDoshas = Object.entries(doshaPct).sort((a, b) => b[1] - a[1]);
    const primaryDosha = sortedDoshas[0][0];

    // 2. Health Bhavas (1, 6, 8, 12)
    const targetHouses = [
      { bhava: 1, titleEn: '1st House (Lagna — Vitality & Immunity)', titleTa: '1-ஆம் வீடு (லக்னம் — உயிர்சக்தி & ஆரோக்கியம்)' },
      { bhava: 6, titleEn: '6th House (Roga — Acute Illness & Digestion)', titleTa: '6-ஆம் வீடு (ரோக ஸ்தானம் — நோய் & செரிமானம்)' },
      { bhava: 8, titleEn: '8th House (Ayur — Chronic & Longevity)', titleTa: '8-ஆம் வீடு (ஆயுள் ஸ்தானம் — நீண்டகால நலம்)' },
      { bhava: 12, titleEn: '12th House (Vyaya — Sleep & Recovery)', titleTa: '12-ஆம் வீடு (விரய ஸ்தானம் — தூக்கம் & ஓய்வு)' }
    ];

    const houseCards = targetHouses.map((h) => {
      const rasiIdx = (lagnaRasi + h.bhava - 1) % 12;
      const rasiObj = RASHIS[rasiIdx] || {};
      const bodyMap = SIGN_BODY_MAP[rasiIdx];
      const occupants = normalizedPlanets.filter((p) => p.bhava === h.bhava || p.rasi === rasiIdx);
      const malefics = occupants.filter((p) => ['saturn', 'mars', 'rahu', 'ketu', 'sun'].includes(p.pid));
      const benefics = occupants.filter((p) => ['jupiter', 'venus', 'moon', 'mercury'].includes(p.pid));

      let status = 'balanced';
      if (h.bhava === 1) {
        status = benefics.length > 0 && malefics.length === 0 ? 'strong' : malefics.length >= 2 ? 'attention' : 'balanced';
      } else {
        status = malefics.length > 0 ? 'attention' : 'balanced';
      }

      return {
        ...h,
        rasiIdx,
        rasiEn: rasiObj.en || '',
        rasiTa: rasiObj.ta || '',
        lordKey: SIGN_LORDS[rasiIdx] || 'sun',
        bodyMap,
        occupants,
        status
      };
    });

    // Feature #1: 22nd Drekkana (Kharesha) & 64th Navamsa
    const drekPart = Math.floor((((lagnaDeg % 30) + 30) % 30) / 10); // 0, 1, 2
    const drekkana22SignIdx = (lagnaRasi + 7 + drekPart * 4) % 12;
    const khareshaId = SIGN_LORDS[drekkana22SignIdx];

    const navPartTotal = Math.floor((((moonLon % 360) + 360) % 360) / (30 / 9));
    const moonNavamsaSignIdx = navPartTotal % 12;
    const navamsa64SignIdx = (moonNavamsaSignIdx + 7) % 12;
    const navamsa64LordId = SIGN_LORDS[navamsa64SignIdx];

    // Feature #2: Shadbala Immunity & Planetary Strength
    const totalRow = horoscope.shadbala?.grahaRows?.find((r) => r.isTotal);
    const shadbalaList = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'].map((pid, idx) => {
      const val = parseFloat(totalRow?.vals?.[idx] || 0);
      const req = SHADBALA_REQ_RUPAS[pid] || 5.5;
      const pct = val > 0 ? Math.min(130, Math.round((val / req) * 100)) : 0;
      return {
        pid,
        name: isTa ? PLANET_HEALTH_PROFILE[pid].ta : PLANET_HEALTH_PROFILE[pid].en,
        systems: isTa ? PLANET_HEALTH_PROFILE[pid].systemsTa : PLANET_HEALTH_PROFILE[pid].systemsEn,
        rupas: val,
        reqRupas: req,
        pct,
        isLow: val > 0 && val < req
      };
    });
    const weakestPlanet = [...shadbalaList]
      .filter((s) => s.rupas > 0)
      .sort((a, b) => a.pct - b.pct)[0] || shadbalaList[0];

    // 3. Organ / System Watchpoints
    const watchpoints = [];
    const seenPid = new Set();
    normalizedPlanets.forEach((p) => {
      const isDusthana = [6, 8, 12].includes(p.bhava);
      const dignityStr = String(p.dignity || '').toLowerCase();
      const isWeak = dignityStr.includes('debilitated') || dignityStr.includes('enemy') || dignityStr.includes('neecha');
      if ((isDusthana || isWeak || p.isRetrograde) && !seenPid.has(p.pid)) {
        seenPid.add(p.pid);
        const prof = PLANET_HEALTH_PROFILE[p.pid];
        watchpoints.push({
          pid: p.pid,
          planetName: isTa ? prof.ta : prof.en,
          bhava: p.bhava,
          isWeak,
          isRetrograde: Boolean(p.isRetrograde),
          systems: isTa ? prof.systemsTa : prof.systemsEn,
          remedy: isTa ? prof.remedyTa : prof.remedyEn
        });
      }
    });

    // Feature #4: Upcoming 5-Year Dasha / Bhukti Health Timeline
    const dusthanaLords = new Set([
      SIGN_LORDS[(lagnaRasi + 5) % 12],  // 6th lord
      SIGN_LORDS[(lagnaRasi + 7) % 12],  // 8th lord
      SIGN_LORDS[(lagnaRasi + 11) % 12], // 12th lord
    ]);
    const dusthanaOccupants = new Set(
      normalizedPlanets.filter((p) => [6, 8, 12].includes(p.bhava)).map((p) => p.pid)
    );
    const now = new Date();
    const fiveYearsOut = new Date(now.getFullYear() + 5, now.getMonth(), now.getDate());
    const dashaTimeline = [];

    (Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : []).forEach((md) => {
      (Array.isArray(md.bhuktis) ? md.bhuktis : []).forEach((bh) => {
        const sDt = parseDmyStr(bh.startDate);
        const eDt = parseDmyStr(bh.endDate);
        if (!sDt || !eDt) return;
        if (eDt < now || sDt > fiveYearsOut) return;
        const mdId = normalizePlanetId(bh.mdLord || md.lord);
        const bhId = normalizePlanetId(bh.bhuktiLord);
        const isSensitive = dusthanaLords.has(bhId) || dusthanaOccupants.has(bhId) || bhId === khareshaId || bhId === navamsa64LordId;
        dashaTimeline.push({
          mdName: isTa ? (bh.mdLord?.nameTa || md.lord?.nameTa || mdId) : (bh.mdLord?.nameEn || md.lord?.nameEn || mdId),
          bhName: isTa ? (bh.bhuktiLord?.nameTa || bhId) : (bh.bhuktiLord?.nameEn || bhId),
          bhId,
          startDate: bh.startDate,
          endDate: bh.endDate,
          isCurrent: sDt <= now && eDt >= now,
          isSensitive,
          focus: isTa ? PLANET_HEALTH_PROFILE[bhId]?.systemsTa : PLANET_HEALTH_PROFILE[bhId]?.systemsEn
        });
      });
    });

    const curDasha = summary.currentDashaToday || null;
    const transitRows = Array.isArray(horoscope.gocharam?.planets) ? horoscope.gocharam.planets : [];
    const cautionTransits = transitRows.filter((tr) => {
      const pid = normalizePlanetId(tr);
      const hMoon = tr.houseFromMoon || tr.bhavaFromMoon;
      return ['saturn', 'rahu', 'ketu', 'mars', 'jupiter'].includes(pid) && [1, 6, 8, 12].includes(Number(hMoon));
    });

    return {
      lagnaRasi,
      moonRasi,
      doshaPct,
      primaryDosha,
      houseCards,
      drekkana22SignIdx,
      khareshaId,
      navamsa64SignIdx,
      navamsa64LordId,
      shadbalaList,
      weakestPlanet,
      watchpoints,
      dashaTimeline: dashaTimeline.slice(0, 8),
      curDasha,
      cautionTransits
    };
  }, [horoscope, isTa]);

  if (!horoscope || !analysis) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-8 text-center space-y-2">
        <Stethoscope className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="text-base font-bold text-slate-900 dark:text-stone-100">
          {isTa ? 'மருத்துவ ஜோதிட பகுப்பாய்வு (Ayur Jyotish)' : 'Medical Astrology (Ayur Jyotish)'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-stone-400">
          {isTa
            ? 'மருத்துவ ஜோதிட அறிக்கையைப் பெற மேலே பிறப்பு விவரங்களை உள்ளிட்டு கணக்கிடவும்.'
            : 'Enter birth details or select a saved client above to generate the Ayur Jyotish health profile.'}
        </p>
      </div>
    );
  }

  const primaryGuide = DOSHA_GUIDANCE[analysis.primaryDosha];
  const nativeName = birthData?.name || horoscope?.summary?.name || (isTa ? 'வாடிக்கையாளர்' : 'Client');
  const activeSysObj = ORGAN_SYSTEMS.find((s) => s.id === systemFilter) || ORGAN_SYSTEMS[0];
  const filteredWatchpoints = systemFilter === 'all'
    ? analysis.watchpoints
    : analysis.watchpoints.filter((w) => activeSysObj.planets.includes(w.pid));

  const handlePrint = () => {
    const safeName = String(nativeName).replace(/\s+/g, '_');
    printElementById('printable-medical-astrology', `${safeName}_Medical_Astrology_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '5mm'
    });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Stethoscope className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-stone-100">
              {isTa ? 'மருத்துவ ஜோதிடம் (Ayur Jyotish)' : 'Medical Astrology (Ayur Jyotish)'}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {nativeName} • {isTa ? 'லக்னம்:' : 'Lagna:'} {isTa ? RASHIS[analysis.lagnaRasi]?.ta : RASHIS[analysis.lagnaRasi]?.en} • {isTa ? 'ராசி:' : 'Moon:'} {isTa ? RASHIS[analysis.moonRasi]?.ta : RASHIS[analysis.moonRasi]?.en}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handlePrint}
          className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>{isTa ? 'A4 அறிக்கை அச்சிடு' : 'Print A4 Report'}</span>
        </button>
      </div>

      {/* Feature #3: Interactive Organ / System Focus Filter */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-3.5 shadow-2xs space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400 flex items-center gap-1.5">
          <Filter className="w-3.5 h-3.5 text-emerald-600" />
          <span>{isTa ? 'உடல் மண்டல வாரியான ஆய்வு (Organ / System Filter)' : 'Organ / System Focus Filter'}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ORGAN_SYSTEMS.map((sys) => (
            <button
              key={sys.id}
              type="button"
              onClick={() => setSystemFilter(sys.id)}
              className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                systemFilter === sys.id
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:bg-slate-100'
              }`}
            >
              {isTa ? sys.ta : sys.en}
            </button>
          ))}
        </div>
      </div>

      {/* Printable Report Body */}
      <div id="printable-medical-astrology" className="space-y-4">
        {/* 1. Ayurvedic Prakriti / Dosha Constitution */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-stone-800">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-emerald-600" />
              {isTa ? 'ஆயுர்வேத பிரகிருதி & திரிதோஷ சமநிலை' : 'Ayurvedic Prakriti & Tridosha Balance'}
            </h3>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              {isTa ? 'முதன்மை தோஷம்:' : 'Primary:'} {isTa ? primaryGuide.ta : primaryGuide.en}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { key: 'vata', labelEn: 'Vata (Air)', labelTa: 'வாதம்', bar: 'bg-indigo-600', bg: 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/50' },
              { key: 'pitta', labelEn: 'Pitta (Fire)', labelTa: 'பித்தம்', bar: 'bg-rose-600', bg: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50' },
              { key: 'kapha', labelEn: 'Kapha (Water)', labelTa: 'கபம்', bar: 'bg-emerald-600', bg: 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50' }
            ].map((d) => (
              <div key={d.key} className={`p-3 rounded-xl border ${d.bg}`}>
                <div className="flex justify-between items-center text-xs font-bold text-slate-900 dark:text-stone-100 mb-1.5">
                  <span>{isTa ? d.labelTa : d.labelEn}</span>
                  <span>{analysis.doshaPct[d.key]}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/80 dark:bg-stone-900 overflow-hidden">
                  <div className={`h-full ${d.bar} rounded-full`} style={{ width: `${analysis.doshaPct[d.key]}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/60 border border-slate-200 dark:border-stone-800">
              <div className="font-bold text-slate-800 dark:text-stone-200 mb-1">
                {isTa ? 'உடல் இயல்பு & கவனம்' : 'Constitutional Tendencies'}
              </div>
              <p className="text-slate-600 dark:text-stone-400 leading-relaxed">
                {isTa ? primaryGuide.traitsTa : primaryGuide.traitsEn}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40">
              <div className="font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                {isTa ? 'உணவு & வாழ்க்கை முறை வழிகாட்டல்' : 'Recommended Diet & Lifestyle'}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? primaryGuide.dietTa : primaryGuide.dietEn}
              </p>
            </div>
          </div>
        </div>

        {/* Feature #1: 22nd Drekkana (Kharesha) & 64th Navamsa */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-rose-800 dark:text-rose-300 flex items-center gap-2 pb-2 border-b border-rose-100 dark:border-rose-900/40">
            <Compass className="w-4 h-4 text-rose-600" />
            {isTa ? '22-வது திரேக்காணம் (கரேசன்) & 64-வது நவாம்சம்' : '22nd Drekkana (Kharesha) & 64th Navamsa Markers'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl border border-rose-200/80 dark:border-rose-800/40 bg-rose-50/40 dark:bg-rose-950/20 space-y-1">
              <div className="font-bold text-rose-900 dark:text-rose-300">
                {isTa ? '22-வது திரேக்காணம் (Kharesha)' : '22nd Drekkana (Kharesha)'}
              </div>
              <div>
                <strong>{isTa ? 'ராசி & அதிபதி:' : 'Sign & Lord:'}</strong>{' '}
                {isTa ? RASHIS[analysis.drekkana22SignIdx]?.ta : RASHIS[analysis.drekkana22SignIdx]?.en} —{' '}
                <span className="font-bold">{isTa ? PLANET_HEALTH_PROFILE[analysis.khareshaId]?.ta : PLANET_HEALTH_PROFILE[analysis.khareshaId]?.en}</span>
              </div>
              <div className="text-slate-600 dark:text-stone-400">
                <strong>{isTa ? 'உடல் உணர்திறன்:' : 'Health Sensitivity:'}</strong>{' '}
                {isTa ? SIGN_BODY_MAP[analysis.drekkana22SignIdx]?.ta : SIGN_BODY_MAP[analysis.drekkana22SignIdx]?.en}
              </div>
            </div>

            <div className="p-3.5 rounded-xl border border-amber-200/80 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-950/20 space-y-1">
              <div className="font-bold text-amber-900 dark:text-amber-300">
                {isTa ? '64-வது நவாம்சம் (சந்திரனிலிருந்து 8-ஆம் நவாம்சம்)' : '64th Navamsa (8th from Moon Navamsa)'}
              </div>
              <div>
                <strong>{isTa ? 'ராசி & அதிபதி:' : 'Sign & Lord:'}</strong>{' '}
                {isTa ? RASHIS[analysis.navamsa64SignIdx]?.ta : RASHIS[analysis.navamsa64SignIdx]?.en} —{' '}
                <span className="font-bold">{isTa ? PLANET_HEALTH_PROFILE[analysis.navamsa64LordId]?.ta : PLANET_HEALTH_PROFILE[analysis.navamsa64LordId]?.en}</span>
              </div>
              <div className="text-slate-600 dark:text-stone-400">
                <strong>{isTa ? 'உடல் உணர்திறன்:' : 'Health Sensitivity:'}</strong>{' '}
                {isTa ? SIGN_BODY_MAP[analysis.navamsa64SignIdx]?.ta : SIGN_BODY_MAP[analysis.navamsa64SignIdx]?.en}
              </div>
            </div>
          </div>
        </div>

        {/* Feature #2: Shadbala Immunity & Planetary Strength Bars */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-indigo-800 dark:text-indigo-300 flex items-center gap-2 pb-2 border-b border-indigo-100 dark:border-indigo-900/40">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            {isTa ? 'ஷட்பல நோய் எதிர்ப்பு சக்தி & கிரக பலம்' : 'Shadbala Immunity & Planetary Strength (Rupas)'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            {analysis.shadbalaList.map((sb) => (
              <div key={sb.pid} className={`p-2.5 rounded-xl border ${
                sb.isLow
                  ? 'border-rose-200 dark:border-rose-800/50 bg-rose-50/40 dark:bg-rose-950/20'
                  : 'border-slate-200 dark:border-stone-700 bg-slate-50/50 dark:bg-stone-900/40'
              }`}>
                <div className="flex justify-between items-center font-bold mb-1">
                  <span>{sb.name}</span>
                  <span className={sb.isLow ? 'text-rose-700 dark:text-rose-400' : 'text-emerald-700 dark:text-emerald-400'}>
                    {sb.rupas.toFixed(2)} / {sb.reqRupas}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${sb.isLow ? 'bg-rose-500' : 'bg-emerald-600'}`}
                    style={{ width: `${Math.min(100, sb.pct)}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-500 dark:text-stone-400 mt-1 truncate" title={sb.systems}>
                  {sb.systems}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 2. Health & Longevity Bhavas (1, 6, 8, 12) */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-stone-200 flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-stone-800">
            <Activity className="w-4 h-4 text-indigo-600" />
            {isTa ? 'ஆரோக்கிய பாவங்கள் (1, 6, 8, 12-ஆம் வீடுகள்)' : 'Health & Longevity Houses (1st, 6th, 8th & 12th Bhavas)'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.houseCards.map((hc) => {
              const highlighted = systemFilter !== 'all' && (activeSysObj.signs.includes(hc.rasiIdx) || activeSysObj.planets.includes(hc.lordKey));
              return (
                <div key={hc.bhava} className={`p-3.5 rounded-xl border space-y-1.5 text-xs ${
                  highlighted
                    ? 'border-emerald-400 bg-emerald-50/40 dark:bg-emerald-950/20'
                    : 'border-slate-200 dark:border-stone-700 bg-slate-50/50 dark:bg-stone-900/40'
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? hc.titleTa : hc.titleEn}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      hc.status === 'strong'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : hc.status === 'attention'
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-slate-200 text-slate-700 dark:bg-stone-800 dark:text-stone-300'
                    }`}>
                      {hc.status === 'strong'
                        ? (isTa ? 'பலம்' : 'Strong')
                        : hc.status === 'attention'
                        ? (isTa ? 'கவனம் தேவை' : 'Needs Care')
                        : (isTa ? 'சமநிலை' : 'Balanced')}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-stone-400">
                    <strong>{isTa ? 'ராசி & உடல் பகுதி:' : 'Sign & Body Region:'}</strong>{' '}
                    {isTa ? `${hc.rasiTa} — ${hc.bodyMap?.ta}` : `${hc.rasiEn} — ${hc.bodyMap?.en}`}
                  </div>
                  <div className="text-slate-600 dark:text-stone-400">
                    <strong>{isTa ? 'உள்ள கிரகங்கள்:' : 'Planets in House:'}</strong>{' '}
                    {hc.occupants.length > 0
                      ? hc.occupants.map((p) => (isTa ? PLANET_HEALTH_PROFILE[p.pid]?.ta : PLANET_HEALTH_PROFILE[p.pid]?.en)).join(', ')
                      : (isTa ? 'கிரகங்கள் இல்லை' : 'None (Empty House)')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Organ / System Watchpoints & Remedies */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-2 pb-2 border-b border-amber-100 dark:border-amber-900/40">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            {isTa ? 'கிரக நிலை & உடல் உறுப்பு கவனம்' : 'Planetary Health Watchpoints & Preventive Remedies'}
          </h3>
          {filteredWatchpoints.length === 0 ? (
            <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">
              {isTa
                ? 'தேர்ந்தெடுத்த பிரிவில் கடுமையான கிரக பாதிப்புகள் இல்லை. சீரான உணவு மற்றும் உடற்பயிற்சி தொடரவும்.'
                : 'No major planetary afflictions for this selection. Maintain regular preventive wellness habits.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {filteredWatchpoints.map((wp) => (
                <div key={wp.pid} className="p-3 rounded-xl border border-amber-200/80 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-950/20 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-stone-100">
                      {wp.planetName} ({isTa ? `${wp.bhava}-ஆம் வீடு` : `House ${wp.bhava}`})
                    </span>
                    <div className="flex items-center gap-1">
                      {wp.isRetrograde && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          {isTa ? 'வக்ரம்' : 'Retrograde'}
                        </span>
                      )}
                      {wp.isWeak && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                          {isTa ? 'பலவீனம்' : 'Sensitive'}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-slate-700 dark:text-stone-300">
                    <strong>{isTa ? 'கவனிக்க வேண்டிய பகுதி:' : 'Body Systems:'}</strong> {wp.systems}
                  </div>
                  <div className="text-emerald-800 dark:text-emerald-300">
                    <strong>{isTa ? 'வழிகாட்டுதல்:' : 'Wellness Tip:'}</strong> {wp.remedy}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Feature #4: Upcoming 5-Year Dasha / Bhukti Health Timeline & Transit Watch */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3 text-xs">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-stone-200 flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-stone-800">
            <Clock className="w-4 h-4 text-amber-600" />
            {isTa ? 'அடுத்த 5 ஆண்டு தசா-புக்தி ஆரோக்கிய கால அட்டவணை & கோச்சாரம்' : 'Upcoming 5-Year Dasha / Bhukti Health Timeline & Transit Watch'}
          </h3>
          {analysis.curDasha && (
            <div className="p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800/40">
              <span className="font-bold text-indigo-900 dark:text-indigo-300">
                {isTa ? 'நடப்பு தசா / புக்தி:' : 'Active Dasha / Bhukti:'}
              </span>{' '}
              <span className="font-semibold text-slate-800 dark:text-stone-200">
                {isTa ? analysis.curDasha.textTa : analysis.curDasha.textEn}
              </span>
              {analysis.curDasha.endDate && (
                <span className="text-slate-500 dark:text-stone-400 ml-2">
                  ({isTa ? 'முடிவு:' : 'Ends:'} {analysis.curDasha.endDate})
                </span>
              )}
            </div>
          )}

          {analysis.dashaTimeline.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500">
                    <th className="py-1.5 px-2">{isTa ? 'தசை / புக்தி' : 'Dasha / Bhukti'}</th>
                    <th className="py-1.5 px-2">{isTa ? 'காலம்' : 'Period'}</th>
                    <th className="py-1.5 px-2">{isTa ? 'கவனம்' : 'Health Focus'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                  {analysis.dashaTimeline.map((dt, idx) => (
                    <tr key={idx} className={dt.isCurrent ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''}>
                      <td className="py-1.5 px-2 font-bold">
                        {dt.mdName} - {dt.bhName}
                        {dt.isSensitive && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                            {isTa ? 'கவனம்' : 'Care'}
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-2 font-mono text-[11px]">{dt.startDate} → {dt.endDate}</td>
                      <td className="py-1.5 px-2 text-slate-600 dark:text-stone-400">{dt.focus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="text-slate-600 dark:text-stone-400">
            <strong>{isTa ? 'கோச்சார எச்சரிக்கை:' : 'Transit Watch (1/6/8/12 from Moon):'}</strong>{' '}
            {analysis.cautionTransits.length > 0
              ? analysis.cautionTransits.map((tr) => {
                  const pid = normalizePlanetId(tr);
                  const pName = isTa ? PLANET_HEALTH_PROFILE[pid]?.ta : PLANET_HEALTH_PROFILE[pid]?.en;
                  const h = tr.houseFromMoon || tr.bhavaFromMoon;
                  return `${pName} (${isTa ? `${h}-ஆம் இடம்` : `H${h}`})`;
                }).join(' • ')
              : (isTa ? 'முக்கிய கிரக கோச்சார பாதிப்பு இல்லை.' : 'No heavy malefic transits in 1st/6th/8th/12th from Moon.')}
          </div>
        </div>

        {/* Feature #5: Personalized Dinacharya (Daily Routine), Yoga & Pariharam */}
        <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3 text-xs">
          <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-emerald-900 dark:text-emerald-300 flex items-center gap-2 pb-2 border-b border-emerald-100 dark:border-emerald-900/40">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            {isTa ? 'தினசரி நடைமுறை (தினசர்யா), யோகா & பரிகாரம்' : 'Personalized Dinacharya (Daily Routine), Yoga & Pariharam'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40">
              <div className="font-bold text-emerald-900 dark:text-emerald-300 mb-1">
                {isTa ? 'தினசரி நடைமுறை (Dinacharya)' : 'Daily Routine (Dinacharya)'}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? primaryGuide.dinacharyaTa : primaryGuide.dinacharyaEn}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-800/40">
              <div className="font-bold text-indigo-900 dark:text-indigo-300 mb-1">
                {isTa ? 'யோகா & பிராணாயாமம்' : 'Yoga & Pranayama'}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? primaryGuide.yogaTa : primaryGuide.yogaEn}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40">
              <div className="font-bold text-amber-900 dark:text-amber-300 mb-1">
                {isTa ? `பாரம்பரிய பரிகாரம் (${analysis.weakestPlanet?.name})` : `Traditional Pariharam (${analysis.weakestPlanet?.name})`}
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa
                  ? PLANET_HEALTH_PROFILE[analysis.weakestPlanet?.pid]?.pariharamTa
                  : PLANET_HEALTH_PROFILE[analysis.weakestPlanet?.pid]?.pariharamEn}
              </p>
            </div>
          </div>
        </div>

        {/* Medical Disclaimer */}
        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/40 flex items-start gap-2.5 text-[11px] text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>
            {isTa
              ? 'குறிப்பு: மருத்துவ ஜோதிடம் (Ayur Jyotish) பாரம்பரிய ஆரோக்கிய வழிகாட்டல் மட்டுமே; இது மருத்துவரின் நேரடி மருத்துவ பரிசோதனை அல்லது சிகிச்சைக்கு மாற்றானது அல்ல.'
              : 'Disclaimer: Medical Astrology (Ayur Jyotish) is a traditional Vedic wellness perspective and is not a substitute for professional medical diagnosis, advice, or treatment.'}
          </span>
        </div>
      </div>
    </div>
  );
}
