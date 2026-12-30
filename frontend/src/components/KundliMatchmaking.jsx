import React, { useState, useEffect, useRef } from 'react';
import TabDisclaimer from './TabDisclaimer';
import { formatDobDDMMYYYY, getTodayIsoLocal, isFutureDob } from '../utils/dateUtils';
import { parse12HourTime } from '../context/ClientBirthContext';
import {
  Heart,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  User,
  Send,
  Clock,
  Award,
  Star,
  Lock,
  Unlock,
  FileText,
  Check,
  ChevronDown,
  MessageCircle,
  HelpCircle,
  Flame,
  Zap,
  GitCompare,
  Moon,
  MapPin,
  Printer,
  Baby,
  Search,
  X,
} from 'lucide-react';
import { API } from '../api';
import { calculateThirukanithaHoroscope } from '../utils/thirukanithaEngine';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { printElementById } from '../utils/printHelper';
import MatchmakingRequestA4Print from './MatchmakingRequestA4Print';
import TamilPoruthamCard from './TamilPoruthamCard';
import GujaDashaChart from './GujaDashaChart';
import RahuKetuChart from './RahuKetuChart';
import PuthrasthanamChart from './PuthrasthanamChart';
import PakshaMatchCard from './PakshaMatchCard';
import MarsVenusMatchCard from './MarsVenusMatchCard';
import ShashtashtagamMatchCard from './ShashtashtagamMatchCard';
import ChandranMatchCard from './ChandranMatchCard';
import GuruMatchCard from './GuruMatchCard';
import DasaSandhiMatchCard from './DasaSandhiMatchCard';
import MatchingNakshatrasCard from './MatchingNakshatrasCard';
import PaavasamyamMatchCard from './PaavasamyamMatchCard';
import VainasigamMatchCard from './VainasigamMatchCard';
import { MATCH_I18N, ASHTAKOOTA_I18N, getMatchText } from '../matchmakingI18n';
import GlobalCitySearchInput from './GlobalCitySearchInput';

const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const SECONDS_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function convertTo24Hour(hour, minute, second, period) {
  let h = parseInt(hour, 10) || 0;
  const m = String(minute || '00').padStart(2, '0');
  const s = String(second || '00').padStart(2, '0');
  if (period === 'PM' && h < 12) h += 12;
  if (period === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m}:${s}`;
}

/**
 * Astrojit Vedic Kundli Matchmaking (10 Poruthams & Ashtakoota 36 Gunas)
 * Supports full single-language selection without language mixing.
 */
export default function KundliMatchmaking({ savedClients = null }) {
  const { user, hasSubFeatureAccess, requestPlanUpgrade } = useAuth();
  const { lang, t } = useLang();

  // Helper for Ashtakoota localization in pure active language
  const getAshtakootaLocalized = (kootaName) => {
    const n = (kootaName || '').toLowerCase();
    let key = 'varna';
    if (n.includes('vashya')) key = 'vashya';
    else if (n.includes('tara')) key = 'tara';
    else if (n.includes('yoni')) key = 'yoni';
    else if (n.includes('graha') || n.includes('maitri')) key = 'grahaMaitri';
    else if (n.includes('gana')) key = 'gana';
    else if (n.includes('bhakoot') || n.includes('rashi')) key = 'bhakoot';
    else if (n.includes('nadi')) key = 'nadi';

    const def = ASHTAKOOTA_I18N[key] || {};
    return {
      name: def.name?.[lang] || kootaName,
      desc: def.desc?.[lang] || '',
    };
  };

  // Helper for Manglik localization
  const getManglikLocalized = (personHoro) => {
    if (!personHoro) return '';
    const hasDosha = personHoro.hasDosha || personHoro.isManglik;
    if (hasDosha) {
      if (lang === 'kn') return 'ಮಂಗಳ ದೋಷವಿದೆ';
      if (lang === 'ta') return 'செவ்வாய் தோஷம் உள்ளது';
      if (lang === 'hi') return 'मांगलिक दोष उपस्थित है';
      if (lang === 'te') return 'కుజ దోషం ఉన్నది';
      if (lang === 'bn') return 'মাঙ্গলিক দোষ বিদ্যমান';
      return 'Manglik Dosha Present';
    }
    if (lang === 'kn') return 'ದೋಷವಿಲ್ಲ - ಮಂಗಳ ಗ್ರಹ ಅನುಕೂಲಕರವಾಗಿದೆ';
    if (lang === 'ta') return 'தோஷமில்லை - செவ்வாய் சுப ஸ்தானத்தில் உள்ளார்';
    if (lang === 'hi') return 'दोष रहित - मंगल शुभ स्थान में है';
    if (lang === 'te') return 'దోషం లేదు - కుజుడు అనుకూల స్థానంలో ఉన్నాడు';
    if (lang === 'bn') return 'দোষমুক্ত - মঙ্গল শুভ স্থানে আছে';
    return 'Non-Manglik - Mars favorably placed';
  };

  // Helper for compatibility verdict
  const getCompatibilityLocalized = (verdictStr, score) => {
    if (score >= 25 || (verdictStr && verdictStr.toLowerCase().includes('high'))) {
      if (lang === 'kn') return 'ಅತ್ಯುತ್ತಮ ಹೊಂದಾಣಿಕೆ';
      if (lang === 'ta') return 'உத்தம பொருத்தம்';
      if (lang === 'hi') return 'अत्युत्तम मिलान';
      if (lang === 'te') return 'అత్యుత్తమ పొంతన';
      if (lang === 'bn') return 'অত্যುತ್ತম মিলন';
      return 'Highly Recommended';
    }
    if (score >= 18 || (verdictStr && verdictStr.toLowerCase().includes('recom'))) {
      if (lang === 'kn') return 'ಉತ್ತಮ ಹೊಂದಾಣಿಕೆ';
      if (lang === 'ta') return 'பொருத்தமானது';
      if (lang === 'hi') return 'शुभ मिलान';
      if (lang === 'te') return 'మంచి పొంతన';
      if (lang === 'bn') return 'অনুকূল মিলন';
      return 'Recommended';
    }
    if (lang === 'kn') return 'ಹೊಂದಾಣಿಕೆಯಿಲ್ಲ';
    if (lang === 'ta') return 'பொருத்தமில்லை';
    if (lang === 'hi') return 'अनुपयुक्त';
    if (lang === 'te') return 'పొంతన సరిపోదు';
    if (lang === 'bn') return 'অমিল';
    return 'Not Recommended';
  };

  const getLocalizedReviewSuggestions = (suggestions, reqId) => {
    if (!suggestions) {
      if (lang === 'ta') return 'தம்பதியினருக்கு மங்கலகரமான ஆசிகள். நல்ல சுபிட்சமும் யோகமும் கூடி வரும்.';
      if (lang === 'kn') return 'ದಂಪತಿಗಳಿಗೆ ಶುಭ ಆಶೀರ್ವಾದಗಳು.';
      if (lang === 'hi') return 'दंपति को मंगलमय आशीर्वाद। वैवाहिक जीवन सुखमय रहेगा।';
      return 'The couple demonstrates harmonious spiritual and emotional alignment.';
    }
    if (suggestions.includes('auspicious mental and spiritual alignment')) {
      if (lang === 'ta') return 'மணமகன் மற்றும் மணமகளின் ஜாதகங்கள் சிறப்பான மன அமைதி மற்றும் ஆன்மீக பொருத்தத்தைக் காட்டுகின்றன. சாதகமான கிரகப் பார்வைகள் இல்லற அமைதி மற்றும் சுபிட்சத்திற்கு உதவுகின்றன.';
      if (lang === 'kn') return 'ವರ ಮತ್ತು ವಧುವಿನ ಜಾತಕಗಳು ಮಾನಸಿಕ ಹಾಗೂ ಆಧ್ಯಾತ್ಮಿಕ ಹೊಂದಾಣಿಕೆಯನ್ನು ತೋರಿಸುತ್ತವೆ. ಗ್ರಹಗಳ ಶುಭ ದೃಷ್ಟಿಯು ದಾಂಪತ್ಯ ಸುಖ ಮತ್ತು ಸಮೃದ್ಧಿಗೆ ಸಹಕಾರಿಯಾಗಿದೆ.';
      if (lang === 'hi') return 'वर और वधू की कुंडलियां मानसिक और आध्यात्मिक सामंजस्य दर्शाती हैं। शुभ ग्रह दृष्टियां पारिवारिक सुख और समृद्धि में सहायक हैं।';
    }
    if (reqId === 'match-req-2026-001' || suggestions.includes('28/36') || suggestions.includes('splendid')) {
      if (lang === 'ta') {
        return 'இரு ஜாதகங்களும் 28/36 குணங்களுடன் சிறந்த கிரக மைத்திரி மற்றும் பரஸ்பர மரியாதையைக் காட்டுகின்றன. தற்போதைய கிரகப் பெயர்ச்சிகள் குடும்ப சுபிட்சம் மற்றும் நீடித்த மகிழ்ச்சிகரமான இல்லற பந்தத்தை உறுதி செய்கின்றன.';
      }
      if (lang === 'kn') {
        return 'ಜಾತಕಗಳು 28/36 ಗುಣಗಳೊಂದಿಗೆ ಅತ್ಯುತ್ತಮ ಗ್ರಹ ಮೈತ್ರಿ ಹಾಗೂ ಪರಸ್ಪರ ಗೌರವವನ್ನು ತೋರಿಸುತ್ತವೆ. ಪ್ರಸ್ತುತ ಗ್ರಹಗಳ ಸಂಚಾರವು ಕುಟುಂಬದ ಸಮೃದ್ಧಿ ಹಾಗೂ ದಾಂಪತ್ಯ ಸುಖವನ್ನು ಸೂಚಿಸುತ್ತದೆ.';
      }
      if (lang === 'hi') {
        return 'दोनों कुंडलियों में 28/36 उत्तम गुण मिलान तथा मजबूत ग्रह मैत्री है। वर्तमान ग्रह गोचर सुखद वैवाहिक जीवन और पारिवारिक समृद्धि का संकेत देते हैं।';
      }
    }
    return suggestions;
  };

  const getLocalizedReviewRemedies = (remedies, reqId) => {
    if (!remedies) return '';
    if (remedies.includes('joint archana to Lord Shiva') || remedies.includes('Gayatri Mantra')) {
      if (lang === 'ta') return 'சுப நட்சத்திர நாளில் சிவபெருமான் மற்றும் பார்வதி தேவிக்கு தம்பதியராய் அர்ச்சனை செய்யவும். தினமும் காயத்ரி மந்திரத்தை பாராயணம் செய்யவும்.';
      if (lang === 'kn') return 'ಶುಭ ನಕ್ಷತ್ರ ದಿನದಂದು ಶಿವ-ಪಾರ್ವತಿಯರಿಗೆ ಜಂಟಿ ಅರ್ಚನೆ ನೆರವೇರಿಸಿ. ಪ್ರತಿದಿನ ಗಾಯತ್ರಿ ಮಂತ್ರ ಪಠಿಸಿ.';
      if (lang === 'hi') return 'शुभ नक्षत्र के दिन भगवान शिव और माता पार्वती की संयुक्त अर्चना करें। प्रतिदिन गायत्री मंत्र का जाप करें।';
    }
    if (reqId === 'match-req-2026-001' || remedies.includes('Rohini') || remedies.includes('Sankalpa')) {
      if (lang === 'ta') {
        return 'ரோகிணி நட்சத்திரத்தன்று சிவபெருமான் மற்றும் பார்வதி தேவிக்கு தம்பதியராய் சங்கல்பம் செய்து அர்ச்சனை செய்யவும். சுக்ல பட்ச ஏகாதசியில் விரதம் இருப்பது நன்று.';
      }
      if (lang === 'kn') {
        return 'ರೋಹಿಣಿ ನಕ್ಷತ್ರದಂದು ಶಿವ-ಪಾರ್ವತಿಯರಿಗೆ ಜಂಟಿ ಸಂಕಲ್ಪ ಮತ್ತು ಅರ್ಚನೆ ನೆರವೇರಿಸಿ. ಶುಕ್ಲ ಏಕಾದಶಿಯಂದು ಉಪವಾಸ ಶ್ರೇಯಸ್ಕರ.';
      }
      if (lang === 'hi') {
        return 'रोहिणी नक्षत्र के दिन भगवान शिव और माता पार्वती की संयुक्त संकल्प सहित अर्चना करें। शुक्ल एकादशी का व्रत रखना कल्याणकारी रहेगा।';
      }
    }
    return remedies;
  };

  // Bride (Female - Left Side) & Groom (Male - Right Side) Form State
  // Only prefill the logged-in user's own details for Client accounts (never for Super Admin / Company staff)
  const prefillSelf = user?.role === 'client';
  const isUserFemale = user?.gender === 'female';
  const prefillGirl = prefillSelf && isUserFemale;
  const prefillBoy = prefillSelf && !isUserFemale;
  const [girl, setGirl] = useState({
    name: prefillGirl ? (user?.name || '') : '',
    gender: 'female',
    dob: prefillGirl ? (user?.dob || '') : '',
    dobTime: prefillGirl ? (user?.dobTime || '10:30') : '10:30',
    dobPlace: prefillGirl ? (user?.dobPlace || '') : '',
    state: prefillGirl ? (user?.state || '') : '',
    country: prefillGirl ? (user?.country || '') : '',
    lat: prefillGirl && Number.isFinite(Number(user?.lat)) ? Number(user.lat) : 11.6643,
    lon: prefillGirl && Number.isFinite(Number(user?.lon)) ? Number(user.lon) : 78.1460,
    utcOffset: prefillGirl && Number.isFinite(Number(user?.utcOffset)) ? Number(user.utcOffset) : 5.5,
    coordLocked: Boolean(prefillGirl && user?.dobPlace && Number.isFinite(Number(user?.lat))),
  });

  const [boy, setBoy] = useState({
    name: prefillBoy ? (user?.name || '') : '',
    gender: 'male',
    dob: prefillBoy ? (user?.dob || '') : '',
    dobTime: prefillBoy ? (user?.dobTime || '09:15') : '09:15',
    dobPlace: prefillBoy ? (user?.dobPlace || '') : '',
    state: prefillBoy ? (user?.state || '') : '',
    country: prefillBoy ? (user?.country || '') : '',
    lat: prefillBoy && Number.isFinite(Number(user?.lat)) ? Number(user.lat) : 13.0827,
    lon: prefillBoy && Number.isFinite(Number(user?.lon)) ? Number(user.lon) : 80.2707,
    utcOffset: prefillBoy && Number.isFinite(Number(user?.utcOffset)) ? Number(user.utcOffset) : 5.5,
    coordLocked: Boolean(prefillBoy && user?.dobPlace && Number.isFinite(Number(user?.lat))),
  });

  // 12-Hour Time States for Matchmaking (same as in Horoscope)
  const [girlTimeState, setGirlTimeState] = useState({ hour: '10', minute: '30', second: '00', period: 'AM' });
  const [boyTimeState, setBoyTimeState] = useState({ hour: '09', minute: '15', second: '00', period: 'AM' });

  // Worldwide Birth City / Place inputs for Matchmaking
  const [girlCityInput, setGirlCityInput] = useState(prefillGirl ? (user?.dobPlace || '') : '');
  const [boyCityInput, setBoyCityInput] = useState(prefillBoy ? (user?.dobPlace || '') : '');

  const updateGirlTimePart = (field, val) => {
    const next = { ...girlTimeState, [field]: val };
    setGirlTimeState(next);
    const t24 = convertTo24Hour(next.hour, next.minute, next.second, next.period);
    setGirl(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const toggleGirlPeriod = () => {
    const nextPeriod = girlTimeState.period === 'AM' ? 'PM' : 'AM';
    const next = { ...girlTimeState, period: nextPeriod };
    setGirlTimeState(next);
    const t24 = convertTo24Hour(next.hour, next.minute, next.second, next.period);
    setGirl(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const updateBoyTimePart = (field, val) => {
    const next = { ...boyTimeState, [field]: val };
    setBoyTimeState(next);
    const t24 = convertTo24Hour(next.hour, next.minute, next.second, next.period);
    setBoy(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const toggleBoyPeriod = () => {
    const nextPeriod = boyTimeState.period === 'AM' ? 'PM' : 'AM';
    const next = { ...boyTimeState, period: nextPeriod };
    setBoyTimeState(next);
    const t24 = convertTo24Hour(next.hour, next.minute, next.second, next.period);
    setBoy(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  // Astrologer Selection & Client Query
  const [availableAstrologers, setAvailableAstrologers] = useState([]);
  const [selectedAstroId, setSelectedAstroId] = useState('');
  const [clientQuery, setClientQuery] = useState('');

  // Subscription & Requests State (Only Super Admin bypasses subscription; Astrologers & Clients are subscription-based)
  const isCompanyStaff = user?.role === 'company';
  const isSuperAdmin = isCompanyStaff && user?.adminLevel !== 'admin';
  const [isSubscribed, setIsSubscribed] = useState(isSuperAdmin);
  const hasFullAccess = isSuperAdmin || isSubscribed;

  // Saved Client Search (Super Admin / Company Admin) for Bride & Groom quick autofill
  const [directoryClients, setDirectoryClients] = useState(() => (Array.isArray(savedClients) ? savedClients : []));
  const [brideClientQuery, setBrideClientQuery] = useState('');
  const [showBrideClientDropdown, setShowBrideClientDropdown] = useState(false);
  const brideClientBoxRef = useRef(null);

  const [groomClientQuery, setGroomClientQuery] = useState('');
  const [showGroomClientDropdown, setShowGroomClientDropdown] = useState(false);
  const groomClientBoxRef = useRef(null);

  useEffect(() => {
    if (Array.isArray(savedClients)) {
      setDirectoryClients(savedClients);
    }
  }, [savedClients]);

  useEffect(() => {
    function handleClientOutsideClick(e) {
      if (brideClientBoxRef.current && !brideClientBoxRef.current.contains(e.target)) {
        setShowBrideClientDropdown(false);
      }
      if (groomClientBoxRef.current && !groomClientBoxRef.current.contains(e.target)) {
        setShowGroomClientDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClientOutsideClick);
    return () => document.removeEventListener('mousedown', handleClientOutsideClick);
  }, []);

  const getFilteredClientsForSide = (query, expectedGender) => {
    const all = Array.isArray(directoryClients) ? directoryClients : [];
    const target = (expectedGender || '').toLowerCase();
    const matchesGender = (cl) => {
      const g = (cl.gender || '').trim().toLowerCase();
      if (!target) return true;
      if (target === 'female') return g === 'female' || g === 'f' || g === 'girl' || g === 'bride';
      if (target === 'male') return g === 'male' || g === 'm' || g === 'boy' || g === 'groom';
      return g === target;
    };
    const byGender = all.filter(matchesGender);
    const q = (query || '').trim().toLowerCase();
    if (!q) return byGender.slice(0, 15);
    const matched = byGender.filter((c) => (
      (c.name || '').toLowerCase().includes(q)
      || String(c.mobile || c.phone || '').toLowerCase().includes(q)
      || String(c.clientCode || c.id || '').toLowerCase().includes(q)
      || String(c.dobPlace || c.placeName || c.city || '').toLowerCase().includes(q)
      || String(c.dob || '').toLowerCase().includes(q)
    ));
    return matched.slice(0, 20);
  };

  const applySavedClientToSide = async (cl, side) => {
    if (!cl) return;
    const rawDob = cl.dob ? String(cl.dob).slice(0, 10) : '';
    const parsedTime = parse12HourTime(cl.dobTime12 || cl.dobTime || (side === 'bride' ? '10:30:00 AM' : '09:15:00 AM'));
    const t24 = convertTo24Hour(parsedTime.hour, parsedTime.minute, parsedTime.second, parsedTime.period);
    const t12 = `${parsedTime.hour}:${parsedTime.minute}:${parsedTime.second} ${parsedTime.period}`;
    const place = cl.placeName || cl.dobPlace || cl.city || '';
    const rawLat = cl.lat ?? cl.latitude;
    const rawLon = cl.lon ?? cl.longitude;
    const hasSavedCoords = rawLat !== '' && rawLat != null && rawLon !== '' && rawLon != null
      && Number.isFinite(Number(rawLat)) && Number.isFinite(Number(rawLon));
    const latVal = hasSavedCoords ? Number(rawLat) : (side === 'bride' ? 11.6643 : 13.0827);
    const lonVal = hasSavedCoords ? Number(rawLon) : (side === 'bride' ? 78.1460 : 80.2707);
    const tzVal = cl.utcOffset !== '' && cl.utcOffset != null && Number.isFinite(Number(cl.utcOffset))
      ? Number(cl.utcOffset)
      : 5.5;
    const stateVal = typeof cl.state === 'object' && cl.state !== null ? (cl.state.name || '') : (cl.state || '');
    const countryVal = typeof cl.country === 'object' && cl.country !== null ? (cl.country.name || '') : (cl.country || '');

    if (side === 'bride') {
      setGirlTimeState(parsedTime);
      setGirlCityInput(place);
      setGirl((prev) => ({
        ...prev,
        name: cl.name || '',
        gender: 'female',
        dob: rawDob,
        dobTime: t24,
        dobTime12: t12,
        dobPlace: place,
        state: stateVal,
        country: countryVal,
        lat: latVal,
        lon: lonVal,
        utcOffset: tzVal,
        coordLocked: hasSavedCoords,
      }));
      setBrideClientQuery(cl.name || '');
      setShowBrideClientDropdown(false);
    } else {
      setBoyTimeState(parsedTime);
      setBoyCityInput(place);
      setBoy((prev) => ({
        ...prev,
        name: cl.name || '',
        gender: 'male',
        dob: rawDob,
        dobTime: t24,
        dobTime12: t12,
        dobPlace: place,
        state: stateVal,
        country: countryVal,
        lat: latVal,
        lon: lonVal,
        utcOffset: tzVal,
        coordLocked: hasSavedCoords,
      }));
      setGroomClientQuery(cl.name || '');
      setShowGroomClientDropdown(false);
    }

    // If the saved client record had a place name without stored coordinates, auto-resolve worldwide
    if (!hasSavedCoords && place) {
      try {
        const res = await API.searchGlobalCities(place, 1);
        const hit = res?.cities?.[0];
        if (hit && Number.isFinite(Number(hit.lat)) && Number.isFinite(Number(hit.lon))) {
          const patch = {
            state: hit.state || stateVal,
            country: hit.country || countryVal,
            lat: Number(hit.lat),
            lon: Number(hit.lon),
            utcOffset: Number.isFinite(Number(hit.utcOffset)) ? Number(hit.utcOffset) : tzVal,
            coordLocked: true,
          };
          if (side === 'bride') {
            setGirl((prev) => (prev.dobPlace === place ? { ...prev, ...patch } : prev));
          } else {
            setBoy((prev) => (prev.dobPlace === place ? { ...prev, ...patch } : prev));
          }
        }
      } catch {
        // non-fatal
      }
    }
  };
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  // Self-check results (for subscribed users)
  const [selfResult, setSelfResult] = useState(null);
  const [calculatingSelf, setCalculatingSelf] = useState(false);
  const [standaloneStars, setStandaloneStars] = useState(null);
  const [findingStars, setFindingStars] = useState(false);
  const [sendAfterSelfReview, setSendAfterSelfReview] = useState(false);
  const [selfResultTab, setSelfResultTab] = useState('tamil'); // 14 tabs
  const [selfViewMode, setSelfViewMode] = useState(() => (isSuperAdmin ? 'all14' : 'tabs')); // 'all14' | 'tabs'
  const [openSelfSections, setOpenSelfSections] = useState({
    1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true,
    8: true, 9: true, 10: true, 11: true, 12: true, 13: true, 14: true,
  });
  const toggleSelfSection = (num) => setOpenSelfSections((prev) => ({ ...prev, [num]: !prev[num] }));
  const expandAllSelfSections = () => setOpenSelfSections({
    1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true,
    8: true, 9: true, 10: true, 11: true, 12: true, 13: true, 14: true,
  });
  const collapseAllSelfSections = () => setOpenSelfSections({
    1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false,
    8: false, 9: false, 10: false, 11: false, 12: false, 13: false, 14: false,
  });
  const jumpToSelfSection = (num) => {
    setSelfViewMode('all14');
    setOpenSelfSections((prev) => ({ ...prev, [num]: true }));
    setTimeout(() => {
      const el = document.getElementById(`km-match-section-${num}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };
  const [reqTabs, setReqTabs] = useState({}); // reqId -> 'tamil' | 'ashtakoota'
  const mapMatchSubKey = (tabId) => {
    if (tabId === 'tamil') return 'matchmaking.tamil';
    if (tabId === 'ashtakoota') return 'matchmaking.ashtakoota';
    if (tabId === 'guja_dasha') return 'matchmaking.chevvai';
    if (tabId === 'rahu_ketu') return 'matchmaking.rahu';
    if (tabId === 'puthrasthanam') return 'matchmaking.puthrasthanam';
    if (tabId === 'paksha') return 'matchmaking.paksha';
    if (tabId === 'mars_venus') return 'matchmaking.mars_venus';
    if (tabId === 'shashtashtagam') return 'matchmaking.shashtashtagam';
    if (tabId === 'chandran') return 'matchmaking.chandran';
    if (tabId === 'guru') return 'matchmaking.guru';
    if (tabId === 'dasa_sandhi') return 'matchmaking.dasa_sandhi';
    if (tabId === 'matching_nakshatras') return 'matchmaking.matching_nakshatras';
    if (tabId === 'paavasamyam') return 'matchmaking.paavasamyam';
    if (tabId === 'vainasigam') return 'matchmaking.vainasigam';
    return null;
  };
  const activeMatchSubKey = mapMatchSubKey(selfResultTab);
  const activeMatchSubAllowed = !activeMatchSubKey || !hasSubFeatureAccess || hasSubFeatureAccess(activeMatchSubKey);

  // Feedback banner
  const [actionMessage, setActionMessage] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoadingRequests(true);
      // 1. Fetch available astrologers
      const astros = await API.getAvailableAstrologers();
      setAvailableAstrologers(astros || []);

      // 2. Fetch my requests & subscription status
      const myReqData = await API.getMyMatchmakingRequests();
      setIsSubscribed(isSuperAdmin || Boolean(myReqData?.isSubscribed));
      setRequests(myReqData?.requests || []);

      // 3. For Super Admin / Company Admin: fetch all registered clients for Bride & Groom quick search
      if (isCompanyStaff && (!Array.isArray(savedClients) || savedClients.length === 0)) {
        try {
          const allClients = await API.getCompanyClients();
          if (Array.isArray(allClients)) {
            setDirectoryClients(allClients);
          }
        } catch {
          // non-fatal
        }
      }

      // Default selected astrologer (prefer client's referral code if any)
      if (astros && astros.length > 0) {
        const refAstro = astros.find(
          (a) => a.referralCode === user?.astrologerReferralCode || a.id === user?.astrologerReferralCode
        );
        setSelectedAstroId(refAstro ? refAstro.id : astros[0].id);
      }
    } catch (err) {
      console.error('Error loading matchmaking data:', err);
    } finally {
      setLoadingRequests(false);
    }
  };

  // Shared Thirukanitha enrichment so Star, Rasi, Pada (moonPada) & Lagna match Horoscope Details 100%
  const enrichForMatch = (p) => {
    if (!p?.dob) return p;
    try {
      const h = calculateThirukanithaHoroscope({
        name: p.name || 'Native',
        dob: p.dob,
        dobTime: p.dobTime || p.time || '12:00',
        city: p.dobPlace || p.city || 'Chennai',
        placeName: p.dobPlace || p.city || 'Chennai',
        lat: Number.isFinite(Number(p.lat)) ? Number(p.lat) : 13.0827,
        lon: Number.isFinite(Number(p.lon)) ? Number(p.lon) : 80.2707,
        utcOffset: Number.isFinite(Number(p.utcOffset)) ? Number(p.utcOffset) : 5.5,
      });
      const nakEn = h?.summary?.nakshatraEn || '';
      const rasiEn = h?.summary?.moonSignEn || '';
      const padaNum = Number(h?.summary?.moonPada || h?.summary?.pada) || 1;
      if (nakEn) {
        return {
          ...p,
          time: p.dobTime || p.time || '12:00',
          star: nakEn,
          nakshatra: nakEn,
          starNakshatra: nakEn,
          pada: padaNum,
          padam: padaNum,
          moonPada: padaNum,
          rasi: rasiEn,
          rashi: rasiEn,
          moonSign: rasiEn,
          lagna: h?.summary?.lagnaEn || p.lagna,
        };
      }
    } catch {}
    return p;
  };

  const handleFindMatchingStars = async (role = 'female') => {
    setFindingStars(true);
    setActionMessage(null);
    try {
      const targetPerson = enrichForMatch(role === 'female' ? girl : boy);
      const res = await API.findMatchingNakshatras(targetPerson, role);
      setStandaloneStars(res);
    } catch (err) {
      setActionMessage({ type: 'error', text: 'Failed to scan matching Nakshatras: ' + err.message });
    } finally {
      setFindingStars(false);
    }
  };

  // Toggle Subscription
  const handleToggleSubscription = async () => {
    setSubscribing(true);
    setActionMessage(null);
    try {
      const res = await API.toggleMatchmakingSubscription({ subscribed: !isSubscribed });
      setIsSubscribed(res.isSubscribed);
      setActionMessage({
        type: 'success',
        text: res.isSubscribed
          ? '🎉 Instant Self-Check Subscription activated! You can now calculate 36 Gunas instantly below.'
          : 'Subscription paused. Matchmaking requests will now be reviewed by your chosen astrologer.',
      });
    } catch (err) {
      setActionMessage({ type: 'error', text: 'Failed to update subscription: ' + err.message });
    } finally {
      setSubscribing(false);
    }
  };

  // Subscribed / Privileged User: Calculate Match by Themselves
  const handleSelfCalculate = async (e) => {
    if (e) e.preventDefault();
    if (!hasFullAccess) return;

    setCalculatingSelf(true);
    setActionMessage(null);
    try {
      const res = await API.calculateMatchSelf(enrichForMatch(boy), enrichForMatch(girl));
      setSelfResult(res);
      try { window.dispatchEvent(new Event('astrojit-subscription-updated')); } catch {}
      API.trackActivity({
        module: 'matchmaking',
        action: 'MATCHMAKING_GENERATED',
        targetId: `${boy?.name || 'Groom'} & ${girl?.name || 'Bride'}`,
        summary: `Generated Marriage Matchmaking for ${boy?.name || 'Groom'} (${boy?.dob || '—'}) & ${girl?.name || 'Bride'} (${girl?.dob || '—'}) • Score: ${res?.totalScore ?? '—'}/36`,
      }).catch(() => {});
      setActionMessage({
        type: 'success',
        text: `Self-check complete! Compatibility score: ${res.totalScore}/36 (${res.compatibility}). You can now request an astrologer for expert review and remedial advice below.`,
      });
    } catch (err) {
      setActionMessage({ type: 'error', text: 'Error calculating match: ' + err.message });
    } finally {
      setCalculatingSelf(false);
    }
  };

  // Request Astrologer to Review / Calculate Match
  const handleRequestAstrologer = async (e) => {
    if (e) e.preventDefault();
    if (!selectedAstroId) {
      alert('Please select an Astrologer to review the match.');
      return;
    }

    setSubmittingRequest(true);
    setActionMessage(null);
    try {
      const payload = {
        boy: enrichForMatch(boy),
        girl: enrichForMatch(girl),
        astrologerId: selectedAstroId,
        clientQuery: clientQuery.trim() || 'Please examine the 36 Gunas compatibility and Manglik Dosha alignment.',
        source: selfResult ? 'self_check_review' : 'client_request',
        precalculatedReport: selfResult || null,
      };

      const res = await API.requestMatchmaking(payload);
      setActionMessage({
        type: 'success',
        text: res.message || 'Matchmaking request successfully sent to the astrologer!',
      });
      setSendAfterSelfReview(false);
      setClientQuery('');
      // Refresh requests list
      const myReqData = await API.getMyMatchmakingRequests();
      setRequests(myReqData?.requests || []);
    } catch (err) {
      setActionMessage({ type: 'error', text: 'Failed to send request: ' + err.message });
    } finally {
      setSubmittingRequest(false);
    }
  };

  return (
    <div className="space-y-5 sm:space-y-7 max-w-5xl mx-auto">
      {/* 1. Header Banner */}
      <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-orange-50 dark:from-rose-950/45 dark:via-indigo-950/50 dark:to-slate-900/80 border border-rose-200/80 dark:border-rose-800/50 p-4 sm:p-6 rounded-2xl shadow-xs">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-rose-950 dark:text-rose-200 flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-600 fill-rose-600/20" />
              {MATCH_I18N.pageTitle[lang] || MATCH_I18N.pageTitle.en}
            </h2>
            <p className="text-xs text-slate-600 dark:text-stone-400 mt-0.5">
              {MATCH_I18N.pageSubtitle[lang] || MATCH_I18N.pageSubtitle.en}
            </p>
          </div>

          {/* Subscription Status Badge */}
          <div className="flex items-center gap-2 self-stretch md:self-auto justify-between md:justify-end">
            {isSuperAdmin ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60">
                <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                {lang === 'ta' ? 'சூப்பர் அட்மின் முழு அணுகல்' : 'Super Admin Full Access'}
              </span>
            ) : isSubscribed ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60">
                <Star className="w-3.5 h-3.5 text-amber-600 fill-amber-500" />
                {MATCH_I18N.subscribedModeBadge[lang] || MATCH_I18N.subscribedModeBadge.en}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-700">
                <Lock className="w-3.5 h-3.5 text-slate-500 dark:text-stone-400" />
                {MATCH_I18N.standardModeBadge[lang] || MATCH_I18N.standardModeBadge.en}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* 2. Notification / Feedback Banner */}
      {actionMessage && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            actionMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-900 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {actionMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{actionMessage.text}</span>
          </div>
          <button
            onClick={() => setActionMessage(null)}
            className="text-slate-400 hover:text-slate-600 font-bold ml-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 3. Subscription Banner & Toggle (Hidden only for Super Admin; shown for Astrologers & Clients) */}
      {!isSuperAdmin && (
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-start gap-3">
          <div className={`p-2.5 rounded-xl ${isSubscribed ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400' : 'bg-slate-100 dark:bg-stone-800/80 text-slate-600 dark:text-stone-400'}`}>
            {isSubscribed ? <Unlock className="w-5 h-5 text-amber-600" /> : <Lock className="w-5 h-5 text-slate-500 dark:text-stone-400" />}
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
              {isSubscribed
                ? (MATCH_I18N.subscribedModeBadge[lang] || MATCH_I18N.subscribedModeBadge.en)
                : (MATCH_I18N.subscribeTitle[lang] || MATCH_I18N.subscribeTitle.en)}
              {isSubscribed && (
                <span className="text-[10px] bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.2 rounded-full border border-emerald-300 dark:border-emerald-700/60">
                  Active
                </span>
              )}
            </h4>
            <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5 max-w-xl">
              {isSubscribed
                ? (lang === 'kn'
                    ? 'ನೀವು ತಕ್ಷಣವೇ ಪೂರ್ಣ ಹೊಂದಾಣಿಕೆ ಫಲಿತಾಂಶಗಳನ್ನು ವೀಕ್ಷಿಸಬಹುದು ಮತ್ತು ಜ್ಯೋತಿಷಿಗಳಿಗೆ ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಕಳುಹಿಸಬಹುದು.'
                    : lang === 'ta'
                    ? 'முழுப் பொருத்த முடிவுகளையும் சுயமாகக் கணக்கிட்டு, தேவையானால் ஜோதிடருக்கும் அனுப்பலாம்.'
                    : 'Calculate marriage compatibility instantly and optionally send to an astrologer for expert guidance.')
                : (MATCH_I18N.subscribeDesc[lang] || MATCH_I18N.subscribeDesc.en)}
            </p>
          </div>
        </div>

        <button
          onClick={handleToggleSubscription}
          disabled={subscribing}
          className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5 ${
            isSubscribed
              ? 'bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 border border-slate-300 dark:border-stone-600'
              : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-amber-500/20'
          }`}
        >
          {subscribing ? (
            <Sparkles className="w-4 h-4 animate-spin" />
          ) : isSubscribed ? (
            MATCH_I18N.unsubscribeBtn[lang] || MATCH_I18N.unsubscribeBtn.en
          ) : (
            <>
              <Star className="w-3.5 h-3.5 fill-current" />
              {MATCH_I18N.subscribeBtn[lang] || MATCH_I18N.subscribeBtn.en}
            </>
          )}
        </button>
      </div>
      )}

      {/* 4. Birth Coordinate Input Forms (Bride/Female Left & Groom/Male Right) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Bride Form (Female - Left Side Default) */}
        <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/50 p-4 sm:p-5 rounded-2xl shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-rose-50 dark:border-rose-900/30">
            <h3 className="font-bold text-rose-900 dark:text-rose-300 text-sm flex items-center gap-1.5">
              <User className="w-4 h-4 text-rose-600" /> {MATCH_I18N.brideHeading[lang] || MATCH_I18N.brideHeading.en}
            </h3>
            {isCompanyStaff && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/50">
                {lang === 'ta' ? 'பெண்' : 'female'}
              </span>
            )}
          </div>

          {isCompanyStaff && (
            <div className="relative" ref={brideClientBoxRef}>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-rose-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={brideClientQuery}
                  onChange={(e) => { setBrideClientQuery(e.target.value); setShowBrideClientDropdown(true); }}
                  onFocus={() => setShowBrideClientDropdown(true)}
                  onKeyDown={(e) => { if (e.key === 'Escape') setShowBrideClientDropdown(false); }}
                  placeholder={lang === 'ta' ? 'சேமித்த மணமகள் விவரத்தைத் தேடு (பெயர் / மொபைல் / ID)...' : 'Search saved Bride client (name / mobile / ID)...'}
                  autoComplete="off"
                  className="w-full bg-rose-50/40 dark:bg-stone-900/70 border border-rose-200 dark:border-rose-800/50 rounded-xl pl-8 pr-8 py-2 text-xs font-medium text-slate-900 dark:text-stone-100 placeholder:text-slate-400 focus:outline-none focus:border-rose-500"
                />
                {brideClientQuery && (
                  <button
                    type="button"
                    onClick={() => { setBrideClientQuery(''); setShowBrideClientDropdown(false); }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 cursor-pointer"
                    title={lang === 'ta' ? 'அழி' : 'Clear'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {showBrideClientDropdown && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-xl shadow-xl z-40 max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800">
                  {(() => {
                    const list = getFilteredClientsForSide(brideClientQuery, 'female');
                    if (list.length === 0) {
                      return (
                        <div className="px-3 py-2.5 text-[11px] text-slate-400 text-center">
                          {lang === 'ta' ? 'மணமகள் (பெண்) வாடிக்கையாளர் இல்லை' : 'No saved Bride (female) client found'}
                        </div>
                      );
                    }
                    return list.map((cl) => (
                      <button
                        key={cl.id || `${cl.name}-${cl.mobile}`}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); applySavedClientToSide(cl, 'bride'); }}
                        className="w-full text-left px-3 py-2 text-[11px] flex items-center justify-between gap-2 hover:bg-rose-50 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900 dark:text-stone-100 truncate">
                            {cl.name} {cl.mobile ? `(${cl.mobile})` : ''}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-stone-400 truncate">
                            {[cl.clientCode, cl.placeName || cl.dobPlace || cl.city].filter(Boolean).join(' • ') || '—'}
                          </div>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-stone-400 shrink-0">
                          {cl.dob ? formatDobDDMMYYYY(cl.dob) : ''}
                        </span>
                      </button>
                    ));
                  })()}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
              {MATCH_I18N.fullName[lang] || 'Full Name'} *
            </label>
            <input
              type="text"
              required
              placeholder={MATCH_I18N.fullName[lang] || "Enter Bride's Full Name"}
              value={girl.name}
              onChange={(e) => setGirl({ ...girl, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-rose-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
                {MATCH_I18N.dob[lang] || 'Date of Birth'} *
              </label>
              <input
                type="date"
                max={getTodayIsoLocal()}
                required
                value={girl.dob}
                onChange={(e) => {
                  if (isFutureDob(e.target.value)) return;
                  setGirl({ ...girl, dob: e.target.value });
                }}
                className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-rose-500"
              />
            </div>

            {/* Birth Time (12-Hour AM/PM format, same as in Horoscope) */}
            <div>
              <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
                <Clock className="w-3 h-3 inline mr-1 text-rose-600" />
                {lang === 'ta' ? 'பிறந்த நேரம் (12-மணி AM/PM)' : 'Birth Time (12-Hour AM/PM)'} *
              </label>
              <div className="flex flex-wrap items-center gap-1">
                <select
                  value={girlTimeState.hour}
                  onChange={e => updateGirlTimePart('hour', e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none focus:border-rose-500"
                >
                  {HOURS_12.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                <span className="font-bold text-slate-400">:</span>
                <select
                  value={girlTimeState.minute}
                  onChange={e => updateGirlTimePart('minute', e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none focus:border-rose-500"
                >
                  {MINUTES_60.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <span className="font-bold text-slate-400">:</span>
                <select
                  value={girlTimeState.second}
                  onChange={e => updateGirlTimePart('second', e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none focus:border-rose-500"
                >
                  {SECONDS_60.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={toggleGirlPeriod}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer shadow-2xs ${
                    girlTimeState.period === 'PM'
                      ? 'bg-rose-700 text-white border border-rose-700'
                      : 'bg-amber-600 text-white border border-amber-600'
                  }`}
                >
                  {girlTimeState.period}
                </button>
              </div>
            </div>
          </div>

          {/* Birth City / Place - Worldwide Global Search (250 countries, 148,000+ cities) */}
          <div>
            <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
              <MapPin className="w-3 h-3 inline mr-1 text-rose-600" />
              {MATCH_I18N.pob[lang] || 'Birth Place / City'} *
            </label>
            <GlobalCitySearchInput
              value={girlCityInput}
              lat={girl.lat}
              lon={girl.lon}
              utcOffset={girl.utcOffset}
              state={girl.state}
              country={girl.country}
              coordLocked={girl.coordLocked}
              required
              accent="rose"
              lang={lang}
              placeholder={lang === 'ta' ? 'உலகில் எந்த ஊரையும் தேடுங்கள் (எ.கா. Hosur, Dubai, London)...' : 'Search any city worldwide (Hosur, Dubai, London)...'}
              inputClassName="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 pr-8 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-rose-500"
              onChangeText={(val) => {
                setGirlCityInput(val);
                setGirl(prev => ({
                  ...prev,
                  dobPlace: val,
                  coordLocked: false,
                }));
              }}
              onSelectCity={(city) => {
                setGirlCityInput(city.name);
                setGirl(prev => ({
                  ...prev,
                  dobPlace: city.name,
                  state: city.state || '',
                  country: city.country || '',
                  lat: city.lat,
                  lon: city.lon,
                  utcOffset: city.utcOffset,
                  coordLocked: true,
                }));
              }}
            />
          </div>
        </div>

        {/* Groom Form (Male - Right Side Default) */}
        <div className="bg-white dark:bg-[#1E1815] border border-indigo-200/80 dark:border-indigo-800/50 p-4 sm:p-5 rounded-2xl shadow-xs space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-indigo-50 dark:border-indigo-900/30">
            <h3 className="font-bold text-indigo-900 dark:text-indigo-300 text-sm flex items-center gap-1.5">
              <User className="w-4 h-4 text-indigo-600" /> {MATCH_I18N.groomHeading[lang] || MATCH_I18N.groomHeading.en}
            </h3>
            {isCompanyStaff && (
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/50">
                {lang === 'ta' ? 'ஆண்' : 'male'}
              </span>
            )}
          </div>

          {isCompanyStaff && (
            <div className="relative" ref={groomClientBoxRef}>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={groomClientQuery}
                  onChange={(e) => { setGroomClientQuery(e.target.value); setShowGroomClientDropdown(true); }}
                  onFocus={() => setShowGroomClientDropdown(true)}
                  onKeyDown={(e) => { if (e.key === 'Escape') setShowGroomClientDropdown(false); }}
                  placeholder={lang === 'ta' ? 'சேமித்த மணமகன் விவரத்தைத் தேடு (பெயர் / மொபைல் / ID)...' : 'Search saved Groom client (name / mobile / ID)...'}
                  autoComplete="off"
                  className="w-full bg-indigo-50/40 dark:bg-stone-900/70 border border-indigo-200 dark:border-indigo-800/50 rounded-xl pl-8 pr-8 py-2 text-xs font-medium text-slate-900 dark:text-stone-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
                />
                {groomClientQuery && (
                  <button
                    type="button"
                    onClick={() => { setGroomClientQuery(''); setShowGroomClientDropdown(false); }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 cursor-pointer"
                    title={lang === 'ta' ? 'அழி' : 'Clear'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {showGroomClientDropdown && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-indigo-800/50 rounded-xl shadow-xl z-40 max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800">
                  {(() => {
                    const list = getFilteredClientsForSide(groomClientQuery, 'male');
                    if (list.length === 0) {
                      return (
                        <div className="px-3 py-2.5 text-[11px] text-slate-400 text-center">
                          {lang === 'ta' ? 'மணமகன் (ஆண்) வாடிக்கையாளர் இல்லை' : 'No saved Groom (male) client found'}
                        </div>
                      );
                    }
                    return list.map((cl) => (
                      <button
                        key={cl.id || `${cl.name}-${cl.mobile}`}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); applySavedClientToSide(cl, 'groom'); }}
                        className="w-full text-left px-3 py-2 text-[11px] flex items-center justify-between gap-2 hover:bg-indigo-50 dark:hover:bg-stone-800 cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-900 dark:text-stone-100 truncate">
                            {cl.name} {cl.mobile ? `(${cl.mobile})` : ''}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-stone-400 truncate">
                            {[cl.clientCode, cl.placeName || cl.dobPlace || cl.city].filter(Boolean).join(' • ') || '—'}
                          </div>
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 dark:text-stone-400 shrink-0">
                          {cl.dob ? formatDobDDMMYYYY(cl.dob) : ''}
                        </span>
                      </button>
                    ));
                  })()}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
              {MATCH_I18N.fullName[lang] || 'Full Name'} *
            </label>
            <input
              type="text"
              required
              placeholder={MATCH_I18N.fullName[lang] || "Enter Groom's Full Name"}
              value={boy.name}
              onChange={(e) => setBoy({ ...boy, name: e.target.value })}
              className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
                {MATCH_I18N.dob[lang] || 'Date of Birth'} *
              </label>
              <input
                type="date"
                max={getTodayIsoLocal()}
                required
                value={boy.dob}
                onChange={(e) => {
                  if (isFutureDob(e.target.value)) return;
                  setBoy({ ...boy, dob: e.target.value });
                }}
                className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Birth Time (12-Hour AM/PM format, same as in Horoscope) */}
            <div>
              <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
                <Clock className="w-3 h-3 inline mr-1 text-indigo-600" />
                {lang === 'ta' ? 'பிறந்த நேரம் (12-மணி AM/PM)' : 'Birth Time (12-Hour AM/PM)'} *
              </label>
              <div className="flex flex-wrap items-center gap-1">
                <select
                  value={boyTimeState.hour}
                  onChange={e => updateBoyTimePart('hour', e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none focus:border-indigo-500"
                >
                  {HOURS_12.map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
                <span className="font-bold text-slate-400">:</span>
                <select
                  value={boyTimeState.minute}
                  onChange={e => updateBoyTimePart('minute', e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none focus:border-indigo-500"
                >
                  {MINUTES_60.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
                <span className="font-bold text-slate-400">:</span>
                <select
                  value={boyTimeState.second}
                  onChange={e => updateBoyTimePart('second', e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none focus:border-indigo-500"
                >
                  {SECONDS_60.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={toggleBoyPeriod}
                  className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer shadow-2xs ${
                    boyTimeState.period === 'PM'
                      ? 'bg-indigo-700 text-white border border-indigo-700'
                      : 'bg-amber-600 text-white border border-amber-600'
                  }`}
                >
                  {boyTimeState.period}
                </button>
              </div>
            </div>
          </div>

          {/* Birth City / Place - Worldwide Global Search (250 countries, 148,000+ cities) */}
          <div>
            <label className="text-slate-600 dark:text-stone-400 font-semibold block mb-1">
              <MapPin className="w-3 h-3 inline mr-1 text-indigo-600" />
              {MATCH_I18N.pob[lang] || 'Birth Place / City'} *
            </label>
            <GlobalCitySearchInput
              value={boyCityInput}
              lat={boy.lat}
              lon={boy.lon}
              utcOffset={boy.utcOffset}
              state={boy.state}
              country={boy.country}
              coordLocked={boy.coordLocked}
              required
              accent="indigo"
              lang={lang}
              placeholder={lang === 'ta' ? 'உலகில் எந்த ஊரையும் தேடுங்கள் (எ.கா. Hosur, Dubai, London)...' : 'Search any city worldwide (Hosur, Dubai, London)...'}
              inputClassName="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 pr-8 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
              onChangeText={(val) => {
                setBoyCityInput(val);
                setBoy(prev => ({
                  ...prev,
                  dobPlace: val,
                  coordLocked: false,
                }));
              }}
              onSelectCity={(city) => {
                setBoyCityInput(city.name);
                setBoy(prev => ({
                  ...prev,
                  dobPlace: city.name,
                  state: city.state || '',
                  country: city.country || '',
                  lat: city.lat,
                  lon: city.lon,
                  utcOffset: city.utcOffset,
                  coordLocked: true,
                }));
              }}
            />
          </div>
        </div>
      </div>

      {/* 5. Action Panel (Subscribed Instant Check OR Request Astrologer) */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        {isSubscribed ? (
          /* SUBSRIBED MODE: Can calculate by themselves */
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-2 text-xs text-emerald-800 dark:text-emerald-300 font-semibold bg-emerald-50 dark:bg-emerald-950/35 py-2 px-3 rounded-xl border border-emerald-200 dark:border-emerald-800/50">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                {lang === 'kn'
                  ? 'ಚಂದಾದಾರರಾಗಿ ನೀವು ತಕ್ಷಣದ ಸ್ವಯಂ ಪರಿಶೀಲನಾ ಸೌಲಭ್ಯವನ್ನು ಹೊಂದಿದ್ದೀರಿ:'
                  : lang === 'ta'
                  ? 'சந்தாதாரராகிய நீங்கள் உடனடியாக சுயமாக பொருத்தம் பார்க்கலாம்:'
                  : 'Instant self-matching unlocked as a subscriber. Click below to generate report:'}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                onClick={handleSelfCalculate}
                disabled={calculatingSelf}
                className="bg-gradient-to-r from-rose-500 via-amber-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-bold px-8 py-3 rounded-xl text-sm shadow-md shadow-rose-500/20 transition-all cursor-pointer inline-flex items-center gap-2"
              >
                {calculatingSelf ? <Sparkles className="w-4 h-4 animate-spin" /> : <Heart className="w-4 h-4 fill-current" />}
                <span>{MATCH_I18N.calculateSelfBtn[lang] || MATCH_I18N.calculateSelfBtn.en}</span>
              </button>
              <button
                type="button"
                onClick={() => handleFindMatchingStars('female')}
                disabled={findingStars}
                className="bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold px-4 py-3 rounded-xl text-xs sm:text-sm transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Star className={`w-4 h-4 text-amber-600 ${findingStars ? 'animate-spin' : ''}`} />
                <span>{lang === 'ta' ? 'மணமகளுக்குப் பொருந்தும் நட்சத்திரங்கள்' : 'Matching Stars (For Bride)'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleFindMatchingStars('male')}
                disabled={findingStars}
                className="bg-indigo-50 dark:bg-indigo-950/35 hover:bg-indigo-100 text-indigo-900 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50 font-bold px-4 py-3 rounded-xl text-xs sm:text-sm transition-all cursor-pointer inline-flex items-center gap-1.5"
              >
                <Star className={`w-4 h-4 text-indigo-600 ${findingStars ? 'animate-spin' : ''}`} />
                <span>{lang === 'ta' ? 'மணமகனுக்குப் பொருந்தும் நட்சத்திரங்கள்' : 'Matching Stars (For Groom)'}</span>
              </button>
            </div>
          </div>
        ) : (
          /* UNSUBSCRIBED MODE: Must request an astrologer */
          <div className="space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-stone-800">
              <Send className="w-4 h-4 text-amber-600" />
              <h3 className="font-bold text-slate-900 dark:text-stone-100 text-sm">
                {MATCH_I18N.requestAstroHeading[lang] || MATCH_I18N.requestAstroHeading.en}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {MATCH_I18N.requestAstroDesc[lang] || MATCH_I18N.requestAstroDesc.en}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1.5">
                  {MATCH_I18N.selectAstroLabel[lang] || MATCH_I18N.selectAstroLabel.en}
                </label>
                <select
                  value={selectedAstroId}
                  onChange={(e) => setSelectedAstroId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-medium focus:outline-none focus:border-amber-500 cursor-pointer"
                >
                  {availableAstrologers.map((astro) => {
                    const isMyReferral =
                      astro.referralCode === user?.astrologerReferralCode ||
                      astro.id === user?.astrologerReferralCode;
                    return (
                      <option key={astro.id} value={astro.id}>
                        {astro.name} ({astro.specializations?.[0] || 'Vedic Astrology'}) {isMyReferral ? '★ [Your Assigned Astrologer]' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1.5">
                  {MATCH_I18N.clientQueryLabel[lang] || MATCH_I18N.clientQueryLabel.en}
                </label>
                <input
                  type="text"
                  value={clientQuery}
                  onChange={(e) => setClientQuery(e.target.value)}
                  placeholder={MATCH_I18N.clientQueryPlaceholder[lang] || MATCH_I18N.clientQueryPlaceholder.en}
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="pt-2 text-center sm:text-left">
              <button
                onClick={handleRequestAstrologer}
                disabled={submittingRequest}
                className="w-full sm:w-auto bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold px-7 py-2.5 rounded-xl text-xs sm:text-sm shadow-md shadow-amber-500/20 transition-all cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {submittingRequest ? <Sparkles className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>{MATCH_I18N.sendRequestBtn[lang] || MATCH_I18N.sendRequestBtn.en}</span>
              </button>
              <button
                type="button"
                onClick={() => handleFindMatchingStars((user?.gender || '').toLowerCase() === 'male' ? 'male' : 'female')}
                disabled={findingStars}
                className="mt-2 sm:mt-0 sm:ml-2.5 w-full sm:w-auto bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-all cursor-pointer inline-flex items-center justify-center gap-1.5"
              >
                <Star className={`w-4 h-4 text-amber-600 ${findingStars ? 'animate-spin' : ''}`} />
                <span>{lang === 'ta' ? 'பொருந்தும் நட்சத்திரங்கள் (27 நட்சத்திரம்)' : 'Find Matching Nakshatras (27 Stars)'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Standalone 27-Nakshatra Scan Card */}
        {standaloneStars && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-stone-700 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                <Star className="w-4 h-4 text-amber-600" />
                <span>{MATCH_I18N.tabMatchingNakshatras[lang] || MATCH_I18N.tabMatchingNakshatras.en}</span>
              </span>
              <button
                type="button"
                onClick={() => setStandaloneStars(null)}
                className="text-xs font-bold text-slate-500 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100 cursor-pointer"
              >
                ✕ {lang === 'ta' ? 'மூடு' : 'Close'}
              </button>
            </div>
            <MatchingNakshatrasCard standaloneData={standaloneStars} />
          </div>
        )}
      </div>

      {/* 6. SUBSCRIBED USER SELF-RESULT DISPLAY (With Option to Send to Astrologer for Review) */}
      {selfResult && isSubscribed && (
        <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-4 sm:p-6 shadow-md space-y-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-amber-100 dark:border-amber-900/40">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-black tracking-wider text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded-full">
                  {lang === 'kn' ? 'ಸ್ವಯಂ ಪರಿಶೀಲನಾ ಫಲಿತಾಂಶ' : lang === 'ta' ? 'சுய பரிசீலனை முடிவு' : 'Instant Self-Calculation Result'}
                </span>
                <span className="text-[10px] bg-slate-100 dark:bg-stone-800/80 text-slate-600 dark:text-stone-400 px-2 py-0.5 rounded-full font-semibold">
                  {lang === 'kn' ? 'ದಶಕೂಟ + ಅಷ್ಟಕೂಟ' : lang === 'ta' ? 'தசப் பொருத்தம் + 36 குணங்கள்' : '10 Poruthams + Ashtakoota'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100 mt-1">
                {girl.name} & {boy.name} • {MATCH_I18N.tabTamilPorutham[lang] || MATCH_I18N.tabTamilPorutham.en}
              </h3>
            </div>
            
            {/* Quick dual summary badges */}
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 px-3 py-1.5 rounded-xl text-right">
                <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider">
                  {lang === 'kn' ? 'ದಶಕೂಟ' : lang === 'ta' ? 'தசப் பொருத்தம்' : '10 Poruthams'}
                </div>
                <div className="text-sm font-black text-amber-900 dark:text-amber-300">
                  {selfResult.tamilPorutham?.totalScore ?? '-'}/10
                </div>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/50 px-3 py-1.5 rounded-xl text-right">
                <div className="text-[10px] font-bold text-indigo-800 dark:text-indigo-300 uppercase tracking-wider">
                  {lang === 'kn' ? '36 ಗುಣಗಳು' : lang === 'ta' ? '36 குணங்கள்' : '36 Gunas'}
                </div>
                <div className="text-sm font-black text-indigo-900 dark:text-indigo-300">
                  {selfResult.totalScore ?? '-'}/36 <span className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-400">({getCompatibilityLocalized(selfResult.compatibility, selfResult.totalScore)})</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const safeName = `${(girl.name || 'Bride').replace(/\s+/g, '_')}_${(boy.name || 'Groom').replace(/\s+/g, '_')}`;
                  printElementById('astrojit-matchmaking-self-a4', `${safeName}_Matchmaking_14_Sections_A4`, {
                    pageSize: 'A4 portrait',
                    pageMargin: '6mm',
                    printType: 'matchmaking',
                  });
                }}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#99222C] hover:from-[#5C1017] hover:to-[#7A1A22] text-amber-100 text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? 'முழு அறிக்கை அச்சு (14 பிரிவுகள்)' : 'Print All 14 Sections (A4)'}</span>
              </button>
            </div>
          </div>

          {/* Off-screen Full 14-Section A4 Printable Container for Instant Matchmaking */}
          <div className="fixed left-[-9999px] top-0 pointer-events-none" aria-hidden="true">
            <MatchmakingRequestA4Print
              elementId="astrojit-matchmaking-self-a4"
              req={{
                girl,
                boy,
                clientName: user?.name || girl.name || 'Client',
                clientMobile: user?.mobile || '',
                status: 'completed',
                createdAt: new Date().toISOString(),
                matchReport: selfResult,
              }}
              user={user}
              lang={lang}
            />
          </div>

          <TabDisclaimer variant="matchmaking" className="!mt-0" />

          {/* 14-Section Navigation Toolbar (All 14 Sections Accordion / 14-Tab Switcher + Jump to Section) */}
          {(() => {
            const MATCH_14_SECTIONS = [
              { num: 1, id: 'tamil', subKey: 'matchmaking.tamil', icon: Sparkles, color: 'text-amber-600', label: MATCH_I18N.tabTamilPorutham[lang] || MATCH_I18N.tabTamilPorutham.en },
              { num: 2, id: 'ashtakoota', subKey: 'matchmaking.ashtakoota', icon: Heart, color: 'text-indigo-600', label: MATCH_I18N.tabAshtakoota[lang] || MATCH_I18N.tabAshtakoota.en },
              { num: 3, id: 'guja_dasha', subKey: 'matchmaking.chevvai', icon: Flame, color: 'text-rose-600', label: MATCH_I18N.tabGujaDasha[lang] || MATCH_I18N.tabGujaDasha.en },
              { num: 4, id: 'rahu_ketu', subKey: 'matchmaking.rahu', icon: Zap, color: 'text-teal-600', label: MATCH_I18N.tabRahuKetu[lang] || MATCH_I18N.tabRahuKetu.en },
              { num: 5, id: 'puthrasthanam', subKey: 'matchmaking.puthrasthanam', icon: Baby, color: 'text-[#7A1A22] dark:text-amber-300', label: MATCH_I18N.tabPuthrasthanam[lang] || MATCH_I18N.tabPuthrasthanam.en },
              { num: 6, id: 'paksha', subKey: 'matchmaking.paksha', icon: Moon, color: 'text-[#7A1A22] dark:text-amber-300', label: MATCH_I18N.tabPakshaMatch[lang] || MATCH_I18N.tabPakshaMatch.en },
              { num: 7, id: 'mars_venus', subKey: 'matchmaking.mars_venus', icon: Heart, color: 'text-rose-600', label: MATCH_I18N.tabMarsVenus[lang] || MATCH_I18N.tabMarsVenus.en },
              { num: 8, id: 'shashtashtagam', subKey: 'matchmaking.shashtashtagam', icon: GitCompare, color: 'text-[#7A1A22] dark:text-amber-300', label: MATCH_I18N.tabShashtashtagam[lang] || MATCH_I18N.tabShashtashtagam.en },
              { num: 9, id: 'chandran', subKey: 'matchmaking.chandran', icon: Moon, color: 'text-indigo-600', label: MATCH_I18N.tabChandran[lang] || MATCH_I18N.tabChandran.en },
              { num: 10, id: 'guru', subKey: 'matchmaking.guru', icon: Sparkles, color: 'text-amber-600', label: MATCH_I18N.tabGuru[lang] || MATCH_I18N.tabGuru.en },
              { num: 11, id: 'dasa_sandhi', subKey: 'matchmaking.dasa_sandhi', icon: Clock, color: 'text-[#7A1A22] dark:text-amber-300', label: MATCH_I18N.tabDasaSandhi[lang] || MATCH_I18N.tabDasaSandhi.en },
              { num: 12, id: 'matching_nakshatras', subKey: 'matchmaking.matching_nakshatras', icon: Star, color: 'text-emerald-600', label: MATCH_I18N.tabMatchingNakshatras[lang] || MATCH_I18N.tabMatchingNakshatras.en },
              { num: 13, id: 'paavasamyam', subKey: 'matchmaking.paavasamyam', icon: Sparkles, color: 'text-amber-600', label: lang === 'ta' ? 'பாவசாம்யம் (தோஷ சமநிலை)' : 'Paavasamyam (Malefic Balance)' },
              { num: 14, id: 'vainasigam', subKey: 'matchmaking.vainasigam', icon: AlertTriangle, color: 'text-rose-600', label: lang === 'ta' ? 'வைநாசிகம் (88-ம் பாத தோஷம்)' : 'Vainasigam (88th Pada Dosham)' },
            ];

            const renderSectionBody = (secId) => {
              if (secId === 'tamil') return <TamilPoruthamCard matchReport={selfResult} />;
              if (secId === 'guja_dasha') return <GujaDashaChart matchReport={selfResult} />;
              if (secId === 'rahu_ketu') return <RahuKetuChart matchReport={selfResult} />;
              if (secId === 'puthrasthanam') return <PuthrasthanamChart matchReport={selfResult} />;
              if (secId === 'paksha') return <PakshaMatchCard matchReport={selfResult} />;
              if (secId === 'mars_venus') return <MarsVenusMatchCard matchReport={selfResult} />;
              if (secId === 'shashtashtagam') return <ShashtashtagamMatchCard matchReport={selfResult} />;
              if (secId === 'chandran') return <ChandranMatchCard matchReport={selfResult} />;
              if (secId === 'guru') return <GuruMatchCard matchReport={selfResult} />;
              if (secId === 'dasa_sandhi') return <DasaSandhiMatchCard matchReport={selfResult} />;
              if (secId === 'matching_nakshatras') return <MatchingNakshatrasCard matchReport={selfResult} />;
              if (secId === 'paavasamyam') return <PaavasamyamMatchCard matchReport={selfResult} />;
              if (secId === 'vainasigam') return <VainasigamMatchCard matchReport={selfResult} />;
              if (secId === 'ashtakoota') {
                return (
                  <div className="space-y-4">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[480px] text-xs text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 font-bold border-b border-slate-200 dark:border-stone-700">
                            <th className="py-2 px-3">{MATCH_I18N.colPorutham[lang] || 'Koota'}</th>
                            <th className="py-2 px-3">{MATCH_I18N.colSignificance[lang] || 'Significance'}</th>
                            <th className="py-2 px-3 text-center">{lang === 'kn' ? 'ಗರಿಷ್ಠ ಅಂಕ' : lang === 'ta' ? 'அதிகபட்சம்' : 'Max Points'}</th>
                            <th className="py-2 px-3 text-center">{lang === 'kn' ? 'ಪಡೆದ ಅಂಕ' : lang === 'ta' ? 'பெற்றவை' : 'Obtained'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                          {selfResult.kootas?.map((k, i) => {
                            const localized = getAshtakootaLocalized(k.koota || k.name);
                            return (
                              <tr key={i} className="hover:bg-amber-50/30 dark:hover:bg-stone-800/70">
                                <td className="py-2 px-3 font-bold text-slate-900 dark:text-stone-100">{localized.name}</td>
                                <td className="py-2 px-3 text-slate-600 dark:text-stone-400">{localized.desc || k.description || k.desc}</td>
                                <td className="py-2 px-3 text-center font-semibold text-slate-500 dark:text-stone-400">{k.max}</td>
                                <td className="py-2 px-3 text-center font-bold text-amber-700 dark:text-amber-400">{k.obtained}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800/50 text-xs">
                      <div>
                        <span className="font-bold text-rose-900 dark:text-rose-300 block mb-0.5">
                          {MATCH_I18N.brideHoroscope[lang] || 'Bride'}:
                        </span>
                        <span className="text-slate-700 dark:text-stone-300">{getManglikLocalized(selfResult.manglik?.girl)}</span>
                      </div>
                      <div>
                        <span className="font-bold text-rose-900 dark:text-rose-300 block mb-0.5">
                          {MATCH_I18N.groomHoroscope[lang] || 'Groom'}:
                        </span>
                        <span className="text-slate-700 dark:text-stone-300">{getManglikLocalized(selfResult.manglik?.boy)}</span>
                      </div>
                    </div>
                  </div>
                );
              }
              return null;
            };

            return (
              <div className="space-y-4">
                {/* Control Bar: Jump to Section (1-14), Mode Switch, Expand/Collapse */}
                <div className="bg-amber-50/70 dark:bg-stone-900/60 border border-amber-200/80 dark:border-amber-800/40 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[220px]">
                    <span className="text-[11px] font-bold text-[#7A1A22] dark:text-amber-300 whitespace-nowrap">
                      {lang === 'ta' ? 'பிரிவுக்குச் செல்ல:' : 'Jump to Section:'}
                    </span>
                    <select
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        if (val) jumpToSelfSection(val);
                      }}
                      defaultValue=""
                      className="bg-white dark:bg-[#1E1815] border border-stone-300 dark:border-stone-600 rounded-lg px-2.5 py-1 text-xs font-bold text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#7A1A22] max-w-xs cursor-pointer"
                    >
                      <option value="">{lang === 'ta' ? '-- 14 பிரிவுகள் (தேர்வு செய்க) --' : '-- Select Section (1 to 14) --'}</option>
                      {MATCH_14_SECTIONS.map((s) => (
                        <option key={s.num} value={s.num}>{s.num}. {s.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <div className="inline-flex rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setSelfViewMode('all14')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          selfViewMode === 'all14'
                            ? 'bg-[#7A1A22] text-amber-100'
                            : 'text-stone-600 dark:text-stone-300 hover:text-[#7A1A22]'
                        }`}
                      >
                        {lang === 'ta' ? 'அனைத்து 14 பிரிவுகள்' : 'All 14 Sections'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelfViewMode('tabs')}
                        className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                          selfViewMode === 'tabs'
                            ? 'bg-[#7A1A22] text-amber-100'
                            : 'text-stone-600 dark:text-stone-300 hover:text-[#7A1A22]'
                        }`}
                      >
                        {lang === 'ta' ? 'தனித்தனி தாவல்' : 'Tab View'}
                      </button>
                    </div>
                    {selfViewMode === 'all14' && (
                      <>
                        <button
                          type="button"
                          onClick={expandAllSelfSections}
                          className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 text-[#7A1A22] dark:text-amber-300 text-[11px] font-bold cursor-pointer"
                        >
                          {lang === 'ta' ? '▼ அனைத்தும் விரி' : '▼ Expand All'}
                        </button>
                        <button
                          type="button"
                          onClick={collapseAllSelfSections}
                          className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300 text-[11px] font-bold cursor-pointer"
                        >
                          {lang === 'ta' ? '▲ அனைத்தும் சுருக்கு' : '▲ Collapse All'}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {selfViewMode === 'all14' ? (
                  /* ALL 14 COLLAPSIBLE SECTIONS (Matching Astrologer Portal) */
                  <div className="space-y-3">
                    {MATCH_14_SECTIONS.map((sec) => {
                      const SecIcon = sec.icon;
                      const isAllowed = isSuperAdmin || !hasSubFeatureAccess || hasSubFeatureAccess(sec.subKey);
                      return (
                        <div
                          key={sec.num}
                          id={`km-match-section-${sec.num}`}
                          className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 dark:border-stone-700 shadow-xs overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSelfSection(sec.num)}
                            className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">
                                {sec.num}
                              </span>
                              <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                                <SecIcon className={`w-4 h-4 ${sec.color}`} />
                                <span>{sec.label}</span>
                              </span>
                            </div>
                            <span className="text-xs font-bold text-stone-500 dark:text-stone-400">
                              {openSelfSections[sec.num] ? '▲' : '▼'}
                            </span>
                          </button>
                          {openSelfSections[sec.num] && (
                            <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10 dark:border-stone-800">
                              {isAllowed ? (
                                renderSectionBody(sec.id)
                              ) : (
                                <div className="p-5 text-center space-y-2">
                                  <Lock className="w-6 h-6 text-amber-600 mx-auto" />
                                  <p className="text-xs font-bold text-slate-700 dark:text-stone-300">
                                    {lang === 'ta' ? 'இந்தப் பொருத்தப் பிரிவு உங்கள் சந்தாவில் இல்லை' : 'This Matchmaking Section Requires a Plan Upgrade'}
                                  </p>
                                  {requestPlanUpgrade && (
                                    <button
                                      type="button"
                                      onClick={() => requestPlanUpgrade(sec.subKey, sec.label)}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold cursor-pointer"
                                    >
                                      <span>{lang === 'ta' ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  /* 14-TAB SWITCHER VIEW */
                  <div className="space-y-4">
                    <div className="flex flex-wrap border-b border-slate-200 dark:border-stone-700 text-xs font-bold gap-1.5 pb-1">
                      {MATCH_14_SECTIONS.map((sec) => {
                        const SecIcon = sec.icon;
                        const active = selfResultTab === sec.id;
                        return (
                          <button
                            key={sec.id}
                            type="button"
                            onClick={() => setSelfResultTab(sec.id)}
                            className={`pb-2 px-2.5 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                              active
                                ? 'border-[#7A1A22] text-[#7A1A22] dark:text-amber-300 font-bold'
                                : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                            }`}
                          >
                            <SecIcon className={`w-3.5 h-3.5 ${sec.color}`} />
                            <span>{sec.num}. {sec.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    {!isSuperAdmin && !activeMatchSubAllowed ? (
                      <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-2.5">
                        <Lock className="w-8 h-8 text-amber-600 mx-auto" />
                        <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
                          {lang === 'ta' ? 'இந்தப் பொருத்தப் பிரிவு உங்கள் சந்தாவில் இல்லை' : 'This Matchmaking Section Requires a Plan Upgrade'}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-stone-400">
                          {lang === 'ta' ? 'சந்தாத் திட்டங்கள் பகுதியில் இந்த அம்சம் உள்ள திட்டத்திற்கு மாறவும்.' : 'Upgrade to a subscription plan that includes this section.'}
                        </p>
                        {requestPlanUpgrade && (
                          <button
                            type="button"
                            onClick={() => requestPlanUpgrade(activeMatchSubKey, lang === 'ta' ? 'பொருத்தப் பிரிவு' : 'Matchmaking Analysis')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
                          >
                            <span>{lang === 'ta' ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      renderSectionBody(selfResultTab)
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Prominent Action: Send to Astrologer for Professional Suggestions/Review (Hidden for Super Admin) */}
          {!isSuperAdmin && (
          <div className="p-4 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/45 dark:to-slate-900/80 border border-amber-200 dark:border-amber-800/50 rounded-xl space-y-3">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-stone-100 text-xs sm:text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  {lang === 'kn' ? 'ಪರಿಣಿತ ಜ್ಯೋತಿಷಿಗಳಿಂದ ವಿಶೇಷ ಪರಿಶೀಲನೆ ಮತ್ತು ಪರಿಹಾರ ಬೇಕೇ?' : lang === 'ta' ? 'ஜோதிடரின் நேரடி ஆலோசனைகள் மற்றும் பரிகாரங்கள் தேவையா?' : 'Want Expert Astrologer Review & Custom Remedies?'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-stone-400 mt-0.5">
                  {lang === 'kn'
                    ? 'ಗ್ರಹಗಳ ಶಾಂತಿ ಹಾಗೂ ಪರಿಹಾರ ಮಾರ್ಗದರ್ಶನಕ್ಕಾಗಿ ಈ ಫಲಿತಾಂಶವನ್ನು ಪ್ರಮಾಣೀಕೃತ ಜ್ಯೋತಿಷಿಗಳಿಗೆ ಕಳುಹಿಸಿ.'
                    : lang === 'ta'
                    ? 'இந்த முடிவுகளை ஜோதிடருக்கு அனுப்பி துல்லிய பரிசீலனை மற்றும் பரிகாரங்களைப் பெறலாம்.'
                    : 'Send this self-calculated report to a verified astrologer for deeper planetary scrutiny and remedial recommendations.'}
                </p>
              </div>

              {!sendAfterSelfReview && (
                <button
                  onClick={() => setSendAfterSelfReview(true)}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-xs cursor-pointer shrink-0"
                >
                  {lang === 'kn' ? 'ಜ್ಯೋತಿಷಿಗಳಿಗೆ ಕಳುಹಿಸಿ' : lang === 'ta' ? 'ஜோதிடருக்கு அனுப்புக' : 'Send to Astrologer for Suggestions'}
                </button>
              )}
            </div>

            {sendAfterSelfReview && (
              <div className="pt-3 border-t border-amber-200/80 dark:border-amber-800/50 space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-800 dark:text-stone-200 block mb-1">
                      {MATCH_I18N.selectAstroLabel[lang] || 'Select Astrologer *'}
                    </label>
                    <select
                      value={selectedAstroId}
                      onChange={(e) => setSelectedAstroId(e.target.value)}
                      className="w-full bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-medium"
                    >
                      {availableAstrologers.map((astro) => (
                        <option key={astro.id} value={astro.id}>
                          {astro.name} ({astro.specializations?.[0] || 'Vedic Astrology'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-800 dark:text-stone-200 block mb-1">
                      {MATCH_I18N.clientQueryLabel[lang] || 'Notes / Query for Astrologer'}
                    </label>
                    <input
                      type="text"
                      value={clientQuery}
                      onChange={(e) => setClientQuery(e.target.value)}
                      placeholder={MATCH_I18N.clientQueryPlaceholder[lang] || 'Enter notes or specific query...'}
                      className="w-full bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRequestAstrologer}
                    disabled={submittingRequest}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2 rounded-xl text-xs shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    {submittingRequest ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>{MATCH_I18N.sendRequestBtn[lang] || 'Confirm & Send to Astrologer'}</span>
                  </button>
                  <button
                    onClick={() => setSendAfterSelfReview(false)}
                    className="text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200 px-3 py-2 text-xs cursor-pointer"
                  >
                    {lang === 'kn' ? 'ರದ್ದುಮಾಡಿ' : lang === 'ta' ? 'ரத்து' : 'Cancel'}
                  </button>
                </div>
              </div>
            )}
          </div>
          )}
        </div>
      )}

      {/* 7. MATCHING RESULTS & ASTROLOGER REVIEWS (Displayed Below Entered Details) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-stone-700 pb-2">
          <h3 className="font-black text-slate-900 dark:text-stone-100 text-sm sm:text-base flex items-center gap-2">
            <FileText className="w-4 h-4 text-amber-600" />
            {MATCH_I18N.resultsHeading[lang] || MATCH_I18N.resultsHeading.en}
          </h3>
          <span className="text-xs text-slate-500 dark:text-stone-400 font-medium">
            {requests.length} {MATCH_I18N.totalRecords[lang] || 'Records'}
          </span>
        </div>

        {loadingRequests ? (
          <div className="p-8 text-center bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700">
            <Sparkles className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500 dark:text-stone-400">Checking matching records...</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="p-8 text-center bg-white dark:bg-[#1E1815] rounded-2xl border border-dashed border-slate-300 dark:border-stone-600 text-slate-500 dark:text-stone-400 text-xs">
            {lang === 'kn'
              ? 'ಇನ್ನೂ ಯಾವುದೇ ಹೊಂದಾಣಿಕೆ ವಿನಂತಿಯನ್ನು ಸಲ್ಲಿಸಲಾಗಿಲ್ಲ. ಮೇಲೆ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ ಮತ್ತು ಜ್ಯೋತಿಷಿಗಳಿಗೆ ಕಳುಹಿಸಿ.'
              : lang === 'ta'
              ? 'இதுவரை திருமணப் பொருத்தக் கோரிக்கைகள் சமர்ப்பிக்கப்படவில்லை. மேலே விவரங்களை உள்ளிட்டு அனுப்பவும்.'
              : 'No matching requests submitted yet. Enter birth details above and click "Send Details to Astrologer".'}
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => (
              <div
                key={req.id}
                className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl overflow-hidden shadow-xs hover:border-amber-300 transition-all"
              >
                {/* Header Strip */}
                <div className="bg-slate-50 dark:bg-stone-900/70 p-3.5 sm:p-4 border-b border-slate-200 dark:border-stone-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">
                        {req.boy?.name} & {req.girl?.name}
                      </span>
                      {req.status === 'completed' ? (
                        <span className="bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-300 dark:border-emerald-700/60 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          {MATCH_I18N.verifiedTitle[lang] || 'Astrologer Verified'}
                        </span>
                      ) : (
                        <span className="bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-amber-300 dark:border-amber-700/60 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-600 animate-spin" />
                          {MATCH_I18N.pendingReviewTitle[lang] || 'Pending Astrologer Review'}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                      {lang === 'kn' ? 'ಜ್ಯೋತಿಷಿಗಳು' : lang === 'ta' ? 'ஜோதிடர்' : 'Target Astrologer'}: <strong className="text-slate-800 dark:text-stone-200">{req.astrologerName}</strong> • {lang === 'kn' ? 'ಸಲ್ಲಿಸಿದ ದಿನಾಂಕ' : lang === 'ta' ? 'சமர்ப்பிக்கப்பட்டது' : 'Submitted'}: {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="text-right text-[11px] text-slate-500 dark:text-stone-400 font-mono">
                    <span>{lang === 'ta' ? 'பதிவு எண்' : lang === 'kn' ? 'ನೋಂದಣಿ ಸಂಖ್ಯೆ' : lang === 'hi' ? 'आईडी' : 'ID'}: {req.id}</span>
                  </div>
                </div>

                {/* Case 1: PENDING REVIEW CARD */}
                {req.status === 'pending' && (
                  <div className="p-5 sm:p-6 bg-amber-50/30 dark:bg-amber-950/30 text-xs space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="p-2 bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-400 rounded-xl mt-0.5">
                        <Clock className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-bold text-amber-950 dark:text-amber-200 text-sm">
                          {req.astrologerName} {MATCH_I18N.pendingReviewTitle[lang] || 'Pending Review'}
                        </h4>
                        <p className="text-slate-600 dark:text-stone-400 mt-1 leading-relaxed">
                          {lang === 'kn'
                            ? `ವರ ${req.boy?.name} ಮತ್ತು ವಧು ${req.girl?.name} ರವರ ಜಾತಕ ವಿವರಗಳನ್ನು ಜ್ಯೋತಿಷಿಗಳಿಗೆ ಕಳುಹಿಸಲಾಗಿದೆ. ಜ್ಯೋತಿಷಿಗಳು ದಶಕೂಟ, ಅಷ್ಟಕೂಟ, ಕುಜ ದೋಷ ಮತ್ತು ಗೋಚಾರಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಿದ್ದಾರೆ.`
                            : lang === 'ta'
                            ? `வரன் ${req.boy?.name} மற்றும் பெண் ${req.girl?.name} ஆகியோரின் ஜாதக விவரங்கள் ஜோதிடரிடம் ஒப்படைக்கப்பட்டுள்ளன. 10 பொருத்தங்கள், 36 குணங்கள் மற்றும் செவ்வாய் தோஷம் ஆராயப்பட்டு வருகிறது.`
                            : `Birth details for ${req.boy?.name} and ${req.girl?.name} have been delivered to the astrologer for 10 Poruthams, 36 Gunas and Mars Dosha review.`}
                        </p>
                        {req.clientQuery && (
                          <div className="mt-2 p-2.5 bg-white dark:bg-[#1E1815] rounded-xl border border-amber-200 dark:border-amber-800/50 text-slate-700 dark:text-stone-300">
                            <span className="font-bold text-amber-900 dark:text-amber-300 block mb-0.5">
                              {MATCH_I18N.clientQueryLabel[lang] || 'Query'}:
                            </span>
                            "{req.clientQuery}"
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Case 2: COMPLETED REVIEW - Displays Full Results Below Entered Details */}
                {req.status === 'completed' && req.matchReport && (
                  <div className="p-4 sm:p-6 space-y-5 text-xs">
                    {/* Astrologer Review & Suggestions Banner */}
                    <div className="bg-gradient-to-r from-emerald-50 via-teal-50/50 to-amber-50 dark:from-emerald-950/50 dark:via-slate-900/80 dark:to-amber-950/40 p-4 sm:p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800/50 space-y-3">
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2.5 border-b border-emerald-200/60 dark:border-emerald-800/50">
                        <div>
                          <span className="text-[10px] text-emerald-800 dark:text-emerald-300 font-bold uppercase tracking-wider block">
                            {lang === 'kn' ? 'ಜ್ಯೋತಿಷಿಗಳ ಅಧಿಕೃತ ತೀರ್ಪು' : lang === 'ta' ? 'அதிகாரப்பூர்வ ஜோதிடர் ஆய்வு & முடிவு' : 'Official Astrologer Review & Verdict'}
                          </span>
                          <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-stone-100 mt-0.5">
                            {getCompatibilityLocalized(req.astrologerReview?.verdict, req.matchReport.totalScore ?? req.matchReport.totalGunas)}
                          </h4>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-slate-800 dark:text-stone-200">
                            {MATCH_I18N.reviewedBy[lang] || 'Reviewed by'}: {req.astrologerReview?.astrologerName || req.astrologerName}
                          </span>
                          <span className="text-[10px] text-slate-500 dark:text-stone-400 block">
                            {new Date(req.astrologerReview?.reviewedAt || req.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {/* Astrologer's Expert Suggestions */}
                      <div className="space-y-1.5">
                        <span className="font-bold text-emerald-950 dark:text-emerald-200 block">
                          {MATCH_I18N.suggestionsHeading[lang] || "Astrologer's Expert Suggestions:"}
                        </span>
                        <p className="text-slate-800 dark:text-stone-200 leading-relaxed bg-white/70 dark:bg-[#1E1815]/70 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
                          {getLocalizedReviewSuggestions(req.astrologerReview?.suggestions, req.id)}
                        </p>
                      </div>

                      {/* Prescribed Remedies */}
                      {req.astrologerReview?.remedies && (
                        <div className="space-y-1.5 pt-1">
                          <span className="font-bold text-amber-950 dark:text-amber-200 block flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            {MATCH_I18N.remediesHeading[lang] || 'Prescribed Vedic Remedies:'}
                          </span>
                          <p className="text-slate-800 dark:text-stone-200 leading-relaxed bg-amber-50/80 dark:bg-amber-950/30 p-3 rounded-xl border border-amber-200 dark:border-amber-800/50">
                            {getLocalizedReviewRemedies(req.astrologerReview?.remedies, req.id)}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* View Switcher for Completed Review: Tamil Poruthams vs Ashtakoota */}
                    {(() => {
                      const currentTab = reqTabs[req.id] || 'tamil';
                      return (
                        <div className="space-y-4">
                          <div className="flex flex-wrap border-b border-slate-200 dark:border-stone-700 text-xs font-bold gap-2 pb-1">
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'tamil' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'tamil'
                                  ? 'border-amber-600 text-amber-900 dark:text-amber-300'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Sparkles className="w-4 h-4 text-amber-600" />
                              <span>{MATCH_I18N.tabTamilPorutham[lang] || MATCH_I18N.tabTamilPorutham.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'ashtakoota' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'ashtakoota'
                                  ? 'border-indigo-600 text-indigo-900 dark:text-indigo-300'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Heart className="w-4 h-4 text-indigo-600" />
                              <span>{MATCH_I18N.tabAshtakoota[lang] || MATCH_I18N.tabAshtakoota.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'guja_dasha' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'guja_dasha'
                                  ? 'border-rose-600 text-rose-900 dark:text-rose-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Flame className="w-4 h-4 text-rose-600" />
                              <span>{MATCH_I18N.tabGujaDasha[lang] || MATCH_I18N.tabGujaDasha.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'rahu_ketu' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'rahu_ketu'
                                  ? 'border-teal-600 text-teal-900 dark:text-teal-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Zap className="w-4 h-4 text-teal-600" />
                              <span>{MATCH_I18N.tabRahuKetu[lang] || MATCH_I18N.tabRahuKetu.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'shashtashtagam' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'shashtashtagam'
                                  ? 'border-[#7A1A22] text-[#7A1A22] dark:text-amber-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <GitCompare className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                              <span>{MATCH_I18N.tabShashtashtagam[lang] || MATCH_I18N.tabShashtashtagam.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'chandran' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'chandran'
                                  ? 'border-indigo-700 text-indigo-900 dark:text-indigo-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Moon className="w-4 h-4 text-indigo-600" />
                              <span>{MATCH_I18N.tabChandran[lang] || MATCH_I18N.tabChandran.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'guru' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'guru'
                                  ? 'border-amber-600 text-amber-900 dark:text-amber-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Sparkles className="w-4 h-4 text-amber-600" />
                              <span>{MATCH_I18N.tabGuru[lang] || MATCH_I18N.tabGuru.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'dasa_sandhi' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'dasa_sandhi'
                                  ? 'border-[#7A1A22] text-[#7A1A22] dark:text-amber-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Clock className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                              <span>{MATCH_I18N.tabDasaSandhi[lang] || MATCH_I18N.tabDasaSandhi.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'matching_nakshatras' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'matching_nakshatras'
                                  ? 'border-emerald-700 text-emerald-900 dark:text-emerald-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Star className="w-4 h-4 text-emerald-600" />
                              <span>{MATCH_I18N.tabMatchingNakshatras[lang] || MATCH_I18N.tabMatchingNakshatras.en}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReqTabs({ ...reqTabs, [req.id]: 'paavasamyam' })}
                              className={`pb-2.5 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                                currentTab === 'paavasamyam'
                                  ? 'border-amber-600 text-amber-900 dark:text-amber-300 font-bold'
                                  : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                              }`}
                            >
                              <Sparkles className="w-4 h-4 text-amber-600" />
                              <span>{lang === 'ta' ? 'பாவசாம்யம்' : 'Paavasamyam'}</span>
                            </button>
                          </div>

                          {currentTab === 'tamil' ? (
                            <TamilPoruthamCard matchReport={req.matchReport} />
                          ) : currentTab === 'paavasamyam' ? (
                            <PaavasamyamMatchCard matchReport={req.matchReport} />
                          ) : currentTab === 'guja_dasha' ? (
                            <GujaDashaChart matchReport={req.matchReport} />
                          ) : currentTab === 'rahu_ketu' ? (
                            <RahuKetuChart matchReport={req.matchReport} />
                          ) : currentTab === 'shashtashtagam' ? (
                            <ShashtashtagamMatchCard matchReport={req.matchReport} />
                          ) : currentTab === 'chandran' ? (
                            <ChandranMatchCard matchReport={req.matchReport} />
                          ) : currentTab === 'guru' ? (
                            <GuruMatchCard matchReport={req.matchReport} />
                          ) : currentTab === 'dasa_sandhi' ? (
                            <DasaSandhiMatchCard matchReport={req.matchReport} />
                          ) : currentTab === 'matching_nakshatras' ? (
                            <MatchingNakshatrasCard matchReport={req.matchReport} />
                          ) : (
                            <div className="space-y-4">
                              {/* Score Bar */}
                              <div className="flex flex-col sm:flex-row justify-between items-center bg-amber-50/50 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200 dark:border-amber-800/50 gap-3">
                                <div>
                                  <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider block">
                                    {MATCH_I18N.tabAshtakoota[lang] || 'Ashtakoota 36 Guna Score'}
                                  </span>
                                  <span className="text-sm font-semibold text-slate-700 dark:text-stone-300">
                                    <strong className="text-slate-900 dark:text-stone-100">
                                      {getCompatibilityLocalized(req.matchReport.compatibility || req.matchReport.verdict, req.matchReport.totalScore ?? req.matchReport.totalGunas)}
                                    </strong> ({req.matchReport.percentage || Math.round(((req.matchReport.totalScore ?? req.matchReport.totalGunas ?? 0)/36)*100)}%)
                                  </span>
                                </div>
                                <div className="text-center sm:text-right">
                                  <span className="text-3xl font-black text-amber-700 dark:text-amber-400">
                                    {req.matchReport.totalScore ?? req.matchReport.totalGunas} <span className="text-base text-slate-500 dark:text-stone-400 font-normal">/ 36</span>
                                  </span>
                                </div>
                              </div>

                              {/* 8 Kootas Detailed Matrix */}
                              <div className="overflow-x-auto">
                                <table className="w-full min-w-[480px] text-xs text-left border-collapse border border-slate-200 dark:border-stone-700">
                                  <thead>
                                    <tr className="bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 font-bold border-b border-slate-200 dark:border-stone-700">
                                      <th className="py-2 px-3">{MATCH_I18N.colPorutham[lang] || 'Koota'}</th>
                                      <th className="py-2 px-3">{MATCH_I18N.colSignificance[lang] || 'Significance'}</th>
                                      <th className="py-2 px-3 text-center">{lang === 'kn' ? 'ಗರಿಷ್ಠ ಅಂಕ' : lang === 'ta' ? 'அதிகபட்சம்' : 'Max Points'}</th>
                                      <th className="py-2 px-3 text-center">{lang === 'kn' ? 'ಪಡೆದ ಅಂಕ' : lang === 'ta' ? 'பெற்றவை' : 'Obtained'}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                                    {req.matchReport.kootas?.map((k, i) => {
                                      const localized = getAshtakootaLocalized(k.koota || k.name);
                                      return (
                                        <tr key={i} className="hover:bg-amber-50/30 dark:hover:bg-stone-800/70">
                                          <td className="py-2 px-3 font-bold text-slate-900 dark:text-stone-100">{localized.name}</td>
                                          <td className="py-2 px-3 text-slate-600 dark:text-stone-400">{localized.desc || k.description || k.desc}</td>
                                          <td className="py-2 px-3 text-center font-semibold text-slate-500 dark:text-stone-400">{k.max}</td>
                                          <td className="py-2 px-3 text-center font-bold text-amber-700 dark:text-amber-400">{k.obtained}</td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>

                              {/* Manglik Comparison */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-200 dark:border-stone-700">
                                <div>
                                  <span className="font-bold text-slate-900 dark:text-stone-100 block mb-0.5">
                                    {MATCH_I18N.groomHoroscope[lang] || 'Groom'}:
                                  </span>
                                  <span className="text-slate-600 dark:text-stone-400">{getManglikLocalized(req.matchReport.manglik?.boy)}</span>
                                </div>
                                <div>
                                  <span className="font-bold text-slate-900 dark:text-stone-100 block mb-0.5">
                                    {MATCH_I18N.brideHoroscope[lang] || 'Bride'}:
                                  </span>
                                  <span className="text-slate-600 dark:text-stone-400">{getManglikLocalized(req.matchReport.manglik?.girl)}</span>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Separate Title Section: Paavasamyam */}
                          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-stone-700 space-y-2.5">
                            <h4 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-amber-600" />
                              <span>{lang === 'ta' ? 'பாவசாம்யம் (தோஷ சமநிலை)' : 'Paavasamyam (Malefic Balance)'}</span>
                            </h4>
                            <PaavasamyamMatchCard matchReport={req.matchReport} />
                          </div>

                          {/* Separate Title Section: Vainasigam (88th Pada Dosham) */}
                          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-stone-700 space-y-2.5">
                            <h4 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                              <Sparkles className="w-4 h-4 text-rose-600" />
                              <span>{lang === 'ta' ? 'வைநாசிகம் (88-ம் பாத தோஷம்)' : 'Vainasigam (88th Pada Dosham)'}</span>
                            </h4>
                            <VainasigamMatchCard matchReport={req.matchReport} />
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <TabDisclaimer variant="matchmaking" />
    </div>
  );
}
