import React, { useState, useEffect, useMemo, useRef } from 'react';
import TabDisclaimer from './TabDisclaimer';
import { NAK_TO_RASIS, filterRasiListByNakIndex, filterNakListByRasiIndex } from '../utils/nakshatraRasiMap';
import { Sun, Moon, ShieldAlert, Award, ChevronLeft, ChevronRight, Sparkles, MessageCircle, MapPin, Search, X, Printer, Clock } from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { GEO_DATA, parseCoordinateToDec } from '../data/geoCoordinates';
import { printElementById } from '../utils/printHelper';
import { StandardPrintLetterhead } from './LetterheadBrandingModal';
import CelestialDayBackdrop from './CelestialDayBackdrop';
import AlertsSubscriptionModal from './AlertsSubscriptionModal';
import AdBannerSlot from './AdBannerSlot';
import {
  NAKSHATRA_LIST,
  RASI_LIST,
  resolveNakshatraIndex,
  resolveRasiIndex,
  computeTaraBalam,
  computeChandrabalam,
} from '../utils/taraChandrabalam';
import { buildSankalpamData } from '../utils/sankalpamHelper';
import {
  calculateDailyRasiPalan,
  formatIstDateTime,
  formatChandrashtamamTransition,
} from '../utils/dailyRasiPalanEngine';

// Localization lookup dictionaries
const VAARA_NAMES = {
  ta: ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'],
  kn: ['ಭಾನುವಾರ', 'ಸೋಮವಾರ', 'ಮಂಗಳವಾರ', 'ಬುಧವಾರ', 'ಗುರುವಾರ', 'ಶುಕ್ರವಾರ', 'ಶನಿವಾರ'],
  hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  te: ['ఆదివారం', 'సోమవారం', 'మంగళవారం', 'బుధవారం', 'గురువారం', 'శుక్రవారం', 'శనివారం'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'],
};

const VAARA_NATURES = {
  ta: [
    'சுப காரியங்கள், மங்கல சடங்குகள் செய்ய உகந்த நாள்',
    'அமைதியான நாள், பயணம் மற்றும் கலைப் பணிகளுக்கு உகந்தது',
    'துணிச்சலான செயல்கள், நிர்வாகப் பணிகளுக்கு உகந்தது',
    'கல்வி, வணிகம், ஒப்பந்தங்கள் மற்றும் அறிவுசார் பணிகளுக்கு உகந்தது',
    'மிகவும் மங்கலகரமான நாள், ஆன்மீகம், கல்விக்கு நன்று',
    'சுப நிகழ்வுகள், மங்கலப் பொருட்கள் வாங்க உகந்தது',
    'ஆன்மீகம், தான தர்மங்கள், ஒழுக்க நெறி பணிகளுக்கு நன்று'
  ],
  kn: [
    'ಶುಭ ಕಾರ್ಯಗಳು ಮತ್ತು ಆಡಳಿತಾತ್ಮಕ ಕೆಲಸಗಳಿಗೆ ಶ್ರೇಷ್ಠ',
    'ಶಾಂತಿಯುತ ದಿನ, ಪ್ರಯಾಣ ಹಾಗೂ ಕಲಾತ್ಮಕ ಚಟುವಟಿಕೆಗಳಿಗೆ ಸೂಕ್ತ',
    'ಧೈರ್ಯ ಸಾಹಸದ ಕೆಲಸಗಳು ಮತ್ತು ಆಡಳಿತಕ್ಕೆ ಪ್ರಶಸ್ತ',
    'ಶಿಕ್ಷಣ, ವ್ಯಾಪಾರ, ಒಪ್ಪಂದಗಳು ಮತ್ತು ಜ್ಞಾನಾರ್ಜನೆಗೆ ಉತ್ತಮ',
    'ಅತ್ಯಂತ ಶುಭಕರ, ಪೂಜೆ, ದೇವತಾರಾಧನೆ ಮತ್ತು ನೂತನ ಆರಂಭಗಳಿಗೆ ಶ್ರೇಷ್ಠ',
    'ಸಂತೋಷದ ದಿನ, ಕಲೆ, ಆಭರಣ ಖರೀದಿ ಮತ್ತು ಮಂಗಲ ಕಾರ್ಯಗಳಿಗೆ ಸೂಕ್ತ',
    'ಆಧ್ಯಾತ್ಮ, ದಾನ-ಧರ್ಮ, ಶಿಸ್ತು ಮತ್ತು ಸೇವಾ ಕಾರ್ಯಗಳಿಗೆ ಉತ್ತಮ'
  ],
  hi: [
    'शुभ कार्यों और राजकीय कार्यों के लिए उत्तम दिन',
    'शांत एवं यात्रा, कला और रचनात्मक कार्यों हेतु अनुकूल',
    'साहसिक कार्य, ऊर्जावान एवं प्रशासनिक गतिविधियों के लिए श्रेष्ठ',
    'शिक्षा, व्यापार, अनुबंध एवं बौद्धिक कार्यों के लिए उत्तम',
    'अत्यंत शुभ, धार्मिक अनुष्ठान, विद्या एवं नए कार्यों की शुरुआत हेतु श्रेष्ठ',
    'सौंदर्य, खरीदारी, कला, उत्सव एवं पारिवारिक सुख हेतु शुभ',
    'अध्यात्म, दान, अनुशासन एवं सेवा कार्यों के लिए उत्तम'
  ]
};

const PLANET_NAMES = {
  ta: { Sun: 'சூரியன்', Moon: 'சந்திரன்', Mars: 'செவ்வாய்', Mercury: 'புதன்', Jupiter: 'குரு', Venus: 'சுக்கிரன்', Saturn: 'சனி', Rahu: 'இராகு', Ketu: 'கேது' },
  kn: { Sun: 'ಸೂರ್ಯ', Moon: 'ಚಂದ್ರ', Mars: 'ಮಂಗಳ', Mercury: 'ಬುಧ', Jupiter: 'ಗುರು', Venus: 'ಶುಕ್ರ', Saturn: 'ಶನಿ', Rahu: 'ರಾಹು', Ketu: 'ಕೇತು' },
  hi: { Sun: 'सूर्य', Moon: 'चंद्र', Mars: 'मंगल', Mercury: 'बुध', Jupiter: 'बृहस्पति', Venus: 'शुक्र', Saturn: 'शनि', Rahu: 'राहु', Ketu: 'केतु' },
  te: { Sun: 'సూర్యుడు', Moon: 'చంద్రుడు', Mars: 'కుజుడు', Mercury: 'బుధుడు', Jupiter: 'గురు', Venus: 'శుక్రుడు', Saturn: 'శని', Rahu: 'రాహువు', Ketu: 'కేతువు' },
  bn: { Sun: 'সূর্য', Moon: 'চন্দ্র', Mars: 'মঙ্গল', Mercury: 'বুধ', Jupiter: 'বৃহস্পতি', Venus: 'শুক্র', Saturn: 'শনি', Rahu: 'রাহু', Ketu: 'কেতু' }
};

const PLANET_SHORT = {
  ta: { Sun: 'சூரி', Moon: 'சந்', Mars: 'செவ்', Mercury: 'புத', Jupiter: 'குரு', Venus: 'சுக்', Saturn: 'சனி', Rahu: 'ரா', Ketu: 'கே' },
  en: { Sun: 'Su', Moon: 'Mo', Mars: 'Ma', Mercury: 'Me', Jupiter: 'Ju', Venus: 'Ve', Saturn: 'Sa', Rahu: 'Ra', Ketu: 'Ke' }
};

const DEITY_NAMES = {
  ta: {
    Indra: 'இந்திரன்', 'Surya Dev': 'சூரிய பகவான்', Shiva: 'சிவபெருமான்', Vishnu: 'மகாவிஷ்ணு',
    Hanuman: 'அனுமன்', Brihaspati: 'பிரகஸ்பதி', Lakshmi: 'மகாலட்சுமி', 'Shani Dev': 'சனீஸ்வர பகவான்',
    Agni: 'அக்னி', Prajapati: 'பிரஜாபதி', Soma: 'சந்திர தேவன்', Rudra: 'ருத்ரன்',
    Aditi: 'அதிதி', Sarpa: 'நாக தேவதை', Pitris: 'பித்ருக்கள்', Bhaga: 'பகன்',
    Aryaman: 'அரியமான்', Savitar: 'சவிதா', Tvashtar: 'துவஷ்டா', Vayu: 'வாயு தேவன்',
    Indragni: 'இந்திராக்னி', Mitra: 'மித்ரன்', Nirriti: 'நிர்ருதி', Apas: 'வருண தேவன்',
    Vishvadevas: 'விஸ்வதேவர்கள்', Vasus: 'அஷ்ட வசுக்கள்', Varuna: 'வருணன்',
    'Aja Ekapada': 'அஜ ஏகபாதர்', Ahirbudhnya: 'அகிர்புத்னியர்', Pushan: 'பூஷா'
  },
  kn: {
    Indra: 'ಇಂದ್ರ', 'Surya Dev': 'ಸೂರ್ಯ ದೇವ', Shiva: 'ಶಿವ', Vishnu: 'ವಿಷ್ಣು',
    Hanuman: 'ಹನುಮಂತ', Brihaspati: 'ಬೃಹಸ್ಪತಿ', Lakshmi: 'ಲಕ್ಷ್ಮೀ', 'Shani Dev': 'ಶನಿ ದೇವ',
    Agni: 'ಅಗ್ನಿ', Prajapati: 'ಪ್ರಜಾಪತಿ', Soma: 'ಸೋಮ', Rudra: 'ರುದ್ರ'
  },
  hi: {
    Indra: 'इंद्र', 'Surya Dev': 'सूर्य देव', Shiva: 'शिव जी', Vishnu: 'विष्णु जी',
    Hanuman: 'हनुमान जी', Brihaspati: 'बृहस्पति', Lakshmi: 'महालक्ष्मी', 'Shani Dev': 'शनि देव',
    Agni: 'अग्नि देव', Prajapati: 'प्रजापति', Soma: 'चंद्र देव', Rudra: 'रुद्र'
  }
};

// Tithi meanings / significance (deity + nature of the day)
const TITHI_MEANING = {
  Prathama:    { deity: 'Agni',       meaning: 'New beginnings, auspicious for starting ventures' },
  Dwitiya:     { deity: 'Brahma',     meaning: 'Creative work, building foundations' },
  Tritiya:     { deity: 'Gauri',      meaning: 'Favourable for travel and new undertakings' },
  Chaturthi:   { deity: 'Ganesha',    meaning: 'Remove obstacles; good for rituals' },
  Panchami:    { deity: 'Naga',       meaning: 'Learning, education, medicine' },
  Shashthi:    { deity: 'Kartikeya',  meaning: 'Victory, valour, auspicious for contests' },
  Saptami:     { deity: 'Surya',      meaning: 'Energy, authority, good for travel' },
  Ashtami:     { deity: 'Shiva',      meaning: 'Mixed results; good for courage-based tasks' },
  Navami:      { deity: 'Durga',      meaning: 'Powerful energy; avoid new beginnings' },
  Dashami:     { deity: 'Vishnu',     meaning: 'Auspicious for religious acts and ceremonies' },
  Ekadashi:    { deity: 'Vishnu',     meaning: 'Fasting, devotion; highly auspicious' },
  Dwadashi:    { deity: 'Vishnu',     meaning: 'Charity, religious activity, end of fasting' },
  Trayodashi:  { deity: 'Kamadeva',   meaning: 'Love, relationships; good for celebrations' },
  Chaturdashi: { deity: 'Shiva/Kali', meaning: 'Powerful; best for tantric and spiritual work' },
  Purnima:     { deity: 'Chandra',    meaning: 'Full Moon — peak energy, highly auspicious' },
  Amavasya:    { deity: 'Pitrs',      meaning: 'New Moon — ancestor reverence, avoid ceremonies' },
};

// Localized Tithi meanings
const TITHI_MEANING_DICT = {
  ta: {
    Prathama:    'புதிய தொடக்கங்களுக்கு உகந்தது',
    Dwitiya:     'படைப்பு பணிகள், அடிப்படை அமைக்க சிறந்தது',
    Tritiya:     'பயணம் மற்றும் புதிய முயற்சிகளுக்கு சாதகம்',
    Chaturthi:   'தடைகளை நீக்க; சடங்குகளுக்கு நல்லது',
    Panchami:    'கல்வி, மருத்துவம், கற்றல் பணிகளுக்கு உகந்தது',
    Shashthi:    'வெற்றி, வீரம்; போட்டிகளுக்கு சாதகம்',
    Saptami:     'ஆற்றல், அதிகாரம்; பயணத்திற்கு நன்று',
    Ashtami:     'கலப்பு பலன்கள்; துணிச்சலான செயல்களுக்கு நல்லது',
    Navami:      'சக்திவாய்ந்த நாள்; புதிய தொடக்கங்களை தவிர்க்கவும்',
    Dashami:     'சடங்குகள் மற்றும் மத காரியங்களுக்கு சுபமானது',
    Ekadashi:    'விரதம், பக்தி; மிகவும் மங்கலகரமான நாள்',
    Dwadashi:    'தர்மம், மத செயல்கள்; விரத முடிவு',
    Trayodashi:  'காதல், உறவுகள்; கொண்டாட்டங்களுக்கு நல்லது',
    Chaturdashi: 'சக்திவாய்ந்த நாள்; ஆன்மீக பணிகளுக்கு சிறந்தது',
    Purnima:     'பௌர்ணமி — உச்ச சக்தி, மிகவும் மங்கலகரமானது',
    Amavasya:    'அமாவாசை — மூதாதையர் வழிபாடு; சடங்குகளை தவிர்க்கவும்',
  },
  hi: {
    Prathama:    'नई शुरुआत के लिए अनुकूल',
    Dwitiya:     'रचनात्मक कार्य, नींव रखने के लिए उत्तम',
    Tritiya:     'यात्रा और नए उद्यमों के लिए शुभ',
    Chaturthi:   'बाधा निवारण; धार्मिक कार्यों के लिए उत्तम',
    Panchami:    'शिक्षा, चिकित्सा, अध्ययन के लिए अनुकूल',
    Shashthi:    'विजय, पराक्रम; प्रतियोगिता के लिए शुभ',
    Saptami:     'ऊर्जा, अधिकार; यात्रा के लिए अनुकूल',
    Ashtami:     'मिश्रित फल; साहसिक कार्यों के लिए उत्तम',
    Navami:      'शक्तिशाली दिन; नई शुरुआत से बचें',
    Dashami:     'धार्मिक कार्यों और समारोहों के लिए शुभ',
    Ekadashi:    'व्रत, भक्ति; अत्यंत शुभ दिन',
    Dwadashi:    'दान-पुण्य, धार्मिक कार्य; व्रत समाप्ति',
    Trayodashi:  'प्रेम, संबंध; उत्सवों के लिए अनुकूल',
    Chaturdashi: 'शक्तिशाली; आध्यात्मिक कार्यों के लिए श्रेष्ठ',
    Purnima:     'पूर्णिमा — उच्च ऊर्जा, अत्यंत शुभ',
    Amavasya:    'अमावस्या — पितृ तर्पण; समारोह से बचें',
  },
};

const TITHI_DICT = {
  ta: {
    Prathama: 'பிரதமை', Pratipada: 'பிரதமை', Dwitiya: 'துவிதியை', Tritiya: 'திருதியை', Chaturthi: 'சதுர்த்தி',
    Panchami: 'பஞ்சமி', Shashti: 'சஷ்டி', Saptami: 'சப்தமி', Ashtami: 'அஷ்டமி',
    Navami: 'நவமி', Dashami: 'தசமி', Ekadashi: 'ஏகாதசி', Dvadashi: 'துவாதசி',
    Trayodashi: 'திரயோதசி', Chaturdashi: 'சதுர்த்தசி', Purnima: 'பௌர்ணமி', Pournami: 'பௌர்ணமி', Amavasya: 'அமாவாசை', Amavasai: 'அமாவாசை'
  },
  kn: {
    Prathama: 'ಪಾಡ್ಯ (ಪ್ರಥಮಾ)', Pratipada: 'ಪಾಡ್ಯ (ಪ್ರಥಮಾ)', Dwitiya: 'ಬಿದಿಗೆ (ದ್ವಿತೀಯಾ)', Tritiya: 'ತದಿಗೆ (ತೃತೀಯಾ)', Chaturthi: 'ಚೌತಿ (ಚತುರ್ಥಿ)',
    Panchami: 'ಪಂಚಮಿ', Shashti: 'ಷಷ್ಠಿ', Saptami: 'ಸಪ್ತಮಿ', Ashtami: 'ಅಷ್ಟಮಿ',
    Navami: 'ನವಮಿ', Dashami: 'ದಶಮಿ', Ekadashi: 'ಏಕಾದಶಿ', Dvadashi: 'ದ್ವಾದಶಿ',
    Trayodashi: 'ತ್ರಯೋದಶಿ', Chaturdashi: 'ಚತುರ್ದಶಿ', Purnima: 'ಹುಣ್ಣಿಮೆ (ಪೂರ್ಣಿಮಾ)', Pournami: 'ಹುಣ್ಣಿಮೆ (ಪೂರ್ಣಿಮಾ)', Amavasya: 'ಅಮಾವಾಸ್ಯೆ', Amavasai: 'ಅಮಾವಾಸ್ಯೆ'
  },
  hi: {
    Prathama: 'प्रतिपदा', Pratipada: 'प्रतिपदा', Dwitiya: 'द्वितीया', Tritiya: 'तृतीया', Chaturthi: 'चतुर्थी',
    Panchami: 'पंचमी', Shashti: 'षष्ठी', Saptami: 'सप्तमी', Ashtami: 'अष्टमी',
    Navami: 'नवमी', Dashami: 'दशमी', Ekadashi: 'एकादशी', Dvadashi: 'द्वादशी',
    Trayodashi: 'त्रयोदशी', Chaturdashi: 'चतुर्दशी', Purnima: 'पूर्णिमा', Pournami: 'पूर्णिमा', Amavasya: 'अमावस्या', Amavasai: 'अमावस्या'
  }
};

const NAKSHATRA_DICT = {
  ta: {
    Ashwini: 'அசுவினி', Bharani: 'பரணி', Krittika: 'கார்த்திகை', Rohini: 'ரோகிணி',
    Mrigashira: 'மிருகசீரிஷம்', Ardra: 'திருவாதிரை', Punarvasu: 'புனர்பூசம்', Pushya: 'பூசம்',
    Ashlesha: 'ஆயில்யம்', Magha: 'மகம்', 'Purva Phalguni': 'பூரம்', 'Uttara Phalguni': 'உத்திரம்',
    Hasta: 'அஸ்தம்', Chitra: 'சித்திரை', Swati: 'சுவாதி', Vishakha: 'விசாகம்',
    Anuradha: 'அனுஷம்', Jyeshtha: 'கேட்டை', Mula: 'மூலம்', 'Purva Ashadha': 'பூராடம்',
    'Uttara Ashadha': 'உத்திராடம்', Shravana: 'திருவோணம்', Dhanishta: 'அவிட்டம்',
    Shatabhisha: 'சதயம்', 'Purva Bhadrapada': 'பூரட்டாதி', 'Uttara Bhadrapada': 'உத்திரட்டாதி', Revati: 'ரேவதி'
  },
  kn: {
    Ashwini: 'ಅಶ್ವಿನಿ', Bharani: 'ಭರಣಿ', Krittika: 'ಕೃತ್ತಿಕಾ', Rohini: 'ರೋಹಿಣಿ',
    Mrigashira: 'ಮೃಗಶಿರ', Ardra: 'ಆರ್ದ್ರ', Punarvasu: 'ಪುನರ್ವಸು', Pushya: 'ಪುಷ್ಯ',
    Ashlesha: 'ಆಶ್ಲೇಷ', Magha: 'ಮಘ', 'Purva Phalguni': 'ಪುಬ್ಬಾ (ಪೂರ್ವ ಫಲ್ಗುಣಿ)', 'Uttara Phalguni': 'ಉತ್ತರ ಫಲ್ಗುಣಿ',
    Hasta: 'ಹಸ್ತ', Chitra: 'ಚಿತ್ತಾ', Swati: 'ಸ್ವಾತಿ', Vishakha: 'ವಿಶಾಖಾ',
    Anuradha: 'ಅನುರಾಧಾ', Jyeshtha: 'ಜ್ಯೇಷ್ಠಾ', Mula: 'ಮೂಲ', 'Purva Ashadha': 'ಪೂರ್ವಾಷಾಢ',
    'Uttara Ashadha': 'ಉತ್ತರಾಷಾಢ', Shravana: 'ಶ್ರವಣ', Dhanishta: 'ಧನಿಷ್ಠಾ',
    Shatabhisha: 'ಶತಭಿಷ', 'Purva Bhadrapada': 'ಪೂರ್ವಭಾದ್ರಪದ', 'Uttara Bhadrapada': 'ಉತ್ತರಭಾದ್ರಪದ', Revati: 'ರೇವತಿ'
  },
  hi: {
    Ashwini: 'अश्विनी', Bharani: 'भरणी', Krittika: 'कृत्तिका', Rohini: 'रोहिणी',
    Mrigashira: 'मृगशिरा', Ardra: 'आर्द्रा', Punarvasu: 'पुनर्वसु', Pushya: 'पुष्य',
    Ashlesha: 'आश्लेषा', Magha: 'मघा', 'Purva Phalguni': 'पूर्वाफाल्गुनी', 'Uttara Phalguni': 'उत्तराफाल्गुनी',
    Hasta: 'हस्त', Chitra: 'चित्रा', Swati: 'स्वाति', Vishakha: 'विशाखा',
    Anuradha: 'अनुराधा', Jyeshtha: 'ज्येष्ठा', Mula: 'मूल', 'Purva Ashadha': 'पूर्वाषाढ़ा',
    'Uttara Ashadha': 'उत्तराषाढ़ा', Shravana: 'श्रवण', Dhanishta: 'धनिष्ठा',
    Shatabhisha: 'शतभिषा', 'Purva Bhadrapada': 'पूर्वभाद्रपद', 'Uttara Bhadrapada': 'उत्तरभाद्रपद', Revati: 'रेवती'
  }
};

const YOGA_DICT = {
  ta: {
    Vishkambha: 'விஸ்கம்பம்', Priti: 'ப்ரீதி', Ayushman: 'ஆயுஷ்மான்', Saubhagya: 'சௌபாக்கியம்',
    Shobhana: 'சோபனம்', Atiganda: 'அதிகண்டம்', Sukarma: 'சுகர்மம்', Dhriti: 'திருதி',
    Shula: 'சூலம்', Ganda: 'கண்டம்', Vriddhi: 'விருத்தி', Dhruva: 'துருவம்',
    Vyaghata: 'வியாகாதம்', Harshana: 'ஹர்ஷணம்', Vajra: 'வஜ்ரம்', Siddhi: 'சித்தி',
    Vyatipata: 'வியதிபாதம்', Variyan: 'வரியான்', Parigha: 'பரிகம்', Shiva: 'சிவம்',
    Siddha: 'சித்தம்', Sadhya: 'சாத்தியம்', Shubha: 'சுபம்', Shukla: 'சுக்லம்',
    Brahma: 'பிரம்மம்', Indra: 'இந்திரன்', Vaidhriti: 'வைதிருதி'
  },
  kn: {
    Vishkambha: 'ವಿಷ್ಕಂಭ', Priti: 'ಪ್ರೀತಿ', Ayushman: 'ಆಯುಷ್ಮಾನ್', Saubhagya: 'ಸೌಭಾಗ್ಯ',
    Shobhana: 'ಶೋಭನ', Atiganda: 'ಅತಿಗಂಡ', Sukarma: 'ಸುಕರ್ಮ', Dhriti: 'ಧೃತಿ',
    Shula: 'ಶೂಲ', Ganda: 'ಗಂಡ', Vriddhi: 'ವೃದ್ಧಿ', Dhruva: 'ಧ್ರುವ',
    Vyaghata: 'ವ್ಯಾಘಾತ', Harshana: 'ಹರ್ಷಣ', Vajra: 'ವಜ್ರ', Siddhi: 'ಸಿದ್ಧಿ',
    Vyatipata: 'ವ್ಯತೀಪಾತ', Variyan: 'ವರೀಯಾನ್', Parigha: 'ಪರಿಘ', Shiva: 'ಶಿವ',
    Siddha: 'ಸಿದ್ಧ', Sadhya: 'ಸಾಧ್ಯ', Shubha: 'ಶುಭ', Shukla: 'ಶುಕ್ಲ',
    Brahma: 'ಬ್ರಹ್ಮ', Indra: 'ಐಂದ್ರ', Vaidhriti: 'ವೈಧೃತಿ'
  },
  hi: {
    Vishkambha: 'विष्कम्भ', Priti: 'प्रीति', Ayushman: 'आयुष्मान', Saubhagya: 'सौभाग्य',
    Shobhana: 'शोभन', Atiganda: 'अतिगंड', Sukarma: 'सुकर्मा', Dhriti: 'धृति',
    Shula: 'शूल', Ganda: 'गंड', Vriddhi: 'वृद्धि', Dhruva: 'ध्रुव',
    Vyaghata: 'व्याघात', Harshana: 'हर्षण', Vajra: 'वज्र', Siddhi: 'सिद्धि',
    Vyatipata: 'व्यतीपात', Variyan: 'वरीयान', Parigha: 'परिघ', Shiva: 'शिव',
    Siddha: 'सिद्ध', Sadhya: 'साध्य', Shubha: 'शुभ', Shukla: 'शुक्ल',
    Brahma: 'ब्रह्म', Indra: 'ऐन्द्र', Vaidhriti: 'वैधृति'
  }
};

const KARANA_DICT = {
  ta: {
    Bava: 'பவம்', Balava: 'பாலவம்', Kaulava: 'கௌலவம்', Taitila: 'தைதுலை',
    Gara: 'கரசை', Vanija: 'வனசை', Vishti: 'பத்திரை (விஷ்டி)', Shakuni: 'சகுனி',
    Chatushpada: 'சதுஷ்பாதம்', Naga: 'நாகவம்', Kintughna: 'கிம்துக்கினம்'
  },
  kn: {
    Bava: 'ಬವ', Balava: 'ಬಾಲವ', Kaulava: 'ಕೌಲವ', Taitila: 'ತೈತಿಲ',
    Gara: 'ಗರಜ', Vanija: 'ವಣಿಜ', Vishti: 'ವಿಷ್ಟಿ (ಭದ್ರಾ)', Shakuni: 'ಶಕುನಿ',
    Chatushpada: 'ಚತುಷ್ಪಾದ', Naga: 'ನಾಗವಂತ', Kintughna: 'ಕಿಂಸ್ತುಘ್ನ'
  },
  hi: {
    Bava: 'बव', Balava: 'बालव', Kaulava: 'कौलव', Taitila: 'तैतिल',
    Gara: 'गर', Vanija: 'वणिज', Vishti: 'विष्टि (भद्रा)', Shakuni: 'शकुनि',
    Chatushpada: 'चतुष्पाद', Naga: 'नाग', Kintughna: 'किंस्तुघ्न'
  }
};

const AYANA_DICT = {
  ta: { Dakshinayana: 'தட்சிணாயனம்', Uttarayana: 'உத்தராயணம்' },
  kn: { Dakshinayana: 'ದಕ್ಷಿಣಾಯಣ', Uttarayana: 'ಉತ್ತರಾಯಣ' },
  hi: { Dakshinayana: 'दक्षिणायन', Uttarayana: 'उत्तरायण' }
};

const RITU_DICT = {
  ta: {
    'Sharad (Autumn)': 'சரத் (இலையுதிர் காலம்)',
    'Hemant (Pre-winter)': 'ஹேமந்தம் (முன்பனிக் காலம்)',
    'Hemanta (Pre-Winter)': 'ஹேமந்தம் (முன்பனிக் காலம்)',
    'Shishir (Winter)': 'சிசிரம் (பின்பனிக் காலம்)',
    'Shishira (Winter)': 'சிசிரம் (பின்பனிக் காலம்)',
    'Vasant (Spring)': 'வசந்தம் (இளவேனிற்காலம்)',
    'Vasanta (Spring)': 'வசந்தம் (இளவேனிற்காலம்)',
    'Grishma (Summer)': 'கிரீஷ்மம் (முதுவேனிற்காலம்)',
    'Varsha (Monsoon)': 'வர்ஷம் (மழைக்காலம்)'
  },
  kn: {
    'Sharad (Autumn)': 'ಶರದ್ ಋತು',
    'Hemant (Pre-winter)': 'ಹೇಮಂತ ಋತು',
    'Hemanta (Pre-Winter)': 'ಹೇಮಂತ ಋತು',
    'Shishir (Winter)': 'ಶಿಶಿರ ಋತು',
    'Shishira (Winter)': 'ಶಿಶಿರ ಋತು',
    'Vasant (Spring)': 'ವಸಂತ ಋತು',
    'Vasanta (Spring)': 'ವಸಂತ ಋತು',
    'Grishma (Summer)': 'ಗ್ರೀಷ್ಮ ಋತು',
    'Varsha (Monsoon)': 'ವರ್ಷಾ ಋತು'
  },
  hi: {
    'Sharad (Autumn)': 'शरद ऋतु',
    'Hemant (Pre-winter)': 'हेमंत ऋतु',
    'Hemanta (Pre-Winter)': 'हेमंत ऋतु',
    'Shishir (Winter)': 'शिशिर ऋतु',
    'Shishira (Winter)': 'शिशिर ऋतु',
    'Vasant (Spring)': 'वसन्त ऋतु',
    'Vasanta (Spring)': 'वसन्त ऋतु',
    'Grishma (Summer)': 'ग्रीष्म ऋतु',
    'Varsha (Monsoon)': 'वर्षा ऋतु'
  },
  te: {
    'Sharad (Autumn)': 'శరదృతువు',
    'Hemant (Pre-winter)': 'హేమంత ఋతువు',
    'Hemanta (Pre-Winter)': 'హేమంత ఋతువు',
    'Shishir (Winter)': 'శిశిర ఋతువు',
    'Shishira (Winter)': 'శిశిర ఋతువు',
    'Vasant (Spring)': 'వసంత ఋతువు',
    'Vasanta (Spring)': 'వసంత ఋతువు',
    'Grishma (Summer)': 'గ్రీష్మ ఋతువు',
    'Varsha (Monsoon)': 'వర్ష ఋతువు'
  },
  bn: {
    'Sharad (Autumn)': 'শরৎ ঋতু',
    'Hemant (Pre-winter)': 'হেমন্ত ঋতু',
    'Hemanta (Pre-Winter)': 'হেমন্ত ঋতু',
    'Shishir (Winter)': 'শিশির ঋতু',
    'Shishira (Winter)': 'শিশির ঋতু',
    'Vasant (Spring)': 'বসন্ত ঋতু',
    'Vasanta (Spring)': 'বসন্ত ঋতু',
    'Grishma (Summer)': 'গ্রীষ্ম ঋতু',
    'Varsha (Monsoon)': 'বর্ষা ঋতু'
  }
};

const DEFAULT_LOCATION = {
  name: 'Chennai',
  state: 'Tamil Nadu',
  country: 'India',
  lat: 13.0827,
  lon: 80.2707,
  utcOffset: 5.5,
};

const QUICK_CITIES = [
  { name: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lon: 80.2707, utcOffset: 5.5 },
  { name: 'Salem', state: 'Tamil Nadu', country: 'India', lat: 11.6643, lon: 78.1460, utcOffset: 5.5 },
  { name: 'Coimbatore', state: 'Tamil Nadu', country: 'India', lat: 11.0168, lon: 76.9558, utcOffset: 5.5 },
  { name: 'Madurai', state: 'Tamil Nadu', country: 'India', lat: 9.9252, lon: 78.1198, utcOffset: 5.5 },
  { name: 'Hosur', state: 'Tamil Nadu', country: 'India', lat: 12.7409, lon: 77.8253, utcOffset: 5.5 },
  { name: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lon: 77.5946, utcOffset: 5.5 },
  { name: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.0760, lon: 72.8777, utcOffset: 5.5 },
  { name: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lon: 77.2090, utcOffset: 5.5 },
];

function getLocalIsoDate(dateObj = new Date()) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseTzOffset(tzStr) {
  if (typeof tzStr === 'number' && !Number.isNaN(tzStr)) return tzStr;
  const match = String(tzStr || '+05:30').match(/([+-]?)(\d{1,2})(?::(\d{2}))?/);
  if (!match) return 5.5;
  const sign = match[1] === '-' ? -1 : 1;
  const h = parseInt(match[2], 10) || 0;
  const m = parseInt(match[3] || '0', 10) || 0;
  return sign * (h + m / 60);
}

function buildHorizonWavePath() {
  let d = 'M 38 112';
  for (let x = 38; x < 956; x += 26) {
    const mid = x + 13;
    const end = Math.min(962, x + 26);
    d += ` Q ${mid} 105, ${end} 112`;
  }
  return d;
}

const HORIZON_WAVE_PATH = buildHorizonWavePath();

function getMoonCycleMeta(rawIndex = 18, isTa = false) {
  const idx = Math.max(1, Math.min(30, Number(rawIndex) || 18));
  const phaseFrac = ((idx - 0.5) % 30) / 30;
  const illumPct = Math.round(((1 - Math.cos(phaseFrac * 2 * Math.PI)) / 2) * 100);
  const isWaxing = idx <= 15;

  let nameEn = 'Waning Gibbous';
  let nameTa = 'தேய்பிறை (பௌர்ணமி அடுத்து)';
  if (idx === 30) { nameEn = 'New Moon (Amavasya)'; nameTa = 'அமாவாசை'; }
  else if (idx === 15) { nameEn = 'Full Moon (Purnima)'; nameTa = 'பௌர்ணமி'; }
  else if (idx <= 6) { nameEn = 'Waxing Crescent'; nameTa = 'வளர்பிறை பிறைச்சந்திரன்'; }
  else if (idx <= 9) { nameEn = 'First Quarter'; nameTa = 'வளர்பிறை அஷ்டமி'; }
  else if (idx < 15) { nameEn = 'Waxing Gibbous'; nameTa = 'வளர்பிறை'; }
  else if (idx <= 21) { nameEn = 'Waning Gibbous'; nameTa = 'தேய்பிறை'; }
  else if (idx <= 24) { nameEn = 'Last Quarter'; nameTa = 'தேய்பிறை அஷ்டமி'; }
  else { nameEn = 'Waning Crescent'; nameTa = 'தேய்பிறை பிறைச்சந்திரன்'; }

  // SVG lit lunar disc path inside circle center=(18,18), radius=9
  const cosP = Math.cos(phaseFrac * 2 * Math.PI);
  const rx = Math.max(0.01, Math.abs(cosP) * 9);
  let litPath = '';
  if (idx === 30) {
    litPath = '';
  } else if (idx === 15) {
    litPath = 'M 18 9 A 9 9 0 1 1 18 27 A 9 9 0 1 1 18 9 Z';
  } else if (isWaxing) {
    const innerSweep = phaseFrac <= 0.25 ? 0 : 1;
    litPath = `M 18 9 A 9 9 0 0 1 18 27 A ${rx.toFixed(2)} 9 0 0 ${innerSweep} 18 9 Z`;
  } else {
    const innerSweep = phaseFrac <= 0.75 ? 1 : 0;
    litPath = `M 18 27 A 9 9 0 0 1 18 9 A ${rx.toFixed(2)} 9 0 0 ${innerSweep} 18 27 Z`;
  }

  return {
    illumPct,
    label: isTa ? `${nameTa} (${illumPct}%)` : `${nameEn} (${illumPct}%)`,
    litPath,
  };
}

export default function DailyPanchangam() {
  const { lang, t } = useLang();
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState(() => getLocalIsoDate());
  const [location, setLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('astrojit_panchang_location');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name && !/^\d+$/.test(String(parsed.name))) return parsed;
      }
      return DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });

  // Sync live GPS-detected location when App resolves it asynchronously
  useEffect(() => {
    const onLocUpdated = (e) => {
      const next = e?.detail;
      if (next && next.name && !/^\d+$/.test(String(next.name))) {
        setLocation(next);
      }
    };
    window.addEventListener('astrojit-panchang-location-updated', onLocUpdated);
    return () => window.removeEventListener('astrojit-panchang-location-updated', onLocUpdated);
  }, []);
  const [reckoning, setReckoning] = useState(() => {
    try {
      return localStorage.getItem('astrojit_panchang_reckoning') || 'thirukanitha';
    } catch {
      return 'thirukanitha';
    }
  });
  const [showCityPicker, setShowCityPicker] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [panchang, setPanchang] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAlertModal, setShowAlertModal] = useState(false);
  const [nowClock, setNowClock] = useState(() => new Date());
  const [isBellRinging, setIsBellRinging] = useState(false);
  const bellAudioCtxRef = useRef(null);
  const bellSwingTimerRef = useRef(null);
  const cityPickerRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNowClock(new Date()), 60000);
    return () => {
      clearInterval(timer);
      if (bellSwingTimerRef.current) clearTimeout(bellSwingTimerRef.current);
    };
  }, []);

  // Synthesize an authentic South Indian brass temple bell (Ghanta) sound cleanly via Web Audio API
  const playTempleBellSound = () => {
    setIsBellRinging(false);
    requestAnimationFrame(() => setIsBellRinging(true));
    if (bellSwingTimerRef.current) clearTimeout(bellSwingTimerRef.current);
    bellSwingTimerRef.current = setTimeout(() => setIsBellRinging(false), 1250);

    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!bellAudioCtxRef.current || bellAudioCtxRef.current.state === 'closed') {
        bellAudioCtxRef.current = new AudioCtx();
      }
      const ctx = bellAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.45, now);
      masterGain.connect(ctx.destination);

      // Inharmonic brass bell partials (frequency, initial gain, decay duration in sec)
      const partials = [
        { freq: 528, gain: 0.55, decay: 2.6 },
        { freq: 1056, gain: 0.32, decay: 2.1 },
        { freq: 1492, gain: 0.24, decay: 1.7 },
        { freq: 2116, gain: 0.16, decay: 1.3 },
        { freq: 2820, gain: 0.10, decay: 0.85 },
      ];

      partials.forEach(({ freq, gain, decay }) => {
        const osc = ctx.createOscillator();
        const partialGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        partialGain.gain.setValueAtTime(0.0001, now);
        partialGain.gain.exponentialRampToValueAtTime(gain, now + 0.008);
        partialGain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
        osc.connect(partialGain);
        partialGain.connect(masterGain);
        osc.start(now);
        osc.stop(now + decay + 0.05);
      });
    } catch {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  };

  useEffect(() => {
    const handleOutside = (e) => {
      if (cityPickerRef.current && !cityPickerRef.current.contains(e.target)) {
        setShowCityPicker(false);
      }
    };
    if (showCityPicker) document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showCityPicker]);

  useEffect(() => {
    async function fetchPanchang() {
      setLoading(true);
      try {
        const raw = await API.getPanchangam(selectedDate, {
          lat: location.lat,
          lon: location.lon,
          utcOffset: location.utcOffset,
          city: location.name,
          reckoning
        });
        const data = {
          ...raw,
          vaar: raw?.vaar || raw?.weekday || { name: 'Wednesday', lord: 'Mercury', nature: '' },
          sunMoonTimes: raw?.sunMoonTimes || { sunrise: '06:16 AM', sunset: '05:50 PM', moonrise: '01:30 PM', moonset: '01:15 AM', sunriseDec: 6.26, sunsetDec: 17.83 },
          timings: raw?.timings || {
            abhijitMuhurat: '11:45 AM - 12:35 PM',
            brahmaMuhurat: '04:45 AM - 05:35 AM',
            amritKalam: '08:30 AM - 10:00 AM',
            rahuKalam: raw?.rahuKalam || '12:00 PM - 01:30 PM',
            yamagandam: raw?.yamagandam || '07:30 AM - 09:00 AM',
            gulikaKalam: raw?.gulikaKalam || '10:30 AM - 12:00 PM',
            durMuhurtham: raw?.durMuhurtham || '',
            varjyam: raw?.varjyam || ''
          },
          astronomicalData: raw?.astronomicalData || {
            vikramSamvat: '2083',
            shakaSamvat: '1948',
            ayana: 'Dakshinayana',
            ritu: 'Sharad (Autumn)'
          }
        };
        setPanchang(data);
      } catch (err) {
        console.error('Failed to load panchangam:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPanchang();
  }, [selectedDate, location, reckoning]);

  const handleSelectCity = (cityObj) => {
    const nextLoc = {
      name: cityObj.name,
      state: cityObj.state || '',
      country: cityObj.country || 'India',
      lat: parseCoordinateToDec(cityObj.latDec ?? cityObj.lat, 13.0827),
      lon: parseCoordinateToDec(cityObj.lonDec ?? cityObj.lon, 80.2707),
      utcOffset: cityObj.utcOffset != null ? cityObj.utcOffset : parseTzOffset(cityObj.tz),
    };
    setLocation(nextLoc);
    try {
      localStorage.setItem('astrojit_panchang_location', JSON.stringify(nextLoc));
      localStorage.setItem('astrojit_panchang_location_manual', '1');
    } catch {}
    setShowCityPicker(false);
    setCityQuery('');
  };

  const toggleReckoning = () => {
    const next = reckoning === 'thirukanitha' ? 'vakya' : 'thirukanitha';
    setReckoning(next);
    try { localStorage.setItem('astrojit_panchang_reckoning', next); } catch {}
  };

  const [remoteCityHits, setRemoteCityHits] = useState([]);

  useEffect(() => {
    const q = cityQuery.trim();
    if (!showCityPicker || q.length < 2) {
      setRemoteCityHits([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      API.searchGlobalCities(q, 24, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted && Array.isArray(res?.cities)) {
            setRemoteCityHits(res.cities);
          }
        })
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cityQuery, showCityPicker]);

  const citySuggestions = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    if (!q) return QUICK_CITIES;
    const matches = [];
    const seen = new Set();
    const pushUnique = (item) => {
      const key = `${String(item.name || '').toLowerCase()}|${String(item.state || '').toLowerCase()}|${String(item.country || '').toLowerCase()}`;
      if (seen.has(key)) return;
      seen.add(key);
      matches.push(item);
    };
    for (const [country, states] of Object.entries(GEO_DATA || {})) {
      for (const [stateName, cities] of Object.entries(states || {})) {
        for (const c of cities) {
          const nameLow = c.name.toLowerCase();
          if (nameLow.startsWith(q) || nameLow.includes(q)) {
            pushUnique({ ...c, state: stateName, country });
            if (matches.length >= 24) break;
          }
        }
        if (matches.length >= 24) break;
      }
      if (matches.length >= 24) break;
    }
    for (const rc of remoteCityHits) {
      pushUnique(rc);
      if (matches.length >= 30) break;
    }
    return matches;
  }, [cityQuery, remoteCityHits]);

  const changeDateBy = (days) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const next = new Date(y, m - 1, d + days);
    setSelectedDate(getLocalIsoDate(next));
  };

  const setToday = () => {
    setSelectedDate(getLocalIsoDate());
  };

  // Localized date parts for Celestial Hero Card
  const heroDateInfo = useMemo(() => {
    const todayStr = getLocalIsoDate(nowClock);
    const tomorrowStr = getLocalIsoDate(new Date(nowClock.getFullYear(), nowClock.getMonth(), nowClock.getDate() + 1));
    const yesterdayStr = getLocalIsoDate(new Date(nowClock.getFullYear(), nowClock.getMonth(), nowClock.getDate() - 1));
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dObj = new Date(y, m - 1, d);
    const localeMap = { ta: 'ta-IN', kn: 'kn-IN', hi: 'hi-IN', te: 'te-IN', bn: 'bn-IN', en: 'en-GB' };
    const loc = localeMap[lang] || 'en-GB';

    const weekdayLabel = dObj.toLocaleDateString(loc, { weekday: 'long' });
    const weekdayEn = dObj.toLocaleDateString('en-US', { weekday: 'long' });
    const monthLabel = dObj.toLocaleDateString(loc, { month: 'long' });

    let relLabel = '';
    if (selectedDate === todayStr) {
      relLabel = lang === 'ta' ? 'இன்று' : lang === 'kn' ? 'ಇಂದು' : lang === 'hi' ? 'आज' : 'Today';
    } else if (selectedDate === tomorrowStr) {
      relLabel = lang === 'ta' ? 'நாளை' : lang === 'kn' ? 'ನಾಳೆ' : lang === 'hi' ? 'कल' : 'Tomorrow';
    } else if (selectedDate === yesterdayStr) {
      relLabel = lang === 'ta' ? 'நேற்று' : lang === 'kn' ? 'ನಿನ್ನೆ' : lang === 'hi' ? 'कल' : 'Yesterday';
    } else {
      relLabel = lang === 'ta' ? 'தேர்ந்தெடுத்த நாள்' : 'Selected Date';
    }

    return {
      isToday: selectedDate === todayStr,
      relLabel,
      weekdayLabel,
      weekdayEn,
      dayNum: d,
      monthLabel,
      yearNum: y,
    };
  }, [selectedDate, lang, nowClock]);

  // Live 3-phase Sky (Bright Day -> Evening Twilight -> Dark Night) & Solar/Lunar Arc along M 50 98 Q 500 -70 950 98
  const solarArcState = useMemo(() => {
    const sr = panchang?.sunMoonTimes?.sunriseDec ?? 6.26;
    const ss = panchang?.sunMoonTimes?.sunsetDec ?? 17.83;
    const cityMs = nowClock.getTime() + (location.utcOffset ?? 5.5) * 3600000;
    const cityDate = new Date(cityMs);
    const cityHours = cityDate.getUTCHours() + cityDate.getUTCMinutes() / 60;

    let tPos = 0.5;
    let isDaytime = true;
    let skyPhase = 'day'; // 'day' | 'evening' | 'night'

    if (heroDateInfo.isToday) {
      if (cityHours >= sr && cityHours <= ss) {
        isDaytime = true;
        tPos = Math.max(0.02, Math.min(0.98, (cityHours - sr) / Math.max(1, ss - sr)));
        if (cityHours >= ss - 1.25 || cityHours <= sr + 0.45) {
          skyPhase = 'evening';
        } else {
          skyPhase = 'day';
        }
      } else {
        isDaytime = false;
        const nightSpan = Math.max(1, (24 - ss) + sr);
        const elapsedNight = cityHours > ss ? (cityHours - ss) : ((24 - ss) + cityHours);
        tPos = Math.max(0.02, Math.min(0.98, elapsedNight / nightSpan));
        if ((cityHours > ss && cityHours <= ss + 0.75) || (cityHours < sr && cityHours >= sr - 0.5)) {
          skyPhase = 'evening';
        } else {
          skyPhase = 'night';
        }
      }
    }

    // Quadratic Bezier: P0=(50,98), P1=(500,-70), P2=(950,98)
    const oneMinus = 1 - tPos;
    const ySvg = oneMinus * oneMinus * 98 + 2 * oneMinus * tPos * (-70) + tPos * tPos * 98;
    const leftPct = 5 + 90 * tPos;
    const topPct = (ySvg / 120) * 100;
    const pctDone = Math.round(tPos * 100);

    return { leftPct, topPct, isDaytime, skyPhase, pctDone };
  }, [panchang, nowClock, location.utcOffset, heroDateInfo.isToday]);

  const moonCycle = useMemo(
    () => getMoonCycleMeta(panchang?.tithi?.rawIndex, lang === 'ta'),
    [panchang?.tithi?.rawIndex, lang]
  );

  // Helper translations for Panchang Angas
  const getVaaraDetails = () => {
    if (!panchang?.vaar) return { name: '', lord: '', nature: '' };
    if (lang === 'en') return panchang.vaar;
    const weekdayIdx = new Date(selectedDate + 'T12:00:00').getDay();
    const localizedName = VAARA_NAMES[lang]?.[weekdayIdx] || panchang.vaar.name;
    const localizedLord = PLANET_NAMES[lang]?.[panchang.vaar.lord] || panchang.vaar.lord;
    const localizedNature = VAARA_NATURES[lang]?.[weekdayIdx] || panchang.vaar.nature;
    return {
      name: localizedName,
      lord: localizedLord,
      nature: localizedNature
    };
  };

  const getTithiDetails = () => {
    if (!panchang?.tithi) return { name: '', paksha: '', progress: '', meaning: '', deity: '', number: '' };
    // Extract clean tithi name (without paksha suffix like "(Shukla)")
    const rawName = panchang.tithi.name || '';
    const cleanName = rawName.replace(/\s*\(.*\)/, '').trim(); // e.g. "Dwadashi"
    const tithiNumber = panchang.tithi.index || '';

    // Localized name
    const localizedName = (lang !== 'en' && TITHI_DICT[lang]?.[cleanName]) || cleanName;

    // Localized paksha
    const isShukla = (panchang.tithi.paksha || '').toLowerCase().includes('shukla');
    const localizedPaksha = lang === 'ta'
      ? (isShukla ? 'சுக்ல பட்சம் (வளர்பிறை)' : 'கிருஷ்ண பட்சம் (தேய்பிறை)')
      : lang === 'kn'
      ? (isShukla ? 'ಶುಕ್ಲ ಪಕ್ಷ (ಬೆಳದಿಂಗಳು)' : 'ಕೃಷ್ಣ ಪಕ್ಷ (ಕತ್ತಲ ತಿಂಗಳು)')
      : lang === 'hi'
      ? (isShukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष')
      : (panchang.tithi.paksha || '');

    // Meaning & deity
    const meaningObj = TITHI_MEANING[cleanName] || {};
    const localizedMeaning = TITHI_MEANING_DICT[lang]?.[cleanName] || meaningObj.meaning || '';
    const deity = (lang !== 'en' && DEITY_NAMES[lang]?.[meaningObj.deity]) || meaningObj.deity || '';

    const progressStr = panchang.tithi.progress || '';
    const localizedProgress = lang === 'ta'
      ? progressStr.replace('elapsed', 'முடிந்தது')
      : lang === 'kn'
      ? progressStr.replace('elapsed', 'ಮುಗಿದಿದೆ')
      : lang === 'hi'
      ? progressStr.replace('elapsed', 'समाप्त')
      : progressStr;

    return {
      name: localizedName,
      paksha: localizedPaksha,
      progress: localizedProgress,
      meaning: localizedMeaning,
      deity,
      number: tithiNumber,
      startTime: panchang.tithi.startTime || '',
      endTime: panchang.tithi.endTime || '',
    };
  };

  const getNakshatraDetails = () => {
    if (!panchang?.nakshatra) return { name: '', lord: '', deity: '' };
    if (lang === 'en') return panchang.nakshatra;
    const cleanName = (panchang.nakshatra.name || '').trim();
    const localizedName = NAKSHATRA_DICT[lang]?.[cleanName] || cleanName;
    const localizedLord = PLANET_NAMES[lang]?.[panchang.nakshatra.lord] || panchang.nakshatra.lord;
    const localizedDeity = DEITY_NAMES[lang]?.[panchang.nakshatra.deity] || panchang.nakshatra.deity;
    return {
      name: localizedName,
      lord: localizedLord,
      deity: localizedDeity,
      startTime: panchang.nakshatra.startTime || '',
      endTime: panchang.nakshatra.endTime || '',
    };
  };

  const getYogaDetails = () => {
    if (!panchang?.yoga) return { name: '', nature: '' };
    if (lang === 'en') return { ...panchang.yoga, isAuspicious: panchang.yoga.nature === 'Auspicious' };
    const cleanName = (panchang.yoga.name || '').trim();
    const localizedName = YOGA_DICT[lang]?.[cleanName] || cleanName;
    const isAuspicious = panchang.yoga.nature === 'Auspicious';
    const localizedNature = lang === 'ta'
      ? (isAuspicious ? 'சுபம்' : 'அசுபம்')
      : lang === 'kn'
      ? (isAuspicious ? 'ಶುಭ' : 'ಅಶುಭ')
      : lang === 'hi'
      ? (isAuspicious ? 'शुभ' : 'अशुभ')
      : panchang.yoga.nature;
    return {
      name: localizedName,
      nature: localizedNature,
      isAuspicious,
      startTime: panchang.yoga.startTime || '',
      endTime: panchang.yoga.endTime || '',
    };
  };

  const getKaranaDetails = () => {
    if (!panchang?.karana) return { name: '', type: '' };
    if (lang === 'en') return panchang.karana;
    const cleanName = (panchang.karana.name || '').trim();
    const localizedName = KARANA_DICT[lang]?.[cleanName] || cleanName;
    const rawType = panchang.karana.type || '';
    let localizedType = rawType;
    if (lang === 'ta') {
      if (rawType.includes('Avoid')) localizedType = 'சுப காரியங்களைத் தவிர்க்கவும்';
      else if (rawType.includes('ceremonies')) localizedType = 'மங்கல நிகழ்வுகளுக்கு உகந்தது';
      else localizedType = 'சுப காரியங்களுக்கு உகந்தது';
    } else if (lang === 'kn') {
      if (rawType.includes('Avoid')) localizedType = 'ಶುಭ ಕಾರ್ಯಗಳನ್ನು ವರ್ಜಿಸಿ';
      else localizedType = 'ಶುಭ ಕಾರ್ಯಗಳಿಗೆ ಪ್ರಶಸ್ತ';
    } else if (lang === 'hi') {
      if (rawType.includes('Avoid')) localizedType = 'शुभ कार्य वर्जित हैं';
      else localizedType = 'शुभ कार्यों के लिए अनुकूल';
    }
    return {
      name: localizedName,
      type: localizedType,
      startTime: panchang.karana.startTime || '',
      endTime: panchang.karana.endTime || '',
    };
  };

  const getAyanaName = (ayana) => {
    if (!ayana) return '';
    return AYANA_DICT[lang]?.[ayana] || ayana;
  };

  const getRituName = (ritu) => {
    if (!ritu) return '';
    return RITU_DICT[lang]?.[ritu] || ritu;
  };

  const vaarData = getVaaraDetails();
  const tithiData = getTithiDetails();
  const nakshatraData = getNakshatraDetails();
  const yogaData = getYogaDetails();
  const karanaData = getKaranaDetails();

  // Current Graha Horai (ஹோரை கணிதம் - Reference table: 6 AM to 6 AM hourly slots)
  const [currentHour, setCurrentHour] = useState(() => new Date().getHours());
  useEffect(() => {
    const timer = setInterval(() => {
      const h = new Date().getHours();
      setCurrentHour((prev) => (prev !== h ? h : prev));
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const currentHora = useMemo(() => {
    // 7-planet Chaldean sequence matching reference table
    const HORA_CYCLE = [
      { key: 'Sun', ta: 'சூரியன்', taHora: 'சூரிய ஹோரை', en: 'Sun', auspicious: false, noteTa: 'அரசு / தந்தை வழி / அதிகாரப் பணிகள்', noteEn: 'Authority & leadership tasks; avoid new deals' },
      { key: 'Venus', ta: 'சுக்கிரன்', taHora: 'சுக்கிர ஹோரை', en: 'Venus', auspicious: true, noteTa: 'சுப காரியங்கள், ஆடை ஆபரணம், கலை, நிதி', noteEn: 'Auspicious for marriage, arts, luxury & finance' },
      { key: 'Mercury', ta: 'புதன்', taHora: 'புத ஹோரை', en: 'Mercury', auspicious: true, noteTa: 'கல்வி, வியாபாரம், எழுத்து, கணக்கு, பயணம்', noteEn: 'Auspicious for study, trade, writing & travel' },
      { key: 'Moon', ta: 'சந்திரன்', taHora: 'சந்திர ஹோரை', en: 'Moon', auspicious: true, noteTa: 'மன அமைதி, பயணம், புதிய முயற்சிகள், நீர் சார்ந்தவை', noteEn: 'Auspicious for travel, new starts & peace' },
      { key: 'Saturn', ta: 'சனி', taHora: 'சனி ஹோரை', en: 'Saturn', auspicious: false, noteTa: 'கவனமாக இருக்கவும்; கடின உழைப்பு, இரும்பு/நிலம்', noteEn: 'Caution for auspicious starts; good for steady labour' },
      { key: 'Jupiter', ta: 'குரு', taHora: 'குரு ஹோரை', en: 'Jupiter', auspicious: true, noteTa: 'அனைத்து சுப காரியங்கள், வழிபாடு, ஆலோசனை', noteEn: 'Highly auspicious for all good deeds & worship' },
      { key: 'Mars', ta: 'செவ்வாய்', taHora: 'செவ்வாய் ஹோரை', en: 'Mars', auspicious: false, noteTa: 'கவனமாக இருக்கவும்; தைரியம், சொத்து, மருத்துவம்', noteEn: 'Caution for calm talks; suited for bold action' },
    ];
    // Weekday 6–7 AM starting index in HORA_CYCLE: Sun(0)->0, Mon(1)->3, Tue(2)->6, Wed(3)->2, Thu(4)->5, Fri(5)->1, Sat(6)->4
    const WEEKDAY_START = [0, 3, 6, 2, 5, 1, 4];

    const parsedDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    const dow = Number.isNaN(parsedDate.getTime()) ? new Date().getDay() : parsedDate.getDay();
    const slotIdx = (currentHour - 6 + 24) % 24;
    const hora = HORA_CYCLE[(WEEKDAY_START[dow] + slotIdx) % 7];

    const fmtHour = (h) => {
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${h12}`;
    };
    const nextHour = (currentHour + 1) % 24;
    const amPmStart = currentHour >= 12 ? 'PM' : 'AM';
    const amPmEnd = nextHour >= 12 ? 'PM' : 'AM';
    const slotLabel = `${fmtHour(currentHour)}:00 ${amPmStart} – ${fmtHour(nextHour)}:00 ${amPmEnd}`;

    let periodTa = 'காலை';
    let periodEn = 'Morning';
    if (currentHour >= 6 && currentHour < 12) {
      periodTa = 'காலை'; periodEn = 'Morning';
    } else if (currentHour >= 12 && currentHour < 15) {
      periodTa = 'பகல்'; periodEn = 'Midday';
    } else if (currentHour >= 15 && currentHour < 18) {
      periodTa = 'பிற்பகல்'; periodEn = 'Afternoon';
    } else if (currentHour >= 18 && currentHour < 21) {
      periodTa = 'மாலை'; periodEn = 'Evening';
    } else if (currentHour >= 21 || currentHour < 3) {
      periodTa = 'இரவு'; periodEn = 'Night';
    } else {
      periodTa = 'பின்இரவு'; periodEn = 'Late Night';
    }

    const buildSlot = (i) => {
      const h24 = (6 + i) % 24;
      const n24 = (h24 + 1) % 24;
      const ap1 = h24 >= 12 ? 'PM' : 'AM';
      const ap2 = n24 >= 12 ? 'PM' : 'AM';
      const label = `${fmtHour(h24)}–${fmtHour(n24)} ${ap1 === ap2 ? ap1 : `${ap1}/${ap2}`}`;
      const item = HORA_CYCLE[(WEEKDAY_START[dow] + i) % 7];
      return { ...item, slotIdx: i, label, isCurrent: i === slotIdx };
    };

    const dayHoras = Array.from({ length: 12 }, (_, i) => buildSlot(i));
    const nightHoras = Array.from({ length: 12 }, (_, i) => buildSlot(i + 12));

    return { ...hora, slotLabel, periodTa, periodEn, dayHoras, nightHoras };
  }, [selectedDate, currentHour]);

  // Subha Neram (சுபஹோரைகள்) & Gowri Nalla Neram (கௌரி பஞ்சாங்கம்) - Page 151 Reference
  const [currentMinute, setCurrentMinute] = useState(() => new Date().getMinutes());
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentMinute(now.getMinutes());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const subhaNeram = useMemo(() => {
    const SUBHA_TABLE = [
      {
        dayTa: 'ஞாயிறு', dayEn: 'Sunday',
        morningTa: '7:30 – 10:00', morningEn: '7:30 AM – 10:00 AM',
        afternoonTa: '2:00 – 4:30', afternoonEn: '2:00 PM – 4:30 PM',
        nightTa: '9:00 – 12:00', nightEn: '9:00 PM – 12:00 AM',
        actTa: 'மருந்து உண்ண, மேலானோர் பேட்டி காண, பிரயாணம் செய்ய',
        actEn: 'Taking medicine, meeting elders/authorities, travelling',
      },
      {
        dayTa: 'திங்கள்', dayEn: 'Monday',
        morningTa: '6:00 – 7:00', morningEn: '6:00 AM – 7:00 AM',
        afternoonTa: '12:00 – 2:00', afternoonEn: '12:00 PM – 2:00 PM',
        nightTa: '6:00 – 9:00, 10:00 – 11:00', nightEn: '6:00 PM – 9:00 PM, 10:00 PM – 11:00 PM',
        actTa: 'புதுநகை வாங்க, ஆடை உடுத்த, புதுக்கடை திறக்க',
        actEn: 'Buying new jewelry, wearing new clothes, opening new shop',
      },
      {
        dayTa: 'செவ்வாய்', dayEn: 'Tuesday',
        morningTa: '10:30 – 11:00', morningEn: '10:30 AM – 11:00 AM',
        afternoonTa: '12:00 – 1:00, 4:30 – 6:00', afternoonEn: '12:00 PM – 1:00 PM, 4:30 PM – 6:00 PM',
        nightTa: '7:00 – 8:00, 10:00 – 12:00', nightEn: '7:00 PM – 8:00 PM, 10:00 PM – 12:00 AM',
        actTa: 'ஆபரேஷன் சிகிச்சை செய்ய, ஆயுதஞ் செய்ய, யந்திரம் தயாரிக்க',
        actEn: 'Medical/surgical treatment, making tools, preparing yantras',
      },
      {
        dayTa: 'புதன்', dayEn: 'Wednesday',
        morningTa: '9:00 – 10:00', morningEn: '9:00 AM – 10:00 AM',
        afternoonTa: '1:30 – 3:00, 4:00 – 5:00', afternoonEn: '1:30 PM – 3:00 PM, 4:00 PM – 5:00 PM',
        nightTa: '7:00 – 10:00, 11:00 – 12:00', nightEn: '7:00 PM – 10:00 PM, 11:00 PM – 12:00 AM',
        actTa: 'கலை பயில, கணிதாரம்பம் செய்ய, பொன் உருக்க, வியாபாரம் செய்ய',
        actEn: 'Learning arts, starting accounts/math, melting gold, trade & business',
      },
      {
        dayTa: 'வியாழன்', dayEn: 'Thursday',
        morningTa: '9:00 – 10:30', morningEn: '9:00 AM – 10:30 AM',
        afternoonTa: '1:00 – 1:30, 4:30 – 6:00', afternoonEn: '1:00 PM – 1:30 PM, 4:30 PM – 6:00 PM',
        nightTa: '6:00 – 7:00, 8:00 – 9:00', nightEn: '6:00 PM – 7:00 PM, 8:00 PM – 9:00 PM',
        actTa: 'மேலோர் கண் காண, கடன் தீர்க்க, புதுவஸ்திரம் வாங்க',
        actEn: 'Meeting elders/authorities, clearing debts, buying new clothes',
      },
      {
        dayTa: 'வெள்ளி', dayEn: 'Friday',
        morningTa: '6:00 – 9:00', morningEn: '6:00 AM – 9:00 AM',
        afternoonTa: '1:00 – 1:30, 5:00 – 6:00', afternoonEn: '1:00 PM – 1:30 PM, 5:00 PM – 6:00 PM',
        nightTa: '8:00 – 9:00, 10:30 – 11:00', nightEn: '8:00 PM – 9:00 PM, 10:30 PM – 11:00 PM',
        actTa: 'ஆபரணம் அணிய, தொழில் தொடங்க, சுபம் பேச',
        actEn: 'Wearing jewelry, starting business/work, auspicious talks',
      },
      {
        dayTa: 'சனி', dayEn: 'Saturday',
        morningTa: '7:00 – 7:30, 10:30 – 12:00', morningEn: '7:00 AM – 7:30 AM, 10:30 AM – 12:00 PM',
        afternoonTa: '12:00 – 1:00, 5:00 – 6:00', afternoonEn: '12:00 PM – 1:00 PM, 5:00 PM – 6:00 PM',
        nightTa: '6:00 – 7:30, 9:00 – 10:00', nightEn: '6:00 PM – 7:30 PM, 9:00 PM – 10:00 PM',
        actTa: 'ஆயுதம் பழக, யாத்திரை போக, வாடகை செய்ய',
        actEn: 'Practicing tools, going on pilgrimage/journey, renting/leasing',
      },
    ];
    const parsedDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    const dow = Number.isNaN(parsedDate.getTime()) ? new Date().getDay() : parsedDate.getDay();
    return SUBHA_TABLE[dow];
  }, [selectedDate]);

  const gowriNallaNeram = useMemo(() => {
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
    const DAY_SLOTS = [
      '6:00 – 7:30 AM', '7:30 – 9:00 AM', '9:00 – 10:30 AM', '10:30 – 12:00 PM',
      '12:00 – 1:30 PM', '1:30 – 3:00 PM', '3:00 – 4:30 PM', '4:30 – 6:00 PM',
    ];
    const NIGHT_SLOTS = [
      '6:00 – 7:30 PM', '7:30 – 9:00 PM', '9:00 – 10:30 PM', '10:30 – 12:00 AM',
      '12:00 – 1:30 AM', '1:30 – 3:00 AM', '3:00 – 4:30 AM', '4:30 – 6:00 AM',
    ];
    // Exact Gowri Panchangam table (Sunday=0 .. Saturday=6)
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

    const parsedDate = selectedDate ? new Date(`${selectedDate}T00:00:00`) : new Date();
    const dow = Number.isNaN(parsedDate.getTime()) ? new Date().getDay() : parsedDate.getDay();

    const dayList = GOWRI_DAY[dow].map((k, idx) => ({ time: DAY_SLOTS[idx], ...GOWRI_META[k] }));
    const nightList = GOWRI_NIGHT[dow].map((k, idx) => ({ time: NIGHT_SLOTS[idx], ...GOWRI_META[k] }));

    // Determine current 90-min slot index from 6:00 AM
    const totalMinsFrom6AM = ((currentHour * 60 + currentMinute) - 360 + 1440) % 1440;
    const gowriSlotIdx = Math.floor(totalMinsFrom6AM / 90); // 0..7 day, 8..15 night
    const isDay = gowriSlotIdx < 8;
    const current = isDay ? dayList[gowriSlotIdx] : nightList[gowriSlotIdx - 8];

    return {
      current,
      isDay,
      dayAuspicious: dayList.filter((s) => s.auspicious),
      nightAuspicious: nightList.filter((s) => s.auspicious),
    };
  }, [selectedDate, currentHour, currentMinute]);

  const [janmaNakIdx, setJanmaNakIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_janma_nak');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });
  const [janmaRasiIdx, setJanmaRasiIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_janma_rasi');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });

  const handleJanmaNakSelect = (val) => {
    const idx = Number(val);
    setJanmaNakIdx(idx);
    if (idx >= 0) {
      localStorage.setItem('astrojit_janma_nak', String(idx));
      const validRasis = NAK_TO_RASIS[idx] || [];
      if (validRasis.length === 1 || (validRasis.length > 1 && !validRasis.includes(janmaRasiIdx))) {
        setJanmaRasiIdx(validRasis[0]);
        localStorage.setItem('astrojit_janma_rasi', String(validRasis[0]));
      }
    } else {
      localStorage.removeItem('astrojit_janma_nak');
    }
  };

  const handleJanmaRasiSelect = (val) => {
    const idx = Number(val);
    setJanmaRasiIdx(idx);
    if (idx >= 0) {
      localStorage.setItem('astrojit_janma_rasi', String(idx));
      if (janmaNakIdx >= 0 && !(NAK_TO_RASIS[janmaNakIdx] || []).includes(idx)) {
        setJanmaNakIdx(-1);
        localStorage.removeItem('astrojit_janma_nak');
      }
    } else {
      localStorage.removeItem('astrojit_janma_rasi');
    }
  };

  // Live 60s tick so Moon Rasi, Nakshatra & Chandrashtamam auto-switch at exact transit minute (matching Daily Rasi Palan)
  const [liveTick, setLiveTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setLiveTick(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  const liveChandraData = useMemo(() => {
    try {
      return calculateDailyRasiPalan(selectedDate, {
        lat: location?.lat || 13.0827,
        lon: location?.lon || 80.2707,
        placeName: location?.name || 'Chennai',
      });
    } catch {
      return null;
    }
  }, [selectedDate, location?.lat, location?.lon, location?.name, liveTick]);

  const personalTaraChandra = useMemo(() => {
    if (!panchang) return null;
    const todayNakIdx = typeof liveChandraData?.moonNakIdx === 'number'
      ? liveChandraData.moonNakIdx
      : resolveNakshatraIndex(panchang?.nakshatra?.name || nakshatraData?.name);
    const todayMoonRasiIdx = typeof liveChandraData?.moonRasiIdx === 'number'
      ? liveChandraData.moonRasiIdx
      : (resolveRasiIndex(panchang?.rashi?.name || panchang?.moonSign?.name) >= 0
          ? resolveRasiIndex(panchang?.rashi?.name || panchang?.moonSign?.name)
          : (todayNakIdx >= 0 ? NAKSHATRA_LIST[todayNakIdx]?.rasiIdx ?? -1 : -1));

    const tara = janmaNakIdx >= 0 && todayNakIdx >= 0 ? computeTaraBalam(janmaNakIdx, todayNakIdx) : null;
    const chandra = janmaRasiIdx >= 0 && todayMoonRasiIdx >= 0 ? computeChandrabalam(janmaRasiIdx, todayMoonRasiIdx) : null;
    return { tara, chandra, todayNakIdx, todayMoonRasiIdx };
  }, [panchang, nakshatraData, janmaNakIdx, janmaRasiIdx, liveChandraData]);

  // Daily Chandrashtamam Rasi/Stars (live Thirukanitha exact Moon longitude + transition timing) & Vratam / Special Days
  const dailySpecialInfo = useMemo(() => {
    if (!panchang) return null;
    const todayNakIdx = typeof liveChandraData?.moonNakIdx === 'number'
      ? liveChandraData.moonNakIdx
      : resolveNakshatraIndex(panchang?.nakshatra?.name || nakshatraData?.name);
    const todayMoonRasiIdx = typeof liveChandraData?.moonRasiIdx === 'number'
      ? liveChandraData.moonRasiIdx
      : (resolveRasiIndex(panchang?.rashi?.name || panchang?.moonSign?.name) >= 0
          ? resolveRasiIndex(panchang?.rashi?.name || panchang?.moonSign?.name)
          : (todayNakIdx >= 0 ? NAKSHATRA_LIST[todayNakIdx]?.rasiIdx ?? -1 : -1));

    let chandraRasi = null;
    let chandraStars = [];
    let chandraTiming = liveChandraData?.chandrashtamamTiming || null;
    let chandraTransition = liveChandraData ? formatChandrashtamamTransition(liveChandraData, lang) : '';
    let peakNakEn = liveChandraData?.peakChandrashtamaNakEn || '';
    let peakNakTa = liveChandraData?.peakChandrashtamaNakTa || '';
    if (todayMoonRasiIdx >= 0) {
      const chandraRasiIdx = typeof liveChandraData?.chandrashtamamRasiIdx === 'number'
        ? liveChandraData.chandrashtamamRasiIdx
        : (todayMoonRasiIdx + 5) % 12; // Moon is in 8th from this Janma Rasi
      chandraRasi = RASI_LIST[chandraRasiIdx] || null;
      const rasiEntry = liveChandraData?.rasis?.[chandraRasiIdx];
      if (rasiEntry && Array.isArray(rasiEntry.nakshatraPalans) && rasiEntry.nakshatraPalans.length > 0) {
        chandraStars = rasiEntry.nakshatraPalans.map((nk) => ({
          en: nk.displayEn || nk.nameEn,
          ta: nk.displayTa || nk.nameTa,
        }));
      } else {
        chandraStars = NAKSHATRA_LIST.filter((n) => (NAK_TO_RASIS[n.idx] || [n.rasiIdx]).includes(chandraRasiIdx));
      }
    }

    const tithiRaw = String(panchang?.tithi?.name || '').toLowerCase();
    const pakshaRaw = String(panchang?.tithi?.paksha || '').toLowerCase();
    const nakRaw = String(panchang?.nakshatra?.name || '').toLowerCase();
    const isKrishna = pakshaRaw.includes('krishna') || pakshaRaw.includes('தேய்பிறை');
    const isShukla = pakshaRaw.includes('shukla') || pakshaRaw.includes('வளர்பிறை');

    const vratams = [];
    if (tithiRaw.includes('amavasya')) vratams.push({ ta: 'அமாவாசை (பித்ரு தர்ப்பணம்)', en: 'Amavasai (Pitru Tarpanam)' });
    if (tithiRaw.includes('purnima')) vratams.push({ ta: 'பௌர்ணமி விரதம் (சத்யநாராயண / தேவி பூஜை)', en: 'Pournami Vratam (Full Moon Puja)' });
    if (tithiRaw.includes('ekadashi')) vratams.push({ ta: 'ஏகாதசி விரதம் (மஹா விஷ்ணு வழிபாடு)', en: 'Ekadashi Vratam (Lord Vishnu)' });
    if (tithiRaw.includes('trayodashi')) vratams.push({ ta: 'பிரதோஷம் (சிவபெருமான் வழிபாடு)', en: 'Pradosham (Lord Shiva Worship)' });
    if (tithiRaw.includes('chaturthi')) {
      if (isKrishna) vratams.push({ ta: 'சங்கடஹர சதுர்த்தி (விநாயகர் விரதம்)', en: 'Sankatahara Chaturthi (Ganesha)' });
      else if (isShukla) vratams.push({ ta: 'சதுர்த்தி விரதம் (விநாயகர் வழிபாடு)', en: 'Vinayaka Chaturthi Vratam' });
    }
    if (tithiRaw.includes('shashthi')) vratams.push({ ta: 'சஷ்டி விரதம் (முருகன் வழிபாடு)', en: 'Sashti Vratam (Lord Murugan)' });
    if (tithiRaw.includes('chaturdashi') && isKrishna) vratams.push({ ta: 'மாத சிவராத்திரி', en: 'Masa Shivaratri' });
    if (tithiRaw.includes('ashtami')) vratams.push({ ta: 'அஷ்டமி (பைரவர் வழிபாடு)', en: 'Ashtami (Bhairava Worship)' });
    if (tithiRaw.includes('navami')) vratams.push({ ta: 'நவமி (தேவி / ஸ்ரீ ராமர் வழிபாடு)', en: 'Navami (Devi / Rama Worship)' });

    if (nakRaw.includes('krittika')) vratams.push({ ta: 'கார்த்திகை நட்சத்திரம் (முருகன் வழிபாடு)', en: 'Krittigai Star (Lord Murugan)' });
    if (nakRaw.includes('ardra')) vratams.push({ ta: 'திருவாதிரை (நடராஜர் வழிபாடு)', en: 'Thiruvadirai (Lord Nataraja)' });
    if (nakRaw.includes('shravana')) vratams.push({ ta: 'திருவோணம் (பெருமாள் வழிபாடு)', en: 'Thiruvonam (Lord Perumal)' });
    if (nakRaw.includes('rohini')) vratams.push({ ta: 'ரோகிணி (கிருஷ்ணர் வழிபாடு)', en: 'Rohini (Lord Krishna)' });

    return {
      chandraRasi,
      chandraStars,
      chandraTiming,
      chandraTransition,
      peakNakEn,
      peakNakTa,
      vratams,
    };
  }, [panchang, nakshatraData, liveChandraData, lang]);

  const [sankalpamTradition, setSankalpamTradition] = useState('smarta'); // 'smarta' | 'vaishnava'
  const [sankalpamDeity, setSankalpamDeity] = useState('');
  const [showMoonTransits, setShowMoonTransits] = useState(false);

  // Dynamic Multilingual Daily Sankalpam values from live Panchangam
  const sankalpamInfo = useMemo(
    () => buildSankalpamData({
      panchang,
      selectedDate,
      tithiLocalized: tithiData?.name,
      nakshatraLocalized: nakshatraData?.name,
      yogaLocalized: yogaData?.name,
      karanaLocalized: karanaData?.name,
      lang,
      tradition: sankalpamTradition,
      deity: sankalpamDeity,
    }),
    [panchang, selectedDate, tithiData, nakshatraData, yogaData, karanaData, lang, sankalpamTradition, sankalpamDeity]
  );

  const lordLabel = lang === 'ta' ? 'அதிபதி:' : lang === 'kn' ? 'ಅಧಿಪತಿ:' : lang === 'hi' ? 'स्वामी:' : 'Lord:';
  const deityLabel = lang === 'ta' ? 'தெய்வம்:' : lang === 'kn' ? 'ದೇವತೆ:' : lang === 'hi' ? 'देवता:' : 'Deity:';

  const isBrightDay = solarArcState.skyPhase === 'day';
  const isEveningSky = solarArcState.skyPhase === 'evening';

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Celestial Today / Bright Day, Evening Dusk & Dark Night Hero Card */}
      <style>{`
        @keyframes templeBellSwing {
          0% { transform: rotate(0deg); }
          15% { transform: rotate(15deg); }
          32% { transform: rotate(-13deg); }
          50% { transform: rotate(9deg); }
          68% { transform: rotate(-6deg); }
          84% { transform: rotate(3deg); }
          100% { transform: rotate(0deg); }
        }
        .animate-temple-bell-swing {
          animation: templeBellSwing 1.2s ease-in-out;
        }
      `}</style>
      <div
        className={`relative rounded-2xl border shadow-xl transition-colors duration-700 ${
          isBrightDay
            ? 'border-amber-300/90 bg-[#FDF3DC] text-slate-900'
            : isEveningSky
            ? 'border-amber-800/40 bg-gradient-to-b from-[#1E1B4B] via-[#4C2C59] to-[#9A4223] text-white'
            : 'border-indigo-950 bg-gradient-to-b from-[#020511] via-[#060C22] to-[#0D1533] text-white'
        }`}
      >
        {/* Dynamic Scenery Backdrop: Bespoke Panoramic Temple & Lotus Pond (Day) | Evening Dusk | Dark Night Stars & Temple */}
        {isBrightDay ? (
          <CelestialDayBackdrop sunLeftPct={solarArcState.leftPct} />
        ) : (
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
          {isEveningSky ? (
            <>
              {/* Light-Dark Dusk Horizon Glow & Early Evening Stars */}
              <div
                className="absolute -bottom-10 w-80 h-44 rounded-full blur-3xl opacity-55"
                style={{
                  left: `${solarArcState.leftPct}%`,
                  transform: 'translateX(-50%)',
                  background: 'radial-gradient(circle, rgba(249,115,22,0.55) 0%, rgba(234,88,12,0.2) 55%, transparent 78%)'
                }}
              />
              <span className="absolute top-6 left-[34%] w-0.5 h-0.5 rounded-full bg-amber-100/65" />
              <span className="absolute top-12 left-[52%] w-1 h-1 rounded-full bg-amber-100/75" />
              <span className="absolute top-8 left-[69%] w-0.5 h-0.5 rounded-full bg-indigo-100/60" />
              <span className="absolute top-18 left-[79%] w-0.5 h-0.5 rounded-full bg-amber-100/55" />
              <svg viewBox="0 0 1000 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-full opacity-65">
                <path d="M0 190 Q120 144 240 176 Q370 134 505 168 Q640 138 780 172 Q895 146 1000 178 L1000 220 L0 220 Z" fill="#2A1C3D" fillOpacity="0.6" />
                <path d="M0 198 Q170 162 320 188 Q490 158 640 186 Q820 162 1000 190 L1000 220 L0 220 Z" fill="#18122B" fillOpacity="0.82" />
                <g transform="translate(725, 118)" fill="#130D24">
                  <rect x="0" y="54" width="96" height="28" rx="1" />
                  <polygon points="10,54 86,54 80,43 16,43" />
                  <polygon points="16,43 80,43 74,33 22,33" />
                  <polygon points="22,33 74,33 67,24 29,24" />
                  <polygon points="29,24 67,24 60,16 36,16" />
                  <path d="M35 16 Q48 5 61 16 Z" />
                  <line x1="48" y1="8" x2="48" y2="1" stroke="#FBBF24" strokeOpacity="0.85" strokeWidth="1.7" />
                  <path d="M41 82 L41 64 Q48 57 55 64 L55 82 Z" fill="#F59E0B" fillOpacity="0.7" />
                  <rect x="-24" y="64" width="24" height="18" />
                  <rect x="96" y="66" width="20" height="16" />
                </g>
              </svg>
            </>
          ) : (
            <>
              {/* Dark Night Sky: Bright Twinkling Starfield & Quiet Midnight Temple Silhouette */}
              <div className="absolute inset-0">
                {[
                  { top: '9%', left: '22%', size: 'w-1 h-1', cls: 'bg-white/90' },
                  { top: '16%', left: '34%', size: 'w-0.5 h-0.5', cls: 'bg-indigo-200/80' },
                  { top: '8%', left: '46%', size: 'w-1 h-1', cls: 'bg-amber-100/85' },
                  { top: '22%', left: '53%', size: 'w-0.5 h-0.5', cls: 'bg-white/75' },
                  { top: '12%', left: '61%', size: 'w-1 h-1', cls: 'bg-indigo-100/85' },
                  { top: '29%', left: '41%', size: 'w-0.5 h-0.5', cls: 'bg-amber-100/70' },
                  { top: '19%', left: '72%', size: 'w-1 h-1', cls: 'bg-white/80' },
                  { top: '10%', left: '82%', size: 'w-0.5 h-0.5', cls: 'bg-indigo-200/75' },
                  { top: '37%', left: '19%', size: 'w-0.5 h-0.5', cls: 'bg-white/65' },
                  { top: '42%', left: '58%', size: 'w-1 h-1', cls: 'bg-amber-100/75' },
                  { top: '34%', left: '88%', size: 'w-0.5 h-0.5', cls: 'bg-white/75' },
                  { top: '47%', left: '31%', size: 'w-0.5 h-0.5', cls: 'bg-indigo-100/65' },
                  { top: '51%', left: '77%', size: 'w-0.5 h-0.5', cls: 'bg-amber-100/65' },
                  { top: '26%', left: '9%', size: 'w-0.5 h-0.5', cls: 'bg-white/65' },
                  { top: '14%', left: '14%', size: 'w-1 h-1', cls: 'bg-indigo-100/70' },
                  { top: '40%', left: '48%', size: 'w-0.5 h-0.5', cls: 'bg-white/65' },
                ].map((s, idx) => (
                  <span
                    key={idx}
                    className={`absolute rounded-full ${s.size} ${s.cls} animate-pulse`}
                    style={{ top: s.top, left: s.left, animationDelay: `${(idx % 5) * 0.4}s` }}
                  />
                ))}
              </div>
              <svg viewBox="0 0 1000 220" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 w-full h-full opacity-55">
                <path d="M0 194 Q170 162 320 188 Q490 158 640 186 Q820 162 1000 190 L1000 220 L0 220 Z" fill="#040814" />
                <g transform="translate(730, 128)" fill="#030610">
                  <rect x="0" y="50" width="90" height="24" />
                  <polygon points="10,50 80,50 74,40 16,40" />
                  <polygon points="16,40 74,40 68,30 22,30" />
                  <polygon points="22,30 68,30 61,20 29,20" />
                  <path d="M33 20 Q45 9 57 20 Z" />
                  <line x1="45" y1="11" x2="45" y2="5" stroke="#93C5FD" strokeOpacity="0.45" strokeWidth="1.4" />
                </g>
              </svg>
            </>
          )}
        </div>
        )}

        {/* Hanging Golden Temple Bell — Only rings with sound & swing on click */}
        <button
          type="button"
          onClick={playTempleBellSound}
          title={lang === 'ta' ? 'கோவில் மணி ஒலிக்க அழுத்தவும்' : 'Click to ring temple bell'}
          aria-label="Ring temple bell"
          className="group absolute top-0 right-3 sm:right-6 z-20 flex flex-col items-center cursor-pointer focus:outline-none"
        >
          <svg
            width="42"
            height="68"
            viewBox="0 0 42 68"
            className={`drop-shadow-[0_4px_10px_rgba(245,158,11,0.35)] transition-transform duration-300 origin-top group-hover:rotate-6 ${
              isBellRinging ? 'animate-temple-bell-swing' : ''
            }`}
          >
            {/* Silver Chain Links */}
            <line x1="21" y1="0" x2="21" y2="18" stroke="#CBD5E1" strokeWidth="1.8" strokeDasharray="3 2" />
            <circle cx="21" cy="20" r="2.6" fill="none" stroke="#FBBF24" strokeWidth="1.8" />
            {/* Temple Bell Crown & Body */}
            <path
              d="M15 24 C15 20.5, 27 20.5, 27 24 L29 39 C30 43, 35 45.5, 36 48.5 L6 48.5 C7 45.5, 12 43, 13 39 Z"
              fill="url(#templeBellGold)"
              stroke="#B45309"
              strokeWidth="0.9"
            />
            <ellipse cx="21" cy="49" rx="14.5" ry="2.2" fill="#92400E" />
            <circle cx="21" cy="53" r="2.6" fill="#FBBF24" />
            <defs>
              <linearGradient id="templeBellGold" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#B45309" />
                <stop offset="40%" stopColor="#FCD34D" />
                <stop offset="75%" stopColor="#D97706" />
                <stop offset="100%" stopColor="#92400E" />
              </linearGradient>
            </defs>
          </svg>
        </button>

        {/* Main Hero Content */}
        <div className="relative z-10 px-4 pt-4 pb-1 sm:px-7 sm:pt-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pr-10 sm:pr-14">
            {/* Left: Gregorian + Tamil Solar Date & Reckoning */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className={`text-xs sm:text-sm font-bold tracking-wide ${isBrightDay ? 'text-[#5B1419]' : 'text-white'}`}>
                  {heroDateInfo.relLabel}
                </span>
                <span className={`text-[11px] font-medium ${isBrightDay ? 'text-amber-950/75' : 'text-indigo-300/80'}`}>
                  · {t('dailyPanchangam')}
                </span>
              </div>
              <div className={`text-xs sm:text-sm font-semibold ${isBrightDay ? 'text-amber-950/85' : 'text-indigo-200/85'}`}>
                {heroDateInfo.weekdayLabel}
              </div>

              <h2 className={`text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight ${isBrightDay ? 'text-stone-950' : 'text-white'}`}>
                {heroDateInfo.dayNum} {heroDateInfo.monthLabel}{' '}
                <span className={`font-semibold ${isBrightDay ? 'text-amber-900/75' : 'text-indigo-200/75'}`}>{heroDateInfo.yearNum}</span>
              </h2>

              {/* Tamil Solar Date Highlight */}
              <div className="pt-0.5 space-y-0.5">
                <div className={`text-base sm:text-lg font-extrabold tracking-wide ${isBrightDay ? 'text-[#7A1A22]' : 'text-amber-400'}`}>
                  {panchang?.tamilDate
                    ? (lang === 'ta' ? panchang.tamilDate.labelTa : panchang.tamilDate.labelEn)
                    : (lang === 'ta' ? 'தமிழ் பஞ்சாங்கம்' : 'Tamil Solar Calendar')}
                </div>
                <div className={`text-xs font-semibold ${isBrightDay ? 'text-stone-800/95' : 'text-indigo-200/75'}`}>
                  {heroDateInfo.weekdayEn}
                  {panchang?.tamilDate
                    ? ` · ${panchang.tamilDate.yearEn} · ${panchang.tamilDate.labelTa}`
                    : ''}
                </div>
                <div className={`text-[11px] sm:text-xs flex items-center gap-1.5 pt-0.5 ${isBrightDay ? 'text-amber-950/85 font-medium' : 'text-indigo-300/80'}`}>
                  <span>
                    {reckoning === 'thirukanitha'
                      ? (lang === 'ta' ? 'திருக்கணித பஞ்சாங்கம்' : 'Thirukanitha reckoning')
                      : (lang === 'ta' ? 'வாக்கிய பஞ்சாங்கம்' : 'Vakya reckoning')}
                  </span>
                  <span className={isBrightDay ? 'text-amber-800' : 'text-indigo-400'}>·</span>
                  <button
                    type="button"
                    onClick={toggleReckoning}
                    className={`underline underline-offset-2 transition-colors cursor-pointer font-bold ${
                      isBrightDay
                        ? 'decoration-amber-800/60 text-amber-950 hover:text-[#7A1A22]'
                        : 'decoration-indigo-400/70 text-indigo-200 hover:text-amber-300'
                    }`}
                  >
                    {lang === 'ta' ? 'மாற்றுக' : 'change'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right: City Pill & Integrated Date Controls */}
            <div className="flex flex-col items-start lg:items-end gap-2.5 pt-1">
              {/* Location Pill + Popover */}
              <div className="relative" ref={cityPickerRef}>
                <button
                  type="button"
                  onClick={() => setShowCityPicker((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border backdrop-blur-md px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer shadow-sm ${
                    isBrightDay
                      ? 'border-amber-200 bg-white/85 hover:bg-white text-stone-900'
                      : 'border-indigo-400/25 bg-white/10 hover:bg-white/15 text-indigo-100'
                  }`}
                >
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${isBrightDay ? 'text-amber-600' : 'text-amber-300'}`} />
                  <span className={`font-semibold ${isBrightDay ? 'text-stone-950' : 'text-white'}`}>{location.name}</span>
                  <span className={`underline underline-offset-2 ml-0.5 ${isBrightDay ? 'decoration-amber-700/60 text-[#7A1A22]' : 'decoration-indigo-300/70 text-indigo-200'}`}>
                    {lang === 'ta' ? 'மாற்றுக' : 'change'}
                  </span>
                </button>

                {showCityPicker && (
                  <div className="absolute left-0 lg:left-auto lg:right-0 mt-2 w-[min(18rem,calc(100vw-3rem))] sm:w-72 rounded-xl border border-indigo-700/60 bg-[#0E162E] text-white shadow-2xl p-2.5 z-30">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        {lang === 'ta' ? 'ஊரைத் தேர்ந்தெடுக்கவும்' : 'Select Location'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowCityPicker(false)}
                        className="text-indigo-300 hover:text-white p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="relative mb-2">
                      <Search className="w-3.5 h-3.5 text-indigo-300 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={cityQuery}
                        onChange={(e) => setCityQuery(e.target.value)}
                        placeholder={lang === 'ta' ? 'நகரம் தேடு...' : 'Search city (e.g. Madurai, London)...'}
                        className="w-full bg-white/10 border border-indigo-500/40 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-white placeholder:text-indigo-300/60 focus:outline-none focus:border-amber-400"
                        autoFocus
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto space-y-0.5 pr-0.5">
                      {citySuggestions.length === 0 ? (
                        <div className="text-center text-xs text-indigo-300 py-3">
                          No matching cities
                        </div>
                      ) : (
                        citySuggestions.map((c, idx) => (
                          <button
                            key={`${c.name}-${c.state}-${idx}`}
                            type="button"
                            onClick={() => handleSelectCity(c)}
                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                              location.name === c.name
                                ? 'bg-amber-500/20 text-amber-300 font-bold'
                                : 'hover:bg-white/10 text-indigo-100'
                            }`}
                          >
                            <span className="truncate">{c.name}</span>
                            <span className="text-[10px] text-indigo-300/75 ml-2 shrink-0">
                              {c.state || c.country}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Frosted Date Navigation & Alerts */}
              <div className="flex flex-wrap items-center gap-1.5">
                <div
                  className={`inline-flex items-center rounded-lg border p-0.5 ${
                    isBrightDay
                      ? 'bg-white/75 border-white/90 shadow-xs'
                      : 'bg-white/10 border-indigo-400/20'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => changeDateBy(-1)}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      isBrightDay ? 'hover:bg-sky-100 text-slate-800' : 'hover:bg-white/15 text-indigo-100'
                    }`}
                    title={t('previousDay')}
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className={`bg-transparent text-[11px] font-semibold px-1.5 py-0.5 max-w-[128px] sm:max-w-none focus:outline-none ${
                      isBrightDay ? 'text-slate-900 [color-scheme:light]' : 'text-white [color-scheme:dark]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => changeDateBy(1)}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      isBrightDay ? 'hover:bg-sky-100 text-slate-800' : 'hover:bg-white/15 text-indigo-100'
                    }`}
                    title={t('nextDay')}
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={setToday}
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer border ${
                    isBrightDay
                      ? 'bg-amber-500 hover:bg-amber-600 text-white border-amber-600 shadow-xs'
                      : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border-amber-400/30'
                  }`}
                >
                  {t('today')}
                </button>

                <button
                  type="button"
                  onClick={() => setShowAlertModal(true)}
                  className={`text-[11px] px-2.5 py-1.5 rounded-lg font-bold transition-colors flex items-center gap-1 cursor-pointer border ${
                    isBrightDay
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700 shadow-xs'
                      : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border-emerald-400/30'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t('whatsappAlerts')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Live Solar / Lunar Horizon Arc */}
        <div className="relative mt-2 px-3 sm:px-6 pb-2 select-none">
          <div className="relative w-full h-24 sm:h-28">
            <svg
              viewBox="0 0 1000 120"
              preserveAspectRatio="none"
              className="w-full h-full overflow-visible"
            >
              {/* Dotted Path Arc */}
              <path
                d="M 50 98 Q 500 -70 950 98"
                fill="none"
                stroke={isBrightDay ? '#78350F' : '#94A3B8'}
                strokeOpacity={isBrightDay ? '0.58' : '0.55'}
                strokeWidth="2"
                strokeDasharray="3 6"
              />
              {/* Horizon Straight Baseline */}
              <line
                x1="28"
                y1="98"
                x2="972"
                y2="98"
                stroke={isBrightDay ? '#78350F' : '#94A3B8'}
                strokeOpacity={isBrightDay ? '0.62' : '0.65'}
                strokeWidth="1.6"
              />
              {/* Scalloped Horizon Wave Motif */}
              <path
                d={HORIZON_WAVE_PATH}
                fill="none"
                stroke={isBrightDay ? '#92400E' : '#475569'}
                strokeOpacity={isBrightDay ? '0.48' : '0.70'}
                strokeWidth="1.4"
              />
            </svg>

            {/* Circular Sun (Day) or Real Moon Cycle Phase (Night) Orb Riding Along the Horizon Arc */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-700"
              style={{
                left: `${solarArcState.leftPct}%`,
                top: `${solarArcState.topPct}%`,
              }}
              title={
                solarArcState.isDaytime
                  ? `${panchang?.sunMoonTimes?.sunrise || '06:16 AM'} → ${panchang?.sunMoonTimes?.sunset || '05:50 PM'} (${solarArcState.pctDone}%)`
                  : `${moonCycle.label} · ${panchang?.sunMoonTimes?.sunset || '05:50 PM'} → ${panchang?.sunMoonTimes?.sunrise || '06:16 AM'}`
              }
            >
              {solarArcState.isDaytime ? (
                <div className="relative flex items-center justify-center">
                  <div className="absolute w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-amber-300/45 blur-sm" />
                  <svg width="32" height="32" viewBox="0 0 36 36" className="relative drop-shadow-[0_0_12px_rgba(245,158,11,0.9)]">
                    {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                      <line
                        key={deg}
                        x1="18"
                        y1="3"
                        x2="18"
                        y2="6.8"
                        stroke={isBrightDay ? '#D97706' : '#FCD34D'}
                        strokeWidth="2"
                        strokeLinecap="round"
                        transform={`rotate(${deg} 18 18)`}
                      />
                    ))}
                    <circle
                      cx="18"
                      cy="18"
                      r="8.2"
                      fill={isBrightDay ? '#F59E0B' : '#FBBF24'}
                      stroke="#FEF08A"
                      strokeWidth="1.3"
                    />
                  </svg>
                </div>
              ) : (
                <div className="relative flex flex-col items-center justify-center">
                  <span className="mb-1 whitespace-nowrap rounded-full bg-slate-950/80 border border-indigo-400/25 px-1.5 py-0.5 text-[9px] font-semibold text-indigo-100 shadow-xs">
                    {moonCycle.label}
                  </span>
                  <div className="relative flex items-center justify-center">
                    <div className="absolute w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-indigo-200/25 blur-sm" />
                    <svg width="32" height="32" viewBox="0 0 36 36" className="relative drop-shadow-[0_0_10px_rgba(224,231,255,0.8)]">
                      <defs>
                        <clipPath id="lunarLitClip">
                          {moonCycle.litPath ? <path d={moonCycle.litPath} /> : <circle cx="18" cy="18" r="0" />}
                        </clipPath>
                        <radialGradient id="nightMoonLitGrad" cx="38%" cy="35%" r="72%">
                          <stop offset="0%" stopColor="#FEFCE8" />
                          <stop offset="65%" stopColor="#E2E8F0" />
                          <stop offset="100%" stopColor="#CBD5E1" />
                        </radialGradient>
                      </defs>
                      {/* Dark Unlit Side of the Moon */}
                      <circle cx="18" cy="18" r="9" fill="#0F172A" stroke="#64748B" strokeOpacity="0.65" strokeWidth="0.9" />
                      {/* Exact Waxing / Waning Lit Moon Cycle Phase */}
                      {moonCycle.litPath && (
                        <>
                          <path d={moonCycle.litPath} fill="url(#nightMoonLitGrad)" />
                          <g clipPath="url(#lunarLitClip)" fill="#94A3B8" fillOpacity="0.35">
                            <circle cx="14.5" cy="15.5" r="1.7" />
                            <circle cx="21" cy="19.5" r="2.1" />
                            <circle cx="16" cy="21.5" r="1.2" />
                          </g>
                        </>
                      )}
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Horizon Left & Right Timings (Day: Sunrise -> Sunset | Night: Sunset -> Sunrise) */}
            <div
              className={`absolute bottom-[2px] left-1 sm:left-2 text-[10px] font-semibold flex items-center gap-1 rounded px-1.5 py-0.5 ${
                isBrightDay ? 'bg-white/70 text-slate-800 shadow-2xs' : 'text-amber-200/85'
              }`}
            >
              <span>{solarArcState.isDaytime ? t('sunrise') : t('sunset')}:</span>
              <span className={isBrightDay ? 'text-slate-950 font-bold' : 'text-white'}>
                {solarArcState.isDaytime
                  ? (panchang?.sunMoonTimes?.sunrise || '06:16 AM')
                  : (panchang?.sunMoonTimes?.sunset || '05:50 PM')}
              </span>
            </div>
            <div
              className={`absolute bottom-[2px] right-1 sm:right-2 text-[10px] font-semibold flex items-center gap-1 rounded px-1.5 py-0.5 ${
                isBrightDay ? 'bg-white/70 text-slate-800 shadow-2xs' : 'text-amber-200/85'
              }`}
            >
              <span>{solarArcState.isDaytime ? t('sunset') : t('sunrise')}:</span>
              <span className={isBrightDay ? 'text-slate-950 font-bold' : 'text-white'}>
                {solarArcState.isDaytime
                  ? (panchang?.sunMoonTimes?.sunset || '05:50 PM')
                  : (panchang?.sunMoonTimes?.sunrise || '06:16 AM')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-10 text-center bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl shadow-xs">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto animate-spin mb-3" />
          <p className="text-slate-500 dark:text-stone-400 text-xs">Calculating Tithi & Ephemeris...</p>
        </div>
      ) : panchang ? (
        <div id="printable-daily-panchangam" className="space-y-4 sm:space-y-6">
          <StandardPrintLetterhead
            user={user}
            isTa={lang === 'ta'}
            reportTitle={lang === 'ta' ? 'தினசரி பஞ்சாங்க அறிக்கை' : 'Daily Panchangam Report'}
            reportSubtitle={`${selectedDate}${location?.city ? ` • ${location.city}` : ''}`}
          />
          <div className="flex justify-end no-print">
            <button
              type="button"
              onClick={() => printElementById('printable-daily-panchangam', `Daily_Panchangam_${selectedDate}`, { pageSize: 'A4 portrait', pageMargin: '10mm' })}
              className="px-3.5 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'ta' ? 'A4 அச்சு / PDF' : 'Print / Save PDF'}</span>
            </button>
          </div>

          {/* Ganesha Icon & Invocation Sloka */}
          <div className="bg-gradient-to-r from-amber-50/90 via-[#FFFDF8] to-amber-50/90 dark:from-[#231B16] dark:via-[#1E1815] dark:to-[#231B16] border border-amber-300/80 dark:border-amber-800/50 rounded-2xl px-4 py-3.5 shadow-2xs flex flex-col items-center text-center gap-2">
            <img
              src="/deity-ganesha.jpg"
              alt={lang === 'ta' ? 'ஸ்ரீ மஹா கணபதி' : 'Lord Ganesha'}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-amber-400 dark:border-amber-600 shadow-xs shrink-0"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <div className="min-w-0 max-w-2xl">
              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                {lang === 'ta' ? 'ॐ ஓம் ஸ்ரீ கணேசாய நம: · விநாயகர் துதி' : 'ॐ Om Sri Ganeshaya Namah · Ganesha Sloka'}
              </div>
              <p className="text-xs sm:text-[13px] font-bold text-[#7A1A22] dark:text-amber-100 leading-snug mt-0.5">
                {lang === 'ta'
                  ? 'சுக்லாம்பரதரம் விஷ்ணும் சசிவர்ணம் சதுர்புஜம் | ப்ரஸன்ன வதனம் த்யாயேத் ஸர்வ விக்னோப சாந்தயே ||'
                  : 'Shuklambaradharam Vishnum Shashivarnam Chaturbhujam | Prasannavadanam Dhyayet Sarva Vighnopashantaye ||'}
              </p>
            </div>
          </div>

          {/* 5 Angas */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 print:grid-cols-5 gap-3 print:gap-2">
            <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all">
              <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">1. {t('vaar')}</span>
              <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">{vaarData.name}</h4>
              <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-0.5">{lordLabel} {vaarData.lord}</p>
              <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-1.5 leading-snug">{vaarData.nature}</p>
            </div>

            <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">2. {t('tithi')}</span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">
                  {tithiData.name}
                  {tithiData.number ? <span className="ml-1.5 text-xs font-semibold text-slate-400">#{tithiData.number}</span> : null}
                </h4>
                <p className="text-xs text-indigo-700 dark:text-indigo-400 font-semibold mt-0.5">{tithiData.paksha}</p>
                {tithiData.deity && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium mt-1">
                    {lang === 'ta' ? 'தெய்வம்:' : lang === 'hi' ? 'देवता:' : 'Deity:'} {tithiData.deity}
                  </p>
                )}
                {tithiData.meaning && (
                  <p className="mt-1 text-[10.5px] text-slate-500 dark:text-stone-400 leading-snug">{tithiData.meaning}</p>
                )}
              </div>
              {(tithiData.startTime || tithiData.endTime) && (
                <div className="mt-2 pt-1.5 border-t border-amber-100 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-300 space-y-0.5 font-mono">
                  {tithiData.startTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'ஆரம்பம்:' : 'Start:'}</span> {tithiData.startTime}</div>}
                  {tithiData.endTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'முடிவு:' : 'End:'}</span> {tithiData.endTime}</div>}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">3. {t('nakshatra')}</span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">{nakshatraData.name}</h4>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">{lordLabel} {nakshatraData.lord}</p>
                <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-1.5">{deityLabel} {nakshatraData.deity}</p>
              </div>
              {(nakshatraData.startTime || nakshatraData.endTime) && (
                <div className="mt-2 pt-1.5 border-t border-amber-100 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-300 space-y-0.5 font-mono">
                  {nakshatraData.startTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'ஆரம்பம்:' : 'Start:'}</span> {nakshatraData.startTime}</div>}
                  {nakshatraData.endTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'முடிவு:' : 'End:'}</span> {nakshatraData.endTime}</div>}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">4. {t('yoga')}</span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">{yogaData.name}</h4>
                <span className={`inline-block text-[10px] px-2 py-0.5 rounded font-bold mt-1 ${
                  yogaData.isAuspicious
                    ? 'bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300'
                    : 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300'
                }`}>
                  {yogaData.nature}
                </span>
              </div>
              {(yogaData.startTime || yogaData.endTime) && (
                <div className="mt-2 pt-1.5 border-t border-amber-100 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-300 space-y-0.5 font-mono">
                  {yogaData.startTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'ஆரம்பம்:' : 'Start:'}</span> {yogaData.startTime}</div>}
                  {yogaData.endTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'முடிவு:' : 'End:'}</span> {yogaData.endTime}</div>}
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all flex flex-col justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">5. {t('karana')}</span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">{karanaData.name}</h4>
                <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-1 leading-snug">{karanaData.type}</p>
              </div>
              {(karanaData.startTime || karanaData.endTime) && (
                <div className="mt-2 pt-1.5 border-t border-amber-100 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-300 space-y-0.5 font-mono">
                  {karanaData.startTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'ஆரம்பம்:' : 'Start:'}</span> {karanaData.startTime}</div>}
                  {karanaData.endTime && <div><span className="font-sans font-semibold text-amber-800 dark:text-amber-300">{lang === 'ta' ? 'முடிவு:' : 'End:'}</span> {karanaData.endTime}</div>}
                </div>
              )}
            </div>
          </div>

          {/* 6–9: Year Name, Month Name, Ayanam, Ritu (Season) */}
          {sankalpamInfo && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-3 print:gap-2">
              <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all">
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                  6. {lang === 'ta' ? 'வருடத்தின் பெயர்' : lang === 'hi' ? 'संवत्सर (वर्ष का नाम)' : lang === 'kn' ? 'ಸಂವತ್ಸರ (ವರ್ಷದ ಹೆಸರು)' : lang === 'te' ? 'సంవత్సరం పేరు' : lang === 'bn' ? 'সংবৎসর (বর্ষ)' : 'Year Name (Samvatsara)'}
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">
                  {sankalpamInfo.pillars[0]?.value}
                </h4>
                <p className="text-xs text-amber-700 dark:text-amber-400 font-semibold mt-0.5">
                  {t('shakaSamvat')}: {panchang.astronomicalData?.shakaSamvat || '1948'}
                </p>
              </div>

              <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all">
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                  7. {lang === 'ta' ? 'மாதத்தின் பெயர்' : lang === 'hi' ? 'मास (महीने का नाम)' : lang === 'kn' ? 'ಮಾಸ (ತಿಂಗಳ ಹೆಸರು)' : lang === 'te' ? 'మాసం పేరు' : lang === 'bn' ? 'মাস (মাসের নাম)' : 'Month Name (Masa)'}
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">
                  {sankalpamInfo.pillars[3]?.value}
                </h4>
                <p className="text-xs text-indigo-700 dark:text-indigo-400 font-semibold mt-0.5">
                  {sankalpamInfo.pillars[4]?.value} {lang === 'ta' ? 'பக்ஷம்' : 'Paksha'}
                </p>
              </div>

              <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all">
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                  8. {lang === 'ta' ? 'அயனம்' : t('ayana')}
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">
                  {sankalpamInfo.pillars[1]?.value}
                </h4>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold mt-0.5">
                  {getAyanaName(panchang.astronomicalData?.ayana)}
                </p>
              </div>

              <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs hover:border-amber-400 transition-all">
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                  9. {lang === 'ta' ? 'ருது (பருவகாலம்)' : lang === 'hi' ? 'ऋतु (मौसम)' : lang === 'kn' ? 'ಋತು (ಋತುಮಾನ)' : lang === 'te' ? 'ఋతువు (కాలం)' : lang === 'bn' ? 'ঋতু (ঋতুকাল)' : 'Ritu (Season)'}
                </span>
                <h4 className="text-base font-bold text-slate-900 dark:text-stone-100 mt-0.5">
                  {sankalpamInfo.pillars[2]?.value}
                </h4>
                <p className="text-xs text-slate-500 dark:text-stone-400 font-semibold mt-0.5">
                  {getRituName(panchang.astronomicalData?.ritu)}
                </p>
              </div>
            </div>
          )}

          {/* Daily Sankalpam (Matching Ganesha Sloka UI — Below Weekday..Karana, Above Chandrashtamam & Vratam) */}
          {sankalpamInfo && (
            <div className="bg-gradient-to-r from-amber-50/90 via-[#FFFDF8] to-amber-50/90 dark:from-[#231B16] dark:via-[#1E1815] dark:to-[#231B16] border border-amber-300/80 dark:border-amber-800/50 rounded-2xl px-4 sm:px-6 py-4 shadow-2xs flex flex-col items-center text-center gap-2.5">
              <div className="w-12 h-12 rounded-full border-2 border-amber-400 dark:border-amber-600 bg-amber-100/80 dark:bg-amber-950/50 flex items-center justify-center text-xl shadow-xs shrink-0">
                🕉️
              </div>

              <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                ॐ {sankalpamInfo.ui.badge} · {sankalpamInfo.ui.title}
              </div>

              <div className="max-w-4xl space-y-2 text-xs sm:text-[13px] font-bold text-[#7A1A22] dark:text-amber-100 leading-relaxed">
                <p>
                  {sankalpamInfo.ui.opening}{' '}
                  <span className="underline decoration-amber-400/70 underline-offset-4">{sankalpamInfo.preethyartham}</span>
                </p>
                <p className="text-[11.5px] sm:text-xs font-semibold text-[#7A1A22]/85 dark:text-amber-200/85">
                  {sankalpamInfo.ui.preamble}
                </p>

                {/* 10-Pillar Panchanga Sankalpa Pills */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 py-1 text-left">
                  {sankalpamInfo.pillars.map((item) => (
                    <div
                      key={item.key}
                      className="rounded-xl bg-white/85 dark:bg-stone-900/60 border border-amber-300/60 dark:border-amber-800/50 px-2.5 py-1.5 text-center"
                    >
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400 block">
                        {item.label}
                      </span>
                      <span className="text-xs font-black text-[#7A1A22] dark:text-amber-200 block leading-tight mt-0.5">
                        {item.value}
                      </span>
                      <span className="text-[10px] font-medium text-stone-600 dark:text-stone-400 block leading-tight">
                        {item.suffix}
                      </span>
                    </div>
                  ))}
                </div>

                <p>
                  {sankalpamInfo.ui.closingPre}{' '}
                  <span className="px-1.5 py-0.5 rounded bg-amber-200/60 dark:bg-amber-400/20 font-black">
                    {sankalpamInfo.deityText}
                  </span>{' '}
                  {sankalpamInfo.ui.closingPost}
                </p>
              </div>

              {/* Compact Inline Controls */}
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-[11px] print:hidden">
                <div className="inline-flex rounded-lg border border-amber-300/80 dark:border-stone-700 overflow-hidden bg-white/90 dark:bg-stone-900 p-0.5">
                  <button
                    type="button"
                    onClick={() => setSankalpamTradition('smarta')}
                    className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-all ${
                      sankalpamTradition === 'smarta'
                        ? 'bg-[#7A1A22] text-white'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    {sankalpamInfo.ui.smartaBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSankalpamTradition('vaishnava')}
                    className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-all ${
                      sankalpamTradition === 'vaishnava'
                        ? 'bg-[#7A1A22] text-white'
                        : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    {sankalpamInfo.ui.vaishnavaBtn}
                  </button>
                </div>

                <input
                  type="text"
                  value={sankalpamDeity}
                  onChange={(e) => setSankalpamDeity(e.target.value)}
                  placeholder={sankalpamInfo.ui.deityPlaceholder}
                  className="px-2.5 py-1.5 rounded-lg border border-amber-300/80 dark:border-stone-700 bg-white/90 dark:bg-stone-900 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 text-xs w-40 focus:outline-none focus:border-[#7A1A22]"
                />
              </div>
            </div>
          )}

          {/* Today's Chandrashtamam Alert & Vratam / Special Days */}
          {dailySpecialInfo && (
            <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-3 print:gap-2.5">
              {/* Chandrashtamam Daily Alert */}
              <div className="bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/60 rounded-xl p-3.5 shadow-xs space-y-1">
                <span className="text-[10px] uppercase font-bold text-rose-800 dark:text-rose-300 tracking-wider block">
                  {lang === 'ta' ? '🔴 இன்றைய சந்திராஷ்டமம் (Chandrashtamam)' : '🔴 Today’s Chandrashtamam Alert'}
                </span>
                {dailySpecialInfo.chandraRasi ? (
                  <>
                    <div className="text-sm sm:text-base font-black text-rose-900 dark:text-rose-200">
                      {lang === 'ta' ? `${dailySpecialInfo.chandraRasi.ta} ராசி` : dailySpecialInfo.chandraRasi.en}
                    </div>
                    <p className="text-[11px] text-rose-800/90 dark:text-rose-300 font-medium">
                      {lang === 'ta' ? 'நட்சத்திரங்கள்: ' : 'Affected Stars: '}
                      {dailySpecialInfo.chandraStars.map((s) => (lang === 'ta' ? s.ta : s.en)).join(', ')}
                    </p>
                    {dailySpecialInfo.chandraTiming && (
                      <p className="text-[10.5px] text-rose-900/85 dark:text-rose-200/90 font-semibold">
                        ⏱️ {formatIstDateTime(dailySpecialInfo.chandraTiming.rasiStartMs, lang)} → {formatIstDateTime(dailySpecialInfo.chandraTiming.rasiEndMs, lang)}
                        {dailySpecialInfo.peakNakEn && (
                          <span>
                            {' • '}
                            {lang === 'ta' ? `உச்ச நட்சத்திரம்: ${dailySpecialInfo.peakNakTa}` : `Peak Star: ${dailySpecialInfo.peakNakEn}`}
                          </span>
                        )}
                      </p>
                    )}
                    {dailySpecialInfo.chandraTransition && (
                      <p className="text-[10.5px] text-amber-900 dark:text-amber-300 font-bold bg-amber-100/70 dark:bg-amber-950/40 px-2 py-0.5 rounded-md border border-amber-300/60 dark:border-amber-700/50">
                        🔄 {dailySpecialInfo.chandraTransition}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-slate-500">—</p>
                )}
              </div>

              {/* Today's Vratam / Special Days */}
              <div className="bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3.5 shadow-xs space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                  {lang === 'ta' ? '🙏 இன்றைய விரதம் / விசேஷ நாட்கள்' : '🙏 Today’s Vratam & Special Observances'}
                </span>
                {dailySpecialInfo.vratams.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {dailySpecialInfo.vratams.map((v, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-lg bg-white/90 dark:bg-stone-900/70 border border-amber-300/80 dark:border-amber-700/60 text-[11px] font-bold text-[#7A1A22] dark:text-amber-200"
                      >
                        {lang === 'ta' ? v.ta : v.en}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-stone-700 dark:text-stone-300">
                    {lang === 'ta' ? 'இன்று பொதுவான சுப தினம் (வழக்கமான வழிபாடு உகந்தது)' : 'Regular Panchangam Day — suitable for daily prayers & routine work'}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Additional Tamil Panchangam Calculations: Soolam, Nokku Naal, Amirthathi Yogam */}
          {(panchang.soolam || panchang.nokkuNaal || panchang.amirthathiYogam) && (
            <div className="grid grid-cols-1 md:grid-cols-3 print:grid-cols-3 gap-3 print:gap-2">
              {/* 1. Soolam */}
              {panchang.soolam && (
                <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs space-y-1">
                  <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                    {lang === 'ta' ? 'சூலம் & பரிகாரம்' : 'Soolam & Pariharam'}
                  </span>
                  <h4 className="text-base font-bold text-slate-900 dark:text-stone-100">
                    {lang === 'ta' ? panchang.soolam.directionTa : panchang.soolam.directionEn}
                  </h4>
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    {lang === 'ta' ? `பரிகாரம்: ${panchang.soolam.pariharamTa}` : `Remedy: ${panchang.soolam.pariharamEn}`}
                  </p>
                </div>
              )}

              {/* 2. Nokku Naal */}
              {panchang.nokkuNaal && (
                <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs space-y-1">
                  <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                    {lang === 'ta' ? 'நோக்கு நாள் (நட்சத்திர அடிப்படை)' : 'Nokku Naal (Nakshatra-Based)'}
                  </span>
                  <h4 className="text-base font-bold text-slate-900 dark:text-stone-100">
                    {lang === 'ta' ? panchang.nokkuNaal.ta : panchang.nokkuNaal.en}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-stone-300 leading-snug">
                    {lang === 'ta' ? panchang.nokkuNaal.descTa : panchang.nokkuNaal.descEn}
                  </p>
                  {panchang.nokkuNaal.next && panchang.nokkuNaal.endTime && (
                    <p className="text-[10.5px] font-mono text-indigo-700 dark:text-amber-300 pt-1 border-t border-amber-100 dark:border-stone-800">
                      {lang === 'ta'
                        ? `${panchang.nokkuNaal.endTime} பிறகு: ${panchang.nokkuNaal.next.ta} (${panchang.nokkuNaal.next.nakNameTa})`
                        : `After ${panchang.nokkuNaal.endTime}: ${panchang.nokkuNaal.next.en} (${panchang.nokkuNaal.next.nakNameEn})`}
                    </p>
                  )}
                </div>
              )}

              {/* 3. Amirthathi Yogam (Separate from 27 Nithya Yogas) */}
              {panchang.amirthathiYogam && (
                <div className="bg-white dark:bg-[#1E1815] border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3.5 shadow-xs space-y-1.5">
                  <span className="text-[10px] uppercase font-bold text-amber-800 dark:text-amber-300 tracking-wider block">
                    {lang === 'ta' ? 'அமிர்தாதி யோகம் (வாரம் × நட்சத்திரம்)' : 'Amirthathi Yogam (Weekday × Star)'}
                  </span>
                  <div className="space-y-1.5">
                    {(panchang.amirthathiYogam.periods || [panchang.amirthathiYogam]).map((per, pIdx) => (
                      <div key={pIdx} className={`text-[11px] rounded-lg px-2 py-1 border ${
                        per.isAuspicious
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-200'
                      }`}>
                        <div className="font-bold flex justify-between items-center gap-1">
                          <span>{lang === 'ta' ? per.ta : per.en}</span>
                          <span className="text-[10px] font-semibold opacity-80">{lang === 'ta' ? per.nakNameTa : per.nakNameEn}</span>
                        </div>
                        {(per.startTime || per.endTime) && (
                          <div className="text-[10px] font-mono opacity-90">
                            {per.startTime} → {per.endTime === 'Next Sunrise' && lang === 'ta' ? 'மறுநாள் உதயம்' : per.endTime}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sun & Moon Timings */}
          <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 rounded-xl p-3 text-center">
            <div className="flex flex-col items-center justify-center p-1.5">
              <Sun className="w-5 h-5 text-amber-600 mb-1" />
              <span className="text-[11px] text-slate-500 dark:text-stone-400 font-medium">{t('sunrise')}</span>
              <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{panchang.sunMoonTimes?.sunrise || '06:16 AM'}</span>
            </div>
            <div className="flex flex-col items-center justify-center p-1.5">
              <Sun className="w-5 h-5 text-orange-500 mb-1" />
              <span className="text-[11px] text-slate-500 dark:text-stone-400 font-medium">{t('sunset')}</span>
              <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{panchang.sunMoonTimes?.sunset || '05:50 PM'}</span>
            </div>
            <div className="flex flex-col items-center justify-center p-1.5">
              <Moon className="w-5 h-5 text-indigo-600 mb-1" />
              <span className="text-[11px] text-slate-500 dark:text-stone-400 font-medium">{t('moonrise')}</span>
              <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{panchang.sunMoonTimes?.moonrise || '01:30 PM'}</span>
            </div>
            <div className="flex flex-col items-center justify-center p-1.5">
              <Moon className="w-5 h-5 text-slate-400 mb-1" />
              <span className="text-[11px] text-slate-500 dark:text-stone-400 font-medium">{t('moonset')}</span>
              <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{panchang.sunMoonTimes?.moonset || '01:15 AM'}</span>
            </div>
          </div>

          {/* Muhurats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 print:gap-2.5">
            {/* Auspicious */}
            <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs">
              <h3 className="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-2 mb-3 pb-2 border-b border-emerald-100 dark:border-emerald-900/40">
                <Award className="w-4 h-4 text-emerald-600" /> {t('auspiciousMuhurats')}
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center bg-emerald-50/70 dark:bg-emerald-950/35 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                  <span className="font-bold text-slate-800 dark:text-stone-200">{t('abhijitMuhurat')}:</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">{panchang.timings?.abhijitMuhurat || '11:45 AM - 12:35 PM'}</span>
                </div>
                <div className="flex justify-between items-center bg-emerald-50/70 dark:bg-emerald-950/35 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                  <span className="font-medium text-slate-700 dark:text-stone-300">{t('brahmaMuhurat')}:</span>
                  <span className="font-semibold text-slate-800 dark:text-stone-200">{panchang.timings?.brahmaMuhurat || '04:45 AM - 05:35 AM'}</span>
                </div>
                <div className="flex justify-between items-center bg-emerald-50/70 dark:bg-emerald-950/35 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                  <span className="font-medium text-slate-700 dark:text-stone-300">{t('amritKalam')}:</span>
                  <span className="font-semibold text-slate-800 dark:text-stone-200">{panchang.timings?.amritKalam || '08:30 AM - 10:00 AM'}</span>
                </div>
              </div>
            </div>

            {/* Inauspicious */}
            <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs">
              <h3 className="text-xs sm:text-sm font-bold text-rose-800 dark:text-rose-300 uppercase tracking-wider flex items-center gap-2 mb-3 pb-2 border-b border-rose-100 dark:border-rose-900/40">
                <ShieldAlert className="w-4 h-4 text-rose-600" /> {t('inauspiciousPeriods')}
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center bg-rose-50/70 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40">
                  <span className="font-bold text-slate-800 dark:text-stone-200">{t('rahuKalam')}:</span>
                  <span className="font-bold text-rose-700 dark:text-rose-400">{panchang.timings?.rahuKalam || '12:00 PM - 01:30 PM'}</span>
                </div>
                <div className="flex justify-between items-center bg-rose-50/70 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40">
                  <span className="font-medium text-slate-700 dark:text-stone-300">{t('yamagandam')}:</span>
                  <span className="font-semibold text-slate-800 dark:text-stone-200">{panchang.timings?.yamagandam || '07:30 AM - 09:00 AM'}</span>
                </div>
                <div className="flex justify-between items-center bg-rose-50/70 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40">
                  <span className="font-medium text-slate-700 dark:text-stone-300">{t('gulikaKalam')}:</span>
                  <span className="font-semibold text-slate-800 dark:text-stone-200">{panchang.timings?.gulikaKalam || '10:30 AM - 12:00 PM'}</span>
                </div>
                <div className="flex justify-between items-center gap-2 bg-rose-50/70 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40">
                  <span className="font-bold text-slate-800 dark:text-stone-200">
                    {({ en: 'Dur Muhurtham', ta: 'துர்முகூர்த்தம்', hi: 'दुर्मुहूर्त', kn: 'ದುರ್ಮುಹೂರ್ತ', te: 'దుర్ముహూర్తం', bn: 'দুর্মুহূর্ত' }[lang] || 'Dur Muhurtham')}:
                  </span>
                  <span className="font-bold text-rose-700 dark:text-rose-400 text-right">
                    {panchang.timings?.durMuhurtham || panchang.durMuhurtham || '—'}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 bg-rose-50/70 dark:bg-rose-950/30 p-2.5 rounded-xl border border-rose-100 dark:border-rose-900/40">
                  <span className="font-bold text-slate-800 dark:text-stone-200">
                    {({ en: 'Varjyam (Thyajyam)', ta: 'வர்ஜ்யம் (தியாஜ்யம்)', hi: 'वर्ज्यम्', kn: 'ವರ್ಜ್ಯಂ', te: 'వర్జ్యం', bn: 'বর্জ্যম্' }[lang] || 'Varjyam (Thyajyam)')}:
                  </span>
                  <span className="font-bold text-rose-700 dark:text-rose-400 text-right">
                    {panchang.timings?.varjyam || panchang.varjyam || '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* #2 & #3: Nalla Neram, Gowri Nalla Neram & "Best Time Today" Smart Finder */}
          {(panchang.nallaNeram || panchang.gowriNallaNeram || (panchang.bestTimesToday && panchang.bestTimesToday.length > 0)) && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Nalla Neram & Gowri Nalla Neram Quick Card */}
              <div className="lg:col-span-5 bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider flex items-center gap-2 pb-2 border-b border-amber-100 dark:border-amber-900/40">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  {lang === 'ta' ? 'நல்ல நேரம் & கௌரி நல்ல நேரம்' : 'Nalla Neram & Gowri Nalla Neram'}
                </h3>
                <div className="space-y-2 text-xs">
                  {panchang.nallaNeram && (
                    <>
                      <div className="flex justify-between items-center bg-amber-50/70 dark:bg-amber-950/30 p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/40">
                        <span className="font-bold text-slate-800 dark:text-stone-200">{lang === 'ta' ? 'நல்ல நேரம் (காலை):' : 'Nalla Neram (Morning):'}</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">{panchang.nallaNeram.morning}</span>
                      </div>
                      <div className="flex justify-between items-center bg-amber-50/70 dark:bg-amber-950/30 p-2.5 rounded-xl border border-amber-100 dark:border-amber-900/40">
                        <span className="font-bold text-slate-800 dark:text-stone-200">{lang === 'ta' ? 'நல்ல நேரம் (மாலை):' : 'Nalla Neram (Evening):'}</span>
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">{panchang.nallaNeram.evening}</span>
                      </div>
                    </>
                  )}
                  {panchang.gowriNallaNeram && (
                    <>
                      <div className="flex justify-between items-center bg-emerald-50/60 dark:bg-emerald-950/25 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                        <span className="font-semibold text-slate-700 dark:text-stone-300">{lang === 'ta' ? 'கௌரி நல்ல நேரம் (காலை):' : 'Gowri Nalla Neram (AM):'}</span>
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">{panchang.gowriNallaNeram.morning}</span>
                      </div>
                      <div className="flex justify-between items-center bg-emerald-50/60 dark:bg-emerald-950/25 p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                        <span className="font-semibold text-slate-700 dark:text-stone-300">{lang === 'ta' ? 'கௌரி நல்ல நேரம் (மாலை):' : 'Gowri Nalla Neram (PM):'}</span>
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">{panchang.gowriNallaNeram.evening}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* "Best Time Today" Smart Window Finder */}
              <div className="lg:col-span-7 bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-100 dark:border-emerald-900/40">
                  <h3 className="text-xs sm:text-sm font-bold text-emerald-900 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-600" />
                    {lang === 'ta' ? 'இன்றைய சிறந்த சுப நேரங்கள் (Best Time Today)' : 'Best Time Today (Smart Muhurtham Finder)'}
                  </h3>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                    {lang === 'ta' ? 'ராகு / எமகண்டம் / குளிகை நீக்கப்பட்டது' : 'Rahu / Yama / Gulika Free'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {(panchang.bestTimesToday || []).map((slot, idx) => (
                    <div key={idx} className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 space-y-1">
                      <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                        #{idx + 1} · {lang === 'ta' ? slot.labelTa : slot.labelEn}
                      </div>
                      <div className="text-sm font-black text-slate-900 dark:text-stone-100">{slot.time}</div>
                      <div className="text-[11px] text-slate-600 dark:text-stone-400 leading-snug">
                        {lang === 'ta' ? slot.purposeTa : slot.purposeEn}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* #1: Daily Lagna Transition Table (12 Lagnas with Start-End Times) */}
          {Array.isArray(panchang.lagnaTransitions) && panchang.lagnaTransitions.length > 0 && (() => {
            const nowMs = Date.now();
            return (
              <div className="bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-indigo-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-indigo-100 dark:border-indigo-900/40">
                  <h3 className="text-xs sm:text-sm font-bold text-indigo-900 dark:text-indigo-300 uppercase tracking-wider flex items-center gap-2">
                    <Clock className="w-4 h-4 text-indigo-600" />
                    {lang === 'ta' ? 'இன்றைய லக்ன நேர அட்டவணை (12 லக்னங்கள்)' : 'Daily Lagna Transition Table (12 Ascendants)'}
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-stone-400">
                    {panchang.city || location.name} • {panchang.date}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 text-xs">
                  {panchang.lagnaTransitions.map((lg, idx) => {
                    const isActiveNow = nowMs >= lg.startMs && nowMs < lg.endMs;
                    const rObj = RASI_LIST[lg.rasiIndex];
                    return (
                      <div
                        key={`${lg.rasiIndex}-${idx}`}
                        className={`p-2.5 rounded-xl border transition-all ${
                          isActiveNow
                            ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                            : 'bg-slate-50/70 dark:bg-stone-900/50 border-slate-200 dark:border-stone-700 text-slate-800 dark:text-stone-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-extrabold">
                            {lang === 'ta' ? (rObj?.ta || lg.rasiTamil || lg.rasiName) : (rObj?.en || lg.rasiName)}
                          </span>
                          {isActiveNow && (
                            <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                              {lang === 'ta' ? 'நடப்பு' : 'NOW'}
                            </span>
                          )}
                        </div>
                        <div className={`text-[11px] font-mono mt-0.5 ${isActiveNow ? 'text-indigo-100' : 'text-slate-600 dark:text-stone-400'}`}>
                          {lg.startTime} – {lg.endTime}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Current Graha Horai (நடப்பு கிரக ஹோரை) */}
          <div className={`rounded-2xl p-4 sm:p-5 border shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            currentHora.auspicious
              ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
              : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
          }`}>
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                currentHora.auspicious
                  ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
              }`}>
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    {lang === 'ta' ? 'நடப்பு கிரக ஹோரை' : 'Current Graha Horai'}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/80 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 border border-stone-200/80 dark:border-stone-700/80">
                    {lang === 'ta' ? currentHora.periodTa : currentHora.periodEn} · {currentHora.slotLabel}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-2">
                  <span className="text-base sm:text-lg font-extrabold text-stone-900 dark:text-stone-100">
                    {lang === 'ta' ? currentHora.taHora : `${currentHora.en} Hora`}
                  </span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${
                    currentHora.auspicious
                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                      : 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200'
                  }`}>
                    {currentHora.auspicious
                      ? (lang === 'ta' ? 'சுப ஹோரை' : 'Auspicious')
                      : (lang === 'ta' ? 'கவன ஹோரை' : 'Caution')}
                  </span>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-300 mt-1">
                  {lang === 'ta' ? currentHora.noteTa : currentHora.noteEn}
                </p>
              </div>
            </div>
          </div>

          {/* Full Day & Night Graha Horai Schedule for Selected Date */}
          <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 print:gap-2.5">
            {[
              { titleTa: 'பகல் கிரக ஹோரை (6 AM – 6 PM)', titleEn: 'Day Graha Horai (6 AM – 6 PM)', list: currentHora.dayHoras, icon: '☀️' },
              { titleTa: 'இரவு கிரக ஹோரை (6 PM – 6 AM)', titleEn: 'Night Graha Horai (6 PM – 6 AM)', list: currentHora.nightHoras, icon: '🌙' },
            ].map((col, cIdx) => (
              <div key={cIdx} className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-stone-700 rounded-2xl p-4 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-amber-100 dark:border-stone-800">
                  <h3 className="text-xs sm:text-sm font-bold text-[#7A1A22] dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{col.icon}</span>
                    <span>{lang === 'ta' ? col.titleTa : col.titleEn}</span>
                  </h3>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-stone-800 text-amber-800 dark:text-amber-300">
                    {lang === 'ta' ? subhaNeram.dayTa : subhaNeram.dayEn}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  {col.list.map((slot) => (
                    <div
                      key={slot.slotIdx}
                      className={`px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-1 ${
                        slot.isCurrent
                          ? 'bg-[#7A1A22] text-white border-[#7A1A22] font-black shadow-2xs'
                          : slot.auspicious
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/40 text-emerald-950 dark:text-emerald-200'
                          : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200/80 dark:border-amber-800/40 text-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <span className="font-mono text-[10.5px] opacity-90">{slot.label}</span>
                      <span className="font-bold truncate">
                        {lang === 'ta' ? slot.ta : slot.en}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Subha Neram (சுபஹோரைகள்) & Gowri Nalla Neram (கௌரி நல்ல நேரம்) */}
          <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 print:gap-2.5">
            {/* 1. Subha Neram / Subha Horaikal */}
            <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-100 dark:border-emerald-900/40">
                <h3 className="text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  {lang === 'ta' ? 'சுப நேரம் (சுபஹோரைகள்)' : 'Subha Neram (Subha Horaikal)'}
                </h3>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300">
                  {lang === 'ta' ? subhaNeram.dayTa : subhaNeram.dayEn}
                </span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center gap-2 bg-emerald-50/60 dark:bg-emerald-950/30 px-3 py-2 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                  <span className="font-semibold text-slate-700 dark:text-stone-300">
                    {lang === 'ta' ? 'காலை:' : 'Morning:'}
                  </span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 text-right">
                    {lang === 'ta' ? subhaNeram.morningTa : subhaNeram.morningEn}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 bg-emerald-50/60 dark:bg-emerald-950/30 px-3 py-2 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                  <span className="font-semibold text-slate-700 dark:text-stone-300">
                    {lang === 'ta' ? 'பகல்:' : 'Afternoon:'}
                  </span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 text-right">
                    {lang === 'ta' ? subhaNeram.afternoonTa : subhaNeram.afternoonEn}
                  </span>
                </div>
                <div className="flex justify-between items-center gap-2 bg-emerald-50/60 dark:bg-emerald-950/30 px-3 py-2 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                  <span className="font-semibold text-slate-700 dark:text-stone-300">
                    {lang === 'ta' ? 'இரவு:' : 'Night:'}
                  </span>
                  <span className="font-bold text-emerald-800 dark:text-emerald-300 text-right">
                    {lang === 'ta' ? subhaNeram.nightTa : subhaNeram.nightEn}
                  </span>
                </div>
              </div>
              <p className="text-[11.5px] text-slate-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-900/50 rounded-xl px-3 py-2 border border-stone-200/70 dark:border-stone-800">
                <span className="font-bold text-emerald-800 dark:text-emerald-300">
                  {lang === 'ta' ? 'சுப காரியங்கள்: ' : 'Best For: '}
                </span>
                {lang === 'ta' ? subhaNeram.actTa : subhaNeram.actEn}
              </p>
            </div>

            {/* 2. Gowri Nalla Neram (கௌரி பஞ்சாங்கம்) */}
            <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-amber-100 dark:border-amber-900/40">
                <h3 className="text-xs sm:text-sm font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600" />
                  {lang === 'ta' ? 'கௌரி நல்ல நேரம்' : 'Gowri Nalla Neram'}
                </h3>
                <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  gowriNallaNeram.current.auspicious
                    ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200'
                }`}>
                  {lang === 'ta' ? 'இப்போது: ' : 'Now: '}
                  {lang === 'ta' ? gowriNallaNeram.current.ta : gowriNallaNeram.current.en}
                </span>
              </div>

              <div className={`text-xs rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                gowriNallaNeram.current.auspicious
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                  : 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-200'
              }`}>
                <span className="font-semibold">
                  {gowriNallaNeram.isDay
                    ? (lang === 'ta' ? 'பகல் நடப்பு' : 'Current Day Slot')
                    : (lang === 'ta' ? 'இரவு நடப்பு' : 'Current Night Slot')} ({gowriNallaNeram.current.time})
                </span>
                <span className="font-bold">
                  {lang === 'ta' ? gowriNallaNeram.current.ta : gowriNallaNeram.current.en}
                  {' · '}
                  {gowriNallaNeram.current.auspicious
                    ? (lang === 'ta' ? 'நல்ல நேரம்' : 'Auspicious')
                    : (lang === 'ta' ? 'தவிர்க்கவும்' : 'Avoid')}
                </span>
              </div>

              <div className="space-y-2 text-[11px]">
                <div>
                  <span className="font-bold text-slate-700 dark:text-stone-300 block mb-1">
                    {lang === 'ta' ? 'பகல் கௌரி நல்ல நேரம்:' : 'Daytime Gowri Nalla Neram:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {gowriNallaNeram.dayAuspicious.map((slot, idx) => (
                      <span key={idx} className="px-2 py-1 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200 font-medium">
                        {slot.time} ({lang === 'ta' ? slot.ta : slot.en})
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-slate-700 dark:text-stone-300 block mb-1">
                    {lang === 'ta' ? 'இரவு கௌரி நல்ல நேரம்:' : 'Nighttime Gowri Nalla Neram:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {gowriNallaNeram.nightAuspicious.map((slot, idx) => (
                      <span key={idx} className="px-2 py-1 rounded-lg bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/50 text-amber-900 dark:text-amber-200 font-medium">
                        {slot.time} ({lang === 'ta' ? slot.ta : slot.en})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Personalized Tara Balam & Chandrabalam Check */}
          <div className="bg-white dark:bg-[#1E1815] border border-amber-300/80 dark:border-amber-800/60 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-200/70 dark:border-stone-800 pb-2.5">
              <div>
                <h3 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 uppercase tracking-wider flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  <span>{lang === 'ta' ? 'தனிப்பட்ட தாரா பலம் & சந்திராஷ்டம சோதனை' : 'Personalized Tara Balam & Chandrabalam Check'}</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                  {lang === 'ta'
                    ? 'உங்கள் ஜென்ம நட்சத்திரம் மற்றும் ராசியைத் தேர்ந்தெடுத்து இன்றைய நாள் உங்களுக்கு சுபமா எனப் பார்க்கவும்.'
                    : 'Select your Janma Nakshatra & Rasi to check if today is auspicious for you or has Chandrashtamam.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 no-print">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                  {lang === 'ta' ? 'உங்கள் ஜென்ம நட்சத்திரம்' : 'Your Janma Nakshatra'}
                </label>
                <select
                  value={janmaNakIdx}
                  onChange={(e) => handleJanmaNakSelect(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-[#16110E] text-xs font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
                >
                  <option value={-1}>{lang === 'ta' ? '-- நட்சத்திரம் தேர்வு செய்க --' : '-- Select Janma Nakshatra --'}</option>
                  {filterNakListByRasiIndex(NAKSHATRA_LIST, janmaNakIdx >= 0 ? -1 : janmaRasiIdx).map((n) => (
                    <option key={n.idx} value={n.idx}>{lang === 'ta' ? n.ta : n.en}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">
                  {lang === 'ta' ? 'உங்கள் ஜென்ம ராசி' : 'Your Janma Rasi'}
                </label>
                <select
                  value={janmaRasiIdx}
                  onChange={(e) => handleJanmaRasiSelect(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-[#16110E] text-xs font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
                >
                  <option value={-1}>{lang === 'ta' ? '-- ராசி தேர்வு செய்க --' : '-- Select Janma Rasi --'}</option>
                  {filterRasiListByNakIndex(RASI_LIST, janmaNakIdx).map((r) => (
                    <option key={r.idx} value={r.idx}>{lang === 'ta' ? r.ta : r.en}</option>
                  ))}
                </select>
              </div>
            </div>

            {(personalTaraChandra?.tara || personalTaraChandra?.chandra) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {personalTaraChandra.tara && (
                  <div className={`p-3 rounded-xl border ${
                    personalTaraChandra.tara.quality === 'good'
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                      : personalTaraChandra.tara.quality === 'avoid'
                      ? 'bg-rose-50/80 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-200'
                      : 'bg-amber-50/80 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-200'
                  }`}>
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                      {lang === 'ta' ? 'தாரா பலம் (Tara Balam)' : 'Tara Balam'}
                    </div>
                    <div className="text-sm font-black mt-0.5">
                      {lang === 'ta' ? personalTaraChandra.tara.ta : `${personalTaraChandra.tara.en} (${personalTaraChandra.tara.num}/9)`}
                    </div>
                    <div className="text-[11px] font-medium mt-0.5">
                      {lang === 'ta' ? personalTaraChandra.tara.descTa : personalTaraChandra.tara.descEn}
                    </div>
                  </div>
                )}

                {personalTaraChandra.chandra && (
                  <div className={`p-3 rounded-xl border ${
                    personalTaraChandra.chandra.isChandrashtamam
                      ? 'bg-rose-600 text-white border-rose-700'
                      : personalTaraChandra.chandra.quality === 'good'
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-200'
                      : 'bg-slate-50 dark:bg-stone-900/60 border-slate-200 dark:border-stone-700 text-slate-800 dark:text-stone-200'
                  }`}>
                    <div className="text-[10px] font-bold uppercase tracking-wider opacity-75">
                      {lang === 'ta' ? 'சந்திர பலம் (Chandrabalam)' : 'Chandrabalam'}
                    </div>
                    <div className="text-sm font-black mt-0.5">
                      {lang === 'ta' ? personalTaraChandra.chandra.labelTa : personalTaraChandra.chandra.labelEn}
                    </div>
                    {personalTaraChandra.chandra.isChandrashtamam && (
                      <div className="text-[11px] font-semibold mt-0.5 opacity-95">
                        {lang === 'ta'
                          ? 'இன்று சந்திராஷ்டமம் என்பதால் முக்கிய முடிவுகள் & சுப காரியங்களைத் தவிர்க்கவும்.'
                          : 'Moon transits your 8th house today. Avoid major decisions, travel & auspicious starts.'}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Daily Gocharam (இன்றைய கோச்சார நிலை / Planetary Transits at Sunrise) */}
          {Array.isArray(panchang.gocharam) && panchang.gocharam.length > 0 && (() => {
            const southLayout = [
              11, 0, 1, 2,
              10, -1, -1, 3,
              9, -1, -1, 4,
              8, 7, 6, 5
            ];
            const moonRasi = panchang.gocharam.find((g) => g.key === 'Moon')?.rasiIndex;
            const shortMap = PLANET_SHORT[lang === 'ta' ? 'ta' : 'en'];
            return (
              <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-100 dark:border-amber-900/40">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      {lang === 'ta' ? 'இன்றைய கோச்சார நிலை (Daily Gocharam)' : 'Daily Gocharam (Planetary Transits)'}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                      {lang === 'ta'
                        ? `சூரிய உதயத்தின் போது (${panchang.sunMoonTimes?.sunrise || ''}) நவக்கிரகங்களின் ராசி & நட்சத்திர நிலை`
                        : `Sidereal Navagraha positions at local sunrise (${panchang.sunMoonTimes?.sunrise || ''})`}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
                    {reckoning === 'vakya'
                      ? (lang === 'ta' ? 'வாக்கிய பஞ்சாங்கம்' : 'Vakya')
                      : (lang === 'ta' ? 'திருக்கணிதம் (லஹரி)' : 'Thirukanitha (Lahiri)')}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  {/* South Indian Gocharam Rasi Chart */}
                  <div className="lg:col-span-5">
                    <div className="grid grid-cols-4 border-2 border-amber-700/70 dark:border-amber-600/60 rounded-xl overflow-hidden bg-amber-50/30 dark:bg-[#16110E]">
                      {southLayout.map((rIdx, cellIdx) => {
                        if (rIdx === -1) {
                          if (cellIdx === 5) {
                            return (
                              <div
                                key={`center-${cellIdx}`}
                                className="col-span-2 row-span-2 flex flex-col items-center justify-center p-2 text-center border border-amber-200/80 dark:border-amber-800/40 bg-white/80 dark:bg-[#1E1815]"
                              >
                                <span className="text-xs font-black text-amber-900 dark:text-amber-300">
                                  {lang === 'ta' ? 'கோச்சாரம்' : 'GOCHARAM'}
                                </span>
                                <span className="text-[10px] font-semibold text-slate-500 dark:text-stone-400 mt-0.5">
                                  {panchang.date}
                                </span>
                                <span className="text-[10px] font-medium text-amber-700 dark:text-amber-400 mt-0.5">
                                  {panchang.city || location.name}
                                </span>
                              </div>
                            );
                          }
                          return null;
                        }

                        const rasiObj = RASI_LIST[rIdx];
                        const planetsHere = panchang.gocharam.filter((g) => g.rasiIndex === rIdx);
                        const isMoonSign = rIdx === moonRasi;
                        const isJanmaSign = janmaRasiIdx >= 0 && rIdx === janmaRasiIdx;
                        const cellLabel = lang === 'ta'
                          ? (rasiObj?.ta || '').split(' ')[0]
                          : (rasiObj?.en || '').slice(0, 3).toUpperCase();

                        return (
                          <div
                            key={`rasi-${rIdx}`}
                            className={`min-h-[68px] p-1.5 border border-amber-200/80 dark:border-amber-800/40 flex flex-col justify-between ${
                              isJanmaSign
                                ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                                : isMoonSign
                                ? 'bg-amber-100/60 dark:bg-amber-950/35'
                                : 'bg-white/60 dark:bg-[#1A1411]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9px] font-bold text-slate-500 dark:text-stone-400 truncate">
                                {cellLabel}
                              </span>
                              {isJanmaSign && (
                                <span className="text-[8px] font-black px-1 rounded bg-emerald-600 text-white">
                                  {lang === 'ta' ? 'ஜெ' : 'JR'}
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {planetsHere.map((p) => (
                                <span
                                  key={p.key}
                                  className={`text-[10px] font-extrabold px-1 py-0.5 rounded leading-none ${
                                    p.key === 'Moon'
                                      ? 'bg-amber-600 text-white'
                                      : p.isRetrograde
                                      ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50'
                                      : 'bg-amber-100/80 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200'
                                  }`}
                                >
                                  {shortMap[p.key] || p.key.slice(0, 2)}
                                  {p.isRetrograde ? (lang === 'ta' ? ' (வ)' : ' (R)') : ''}
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Navagraha Transit Table */}
                  <div className="lg:col-span-7 overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-amber-50/90 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-b border-amber-200 dark:border-amber-800/50">
                          <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'கிரகம்' : 'Planet'}</th>
                          <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'ராசி' : 'Rasi (Sign)'}</th>
                          <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'பாகை' : 'Deg'}</th>
                          <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'நட்சத்திரம் (பாதம்)' : 'Nakshatra (Pada)'}</th>
                          {janmaRasiIdx >= 0 && (
                            <th className="text-center py-2 px-2 font-bold">{lang === 'ta' ? 'வீடு' : 'House'}</th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-amber-100 dark:divide-amber-900/30">
                        {panchang.gocharam.map((g) => {
                          const pName = PLANET_NAMES[lang]?.[g.key] || g.key;
                          const rObj = RASI_LIST[g.rasiIndex];
                          const rName = lang === 'ta' ? rObj?.ta : (rObj?.en || g.rasiName);
                          const nObj = NAKSHATRA_LIST[g.nakshatraIndex - 1];
                          const nName = lang === 'ta' ? nObj?.ta : (nObj?.en || g.nakshatraName);
                          const houseNum = janmaRasiIdx >= 0 ? ((g.rasiIndex - janmaRasiIdx + 12) % 12) + 1 : null;
                          return (
                            <tr key={g.key} className="hover:bg-amber-50/40 dark:hover:bg-amber-950/20">
                              <td className="py-1.5 px-2.5 font-bold text-slate-900 dark:text-stone-100 whitespace-nowrap">
                                {pName}
                                {g.isRetrograde && (
                                  <span className="ml-1 text-[10px] font-bold px-1 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                    {lang === 'ta' ? '(வக்ரம்)' : '(R)'}
                                  </span>
                                )}
                              </td>
                              <td className="py-1.5 px-2.5 font-semibold text-amber-900 dark:text-amber-300 whitespace-nowrap">
                                {rName}
                              </td>
                              <td className="py-1.5 px-2.5 font-mono text-[11px] text-slate-600 dark:text-stone-300 whitespace-nowrap">
                                {g.degreeInRasi}
                              </td>
                              <td className="py-1.5 px-2.5 text-slate-700 dark:text-stone-300 whitespace-nowrap">
                                {nName} <span className="text-slate-400 dark:text-stone-500">({g.pada})</span>
                              </td>
                              {janmaRasiIdx >= 0 && (
                                <td className="py-1.5 px-2 text-center font-bold text-emerald-700 dark:text-emerald-400">
                                  {houseNum}
                                </td>
                              )}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Current Month Planetary Position Changes (Rasi Transits & Retrograde Stations) */}
                {Array.isArray(panchang.monthlyTransits) && (
                  <div className="pt-3 border-t border-amber-200/70 dark:border-amber-800/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#7A1A22] dark:text-amber-300">
                          {lang === 'ta'
                            ? 'இந்த மாத கிரக பெயர்ச்சி & வக்ர மாற்றங்கள்'
                            : 'Current Month Planetary Position Changes (Sign Transits & Retrograde)'}
                        </h4>
                        <p className="text-[11px] text-slate-500 dark:text-stone-400">
                          {lang === 'ta'
                            ? 'தேர்ந்தெடுத்த மாதத்தில் நடக்கும் அனைத்து ராசி மாற்றங்கள் மற்றும் வக்ர / நிவர்த்தி நேரங்கள்'
                            : 'Exact date & local time of every planetary Rasi change and Retrograde (R) / Direct shift this month'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowMoonTransits(false)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            !showMoonTransits
                              ? 'bg-[#7A1A22] text-white border-[#7A1A22]'
                              : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border-amber-200 dark:border-stone-700 hover:bg-amber-50'
                          }`}
                        >
                          {lang === 'ta'
                            ? `முக்கிய கிரகங்கள் (${panchang.monthlyTransits.length})`
                            : `Major Planets (${panchang.monthlyTransits.length})`}
                        </button>
                        {Array.isArray(panchang.monthlyMoonTransits) && panchang.monthlyMoonTransits.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setShowMoonTransits(true)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                              showMoonTransits
                                ? 'bg-[#7A1A22] text-white border-[#7A1A22]'
                                : 'bg-white dark:bg-stone-900 text-slate-600 dark:text-stone-300 border-amber-200 dark:border-stone-700 hover:bg-amber-50'
                            }`}
                          >
                            {lang === 'ta'
                              ? `+ சந்திரன் (${panchang.monthlyMoonTransits.length})`
                              : `+ Moon Transits (${panchang.monthlyMoonTransits.length})`}
                          </button>
                        )}
                      </div>
                    </div>

                    {(() => {
                      const list = showMoonTransits
                        ? [...panchang.monthlyTransits, ...(panchang.monthlyMoonTransits || [])].sort((a, b) => a.timestampMs - b.timestampMs)
                        : panchang.monthlyTransits;
                      if (list.length === 0) {
                        return (
                          <p className="text-xs text-slate-500 dark:text-stone-400 italic">
                            {lang === 'ta' ? 'இந்த மாதத்தில் முக்கிய கிரக பெயர்ச்சி இல்லை.' : 'No major planetary sign changes this month.'}
                          </p>
                        );
                      }
                      return (
                        <div className="overflow-x-auto rounded-xl border border-amber-200/70 dark:border-stone-700">
                          <table className="w-full text-xs border-collapse">
                            <thead>
                              <tr className="bg-amber-50/90 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-b border-amber-200 dark:border-amber-800/50">
                                <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'தேதி & நேரம்' : 'Date & Time'}</th>
                                <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'கிரகம்' : 'Planet'}</th>
                                <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'ராசி / நிலை மாற்றம்' : 'Position Change'}</th>
                                <th className="text-left py-2 px-2.5 font-bold">{lang === 'ta' ? 'வகை' : 'Event'}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-amber-100 dark:divide-stone-800">
                              {list.map((tr, idx) => {
                                const pName = PLANET_NAMES[lang]?.[tr.planet] || tr.planet;
                                const fromObj = RASI_LIST[tr.fromRasiIndex];
                                const toObj = RASI_LIST[tr.toRasiIndex];
                                const fromName = lang === 'ta' ? (fromObj?.ta || tr.fromRasiName) : (fromObj?.en || tr.fromRasiName);
                                const toName = lang === 'ta' ? (toObj?.ta || tr.toRasiName) : (toObj?.en || tr.toRasiName);
                                const isToday = tr.dateIso === (panchang.date || selectedDate);
                                return (
                                  <tr
                                    key={`${tr.planet}-${tr.type}-${idx}`}
                                    className={isToday ? 'bg-amber-100/60 dark:bg-amber-950/40' : 'hover:bg-amber-50/40 dark:hover:bg-stone-900/50'}
                                  >
                                    <td className="py-1.5 px-2.5 font-mono text-[11px] text-slate-700 dark:text-stone-300 whitespace-nowrap">
                                      <span className="font-bold text-slate-900 dark:text-stone-100">{tr.dateLabel}</span>{' '}
                                      <span className="text-slate-500 dark:text-stone-400">{tr.timeLabel}</span>
                                    </td>
                                    <td className="py-1.5 px-2.5 font-bold text-slate-900 dark:text-stone-100 whitespace-nowrap">
                                      {pName}
                                      {tr.isRetrograde && (
                                        <span className="ml-1 text-[10px] font-bold px-1 py-0.5 rounded bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                          {lang === 'ta' ? '(வ)' : '(R)'}
                                        </span>
                                      )}
                                    </td>
                                    <td className="py-1.5 px-2.5 font-semibold text-amber-900 dark:text-amber-300 whitespace-nowrap">
                                      {tr.type === 'rasi_change' ? (
                                        <span>{fromName} → {toName}</span>
                                      ) : (
                                        <span>{toName}</span>
                                      )}
                                    </td>
                                    <td className="py-1.5 px-2.5 whitespace-nowrap">
                                      {tr.type === 'rasi_change' ? (
                                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
                                          {lang === 'ta' ? 'ராசி பெயர்ச்சி' : 'Sign Change'}
                                        </span>
                                      ) : tr.type === 'retrograde_start' ? (
                                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300">
                                          {lang === 'ta' ? 'வக்ர ஆரம்பம் (R)' : 'Turns Retrograde (R)'}
                                        </span>
                                      ) : (
                                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                                          {lang === 'ta' ? 'வக்ர நிவர்த்தி' : 'Turns Direct'}
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })()}

          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl p-3 text-xs flex flex-wrap justify-between items-center gap-3 text-slate-600 dark:text-stone-400">
            <div><span className="text-amber-800 dark:text-amber-300 font-bold">{t('vikramSamvat')}:</span> {panchang.astronomicalData?.vikramSamvat || '2083'}</div>
            <div><span className="text-amber-800 dark:text-amber-300 font-bold">{t('shakaSamvat')}:</span> {panchang.astronomicalData?.shakaSamvat || '1948'}</div>
            <div><span className="text-amber-800 dark:text-amber-300 font-bold">{t('ayana')}:</span> {getAyanaName(panchang.astronomicalData?.ayana)}</div>
            <div><span className="text-amber-800 dark:text-amber-300 font-bold">{t('ritu')}:</span> {getRituName(panchang.astronomicalData?.ritu)}</div>
          </div>
        </div>
      ) : null}

      <AlertsSubscriptionModal isOpen={showAlertModal} onClose={() => setShowAlertModal(false)} panchang={panchang} />
      <AdBannerSlot placement="panchangam" />
      <TabDisclaimer variant="panchangam" />
    </div>
  );
}
