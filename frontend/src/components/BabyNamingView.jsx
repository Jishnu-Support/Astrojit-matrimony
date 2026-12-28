import React, { useState, useMemo } from 'react';
import TabDisclaimer from './TabDisclaimer';
import { Baby, Sparkles, ShieldAlert, ShieldCheck, Calendar, Printer } from 'lucide-react';
import { useLang } from '../i18n';
import { RASHIS_KN, NAKSHATRAS_KN } from '../utils/kannadaVedicLabels';
import { useAuth } from '../context/AuthContext';
import { calculateThirukanithaHoroscope, RASHIS } from '../utils/thirukanithaEngine';
import { NAKSHATRA_LIST } from '../utils/taraChandrabalam';
import { lookupCoordinates } from '../data/geoCoordinates';
import LocationHierarchyInput from './LocationHierarchyInput';
import { printElementById } from '../utils/printHelper';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { GuidancePrintStyle, GuidancePrintHeader, GuidancePrintFooter } from './GuidancePrintHeader';

// Complete 27 Nakshatras x 4 Padas (108 Padas) Tamil & English syllables + Shanti & Sample Names
const NAKSHATRA_NAMING_DATA = [
  {
    idx: 0, en: 'Ashwini', ta: 'அஸ்வினி', rasiIdx: 0,
    padasEn: ['Chu', 'Che', 'Cho', 'La'],
    padasTa: ['சு', 'சே', 'சோ', 'லா'],
    boys: ['Chudamani', 'Chetan', 'Cholan', 'Lakshman', 'Lalit'],
    girls: ['Chudamani', 'Chetana', 'Lakshmi', 'Lavanya', 'Lalitha'],
    shanti: (pada) => pada === 1
      ? { hasDosha: true, level: 'mild', titleEn: 'Ashwini Pada 1 (Gandanta)', titleTa: 'அஸ்வினி 1-ம் பாதம் (கண்டாந்தம்)', descEn: 'Mild Gandanta at Aries 0°–3°20\'. Perform simple Ashwini Nakshatra Shanti / Navagraha Archana before naming.', descTa: 'மேஷம் 0°–3°20\' கண்டாந்த அமைப்பு. பெயர் சூட்டும் முன் எளிய அஸ்வினி நட்சத்திர சாந்தி / நவக்கிரக அர்ச்சனை செய்வது நன்று.' }
      : { hasDosha: false },
  },
  {
    idx: 1, en: 'Bharani', ta: 'பரணி', rasiIdx: 0,
    padasEn: ['Li', 'Lu', 'Le', 'Lo'],
    padasTa: ['லி', 'லு', 'லே', 'லோ'],
    boys: ['Linga', 'Lohith', 'Lokesh', 'Likhith'],
    girls: ['Likhitha', 'Lochana', 'Leela', 'Lohitha'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 2, en: 'Krittika', ta: 'கார்த்திகை', rasiIdx: 0,
    padasEn: ['A', 'I / E', 'U', 'Ea'],
    padasTa: ['அ', 'இ', 'உ', 'எ'],
    boys: ['Aravind', 'Arjun', 'Ishaan', 'Udhay', 'Eswar'],
    girls: ['Ananya', 'Ishwarya', 'Uma', 'Ezhil', 'Abinaya'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 3, en: 'Rohini', ta: 'ரோகிணி', rasiIdx: 1,
    padasEn: ['O', 'Va', 'Vi', 'Vu'],
    padasTa: ['ஒ', 'வா', 'வி', 'வு'],
    boys: ['Omkar', 'Vasanth', 'Vikram', 'Vinay', 'Vishnu'],
    girls: ['Oviya', 'Varsha', 'Vidya', 'Vimala', 'Vani'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 4, en: 'Mrigashira', ta: 'மிருகசீரிஷம்', rasiIdx: 1,
    padasEn: ['Ve', 'Vo', 'Ka', 'Ki'],
    padasTa: ['வே', 'வோ', 'கா', 'கி'],
    boys: ['Velan', 'Venkat', 'Karthik', 'Kiran', 'Kishore'],
    girls: ['Veda', 'Kavya', 'Keerthana', 'Kaveri', 'Kalyani'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 5, en: 'Ardra', ta: 'திருவாதிரை', rasiIdx: 2,
    padasEn: ['Ku', 'Gha / Ka', 'Nga / Cha', 'Chha'],
    padasTa: ['கு', 'க', 'ஞ / ச', 'ச'],
    boys: ['Kumaran', 'Kugan', 'Gokul', 'Charan', 'Chandru'],
    girls: ['Kumudha', 'Gayathri', 'Charulatha', 'Chandra'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 6, en: 'Punarvasu', ta: 'புனர்பூசம்', rasiIdx: 2,
    padasEn: ['Ke', 'Ko', 'Ha', 'Hi'],
    padasTa: ['கே', 'கோ', 'ஹா', 'ஹி'],
    boys: ['Keshav', 'Kovalan', 'Harish', 'Hari', 'Hitesh'],
    girls: ['Keerthi', 'Komal', 'Harini', 'Hamsa', 'Hema'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 7, en: 'Pushya', ta: 'பூசம்', rasiIdx: 3,
    padasEn: ['Hu', 'He', 'Ho', 'Da'],
    padasTa: ['ஹு', 'ஹே', 'ஹோ', 'டா'],
    boys: ['Hemanth', 'Hruday', 'Daksh', 'Darshan', 'Damodar'],
    girls: ['Hema', 'Hemalatha', 'Dakshayani', 'Darshini'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 8, en: 'Ashlesha', ta: 'ஆயில்யம்', rasiIdx: 3,
    padasEn: ['Di', 'Du', 'De', 'Do'],
    padasTa: ['டி', 'டு', 'டே', 'டோ'],
    boys: ['Dinesh', 'Dev', 'Devan', 'Dheena', 'Durai'],
    girls: ['Divya', 'Devika', 'Deepa', 'Dhanya', 'Durga'],
    shanti: (pada) => ({
      hasDosha: true,
      level: pada >= 2 ? 'important' : 'mild',
      titleEn: `Ashlesha Nakshatra Shanti (Pada ${pada})`,
      titleTa: `ஆயில்யம் நட்சத்திர சாந்தி (${pada}-ம் பாதம்)`,
      descEn: pada === 4
        ? 'Ashlesha Pada 4 ends in Gandanta (Cancer 26°40\'–30°). Perform Ashlesha Shanti & Sarpa/Naga Puja before Namakaranam.'
        : 'Ashlesha belongs to Abhukta/Sarpa group. Traditional Ashlesha Shanti (Naga Puja & Ghee/Sesame Danam) is recommended for child & family well-being.',
      descTa: pada === 4
        ? 'ஆயில்யம் 4-ம் பாதம் கண்டாந்த அமைப்பாகும். பெயர் சூட்டுவதற்கு முன் ஆயில்யம் நட்சத்திர சாந்தி & நாக பூஜை செய்வது அவசியம்.'
        : 'ஆயில்யம் சர்ப்ப நட்சத்திரம் என்பதால் குழந்தை மற்றும் குடும்ப நலனுக்காக ஆயில்யம் சாந்தி & எள்/நெய் தானம் செய்வது உத்தமம்.',
    }),
  },
  {
    idx: 9, en: 'Magha', ta: 'மகம்', rasiIdx: 4,
    padasEn: ['Ma', 'Mi', 'Mu', 'Me'],
    padasTa: ['மா', 'மி', 'மு', 'மே'],
    boys: ['Madhav', 'Mithun', 'Murugan', 'Mukund', 'Meenakshi Sundaram'],
    girls: ['Madhavi', 'Mithra', 'Meenakshi', 'Meera', 'Manasa'],
    shanti: (pada) => pada === 1
      ? { hasDosha: true, level: 'important', titleEn: 'Magha Pada 1 (Gandanta)', titleTa: 'மகம் 1-ம் பாதம் (கண்டாந்தம்)', descEn: 'Magha Pada 1 (Leo 0°–3°20\') falls in Gandanta. Perform Magha Nakshatra Shanti & Pitru/Ganesha Puja.', descTa: 'மகம் 1-ம் பாதம் கண்டாந்த அமைப்பாகும். மகம் நட்சத்திர சாந்தி மற்றும் விநாயகர்/பித்ரு வழிபாடு செய்வது நன்று.' }
      : { hasDosha: false },
  },
  {
    idx: 10, en: 'Purva Phalguni', ta: 'பூரம்', rasiIdx: 4,
    padasEn: ['Mo', 'Ta', 'Ti', 'Tu'],
    padasTa: ['மோ', 'டா', 'டி', 'டு'],
    boys: ['Mohan', 'Mouli', 'Tarun', 'Tilak', 'Tharun'],
    girls: ['Mohana', 'Tanvi', 'Thara', 'Tulasi', 'Tharini'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 11, en: 'Uttara Phalguni', ta: 'உத்திரம்', rasiIdx: 4,
    padasEn: ['Te', 'To', 'Pa', 'Pi'],
    padasTa: ['டே', 'டோ', 'பா', 'பி'],
    boys: ['Tejas', 'Pranav', 'Parthiban', 'Praveen', 'Pradeep'],
    girls: ['Tejaswini', 'Pavithra', 'Priya', 'Pooja', 'Pallavi'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 12, en: 'Hasta', ta: 'ஹஸ்தம்', rasiIdx: 5,
    padasEn: ['Pu', 'Sha', 'Na / Naa', 'Tha'],
    padasTa: ['பூ', 'ஷ', 'ண / நா', 'தா'],
    boys: ['Pugazh', 'Sharath', 'Nandha', 'Naveen', 'Tharun'],
    girls: ['Poornima', 'Shalini', 'Nandhini', 'Nayana', 'Tharini'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 13, en: 'Chitra', ta: 'சித்திரை', rasiIdx: 5,
    padasEn: ['Pe', 'Po', 'Ra', 'Ri'],
    padasTa: ['பே', 'போ', 'ரா', 'ரி'],
    boys: ['Perumal', 'Ponnambalam', 'Raghav', 'Rishi', 'Rajesh'],
    girls: ['Poomani', 'Ponni', 'Radha', 'Riya', 'Ramya'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 14, en: 'Swati', ta: 'சுவாதி', rasiIdx: 6,
    padasEn: ['Ru', 'Re', 'Ro', 'Ta'],
    padasTa: ['ரு', 'ரே', 'ரோ', 'தா'],
    boys: ['Rudra', 'Rohan', 'Rohit', 'Tamil', 'Tanish'],
    girls: ['Rukmini', 'Revathi', 'Roshini', 'Tamizh', 'Tanvi'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 15, en: 'Vishakha', ta: 'விசாகம்', rasiIdx: 6,
    padasEn: ['Ti', 'Tu', 'Te', 'To'],
    padasTa: ['தி', 'து', 'தே', 'தோ'],
    boys: ['Thirumal', 'Tushar', 'Dev', 'Devan', 'Thiru'],
    girls: ['Divya', 'Thulasi', 'Devika', 'Deepika', 'Thilaga'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 16, en: 'Anuradha', ta: 'அனுஷம்', rasiIdx: 7,
    padasEn: ['Na', 'Ni', 'Nu', 'Ne'],
    padasTa: ['நா', 'நி', 'நு', 'நே'],
    boys: ['Nandha', 'Nikhil', 'Nithin', 'Nehru', 'Narayanan'],
    girls: ['Nandhini', 'Nithya', 'Nivedha', 'Neha', 'Nalini'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 17, en: 'Jyeshtha', ta: 'கேட்டை', rasiIdx: 7,
    padasEn: ['No', 'Ya', 'Yi', 'Yu'],
    padasTa: ['நோ', 'யா', 'யி', 'யு'],
    boys: ['Yashwanth', 'Yadhav', 'Yogesh', 'Yuvan', 'Yuvaraj'],
    girls: ['Yamuna', 'Yashoda', 'Yogitha', 'Yuvashree'],
    shanti: (pada) => ({
      hasDosha: true,
      level: pada === 4 ? 'important' : 'mild',
      titleEn: `Jyeshtha Nakshatra Shanti (Pada ${pada})`,
      titleTa: `கேட்டை நட்சத்திர சாந்தி (${pada}-ம் பாதம்)`,
      descEn: pada === 4
        ? 'Jyeshtha Pada 4 (Scorpio 26°40\'–30°) is Gandanta. Perform Jyeshtha Shanti & Indra/Vishnu Puja before naming.'
        : 'Jyeshtha belongs to the Gandanta/Moola Shanti group. Performing simple Jyeshtha Shanti & Vishnu Sahasranamam Archana brings great protection.',
      descTa: pada === 4
        ? 'கேட்டை 4-ம் பாதம் கண்டாந்த அமைப்பாகும். பெயர் சூட்டுவதற்கு முன் கேட்டை சாந்தி & பெருமாள் அர்ச்சனை செய்வது அவசியம்.'
        : 'கேட்டை நட்சத்திரத்திற்கு எளிய நட்சத்திர சாந்தி & விஷ்ணு வழிபாடு செய்வது குழந்தைக்கு மிகுந்த நன்மை தரும்.',
    }),
  },
  {
    idx: 18, en: 'Mula', ta: 'மூலம்', rasiIdx: 8,
    padasEn: ['Ye', 'Yo', 'Bha / Ba', 'Bhi / Bi'],
    padasTa: ['யே', 'யோ', 'பா', 'பீ'],
    boys: ['Yogesh', 'Yoganand', 'Bharath', 'Bhuvan', 'Balaji'],
    girls: ['Yogitha', 'Bhavani', 'Bhanu', 'Bhargavi', 'Bhoomika'],
    shanti: (pada) => ({
      hasDosha: true,
      level: pada === 1 ? 'important' : 'mild',
      titleEn: `Moola Nakshatra Shanti (Pada ${pada})`,
      titleTa: `மூலம் நட்சத்திர சாந்தி (${pada}-ம் பாதம்)`,
      descEn: pada === 1
        ? 'Moola Pada 1 (Sagittarius 0°–3°20\') is Gandanta. Classical texts advise performing Moola Shanti Homa & Rudrabhishekam before the father sees the child or before naming.'
        : `Moola Pada ${pada} falls in Moola group. Performing Moola Nakshatra Shanti / Hanuman & Ganesha Puja ensures harmony and prosperity.`,
      descTa: pada === 1
        ? 'மூலம் 1-ம் பாதம் கண்டாந்த அமைப்பாகும். சாஸ்திரப்படி மூலம் சாந்தி ஹோமம் மற்றும் ருத்ராபிஷேகம் செய்த பின் நாமகரணம் செய்வது மிகச் சிறந்தது.'
        : `மூலம் ${pada}-ம் பாதத்திற்கு எளிய மூலம் நட்சத்திர சாந்தி & ஆஞ்சநேயர்/விநாயகர் வழிபாடு செய்வது குடும்ப வளம் தரும்.`,
    }),
  },
  {
    idx: 19, en: 'Purva Ashadha', ta: 'பூராடம்', rasiIdx: 8,
    padasEn: ['Bhu / Bu', 'Dha', 'Pha', 'Dha'],
    padasTa: ['பூ', 'தா', 'பா', 'டா'],
    boys: ['Bhuvan', 'Dhanush', 'Dharma', 'Bhoopathi', 'Pranav'],
    girls: ['Bhuvana', 'Dhanya', 'Dharani', 'Pavithra'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 20, en: 'Uttara Ashadha', ta: 'உத்திராடம்', rasiIdx: 8,
    padasEn: ['Bhe / Be', 'Bho / Bo', 'Ja', 'Ji'],
    padasTa: ['பே', 'போ', 'ஜா', 'ஜி'],
    boys: ['Jagadish', 'Jagan', 'Jithesh', 'Jeevan', 'Bhoominathan'],
    girls: ['Janani', 'Jaya', 'Jeevitha', 'Jagruthi'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 21, en: 'Shravana', ta: 'திருவோணம்', rasiIdx: 9,
    padasEn: ['Ju / Khi', 'Je / Khu', 'Jo / Khe', 'Gha / Kho'],
    padasTa: ['ஜு / கி', 'ஜே / கு', 'ஜோ / கே', 'கா / கோ'],
    boys: ['Jeevan', 'Kishore', 'Kumaran', 'Gokul', 'Karthik'],
    girls: ['Jeevitha', 'Keerthana', 'Kumudha', 'Gowri', 'Kausalya'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 22, en: 'Dhanishta', ta: 'அவிட்டம்', rasiIdx: 9,
    padasEn: ['Ga', 'Gi', 'Gu', 'Ge'],
    padasTa: ['கா', 'கி', 'கு', 'கே'],
    boys: ['Ganesh', 'Girish', 'Guhan', 'Gautham', 'Govind'],
    girls: ['Gayathri', 'Gita', 'Gunasundari', 'Geetha'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 23, en: 'Shatabhisha', ta: 'சதயம்', rasiIdx: 10,
    padasEn: ['Go', 'Sa', 'Si', 'Su'],
    padasTa: ['கோ', 'சா', 'சி', 'சு'],
    boys: ['Govind', 'Sanjay', 'Siddharth', 'Surya', 'Sundar'],
    girls: ['Gomathi', 'Sandhya', 'Sindhu', 'Subha', 'Sujatha'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 24, en: 'Purva Bhadrapada', ta: 'பூரட்டாதி', rasiIdx: 10,
    padasEn: ['Se', 'So', 'Da', 'Di'],
    padasTa: ['சே', 'சோ', 'தா', 'தி'],
    boys: ['Senthil', 'Somesh', 'Daksh', 'Dinesh', 'Darshan'],
    girls: ['Selvi', 'Sowmya', 'Dhanya', 'Divya', 'Dharani'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 25, en: 'Uttara Bhadrapada', ta: 'உத்திரட்டாதி', rasiIdx: 11,
    padasEn: ['Du', 'Tha', 'Jha', 'Da / Gya'],
    padasTa: ['து', 'த', 'ஞ', 'தா'],
    boys: ['Durai', 'Tharun', 'Dhanush', 'Gnanavel', 'Dharma'],
    girls: ['Durga', 'Tharini', 'Dhanya', 'Gnanambal'],
    shanti: () => ({ hasDosha: false }),
  },
  {
    idx: 26, en: 'Revati', ta: 'ரேவதி', rasiIdx: 11,
    padasEn: ['De', 'Do', 'Cha', 'Chi'],
    padasTa: ['தே', 'தோ', 'சா', 'சி'],
    boys: ['Dev', 'Devan', 'Chandru', 'Charan', 'Chidambaram'],
    girls: ['Devika', 'Deepa', 'Charulatha', 'Chitra', 'Chinmayi'],
    shanti: (pada) => pada === 4
      ? { hasDosha: true, level: 'important', titleEn: 'Revati Pada 4 (Gandanta)', titleTa: 'ரேவதி 4-ம் பாதம் (கண்டாந்தம்)', descEn: 'Revati Pada 4 (Pisces 26°40\'–30°) is Gandanta. Perform Revati Nakshatra Shanti & Vishnu/Ganesha Puja before naming.', descTa: 'ரேவதி 4-ம் பாதம் கண்டாந்த அமைப்பாகும். ரேவதி நட்சத்திர சாந்தி & விநாயகர்/பெருமாள் வழிபாடு செய்வது நன்று.' }
      : { hasDosha: false },
  },
];

function addDaysFmt(dobStr, days) {
  if (!dobStr) return '---';
  const d = new Date(`${dobStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return '---';
  d.setDate(d.getDate() + days);
  return `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
}

export default function BabyNamingView() {
  const { lang } = useLang();
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [mode, setMode] = useState('birth'); // 'birth' | 'manual'
  const [gender, setGender] = useState('boy'); // 'boy' | 'girl'
  const [dob, setDob] = useState('');
  const [dobTime, setDobTime] = useState('');
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('Tamil Nadu');
  const [city, setCity] = useState('');
  const [lat, setLat] = useState('');
  const [lon, setLon] = useState('');
  const [utcOffset, setUtcOffset] = useState(5.5);

  const handleLocationChange = ({ country: c, state: s, city: ci }) => {
    if (!ci) {
      setLat('');
      setLon('');
      return;
    }
    const coords = lookupCoordinates(ci, s, c);
    if (coords) {
      setLat(coords.latDec);
      setLon(coords.lonDec);
      setUtcOffset(coords.tz);
    }
  };

  const [manualNakIdx, setManualNakIdx] = useState(-1);
  const [manualPada, setManualPada] = useState(1);

  const birthResult = useMemo(() => {
    if (mode !== 'birth' || !dob || !dobTime) return null;
    try {
      const horo = calculateThirukanithaHoroscope({
        name: 'Baby',
        dob,
        dobTime,
        lat: Number(lat) || 13.0827,
        lon: Number(lon) || 80.2707,
        utcOffset: Number(utcOffset) || 5.5,
      });
      const moon = horo?.planets?.find((p) => p.id === 'moon');
      const lagna = horo?.planets?.find((p) => p.id === 'lagna');
      const nakIdx = moon && typeof moon.nakshatra === 'number' ? moon.nakshatra : 0;
      const pada = moon && typeof moon.pada === 'number' ? moon.pada : 1;
      const rasiIdx = moon && typeof moon.rasi === 'number' ? moon.rasi : 0;
      const lagnaIdx = lagna && typeof lagna.rasi === 'number' ? lagna.rasi : 0;
      return {
        nakIdx,
        pada,
        rasiIdx,
        lagnaIdx,
        tithiTa: horo?.summary?.tithi?.ta || '',
        tithiEn: horo?.summary?.tithi?.en || '',
      };
    } catch {
      return null;
    }
  }, [mode, dob, dobTime, lat, lon, utcOffset]);

  const hasResult = (mode === 'birth' && Boolean(birthResult)) || (mode === 'manual' && manualNakIdx >= 0);
  const activeNakIdx = mode === 'birth' && birthResult ? birthResult.nakIdx : Math.max(0, manualNakIdx);
  const activePada = mode === 'birth' && birthResult ? birthResult.pada : manualPada;

  const nakData = NAKSHATRA_NAMING_DATA[activeNakIdx] || NAKSHATRA_NAMING_DATA[0];
  const shantiCheck = useMemo(() => {
    const base = nakData.shanti(activePada);
    const tithiStr = String(birthResult?.tithiEn || '').toLowerCase();
    const hasTithiDosha = tithiStr.includes('amavasya') || tithiStr.includes('chaturdashi');
    return { ...base, hasTithiDosha, tithiEn: birthResult?.tithiEn, tithiTa: birthResult?.tithiTa };
  }, [nakData, activePada, birthResult]);

  const activeSyllableEn = nakData.padasEn[activePada - 1] || nakData.padasEn[0];
  const activeSyllableTa = nakData.padasTa[activePada - 1] || nakData.padasTa[0];

  const namakaranamDates = useMemo(() => {
    if (mode !== 'birth' || !dob) return [];
    return [
      { day: 10, labelEn: '10th Day (Dashami / Classic)', labelTa: '10-ம் நாள் (தசம தினம்)', date: addDaysFmt(dob, 9) },
      { day: 12, labelEn: '12th Day (Dwadasha — Most Auspicious)', labelTa: '12-ம் நாள் (துவாதச தினம் — மிக உத்தமம்)', date: addDaysFmt(dob, 11) },
      { day: 16, labelEn: '16th Day (Shodasha — Punyahavachanam)', labelTa: '16-ம் நாள் (புண்யாஹவாசனம்)', date: addDaysFmt(dob, 15) },
      { day: 28, labelEn: '28th Day (Janma Nakshatra Return)', labelTa: '28-ம் நாள் (ஜென்ம நட்சத்திரம்)', date: addDaysFmt(dob, 27) },
      { day: 100, labelEn: '100th Day (Shatadina)', labelTa: '100-ம் நாள்', date: addDaysFmt(dob, 99) },
    ];
  }, [mode, dob]);

  const suggestedNames = gender === 'boy' ? nakData.boys : nakData.girls;

  const babyPrintDetails = useMemo(() => {
    const genderLabel = gender === 'boy'
      ? (isTa ? 'ஆண் குழந்தை' : 'Baby Boy')
      : (isTa ? 'பெண் குழந்தை' : 'Baby Girl');
    const rasiObj = RASHIS[birthResult ? birthResult.rasiIdx : nakData.rasiIdx];
    const rasiName = (isTa ? rasiObj?.ta : rasiObj?.en) || '—';
    const lagnaObj = birthResult ? RASHIS[birthResult.lagnaIdx] : null;
    const lagnaName = lagnaObj ? (isTa ? lagnaObj.ta : lagnaObj.en) : '—';
    const nakWithPada = isTa
      ? `${nakData.ta} - பாதம் ${activePada}`
      : `${nakData.en} - Pada ${activePada}`;
    const sylDisplay = isTa
      ? `${activeSyllableTa} (${activeSyllableEn})`
      : `${activeSyllableEn} (${activeSyllableTa})`;

    if (mode === 'birth') {
      const dobFmt = (() => {
        if (!dob) return '—';
        const base = formatDobDDMMYYYY(dob, dob);
        const parts = String(dob).trim().split(/[-/.]/);
        let y, m, d;
        if (parts.length === 3 && parts[0].length === 4) { [y, m, d] = parts.map(Number); }
        else if (parts.length === 3 && parts[2].length === 4) { [d, m, y] = parts.map(Number); }
        if (y && m >= 1 && m <= 12 && d >= 1 && d <= 31) {
          const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
          const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          const daysTa = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
          return `${base} / ${isTa ? daysTa[dow] : daysEn[dow]}`;
        }
        return base;
      })();
      const placeStr = city
        ? (country && !city.toLowerCase().includes(country.toLowerCase()) ? `${city} / ${country}` : city)
        : (country || '—');

      return {
        subjectName: isTa ? `${genderLabel} — நாமகரண அறிக்கை` : `${genderLabel} — Namakaranam Profile`,
        leftRows: [
          { label: isTa ? 'லக்னம்' : 'Lagna', value: lagnaName, highlight: true },
          { label: isTa ? 'ராசி' : 'Rasi (Moon)', value: rasiName },
          { label: isTa ? 'நட்சத்திரம்' : 'Nakshatra', value: nakWithPada },
        ],
        rightRows: [
          { label: isTa ? 'பிறந்த தேதி' : 'Date of Birth', value: dobFmt },
          { label: isTa ? 'பிறந்த நேரம்' : 'Time of Birth', value: dobTime || '—' },
          { label: isTa ? 'பிறந்த ஊர்' : 'Place of Birth', value: placeStr },
        ],
      };
    }

    return {
      subjectName: `${genderLabel} (${isTa ? nakData.ta : nakData.en})`,
      leftRows: [
        { label: isTa ? 'நட்சத்திரம்' : 'Nakshatra', value: nakWithPada, highlight: true },
        { label: isTa ? 'ராசி' : 'Janma Rasi', value: rasiName },
        { label: isTa ? 'பெயர் எழுத்து' : 'Starting Syllable', value: sylDisplay },
      ],
      rightRows: [
        { label: isTa ? 'குழந்தை பாலினம்' : 'Child Gender', value: genderLabel },
        { label: isTa ? 'தேர்வு முறை' : 'Mode', value: isTa ? 'நட்சத்திரம் & பாதம்' : 'By Nakshatra & Pada' },
        {
          label: isTa ? 'தோஷ நிலை' : 'Dosha Check',
          value: shantiCheck.hasDosha
            ? (isTa ? 'சாந்தி பரிந்துரைக்கப்படுகிறது' : 'Shanti Recommended')
            : (isTa ? 'தோஷம் இல்லை (சுபம்)' : 'No Dosha (Auspicious)'),
        },
      ],
    };
  }, [
    mode, gender, isTa, dob, dobTime, city, country,
    birthResult, nakData, activePada, activeSyllableEn, activeSyllableTa, shantiCheck,
  ]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header & Input Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-2">
              <Baby className="w-5 h-5 text-amber-600" />
              <span>{tr('Kuzhandhai Jathagam & Baby Naming', 'குழந்தை ஜாதகம் & பெயர் சூட்டல் (நாமகரணம்)')}</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-stone-400 mt-0.5">
              {tr(
                'Auspicious starting syllables by Nakshatra & Pada, Namakaranam Muhurtham, and Nakshatra Dosha / Shanti Check.',
                'நட்சத்திரம் & பாதம் வாரியான நாம எழுத்துக்கள், நாமகரண முகூர்த்தம் மற்றும் நட்சத்திர தோஷம் / சாந்தி ஆய்வு.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printElementById('printable-baby-naming', 'Kuzhandhai_Baby_Naming', { pageSize: 'A4 portrait', pageMargin: '12mm 10mm', printType: 'babyNaming' })}
              className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{tr('Print / Save PDF', 'A4 அச்சு / PDF')}</span>
            </button>
          </div>
        </div>

        {/* Mode & Gender Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="inline-flex rounded-xl bg-amber-50 dark:bg-stone-900 p-1 border border-amber-200 dark:border-stone-700">
            <button
              type="button"
              onClick={() => setMode('birth')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                mode === 'birth' ? 'bg-[#7A1A22] text-white shadow-2xs' : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {tr('By Birth Date & Time', 'பிறந்த தேதி & நேரம் மூலம்')}
            </button>
            <button
              type="button"
              onClick={() => setMode('manual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                mode === 'manual' ? 'bg-[#7A1A22] text-white shadow-2xs' : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {tr('By Nakshatra & Pada', 'நட்சத்திரம் & பாதம் தேர்வு')}
            </button>
          </div>

          <div className="inline-flex rounded-xl bg-stone-100 dark:bg-stone-900 p-1 border border-stone-200 dark:border-stone-700">
            <button
              type="button"
              onClick={() => setGender('boy')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                gender === 'boy' ? 'bg-indigo-600 text-white' : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {tr('Baby Boy', 'ஆண் குழந்தை')}
            </button>
            <button
              type="button"
              onClick={() => setGender('girl')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                gender === 'girl' ? 'bg-rose-600 text-white' : 'text-stone-700 dark:text-stone-300'
              }`}
            >
              {tr('Baby Girl', 'பெண் குழந்தை')}
            </button>
          </div>
        </div>

        {/* Inputs */}
        {mode === 'birth' ? (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Birth Date', 'பிறந்த தேதி')}</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-[#16110E] font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Birth Time', 'பிறந்த நேரம்')}</label>
                <input
                  type="time"
                  value={dobTime}
                  onChange={(e) => setDobTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-[#16110E] font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">Lat</label>
                <input
                  type="number"
                  step="0.01"
                  value={lat}
                  placeholder="13.08"
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-[#16110E] font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">Lon</label>
                <input
                  type="number"
                  step="0.01"
                  value={lon}
                  placeholder="80.27"
                  onChange={(e) => setLon(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-[#16110E] font-mono font-bold"
                />
              </div>
            </div>
            <LocationHierarchyInput
              country={country} setCountry={setCountry}
              state={state} setState={setState}
              city={city} setCity={setCity}
              onLocationChange={handleLocationChange}
              required={false}
              theme="amber"
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Select Nakshatra', 'நட்சத்திரம் தேர்வு செய்க')}</label>
              <select
                value={manualNakIdx}
                onChange={(e) => setManualNakIdx(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-[#16110E] font-bold cursor-pointer"
              >
                <option value={-1}>{tr('-- Select Nakshatra --', '-- நட்சத்திரம் தேர்வு செய்க --')}</option>
                {NAKSHATRA_LIST.map((n) => (
                  <option key={n.idx} value={n.idx}>{isTa ? n.ta : n.en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Select Pada (1–4)', 'பாதம் தேர்வு செய்க (1–4)')}</label>
              <select
                value={manualPada}
                onChange={(e) => setManualPada(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-amber-50/40 dark:bg-[#16110E] font-bold cursor-pointer"
              >
                {[1, 2, 3, 4].map((p) => (
                  <option key={p} value={p}>{isTa ? `${p}-ம் பாதம்` : `Pada ${p}`}</option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Printable Report Area */}
      {!hasResult ? (
        <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-6 text-center text-xs text-stone-500 dark:text-stone-400">
          {mode === 'birth'
            ? tr('Enter Birth Date & Time above to calculate Nakshatra, Pada, starting syllables, Shanti check, and Namakaranam Muhurtham.', 'நட்சத்திரம், பாதம், பெயர் எழுத்துக்கள், சாந்தி ஆய்வு மற்றும் நாமகரண முகூர்த்தம் காண மேலே பிறந்த தேதி & நேரத்தை உள்ளிடவும்.')
            : tr('Select a Nakshatra and Pada above to view auspicious starting syllables and Shanti guidance.', 'நாம எழுத்துக்கள் மற்றும் சாந்தி விவரங்களைக் காண மேலே நட்சத்திரம் & பாதத்தைத் தேர்வு செய்யவும்.')}
        </div>
      ) : (
      <div id="printable-baby-naming" className="space-y-4 print:space-y-0">
        <GuidancePrintStyle printId="printable-baby-naming" isTa={isTa} />
        <style>{`
          @media print {
            #printable-baby-naming .bn-card {
              border: 1px solid #000000 !important;
              border-radius: 2px !important;
              background: #FFFFFF !important;
              padding: 7px 9px !important;
              margin-bottom: 6px !important;
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-baby-naming .bn-card.bn-card-last {
              margin-bottom: 0 !important;
            }
            #printable-baby-naming .bn-card .space-y-4 > * + * {
              margin-top: 6px !important;
            }
            #printable-baby-naming .bn-avoid-split {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-baby-naming .bn-grid-4 {
              display: grid !important;
              grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
              gap: 5px !important;
            }
            #printable-baby-naming .bn-grid-3 {
              display: grid !important;
              grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
              gap: 5px !important;
            }
            #printable-baby-naming .bn-grid-4 > div,
            #printable-baby-naming .bn-grid-3 > div {
              margin-bottom: 0 !important;
              padding: 5px 7px !important;
              border: 1px solid #4B5563 !important;
              border-radius: 2px !important;
              background: #FFFFFF !important;
            }
            #printable-baby-naming .bn-grid-4 > div.bn-kpi-accent {
              border: 1.5px solid #000000 !important;
              background: #F3F4F6 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-baby-naming .bn-grid-4 > div.bn-pada-active {
              background: #E5E7EB !important;
              color: #000000 !important;
              border: 2px solid #000000 !important;
              font-weight: 900 !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-baby-naming .bn-grid-4 > div.bn-pada-active span {
              color: #000000 !important;
            }
            #printable-baby-naming .bn-names-box {
              padding: 5px 7px !important;
              margin-bottom: 0 !important;
              border: 1px solid #4B5563 !important;
              border-radius: 2px !important;
            }
            #printable-baby-naming .bn-name-pill {
              border: 1px solid #374151 !important;
              background: #F9FAFB !important;
              color: #000000 !important;
              border-radius: 3px !important;
              padding: 2px 8px !important;
              font-size: 10px !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            #printable-baby-naming .bn-shanti-card {
              border: 1.5px solid #000000 !important;
              background: #F9FAFB !important;
              padding: 6px 9px !important;
              margin-bottom: 6px !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}</style>
        <GuidancePrintHeader
          user={user}
          isTa={isTa}
          titleEn="KUZHANDHAI JATHAGAM & BABY NAMING (NAMAKARANAM) REPORT"
          titleTa="குழந்தை ஜாதகம் & நாமகரண (பெயர் சூட்டல்) அறிக்கை"
          customDetails={babyPrintDetails}
        />
        {/* 1. Primary Nakshatra, Pada & Starting Syllable Highlight */}
        <div className="bn-card bg-gradient-to-br from-amber-50 via-[#FFFDF8] to-amber-50 dark:from-[#231B16] dark:via-[#1E1815] dark:to-[#231B16] border border-amber-300 dark:border-amber-800/60 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:space-y-2.5">
          <div className="bn-grid-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/90 dark:bg-stone-900/70 rounded-xl p-3 border border-amber-200/80 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Janma Nakshatra', 'ஜென்ம நட்சத்திரம்')}</div>
              <div className="text-sm sm:text-base font-black text-[#7A1A22] dark:text-amber-200 mt-0.5">
                {isTa ? nakData.ta : lang === 'kn' ? (NAKSHATRAS_KN[activeNakIdx] || nakData.en) : nakData.en}
              </div>
            </div>
            <div className="bg-white/90 dark:bg-stone-900/70 rounded-xl p-3 border border-amber-200/80 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Nakshatra Pada', 'நட்சத்திர பாதம்', 'ನಕ್ಷತ್ರ ಪಾದ')}</div>
              <div className="text-sm sm:text-base font-black text-indigo-800 dark:text-indigo-300 mt-0.5">
                {isTa ? `${activePada}-ம் பாதம்` : lang === 'kn' ? `ಪಾದ ${activePada}` : `Pada ${activePada}`}
              </div>
            </div>
            <div className="bg-white/90 dark:bg-stone-900/70 rounded-xl p-3 border border-amber-200/80 dark:border-stone-700">
              <div className="text-[10px] font-bold uppercase text-amber-800 dark:text-amber-400">{tr('Janma Rasi', 'ஜென்ம ராசி', 'ಜನ್ಮ ರಾಶಿ')}</div>
              <div className="text-sm sm:text-base font-black text-stone-900 dark:text-stone-100 mt-0.5">
                {isTa
                  ? RASHIS[birthResult ? birthResult.rasiIdx : nakData.rasiIdx]?.ta
                  : lang === 'kn'
                    ? RASHIS_KN[birthResult ? birthResult.rasiIdx : nakData.rasiIdx]
                    : RASHIS[birthResult ? birthResult.rasiIdx : nakData.rasiIdx]?.en}
              </div>
            </div>
            <div className="bn-kpi-accent bg-emerald-50 dark:bg-emerald-950/40 rounded-xl p-3 border border-emerald-300 dark:border-emerald-700">
              <div className="text-[10px] font-bold uppercase text-emerald-800 dark:text-emerald-300">{tr('Auspicious Syllable', 'பெயர் முதல் எழுத்து', 'ಶುಭ ನಾಮಾಕ್ಷರ')}</div>
              <div data-no-translate="true" className="text-base sm:text-lg font-black text-emerald-800 dark:text-emerald-200 mt-0.5">
                {isTa ? `${activeSyllableTa} (${activeSyllableEn})` : lang === 'kn' ? activeSyllableEn : `${activeSyllableEn} (${activeSyllableTa})`}
              </div>
            </div>
          </div>

          {/* All 4 Padas of this Nakshatra */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
              {isTa
                ? `${nakData.ta} — 4 பாதங்களின் பெயர் எழுத்துக்கள்`
                : lang === 'kn'
                  ? `${NAKSHATRAS_KN[activeNakIdx] || nakData.en} — 4 ಪಾದಗಳ ಶುಭ ಅಕ್ಷರಗಳು`
                  : `All 4 Padas of ${nakData.en}`}
            </div>
            <div className="bn-grid-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              {[1, 2, 3, 4].map((p) => {
                const isSel = p === activePada;
                return (
                  <div
                    key={p}
                    className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-1.5 ${
                      isSel
                        ? 'bn-pada-active bg-[#7A1A22] text-white border-[#7A1A22] font-black shadow-2xs'
                        : 'bg-white/80 dark:bg-stone-900/60 border-amber-200 dark:border-stone-700 text-stone-800 dark:text-stone-200 font-semibold'
                    }`}
                  >
                    <span className="shrink-0 whitespace-nowrap">{isTa ? `பாதம் ${p}` : lang === 'kn' ? `ಪಾದ ${p}` : `Pada ${p}`}</span>
                    <span data-no-translate="true" className="font-black text-right leading-tight">
                      {isTa ? `${nakData.padasTa[p - 1]} (${nakData.padasEn[p - 1]})` : lang === 'kn' ? nakData.padasEn[p - 1] : `${nakData.padasEn[p - 1]} (${nakData.padasTa[p - 1]})`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sample Traditional & Modern Name Suggestions */}
          <div className="bn-names-box bg-white/90 dark:bg-stone-900/70 rounded-xl p-3.5 border border-amber-200/80 dark:border-stone-700 space-y-2 print:space-y-1.5">
            <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>
                {gender === 'boy'
                  ? tr(`Suggested Baby Boy Names (${nakData.en})`, `ஆண் குழந்தை பெயர் பரிந்துரைகள் (${nakData.ta})`)
                  : tr(`Suggested Baby Girl Names (${nakData.en})`, `பெண் குழந்தை பெயர் பரிந்துரைகள் (${nakData.ta})`)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 print:gap-1.5">
              {suggestedNames.map((nm) => (
                <span
                  key={nm}
                  className="bn-name-pill px-3 py-1 rounded-full bg-amber-50 dark:bg-stone-800 border border-amber-300/80 dark:border-stone-600 text-xs font-bold text-[#7A1A22] dark:text-amber-200"
                >
                  {nm}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 2. Dosha & Shanti Check */}
        <div className={`bn-card bn-shanti-card rounded-2xl p-4 sm:p-5 border shadow-xs space-y-2 print:space-y-1 ${
          shantiCheck.hasDosha || shantiCheck.hasTithiDosha
            ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/60'
            : 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
        }`}>
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
            {shantiCheck.hasDosha || shantiCheck.hasTithiDosha ? (
              <>
                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-rose-900 dark:text-rose-200">
                  {shantiCheck.hasDosha
                    ? (isTa ? shantiCheck.titleTa : shantiCheck.titleEn)
                    : tr('Birth Tithi Shanti Note', 'பிறந்த திதி சாந்தி குறிப்பு')}
                </span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-emerald-900 dark:text-emerald-200">
                  {tr('No Nakshatra Dosha — Auspicious Birth Star', 'நட்சத்திர தோஷம் இல்லை — சுப நட்சத்திரம்')}
                </span>
              </>
            )}
          </div>

          <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
            {shantiCheck.hasDosha
              ? (isTa ? shantiCheck.descTa : shantiCheck.descEn)
              : tr(
                  `${nakData.en} Pada ${activePada} is free from Gandanta / Moola / Aslesha / Jyeshtha Nakshatra Dosha. Standard Punyahavachanam & Kuladeivam prayer is sufficient.`,
                  `${nakData.ta} ${activePada}-ம் பாதம் கண்டாந்த / மூலம் / ஆயில்யம் / கேட்டை நட்சத்திர தோஷம் அற்ற சுப நட்சத்திரமாகும். சாதாரண புண்யாஹவாசனம் மற்றும் குலதெய்வ வழிபாடு போதுமானது.`
                )}
          </p>

          {shantiCheck.hasTithiDosha && (
            <p className="text-xs font-semibold text-rose-800 dark:text-rose-300 pt-1 border-t border-rose-200/70 dark:border-rose-800/50">
              {isTa
                ? `குறிப்பு: பிறந்த திதி (${shantiCheck.tithiTa}) என்பதால், பெயர் சூட்டும் முன் எளிய திதி சாந்தி / நவக்கிரக வழிபாடு செய்வது நன்று.`
                : `Note: Birth falls on ${shantiCheck.tithiEn}. Performing a simple Tithi Shanti & Navagraha Archana before Namakaranam is auspicious.`}
            </p>
          )}
        </div>

        {/* 3. Namakaranam Muhurtham + Footer (bound together so report fits cleanly on 1 A4 page with zero orphan footer) */}
        <div className="bn-avoid-split">
          <div className="bn-card bn-card-last bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 print:space-y-2">
            <h3 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 uppercase tracking-wider flex items-center gap-2 border-b border-amber-100 dark:border-stone-800 pb-2 print:pb-1">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span>{tr('Namakaranam Muhurtham (Naming Ceremony Guide)', 'நாமகரண முகூர்த்தம் (பெயர் சூட்டு விழா வழிகாட்டி)')}</span>
            </h3>

            {namakaranamDates.length > 0 && (
              <div className="bn-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                {namakaranamDates.map((item) => (
                  <div key={item.day} className="bg-amber-50/60 dark:bg-stone-900/60 border border-amber-200/80 dark:border-stone-700 rounded-xl p-3 flex items-center justify-between gap-2">
                    <span className="font-semibold text-stone-700 dark:text-stone-300">{isTa ? item.labelTa : item.labelEn}</span>
                    <span className="font-mono font-black text-[#7A1A22] dark:text-amber-300 shrink-0">{item.date}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="bn-grid-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1 print:pt-0">
              <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-3 space-y-1">
                <div className="font-bold text-emerald-900 dark:text-emerald-200">{tr('Auspicious Weekdays', 'உகந்த கிழமைகள்')}</div>
                <p className="text-stone-700 dark:text-stone-300">
                  {tr('Monday, Wednesday, Thursday, and Friday (morning Abhijit or Subha Hora).', 'திங்கள், புதன், வியாழன் மற்றும் வெள்ளி (காலை சுப ஹோரை).')}
                </p>
              </div>
              <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3 space-y-1">
                <div className="font-bold text-amber-900 dark:text-amber-200">{tr('Auspicious Stars', 'உகந்த நட்சத்திரங்கள்')}</div>
                <p className="text-stone-700 dark:text-stone-300">
                  {tr('Ashwini, Rohini, Mrigashira, Punarvasu, Pushya, Uttara, Hasta, Chitra, Swati, Anuradha, Shravana, Dhanishta, Revati.', 'அஸ்வினி, ரோகிணி, மிருகசீரிஷம், புனர்பூசம், பூசம், உத்திரம், ஹஸ்தம், சித்திரை, சுவாதி, அனுஷம், திருவோணம், அவிட்டம், ரேவதி.')}
                </p>
              </div>
              <div className="bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/50 rounded-xl p-3 space-y-1">
                <div className="font-bold text-rose-900 dark:text-rose-200">{tr('Avoid These Tithis', 'தவிர்க்க வேண்டிய திதிகள்')}</div>
                <p className="text-stone-700 dark:text-stone-300">
                  {tr('Amavasai, Chaturthi (4), Navami (9), Chaturdashi (14), and Rikta / Ashtami days.', 'அமாவாசை, சதுர்த்தி (4), நவமி (9), சதுர்த்தசி (14) மற்றும் அஷ்டமி திதிகள்.')}
                </p>
              </div>
            </div>
          </div>
          <GuidancePrintFooter isTa={isTa} />
        </div>
      </div>
      )}
      <TabDisclaimer variant="babyNaming" />
    </div>
  );
}
