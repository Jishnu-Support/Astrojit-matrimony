/**
 * Complete Daily Panchangam -> WhatsApp Alert Placeholder Builder
 * Formats every Daily Panchangam line & section into clean, attractive,
 * properly aligned WhatsApp-ready text in all 6 languages.
 */
import { buildSankalpamData } from './sankalpamHelper';
import {
  NAKSHATRA_LIST,
  RASI_LIST,
  resolveNakshatraIndex,
  resolveRasiIndex,
} from './taraChandrabalam';
import { NAK_TO_RASIS } from './nakshatraRasiMap';
import { calculateThirukanithaHoroscope } from './thirukanithaEngine';
import { localizePanchangValue } from './multiLangDict';

const GANESHA_SLOKA = {
  en: `🕉️ *Om Sri Ganeshaya Namah*\n_Shuklambaradharam Vishnum_\n_Shashivarnam Chaturbhujam |_\n_Prasannavadanam Dhyayet_\n_Sarva Vighnopashantaye ||_`,
  ta: `🕉️ *ஓம் ஸ்ரீ கணேசாய நம:*\n_சுக்லாம்பரதரம் விஷ்ணும்_\n_சசிவர்ணம் சதுர்புஜம் |_\n_ப்ரஸன்ன வதனம் த்யாயேத்_\n_ஸர்வ விக்னோப சாந்தயே ||_`,
  kn: `🕉️ *ಓಂ ಶ್ರೀ ಗಣೇಶಾಯ ನಮಃ*\n_ಶುಕ್ಲಾಂಬರಧರಂ ವಿಷ್ಣುಂ_\n_ಶಶಿವರ್ಣಂ ಚತುರ್ಭುಜಂ |_\n_ಪ್ರಸನ್ನವದನಂ ಧ್ಯಾಯೇತ್_\n_ಸರ್ವ ವಿಘ್ನೋಪಶಾಂತಯೇ ||_`,
  hi: `🕉️ *ॐ श्री गणेशाय नमः*\n_शुक्लाम्बरधरं विष्णुं_\n_शशिवर्णं चतुर्भुजम् |_\n_प्रसन्नवदनं ध्यायेत्_\n_सर्वविघ्नोपशान्तये ||_`,
  te: `🕉️ *ఓం శ్రీ గణేశాయ నమః*\n_శుక్లాంబరధరం విష్ణుం_\n_శశివర్ణం చతుర్భుజం |_\n_ప్రసన్నవదనం ధ్యాయేత్_\n_సర్వ విఘ్నోపశాంతయే ||_`,
  bn: `🕉️ *ওঁ শ্রী গণেশায় নমঃ*\n_শুক্লাম্বরধরং বিষ্ণুং_\n_শশিবর্ণং চতুর্ভুজম্ |_\n_প্রসন্নবদনং ধ্যায়্যেৎ_\n_সর্ববিঘ্নোপশান্তয়ে ||_`,
};

const ISHTA_DEVATA_LABEL = {
  en: 'Ishta Devata',
  ta: 'இஷ்ட தெய்வம்',
  kn: 'ಇಷ್ಟ ದೇವತೆ',
  hi: 'इष्ट देवता',
  te: 'ఇష్ట దేవత',
  bn: 'ইষ্ট দেবতা',
};

const HORA_CYCLE = [
  { key: 'Sun', ta: 'சூரியன்', en: 'Sun', auspicious: false },
  { key: 'Venus', ta: 'சுக்கிரன்', en: 'Venus', auspicious: true },
  { key: 'Mercury', ta: 'புதன்', en: 'Mercury', auspicious: true },
  { key: 'Moon', ta: 'சந்திரன்', en: 'Moon', auspicious: true },
  { key: 'Saturn', ta: 'சனி', en: 'Saturn', auspicious: false },
  { key: 'Jupiter', ta: 'குரு', en: 'Jupiter', auspicious: true },
  { key: 'Mars', ta: 'செவ்வாய்', en: 'Mars', auspicious: false },
];
const DAY_START_HORA_IDX = [0, 3, 6, 2, 5, 1, 4]; // Sun..Sat

const SUBHA_TABLE = [
  {
    morningTa: '7:30 – 10:00', morningEn: '7:30 AM – 10:00 AM',
    afternoonTa: '2:00 – 4:30', afternoonEn: '2:00 PM – 4:30 PM',
    nightTa: '9:00 – 12:00', nightEn: '9:00 PM – 12:00 AM',
    actTa: 'மருந்து உண்ண, மேலானோர் பேட்டி காண, பிரயாணம் செய்ய',
    actEn: 'Taking medicine, meeting elders/authorities, travelling',
  },
  {
    morningTa: '6:00 – 7:00', morningEn: '6:00 AM – 7:00 AM',
    afternoonTa: '12:00 – 2:00', afternoonEn: '12:00 PM – 2:00 PM',
    nightTa: '6:00 – 9:00, 10:00 – 11:00', nightEn: '6:00 PM – 9:00 PM, 10:00 PM – 11:00 PM',
    actTa: 'புதுநகை வாங்க, ஆடை உடுத்த, புதுக்கடை திறக்க',
    actEn: 'Buying new jewelry, wearing new clothes, opening new shop',
  },
  {
    morningTa: '10:30 – 11:00', morningEn: '10:30 AM – 11:00 AM',
    afternoonTa: '12:00 – 1:00, 4:30 – 6:00', afternoonEn: '12:00 PM – 1:00 PM, 4:30 PM – 6:00 PM',
    nightTa: '7:00 – 8:00, 10:00 – 12:00', nightEn: '7:00 PM – 8:00 PM, 10:00 PM – 12:00 AM',
    actTa: 'ஆபரேஷன் சிகிச்சை செய்ய, ஆயுதஞ் செய்ய, யந்திரம் தயாரிக்க',
    actEn: 'Medical/surgical treatment, making tools, preparing yantras',
  },
  {
    morningTa: '9:00 – 10:00', morningEn: '9:00 AM – 10:00 AM',
    afternoonTa: '1:30 – 3:00, 4:00 – 5:00', afternoonEn: '1:30 PM – 3:00 PM, 4:00 PM – 5:00 PM',
    nightTa: '7:00 – 10:00, 11:00 – 12:00', nightEn: '7:00 PM – 10:00 PM, 11:00 PM – 12:00 AM',
    actTa: 'கலை பயில, கணிதாரம்பம் செய்ய, பொன் உருக்க, வியாபாரம் செய்ய',
    actEn: 'Learning arts, starting accounts/math, melting gold, trade & business',
  },
  {
    morningTa: '9:00 – 10:30', morningEn: '9:00 AM – 10:30 AM',
    afternoonTa: '1:00 – 1:30, 4:30 – 6:00', afternoonEn: '1:00 PM – 1:30 PM, 4:30 PM – 6:00 PM',
    nightTa: '6:00 – 7:00, 8:00 – 9:00', nightEn: '6:00 PM – 7:00 PM, 8:00 PM – 9:00 PM',
    actTa: 'மேலோர் கண் காண, கடன் தீர்க்க, புதுவஸ்திரம் வாங்க',
    actEn: 'Meeting elders/authorities, clearing debts, buying new clothes',
  },
  {
    morningTa: '6:00 – 9:00', morningEn: '6:00 AM – 9:00 AM',
    afternoonTa: '1:00 – 1:30, 5:00 – 6:00', afternoonEn: '1:00 PM – 1:30 PM, 5:00 PM – 6:00 PM',
    nightTa: '8:00 – 9:00, 10:30 – 11:00', nightEn: '8:00 PM – 9:00 PM, 10:30 PM – 11:00 PM',
    actTa: 'ஆபரணம் அணிய, தொழில் தொடங்க, சுபம் பேச',
    actEn: 'Wearing jewelry, starting business/work, auspicious talks',
  },
  {
    morningTa: '7:00 – 7:30, 10:30 – 12:00', morningEn: '7:00 AM – 7:30 AM, 10:30 AM – 12:00 PM',
    afternoonTa: '12:00 – 1:00, 5:00 – 6:00', afternoonEn: '12:00 PM – 1:00 PM, 5:00 PM – 6:00 PM',
    nightTa: '6:00 – 7:30, 9:00 – 10:00', nightEn: '6:00 PM – 7:30 PM, 9:00 PM – 10:00 PM',
    actTa: 'ஆயுதம் பழக, யாத்திரை போக, வாடகை செய்ய',
    actEn: 'Practicing tools, going on pilgrimage/journey, renting/leasing',
  },
];

const GOWRI_META = {
  Uthi: { ta: 'உத்தி', en: 'Uthi', auspicious: true },
  Amirdham: { ta: 'அமுதம்', en: 'Amirdham', auspicious: true },
  Rogam: { ta: 'ரோகம்', en: 'Rogam', auspicious: false },
  Labam: { ta: 'லாபம்', en: 'Labam', auspicious: true },
  Dhanam: { ta: 'தனம்', en: 'Dhanam', auspicious: true },
  Sugam: { ta: 'சுகம்', en: 'Sugam', auspicious: true },
  Soram: { ta: 'சோரம்', en: 'Soram', auspicious: false },
  Visham: { ta: 'விஷம்', en: 'Visham', auspicious: false },
};
const GOWRI_DAY_SLOTS = [
  '6:00–7:30 AM', '7:30–9:00 AM', '9:00–10:30 AM', '10:30–12:00 PM',
  '12:00–1:30 PM', '1:30–3:00 PM', '3:00–4:30 PM', '4:30–6:00 PM',
];
const GOWRI_NIGHT_SLOTS = [
  '6:00–7:30 PM', '7:30–9:00 PM', '9:00–10:30 PM', '10:30–12:00 AM',
  '12:00–1:30 AM', '1:30–3:00 AM', '3:00–4:30 AM', '4:30–6:00 AM',
];
const GOWRI_DAY = [
  ['Uthi', 'Amirdham', 'Rogam', 'Labam', 'Dhanam', 'Sugam', 'Soram', 'Visham'],
  ['Amirdham', 'Visham', 'Soram', 'Labam', 'Dhanam', 'Uthi', 'Soram', 'Uthi'],
  ['Rogam', 'Labam', 'Visham', 'Sugam', 'Amirdham', 'Soram', 'Uthi', 'Dhanam'],
  ['Labam', 'Uthi', 'Sugam', 'Rogam', 'Sugam', 'Labam', 'Dhanam', 'Amirdham'],
  ['Dhanam', 'Sugam', 'Soram', 'Visham', 'Uthi', 'Amirdham', 'Rogam', 'Labam'],
  ['Sugam', 'Soram', 'Visham', 'Uthi', 'Amirdham', 'Rogam', 'Labam', 'Dhanam'],
  ['Soram', 'Visham', 'Uthi', 'Amirdham', 'Rogam', 'Labam', 'Dhanam', 'Sugam'],
];
const GOWRI_NIGHT = [
  ['Dhanam', 'Sugam', 'Soram', 'Visham', 'Uthi', 'Amirdham', 'Rogam', 'Labam'],
  ['Soram', 'Rogam', 'Uthi', 'Amirdham', 'Sugam', 'Visham', 'Labam', 'Amirdham'],
  ['Uthi', 'Sugam', 'Labam', 'Soram', 'Visham', 'Dhanam', 'Amirdham', 'Rogam'],
  ['Dhanam', 'Amirdham', 'Rogam', 'Visham', 'Dhanam', 'Visham', 'Soram', 'Sugam'],
  ['Uthi', 'Soram', 'Amirdham', 'Labam', 'Rogam', 'Rogam', 'Labam', 'Sugam'],
  ['Soram', 'Labam', 'Rogam', 'Dhanam', 'Amirdham', 'Labam', 'Dhanam', 'Amirdham'],
  ['Labam', 'Sugam', 'Visham', 'Sugam', 'Soram', 'Uthi', 'Amirdham', 'Rogam'],
];

function fmtHour12(h24) {
  const h = ((h24 % 24) + 24) % 24;
  const ap = h < 12 ? 'AM' : 'PM';
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr} ${ap}`;
}

export function buildExtendedPanchangFields(panchang, lang = 'en', loc = (v) => v) {
  const isTa = lang === 'ta';
  const dateIso = panchang?.date || new Date().toISOString().slice(0, 10);
  const parsedDate = new Date(`${dateIso}T00:00:00`);
  const dow = Number.isNaN(parsedDate.getTime()) ? new Date().getDay() : parsedDate.getDay();

  // 1. Sankalpam & 6-9 Pillars (Samvatsara, Masa, Ayana, Ritu)
  let sankalpamInfo = null;
  try {
    sankalpamInfo = buildSankalpamData({
      panchang,
      selectedDate: dateIso,
      tithiLocalized: loc(panchang?.tithi?.name || ''),
      nakshatraLocalized: loc(panchang?.nakshatra?.name || ''),
      yogaLocalized: loc(panchang?.yoga?.name || ''),
      karanaLocalized: loc(panchang?.karana?.name || ''),
      lang,
    });
  } catch {
    sankalpamInfo = null;
  }

  const samvatsara = sankalpamInfo?.pillars?.[0]?.value || loc(panchang?.tamilDate?.yearEn || '');
  const ayana = sankalpamInfo?.pillars?.[1]?.value || loc(panchang?.astronomicalData?.ayana || '');
  const ritu = sankalpamInfo?.pillars?.[2]?.value || loc(panchang?.astronomicalData?.ritu || '');
  const masa = sankalpamInfo?.pillars?.[3]?.value || loc(panchang?.tamilDate?.monthEn || '');
  const shakaSamvat = panchang?.astronomicalData?.shakaSamvat || '';
  const vikramSamvat = panchang?.astronomicalData?.vikramSamvat || '';

  // Professionally aligned WhatsApp Sankalpam:
  // - Omits "Sri Parameshwara Preethyartham" and leaves a clean blank space (______________)
  // - Highlights *(Ishta Devata)* in brackets
  let sankalpamText = '';
  if (sankalpamInfo) {
    const ishtaLabel = ISHTA_DEVATA_LABEL[lang] || ISHTA_DEVATA_LABEL.en;
    const p = sankalpamInfo.pillars;
    const line1Pillars = p.slice(0, 5).map((item) => `*${item.value}* ${item.suffix}`.trim()).join(', ');
    const line2Pillars = p.slice(5, 10).map((item) => `*${item.value}* ${item.suffix}`.trim()).join(', ');
    sankalpamText = [
      `${sankalpamInfo.ui.opening} ______________,`,
      `_${sankalpamInfo.ui.preamble}_`,
      `• ${line1Pillars}`,
      `• ${line2Pillars}`,
      `${sankalpamInfo.ui.closingPre} *(${ishtaLabel})* ${sankalpamInfo.ui.closingPost}`,
    ].join('\n');
  }

  // 2. Chandrashtamam & Vratam (Live Thirukanitha exact Moon longitude — matches Daily Rasi Palan)
  const todayNakIdx = resolveNakshatraIndex(panchang?.nakshatra?.name);
  let todayMoonRasiIdx = -1;
  try {
    const nowUtc = new Date();
    const nowIst = new Date(nowUtc.getTime() + 5.5 * 3600 * 1000);
    const todayIstIso = nowIst.toISOString().slice(0, 10);
    const safeDate = String(dateIso || todayIstIso).slice(0, 10);
    const useLiveNow = safeDate === todayIstIso;
    const calcHour = useLiveNow ? nowIst.getUTCHours() : 12;
    const calcMin = useLiveNow ? nowIst.getUTCMinutes() : 0;
    const hh24 = String(calcHour).padStart(2, '0');
    const mm24 = String(calcMin).padStart(2, '0');
    const hh12 = String(calcHour % 12 || 12).padStart(2, '0');
    const ampm = calcHour >= 12 ? 'PM' : 'AM';
    const horo = calculateThirukanithaHoroscope({
      name: 'Panchang Alert Moon',
      dob: safeDate,
      dobTime: `${hh24}:${mm24}`,
      dobTime12: `${hh12}:${mm24}:00 ${ampm}`,
      placeName: 'Chennai',
      city: 'Chennai',
      lat: 13.0827,
      lon: 80.2707,
      utcOffset: '05:30 UTC',
      isTransitCalc: true,
    });
    const moonP = (horo?.planets || []).find((p) => p.id === 'moon');
    if (typeof moonP?.rasi === 'number') todayMoonRasiIdx = moonP.rasi;
  } catch {
    // fallback below
  }
  if (todayMoonRasiIdx < 0) {
    todayMoonRasiIdx = resolveRasiIndex(panchang?.rashi?.name || panchang?.moonSign?.name) >= 0
      ? resolveRasiIndex(panchang?.rashi?.name || panchang?.moonSign?.name)
      : (todayNakIdx >= 0 ? (NAKSHATRA_LIST[todayNakIdx]?.rasiIdx ?? -1) : -1);
  }

  let chandrashtamamRasi = '';
  let chandrashtamamStars = '';
  if (todayMoonRasiIdx >= 0) {
    const chandraRasiIdx = (todayMoonRasiIdx + 5) % 12;
    const chandraRasi = RASI_LIST[chandraRasiIdx];
    const chandraStars = NAKSHATRA_LIST.filter((n) => (NAK_TO_RASIS[n.idx] || [n.rasiIdx]).includes(chandraRasiIdx));
    chandrashtamamRasi = chandraRasi ? (isTa ? `${chandraRasi.ta} ராசி` : loc(chandraRasi.en)) : '';
    chandrashtamamStars = chandraStars.map((s) => (isTa ? s.ta : loc(s.en))).join(', ');
  }

  const tithiRaw = String(panchang?.tithi?.name || '').toLowerCase();
  const pakshaRaw = String(panchang?.tithi?.paksha || '').toLowerCase();
  const nakRaw = String(panchang?.nakshatra?.name || '').toLowerCase();
  const isKrishna = pakshaRaw.includes('krishna') || pakshaRaw.includes('தேய்பிறை');
  const isShukla = pakshaRaw.includes('shukla') || pakshaRaw.includes('வளர்பிறை');
  const vratams = [];
  if (tithiRaw.includes('amavasya')) vratams.push(isTa ? 'அமாவாசை (பித்ரு தர்ப்பணம்)' : 'Amavasai (Pitru Tarpanam)');
  if (tithiRaw.includes('purnima')) vratams.push(isTa ? 'பௌர்ணமி விரதம்' : 'Pournami Vratam');
  if (tithiRaw.includes('ekadashi')) vratams.push(isTa ? 'ஏகாதசி விரதம்' : 'Ekadashi Vratam');
  if (tithiRaw.includes('trayodashi')) vratams.push(isTa ? 'பிரதோஷம்' : 'Pradosham');
  if (tithiRaw.includes('chaturthi')) {
    if (isKrishna) vratams.push(isTa ? 'சங்கடஹர சதுர்த்தி' : 'Sankatahara Chaturthi');
    else if (isShukla) vratams.push(isTa ? 'விநாயகர் சதுர்த்தி விரதம்' : 'Vinayaka Chaturthi Vratam');
  }
  if (tithiRaw.includes('shashthi')) vratams.push(isTa ? 'சஷ்டி விரதம்' : 'Sashti Vratam');
  if (tithiRaw.includes('chaturdashi') && isKrishna) vratams.push(isTa ? 'மாத சிவராத்திரி' : 'Masa Shivaratri');
  if (tithiRaw.includes('ashtami')) vratams.push(isTa ? 'அஷ்டமி (பைரவர் வழிபாடு)' : 'Ashtami (Bhairava Worship)');
  if (tithiRaw.includes('navami')) vratams.push(isTa ? 'நவமி' : 'Navami');
  if (nakRaw.includes('krittika')) vratams.push(isTa ? 'கார்த்திகை நட்சத்திரம்' : 'Krittigai Star');
  if (nakRaw.includes('ardra')) vratams.push(isTa ? 'திருவாதிரை' : 'Thiruvadirai');
  if (nakRaw.includes('shravana')) vratams.push(isTa ? 'திருவோணம்' : 'Thiruvonam');
  if (nakRaw.includes('rohini')) vratams.push(isTa ? 'ரோகிணி' : 'Rohini');
  const vratamText = vratams.length > 0
    ? vratams.join(', ')
    : (isTa ? 'இன்று பொதுவான சுப தினம் (வழக்கமான வழிபாடு உகந்தது)' : 'Regular Panchangam Day — suitable for daily prayers');

  // 3. Nokku Naal Details & Amirthathi Yogam Full Periods
  let nokkuNaalDetails = '';
  if (panchang?.nokkuNaal) {
    const desc = isTa ? (panchang.nokkuNaal.descTa || panchang.nokkuNaal.descEn || '') : (panchang.nokkuNaal.descEn || '');
    const nextStr = panchang.nokkuNaal.next && panchang.nokkuNaal.endTime
      ? (isTa
          ? `${panchang.nokkuNaal.endTime} பிறகு: ${panchang.nokkuNaal.next.ta} (${panchang.nokkuNaal.next.nakNameTa})`
          : `After ${panchang.nokkuNaal.endTime}: ${loc(panchang.nokkuNaal.next.en)} (${loc(panchang.nokkuNaal.next.nakNameEn)})`)
      : '';
    nokkuNaalDetails = [desc, nextStr].filter(Boolean).join('\n  ↳ ');
  }

  let amirthathiPeriods = '';
  if (panchang?.amirthathiYogam) {
    const periods = panchang.amirthathiYogam.periods || [panchang.amirthathiYogam];
    amirthathiPeriods = periods.map((per) => {
      const title = isTa ? (per.ta || per.en) : loc(per.en || '');
      const nak = isTa ? (per.nakNameTa || per.nakNameEn || '') : loc(per.nakNameEn || '');
      const end = per.endTime === 'Next Sunrise' && isTa ? 'மறுநாள் உதயம்' : (per.endTime || '');
      const range = per.startTime && end ? ` (${per.startTime} → ${end})` : '';
      return `• *${title}*${nak ? ` — ${nak}` : ''}${range}`;
    }).join('\n');
  }

  // 4. Best Times Today (Smart Muhurtham Finder — clean bulleted lines)
  const bestTimesToday = Array.isArray(panchang?.bestTimesToday) && panchang.bestTimesToday.length > 0
    ? panchang.bestTimesToday.map((slot, i) => (
        `${i + 1}. *${isTa ? (slot.labelTa || slot.labelEn) : slot.labelEn}:* ${slot.time}`
      )).join('\n')
    : '';

  // 5. Subha Neram (Subha Horaikal — clean aligned lines)
  const subha = SUBHA_TABLE[dow] || SUBHA_TABLE[0];
  const subhaHoraikal = isTa
    ? `• காலை: ${subha.morningTa}\n• பகல்: ${subha.afternoonTa}\n• இரவு: ${subha.nightTa}\n• _சுப காரியங்கள்:_ ${subha.actTa}`
    : `• Morning: ${subha.morningEn}\n• Afternoon: ${subha.afternoonEn}\n• Night: ${subha.nightEn}\n• _Best For:_ ${subha.actEn}`;

  // 6. Gowri Nalla Neram — Full Daytime & Nighttime Auspicious Slots
  const gowriDaySlots = (GOWRI_DAY[dow] || GOWRI_DAY[0])
    .map((k, idx) => ({ time: GOWRI_DAY_SLOTS[idx], ...GOWRI_META[k] }))
    .filter((s) => s.auspicious)
    .map((s) => `• ${s.time} (${isTa ? s.ta : s.en})`)
    .join('\n');

  const gowriNightSlots = (GOWRI_NIGHT[dow] || GOWRI_NIGHT[0])
    .map((k, idx) => ({ time: GOWRI_NIGHT_SLOTS[idx], ...GOWRI_META[k] }))
    .filter((s) => s.auspicious)
    .map((s) => `• ${s.time} (${isTa ? s.ta : s.en})`)
    .join('\n');

  // 7. Daily 12 Lagna Transition Table (clean 2-per-line pairs)
  let lagnaTransitions = '';
  if (Array.isArray(panchang?.lagnaTransitions) && panchang.lagnaTransitions.length > 0) {
    const items = panchang.lagnaTransitions.map((lg) => {
      const rObj = RASI_LIST[lg.rasiIndex];
      const rName = isTa ? (rObj?.ta || lg.rasiTamil || lg.rasiName) : loc(rObj?.en || lg.rasiName);
      return `• *${rName}:* ${lg.startTime} – ${lg.endTime}`;
    });
    lagnaTransitions = items.join('\n');
  }

  // 8. Day & Night Graha Horai Schedules (clean aligned lines)
  const startIdx = DAY_START_HORA_IDX[dow] ?? 0;
  const dayGrahaHorai = Array.from({ length: 12 }, (_, i) => {
    const h = HORA_CYCLE[(startIdx + i) % 7];
    return `• ${fmtHour12(6 + i)} – ${fmtHour12(7 + i)} : *${isTa ? h.ta : loc(h.en)}*`;
  }).join('\n');

  const nightGrahaHorai = Array.from({ length: 12 }, (_, i) => {
    const h = HORA_CYCLE[(startIdx + 12 + i) % 7];
    return `• ${fmtHour12(18 + i)} – ${fmtHour12(19 + i)} : *${isTa ? h.ta : loc(h.en)}*`;
  }).join('\n');

  return {
    '{{ganeshaSloka}}': GANESHA_SLOKA[lang] || GANESHA_SLOKA.en,
    '{{vaaraNature}}': loc(panchang?.vaar?.nature || panchang?.weekday?.nature || ''),
    '{{tithiStart}}': panchang?.tithi?.startTime || '',
    '{{tithiDeity}}': loc(panchang?.tithi?.deity || ''),
    '{{nakshatraStart}}': panchang?.nakshatra?.startTime || '',
    '{{nakshatraDeity}}': loc(panchang?.nakshatra?.deity || ''),
    '{{yogaNature}}': loc(panchang?.yoga?.nature || ''),
    '{{yogaStart}}': panchang?.yoga?.startTime || '',
    '{{yogaEnd}}': panchang?.yoga?.endTime || '',
    '{{karanaType}}': loc(panchang?.karana?.type || ''),
    '{{karanaStart}}': panchang?.karana?.startTime || '',
    '{{karanaEnd}}': panchang?.karana?.endTime || '',
    '{{samvatsara}}': samvatsara,
    '{{shakaSamvat}}': shakaSamvat,
    '{{vikramSamvat}}': vikramSamvat,
    '{{masa}}': masa,
    '{{ayana}}': ayana,
    '{{ritu}}': ritu,
    '{{sankalpam}}': sankalpamText,
    '{{chandrashtamamRasi}}': chandrashtamamRasi,
    '{{chandrashtamamStars}}': chandrashtamamStars,
    '{{vratam}}': vratamText,
    '{{nokkuNaalDetails}}': nokkuNaalDetails,
    '{{amirthathiPeriods}}': amirthathiPeriods,
    '{{bestTimesToday}}': bestTimesToday,
    '{{subhaHoraikal}}': subhaHoraikal,
    '{{gowriDaySlots}}': gowriDaySlots,
    '{{gowriNightSlots}}': gowriNightSlots,
    '{{lagnaTransitions}}': lagnaTransitions,
    '{{dayGrahaHorai}}': dayGrahaHorai,
    '{{nightGrahaHorai}}': nightGrahaHorai,
  };
}

export function renderLocalizedWhatsappTemplate(tpl, panchang, lang = 'en') {
  const isTa = lang === 'ta';
  const loc = (v) => localizePanchangValue(v || '', lang);
  const extended = buildExtendedPanchangFields(panchang, lang, loc);
  const map = {
    ...extended,
    '{{date}}': loc(panchang?.formattedDate || new Date().toLocaleDateString()),
    '{{tamilDate}}': isTa
      ? (panchang?.tamilDate?.fullTa || panchang?.tamilDate?.fullEn || '')
      : loc(panchang?.tamilDate?.fullEn || ''),
    '{{city}}': loc(panchang?.city || 'Chennai'),
    '{{vaara}}': loc(panchang?.vaar?.name || panchang?.weekday?.name || ''),
    '{{vaaraLord}}': loc(panchang?.vaar?.lord || panchang?.weekday?.lord || ''),
    '{{tithi}}': loc(panchang?.tithi?.name || ''),
    '{{tithiEnd}}': panchang?.tithi?.endTime || '',
    '{{paksha}}': loc(panchang?.tithi?.paksha || ''),
    '{{nakshatra}}': loc(panchang?.nakshatra?.name || ''),
    '{{nakshatraEnd}}': panchang?.nakshatra?.endTime || '',
    '{{nakshatraLord}}': loc(panchang?.nakshatra?.lord || ''),
    '{{yoga}}': loc(panchang?.yoga?.name || ''),
    '{{karana}}': loc(panchang?.karana?.name || ''),
    '{{amirthathiYogam}}': isTa
      ? (panchang?.amirthathiYogam?.ta || panchang?.amirthathiYogam?.en || '')
      : loc(panchang?.amirthathiYogam?.en || ''),
    '{{nokkuNaal}}': isTa
      ? (panchang?.nokkuNaal?.ta || panchang?.nokkuNaal?.en || '')
      : loc(panchang?.nokkuNaal?.en || ''),
    '{{soolam}}': isTa
      ? (panchang?.soolam?.labelTa || panchang?.soolam?.labelEn || '')
      : loc(panchang?.soolam?.labelEn || ''),
    '{{nallaNeramMorning}}': panchang?.nallaNeram?.morning || '',
    '{{nallaNeramEvening}}': panchang?.nallaNeram?.evening || '',
    '{{gowriMorning}}': panchang?.gowriNallaNeram?.morning || '',
    '{{gowriEvening}}': panchang?.gowriNallaNeram?.evening || '',
    '{{abhijit}}': panchang?.timings?.abhijitMuhurat || '',
    '{{brahmaMuhurat}}': panchang?.timings?.brahmaMuhurat || '',
    '{{amritKalam}}': panchang?.timings?.amritKalam || '',
    '{{rahu}}': panchang?.timings?.rahuKalam || panchang?.rahuKalam || '',
    '{{yamagandam}}': panchang?.timings?.yamagandam || panchang?.yamagandam || '',
    '{{kuligai}}': panchang?.timings?.gulikaKalam || panchang?.gulikaKalam || '',
    '{{durMuhurtham}}': panchang?.timings?.durMuhurtham || panchang?.durMuhurtham || '',
    '{{varjyam}}': loc(panchang?.timings?.varjyam || panchang?.varjyam || ''),
    '{{sunrise}}': panchang?.sunMoonTimes?.sunrise || '',
    '{{sunset}}': panchang?.sunMoonTimes?.sunset || '',
    '{{moonrise}}': loc(panchang?.sunMoonTimes?.moonrise || ''),
    '{{moonset}}': loc(panchang?.sunMoonTimes?.moonset || ''),
    '{{url}}': 'https://astrojit.co.in/',
  };
  let out = String(tpl || '');
  for (const [k, v] of Object.entries(map)) {
    out = out.split(k).join(v);
  }
  return out;
}
