import React, { useMemo } from 'react';
import { Orbit, Gem, CalendarRange, CheckCircle2, AlertTriangle } from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';

const GEMSTONE_BY_PLANET = {
  sun: {
    planetEn: 'Sun', planetTa: 'சூரியன்',
    stoneEn: 'Ruby (Manikya)', stoneTa: 'மாணிக்கம் (Ruby)',
    metalEn: 'Gold / Copper', metalTa: 'தங்கம் / செம்பு',
    fingerEn: 'Ring Finger (Right Hand)', fingerTa: 'மோதிர விரல் (வலது கை)',
    dayEn: 'Sunday Morning (Sun Hora)', dayTa: 'ஞாயிறு காலை (சூரிய ஹோரை)',
    mantraEn: 'Om Suryaya Namaha (108 times)', mantraTa: 'ஓம் சூர்யாய நமஹ (108 முறை)',
  },
  moon: {
    planetEn: 'Moon', planetTa: 'சந்திரன்',
    stoneEn: 'Natural Pearl (Moti)', stoneTa: 'முத்து (Natural Pearl)',
    metalEn: 'Silver', metalTa: 'வெள்ளி',
    fingerEn: 'Little Finger (Right Hand)', fingerTa: 'சுண்டு விரல் (வலது கை)',
    dayEn: 'Monday Morning (Moon Hora)', dayTa: 'திங்கள் காலை (சந்திர ஹோரை)',
    mantraEn: 'Om Somaya Namaha (108 times)', mantraTa: 'ஓம் சோமாய நமஹ (108 முறை)',
  },
  mars: {
    planetEn: 'Mars', planetTa: 'செவ்வாய்',
    stoneEn: 'Red Coral (Moonga)', stoneTa: 'பவளம் (Red Coral)',
    metalEn: 'Gold / Copper', metalTa: 'தங்கம் / செம்பு',
    fingerEn: 'Ring Finger (Right Hand)', fingerTa: 'மோதிர விரல் (வலது கை)',
    dayEn: 'Tuesday Morning (Mars Hora)', dayTa: 'செவ்வாய் காலை (செவ்வாய் ஹோரை)',
    mantraEn: 'Om Mangalaya Namaha (108 times)', mantraTa: 'ஓம் மங்களாய நமஹ (108 முறை)',
  },
  mercury: {
    planetEn: 'Mercury', planetTa: 'புதன்',
    stoneEn: 'Emerald (Panna)', stoneTa: 'மரகதம் (Emerald)',
    metalEn: 'Gold / Silver', metalTa: 'தங்கம் / வெள்ளி',
    fingerEn: 'Little Finger (Right Hand)', fingerTa: 'சுண்டு விரல் (வலது கை)',
    dayEn: 'Wednesday Morning (Mercury Hora)', dayTa: 'புதன் காலை (புதன் ஹோரை)',
    mantraEn: 'Om Budhaya Namaha (108 times)', mantraTa: 'ஓம் புதாய நமஹ (108 முறை)',
  },
  jupiter: {
    planetEn: 'Jupiter', planetTa: 'குரு',
    stoneEn: 'Yellow Sapphire (Pukhraj)', stoneTa: 'கனக புஷ்பராகம் (Yellow Sapphire)',
    metalEn: 'Gold', metalTa: 'தங்கம்',
    fingerEn: 'Index Finger (Right Hand)', fingerTa: 'ஆள்காட்டி விரல் (வலது கை)',
    dayEn: 'Thursday Morning (Jupiter Hora)', dayTa: 'வியாழன் காலை (குரு ஹோரை)',
    mantraEn: 'Om Gurave Namaha (108 times)', mantraTa: 'ஓம் குரவே நமஹ (108 முறை)',
  },
  venus: {
    planetEn: 'Venus', planetTa: 'சுக்கிரன்',
    stoneEn: 'Diamond / White Sapphire', stoneTa: 'வைரம் / வெள்ளை புஷ்பராகம்',
    metalEn: 'Platinum / Silver / White Gold', metalTa: 'வெள்ளி / பிளாட்டினம் / தங்கம்',
    fingerEn: 'Middle or Ring Finger', fingerTa: 'நடுவிரல் / மோதிர விரல்',
    dayEn: 'Friday Morning (Venus Hora)', dayTa: 'வெள்ளி காலை (சுக்கிர ஹோரை)',
    mantraEn: 'Om Shukraya Namaha (108 times)', mantraTa: 'ஓம் சுக்ராய நமஹ (108 முறை)',
  },
  saturn: {
    planetEn: 'Saturn', planetTa: 'சனி',
    stoneEn: 'Blue Sapphire (Neelam) / Amethyst', stoneTa: 'நீலக்கல் (Neelam) / அமெதிஸ்ட்',
    metalEn: 'Silver / Panchdhatu', metalTa: 'வெள்ளி / பஞ்சலோகம்',
    fingerEn: 'Middle Finger (Right Hand)', fingerTa: 'நடுவிரல் (வலது கை)',
    dayEn: 'Saturday Evening (After 3-Day Trial)', dayTa: 'சனி மாலை (3 நாள் சோதனைக்குப் பின்)',
    mantraEn: 'Om Shanaischaraya Namaha (108 times)', mantraTa: 'ஓம் சனைச்சராய நமஹ (108 முறை)',
  },
  rahu: {
    planetEn: 'Rahu', planetTa: 'ராகு',
    stoneEn: 'Hessonite (Gomed)', stoneTa: 'கோமேதகம் (Hessonite)',
    metalEn: 'Silver / Panchdhatu', metalTa: 'வெள்ளி / பஞ்சலோகம்',
    fingerEn: 'Middle Finger (Right Hand)', fingerTa: 'நடுவிரல் (வலது கை)',
    dayEn: 'Saturday Evening (After Consultation)', dayTa: 'சனி மாலை (ஜோதிட ஆலோசனையுடன்)',
    mantraEn: 'Om Rahave Namaha (108 times)', mantraTa: 'ஓம் ராகவே நமஹ (108 முறை)',
  },
  ketu: {
    planetEn: 'Ketu', planetTa: 'கேது',
    stoneEn: "Cat's Eye (Lehsunia)", stoneTa: 'வைடூரியம் (Cat’s Eye)',
    metalEn: 'Silver / Gold', metalTa: 'வெள்ளி / தங்கம்',
    fingerEn: 'Little / Ring Finger', fingerTa: 'சுண்டு / மோதிர விரல்',
    dayEn: 'Tuesday / Thursday (After Consultation)', dayTa: 'செவ்வாய் / வியாழன் (ஆலோசனையுடன்)',
    mantraEn: 'Om Ketave Namaha (108 times)', mantraTa: 'ஓம் கேதவே நமஹ (108 முறை)',
  },
};

const PERIOD_TEMPLATES = {
  career: [
    { startAge: 18, endAge: 26, labelEn: 'Early Career & Skill Foundation (Age 18–26)', labelTa: 'ஆரம்ப தொழில் & திறன் அடித்தளம் (வயது 18–26)' },
    { startAge: 26, endAge: 36, labelEn: 'Growth, Promotions & Role Acceleration (Age 26–36)', labelTa: 'வளர்ச்சி, பதவி உயர்வு & முன்னேற்றம் (வயது 26–36)' },
    { startAge: 36, endAge: 50, labelEn: 'Peak Authority, Leadership & Stability (Age 36–50)', labelTa: 'உச்ச பதவி, தலைமைத்துவம் & நிலைத்தன்மை (வயது 36–50)' },
    { startAge: 50, endAge: 65, labelEn: 'Executive Legacy, Mentoring & Advisory (Age 50–65)', labelTa: 'மூத்த தலைமை, ஆலோசனை & புகழ் காலம் (வயது 50–65)' },
  ],
  business: [
    { startAge: 20, endAge: 28, labelEn: 'Market Learning & Seed Preparation (Age 20–28)', labelTa: 'சந்தை அனுபவம் & ஆரம்ப தயாரிப்பு (வயது 20–28)' },
    { startAge: 28, endAge: 38, labelEn: 'Venture Launch, Client Base & Scaling (Age 28–38)', labelTa: 'தொழில் தொடக்கம் & வாடிக்கையாளர் வளர்ச்சி (வயது 28–38)' },
    { startAge: 38, endAge: 52, labelEn: 'Peak Expansion, Assets & Brand Dominance (Age 38–52)', labelTa: 'பெரிய விரிவாக்கம், சொத்து & பிராண்ட் உயர்வு (வயது 38–52)' },
    { startAge: 52, endAge: 68, labelEn: 'Wealth Preservation & Generational Legacy (Age 52–68)', labelTa: 'செல்வப் பாதுகாப்பு & பாரம்பரிய வணிகம் (வயது 52–68)' },
  ],
  education: [
    { startAge: 5, endAge: 15, labelEn: 'Primary & Secondary Schooling (Age 5–15)', labelTa: 'தொடக்க & உயர்நிலைப் பள்ளிக் கல்வி (வயது 5–15)' },
    { startAge: 15, endAge: 19, labelEn: '11th–12th Board & Entrance Exams (Age 15–19)', labelTa: '11–12 பொதுத்தேர்வு & நுழைவுத்தேர்வுகள் (வயது 15–19)' },
    { startAge: 19, endAge: 23, labelEn: 'Undergraduate College & Core Degree (Age 19–23)', labelTa: 'இளங்கலை கல்லூரிப் பட்டப்படிப்பு (வயது 19–23)' },
    { startAge: 23, endAge: 30, labelEn: 'Post-Graduation, Research / Abroad MS (Age 23–30)', labelTa: 'முதுகலை, ஆராய்ச்சி / வெளிநாட்டுக் கல்வி (வயது 23–30)' },
  ],
  finance: [
    { startAge: 21, endAge: 30, labelEn: 'Savings Foundation & Early SIP Habit (Age 21–30)', labelTa: 'சேமிப்பு அடித்தளம் & ஆரம்ப SIP பழக்கம் (வயது 21–30)' },
    { startAge: 30, endAge: 42, labelEn: 'Equity Compounding & Asset Acquisition (Age 30–42)', labelTa: 'பங்கு கூட்டு வளர்ச்சி & சொத்து சேர்க்கை (வயது 30–42)' },
    { startAge: 42, endAge: 55, labelEn: 'Peak Corpus Expansion & Diversification (Age 42–55)', labelTa: 'உச்ச செல்வ வளர்ச்சி & பல்வகை முதலீடு (வயது 42–55)' },
    { startAge: 55, endAge: 90, labelEn: 'Capital Preservation, Pension & Passive Yield (Age 55+)', labelTa: 'மூலதனப் பாதுகாப்பு & நிலையான வருமானம் (வயது 55+)' },
  ],
};

function parseYear(dateStr) {
  if (!dateStr) return null;
  const parts = String(dateStr).split(/[-/.]/);
  if (parts.length !== 3) return null;
  if (parts[0].length === 4) return parseInt(parts[0], 10);
  if (parts[2].length === 4) return parseInt(parts[2], 10);
  return null;
}

export default function GuidanceExtrasPanel({
  mode = 'career', // 'career' | 'business' | 'education' | 'finance'
  horoscope,
  birthData,
  keyPlanetId = 'mercury',
  favorableLords = [],
  startNumber = 8,
  hideTransit = false,
  isTa = false,
}) {
  const data = useMemo(() => {
    if (!horoscope) return null;
    const summary = horoscope.summary || {};
    const moonRasi = summary.moonRasi ?? 0;

    // 1. Live Jupiter (Guru) & Saturn (Sani) Transit Impact
    const gocharam = horoscope.gocharam || {};
    const gocharamPlanets = gocharam.planets || [];
    const findTransitRasi = (pid, fallback) => {
      const gp = gocharamPlanets.find((p) => String(p.id || p.planet || '').toLowerCase() === pid);
      if (gp && typeof gp.rasi === 'number') return gp.rasi;
      const gChart = horoscope.charts?.Gocharam || [];
      for (const box of gChart) {
        if ((box.occupants || []).some((o) => (typeof o === 'string' ? o : o.id) === pid)) {
          return box.rasi;
        }
      }
      return fallback;
    };

    const guruRasi = findTransitRasi('jupiter', 2); // 2026 Gemini/Cancer fallback
    const saniRasi = findTransitRasi('saturn', 11); // 2026 Pisces fallback
    const rahuRasi = findTransitRasi('rahu', 10); // 2026 Aquarius fallback
    const ketuRasi = (rahuRasi + 6) % 12;
    const guruHouse = ((guruRasi - moonRasi + 12) % 12) + 1;
    const saniHouse = ((saniRasi - moonRasi + 12) % 12) + 1;
    const rahuHouse = ((rahuRasi - moonRasi + 12) % 12) + 1;
    const ketuHouse = ((ketuRasi - moonRasi + 12) % 12) + 1;

    const guruFavorable = [2, 5, 7, 9, 11].includes(guruHouse);
    const saniFavorable = [3, 6, 11].includes(saniHouse);
    const rahuFavorable = [3, 6, 10, 11].includes(rahuHouse);
    const isSadeSati = [12, 1, 2].includes(saniHouse);
    const isAshtamaSani = saniHouse === 8;

    const modeContext = {
      career: {
        guruGoodEn: `Guru Bala Active (${guruHouse}H from Moon) — Highly auspicious for promotions, job switches, salary hikes & mentor support this year.`,
        guruGoodTa: `குரு பலம் உள்ளது (ராசிக்கு ${guruHouse}-ம் இடம்) — இந்த ஆண்டு பதவி உயர்வு, வேலை மாற்றம் & சம்பள உயர்வுக்கு மிகவும் சாதகம்.`,
        guruWarnEn: `Jupiter in ${guruHouse}H from Moon — Steady effort required; avoid sudden resignations without confirmed offers.`,
        guruWarnTa: `ராசிக்கு ${guruHouse}-ம் இடத்தில் குரு — நிதானமான உழைப்பு தேவை; உறுதியான வாய்ப்பு இல்லாமல் அவசர வேலை மாற்றம் வேண்டாம்.`,
        saniGoodEn: `Saturn in ${saniHouse}H from Moon — Golden Upachaya transit rewarding hard work with promotions and lasting career authority.`,
        saniGoodTa: `ராசிக்கு ${saniHouse}-ம் இடத்தில் சனி — கடின உழைப்பிற்குப் பதவி உயர்வும் நிலையான தொழில் அந்தஸ்தும் தரும் பொற்காலம்.`,
        saniWarnEn: `${isSadeSati ? 'Sade Sati' : isAshtamaSani ? 'Ashtama Sani' : `Saturn in ${saniHouse}H`} — Demands patience, discipline, and avoiding office politics.`,
        saniWarnTa: `${isSadeSati ? 'ஏழரைச் சனி' : isAshtamaSani ? 'அஷ்டம சனி' : `ராசிக்கு ${saniHouse}-ம் இட சனி`} — பொறுமை, ஒழுக்கம் & பணியிட வாக்குவாதம் தவிர்த்தல் அவசியம்.`,
      },
      business: {
        guruGoodEn: `Guru Bala Active (${guruHouse}H from Moon) — Excellent year for business expansion, new clients, funding & profitable partnerships.`,
        guruGoodTa: `குரு பலம் உள்ளது (ராசிக்கு ${guruHouse}-ம் இடம்) — வியாபார விரிவாக்கம், புதிய வாடிக்கையாளர்கள் & லாபகரமான ஒப்பந்தங்களுக்கு உகந்த ஆண்டு.`,
        guruWarnEn: `Jupiter in ${guruHouse}H from Moon — Focus on consolidating existing customers and controlling overhead costs.`,
        guruWarnTa: `ராசிக்கு ${guruHouse}-ம் இடத்தில் குரு — தற்போதைய வாடிக்கையாளர்களைத் தக்கவைத்தல் & செலவுக் கட்டுப்பாட்டில் கவனம் செலுத்தவும்.`,
        saniGoodEn: `Saturn in ${saniHouse}H from Moon — Strong operational growth, high profit retention, and long-term asset creation.`,
        saniGoodTa: `ராசிக்கு ${saniHouse}-ம் இடத்தில் சனி — வலுவான செயல்பாட்டு வளர்ச்சி, நிலையான லாபம் & சொத்து சேர்க்கை உண்டாகும்.`,
        saniWarnEn: `${isSadeSati ? 'Sade Sati' : isAshtamaSani ? 'Ashtama Sani' : `Saturn in ${saniHouse}H`} — Avoid risky leveraged loans; grow organically from cash reserves.`,
        saniWarnTa: `${isSadeSati ? 'ஏழரைச் சனி' : isAshtamaSani ? 'அஷ்டம சனி' : `ராசிக்கு ${saniHouse}-ம் இட சனி`} — அதிக கடன் அபாயத்தைத் தவிர்த்து லாபத்திலிருந்து படிப்படியாக வளரவும்.`,
      },
      education: {
        guruGoodEn: `Guru Bala Active (${guruHouse}H from Moon) — Strong blessings for top exam ranks, prestigious college admissions & scholarships.`,
        guruGoodTa: `குரு பலம் உள்ளது (ராசிக்கு ${guruHouse}-ம் இடம்) — தேர்வுகளில் சிறந்த மதிப்பெண், நல்ல கல்லூரி சேர்க்கை & உதவித்தொகைக்கு மிகவும் சாதகம்.`,
        guruWarnEn: `Jupiter in ${guruHouse}H from Moon — Extra teacher guidance and structured revision will keep grades strong.`,
        guruWarnTa: `ராசிக்கு ${guruHouse}-ம் இடத்தில் குரு — ஆசிரியர் வழிகாட்டுதலும் தொடர் திருப்புதலும் நல்ல மதிப்பெண்களைத் தரும்.`,
        saniGoodEn: `Saturn in ${saniHouse}H from Moon — Superb focus, exam stamina, and competitive-test victory through disciplined study.`,
        saniGoodTa: `ராசிக்கு ${saniHouse}-ம் இடத்தில் சனி — மிகச் சிறந்த கவனம் & போட்டித் தேர்வு வெற்றியைத் தரும் சாதகமான பெயர்ச்சி.`,
        saniWarnEn: `${isSadeSati ? 'Sade Sati' : isAshtamaSani ? 'Ashtama Sani' : `Saturn in ${saniHouse}H`} — Avoid procrastination; consistent daily study beats last-minute cramming.`,
        saniWarnTa: `${isSadeSati ? 'ஏழரைச் சனி' : isAshtamaSani ? 'அஷ்டம சனி' : `ராசிக்கு ${saniHouse}-ம் இட சனி`} — தாமதத்தைத் தவிர்த்து தினசரி சிறிது சிறிதாகப் படித்தால் நிச்சய வெற்றி கிட்டும்.`,
      },
      finance: {
        guruGoodEn: `Guru Bala Active (${guruHouse}H from Moon) — Auspicious year for stepping up Mutual Fund SIPs, long-term equity & Gold accumulation.`,
        guruGoodTa: `குரு பலம் உள்ளது (ராசிக்கு ${guruHouse}-ம் இடம்) — SIP உயர்வு, நீண்டகால பங்கு & தங்க முதலீட்டிற்கு மிகவும் சாதகமான ஆண்டு.`,
        guruWarnEn: `Jupiter in ${guruHouse}H from Moon — Prefer staggered SIP accumulation and debt/gold balance over large lump sums.`,
        guruWarnTa: `ராசிக்கு ${guruHouse}-ம் இடத்தில் குரு — மொத்த முதலீட்டைத் தவிர்த்து சீரான SIP & தங்க/டெப்ட் சமநிலையைப் பின்பற்றவும்.`,
        saniGoodEn: `Saturn in ${saniHouse}H from Moon — Rewards disciplined long-term compounding, fixed assets & steady dividends.`,
        saniGoodTa: `ராசிக்கு ${saniHouse}-ம் இடத்தில் சனி — பொறுமையான நீண்டகால கூட்டு வளர்ச்சி & சொத்து சேர்க்கைக்குச் சாதகமான காலம்.`,
        saniWarnEn: `${isSadeSati ? 'Sade Sati' : isAshtamaSani ? 'Ashtama Sani' : `Saturn in ${saniHouse}H`} — Protect principal; strictly avoid F&O leverage and borrowed capital.`,
        saniWarnTa: `${isSadeSati ? 'ஏழரைச் சனி' : isAshtamaSani ? 'அஷ்டம சனி' : `ராசிக்கு ${saniHouse}-ம் இட சனி`} — மூலதனப் பாதுகாப்பு முக்கியம்; F&O மற்றும் கடன் முதலீட்டைத் தவிர்க்கவும்.`,
      },
    }[mode];

    // 2. Period-Wise Life-Phase Analysis mapped to real Vimshottari Mahadasha timeline
    const birthYear = parseYear(birthData?.dob || summary?.dob) || 2000;
    const currentYear = new Date().getFullYear();
    const currentAge = Math.max(0, currentYear - birthYear);
    const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
    const favSet = new Set(favorableLords || []);

    const periods = (PERIOD_TEMPLATES[mode] || PERIOD_TEMPLATES.career).map((p) => {
      const fromYr = birthYear + p.startAge;
      const toYr = birthYear + p.endAge;
      const isCurrentPhase = currentAge >= p.startAge && currentAge <= p.endAge;

      // Find overlapping Mahadashas in this age window
      const overlapping = dashaTable.filter((d) => {
        const sY = parseYear(d.startDate);
        const eY = parseYear(d.endDate);
        if (!sY || !eY) return false;
        return eY >= fromYr && sY <= toYr;
      });

      const lordNamesEn = overlapping.map((d) => {
        const obj = d.lord && typeof d.lord === 'object' ? d.lord : null;
        return obj?.nameEn || d.nameEn || '---';
      });
      const lordNamesTa = overlapping.map((d) => {
        const obj = d.lord && typeof d.lord === 'object' ? d.lord : null;
        return obj?.nameTa || d.nameTa || obj?.nameEn || '---';
      });
      const hasFav = overlapping.some((d) => {
        const obj = d.lord && typeof d.lord === 'object' ? d.lord : null;
        const key = String(obj?.id || d.planetId || '').toLowerCase();
        return favSet.has(key);
      });

      return {
        ...p,
        yearSpan: `${fromYr} – ${toYr}`,
        isCurrentPhase,
        dashasEn: lordNamesEn.length > 0 ? lordNamesEn.join(' → ') : '---',
        dashasTa: lordNamesTa.length > 0 ? lordNamesTa.join(' → ') : '---',
        hasFav,
        verdictEn: hasFav
          ? (mode === 'career'
              ? 'High-Rise Phase — Favorable Dasha rulers accelerate promotions, recognition & income.'
              : mode === 'business'
              ? 'High-Profit Expansion Phase — Strong planetary support for scaling, assets & cash-flow.'
              : mode === 'finance'
              ? 'High-Compounding Wealth Phase — Wealth-friendly Dasha rulers amplify SIPs, equity & asset growth.'
              : 'Peak Academic Phase — Strong planetary backing for top marks, admissions & honors.')
          : (mode === 'career'
              ? 'Consolidation & Skill-Building Phase — Focus on expertise, certifications & steady progress.'
              : mode === 'business'
              ? 'Foundation & Capital-Discipline Phase — Build systems, control costs & avoid over-leverage.'
              : mode === 'finance'
              ? 'Capital-Discipline & Accumulation Phase — Stick to automated SIPs, Gold & safe debt allocation.'
              : 'Steady Effort Phase — Disciplined daily study & mentorship ensure consistent academic growth.'),
        verdictTa: hasFav
          ? (mode === 'career'
              ? 'உயர்வு தரும் காலம் — சாதகமான தசா அதிபதிகள் பதவி உயர்வு & வருமான வளர்ச்சியைத் தருவார்கள்.'
              : mode === 'business'
              ? 'லாப விரிவாக்கக் காலம் — வணிக வளர்ச்சி, சொத்து சேர்க்கை & வருமானத்திற்கு மிகச் சாதகம்.'
              : mode === 'finance'
              ? 'உச்ச செல்வ வளர்ச்சிக் காலம் — சாதகமான தசைகள் SIP, பங்கு & சொத்து மதிப்பைப் பெருக்கும்.'
              : 'சிறந்த கல்வி உயர்வுக் காலம் — உயர்ந்த மதிப்பெண், நல்ல கல்லூரி சேர்க்கை & வெற்றி கிட்டும்.')
          : (mode === 'career'
              ? 'திறன் மேம்பாட்டுக் காலம் — அனுபவம், புதிய திறன்கள் & சீரான வளர்ச்சியில் கவனம் செலுத்தவும்.'
              : mode === 'business'
              ? 'அடித்தள & செலவுக் கட்டுப்பாட்டுக் காலம் — அமைப்பை வலுப்படுத்தி பாதுகாப்பாகச் செயல்படவும்.'
              : mode === 'finance'
              ? 'மூலதனப் பாதுகாப்பு & சேமிப்புக் காலம் — தானியங்கு SIP, தங்கம் & பாதுகாப்பான சேமிப்பில் கவனம் செலுத்தவும்.'
              : 'சீரான உழைப்புக் காலம் — ஒழுங்கான திருப்புதலும் வழிகாட்டுதலும் நல்ல முன்னேற்றம் தரும்.'),
      };
    });

    const gem = GEMSTONE_BY_PLANET[keyPlanetId] || GEMSTONE_BY_PLANET.mercury;
    const rahuNoteEn = rahuFavorable
      ? (mode === 'career'
          ? `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Unlocks bold career leaps, MNC/foreign opportunities & rapid visibility.`
          : mode === 'business'
          ? `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Accelerates digital marketing, unconventional deals & revenue breakthroughs.`
          : mode === 'finance'
          ? `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Supports tech/global ETF diversification & bold long-term themes (keep strict cap).`
          : `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Sharpens competitive-exam edge, tech learning & foreign admission luck.`)
      : (mode === 'career'
          ? `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Avoid impulsive job switches or office rumors; verify offers carefully.`
          : mode === 'business'
          ? `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Double-check vendor contracts & avoid speculative shortcuts.`
          : mode === 'finance'
          ? `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Strictly avoid hot stock tips, F&O speculation & unregulated apps.`
          : `Rahu in ${rahuHouse}H / Ketu in ${ketuHouse}H — Stay alert against phone/social-media distractions during exam prep.`);
    const rahuNoteTa = rahuFavorable
      ? (mode === 'career'
          ? `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — வெளிநாட்டு/MNC வாய்ப்புகள் & விரைவான தொழில் முன்னேற்றம் தரும்.`
          : mode === 'business'
          ? `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — டிஜிட்டல் வளர்ச்சி, புதிய ஒப்பந்தங்கள் & வருமான உயர்வுக்கு சாதகம்.`
          : mode === 'finance'
          ? `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — டெக் & சர்வதேச ETF பல்வகை முதலீட்டிற்கு வரம்புடன் சாதகம்.`
          : `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — போட்டித் தேர்வு வெற்றி, தொழில்நுட்பக் கல்வி & வெளிநாட்டு வாய்ப்புக்கு சாதகம்.`)
      : (mode === 'career'
          ? `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — அவசர வேலை மாற்றம் & பணியிட வதந்திகளைத் தவிர்த்து நிதானமாக முடிவெடுக்கவும்.`
          : mode === 'business'
          ? `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — ஒப்பந்தங்களை கவனமாகப் பரிசீலித்து பாதுகாப்பான முதலீடு செய்யவும்.`
          : mode === 'finance'
          ? `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — உறுதிப்படுத்தப்படாத டிப்ஸ், F&O மற்றும் அவசர ஊக முதலீடுகளைத் தவிர்க்கவும்.`
          : `ராகு ${rahuHouse}-ம் இடம் / கேது ${ketuHouse}-ம் இடம் — தேர்வு நேரத்தில் மொபைல் கவனச்சிதறலைத் தவிர்த்து ஒழுங்காகப் படிக்கவும்.`);

    return {
      guruRasi,
      saniRasi,
      rahuRasi,
      ketuRasi,
      guruHouse,
      saniHouse,
      rahuHouse,
      ketuHouse,
      guruFavorable,
      saniFavorable,
      rahuFavorable,
      rahuNoteEn,
      rahuNoteTa,
      modeContext,
      periods,
      gem,
    };
  }, [horoscope, birthData?.dob, mode, keyPlanetId, favorableLords]);

  if (!data) return null;

  const nTransit = startNumber;
  const nPeriod = hideTransit ? startNumber : startNumber + 1;
  const nGem = hideTransit ? startNumber + 1 : startNumber + 2;

  return (
    <div className="space-y-4">
      {/* LIVE JUPITER, SATURN & RAHU-KETU TRANSIT (GOCHARAM) IMPACT */}
      {!hideTransit && (
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
        <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
          <Orbit className="w-4 h-4 text-amber-600" />
          <span>
            {isTa
              ? `${nTransit}. நடப்பு குரு, சனி & ராகு–கேது பெயர்ச்சி தாக்கம் (இந்த ஆண்டின் கோச்சாரம்)`
              : `${nTransit}. Live Jupiter, Saturn & Rahu–Ketu Transit Impact (This Year’s Gocharam)`}
          </span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
          <div className={`p-3.5 rounded-xl border space-y-1.5 ${
            data.guruFavorable
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                {data.guruFavorable ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
                <span>{isTa ? `குரு பெயர்ச்சி (${RASHIS[data.guruRasi]?.ta} — ${data.guruHouse}-ம் இடம்)` : `Jupiter Transit (${RASHIS[data.guruRasi]?.en} — ${data.guruHouse}H from Moon)`}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${data.guruFavorable ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                {data.guruFavorable ? (isTa ? 'குரு பலம்' : 'FAVORABLE') : (isTa ? 'நிதானம்' : 'MODERATE')}
              </span>
            </div>
            <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
              {data.guruFavorable
                ? (isTa ? data.modeContext.guruGoodTa : data.modeContext.guruGoodEn)
                : (isTa ? data.modeContext.guruWarnTa : data.modeContext.guruWarnEn)}
            </p>
          </div>

          <div className={`p-3.5 rounded-xl border space-y-1.5 ${
            data.saniFavorable
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                {data.saniFavorable ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
                <span>{isTa ? `சனி பெயர்ச்சி (${RASHIS[data.saniRasi]?.ta} — ${data.saniHouse}-ம் இடம்)` : `Saturn Transit (${RASHIS[data.saniRasi]?.en} — ${data.saniHouse}H from Moon)`}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${data.saniFavorable ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                {data.saniFavorable ? (isTa ? 'சாதகம்' : 'FAVORABLE') : (isTa ? 'கவனம்' : 'DISCIPLINE')}
              </span>
            </div>
            <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
              {data.saniFavorable
                ? (isTa ? data.modeContext.saniGoodTa : data.modeContext.saniGoodEn)
                : (isTa ? data.modeContext.saniWarnTa : data.modeContext.saniWarnEn)}
            </p>
          </div>

          <div className={`p-3.5 rounded-xl border space-y-1.5 ${
            data.rahuFavorable
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
              : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                {data.rahuFavorable ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-amber-600" />}
                <span>{isTa ? `ராகு–கேது அச்சு (${data.rahuHouse}/${data.ketuHouse})` : `Rahu–Ketu Axis (${data.rahuHouse}H / ${data.ketuHouse}H)`}</span>
              </span>
              <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${data.rahuFavorable ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'}`}>
                {data.rahuFavorable ? (isTa ? 'வாய்ப்பு' : 'BREAKTHROUGH') : (isTa ? 'எச்சரிக்கை' : 'CAUTION')}
              </span>
            </div>
            <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
              {isTa ? data.rahuNoteTa : data.rahuNoteEn}
            </p>
          </div>
        </div>
      </div>
      )}

      {/* PERIOD-WISE LIFE-PHASE ANALYSIS */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
        <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
          <CalendarRange className="w-4 h-4 text-amber-600" />
          <span>
            {isTa
              ? `${nPeriod}. காலகட்ட வாரியான (வயது வாரியான) விரிவான பலன் அட்டவணை`
              : `${nPeriod}. Period-Wise Life-Phase Roadmap (Mapped to Your Vimshottari Mahadashas)`}
          </span>
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
          {data.periods.map((p, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-xl border space-y-1.5 ${
                p.isCurrentPhase
                  ? 'bg-amber-50/85 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700'
                  : p.hasFav
                  ? 'bg-emerald-50/50 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/40'
                  : 'bg-slate-50/70 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-black text-slate-900 dark:text-stone-100">
                  {isTa ? p.labelTa : p.labelEn}
                </span>
                <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-stone-400">
                  {p.yearSpan}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {p.isCurrentPhase && (
                  <span className="px-2 py-0.5 rounded-full bg-[#7A1A22] text-amber-100 text-[9px] font-black">
                    {isTa ? 'தற்போதைய காலகட்டம்' : 'CURRENT STAGE'}
                  </span>
                )}
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${p.hasFav ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-200'}`}>
                  {p.hasFav ? (isTa ? 'உயர்வு காலகட்டம்' : 'PEAK GROWTH') : (isTa ? 'அடித்தள காலகட்டம்' : 'FOUNDATION')}
                </span>
                <span className="text-[10px] font-semibold text-indigo-800 dark:text-amber-300">
                  {isTa ? 'தசைகள்:' : 'Dashas:'} {isTa ? p.dashasTa : p.dashasEn}
                </span>
              </div>
              <p className="text-slate-700 dark:text-stone-300 leading-relaxed">
                {isTa ? p.verdictTa : p.verdictEn}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CLASSICAL GEMSTONE (RATNA) GUIDANCE */}
      <div className="bg-white dark:bg-[#1E1815] border border-purple-200 dark:border-purple-800/50 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
        <h4 className="font-black text-sm text-purple-950 dark:text-purple-200 flex items-center gap-2 border-b border-purple-100 dark:border-purple-900/40 pb-2">
          <Gem className="w-4 h-4 text-purple-600" />
          <span>
            {isTa
              ? `${nGem}. பாரம்பரிய ரத்தினம் (கல்) வழிகாட்டுதல் — ${data.gem.planetTa} பலம்`
              : `${nGem}. Classical Gemstone (Ratna) Guidance — Strengthening ${data.gem.planetEn}`}
          </span>
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
          <div className="p-2.5 rounded-xl bg-purple-50/70 dark:bg-purple-950/25 border border-purple-200/70 dark:border-purple-800/40">
            <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'பரிந்துரைத்த ரத்தினம்' : 'Recommended Gemstone'}</span>
            <span className="font-black text-purple-900 dark:text-purple-200 mt-0.5 block">{isTa ? data.gem.stoneTa : data.gem.stoneEn}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
            <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'உலோகம்' : 'Metal'}</span>
            <span className="font-bold text-slate-900 dark:text-stone-100 mt-0.5 block">{isTa ? data.gem.metalTa : data.gem.metalEn}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
            <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'அணியும் விரல்' : 'Wearing Finger'}</span>
            <span className="font-bold text-slate-900 dark:text-stone-100 mt-0.5 block">{isTa ? data.gem.fingerTa : data.gem.fingerEn}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
            <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'அணியும் நாள்' : 'Wearing Day & Time'}</span>
            <span className="font-bold text-slate-900 dark:text-stone-100 mt-0.5 block">{isTa ? data.gem.dayTa : data.gem.dayEn}</span>
          </div>
        </div>
        <div className="text-[10.5px] text-slate-600 dark:text-stone-400 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pt-1 border-t border-purple-100 dark:border-stone-800">
          <span>
            <strong>{isTa ? 'ஜப மந்திரம்:' : 'Energizing Mantra:'}</strong> {isTa ? data.gem.mantraTa : data.gem.mantraEn}
          </span>
          <span className="italic text-[10px] text-purple-800/80 dark:text-purple-300/80">
            {isTa ? '* அணிவதற்கு முன் 3 நாட்கள் சோதனை செய்து தகுதியான ஜோதிடரிடம் உறுதிப்படுத்தவும்.' : '* Perform a 3-day trial & confirm suitability with a qualified astrologer before permanent wear.'}
          </span>
        </div>
      </div>
    </div>
  );
}
