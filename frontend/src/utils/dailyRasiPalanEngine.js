/**
 * Daily Rasi Palan (தினசரி ராசி பலன்) Astronomical Gocharam Engine
 * Uses Astrojit's Suddha Thirukanitha (Drik Ganitha) ephemeris to compute real daily
 * Chandra Bala (Moon House 1-12), Chandrashtamam, Guru Bala, Shani Gocharam,
 * category scores, lucky guidance, and bilingual English + Tamil predictions for all 12 Rasis.
 */

import * as Astronomy from 'astronomy-engine';
import { calculateThirukanithaHoroscope, RASHIS, NAKSHATRAS, N } from './thirukanithaEngine.js';
import { localizePanchangValue } from './multiLangDict.js';

export const TARA_NAMES_6 = {
  1: { en: 'Janma Tara', ta: 'ஜென்ம தாரை', hi: 'जन्म तारा', kn: 'ಜನ್ಮ ತಾರಾ', te: 'జన్మ తార', bn: 'জন্ম তারা' },
  2: { en: 'Sampat Tara', ta: 'சம்பத்து தாரை', hi: 'संपत तारा', kn: 'ಸಂಪತ್ ತಾರಾ', te: 'సంపత్ తార', bn: 'সম্পদ তারা' },
  3: { en: 'Vipat Tara', ta: 'விபத்து தாரை', hi: 'विपत तारा', kn: 'ವಿಪತ್ ತಾರಾ', te: 'విపత్ తార', bn: 'বিপদ তারা' },
  4: { en: 'Kshema Tara', ta: 'க்ஷேம தாரை', hi: 'क्षेम तारा', kn: 'ಕ್ಷೇಮ ತಾರಾ', te: 'క్షేమ తార', bn: 'ক্ষেম তারা' },
  5: { en: 'Pratyak Tara', ta: 'பிரத்யக்கு தாரை', hi: 'प्रत्यक तारा', kn: 'ಪ್ರತ್ಯಕ್ ತಾರಾ', te: 'ప్రత్యక్ తార', bn: 'প্রত্যক তারা' },
  6: { en: 'Sadhaka Tara', ta: 'சாதக தாரை', hi: 'साधक तारा', kn: 'ಸಾಧಕ ತಾರಾ', te: 'సాధక తార', bn: 'সাধক তারা' },
  7: { en: 'Vadha (Naidhana) Tara', ta: 'வத தாரை', hi: 'वध (नैधन) तारा', kn: 'ವಧ (ನೈಧನ) ತಾರಾ', te: 'వధ (నైధన) తార', bn: 'বধ (নৈধন) তারা' },
  8: { en: 'Mitra Tara', ta: 'மைத்ர தாரை', hi: 'मित्र तारा', kn: 'ಮಿತ್ರ ತಾರಾ', te: 'మిత్ర తార', bn: 'মিত্র তারা' },
  9: { en: 'Parama Mitra Tara', ta: 'பரம மைத்ர தாரை', hi: 'परम मित्र तारा', kn: 'ಪರಮ ಮಿತ್ರ ತಾರಾ', te: 'పరమ మిత్ర తార', bn: 'পরম মিত্র তারা' },
};

export function localizeNakshatraName(enName, taName, lang = 'en') {
  if (lang === 'ta') return taName || enName || '';
  if (lang === 'en') return enName || '';
  return localizePanchangValue(enName || '', lang);
}

export function getLocalizedTaraName(taraNum, lang = 'en') {
  return TARA_NAMES_6[taraNum]?.[lang] || TARA_NAMES_6[taraNum]?.en || '';
}

export const BROADCAST_PRINT_UI = {
  en: {
    invocation: 'Om Sri Ganeshaya Namah',
    waDetailedTitle: 'ASTROJIT COMPLETE DAILY RASI & NAKSHATRA PALAN',
    waCompactTitle: 'ASTROJIT DAILY 12 RASI PALAN',
    waSingleRasiTitle: 'ASTROJIT DAILY RASI & NAKSHATRA PALAN',
    waSingleNakTitle: 'ASTROJIT DAILY NAKSHATRA PALAN',
    waAll27Title: 'ASTROJIT ALL 27 NAKSHATRAS DAILY TARA BALA',
    pdfAll12Title: 'COMPLETE DAILY RASI & NAKSHATRA PALAN',
    pdfSingleSubtitle: 'DAILY RASI & NAKSHATRA PALAN',
    pdfAll27Title: 'ALL 27 NAKSHATRAS DAILY TARA BALA & CHANDRASHTAMAM CHART',
    date: 'Date',
    todaysMoon: "Today's Moon",
    todaysStar: "Today's Transit Star",
    pada: 'Pada',
    gocharam: 'Gocharam',
    jupiter: 'Jupiter',
    saturn: 'Saturn',
    chAlert: 'CHANDRASHTAMAM ALERT',
    chToday: "Today's Chandrashtamam",
    affectedRasi: 'Affected Rasi',
    rasiTiming: 'Rasi Timing',
    affectedStars: 'Affected Stars',
    peakStar: 'Peak Star',
    peakTag: 'Peak Chandrashtamam',
    status: 'Status',
    activeWindow: 'Active Window',
    overview: 'Overview',
    career: 'Career',
    finance: 'Finance',
    family: 'Family',
    health: 'Health',
    nakPalan: 'Nakshatra Palan (Tara Bala)',
    taraBala: 'Tara Bala',
    birthStar: 'Birth Star',
    guidance: 'Key Guidance',
    color: 'Color',
    number: 'No',
    direction: 'Dir',
    time: 'Time',
    remedy: 'Remedy',
    brandTagline: 'ASTROJIT — Traditional Thirukanitha Vedic Astrology',
    footerCredit: 'Suddha Thirukanitha (Lahiri Ayanamsha)',
    page: 'Page',
    btnWaAll12: 'WhatsApp All 12 Rasis',
    btnPrintAll12: 'A4 Print / PDF (All 12)',
    modalWaTitle: 'WhatsApp Daily All-12-Rasi & 27-Nakshatra Broadcast',
    modalPrintTitle: 'Daily Rasi Palan — A4 Print / PDF Studio',
    tabDetailed: 'Detailed All 12 Rasis',
    tabCompact: 'Compact 12 Rasis (Group)',
    tabAll27: 'All 27 Nakshatras',
    optNakshatras: 'Include Nakshatra Tara Bala',
    optChandrashtamam: 'Include Chandrashtamam Alert & Timings',
    optBrand: 'Include Astrologer / Centre Branding',
    chars: 'chars',
    waPreviewTitle: 'Live WhatsApp Broadcast Preview',
    openPrintStudio: 'A4 Print / PDF Studio',
    copyBroadcast: 'Copy Full Broadcast',
    copied: 'Copied!',
    shareWa: 'Share on WhatsApp',
    printNow: 'Print / Save PDF',
    tplAll12: 'All 12 Rasis Bulletin (2 Pages)',
    tplSingle: 'Single Rasi',
    tplAll27: 'All 27 Nakshatras Chart (1 Page)',
    colNakshatra: 'Nakshatra',
    colRasi: 'Rasi',
    colLord: 'Lord',
    colTara: 'Tara Bala',
    colGuidance: 'Daily Guidance',
  },
  ta: {
    invocation: 'ஓம் ஸ்ரீ கணேசாய நமஹ',
    waDetailedTitle: 'அஸ்ட்ரோஜித் முழுமையான தினசரி ராசி & நட்சத்திர பலன்',
    waCompactTitle: 'அஸ்ட்ரோஜித் தினசரி 12 ராசி பலன்',
    waSingleRasiTitle: 'அஸ்ட்ரோஜித் தினசரி ராசி & நட்சத்திர பலன்',
    waSingleNakTitle: 'அஸ்ட்ரோஜித் தினசரி நட்சத்திர பலன்',
    waAll27Title: 'அஸ்ட்ரோஜித் 27 நட்சத்திர தினசரி தாரா பலம்',
    pdfAll12Title: 'முழுமையான தினசரி 12 ராசி & நட்சத்திர பலன்',
    pdfSingleSubtitle: 'தினசரி ராசி & நட்சத்திர பலன்',
    pdfAll27Title: '27 நட்சத்திர தினசரி தாரா பலம் & சந்திராஷ்டம அட்டவணை',
    date: 'தேதி',
    todaysMoon: 'இன்றைய சந்திரன்',
    todaysStar: 'இன்றைய கோசார நட்சத்திரம்',
    pada: 'பாதம்',
    gocharam: 'கோசாரம்',
    jupiter: 'குரு',
    saturn: 'சனி',
    chAlert: 'இன்றைய சந்திராஷ்டமம் எச்சரிக்கை',
    chToday: 'இன்றைய சந்திராஷ்டமம்',
    affectedRasi: 'ராசி',
    rasiTiming: 'ராசி நேரம்',
    affectedStars: 'நட்சத்திரங்கள்',
    peakStar: 'உச்ச நட்சத்திரம்',
    peakTag: 'உச்ச சந்திராஷ்டமம்',
    status: 'நிலை',
    activeWindow: 'சந்திராஷ்டம நேரம்',
    overview: 'பொது பலன்',
    career: 'தொழில்',
    finance: 'பணம்',
    family: 'குடும்பம்',
    health: 'ஆரோக்கியம்',
    nakPalan: 'நட்சத்திர பலன் (தாரா பலம்)',
    taraBala: 'தாரா பலம்',
    birthStar: 'நட்சத்திரம்',
    guidance: 'வழிகாட்டுதல்',
    color: 'நிறம்',
    number: 'எண்',
    direction: 'திசை',
    time: 'நல்ல நேரம்',
    remedy: 'பரிகாரம்',
    brandTagline: 'அஸ்ட்ரோஜித் — பாரம்பரிய சுத்த திருக்கணித ஜோதிட தளம்',
    footerCredit: 'சுத்த திருக்கணித பஞ்சாங்கம் (லஹிரி)',
    page: 'பக்கம்',
    btnWaAll12: 'WhatsApp 12 ராசி பலன்',
    btnPrintAll12: 'A4 அச்சு / PDF (12 ராசி)',
    modalWaTitle: 'WhatsApp தினசரி 12 ராசி & 27 நட்சத்திர பலன்',
    modalPrintTitle: 'தினசரி ராசி பலன் — A4 அச்சு / PDF ஸ்டுடியோ',
    tabDetailed: 'முழு 12 ராசி + நட்சத்திரம்',
    tabCompact: 'சுருக்க 12 ராசி (குழு)',
    tabAll27: '27 நட்சத்திர தாரா பலம்',
    optNakshatras: 'நட்சத்திர தாரா பலம் சேர்',
    optChandrashtamam: 'சந்திராஷ்டம எச்சரிக்கை & நேரம்',
    optBrand: 'ஜோதிடர் / மைய விபரம் சேர்',
    chars: 'எழுத்துக்கள்',
    waPreviewTitle: 'WhatsApp நேரடி முன்னோட்டம்',
    openPrintStudio: 'A4 அச்சு / PDF ஸ்டுடியோ',
    copyBroadcast: 'முழு செய்தியை நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது!',
    shareWa: 'WhatsApp-இல் பகிர்',
    printNow: 'அச்சிடு / PDF சேமி',
    tplAll12: '12 ராசி முழு புல்லட்டின் (2 பக்கம்)',
    tplSingle: 'தனி ராசி',
    tplAll27: '27 நட்சத்திர தாரா பலம் (1 பக்கம்)',
    colNakshatra: 'நட்சத்திரம்',
    colRasi: 'ராசி',
    colLord: 'அதிபதி',
    colTara: 'தாரா பலம்',
    colGuidance: 'இன்றைய வழிகாட்டுதல்',
  },
  hi: {
    invocation: 'ॐ श्री गणेशाय नमः',
    waDetailedTitle: 'एस्ट्रोजित संपूर्ण दैनिक राशि और नक्षत्र फल',
    waCompactTitle: 'एस्ट्रोजित दैनिक 12 राशिफल',
    waSingleRasiTitle: 'एस्ट्रोजित दैनिक राशि और नक्षत्र फल',
    waSingleNakTitle: 'एस्ट्रोजित दैनिक नक्षत्र फल',
    waAll27Title: 'एस्ट्रोजित 27 नक्षत्र दैनिक तारा बल',
    pdfAll12Title: 'संपूर्ण दैनिक 12 राशि और नक्षत्र फल',
    pdfSingleSubtitle: 'दैनिक राशि और नक्षत्र फल',
    pdfAll27Title: '27 नक्षत्र दैनिक तारा बल एवं चंद्राष्टम तालिका',
    date: 'दिनांक',
    todaysMoon: 'आज का चंद्रमा',
    todaysStar: 'आज का गोचर नक्षत्र',
    pada: 'पाद',
    gocharam: 'गोचर',
    jupiter: 'गुरु',
    saturn: 'शनि',
    chAlert: 'आज का चंद्राष्टम अलर्ट',
    chToday: 'आज का चंद्राष्टम',
    affectedRasi: 'प्रभावित राशि',
    rasiTiming: 'राशि समय',
    affectedStars: 'प्रभावित नक्षत्र',
    peakStar: 'शीर्ष नक्षत्र',
    peakTag: 'शीर्ष चंद्राष्टम',
    status: 'स्थिति',
    activeWindow: 'चंद्राष्टम समय',
    overview: 'सामान्य फल',
    career: 'करियर',
    finance: 'धन',
    family: 'परिवार',
    health: 'स्वास्थ्य',
    nakPalan: 'नक्षत्र फल (तारा बल)',
    taraBala: 'तारा बल',
    birthStar: 'जन्म नक्षत्र',
    guidance: 'मुख्य मार्गदर्शन',
    color: 'शुभ रंग',
    number: 'अंक',
    direction: 'दिशा',
    time: 'शुभ समय',
    remedy: 'उपाय',
    brandTagline: 'एस्ट्रोजित — पारंपरिक शुद्ध तिरुकणित वैदिक ज्योतिष',
    footerCredit: 'शुद्ध तिरुकणित पंचांग (लहिरी अयनांश)',
    page: 'पृष्ठ',
    btnWaAll12: 'WhatsApp 12 राशिफल',
    btnPrintAll12: 'A4 प्रिंट / PDF (सभी 12)',
    modalWaTitle: 'WhatsApp दैनिक 12 राशि और 27 नक्षत्र प्रसारण',
    modalPrintTitle: 'दैनिक राशिफल — A4 प्रिंट / PDF स्टूडियो',
    tabDetailed: 'विस्तृत 12 राशि + नक्षत्र',
    tabCompact: 'संक्षिप्त 12 राशि (ग्रुप)',
    tabAll27: 'सभी 27 नक्षत्र तारा बल',
    optNakshatras: 'नक्षत्र तारा बल शामिल करें',
    optChandrashtamam: 'चंद्राष्टम अलर्ट और समय शामिल करें',
    optBrand: 'ज्योतिषी / केंद्र ब्रांडिंग शामिल करें',
    chars: 'अक्षर',
    waPreviewTitle: 'लाइव WhatsApp प्रसारण पूर्वावलोकन',
    openPrintStudio: 'A4 प्रिंट / PDF स्टूडियो',
    copyBroadcast: 'पूरा संदेश कॉपी करें',
    copied: 'कॉपी किया गया!',
    shareWa: 'WhatsApp पर साझा करें',
    printNow: 'प्रिंट / PDF सहेजें',
    tplAll12: 'सभी 12 राशि बुलेटिन (2 पृष्ठ)',
    tplSingle: 'एकल राशि',
    tplAll27: 'सभी 27 नक्षत्र चार्ट (1 पृष्ठ)',
    colNakshatra: 'नक्षत्र',
    colRasi: 'राशि',
    colLord: 'स्वामी',
    colTara: 'तारा बल',
    colGuidance: 'दैनिक मार्गदर्शन',
  },
  kn: {
    invocation: 'ಓಂ ಶ್ರೀ ಗಣೇಶಾಯ ನಮಃ',
    waDetailedTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ಸಂಪೂರ್ಣ ದೈನಂದಿನ ರಾಶಿ ಮತ್ತು ನಕ್ಷತ್ರ ಫಲ',
    waCompactTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ 12 ರಾಶಿ ಭವಿಷ್ಯ',
    waSingleRasiTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ ರಾಶಿ ಮತ್ತು ನಕ್ಷತ್ರ ಫಲ',
    waSingleNakTitle: 'ಆಸ್ಟ್ರೋಜಿತ್ ದೈನಂದಿನ ನಕ್ಷತ್ರ ಫಲ',
    waAll27Title: 'ಆಸ್ಟ್ರೋಜಿತ್ 27 ನಕ್ಷತ್ರ ದೈನಂದಿನ ತಾರಾ ಬಲ',
    pdfAll12Title: 'ಸಂಪೂರ್ಣ ದೈನಂದಿನ 12 ರಾಶಿ ಮತ್ತು ನಕ್ಷತ್ರ ಫಲ',
    pdfSingleSubtitle: 'ದೈನಂದಿನ ರಾಶಿ ಮತ್ತು ನಕ್ಷತ್ರ ಫಲ',
    pdfAll27Title: '27 ನಕ್ಷತ್ರ ದೈನಂದಿನ ತಾರಾ ಬಲ ಮತ್ತು ಚಂದ್ರಾಷ್ಟಮ ಪಟ್ಟಿ',
    date: 'ದಿನಾಂಕ',
    todaysMoon: 'ಇಂದಿನ ಚಂದ್ರ',
    todaysStar: 'ಇಂದಿನ ಗೋಚಾರ ನಕ್ಷತ್ರ',
    pada: 'ಪಾದ',
    gocharam: 'ಗೋಚಾರ',
    jupiter: 'ಗುರು',
    saturn: 'ಶನಿ',
    chAlert: 'ಇಂದಿನ ಚಂದ್ರಾಷ್ಟಮ ಎಚ್ಚರಿಕೆ',
    chToday: 'ಇಂದಿನ ಚಂದ್ರಾಷ್ಟಮ',
    affectedRasi: 'ಪ್ರಭಾವಿತ ರಾಶಿ',
    rasiTiming: 'ರಾಶಿ ಸಮಯ',
    affectedStars: 'ಪ್ರಭಾವಿತ ನಕ್ಷತ್ರಗಳು',
    peakStar: 'ಗರಿಷ್ಠ ನಕ್ಷತ್ರ',
    peakTag: 'ಗರಿಷ್ಠ ಚಂದ್ರಾಷ್ಟಮ',
    status: 'ಸ್ಥಿತಿ',
    activeWindow: 'ಚಂದ್ರಾಷ್ಟಮ ಸಮಯ',
    overview: 'ಸಾಮಾನ್ಯ ಫಲ',
    career: 'ವೃತ್ತಿ',
    finance: 'ಹಣಕಾಸು',
    family: 'ಕುಟುಂಬ',
    health: 'ಆರೋಗ್ಯ',
    nakPalan: 'ನಕ್ಷತ್ರ ಫಲ (ತಾರಾ ಬಲ)',
    taraBala: 'ತಾರಾ ಬಲ',
    birthStar: 'ಜನ್ಮ ನಕ್ಷತ್ರ',
    guidance: 'ಮುಖ್ಯ ಮಾರ್ಗದರ್ಶನ',
    color: 'ಬಣ್ಣ',
    number: 'ಸಂಖ್ಯೆ',
    direction: 'ದಿಕ್ಕು',
    time: 'ಶುಭ ಸಮಯ',
    remedy: 'ಪರಿಹಾರ',
    brandTagline: 'ಆಸ್ಟ್ರೋಜಿತ್ — ಸಾಂಪ್ರದಾಯಿಕ ಶುದ್ಧ ತಿರುಕಣಿತ ವೈದಿಕ ಜ್ಯೋತಿಷ್ಯ',
    footerCredit: 'ಶುದ್ಧ ತಿರುಕಣಿತ ಪಂಚಾಂಗ (ಲಹಿರಿ ಅಯನಾಂಶ)',
    page: 'ಪುಟ',
    btnWaAll12: 'WhatsApp 12 ರಾಶಿ ಫಲ',
    btnPrintAll12: 'A4 ಪ್ರಿಂಟ್ / PDF (12 ರಾಶಿ)',
    modalWaTitle: 'WhatsApp ದೈನಂದಿನ 12 ರಾಶಿ ಮತ್ತು 27 ನಕ್ಷತ್ರ ಪ್ರಸಾರ',
    modalPrintTitle: 'ದೈನಂದಿನ ರಾಶಿ ಭವಿಷ್ಯ — A4 ಪ್ರಿಂಟ್ / PDF ಸ್ಟುಡಿಯೋ',
    tabDetailed: 'ವಿವರವಾದ 12 ರಾಶಿ + ನಕ್ಷತ್ರ',
    tabCompact: 'ಸಂಕ್ಷಿಪ್ತ 12 ರಾಶಿ (ಗುಂಪು)',
    tabAll27: 'ಎಲ್ಲಾ 27 ನಕ್ಷತ್ರ ತಾರಾ ಬಲ',
    optNakshatras: 'ನಕ್ಷತ್ರ ತಾರಾ ಬಲ ಸೇರಿಸಿ',
    optChandrashtamam: 'ಚಂದ್ರಾಷ್ಟಮ ಎಚ್ಚರಿಕೆ ಮತ್ತು ಸಮಯ ಸೇರಿಸಿ',
    optBrand: 'ಜ್ಯೋತಿಷಿ / ಕೇಂದ್ರ ವಿವರ ಸೇರಿಸಿ',
    chars: 'ಅಕ್ಷರಗಳು',
    waPreviewTitle: 'ನೇರ WhatsApp ಪ್ರಸಾರ ಪೂರ್ವವೀಕ್ಷಣೆ',
    openPrintStudio: 'A4 ಪ್ರಿಂಟ್ / PDF ಸ್ಟುಡಿಯೋ',
    copyBroadcast: 'ಪೂರ್ಣ ಸಂದೇಶ ನಕಲಿಸಿ',
    copied: 'ನಕಲಿಸಲಾಗಿದೆ!',
    shareWa: 'WhatsApp ನಲ್ಲಿ ಹಂಚಿಕೊಳ್ಳಿ',
    printNow: 'ಮುದ್ರಿಸಿ / PDF ಉಳಿಸಿ',
    tplAll12: 'ಎಲ್ಲಾ 12 ರಾಶಿ ಬುಲೆಟಿನ್ (2 ಪುಟ)',
    tplSingle: 'ಒಂದು ರಾಶಿ',
    tplAll27: '27 ನಕ್ಷತ್ರ ತಾರಾ ಬಲ ಪಟ್ಟಿ (1 ಪುಟ)',
    colNakshatra: 'ನಕ್ಷತ್ರ',
    colRasi: 'ರಾಶಿ',
    colLord: 'ಅಧಿಪತಿ',
    colTara: 'ತಾರಾ ಬಲ',
    colGuidance: 'ದೈನಂದಿನ ಮಾರ್ಗದರ್ಶನ',
  },
  te: {
    invocation: 'ఓం శ్రీ గణేశాయ నమః',
    waDetailedTitle: 'ఆస్ట్రోజిత్ సంపూర్ణ దినఫలాలు (రాశి & నక్షత్ర ఫలాలు)',
    waCompactTitle: 'ఆస్ట్రోజిత్ దినఫలాలు (12 రాశులు)',
    waSingleRasiTitle: 'ఆస్ట్రోజిత్ దినఫలాలు (రాశి & నక్షత్రం)',
    waSingleNakTitle: 'ఆస్ట్రోజిత్ దైనందిన నక్షత్ర ఫలం',
    waAll27Title: 'ఆస్ట్రోజిత్ 27 నక్షత్రాల నేటి తారా బలం',
    pdfAll12Title: 'సంపూర్ణ దినఫలాలు — 12 రాశులు & నక్షత్ర ఫలాలు',
    pdfSingleSubtitle: 'దైనందిన రాశి & నక్షత్ర ఫలం',
    pdfAll27Title: '27 నక్షత్రాల నేటి తారా బలం & చంద్రాష్టమ పట్టిక',
    date: 'తేదీ',
    todaysMoon: 'నేటి చంద్రుడు',
    todaysStar: 'నేటి గోచార నక్షత్రం',
    pada: 'పాదం',
    gocharam: 'గోచారం',
    jupiter: 'గురువు',
    saturn: 'శని',
    chAlert: 'నేటి చంద్రాష్టమ హెచ్చరిక',
    chToday: 'నేటి చంద్రాష్టమం',
    affectedRasi: 'ప్రభావిత రాశి',
    rasiTiming: 'రాశి సమయం',
    affectedStars: 'ప్రభావిత నక్షత్రాలు',
    peakStar: 'ప్రధాన నక్షత్రం',
    peakTag: 'ప్రధాన చంద్రాష్టమం',
    status: 'స్థితి',
    activeWindow: 'చంద్రాష్టమ సమయం',
    overview: 'సాధారణ ఫలం',
    career: 'ఉద్యోగం',
    finance: 'ధనం',
    family: 'కుటుంబం',
    health: 'ఆరోగ్యం',
    nakPalan: 'నక్షత్ర ఫలం (తారా బలం)',
    taraBala: 'తారా బలం',
    birthStar: 'జన్మ నక్షత్రం',
    guidance: 'ముఖ్య సూచన',
    color: 'రంగు',
    number: 'సంఖ్య',
    direction: 'దిశ',
    time: 'శుభ సమయం',
    remedy: 'పరిహారం',
    brandTagline: 'ఆస్ట్రోజిత్ — సాంప్రదాయ శుద్ధ తిరుకణిత వైదిక జ్యోతిష్యం',
    footerCredit: 'శుద్ధ తిరుకణిత పంచాంగం (లహిరి అయనాంశం)',
    page: 'పేజీ',
    btnWaAll12: 'WhatsApp 12 రాశి ఫలాలు',
    btnPrintAll12: 'A4 ప్రింట్ / PDF (12 రాశులు)',
    modalWaTitle: 'WhatsApp నేటి 12 రాశులు & 27 నక్షత్రాల సందేశం',
    modalPrintTitle: 'దినఫలాలు — A4 ప్రింట్ / PDF స్టూడియో',
    tabDetailed: 'వివరమైన 12 రాశులు + నక్షత్రాలు',
    tabCompact: 'సంక్షిప్త 12 రాశులు (గ్రూప్)',
    tabAll27: 'అన్ని 27 నక్షత్రాల తారా బలం',
    optNakshatras: 'నక్షత్ర తారా బలం చేర్చండి',
    optChandrashtamam: 'చంద్రాష్టమ హెచ్చరిక & సమయం చేర్చండి',
    optBrand: 'జ్యోతిష్యుల / కేంద్రం వివరాలు చేర్చండి',
    chars: 'అక్షరాలు',
    waPreviewTitle: 'లైవ్ WhatsApp ప్రసార ప్రివ్యూ',
    openPrintStudio: 'A4 ప్రింట్ / PDF స్టూడియో',
    copyBroadcast: 'పూర్తి సందేశం కాపీ చేయండి',
    copied: 'కాపీ అయింది!',
    shareWa: 'WhatsApp లో షేర్ చేయండి',
    printNow: 'ప్రింట్ / PDF సేవ్',
    tplAll12: 'అన్ని 12 రాశుల బులెటిన్ (2 పేజీలు)',
    tplSingle: 'ఒక రాశి',
    tplAll27: '27 నక్షత్రాల తారా బలం పట్టిక (1 పేజీ)',
    colNakshatra: 'నక్షత్రం',
    colRasi: 'రాశి',
    colLord: 'అధిపతి',
    colTara: 'తారా బలం',
    colGuidance: 'నేటి సూచన',
  },
  bn: {
    invocation: 'ওঁ শ্রী গণেশায় নমঃ',
    waDetailedTitle: 'অ্যাস্ট্রোজিৎ সম্পূর্ণ দৈনিক রাশি ও নক্ষত্র ফল',
    waCompactTitle: 'অ্যাস্ট্রোজিৎ দৈনিক ১২ রাশিফল',
    waSingleRasiTitle: 'অ্যাস্ট্রোজিৎ দৈনিক রাশি ও নক্ষত্র ফল',
    waSingleNakTitle: 'অ্যাস্ট্রোজিৎ দৈনিক নক্ষত্র ফল',
    waAll27Title: 'অ্যাস্ট্রোজিৎ ২৭ নক্ষত্রের দৈনিক তারা বল',
    pdfAll12Title: 'সম্পূর্ণ দৈনিক ১২ রাশি ও নক্ষত্র ফল',
    pdfSingleSubtitle: 'দৈনিক রাশি ও নক্ষত্র ফল',
    pdfAll27Title: '২৭ নক্ষত্রের দৈনিক তারা বল ও চন্দ্রাষ্টম তালিকা',
    date: 'তারিখ',
    todaysMoon: 'আজকের চন্দ্র',
    todaysStar: 'আজকের গোচর নক্ষত্র',
    pada: 'পাদ',
    gocharam: 'গোচর',
    jupiter: 'বৃহস্পতি',
    saturn: 'শনি',
    chAlert: 'আজকের চন্দ্রাষ্টম সতর্কতা',
    chToday: 'আজকের চন্দ্রাষ্টম',
    affectedRasi: 'প্রভাবিত রাশি',
    rasiTiming: 'রাশি সময়',
    affectedStars: 'প্রভাবিত নক্ষত্রসমূহ',
    peakStar: 'শীর্ষ নক্ষত্র',
    peakTag: 'শীর্ষ চন্দ্রাষ্টম',
    status: 'অবস্থা',
    activeWindow: 'চন্দ্রাষ্টম সময়',
    overview: 'সাধারণ ফল',
    career: 'কর্ম',
    finance: 'অর্থ',
    family: 'পরিবার',
    health: 'স্বাস্থ্য',
    nakPalan: 'নক্ষত্র ফল (তারা বল)',
    taraBala: 'তারা বল',
    birthStar: 'জন্ম নক্ষত্র',
    guidance: 'মূল নির্দেশিকা',
    color: 'শুভ রং',
    number: 'সংখ্যা',
    direction: 'দিক',
    time: 'শুভ সময়',
    remedy: 'প্রতিকার',
    brandTagline: 'অ্যাস্ট্রোজিৎ — ঐতিহ্যবাহী শুদ্ধ তিরুকণিত বৈদিক জ্যোতিষ',
    footerCredit: 'শুদ্ধ তিরুকণিত পঞ্জিকা (লাহিড়ী অয়নাংশ)',
    page: 'পৃষ্ঠা',
    btnWaAll12: 'WhatsApp ১২ রাশিফল',
    btnPrintAll12: 'A4 প্রিন্ট / PDF (সব ১২)',
    modalWaTitle: 'WhatsApp দৈনিক ১২ রাশি ও ২৭ নক্ষত্র সম্প্রচার',
    modalPrintTitle: 'দৈনিক রাশিফল — A4 প্রিন্ট / PDF স্টুডিও',
    tabDetailed: 'বিস্তারিত ১২ রাশি + নক্ষত্র',
    tabCompact: 'সংক্ষিপ্ত ১২ রাশি (গ্রুপ)',
    tabAll27: 'সব ২৭ নক্ষত্র তারা বল',
    optNakshatras: 'নক্ষত্র তারা বল অন্তর্ভুক্ত করুন',
    optChandrashtamam: 'চন্দ্রাষ্টম সতর্কতা ও সময় অন্তর্ভুক্ত করুন',
    optBrand: 'জ্যোতিষী / কেন্দ্রের ব্র্যান্ডিং অন্তর্ভুক্ত করুন',
    chars: 'অক্ষর',
    waPreviewTitle: 'লাইভ WhatsApp সম্প্রচার প্রিভিউ',
    openPrintStudio: 'A4 প্রিন্ট / PDF স্টুডিও',
    copyBroadcast: 'সম্পূর্ণ বার্তা কপি করুন',
    copied: 'কপি হয়েছে!',
    shareWa: 'WhatsApp-এ শেয়ার করুন',
    printNow: 'প্রিন্ট / PDF সংরক্ষণ',
    tplAll12: 'সব ১২ রাশি বুলেটিন (২ পৃষ্ঠা)',
    tplSingle: 'একক রাশি',
    tplAll27: '২৭ নক্ষত্র তারা বল তালিকা (১ পৃষ্ঠা)',
    colNakshatra: 'নক্ষত্র',
    colRasi: 'রাশি',
    colLord: 'অধিপতি',
    colTara: 'তারা বল',
    colGuidance: 'দৈনিক নির্দেশিকা',
  },
};

export const RASI_NAMES_6 = [
  { en: 'Aries (Mesham)', ta: 'மேஷம்', kn: 'ಮೇಷ', hi: 'मेष', te: 'మేషం', bn: 'মেষ' },
  { en: 'Taurus (Rishabam)', ta: 'ரிஷபம்', kn: 'ವೃಷಭ', hi: 'वृषभ', te: 'వృషభం', bn: 'বৃষ' },
  { en: 'Gemini (Mithunam)', ta: 'மிதுனம்', kn: 'ಮಿಥುನ', hi: 'मिथुन', te: 'మిథునం', bn: 'মিথুন' },
  { en: 'Cancer (Kadagam)', ta: 'கடகம்', kn: 'ಕರ್ಕಾಟಕ', hi: 'कर्क', te: 'కర్కాటకం', bn: 'কর্কট' },
  { en: 'Leo (Simmam)', ta: 'சிம்மம்', kn: 'ಸಿಂಹ', hi: 'सिंह', te: 'సింహం', bn: 'সিংহ' },
  { en: 'Virgo (Kanni)', ta: 'கன்னி', kn: 'ಕನ್ಯಾ', hi: 'कन्या', te: 'కన్య', bn: 'কন্যা' },
  { en: 'Libra (Thulam)', ta: 'துலாம்', kn: 'ತುಲಾ', hi: 'तुला', te: 'తుల', bn: 'তুলা' },
  { en: 'Scorpio (Viruchigam)', ta: 'விருச்சிகம்', kn: 'ವೃಶ್ಚಿಕ', hi: 'वृश्चिक', te: 'వృశ్చికం', bn: 'বৃশ্চিক' },
  { en: 'Sagittarius (Dhanusu)', ta: 'தனுசு', kn: 'ಧನು', hi: 'धनु', te: 'ధనుస్సు', bn: 'ধনু' },
  { en: 'Capricorn (Magaram)', ta: 'மகரம்', kn: 'ಮಕರ', hi: 'मकर', te: 'మకరం', bn: 'মকর' },
  { en: 'Aquarius (Kumbam)', ta: 'கும்பம்', kn: 'ಕುಂಭ', hi: 'कुंभ', te: 'కుంభం', bn: 'কুম্ভ' },
  { en: 'Pisces (Meenam)', ta: 'மீனம்', kn: 'ಮೀನ', hi: 'मीन', te: 'మీనం', bn: 'মীন' },
];

export const RASI_LORDS_6 = {
  Mars: { en: 'Mars', ta: 'செவ்வாய்', kn: 'ಮಂಗಳ', hi: 'मंगल', te: 'కుజుడు', bn: 'মঙ্গল' },
  Venus: { en: 'Venus', ta: 'சுக்கிரன்', kn: 'ಶುಕ್ರ', hi: 'शुक्र', te: 'శుక్రుడు', bn: 'শুক্র' },
  Mercury: { en: 'Mercury', ta: 'புதன்', kn: 'ಬುಧ', hi: 'बुध', te: 'బుధుడు', bn: 'বুধ' },
  Moon: { en: 'Moon', ta: 'சந்திரன்', kn: 'ಚಂದ್ರ', hi: 'चंद्र', te: 'చంద్రుడు', bn: 'চন্দ্র' },
  Sun: { en: 'Sun', ta: 'சூரியன்', kn: 'ಸೂರ್ಯ', hi: 'सूर्य', te: 'సూర్యుడు', bn: 'সূর্য' },
  Jupiter: { en: 'Jupiter', ta: 'குரு', kn: 'ಗುರು', hi: 'बृहस्पति', te: 'గురువు', bn: 'বৃহস্পতি' },
  Saturn: { en: 'Saturn', ta: 'சனி', kn: 'ಶನಿ', hi: 'शनि', te: 'శని', bn: 'শনি' },
};

export const RASI_DIRS_6 = {
  East: { en: 'East', ta: 'கிழக்கு', kn: 'ಪೂರ್ವ', hi: 'पूर्व', te: 'తూర్పు', bn: 'পূর্ব' },
  'South-East': { en: 'South-East', ta: 'தென்கிழக்கு', kn: 'ಆಗ್ನೇಯ', hi: 'दक्षिण-पूर्व', te: 'ఆగ్నేయం', bn: 'দক্ষিণ-পূর্ব' },
  North: { en: 'North', ta: 'வடக்கு', kn: 'ಉತ್ತರ', hi: 'उत्तर', te: 'ఉత్తరం', bn: 'উত্তর' },
  'North-West': { en: 'North-West', ta: 'வடமேற்கு', kn: 'ವಾಯುವ್ಯ', hi: 'उत्तर-पश्चिम', te: 'వాయువ్యం', bn: 'উত্তর-পশ্চিম' },
  West: { en: 'West', ta: 'மேற்கு', kn: 'ಪಶ್ಚಿಮ', hi: 'पश्चिम', te: 'పడమర', bn: 'পশ্চিম' },
  South: { en: 'South', ta: 'தெற்கு', kn: 'ದಕ್ಷಿಣ', hi: 'दक्षिण', te: 'దక్షిణం', bn: 'দক্ষিণ' },
  'North-East': { en: 'North-East', ta: 'வடகிழக்கு', kn: 'ಈಶಾನ್ಯ', hi: 'उत्तर-पूर्व', te: 'ఈశాన్యం', bn: 'উত্তর-পূর্ব' },
};

export const RASI_PALAN_UI = {
  en: {
    eyebrow: 'Suddha Thirukanitha Gocharam • 12 Rasis',
    title: 'Daily Rasi Palan',
    todaysMoon: "Today's Moon",
    chandrashtamam: 'Chandrashtamam',
    yesterday: 'Yesterday',
    today: 'Today',
    tomorrow: 'Tomorrow',
    you: 'YOU',
    lord: 'Lord',
    moon: 'Moon',
    jupiter: 'Jupiter',
    saturn: 'Saturn',
    housePrefix: 'House',
    dailyScore: 'Daily Score',
    shareWa: 'Share WhatsApp',
    copy: 'Copy',
    copied: 'Copied',
    print: 'Print',
    overviewTitle: "Today's Vedic Overview",
    career: 'Career & Business',
    finance: 'Finance & Wealth',
    family: 'Family & Relationships',
    health: 'Health & Vitality',
    luckyColor: 'Lucky Color',
    luckyNumber: 'Lucky Number',
    luckyWindow: 'Lucky Window',
    luckyDir: 'Lucky Direction',
    remedyTitle: "Today's Simple Vedic Remedy",
  },
  ta: {
    eyebrow: 'சுத்த திருக்கணித கோசாரம் • 12 ராசிகள்',
    title: 'தினசரி ராசி பலன்',
    todaysMoon: 'இன்றைய சந்திரன்',
    chandrashtamam: 'சந்திராஷ்டமம்',
    yesterday: 'நேற்று',
    today: 'இன்று',
    tomorrow: 'நாளை',
    you: 'நீங்கள்',
    lord: 'அதிபதி',
    moon: 'சந்திரன்',
    jupiter: 'குரு',
    saturn: 'சனி',
    housePrefix: 'இடம்',
    dailyScore: 'இன்றைய மதிப்பெண்',
    shareWa: 'WhatsApp பகிர்',
    copy: 'நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது',
    print: 'அச்சிடு',
    overviewTitle: 'இன்றைய பொது பலன்',
    career: 'தொழில் & வியாபாரம்',
    finance: 'பணம் & நிதி',
    family: 'குடும்பம் & உறவுகள்',
    health: 'ஆரோக்கியம் & மனநிலை',
    luckyColor: 'அதிர்ஷ்ட நிறம்',
    luckyNumber: 'அதிர்ஷ்ட எண்',
    luckyWindow: 'அதிர்ஷ்ட நேரம்',
    luckyDir: 'அதிர்ஷ்ட திசை',
    remedyTitle: 'இன்றைய எளிய பரிகாரம் & வழிபாடு',
  },
  hi: {
    eyebrow: 'शुद्ध तिरुकणित गोचर • 12 राशियाँ',
    title: 'दैनिक राशिफल',
    todaysMoon: 'आज का चंद्रमा',
    chandrashtamam: 'चंद्राष्टम',
    yesterday: 'कल (बीता)',
    today: 'आज',
    tomorrow: 'कल (आगामी)',
    you: 'आप',
    lord: 'स्वामी',
    moon: 'चंद्र',
    jupiter: 'गुरु',
    saturn: 'शनि',
    housePrefix: 'भाव',
    dailyScore: 'दैनिक अंक',
    shareWa: 'व्हाट्सएप साझा करें',
    copy: 'कॉपी करें',
    copied: 'कॉपी किया गया',
    print: 'प्रिंट',
    overviewTitle: 'आज का वैदिक सारांश',
    career: 'करियर और व्यवसाय',
    finance: 'धन और वित्त',
    family: 'परिवार और संबंध',
    health: 'स्वास्थ्य और ऊर्जा',
    luckyColor: 'शुभ रंग',
    luckyNumber: 'शुभ अंक',
    luckyWindow: 'शुभ समय',
    luckyDir: 'शुभ दिशा',
    remedyTitle: 'आज का सरल वैदिक उपाय',
  },
  kn: {
    eyebrow: 'ಶುದ್ಧ ತಿರುಕಣಿತ ಗೋಚಾರ • 12 ರಾಶಿಗಳು',
    title: 'ದೈನಂದಿನ ರಾಶಿ ಭವಿಷ್ಯ',
    todaysMoon: 'ಇಂದಿನ ಚಂದ್ರ',
    chandrashtamam: 'ಚಂದ್ರಾಷ್ಟಮ',
    yesterday: 'ನಿನ್ನೆ',
    today: 'ಇಂದು',
    tomorrow: 'ನಾಳೆ',
    you: 'ನೀವು',
    lord: 'ಅಧಿಪತಿ',
    moon: 'ಚಂದ್ರ',
    jupiter: 'ಗುರು',
    saturn: 'ಶನಿ',
    housePrefix: 'ಮನೆ',
    dailyScore: 'ದೈನಂದಿನ ಅಂಕ',
    shareWa: 'WhatsApp ಹಂಚಿಕೊಳ್ಳಿ',
    copy: 'ನಕಲಿಸಿ',
    copied: 'ನಕಲಿಸಲಾಗಿದೆ',
    print: 'ಮುದ್ರಿಸಿ',
    overviewTitle: 'ಇಂದಿನ ವೈದಿಕ ಫಲ',
    career: 'ವೃತ್ತಿ ಮತ್ತು ವ್ಯಾಪಾರ',
    finance: 'ಹಣಕಾಸು ಮತ್ತು ಸಂಪತ್ತು',
    family: 'ಕುಟುಂಬ ಮತ್ತು ಸಂಬಂಧ',
    health: 'ಆರೋಗ್ಯ ಮತ್ತು ಚೈತನ್ಯ',
    luckyColor: 'ಅದೃಷ್ಟದ ಬಣ್ಣ',
    luckyNumber: 'ಅದೃಷ್ಟ ಸಂಖ್ಯೆ',
    luckyWindow: 'ಶುಭ ಸಮಯ',
    luckyDir: 'ಅದೃಷ್ಟದ ದಿಕ್ಕು',
    remedyTitle: 'ಇಂದಿನ ಸರಳ ಪರಿಹಾರ',
  },
  te: {
    eyebrow: 'శుద్ధ తిరుకణిత గోచారం • 12 రాశులు',
    title: 'దినఫలాలు (రాశి ఫలాలు)',
    todaysMoon: 'నేటి చంద్రుడు',
    chandrashtamam: 'చంద్రాష్టమం',
    yesterday: 'నిన్న',
    today: 'ఈరోజు',
    tomorrow: 'రేపు',
    you: 'మీరు',
    lord: 'అధిపతి',
    moon: 'చంద్రుడు',
    jupiter: 'గురువు',
    saturn: 'శని',
    housePrefix: 'భావం',
    dailyScore: 'నేటి స్కోరు',
    shareWa: 'WhatsApp షేర్',
    copy: 'కాపీ',
    copied: 'కాపీ అయింది',
    print: 'ప్రింట్',
    overviewTitle: 'నేటి వైదిక ఫలితం',
    career: 'ఉద్యోగం & వ్యాపారం',
    finance: 'ధనం & ఆర్థికం',
    family: 'కుటుంబం & సంబంధాలు',
    health: 'ఆరోగ్యం & ఉత్సాహం',
    luckyColor: 'అదృష్ట రంగు',
    luckyNumber: 'అదృష్ట సంఖ్య',
    luckyWindow: 'శుభ సమయం',
    luckyDir: 'అదృష్ట దిశ',
    remedyTitle: 'నేటి సులభ పరిహారం',
  },
  bn: {
    eyebrow: 'শুদ্ধ তিরুকণিত গোচর • ১২ রাশি',
    title: 'দৈনিক রাশিফল',
    todaysMoon: 'আজকের চন্দ্র',
    chandrashtamam: 'চন্দ্রাষ্টম',
    yesterday: 'গতকাল',
    today: 'আজ',
    tomorrow: 'আগামীকাল',
    you: 'আপনি',
    lord: 'অধিপতি',
    moon: 'চন্দ্র',
    jupiter: 'বৃহস্পতি',
    saturn: 'শনি',
    housePrefix: 'ভাব',
    dailyScore: 'দৈনিক স্কোর',
    shareWa: 'WhatsApp শেয়ার',
    copy: 'কপি',
    copied: 'কপি হয়েছে',
    print: 'প্রিন্ট',
    overviewTitle: 'আজকের বৈদিক সারসংক্ষেপ',
    career: 'কর্ম ও ব্যবসা',
    finance: 'অর্থ ও সম্পদ',
    family: 'পরিবার ও সম্পর্ক',
    health: 'স্বাস্থ্য ও শক্তি',
    luckyColor: 'শুভ রং',
    luckyNumber: 'শুভ সংখ্যা',
    luckyWindow: 'শুভ সময়',
    luckyDir: 'শুভ দিক',
    remedyTitle: 'আজকের সহজ বৈদিক প্রতিকার',
  },
};

export const RASI_NAKSHATRAS_MAP = [
  ['Ashwini', 'Bharani', 'Krittika (1)'],
  ['Krittika (2,3,4)', 'Rohini', 'Mrigashira (1,2)'],
  ['Mrigashira (3,4)', 'Ardra', 'Punarvasu (1,2,3)'],
  ['Punarvasu (4)', 'Pushya', 'Ashlesha'],
  ['Magha', 'Purva Phalguni', 'Uttara Phalguni (1)'],
  ['Uttara Phalguni (2,3,4)', 'Hasta', 'Chitra (1,2)'],
  ['Chitra (3,4)', 'Swati', 'Vishakha (1,2,3)'],
  ['Vishakha (4)', 'Anuradha', 'Jyeshtha'],
  ['Moola', 'Purva Ashadha', 'Uttara Ashadha (1)'],
  ['Uttara Ashadha (2,3,4)', 'Shravana', 'Dhanishta (1,2)'],
  ['Dhanishta (3,4)', 'Shatabhisha', 'Purva Bhadrapada (1,2,3)'],
  ['Purva Bhadrapada (4)', 'Uttara Bhadrapada', 'Revati'],
];

export const RASI_NAKSHATRAS_TA_MAP = [
  ['அஸ்வினி', 'பரணி', 'கார்த்திகை (1)'],
  ['கார்த்திகை (2,3,4)', 'ரோகிணி', 'மிருகசீரிஷம் (1,2)'],
  ['மிருகசீரிஷம் (3,4)', 'திருவாதிரை', 'புனர்பூசம் (1,2,3)'],
  ['புனர்பூசம் (4)', 'பூசம்', 'ஆயில்யம்'],
  ['மகம்', 'பூரம்', 'உத்திரம் (1)'],
  ['உத்திரம் (2,3,4)', 'அஸ்தம்', 'சித்திரை (1,2)'],
  ['சித்திரை (3,4)', 'சுவாதி', 'விசாகம் (1,2,3)'],
  ['விசாகம் (4)', 'அனுஷம்', 'கேட்டை'],
  ['மூலம்', 'பூராடம்', 'உத்திராடம் (1)'],
  ['உத்திராடம் (2,3,4)', 'திருவோணம்', 'அவிட்டம் (1,2)'],
  ['அவிட்டம் (3,4)', 'சதயம்', 'பூரட்டாதி (1,2,3)'],
  ['பூரட்டாதி (4)', 'உத்திரட்டாதி', 'ரேவதி'],
];

export const CHANDRASHTAMAM_UI = {
  en: {
    title: "Today's Chandrashtamam Alert",
    affectedRasi: 'Affected Rasi',
    affectedStars: 'Affected Nakshatras',
    rasiTimingLabel: 'Rasi Chandrashtamam Timing',
    peakTimingLabel: 'Peak Star Timing',
    avoidLabel: 'Avoid Today',
    avoidText: 'Starting major new ventures, hasty financial deals, heated arguments, and risky travel.',
    safeLabel: 'Recommended',
    safeText: 'Routine work, calm planning, meditation, and offering prayers to Lord Shiva / Vinayagar.',
    viewBtn: 'View Full Prediction',
  },
  ta: {
    title: 'இன்றைய சந்திராஷ்டமம் எச்சரிக்கை',
    affectedRasi: 'பாதிக்கப்படும் ராசி',
    affectedStars: 'சந்திராஷ்டம நட்சத்திரங்கள்',
    rasiTimingLabel: 'ராசி சந்திராஷ்டம நேரம்',
    peakTimingLabel: 'உச்ச நட்சத்திர நேரம்',
    avoidLabel: 'தவிர்க்க வேண்டியவை',
    avoidText: 'புதிய முக்கிய முயற்சிகள், அவசர பண முதலீடுகள், வாக்குவாதம் மற்றும் தேவையற்ற பயணங்கள்.',
    safeLabel: 'செய்ய வேண்டியவை',
    safeText: 'வழக்கமான பணிகள், அமைதியான சிந்தனை, தியானம் மற்றும் விநாயகர் / சிவபெருமான் வழிபாடு.',
    viewBtn: 'முழு பலன் பார்க்க',
  },
  hi: {
    title: 'आज का चंद्राष्टम अलर्ट',
    affectedRasi: 'प्रभावित राशि',
    affectedStars: 'प्रभावित नक्षत्र',
    rasiTimingLabel: 'राशि चंद्राष्टम समय',
    peakTimingLabel: 'शीर्ष नक्षत्र समय',
    avoidLabel: 'आज क्या टालें',
    avoidText: 'नए बड़े कार्य की शुरुआत, जल्दबाजी में वित्तीय सौदे, बहस और जोखिम भरी यात्रा।',
    safeLabel: 'क्या करें',
    safeText: 'नियमित कार्य, शांत योजना, ध्यान और भगवान शिव / गणेश जी की प्रार्थना।',
    viewBtn: 'पूरा राशिफल देखें',
  },
  kn: {
    title: 'ಇಂದಿನ ಚಂದ್ರಾಷ್ಟಮ ಎಚ್ಚರಿಕೆ',
    affectedRasi: 'ಪ್ರಭಾವಿತ ರಾಶಿ',
    affectedStars: 'ಪ್ರಭಾವಿತ ನಕ್ಷತ್ರಗಳು',
    rasiTimingLabel: 'ರಾಶಿ ಚಂದ್ರಾಷ್ಟಮ ಸಮಯ',
    peakTimingLabel: 'ಗರಿಷ್ಠ ನಕ್ಷತ್ರ ಸಮಯ',
    avoidLabel: 'ಇಂದು ತಪ್ಪಿಸಬೇಕಾದವು',
    avoidText: 'ಹೊಸ ದೊಡ್ಡ ಕಾರ್ಯಗಳು, ಅವಸರದ ಹಣಕಾಸು ನಿರ್ಧಾರಗಳು, ವಾದ-ವಿವಾದ ಮತ್ತು ಅನಗತ್ಯ ಪ್ರಯಾಣ.',
    safeLabel: 'ಶಿಫಾರಸು ಮಾಡಲಾದವು',
    safeText: 'ದೈನಂದಿನ ಕೆಲಸಗಳು, ಶಾಂತ ಚಿಂತನೆ, ಧ್ಯಾನ ಮತ್ತು ಶಿವ / ಗಣೇಶ ಪ್ರಾರ್ಥನೆ.',
    viewBtn: 'ಪೂರ್ಣ ಫಲ ನೋಡಿ',
  },
  te: {
    title: 'నేటి చంద్రాష్టమ హెచ్చరిక',
    affectedRasi: 'ప్రభావిత రాశి',
    affectedStars: 'ప్రభావిత నక్షత్రాలు',
    rasiTimingLabel: 'రాశి చంద్రాష్టమ సమయం',
    peakTimingLabel: 'ప్రధాన నక్షత్ర సమయం',
    avoidLabel: 'ఈరోజు నివారించండి',
    avoidText: 'కొత్త పెద్ద పనులు ప్రారంభించడం, తొందరపాటు ఆర్థిక నిర్ణయాలు, వాదనలు మరియు ప్రయాణాలు.',
    safeLabel: 'సూచనలు',
    safeText: 'రోజువారీ పనులు, ప్రశాంతంగా ఉండటం, ధ్యానం మరియు శివ / వినాయక ఆరాధన.',
    viewBtn: 'పూర్తి ఫలితం చూడండి',
  },
  bn: {
    title: 'আজকের চন্দ্রাষ্টম সতর্কতা',
    affectedRasi: 'প্রভাবিত রাশি',
    affectedStars: 'প্রভাবিত নক্ষত্রসমূহ',
    rasiTimingLabel: 'রাশি চন্দ্রাষ্টম সময়',
    peakTimingLabel: 'শীর্ষ নক্ষত্র সময়',
    avoidLabel: 'আজ এড়িয়ে চলুন',
    avoidText: 'বড় নতুন কাজের সূচনা, তাড়াহুড়ো করে আর্থিক লেনদেন, তর্কবিতর্ক এবং ঝুঁকিপূর্ণ ভ্রমণ।',
    safeLabel: 'করণীয়',
    safeText: 'নিয়মিত কাজ, শান্ত পরিকল্পনা, ধ্যান এবং ভগবান শিব / গণেশের পূজা।',
    viewBtn: 'সম্পূর্ণ রাশিফল দেখুন',
  },
};

export const NAKSHATRA_PALAN_UI = {
  en: {
    modeRasi: '12 Rasi Palan',
    modeNakshatra: '27 Nakshatra Palan',
    sectionTitle: "Nakshatra-wise Daily Palan (Tara Bala)",
    sectionSubtitle: "Live Tara Bala & daily guidance for each birth star in this Rasi",
    taraBala: 'Tara Bala',
    starLord: 'Star Lord',
    rasiLabel: 'Rasi',
    transitStar: "Today's Transit Star",
    peakAlert: 'Peak Chandrashtamam Star (17th)',
    actionTip: 'Key Guidance',
    remedy: 'Star Remedy',
    auspicious: 'Auspicious',
    moderate: 'Moderate',
    caution: 'Caution',
    istLabel: 'IST',
  },
  ta: {
    modeRasi: '12 ராசி பலன்',
    modeNakshatra: '27 நட்சத்திர பலன்',
    sectionTitle: 'நட்சத்திர வாரியான தினசரி பலன் (தாரா பலம்)',
    sectionSubtitle: 'இந்த ராசியில் உள்ள ஒவ்வொரு நட்சத்திரத்திற்கும் இன்றைய தாரா பலம் & பலன்',
    taraBala: 'தாரா பலம்',
    starLord: 'நட்சத்திர அதிபதி',
    rasiLabel: 'ராசி',
    transitStar: 'இன்றைய கோசார நட்சத்திரம்',
    peakAlert: 'உச்ச சந்திராஷ்டம நட்சத்திரம் (17-வது)',
    actionTip: 'முக்கிய வழிகாட்டுதல்',
    remedy: 'நட்சத்திர பரிகாரம்',
    auspicious: 'சுபம்',
    moderate: 'மத்திமம்',
    caution: 'கவனம்',
    istLabel: 'IST',
  },
  hi: {
    modeRasi: '12 राशिफल',
    modeNakshatra: '27 नक्षत्र फल',
    sectionTitle: 'नक्षत्र अनुसार दैनिक फल (तारा बल)',
    sectionSubtitle: 'इस राशि के प्रत्येक जन्म नक्षत्र के लिए आज का तारा बल और मार्गदर्शन',
    taraBala: 'तारा बल',
    starLord: 'नक्षत्र स्वामी',
    rasiLabel: 'राशि',
    transitStar: 'आज का गोचर नक्षत्र',
    peakAlert: 'शीर्ष चंद्राष्टम नक्षत्र (17वां)',
    actionTip: 'मुख्य मार्गदर्शन',
    remedy: 'नक्षत्र उपाय',
    auspicious: 'शुभ',
    moderate: 'मध्यम',
    caution: 'सावधानी',
    istLabel: 'IST',
  },
  kn: {
    modeRasi: '12 ರಾಶಿ ಫಲ',
    modeNakshatra: '27 ನಕ್ಷತ್ರ ಫಲ',
    sectionTitle: 'ನಕ್ಷತ್ರವಾರು ದೈನಂದಿನ ಫಲ (ತಾರಾ ಬಲ)',
    sectionSubtitle: 'ಈ ರಾಶಿಯ ಪ್ರತಿ ಜನ್ಮ ನಕ್ಷತ್ರಕ್ಕೆ ಇಂದಿನ ತಾರಾ ಬಲ ಮತ್ತು ಮಾರ್ಗದರ್ಶನ',
    taraBala: 'ತಾರಾ ಬಲ',
    starLord: 'ನಕ್ಷತ್ರ ಅಧಿಪತಿ',
    rasiLabel: 'ರಾಶಿ',
    transitStar: 'ಇಂದಿನ ಗೋಚಾರ ನಕ್ಷತ್ರ',
    peakAlert: 'ಗರಿಷ್ಠ ಚಂದ್ರಾಷ್ಟಮ ನಕ್ಷತ್ರ (17ನೇ)',
    actionTip: 'ಮುಖ್ಯ ಮಾರ್ಗದರ್ಶನ',
    remedy: 'ನಕ್ಷತ್ರ ಪರಿಹಾರ',
    auspicious: 'ಶುಭ',
    moderate: 'ಮಧ್ಯಮ',
    caution: 'ಎಚ್ಚರಿಕೆ',
    istLabel: 'IST',
  },
  te: {
    modeRasi: '12 రాశి ఫలాలు',
    modeNakshatra: '27 నక్షత్ర ఫలాలు',
    sectionTitle: 'నక్షత్ర వారీగా దినఫలాలు (తారా బలం)',
    sectionSubtitle: 'ఈ రాశిలోని ప్రతి జన్మ నక్షత్రానికి నేటి తారా బలం & సూచనలు',
    taraBala: 'తారా బలం',
    starLord: 'నక్షత్ర అధిపతి',
    rasiLabel: 'రాశి',
    transitStar: 'నేటి గోచార నక్షత్రం',
    peakAlert: 'ప్రధాన చంద్రాష్టమ నక్షత్రం (17వ)',
    actionTip: 'ముఖ్య సూచన',
    remedy: 'నక్షత్ర పరిహారం',
    auspicious: 'శుభం',
    moderate: 'మధ్యమం',
    caution: 'జాగ్రత్త',
    istLabel: 'IST',
  },
  bn: {
    modeRasi: '১২ রাশিফল',
    modeNakshatra: '২৭ নক্ষত্র ফল',
    sectionTitle: 'নক্ষত্র ভিত্তিক দৈনিক ফল (তারা বল)',
    sectionSubtitle: 'এই রাশির প্রতিটি জন্ম নক্ষত্রের জন্য আজকের তারা বল ও নির্দেশিকা',
    taraBala: 'তারা বল',
    starLord: 'নক্ষত্র অধিপতি',
    rasiLabel: 'রাশি',
    transitStar: 'আজকের গোচর নক্ষত্র',
    peakAlert: 'শীর্ষ চন্দ্রাষ্টম নক্ষত্র (১৭তম)',
    actionTip: 'মূল নির্দেশিকা',
    remedy: 'নক্ষত্র প্রতিকার',
    auspicious: 'শুভ',
    moderate: 'মধ্যম',
    caution: 'সতর্কতা',
    istLabel: 'IST',
  },
};

export const RASI_NAKSHATRA_ENTRIES = [
  [{ idx: 0, pada: '' }, { idx: 1, pada: '' }, { idx: 2, pada: '1' }],
  [{ idx: 2, pada: '2,3,4' }, { idx: 3, pada: '' }, { idx: 4, pada: '1,2' }],
  [{ idx: 4, pada: '3,4' }, { idx: 5, pada: '' }, { idx: 6, pada: '1,2,3' }],
  [{ idx: 6, pada: '4' }, { idx: 7, pada: '' }, { idx: 8, pada: '' }],
  [{ idx: 9, pada: '' }, { idx: 10, pada: '' }, { idx: 11, pada: '1' }],
  [{ idx: 11, pada: '2,3,4' }, { idx: 12, pada: '' }, { idx: 13, pada: '1,2' }],
  [{ idx: 13, pada: '3,4' }, { idx: 14, pada: '' }, { idx: 15, pada: '1,2,3' }],
  [{ idx: 15, pada: '4' }, { idx: 16, pada: '' }, { idx: 17, pada: '' }],
  [{ idx: 18, pada: '' }, { idx: 19, pada: '' }, { idx: 20, pada: '1' }],
  [{ idx: 20, pada: '2,3,4' }, { idx: 21, pada: '' }, { idx: 22, pada: '1,2' }],
  [{ idx: 22, pada: '3,4' }, { idx: 23, pada: '' }, { idx: 24, pada: '1,2,3' }],
  [{ idx: 24, pada: '4' }, { idx: 25, pada: '' }, { idx: 26, pada: '' }],
];

// Classical 9-fold Tara Bala (நவ தாரா பலம்) daily Nakshatra predictions
const TARA_BALA_PHALAN = {
  1: {
    nameEn: 'Janma Tara',
    nameTa: 'ஜென்ம தாரை',
    tone: 'moderate',
    rating: 3.5,
    palanEn: 'Heightened emotional sensitivity and self-awareness today. Focus on routine work, calm reflection, and avoid impulsive decisions.',
    palanTa: 'மன உணர்வுகள் அதிகமாக இருக்கும் நாள். அவசர முடிவுகளைத் தவிர்த்து வழக்கமான பணிகளிலும் சுய கவனிப்பிலும் ஈடுபடுவது நலம்.',
    tipEn: 'Stay hydrated, take calm pauses, and keep schedules light.',
    tipTa: 'நிதானமாகச் செயல்படவும்; மன அமைதிக்கு தியானம் உதவும்.',
    remedyEn: 'Offer white flowers or light a ghee lamp at home.',
    remedyTa: 'வீட்டில் நெய் தீபம் ஏற்றி இஷ்ட தெய்வத்தை வழிபடவும்.',
  },
  2: {
    nameEn: 'Sampat Tara',
    nameTa: 'சம்பத்து தாரை',
    tone: 'great',
    rating: 4.8,
    palanEn: 'Highly auspicious for wealth, business growth, and financial inflows. Pending payments, sales, and investments receive strong cosmic support.',
    palanTa: 'செல்வம், பணவரவு மற்றும் தொழில் வளர்ச்சிக்கு மிகச் சிறந்த சுப நாள். புதிய ஒப்பந்தங்கள் மற்றும் முதலீடுகள் நல்ல லாபம் தரும்.',
    tipEn: 'Prioritize financial negotiations, collections, and key client meetings.',
    tipTa: 'நிதி முடிவுகள், வியாபார விரிவாக்கம் மற்றும் முக்கிய சந்திப்புகளுக்கு உகந்த நாள்.',
    remedyEn: 'Recite Lakshmi Ashtothram or share sweets with family.',
    remedyTa: 'மகாலட்சுமி வழிபாடு செய்யவும்; இனிப்பு வழங்கி மகிழவும்.',
  },
  3: {
    nameEn: 'Vipat Tara',
    nameTa: 'விபத்து தாரை',
    tone: 'caution',
    rating: 2.6,
    palanEn: 'Be extra cautious with travel, arguments, and risky commitments. Double-check documents and postpone major new launches.',
    palanTa: 'பயணம், வாக்குவாதம் மற்றும் புதிய ஆபத்தான முயற்சிகளில் எச்சரிக்கை தேவை. ஆவணங்களை இருமுறை சரிபார்த்து செயல்படவும்.',
    tipEn: 'Avoid heated debates, risky driving, or lending money today.',
    tipTa: 'வாக்குவாதம், அவசரப் பயணம் மற்றும் கடன் கொடுப்பதைத் தவிர்க்கவும்.',
    remedyEn: 'Chant Hanuman Chalisa or Vinayagar Agaval before stepping out.',
    remedyTa: 'வெளியில் செல்லும் முன் விநாயகர் அல்லது ஆஞ்சநேயரை வணங்கவும்.',
  },
  4: {
    nameEn: 'Kshema Tara',
    nameTa: 'க்ஷேம தாரை',
    tone: 'great',
    rating: 4.6,
    palanEn: 'Brings comfort, protection, family harmony, and steady well-being. Ideal for health checkups, home matters, and peaceful progress.',
    palanTa: 'பாதுகாப்பு, குடும்ப ஒற்றுமை, ஆரோக்கியம் மற்றும் மன நிம்மதி பெருகும் சுப நாள். வீடு மற்றும் சுப காரியங்களுக்கு உகந்தது.',
    tipEn: 'Great day for family purchases, wellness routines, and long-term planning.',
    tipTa: 'குடும்ப நலன், சுப பேச்சுவார்த்தைகள் மற்றும் ஆரோக்கிய முயற்சிகளுக்கு நன்று.',
    remedyEn: 'Offer prayers to Goddess Amman / Parvati with turmeric-kumkum.',
    remedyTa: 'அம்பாள் வழிபாடு செய்து மஞ்சள்-குங்குமம் பிரசாதம் இடவும்.',
  },
  5: {
    nameEn: 'Pratyak Tara',
    nameTa: 'பிரத்யக்கு தாரை',
    tone: 'caution',
    rating: 2.9,
    palanEn: 'Minor delays or unexpected resistance may arise in routine plans. Patience, polite speech, and careful follow-up will turn things smooth.',
    palanTa: 'திட்டமிட்ட காரியங்களில் சிறு தாமதம் அல்லது எதிர்ப்புகள் தோன்றலாம். பொறுமையும் கனிவான பேச்சும் தடைகளை எளிதில் வெல்ல உதவும்.',
    tipEn: 'Keep buffer time for tasks and avoid reacting quickly to criticism.',
    tipTa: 'பணிகளில் கூடுதல் கவனம் தேவை; பிறர் கருத்துகளுக்கு நிதானமாகப் பதிலளிக்கவும்.',
    remedyEn: 'Feed birds or offer a small donation to someone in need.',
    remedyTa: 'பறவைகளுக்கு உணவு அல்லது இயன்ற தானம் செய்யவும்.',
  },
  6: {
    nameEn: 'Sadhaka Tara',
    nameTa: 'சாதக தாரை',
    tone: 'great',
    rating: 4.7,
    palanEn: 'Powerful day for achievement, career breakthroughs, and completing pending goals. Your efforts attract recognition and tangible results.',
    palanTa: 'நினைத்த காரியம் சித்தியாகும் அற்புத நாள்! தொழில் முன்னேற்றம், பதவி உயர்வு மற்றும் நிலுவைப் பணிகளை வெற்றிகரமாக முடிப்பீர்கள்.',
    tipEn: 'Tackle your most important target or pitch your best idea today.',
    tipTa: 'முக்கிய இலக்குகளை எட்டவும் புதிய திட்டங்களைத் தொடங்கவும் மிக உகந்த நாள்.',
    remedyEn: 'Light a lamp facing East and pray to Lord Murugan / Vishnu.',
    remedyTa: 'கிழக்கு நோக்கி தீபம் ஏற்றி முருகன் அல்லது பெருமாளை வழிபடவும்.',
  },
  7: {
    nameEn: 'Vadha (Naidhana) Tara',
    nameTa: 'வத தாரை',
    tone: 'caution',
    rating: 2.3,
    palanEn: 'High-caution star transit. Keep a low profile, avoid confrontations or major contracts, and dedicate energy to routine work and prayer.',
    palanTa: 'மிகுந்த கவனம் தேவைப்படும் நாள். முக்கிய புதிய ஒப்பந்தங்கள், சண்டை சச்சரவுகளைத் தவிர்த்து அமைதியாக வழக்கமான பணிகளைச் செய்யவும்.',
    tipEn: 'Postpone major beginnings; practice silence and mindful driving.',
    tipTa: 'புதிய சுப முயற்சிகளை ஒத்திவைத்து இறை வழிபாட்டில் மனதை நிலைநிறுத்தவும்.',
    remedyEn: 'Chant "Om Namah Shivaya" 11 times and light a sesame/ghee lamp.',
    remedyTa: 'சிவபெருமானுக்கு தீபம் ஏற்றி "ஓம் நமசிவாய" 11 முறை ஜபிக்கவும்.',
  },
  8: {
    nameEn: 'Mitra Tara',
    nameTa: 'மைத்ர தாரை',
    tone: 'great',
    rating: 4.5,
    palanEn: 'Support from friends, colleagues, and mentors brightens your day. Partnerships, teamwork, and social networking bring warm rewards.',
    palanTa: 'நண்பர்கள், சக ஊழியர்கள் மற்றும் உறவினர்களின் முழு ஆதரவு கிடைக்கும். கூட்டு முயற்சிகள் மற்றும் சமூகத் தொடர்புகள் வெற்றி தரும்.',
    tipEn: 'Collaborate, reconnect with allies, and say yes to constructive teamwork.',
    tipTa: 'கூட்டுத் தொழில், நண்பர்கள் சந்திப்பு மற்றும் உதவி பெறுவதற்குச் சிறந்த நாள்.',
    remedyEn: 'Share a kind word or express gratitude to a mentor or elder.',
    remedyTa: 'பெரியவர்கள் மற்றும் நலம் விரும்பிகளின் ஆசி பெறவும்.',
  },
  9: {
    nameEn: 'Parama Mitra Tara',
    nameTa: 'பரம மைத்ர தாரை',
    tone: 'great',
    rating: 4.9,
    palanEn: 'Peak auspiciousness! Divine grace, joyful news, and effortless progress accompany your initiatives across career, finance, and family.',
    palanTa: 'உச்சபட்ச சுப பலன் தரும் நாள்! தெய்வ அருள், நற்செய்தி மற்றும் அனைத்து முயற்சிகளிலும் தடையற்ற வெற்றி கைகூடும்.',
    tipEn: 'Ideal window for auspicious signings, interviews, and major milestones.',
    tipTa: 'முக்கிய சுப காரியங்கள், ஒப்பந்தங்கள் மற்றும் புதிய தொடக்கங்களுக்கு மிகச் சிறந்த நாள்.',
    remedyEn: 'Offer yellow flowers or sandalwood at a temple / home altar.',
    remedyTa: 'மஞ்சள் மலர் சாற்றி குரு பகவான் / இஷ்ட தெய்வத்தை வழிபடவும்.',
  },
};

function getMoonSiderealLonAtMs(ms) {
  const astroTime = Astronomy.MakeTime(new Date(ms));
  const T = astroTime.tt / 36525.0;
  const tilt = Astronomy.e_tilt(astroTime);
  const ayanamsha = 23.857092 + (5029.0966 * T + 1.11161 * T * T) / 3600.0 + tilt.dpsi / 3600.0;
  const lamTrop = N(Astronomy.EclipticGeoMoon(astroTime).lon);
  return N(lamTrop - ayanamsha);
}

function signedAngleDiff(lon, target) {
  return (((lon - target) % 360) + 540) % 360 - 180;
}

/**
 * Finds exact UTC millisecond when Moon crosses `targetDeg` sidereal longitude.
 * direction = -1 searches backward (start time), +1 searches forward (end time).
 */
function findMoonCrossingMs(anchorMs, targetDeg, direction) {
  const stepMs = 2 * 3600 * 1000; // 2 hours
  let t = anchorMs;
  let prevT = anchorMs;
  for (let i = 0; i < 45; i++) {
    prevT = t;
    t += direction * stepMs;
    const diff = signedAngleDiff(getMoonSiderealLonAtMs(t), targetDeg);
    if ((direction < 0 && diff <= 0) || (direction > 0 && diff >= 0)) {
      let lo = direction < 0 ? t : prevT;
      let hi = direction < 0 ? prevT : t;
      for (let iter = 0; iter < 16; iter++) {
        const mid = (lo + hi) / 2;
        if (signedAngleDiff(getMoonSiderealLonAtMs(mid), targetDeg) < 0) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      return Math.round((lo + hi) / 2);
    }
  }
  return anchorMs;
}

export function formatIstDateTime(ms, lang = 'en') {
  if (!ms || Number.isNaN(ms)) return '';
  const localeMap = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', kn: 'kn-IN', te: 'te-IN', bn: 'bn-IN' };
  try {
    return new Date(ms).toLocaleString(localeMap[lang] || 'en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    const ist = new Date(ms + 5.5 * 3600 * 1000);
    return ist.toISOString().slice(5, 16).replace('T', ' ');
  }
}

export function formatIstTimeOnly(ms, lang = 'en') {
  if (!ms || Number.isNaN(ms)) return '';
  const localeMap = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', kn: 'kn-IN', te: 'te-IN', bn: 'bn-IN' };
  try {
    return new Date(ms).toLocaleTimeString(localeMap[lang] || 'en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    const ist = new Date(ms + 5.5 * 3600 * 1000);
    return ist.toISOString().slice(11, 16);
  }
}

export function formatChandrashtamamTransition(dayData, lang = 'en') {
  const tr = dayData?.chandrashtamamTiming?.transition;
  if (!tr) return '';
  const fromName = RASI_NAMES_6[tr.fromRasiIdx]?.[lang] || RASI_NAMES_6[tr.fromRasiIdx]?.en || '';
  const toName = RASI_NAMES_6[tr.toRasiIdx]?.[lang] || RASI_NAMES_6[tr.toRasiIdx]?.en || '';
  const timeStr = formatIstTimeOnly(tr.switchMs, lang);
  const dateTimeStr = formatIstDateTime(tr.switchMs, lang);

  if (tr.isToday && tr.type === 'started_today') {
    const pastTemplates = {
      en: `Chandrashtamam for ${fromName} ended today at ${timeStr} IST and has now moved to ${toName}.`,
      ta: `இன்று ${fromName} ராசிக்கு சந்திராஷ்டமம் ${timeStr} (IST) மணிக்கு முடிந்து, தற்போது ${toName} ராசிக்கு மாறியுள்ளது.`,
      hi: `आज ${fromName} राशि के लिए चंद्राष्टम ${timeStr} IST पर समाप्त हो गया है और अब ${toName} राशि में प्रवेश कर चुका है।`,
      kn: `ಇಂದು ${fromName} ರಾಶಿಗೆ ಚಂದ್ರಾಷ್ಟಮ ${timeStr} IST ಕ್ಕೆ ಮುಕ್ತಾಯವಾಗಿ ಈಗ ${toName} ರಾಶಿಗೆ ಬದಲಾಗಿದೆ.`,
      te: `ఈరోజు ${fromName} రాశికి చంద్రాష్టమం ${timeStr} IST కు ముగిసి, ప్రస్తుతం ${toName} రాశికి మారింది.`,
      bn: `আজ ${fromName} রাশির চন্দ্রাষ্টম ${timeStr} IST-এ শেষ হয়েছে এবং এখন ${toName} রাশিতে প্রবেশ করেছে।`,
    };
    return pastTemplates[lang] || pastTemplates.en;
  }

  if (tr.isToday) {
    const templates = {
      en: `Today, Chandrashtamam for ${fromName} ends at ${timeStr} IST and moves to ${toName}.`,
      ta: `இன்று ${fromName} ராசிக்கு சந்திராஷ்டமம் ${timeStr} (IST) மணிக்கு முடிந்து, பின்னர் ${toName} ராசிக்கு மாறுகிறது.`,
      hi: `आज ${fromName} राशि के लिए चंद्राष्टम ${timeStr} IST पर समाप्त होकर ${toName} राशि में प्रवेश करेगा।`,
      kn: `ಇಂದು ${fromName} ರಾಶಿಗೆ ಚಂದ್ರಾಷ್ಟಮ ${timeStr} IST ಕ್ಕೆ ಮುಕ್ತಾಯವಾಗಿ ${toName} ರಾಶಿಗೆ ಬದಲಾಗುತ್ತದೆ.`,
      te: `ఈరోజు ${fromName} రాశికి చంద్రాష్టమం ${timeStr} IST కు ముగిసి, ఆ తర్వాత ${toName} రాశికి మారుతుంది.`,
      bn: `আজ ${fromName} রাশির চন্দ্রাষ্টম ${timeStr} IST-এ শেষ হয়ে ${toName} রাশিতে প্রবেশ করবে।`,
    };
    return templates[lang] || templates.en;
  }

  const upcomingTemplates = {
    en: `Chandrashtamam for ${fromName} continues until ${dateTimeStr} IST, then moves to ${toName}.`,
    ta: `${fromName} ராசிக்கு சந்திராஷ்டமம் ${dateTimeStr} (IST) வரை நீடித்து, பின்னர் ${toName} ராசிக்கு மாறும்.`,
    hi: `${fromName} राशि के लिए चंद्राष्टम ${dateTimeStr} IST तक रहेगा, इसके बाद ${toName} राशि में प्रवेश करेगा।`,
    kn: `${fromName} ರಾಶಿಗೆ ಚಂದ್ರಾಷ್ಟಮ ${dateTimeStr} IST ವರೆಗೆ ಇದ್ದು, ನಂತರ ${toName} ರಾಶಿಗೆ ಬದಲಾಗುತ್ತದೆ.`,
    te: `${fromName} రాశికి చంద్రాష్టమం ${dateTimeStr} IST వరకు ఉండి, తర్వాత ${toName} రాశికి మారుతుంది.`,
    bn: `${fromName} রাশির চন্দ্রাষ্টম ${dateTimeStr} IST পর্যন্ত চলবে এবং এরপর ${toName} রাশিতে যাবে।`,
  };
  return upcomingTemplates[lang] || upcomingTemplates.en;
}

export const RASI_CATALOG = [
  { index: 0, key: 'aries', en: 'Mesham (Aries)', shortEn: 'Mesham', westEn: 'Aries', ta: 'மேஷம்', symbol: '♈', lordEn: 'Mars', lordTa: 'செவ்வாய்', image: '/rasi/aries.jpg', element: 'Fire', luckyDirEn: 'East', luckyDirTa: 'கிழக்கு', deityEn: 'Lord Murugan', deityTa: 'முருகப்பெருமான்', baseNums: [9, 1, 3], baseColorEn: 'Coral Red / Saffron', baseColorTa: 'சிவப்பு / காவி' },
  { index: 1, key: 'taurus', en: 'Rishabam (Taurus)', shortEn: 'Rishabam', westEn: 'Taurus', ta: 'ரிஷபம்', symbol: '♉', lordEn: 'Venus', lordTa: 'சுக்கிரன்', image: '/rasi/taurus.svg', element: 'Earth', luckyDirEn: 'South-East', luckyDirTa: 'தென்கிழக்கு', deityEn: 'Goddess Mahalakshmi', deityTa: 'மகாலட்சுமி', baseNums: [6, 5, 8], baseColorEn: 'Emerald Green / White', baseColorTa: 'பச்சை / வெள்ளை' },
  { index: 2, key: 'gemini', en: 'Mithunam (Gemini)', shortEn: 'Mithunam', westEn: 'Gemini', ta: 'மிதுனம்', symbol: '♊', lordEn: 'Mercury', lordTa: 'புதன்', image: '/rasi/gemini.svg', element: 'Air', luckyDirEn: 'North', luckyDirTa: 'வடக்கு', deityEn: 'Lord Maha Vishnu', deityTa: 'மகாவிஷ்ணு', baseNums: [5, 3, 6], baseColorEn: 'Leaf Green / Cream', baseColorTa: 'இளம்பச்சை / சந்தன நிறம்' },
  { index: 3, key: 'cancer', en: 'Kadagam (Cancer)', shortEn: 'Kadagam', westEn: 'Cancer', ta: 'கடகம்', symbol: '♋', lordEn: 'Moon', lordTa: 'சந்திரன்', image: '/rasi/cancer.svg', element: 'Water', luckyDirEn: 'North-West', luckyDirTa: 'வடமேற்கு', deityEn: 'Goddess Parvati / Amman', deityTa: 'அம்பாள் / பார்வதி', baseNums: [2, 7, 9], baseColorEn: 'Pearl White / Silver', baseColorTa: 'வெள்ளை / வெள்ளி' },
  { index: 4, key: 'leo', en: 'Simmam (Leo)', shortEn: 'Simmam', westEn: 'Leo', ta: 'சிம்மம்', symbol: '♌', lordEn: 'Sun', lordTa: 'சூரியன்', image: '/rasi/leo.svg', element: 'Fire', luckyDirEn: 'East', luckyDirTa: 'கிழக்கு', deityEn: 'Lord Shiva / Suryanarayana', deityTa: 'சிவபெருமான் / சூரியன்', baseNums: [1, 4, 9], baseColorEn: 'Golden Yellow / Orange', baseColorTa: 'தங்க மஞ்சள் / ஆரஞ்சு' },
  { index: 5, key: 'virgo', en: 'Kanni (Virgo)', shortEn: 'Kanni', westEn: 'Virgo', ta: 'கன்னி', symbol: '♍', lordEn: 'Mercury', lordTa: 'புதன்', image: '/rasi/virgo.svg', element: 'Earth', luckyDirEn: 'North', luckyDirTa: 'வடக்கு', deityEn: 'Lord Narayana', deityTa: 'நாராயணன்', baseNums: [5, 6, 3], baseColorEn: 'Pastel Green / Sky Blue', baseColorTa: 'பச்சை / நீலம்' },
  { index: 6, key: 'libra', en: 'Thulam (Libra)', shortEn: 'Thulam', westEn: 'Libra', ta: 'துலாம்', symbol: '♎', lordEn: 'Venus', lordTa: 'சுக்கிரன்', image: '/rasi/libra.jpg', element: 'Air', luckyDirEn: 'West', luckyDirTa: 'மேற்கு', deityEn: 'Goddess Lakshmi / Andal', deityTa: 'மகாலட்சுமி / ஆண்டாள்', baseNums: [6, 5, 8], baseColorEn: 'Ivory White / Pink', baseColorTa: 'வெள்ளை / இளஞ்சிவப்பு' },
  { index: 7, key: 'scorpio', en: 'Viruchigam (Scorpio)', shortEn: 'Viruchigam', westEn: 'Scorpio', ta: 'விருச்சிகம்', symbol: '♏', lordEn: 'Mars', lordTa: 'செவ்வாய்', image: '/rasi/scorpio.jpg', element: 'Water', luckyDirEn: 'South', luckyDirTa: 'தெற்கு', deityEn: 'Lord Subramanya / Durga', deityTa: 'முருகன் / துர்க்கை', baseNums: [9, 2, 3], baseColorEn: 'Crimson / Warm Maroon', baseColorTa: 'அரக்கு / சிவப்பு' },
  { index: 8, key: 'sagittarius', en: 'Dhanusu (Sagittarius)', shortEn: 'Dhanusu', westEn: 'Sagittarius', ta: 'தனுசு', symbol: '♐', lordEn: 'Jupiter', lordTa: 'குரு', image: '/rasi/sagittarius.jpg', element: 'Fire', luckyDirEn: 'North-East', luckyDirTa: 'வடகிழக்கு', deityEn: 'Lord Dakshinamurthy', deityTa: 'தட்சிணாமூர்த்தி', baseNums: [3, 1, 9], baseColorEn: 'Turmeric Yellow / Gold', baseColorTa: 'மஞ்சள் / பொன்னிறம்' },
  { index: 9, key: 'capricorn', en: 'Magaram (Capricorn)', shortEn: 'Magaram', westEn: 'Capricorn', ta: 'மகரம்', symbol: '♑', lordEn: 'Saturn', lordTa: 'சனி', image: '/rasi/capricorn.jpg', element: 'Earth', luckyDirEn: 'West', luckyDirTa: 'மேற்கு', deityEn: 'Lord Hanuman / Ayyappan', deityTa: 'ஆஞ்சநேயர் / ஐயப்பன்', baseNums: [8, 6, 5], baseColorEn: 'Royal Blue / Charcoal', baseColorTa: 'நீலம் / சாம்பல்' },
  { index: 10, key: 'aquarius', en: 'Kumbam (Aquarius)', shortEn: 'Kumbam', westEn: 'Aquarius', ta: 'கும்பம்', symbol: '♒', lordEn: 'Saturn', lordTa: 'சனி', image: '/rasi/aquarius.jpg', element: 'Air', luckyDirEn: 'West', luckyDirTa: 'மேற்கு', deityEn: 'Lord Shiva / Bhairavar', deityTa: 'சிவபெருமான் / பைரவர்', baseNums: [8, 4, 6], baseColorEn: 'Electric Blue / Violet', baseColorTa: 'நீலம் / ஊதா' },
  { index: 11, key: 'pisces', en: 'Meenam (Pisces)', shortEn: 'Meenam', westEn: 'Pisces', ta: 'மீனம்', symbol: '♓', lordEn: 'Jupiter', lordTa: 'குரு', image: '/rasi/pisces.jpg', element: 'Water', luckyDirEn: 'North-East', luckyDirTa: 'வடகிழக்கு', deityEn: 'Lord Guruvayurappan / Guru', deityTa: 'குரு பகவான் / விஷ்ணு', baseNums: [3, 2, 9], baseColorEn: 'Saffron Yellow / Cream', baseColorTa: 'மஞ்சள் / சந்தனம்' },
];

// Classical Chandra Bala (Moon Transit House 1-12) Phalan templates
const MOON_HOUSE_PHALAN = {
  1: {
    rating: 4.1,
    tagEn: 'Janma Chandra • Refreshing',
    tagTa: 'ஜென்ம சந்திரன் • உற்சாகம்',
    tone: 'good',
    scores: { career: 80, finance: 76, family: 84, health: 78 },
    overviewEn: 'Moon transits your Janma Rasi (1st house), boosting personal charm, intuition, and fresh energy. Good for self-care, planning, and calm decision-making.',
    overviewTa: 'சந்திரன் உங்கள் ஜென்ம ராசியில் சஞ்சரிப்பதால் மன உற்சாகம், தெளிவு மற்றும் ஆளுமை அதிகரிக்கும். சுய முன்னேற்றம் மற்றும் திட்டமிடலுக்கு உகந்த நாள்.',
    careerEn: 'Take initiative on creative or independent work; avoid over-committing emotionally.',
    careerTa: 'பணியிடத்தில் புதிய யோசனைகள் பாராட்டு பெறும்; உணர்ச்சிவசப்பட்டு முடிவெடுப்பதைத் தவிர்க்கவும்.',
    financeEn: 'Balanced cash flow; small spending on personal comfort or hospitality is likely.',
    financeTa: 'பணவரவு சீராக இருக்கும்; சுய தேவைகளுக்கு சிறு செலவுகள் ஏற்படலாம்.',
    familyEn: 'Warm bonding with loved ones; your presence brings positivity at home.',
    familyTa: 'குடும்பத்தில் இணக்கமான சூழல் நிலவும்; உறவினர்களின் அன்பு கிடைக்கும்.',
    healthEn: 'Stay hydrated and take short breaks to avoid mild mental fatigue.',
    healthTa: 'போதுமான ஓய்வும் நீர்ச்சத்தும் எடுத்துக் கொள்ளவும்; உடல் உற்சாகம் மேம்படும்.',
    remedyEn: 'Offer white flowers or milk abhishekam to Lord Shiva in the morning.',
    remedyTa: 'காலையில் சிவபெருமானுக்கு வெண்மலர் சாற்றி வழிபடவும்.'
  },
  2: {
    rating: 3.6,
    tagEn: 'Dhana Sthanam • Mindful Speech',
    tagTa: 'தன ஸ்தானம் • நிதானம் அவசியம்',
    tone: 'moderate',
    scores: { career: 74, finance: 72, family: 70, health: 76 },
    overviewEn: 'Moon moves through your 2nd house (wealth & speech). Speak gently and review financial commitments carefully before signing or lending.',
    overviewTa: 'சந்திரன் 2-ஆம் இடமான தன ஸ்தானத்தில் சஞ்சரிக்கிறார். பேச்சில் இனிமையும் நிதானமும் கடைபிடித்தால் குடும்பத்திலும் பணியிலும் நல்ல பலன் கிட்டும்.',
    careerEn: 'Steady progress; double-check emails, quotations, and client figures.',
    careerTa: 'பணியில் வழக்கமான முன்னேற்றம்; கணக்கு மற்றும் ஆவணங்களில் கவனம் தேவை.',
    financeEn: 'Income arrives, though unplanned family expenses may appear—stick to a budget.',
    financeTa: 'வரவு உண்டு; இருப்பினும் தேவையற்ற செலவுகளைக் கட்டுப்படுத்துவது நல்லது.',
    familyEn: 'Avoid sharp words in family discussions; listening patiently restores peace.',
    familyTa: 'குடும்ப உரையாடல்களில் கனிவான பேச்சு ஒற்றுமையைப் பலப்படுத்தும்.',
    healthEn: 'Prefer warm, light home-cooked meals; avoid overly spicy or cold foods.',
    healthTa: 'சூடான எளிய உணவுகளை உண்ணவும்; கண் மற்றும் தொண்டை ஆரோக்கியத்தில் கவனம்.'
  },
  3: {
    rating: 4.5,
    tagEn: 'Vikrama Sthanam • Victory & Courage',
    tagTa: 'தைரிய ஸ்தானம் • வெற்றி நாள்',
    tone: 'great',
    scores: { career: 90, finance: 85, family: 86, health: 88 },
    overviewEn: 'Moon shines in your 3rd house of courage and effort! Bold initiatives, short trips, marketing, and communication yield quick success.',
    overviewTa: 'சந்திரன் 3-ஆம் இடமான முயற்சி ஸ்தானத்தில் இருப்பதால் எடுக்கும் முயற்சிகள் அனைத்தும் வெற்றிகரமாக முடியும்; தன்னம்பிக்கை உயரும்.',
    careerEn: 'Excellent day for sales pitches, interviews, negotiations, and launching new tasks.',
    careerTa: 'புதிய முயற்சிகள், நேர்காணல் மற்றும் வியாபாரப் பேச்சுவார்த்தைகளுக்கு மிகச் சிறந்த நாள்.',
    financeEn: 'Strong gains through self-effort, commissions, or pending payments clearing.',
    financeTa: 'சுய முயற்சியால் நல்ல பணவரவும் நிலுவைத் தொகை வசூலும் ஏற்படும்.',
    familyEn: 'Support from siblings, neighbors, and close friends brings happiness.',
    familyTa: 'சகோதரர்கள் மற்றும் நண்பர்களின் ஒத்துழைப்பு மகிழ்ச்சி தரும்.',
    healthEn: 'High energy and stamina throughout the day.',
    healthTa: 'உடல் ஆரோக்கியமும் சுறுசுறுப்பும் மிகச் சிறப்பாக இருக்கும்.',
    remedyEn: 'Recite Subramanya Ashtakam or light a ghee lamp facing East.',
    remedyTa: 'கிழக்கு நோக்கி நெய் தீபம் ஏற்றி முருகனை வழிபடவும்.'
  },
  4: {
    rating: 3.4,
    tagEn: 'Sukha Sthanam • Domestic Focus',
    tagTa: 'சுக ஸ்தானம் • அமைதி தேவை',
    tone: 'moderate',
    scores: { career: 70, finance: 72, family: 74, health: 68 },
    overviewEn: 'Moon transits your 4th house (home & peace of mind). Keep your schedule light, focus on domestic comfort, and avoid unnecessary stress.',
    overviewTa: 'சந்திரன் 4-ஆம் இடத்தில் சஞ்சரிப்பதால் அலைச்சலைக் குறைத்து அமைதியாகச் செயல்படுவது நலம். தாயாரின் ஆசி மற்றும் வீட்டுப் பராமரிப்பில் கவனம் செலுத்தவும்.',
    careerEn: 'Handle routine deliverables calmly; postpone major confrontations.',
    careerTa: 'வழக்கமான பணிகளை நிதானமாக முடிக்கவும்; மேலதிகாரிகளிடம் பொறுமை காக்கவும்.',
    financeEn: 'Expenses related to home, vehicle, or maintenance may arise.',
    financeTa: 'வீடு அல்லது வாகன பராமரிப்பு தொடர்பான செலவுகள் வரலாம்.',
    familyEn: 'Spend quality time with mother or elders; keep home atmosphere serene.',
    familyTa: 'தாயார் மற்றும் பெரியவர்களுடன் நேரம் செலவிடுவது மன நிம்மதி தரும்.',
    healthEn: 'Prioritize restful sleep and avoid overexertion.',
    healthTa: 'போதுமான தூக்கமும் மன அமைதியும் அவசியம்.'
  },
  5: {
    rating: 4.0,
    tagEn: 'Poorva Punya • Creativity & Intellect',
    tagTa: 'பூர்வ புண்ணியம் • அறிவுத் தெளிவு',
    tone: 'good',
    scores: { career: 82, finance: 78, family: 84, health: 80 },
    overviewEn: 'Moon blesses your 5th house of intellect, children, and creativity. Great for studies, teaching, strategy, and spiritual contemplation.',
    overviewTa: 'சந்திரன் 5-ஆம் இடத்தில் சஞ்சரிப்பதால் அறிவாற்றல், படைப்பாற்றல் மற்றும் ஆன்மீக நாட்டம் அதிகரிக்கும். பிள்ளைகள் மூலம் மகிழ்ச்சி உண்டாகும்.',
    careerEn: 'Smart problem-solving and creative ideas earn recognition from seniors.',
    careerTa: 'திறமையான திட்டமிடல் மற்றும் புதிய யோசனைகள் நற்பெயர் பெற்றுத் தரும்.',
    financeEn: 'Moderate gains; avoid impulsive speculation and stick to proven investments.',
    financeTa: 'பணவரவு திருப்திகரமாக இருக்கும்; அவசர முதலீடுகளைத் தவிர்க்கவும்.',
    familyEn: 'Joyful moments with children, partner, or romantic connection.',
    familyTa: 'குழந்தைகள் மற்றும் குடும்பத்தினருடன் மகிழ்ச்சியான தருணங்கள் அமையும்.',
    healthEn: 'Good mental clarity; light meditation enhances focus.',
    healthTa: 'மனத் தெளிவும் உடல் நலமும் சீராக இருக்கும்.'
  },
  6: {
    rating: 4.6,
    tagEn: 'Roga/Ripu Jaya • Triumph Over Obstacles',
    tagTa: 'வெற்றி ஸ்தானம் • தடைகள் நீங்கும்',
    tone: 'great',
    scores: { career: 92, finance: 88, family: 82, health: 90 },
    overviewEn: 'Moon in your 6th house brings victory over competition, pending debts, and obstacles. Productivity peaks and lingering problems find resolution.',
    overviewTa: 'சந்திரன் 6-ஆம் இடத்தில் இருப்பதால் எதிர்ப்புகள் விலகும்; நீண்ட நாள் நிலுவைப் பணிகள் சுமுகமாக முடியும். கடன்கள் குறைய வழி பிறக்கும்.',
    careerEn: 'Outstanding day to outperform competitors, clear backlogs, and win approvals.',
    careerTa: 'போட்டிகளில் வெற்றி, பணியிடத்தில் பாராட்டு மற்றும் முக்கிய அனுமதிகள் கிடைக்கும்.',
    financeEn: 'Strong recovery of dues, loans, or service income.',
    financeTa: 'வரவேண்டிய பணம் கைக்கு வரும்; நிதி நிலைமை வலுவடையும்.',
    familyEn: 'Practical support from family members keeps daily life smooth.',
    familyTa: 'குடும்பத்தில் ஒத்துழைப்பும் அமைதியும் நிலவும்.',
    healthEn: 'Recovery from minor ailments; strong immunity and vitality.',
    healthTa: 'ஆரோக்கியம் மேம்படும்; சுறுசுறுப்பாகச் செயல்படுவீர்கள்.'
  },
  7: {
    rating: 4.4,
    tagEn: 'Kalatra Sthanam • Partnerships & Harmony',
    tagTa: 'களத்திர ஸ்தானம் • கூட்டணி வெற்றி',
    tone: 'great',
    scores: { career: 86, finance: 84, family: 92, health: 84 },
    overviewEn: 'Moon illuminates your 7th house of partnerships and public goodwill. Ideal for meetings, collaborations, marriage talks, and social warmth.',
    overviewTa: 'சந்திரன் 7-ஆம் இடத்தில் சஞ்சரிப்பதால் வாழ்க்கைத் துணை, நண்பர்கள் மற்றும் தொழில் கூட்டாளிகள் மூலம் நல்ல ஆதரவும் மகிழ்ச்சியும் கிட்டும்.',
    careerEn: 'Client meetings, joint ventures, and public presentations go smoothly.',
    careerTa: 'வாடிக்கையாளர் சந்திப்புகள் மற்றும் கூட்டு முயற்சிகள் வெற்றியளிக்கும்.',
    financeEn: 'Steady business inflow and profitable partnerships.',
    financeTa: 'வியாபார வரவு சிறப்பாக இருக்கும்; லாபகரமான ஒப்பந்தங்கள் அமையும்.',
    familyEn: 'Deep harmony with spouse/partner; pleasant outings or celebrations favored.',
    familyTa: 'கணவன்-மனைவி இடையே அன்னியோன்யம் கூடும்; சுப நிகழ்ச்சிகள் பேச உகந்த நாள்.',
    healthEn: 'Pleasant mood and balanced physical well-being.',
    healthTa: 'மன மகிழ்ச்சியும் உடல் நலமும் நன்றாக இருக்கும்.'
  },
  8: {
    rating: 2.4,
    tagEn: '⚠️ Chandrashtamam Alert • Stay Calm',
    tagTa: '⚠️ சந்திராஷ்டமம் • மிகுந்த கவனம் தேவை',
    tone: 'caution',
    scores: { career: 54, finance: 52, family: 58, health: 56 },
    overviewEn: 'Chandrashtamam (Moon in 8th house) is active today. Postpone major new ventures, avoid arguments or hasty travel, and focus calmly on routine duties.',
    overviewTa: 'இன்று உங்கள் ராசிக்கு சந்திராஷ்டமம் இருப்பதால் புதிய முயற்சிகள், முக்கிய முதலீடுகள் மற்றும் வாக்குவாதங்களைத் தவிர்க்கவும். வழக்கமான பணிகளில் மட்டும் கவனம் செலுத்தவும்.',
    careerEn: 'Stick to routine work; avoid workplace debates or signing critical new contracts today.',
    careerTa: 'புதிய ஒப்பந்தங்கள் மற்றும் அவசர முடிவுகளை ஒத்திவைக்கவும்; நிதானமாகப் பணியாற்றவும்.',
    financeEn: 'Avoid lending money or risky trades; safeguard valuables.',
    financeTa: 'கடன் கொடுப்பது, பெரிய முதலீடுகள் செய்வதை இன்று தவிர்க்கவும்.',
    familyEn: 'Practice patience and silence during minor misunderstandings.',
    familyTa: 'குடும்பத்தில் விட்டுக்கொடுத்துச் செல்வது அமைதியைக் காக்கும்.',
    healthEn: 'Drive carefully, avoid late nights, and stay calm.',
    healthTa: 'வாகனப் பயணத்தில் எச்சரிக்கை தேவை; மன அமைதியுடன் இருக்கவும்.',
    remedyEn: 'Chant "Om Namah Shivaya" 11 times and offer a lamp to Lord Shiva / Vinayagar.',
    remedyTa: 'விநாயகர் அல்லது சிவபெருமானுக்கு தீபம் ஏற்றி "ஓம் நமசிவாய" 11 முறை ஜபிக்கவும்.'
  },
  9: {
    rating: 4.3,
    tagEn: 'Bhagya Sthanam • Fortune & Grace',
    tagTa: 'பாக்கிய ஸ்தானம் • அதிர்ஷ்டம் & அருள்',
    tone: 'great',
    scores: { career: 85, finance: 84, family: 88, health: 86 },
    overviewEn: 'Moon graces your 9th house of fortune, elders, and dharma. Blessings of mentors, temple visits, higher learning, and long-term planning bring luck.',
    overviewTa: 'சந்திரன் 9-ஆம் இடமான பாக்கிய ஸ்தானத்தில் இருப்பதால் தெய்வ அருளும், தந்தை மற்றும் பெரியோர்களின் ஆசியும் கிடைக்கும்; சுப காரியங்கள் கைகூடும்.',
    careerEn: 'Guidance from mentors or seniors opens doors to growth and recognition.',
    careerTa: 'மேலதிகாரிகள் மற்றும் வழிகாட்டிகளின் ஆதரவு முன்னேற்றம் தரும்.',
    financeEn: 'Fortunate inflows, ancestral/long-term asset progress, or charity brings merit.',
    financeTa: 'எதிர்பாராத அதிர்ஷ்ட வரவு மற்றும் நீண்ட கால சேமிப்பு மேம்படும்.',
    familyEn: 'Harmonious time with father, elders, or spiritual gatherings.',
    familyTa: 'தந்தை மற்றும் பெரியவர்களுடன் இனிய தருணங்கள்; ஆலய வழிபாடு சிறக்கும்.',
    healthEn: 'Peaceful mind and strong restorative energy.',
    healthTa: 'மன அமைதியும் ஆரோக்கியமும் மேலோங்கும்.'
  },
  10: {
    rating: 4.5,
    tagEn: 'Karma Sthanam • Career Peak',
    tagTa: 'கர்ம ஸ்தானம் • தொழில் உயர்வு',
    tone: 'great',
    scores: { career: 94, finance: 86, family: 82, health: 84 },
    overviewEn: 'Moon empowers your 10th house of career and reputation! Leadership, promotions, client trust, and visible professional achievements shine today.',
    overviewTa: 'சந்திரன் 10-ஆம் இடமான தொழில் ஸ்தானத்தில் சஞ்சரிப்பதால் பணியில் உயர்வு, பாராட்டு மற்றும் புதிய பொறுப்புகள் தேடி வரும்.',
    careerEn: 'Prime day for important meetings, leadership decisions, and showcasing results.',
    careerTa: 'முக்கிய முடிவுகள், வாடிக்கையாளர் ஒப்பந்தங்கள் மற்றும் தொழில் விரிவாக்கத்திற்கு மிக உகந்த நாள்.',
    financeEn: 'Strong professional earnings and business turnover.',
    financeTa: 'தொழில் மற்றும் வியாபார வருமானம் சிறப்பாக உயரும்.',
    familyEn: 'Family takes pride in your accomplishments; balance work and home time.',
    familyTa: 'உங்கள் சாதனைகளால் குடும்பத்தில் பெருமையும் மகிழ்ச்சியும் நிலவும்.',
    healthEn: 'Active and energetic—maintain good posture during busy hours.',
    healthTa: 'உடல் சுறுசுறுப்பாக இருக்கும்; நேரத்திற்கு உணவு எடுத்துக் கொள்ளவும்.'
  },
  11: {
    rating: 4.8,
    tagEn: 'Labha Sthanam • Peak Prosperity',
    tagTa: 'லாப ஸ்தானம் • அதிர்ஷ்டமான நாள்',
    tone: 'great',
    scores: { career: 92, finance: 95, family: 90, health: 88 },
    overviewEn: 'Moon illuminates your 11th house (Labha Sthanam)—one of the most auspicious transits! Pending wishes fulfill, gains multiply, and friends bring good news.',
    overviewTa: 'சந்திரன் 11-ஆம் இடமான லாப ஸ்தானத்தில் சஞ்சரிப்பதால் நீண்ட நாள் ஆசைகள் நிறைவேறும்; பணவரவு, நண்பர்கள் உதவி மற்றும் நற்செய்திகள் தேடி வரும்.',
    careerEn: 'Ideal day for closing deals, networking, and achieving key targets.',
    careerTa: 'இலக்குகளை எட்டுதல், புதிய ஒப்பந்தங்கள் மற்றும் வியாபார வளர்ச்சிக்கு மிகச் சிறந்த நாள்.',
    financeEn: 'Excellent financial gains, bonuses, or unexpected profit.',
    financeTa: 'எதிர்பாராத பணவரவும் லாபமும் கைகூடும்.',
    familyEn: 'Joyful celebrations, elder sibling support, and uplifting social gatherings.',
    familyTa: 'குடும்பத்தில் மகிழ்ச்சியும் நண்பர்களின் ஆதரவும் பெருகும்.',
    healthEn: 'Vibrant health and optimistic spirit.',
    healthTa: 'உடல் நலமும் மன மகிழ்ச்சியும் மிகச் சிறப்பாக இருக்கும்.'
  },
  12: {
    rating: 3.2,
    tagEn: 'Vyaya Sthanam • Mindful Spending',
    tagTa: 'விரய ஸ்தானம் • சிக்கனம் நலம்',
    tone: 'moderate',
    scores: { career: 68, finance: 60, family: 72, health: 70 },
    overviewEn: 'Moon transits your 12th house (expenditure & spiritual retreat). Control impulsive spending, favor charity or spiritual study, and rest well.',
    overviewTa: 'சந்திரன் 12-ஆம் இடத்தில் சஞ்சரிப்பதால் வீண் செலவுகளைத் தவிர்த்து சுப செலவுகளாக மாற்றுவது நல்லது. தியானம் மற்றும் ஓய்வுக்கு உகந்த நாள்.',
    careerEn: 'Behind-the-scenes planning, research, or foreign/remote work goes well.',
    careerTa: 'திட்டமிடல், ஆராய்ச்சி மற்றும் வெளிநாட்டுத் தொடர்பு பணிகள் சாதகமாக இருக்கும்.',
    financeEn: 'Watch out for unplanned expenses; postpone luxury purchases.',
    financeTa: 'திடீர் செலவுகள் வரலாம்; சிக்கனமாகச் செலவழிப்பது சிறந்தது.',
    familyEn: 'Keep conversations gentle; quiet evening with family brings comfort.',
    familyTa: 'அமைதியான குடும்பச் சூழல் மன நிம்மதியைத் தரும்.',
    healthEn: 'Get adequate sleep and avoid eye strain.',
    healthTa: 'போதுமான தூக்கம் அவசியம்; அலைச்சலைக் குறைத்துக் கொள்ளவும்.'
  }
};

const WEEKDAY_LUCKY_WINDOWS = [
  '10:30 AM – 12:00 PM', // Sun
  '09:00 AM – 10:30 AM', // Mon
  '11:30 AM – 01:00 PM', // Tue
  '10:00 AM – 11:30 AM', // Wed
  '09:30 AM – 11:00 AM', // Thu
  '10:30 AM – 12:00 PM', // Fri
  '10:45 AM – 11:45 AM', // Sat
];

/**
 * Computes full live Thirukanitha Daily Rasi Palan for all 12 Rasis on any date (YYYY-MM-DD).
 */
export function calculateDailyRasiPalan(dateStr, location = {}) {
  const nowUtc = new Date();
  const nowIst = new Date(nowUtc.getTime() + 5.5 * 3600 * 1000);
  const todayIstIso = nowIst.toISOString().slice(0, 10);
  const safeDate = (dateStr || todayIstIso).slice(0, 10);
  const lat = location.lat || 13.0827; // Chennai default
  const lon = location.lon || 80.2707;
  const placeName = location.placeName || 'Chennai';
  const utcOffset = location.utcOffset || '05:30 UTC';

  const [Y, M, D] = safeDate.split('-').map(Number);
  // For TODAY, use live current IST time so Moon Rasi, Nakshatra & Chandrashtamam auto-switch at the exact transition minute!
  // For past/future dates, use 12:00 PM IST midday reference.
  const useLiveNow = safeDate === todayIstIso && location.useLiveTime !== false;
  let calcHour = 12;
  let calcMin = 0;
  let anchorMs = Date.UTC(Y, (M || 1) - 1, D || 1, 6, 30, 0); // 12:00 PM IST in UTC
  if (useLiveNow) {
    calcHour = nowIst.getUTCHours();
    calcMin = nowIst.getUTCMinutes();
    anchorMs = nowUtc.getTime();
  }
  const hh24 = String(calcHour).padStart(2, '0');
  const mm24 = String(calcMin).padStart(2, '0');
  const ampm = calcHour >= 12 ? 'PM' : 'AM';
  const hh12 = String(calcHour % 12 || 12).padStart(2, '0');

  // Calculate exact Gocharam using our Thirukanitha engine
  const horo = calculateThirukanithaHoroscope({
    name: 'Daily Gocharam',
    dob: safeDate,
    dobTime: `${hh24}:${mm24}`,
    dobTime12: `${hh12}:${mm24}:00 ${ampm}`,
    placeName,
    city: placeName,
    lat,
    lon,
    utcOffset,
    isTransitCalc: true,
  });

  // horo.planets is an Array of planet rows ({ id, rasi, nakshatra, pada, longitude, ... })
  const planetList = Array.isArray(horo?.planets) ? horo.planets : [];
  const getP = (id) => planetList.find((p) => p.id === id) || {};
  const moonP = getP('moon');
  const sunP = getP('sun');
  const jupP = getP('jupiter');
  const satP = getP('saturn');
  const marsP = getP('mars');

  const moonRasiIdx = typeof moonP.rasi === 'number' ? moonP.rasi : (horo?.summary?.moonRasi ?? 0);
  const moonNakIdx = typeof moonP.nakshatra === 'number' ? moonP.nakshatra : 0;
  const moonPada = typeof moonP.pada === 'number' ? moonP.pada : 1;
  const sunRasiIdx = typeof sunP.rasi === 'number' ? sunP.rasi : 0;
  const jupRasiIdx = typeof jupP.rasi === 'number' ? jupP.rasi : 0;
  const satRasiIdx = typeof satP.rasi === 'number' ? satP.rasi : 0;
  const marsRasiIdx = typeof marsP.rasi === 'number' ? marsP.rasi : 0;

  // Exact Peak Chandrashtama Star (17th star counting back from Moon's Nakshatra) — changes EVERY DAY!
  const peakChandrashtamaNakIdx = (moonNakIdx - 16 + 27) % 27;
  const peakChNakObj = NAKSHATRAS[peakChandrashtamaNakIdx] || NAKSHATRAS[0];

  const dateObj = new Date(Date.UTC(Y, (M || 1) - 1, D || 1, 12, 0, 0));
  const weekday = dateObj.getUTCDay(); // 0=Sun..6=Sat
  const formattedDateEn = dateObj.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  // Exact astronomical Chandrashtamam timings (IST)
  const rasiStartDeg = (moonRasiIdx * 30) % 360;
  const rasiEndDeg = ((moonRasiIdx + 1) * 30) % 360;
  const rasiStartMs = findMoonCrossingMs(anchorMs, rasiStartDeg, -1);
  const rasiEndMs = findMoonCrossingMs(anchorMs, rasiEndDeg, 1);

  const nakSpan = 360 / 27;
  const peakStarStartDeg = (moonNakIdx * nakSpan) % 360;
  const peakStarEndDeg = ((moonNakIdx + 1) * nakSpan) % 360;
  const peakStarStartMs = findMoonCrossingMs(anchorMs, peakStarStartDeg, -1);
  const peakStarEndMs = findMoonCrossingMs(anchorMs, peakStarEndDeg, 1);

  // Which Rasi has Chandrashtamam today? (The Rasi for which moonRasiIdx is the 8th house)
  const chandrashtamamRasiIdx = (moonRasiIdx - 7 + 12) % 12;

  // Detect whether Chandrashtamam transitions from one Rasi to the next on this calendar date (IST)
  const istDayStartMs = Date.UTC(Y, (M || 1) - 1, D || 1, 0, 0, 0) - 5.5 * 3600 * 1000;
  const istDayEndMs = istDayStartMs + 24 * 3600 * 1000 - 1;
  const endsToday = rasiEndMs >= istDayStartMs && rasiEndMs <= istDayEndMs;
  const startedToday = rasiStartMs >= istDayStartMs && rasiStartMs <= istDayEndMs;

  const transition = endsToday
    ? {
        isToday: true,
        type: 'ends_today',
        fromRasiIdx: chandrashtamamRasiIdx,
        toRasiIdx: (chandrashtamamRasiIdx + 1) % 12,
        switchMs: rasiEndMs,
        switchTimeEn: formatIstTimeOnly(rasiEndMs, 'en'),
        switchTimeTa: formatIstTimeOnly(rasiEndMs, 'ta'),
      }
    : startedToday
    ? {
        isToday: true,
        type: 'started_today',
        fromRasiIdx: (chandrashtamamRasiIdx - 1 + 12) % 12,
        toRasiIdx: chandrashtamamRasiIdx,
        switchMs: rasiStartMs,
        switchTimeEn: formatIstTimeOnly(rasiStartMs, 'en'),
        switchTimeTa: formatIstTimeOnly(rasiStartMs, 'ta'),
      }
    : {
        isToday: false,
        type: 'upcoming',
        fromRasiIdx: chandrashtamamRasiIdx,
        toRasiIdx: (chandrashtamamRasiIdx + 1) % 12,
        switchMs: rasiEndMs,
        switchTimeEn: formatIstTimeOnly(rasiEndMs, 'en'),
        switchTimeTa: formatIstTimeOnly(rasiEndMs, 'ta'),
      };

  const chandrashtamamTiming = {
    rasiStartMs,
    rasiEndMs,
    rasiStartEn: formatIstDateTime(rasiStartMs, 'en'),
    rasiEndEn: formatIstDateTime(rasiEndMs, 'en'),
    rasiStartTa: formatIstDateTime(rasiStartMs, 'ta'),
    rasiEndTa: formatIstDateTime(rasiEndMs, 'ta'),
    peakStarStartMs,
    peakStarEndMs,
    peakStarStartEn: formatIstDateTime(peakStarStartMs, 'en'),
    peakStarEndEn: formatIstDateTime(peakStarEndMs, 'en'),
    peakStarStartTa: formatIstDateTime(peakStarStartMs, 'ta'),
    peakStarEndTa: formatIstDateTime(peakStarEndMs, 'ta'),
    transition,
  };

  const moonRasiObj = RASHIS[moonRasiIdx] || RASHIS[0];
  const moonNakObj = NAKSHATRAS[moonNakIdx] || NAKSHATRAS[0];

  // Star Lord sequence repeating 3x across 27 Nakshatras
  const NAK_LORDS = [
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

  // Compute full 27-Nakshatra Daily Palan (Tara Bala + Chandrashtamam)
  const nakshatras = NAKSHATRAS.map((nakObj, nIdx) => {
    const dist = ((moonNakIdx - nIdx + 27) % 27) + 1; // 1..27
    const taraNum = ((dist - 1) % 9) + 1; // 1..9
    const tara = TARA_BALA_PHALAN[taraNum] || TARA_BALA_PHALAN[1];
    const primaryRasiIdx = Math.floor((nIdx * 4) / 9); // 0..11
    const isPeakChandrashtamam = dist === 17;
    const isRasiChandrashtamam = primaryRasiIdx === chandrashtamamRasiIdx;
    const lord = NAK_LORDS[nIdx % 9];

    const rating = isPeakChandrashtamam
      ? 2.1
      : isRasiChandrashtamam
      ? Number(Math.min(tara.rating, 2.7).toFixed(1))
      : tara.rating;

    const palanEn = isPeakChandrashtamam
      ? `Peak Chandrashtamam (17th star transit) is active for ${nakObj.en} today. Postpone major new ventures, avoid arguments or hasty travel, and stay calm with routine work.`
      : tara.palanEn;
    const palanTa = isPeakChandrashtamam
      ? `இன்று ${nakObj.ta} நட்சத்திரத்திற்கு உச்ச சந்திராஷ்டமம் (17-வது நட்சத்திர சஞ்சாரம்) உள்ளது. புதிய முக்கிய முயற்சிகள், வாக்குவாதம் மற்றும் அவசரப் பயணங்களைத் தவிர்த்து அமைதியாகச் செயல்படவும்.`
      : tara.palanTa;

    return {
      index: nIdx,
      nameEn: nakObj.en,
      nameTa: nakObj.ta,
      lordEn: lord.en,
      lordTa: lord.ta,
      primaryRasiIdx,
      distFromJanma: dist,
      taraNum,
      taraNameEn: tara.nameEn,
      taraNameTa: tara.nameTa,
      tone: isPeakChandrashtamam || isRasiChandrashtamam ? 'caution' : tara.tone,
      rating,
      isPeakChandrashtamam,
      isRasiChandrashtamam,
      palanEn,
      palanTa,
      tipEn: tara.tipEn,
      tipTa: tara.tipTa,
      remedyEn: tara.remedyEn,
      remedyTa: tara.remedyTa,
    };
  });

  const rasis = RASI_CATALOG.map((meta) => {
    const moonHouse = ((moonRasiIdx - meta.index + 12) % 12) + 1;
    const jupHouse = ((jupRasiIdx - meta.index + 12) % 12) + 1;
    const satHouse = ((satRasiIdx - meta.index + 12) % 12) + 1;
    const sunHouse = ((sunRasiIdx - meta.index + 12) % 12) + 1;
    const marsHouse = ((marsRasiIdx - meta.index + 12) % 12) + 1;

    const base = MOON_HOUSE_PHALAN[moonHouse] || MOON_HOUSE_PHALAN[1];

    // Subtle real planetary transit modifiers (Guru Bala + Shani + Sun)
    const hasGuruBala = [2, 5, 7, 9, 11].includes(jupHouse);
    const isSadeSati = [12, 1, 2].includes(satHouse);
    const isAshtamaShani = satHouse === 8;
    const hasSunSupport = [3, 6, 10, 11].includes(sunHouse);

    let rating = base.rating;
    if (hasGuruBala) rating += 0.2;
    if (hasSunSupport) rating += 0.1;
    if (isAshtamaShani) rating -= 0.25;
    else if (isSadeSati) rating -= 0.1;
    rating = Number(Math.max(2.0, Math.min(5.0, rating)).toFixed(1));

    const clampScore = (v) => Math.max(40, Math.min(98, Math.round(v)));
    const delta = (hasGuruBala ? 4 : 0) + (hasSunSupport ? 2 : 0) - (isAshtamaShani ? 5 : isSadeSati ? 2 : 0);

    const transitNotesEn = [];
    const transitNotesTa = [];
    if (hasGuruBala) {
      transitNotesEn.push(`Jupiter in House ${jupHouse} (Guru Bala) adds divine protection & wisdom.`);
      transitNotesTa.push(`குரு ${jupHouse}-ஆம் இடத்தில் (குரு பலம்) நற்பலன் மற்றும் அருள் தருகிறார்.`);
    }
    if (isAshtamaShani) {
      transitNotesEn.push('Saturn in 8th (Ashtama Shani): maintain patience and steady discipline.');
      transitNotesTa.push('அஷ்டம சனி நடப்பதால் பொறுமையும் நிதானமும் மிக அவசியம்.');
    } else if (isSadeSati) {
      transitNotesEn.push(`Saturn in House ${satHouse} (Sade Sati): steady hard work brings lasting rewards.`);
      transitNotesTa.push(`ஏழரைச் சனி (${satHouse}-ஆம் இடம்) காலம்: நேர்மையான உழைப்பு நிலையான பலன் தரும்.`);
    }

    const luckyNum = meta.baseNums[(D + meta.index) % meta.baseNums.length];
    const luckyTime = WEEKDAY_LUCKY_WINDOWS[weekday] || '10:30 AM – 11:30 AM';

    const nakshatraPalans = (RASI_NAKSHATRA_ENTRIES[meta.index] || []).map((entry) => {
      const nk = nakshatras[entry.idx];
      return {
        ...nk,
        padaLabel: entry.pada,
        displayEn: entry.pada ? `${nk.nameEn} (${entry.pada})` : nk.nameEn,
        displayTa: entry.pada ? `${nk.nameTa} (${entry.pada})` : nk.nameTa,
      };
    });

    return {
      ...meta,
      moonHouse,
      jupHouse,
      satHouse,
      sunHouse,
      marsHouse,
      isChandrashtamam: moonHouse === 8,
      hasGuruBala,
      isSadeSati,
      isAshtamaShani,
      rating,
      tone: base.tone,
      tagEn: base.tagEn,
      tagTa: base.tagTa,
      scores: {
        career: clampScore(base.scores.career + delta),
        finance: clampScore(base.scores.finance + delta),
        family: clampScore(base.scores.family + delta),
        health: clampScore(base.scores.health + delta),
      },
      overviewEn: base.overviewEn,
      overviewTa: base.overviewTa,
      careerEn: base.careerEn,
      careerTa: base.careerTa,
      financeEn: base.financeEn,
      financeTa: base.financeTa,
      familyEn: base.familyEn,
      familyTa: base.familyTa,
      healthEn: base.healthEn,
      healthTa: base.healthTa,
      transitNotesEn,
      transitNotesTa,
      nakshatraPalans,
      luckyNumber: luckyNum,
      luckyColorEn: meta.baseColorEn,
      luckyColorTa: meta.baseColorTa,
      luckyTime,
      remedyEn: base.remedyEn || `Offer prayers to ${meta.deityEn} for peace and auspiciousness.`,
      remedyTa: base.remedyTa || `நன்மைகள் பெருக ${meta.deityTa} வழிபாடு செய்யவும்.`,
    };
  });

  const jupRasiObj = RASHIS[jupRasiIdx] || RASHIS[0];
  const satRasiObj = RASHIS[satRasiIdx] || RASHIS[0];

  return {
    date: safeDate,
    formattedDateEn,
    placeName,
    moonRasiIdx,
    moonRasiEn: moonRasiObj.en,
    moonRasiTa: moonRasiObj.ta,
    moonNakIdx,
    moonNakEn: moonNakObj.en,
    moonNakTa: moonNakObj.ta,
    moonPada,
    jupRasiIdx,
    jupRasiEn: jupRasiObj.en,
    jupRasiTa: jupRasiObj.ta,
    satRasiIdx,
    satRasiEn: satRasiObj.en,
    satRasiTa: satRasiObj.ta,
    chandrashtamamRasiIdx,
    chandrashtamamRasiEn: RASI_CATALOG[chandrashtamamRasiIdx]?.en || '',
    chandrashtamamRasiTa: RASI_CATALOG[chandrashtamamRasiIdx]?.ta || '',
    peakChandrashtamaNakIdx,
    peakChandrashtamaNakEn: peakChNakObj.en,
    peakChandrashtamaNakTa: peakChNakObj.ta,
    chandrashtamamTiming,
    nakshatras,
    rasis,
  };
}

function resolveLang(langOrIsTa) {
  if (typeof langOrIsTa === 'string' && BROADCAST_PRINT_UI[langOrIsTa]) return langOrIsTa;
  return langOrIsTa === true ? 'ta' : 'en';
}

function formatDateInLang(isoDate, lang = 'en') {
  const localeMap = { en: 'en-IN', ta: 'ta-IN', hi: 'hi-IN', kn: 'kn-IN', te: 'te-IN', bn: 'bn-IN' };
  try {
    const [Y, M, D] = String(isoDate).split('-').map(Number);
    const dt = new Date(Date.UTC(Y, (M || 1) - 1, D || 1, 12, 0, 0));
    return dt.toLocaleDateString(localeMap[lang] || 'en-IN', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return isoDate;
  }
}

export function buildRasiPalanWhatsAppText(dayData, rasi, langOrIsTa = 'en') {
  if (!dayData || !rasi) return '';
  const lang = resolveLang(langOrIsTa);
  const isTa = lang === 'ta';
  const L = BROADCAST_PRINT_UI[lang] || BROADCAST_PRINT_UI.en;
  const chTiming = dayData.chandrashtamamTiming;
  const rasiLabel = (idx) => RASI_NAMES_6[idx]?.[lang] || RASI_NAMES_6[idx]?.en || '';
  const moonNakName = localizeNakshatraName(dayData.moonNakEn, dayData.moonNakTa, lang);
  const dir = RASI_DIRS_6[rasi.luckyDirEn]?.[lang] || rasi.luckyDirEn;

  const nakLines = (rasi.nakshatraPalans || [])
    .map((nk) => {
      const nkName = localizeNakshatraName(nk.nameEn, nk.nameTa, lang);
      const disp = nk.padaLabel ? `${nkName} (${nk.padaLabel})` : nkName;
      const tara = getLocalizedTaraName(nk.taraNum, lang);
      return `  • ${disp}: ${tara} (★ ${nk.rating}/5)`;
    })
    .join('\n');

  const chTransition = rasi.isChandrashtamam && chTiming?.transition
    ? `🔄 ${formatChandrashtamamTransition(dayData, lang)}\n`
    : '';
  const chLine = rasi.isChandrashtamam && chTiming
    ? `⚠️ *${L.activeWindow}:* ${formatIstDateTime(chTiming.rasiStartMs, lang)} → ${formatIstDateTime(chTiming.rasiEndMs, lang)} (IST)\n${chTransition}`
    : '';

  return (
    `✨ *${L.waSingleRasiTitle}* ✨\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `🗓️ *${L.date}:* ${formatDateInLang(dayData.date, lang)}\n` +
    `🌙 *${L.todaysMoon}:* ${rasiLabel(dayData.moonRasiIdx)} (${moonNakName} - ${L.pada} ${dayData.moonPada})\n\n` +
    `${rasi.symbol} *${rasiLabel(rasi.index)}* — ★ ${rasi.rating}/5\n` +
    `📌 *${L.status}:* ${isTa ? rasi.tagTa : rasi.tagEn}\n` +
    chLine +
    `\n🔮 *${L.overview}:* ${isTa ? rasi.overviewTa : rasi.overviewEn}\n` +
    `💼 *${L.career}:* ${isTa ? rasi.careerTa : rasi.careerEn}\n` +
    `💰 *${L.finance}:* ${isTa ? rasi.financeTa : rasi.financeEn}\n` +
    `🏠 *${L.family}:* ${isTa ? rasi.familyTa : rasi.familyEn}\n` +
    `🌿 *${L.health}:* ${isTa ? rasi.healthTa : rasi.healthEn}\n\n` +
    `⭐ *${L.nakPalan}:*\n${nakLines}\n\n` +
    `🎨 *${L.color}:* ${isTa ? rasi.luckyColorTa : rasi.luckyColorEn} | 🔢 *${L.number}:* ${rasi.luckyNumber}\n` +
    `⏰ *${L.time}:* ${rasi.luckyTime} | 🧭 *${L.direction}:* ${dir}\n` +
    `🙏 *${L.remedy}:* ${isTa ? rasi.remedyTa : rasi.remedyEn}\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `🌐 https://astrojit.co.in/`
  );
}

export function buildNakshatraPalanWhatsAppText(dayData, nak, langOrIsTa = 'en') {
  if (!dayData || !nak) return '';
  const lang = resolveLang(langOrIsTa);
  const isTa = lang === 'ta';
  const L = BROADCAST_PRINT_UI[lang] || BROADCAST_PRINT_UI.en;
  const chTiming = dayData.chandrashtamamTiming;
  const rasiLabel = (idx) => RASI_NAMES_6[idx]?.[lang] || RASI_NAMES_6[idx]?.en || '';
  const moonNakName = localizeNakshatraName(dayData.moonNakEn, dayData.moonNakTa, lang);
  const nakName = localizeNakshatraName(nak.nameEn, nak.nameTa, lang);
  const tara = getLocalizedTaraName(nak.taraNum, lang);

  const chLine = nak.isPeakChandrashtamam && chTiming
    ? `⚠️ *${L.peakStar}:* ${formatIstDateTime(chTiming.peakStarStartMs, lang)} → ${formatIstDateTime(chTiming.peakStarEndMs, lang)} (IST)\n`
    : nak.isRasiChandrashtamam && chTiming
    ? `⚠️ *${L.rasiTiming}:* ${formatIstDateTime(chTiming.rasiStartMs, lang)} → ${formatIstDateTime(chTiming.rasiEndMs, lang)} (IST)\n`
    : '';

  return (
    `⭐ *${L.waSingleNakTitle}* ⭐\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `🗓️ *${L.date}:* ${formatDateInLang(dayData.date, lang)}\n` +
    `🌙 *${L.todaysStar}:* ${moonNakName} (${rasiLabel(dayData.moonRasiIdx)})\n\n` +
    `✨ *${L.birthStar}:* ${nakName} (${rasiLabel(nak.primaryRasiIdx)}) — ★ ${nak.rating}/5\n` +
    `📌 *${L.taraBala}:* ${tara}\n` +
    chLine +
    `\n🔮 *${L.overview}:* ${isTa ? nak.palanTa : nak.palanEn}\n` +
    `💡 *${L.guidance}:* ${isTa ? nak.tipTa : nak.tipEn}\n` +
    `🙏 *${L.remedy}:* ${isTa ? nak.remedyTa : nak.remedyEn}\n` +
    `━━━━━━━━━━━━━━━━━━\n` +
    `🌐 https://astrojit.co.in/`
  );
}

function buildBrandFooter(astrologerBrand, lang = 'en') {
  const L = BROADCAST_PRINT_UI[lang] || BROADCAST_PRINT_UI.en;
  const lines = [];
  if (astrologerBrand && (astrologerBrand.centreName || astrologerBrand.name || astrologerBrand.phone)) {
    const title = astrologerBrand.centreName || astrologerBrand.name;
    const sub = astrologerBrand.centreName && astrologerBrand.name && astrologerBrand.centreName !== astrologerBrand.name
      ? ` — ${astrologerBrand.name}`
      : '';
    lines.push(`🏛️ *${title}*${sub}`);
    const contactParts = [];
    if (astrologerBrand.city) contactParts.push(`📍 ${astrologerBrand.city}`);
    if (astrologerBrand.phone) contactParts.push(`📞 ${astrologerBrand.phone}`);
    if (contactParts.length) lines.push(contactParts.join(' | '));
  }
  lines.push(`🔱 *${L.brandTagline}*`);
  lines.push(`🌐 https://astrojit.co.in/`);
  return lines.join('\n');
}

/**
 * Builds a complete All-12-Rasi WhatsApp Broadcast message ('detailed' or 'compact') in all 6 languages.
 */
export function buildAll12RasiWhatsAppText(dayData, options = {}) {
  if (!dayData || !Array.isArray(dayData.rasis)) return '';
  const {
    lang = 'en',
    style = 'detailed', // 'detailed' | 'compact'
    includeNakshatras = true,
    includeChandrashtamam = true,
    astrologerBrand = null,
  } = options;
  const safeLang = resolveLang(lang);
  const isTa = safeLang === 'ta';
  const L = BROADCAST_PRINT_UI[safeLang] || BROADCAST_PRINT_UI.en;
  const chTiming = dayData.chandrashtamamTiming;
  const chIdx = dayData.chandrashtamamRasiIdx;
  const chStars = (RASI_NAKSHATRA_ENTRIES[chIdx] || []).map((entry) => {
    const nk = dayData.nakshatras?.[entry.idx];
    const name = localizeNakshatraName(nk?.nameEn, nk?.nameTa, safeLang);
    return entry.pada ? `${name} (${entry.pada})` : name;
  });
  const transitionLine = formatChandrashtamamTransition(dayData, safeLang);
  const rasiLabel = (idx) => RASI_NAMES_6[idx]?.[safeLang] || RASI_NAMES_6[idx]?.en || '';
  const moonNakName = localizeNakshatraName(dayData.moonNakEn, dayData.moonNakTa, safeLang);
  const peakNakName = localizeNakshatraName(dayData.peakChandrashtamaNakEn, dayData.peakChandrashtamaNakTa, safeLang);

  const headerLines = [
    `✨ *${style === 'detailed' ? L.waDetailedTitle : L.waCompactTitle}* ✨`,
    `🕉️ _${L.invocation}_`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `🗓️ *${L.date}:* ${formatDateInLang(dayData.date, safeLang)}`,
    `🌙 *${L.todaysMoon}:* ${rasiLabel(dayData.moonRasiIdx)} (${moonNakName} – ${L.pada} ${dayData.moonPada})`,
    `🪐 *${L.gocharam}:* ${L.jupiter} (${rasiLabel(dayData.jupRasiIdx)}) • ${L.saturn} (${rasiLabel(dayData.satRasiIdx)})`,
  ];

  if (includeChandrashtamam && chTiming) {
    headerLines.push('');
    headerLines.push(`⚠️ *${L.chAlert}*`);
    headerLines.push(`• *${L.affectedRasi}:* ${rasiLabel(chIdx)}`);
    headerLines.push(`• *${L.rasiTiming}:* ${formatIstDateTime(chTiming.rasiStartMs, safeLang)} → ${formatIstDateTime(chTiming.rasiEndMs, safeLang)} (IST)`);
    headerLines.push(`• *${L.affectedStars}:* ${chStars.join(' • ')}`);
    headerLines.push(`• *${L.peakStar}:* ★ ${peakNakName} (${formatIstDateTime(chTiming.peakStarStartMs, safeLang)} → ${formatIstDateTime(chTiming.peakStarEndMs, safeLang)} IST)`);
    if (transitionLine) headerLines.push(`• 🔄 _${transitionLine}_`);
  }
  headerLines.push(`━━━━━━━━━━━━━━━━━━━━━━`);

  const bodyBlocks = dayData.rasis.map((r, idx) => {
    const name = rasiLabel(r.index);
    const dir = RASI_DIRS_6[r.luckyDirEn]?.[safeLang] || r.luckyDirEn;
    if (style === 'compact') {
      const summary = isTa ? r.overviewTa : r.overviewEn;
      const shortSum = summary.length > 92 ? `${summary.slice(0, 89).trim()}…` : summary;
      const alertMark = r.isChandrashtamam ? ' ⚠️' : '';
      return `${r.symbol} *${idx + 1}. ${name}* ★ ${r.rating}${alertMark}\n${shortSum}\n🎨 ${isTa ? r.luckyColorTa : r.luckyColorEn} | 🔢 ${r.luckyNumber} | 🧭 ${dir}`;
    }

    const lines = [];
    const warn = r.isChandrashtamam ? ' ⚠️' : '';
    lines.push(`${r.symbol} *${idx + 1}. ${name}* — ★ ${r.rating}/5${warn}`);
    lines.push(`📌 *${L.status}:* ${isTa ? r.tagTa : r.tagEn}`);
    if (r.isChandrashtamam && chTiming) {
      lines.push(`⏰ *${L.activeWindow}:* ${formatIstDateTime(chTiming.rasiStartMs, safeLang)} → ${formatIstDateTime(chTiming.rasiEndMs, safeLang)} (IST)`);
    }
    lines.push(`🔮 *${L.overview}:* ${isTa ? r.overviewTa : r.overviewEn}`);
    lines.push(`💼 *${L.career} (${r.scores.career}%):* ${isTa ? r.careerTa : r.careerEn}`);
    lines.push(`💰 *${L.finance} (${r.scores.finance}%):* ${isTa ? r.financeTa : r.financeEn}`);
    lines.push(`🏠 *${L.family} (${r.scores.family}%):* ${isTa ? r.familyTa : r.familyEn}`);
    lines.push(`🌿 *${L.health} (${r.scores.health}%):* ${isTa ? r.healthTa : r.healthEn}`);

    const notes = isTa ? r.transitNotesTa : r.transitNotesEn;
    if (notes && notes.length > 0) {
      notes.forEach((n) => lines.push(`🪐 _${n}_`));
    }

    if (includeNakshatras && Array.isArray(r.nakshatraPalans) && r.nakshatraPalans.length > 0) {
      lines.push(`⭐ *${L.nakPalan}:*`);
      r.nakshatraPalans.forEach((nk) => {
        const nkName = localizeNakshatraName(nk.nameEn, nk.nameTa, safeLang);
        const disp = nk.padaLabel ? `${nkName} (${nk.padaLabel})` : nkName;
        const tara = getLocalizedTaraName(nk.taraNum, safeLang);
        const peakTag = nk.isPeakChandrashtamam ? ` ⚠️ ${L.peakTag}` : '';
        lines.push(`  • ${disp} — ${tara} (★ ${nk.rating})${peakTag}`);
      });
    }

    lines.push(`🎨 *${L.color}:* ${isTa ? r.luckyColorTa : r.luckyColorEn} | 🔢 *${L.number}:* ${r.luckyNumber} | 🧭 *${L.direction}:* ${dir} | ⏰ ${r.luckyTime}`);
    lines.push(`🙏 *${L.remedy}:* ${isTa ? r.remedyTa : r.remedyEn}`);
    return lines.join('\n');
  });

  const sep = style === 'detailed' ? '\n\n┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄\n\n' : '\n\n';
  return (
    headerLines.join('\n') +
    '\n\n' +
    bodyBlocks.join(sep) +
    '\n\n━━━━━━━━━━━━━━━━━━━━━━\n' +
    buildBrandFooter(astrologerBrand, safeLang)
  );
}

/**
 * Builds an All-27-Nakshatras Daily Tara Bala WhatsApp Broadcast message in all 6 languages.
 */
export function buildAll27NakshatraWhatsAppText(dayData, options = {}) {
  if (!dayData || !Array.isArray(dayData.nakshatras)) return '';
  const { lang = 'en', astrologerBrand = null } = options;
  const safeLang = resolveLang(lang);
  const isTa = safeLang === 'ta';
  const L = BROADCAST_PRINT_UI[safeLang] || BROADCAST_PRINT_UI.en;
  const chTiming = dayData.chandrashtamamTiming;
  const rasiLabel = (idx) => RASI_NAMES_6[idx]?.[safeLang] || RASI_NAMES_6[idx]?.en || '';
  const moonNakName = localizeNakshatraName(dayData.moonNakEn, dayData.moonNakTa, safeLang);
  const peakNakName = localizeNakshatraName(dayData.peakChandrashtamaNakEn, dayData.peakChandrashtamaNakTa, safeLang);

  const header =
    `⭐ *${L.waAll27Title}* ⭐\n` +
    `━━━━━━━━━━━━━━━━━━━━━━\n` +
    `🗓️ *${L.date}:* ${formatDateInLang(dayData.date, safeLang)}\n` +
    `🌙 *${L.todaysStar}:* ${moonNakName} (${rasiLabel(dayData.moonRasiIdx)})\n` +
    `⚠️ *${L.peakStar}:* ${peakNakName}${chTiming ? ` (${formatIstDateTime(chTiming.peakStarStartMs, safeLang)} → ${formatIstDateTime(chTiming.peakStarEndMs, safeLang)} IST)` : ''}\n` +
    `━━━━━━━━━━━━━━━━━━━━━━`;

  const rows = dayData.nakshatras.map((nk, i) => {
    const icon = nk.isPeakChandrashtamam ? '🚨' : nk.tone === 'great' ? '🟢' : nk.tone === 'caution' ? '🟠' : '🟡';
    const peakTag = nk.isPeakChandrashtamam ? ` [${L.peakTag}]` : '';
    const nkName = localizeNakshatraName(nk.nameEn, nk.nameTa, safeLang);
    const tara = getLocalizedTaraName(nk.taraNum, safeLang);
    return `${i + 1}. ${icon} *${nkName}* — ${tara} (★ ${nk.rating})${peakTag}\n   _${isTa ? nk.tipTa : nk.tipEn}_`;
  });

  return `${header}\n\n${rows.join('\n')}\n\n━━━━━━━━━━━━━━━━━━━━━━\n${buildBrandFooter(astrologerBrand, safeLang)}`;
}
