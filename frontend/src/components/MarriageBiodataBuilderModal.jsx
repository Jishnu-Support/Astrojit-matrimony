import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X, Printer, Share2, Upload, Trash2, Heart, Sparkles, User, Briefcase,
  Users, Phone, Eye, EyeOff, FileText, CheckCircle2
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import {
  getPlanetLabel,
  getRasiLabel,
  getNakshatraLabel,
} from '../utils/marriageGuidanceEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';
import { SelectOrOther } from './MatrimonySelectControls';
import GlobalCitySearchInput from './GlobalCitySearchInput';
import {
  HEIGHT_OPTIONS,
  WEIGHT_OPTIONS,
  COMPLEXION_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  RELIGION_OPTIONS,
  SUB_CASTE_BY_CASTE,
  GENERIC_SUB_CASTE_OPTIONS,
  DIET_OPTIONS,
  HABITS_OPTIONS,
  MARITAL_STATUS_OPTIONS,
  QUALIFICATION_GROUPS,
  getCasteGroupsForReligion,
  resolveOptionLabel,
} from '../utils/matrimonyOptions';

const SOUTH_CELLS = [
  { row: 0, col: 0, rasi: 11 },
  { row: 0, col: 1, rasi: 0 },
  { row: 0, col: 2, rasi: 1 },
  { row: 0, col: 3, rasi: 2 },
  { row: 1, col: 3, rasi: 3 },
  { row: 2, col: 3, rasi: 4 },
  { row: 3, col: 3, rasi: 5 },
  { row: 3, col: 2, rasi: 6 },
  { row: 3, col: 1, rasi: 7 },
  { row: 3, col: 0, rasi: 8 },
  { row: 2, col: 0, rasi: 9 },
  { row: 1, col: 0, rasi: 10 },
];

const SHORT_PLANET_TA = {
  lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத',
  jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது',
};
const SHORT_PLANET_EN = {
  lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer',
  jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket',
};

const THEMES = {
  maroon: {
    id: 'maroon',
    en: 'Traditional Maroon & Gold',
    ta: 'பாரம்பரிய மெரூன் & தங்கம்',
    outerBorder: '#7A1A22',
    innerBorder: '#D4A853',
    bg: '#FFFDF7',
    headerBg: 'linear-gradient(135deg, #6E141D 0%, #9B2335 55%, #580F17 100%)',
    headerText: '#FEF3C7',
    secBg: '#FDF2F2',
    secText: '#7A1A22',
    accent: '#9B2335',
  },
  navy: {
    id: 'navy',
    en: 'Royal Navy & Gold',
    ta: 'ராயல் நீலம் & தங்கம்',
    outerBorder: '#0F2340',
    innerBorder: '#D6AF60',
    bg: '#FFFEFA',
    headerBg: 'linear-gradient(135deg, #0B1B32 0%, #173459 55%, #0B1B32 100%)',
    headerText: '#FDE68A',
    secBg: '#F1F5F9',
    secText: '#0F2340',
    accent: '#1E3A5F',
  },
  minimal: {
    id: 'minimal',
    en: 'Clean Minimalist Ivory',
    ta: 'எளிமையான வெள்ளை',
    outerBorder: '#475569',
    innerBorder: '#CBD5E1',
    bg: '#FFFFFF',
    headerBg: 'linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%)',
    headerText: '#0F172A',
    secBg: '#F8FAFC',
    secText: '#1E293B',
    accent: '#334155',
  },
};

function computeAge(dobStr) {
  if (!dobStr) return '';
  const d = new Date(dobStr);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age > 0 && age < 120 ? `${age}` : '';
}

function CompactBiodataChart({ title, boxes, isTa, chartStyle = 'south', borderColor = '#7A1A22' }) {
  const shortMap = isTa ? SHORT_PLANET_TA : SHORT_PLANET_EN;

  if (chartStyle === 'north') {
    const northPlanets = [];
    let ascRasi = 0;
    (boxes || []).forEach((b) => {
      (b.occupants || []).forEach((o) => {
        const pid = typeof o === 'string' ? o : o.id;
        if (pid === 'lagna') ascRasi = b.rasi;
        else if (pid && pid !== 'mandi') {
          northPlanets.push({ id: pid, rasi: b.rasi, short: shortMap[pid] || pid.slice(0, 3) });
        }
      });
    });
    return (
      <div className="text-center">
        <div className="text-[9.5px] font-black mb-1" style={{ color: borderColor }}>{title}</div>
        <div className="max-w-[142px] mx-auto">
          <NorthIndianChartGrid ascRasi={ascRasi} planets={northPlanets} lang={isTa ? 'ta' : 'en'} centerTitle={title} compact />
        </div>
      </div>
    );
  }

  const byRasi = {};
  (boxes || []).forEach((b) => {
    byRasi[b.rasi] = b.occupants || [];
  });

  return (
    <div className="text-center">
      <div className="text-[9.5px] font-black mb-1" style={{ color: borderColor }}>{title}</div>
      <div
        className="grid grid-cols-4 grid-rows-4 gap-0 bg-amber-50/40 rounded overflow-hidden aspect-square w-[142px] mx-auto"
        style={{ border: `1.5px solid ${borderColor}` }}
      >
        {Array.from({ length: 16 }).map((_, idx) => {
          const row = Math.floor(idx / 4);
          const col = idx % 4;
          const isCenter = (row === 1 || row === 2) && (col === 1 || col === 2);
          if (isCenter) {
            if (row === 1 && col === 1) {
              return (
                <div
                  key="c"
                  className="col-span-2 row-span-2 flex items-center justify-center p-1 bg-amber-50/80"
                  style={{ border: `0.5px solid ${borderColor}40` }}
                >
                  <span className="text-[9px] font-black leading-tight" style={{ color: borderColor }}>{title}</span>
                </div>
              );
            }
            return null;
          }
          const cell = SOUTH_CELLS.find((c) => c.row === row && c.col === col);
          if (!cell) return <div key={idx} />;
          const occs = byRasi[cell.rasi] || [];
          return (
            <div
              key={idx}
              className="p-0.5 flex flex-wrap content-start gap-0.5 bg-white"
              style={{ border: `0.5px solid ${borderColor}55`, minHeight: '34px' }}
            >
              {occs.map((o, oi) => {
                const pid = typeof o === 'string' ? o : o.id;
                if (!pid || pid === 'mandi') return null;
                return (
                  <span
                    key={oi}
                    className={`text-[7.5px] font-extrabold leading-none ${
                      pid === 'lagna' ? 'px-0.5 rounded bg-rose-800 text-white' : 'text-slate-800'
                    }`}
                  >
                    {shortMap[pid] || pid.slice(0, 3)}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MarriageBiodataBuilderModal({
  isOpen,
  onClose,
  horoscope,
  birthData,
  analysis,
  lang = 'en',
  chartStyle = 'south',
}) {
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const letterhead = useMemo(() => getInitialLetterhead(user, isTa), [user, isTa]);

  const rawDob = birthData?.date || birthData?.dob || horoscope?.summary?.dob || '';
  const formattedDob = formatDobDDMMYYYY(rawDob);
  const autoAge = computeAge(rawDob);
  const nativeName = birthData?.name || horoscope?.summary?.name || '';
  const birthTime =
    birthData?.time ||
    birthData?.tob ||
    birthData?.birthTime ||
    horoscope?.summary?.time ||
    horoscope?.summary?.tob ||
    '';
  const birthPlace =
    birthData?.place ||
    birthData?.city ||
    birthData?.birthPlace ||
    [birthData?.cityName, birthData?.stateName].filter(Boolean).join(', ') ||
    horoscope?.summary?.place ||
    horoscope?.summary?.city ||
    '';
  const genderLabel = analysis?.isFemale
    ? (isTa ? 'பெண் (மணமகள்)' : 'Female (Bride)')
    : (isTa ? 'ஆண் (மணமகன்)' : 'Male (Groom)');

  const summary = horoscope?.summary || {};
  const tamilDateText = isTa
    ? (summary.tamilDate?.textTa || summary.tamilDate?.ta || '')
    : (summary.tamilDate?.textEn || summary.tamilDate?.en || '');
  const weekdayText = typeof summary.weekday === 'object'
    ? (isTa ? summary.weekday?.ta || summary.weekday?.en : summary.weekday?.en || summary.weekday?.ta) || ''
    : String(summary.weekday || '');
  const fullTamilDate = [tamilDateText, weekdayText].filter(Boolean).join(', ');

  const moonPada = summary.moonPada || horoscope?.planets?.find((p) => p.id === 'moon')?.pada || '';
  const nakshatraWithPada =
    (isTa ? summary.nakshatraWithPadaTa : summary.nakshatraWithPadaEn) ||
    `${getNakshatraLabel(analysis?.partnerBlueprint?.nativeNakIdx ?? 0, lang)}${moonPada ? (isTa ? ` – ${moonPada}-ம் பாதம்` : ` – Pada ${moonPada}`) : ''}`;

  const dashaBalanceText = isTa
    ? (summary.dashaBalance?.textTa || '')
    : (summary.dashaBalance?.textEn || '');

  const pakshaText = typeof summary.tithiNum === 'number'
    ? (summary.tithiNum <= 15
        ? (isTa ? 'வளர்பிறை (சுக்ல பக்ஷம்)' : 'Shukla Paksha')
        : (isTa ? 'தேய்பிறை (கிருஷ்ண பக்ஷம்)' : 'Krishna Paksha'))
    : '';
  const tithiName = (isTa ? summary.tithiNameTa : summary.tithiNameEn) || (typeof summary.tithi === 'object' ? (isTa ? summary.tithi?.ta : summary.tithi?.en) : '') || '';
  const yogaName = (isTa ? summary.yogaKarana?.yogaTa || summary.yogaKarana?.yoga?.ta : summary.yogaKarana?.yogaEn || summary.yogaKarana?.yoga?.en) || '';
  const tithiYogaText = [pakshaText, tithiName, yogaName ? (isTa ? `யோகம்: ${yogaName}` : `Yoga: ${yogaName}`) : ''].filter(Boolean).join(' • ');

  const activeMd = (horoscope?.dashaTable || []).find((d) => d.isOngoingToday);
  const activeBh = activeMd?.bhuktis?.find((b) => b.isOngoingToday);
  const currentDashaText = activeMd
    ? `${getPlanetLabel(String(activeMd.mahadashaLord?.id || activeMd.lord?.id || '').toLowerCase(), lang)} Dasha${
        activeBh ? ` – ${getPlanetLabel(String(activeBh.bhuktiLord?.id || '').toLowerCase(), lang)} Bhukti` : ''
      }`
    : '—';

  const doshaSummary = analysis?.doshas?.length
    ? analysis.doshas.map((d) => (isTa ? d.titleTa : d.titleEn)).join(' • ')
    : (isTa ? 'சுத்த ஜாதகம்' : 'Shuddha Jathagam (Clean)');

  const topMatchingStars = (analysis?.partnerBlueprint?.uttamaNakshatras || [])
    .slice(0, 6)
    .map((s) => `${getNakshatraLabel(s.nakIdx, lang)} (${s.score}/10)`)
    .join(', ');

  // Editable Biodata Form State
  const [themeId, setThemeId] = useState('maroon');
  const [invocation, setInvocation] = useState(isTa ? 'உ ஸ்ரீ விநாயகர் துணை • சுபம்' : '|| Sri Ganeshaya Namah ||');
  const [photoUrl, setPhotoUrl] = useState('');
  const [showLetterhead, setShowLetterhead] = useState(true);
  const [showIncome, setShowIncome] = useState(true);
  const [showContact, setShowContact] = useState(true);

  const [form, setForm] = useState({
    fullName: nativeName,
    height: "5'7\" (170 cm)",
    weight: '',
    bloodGroup: '',
    complexion: 'Fair / Wheatish',
    motherTongue: isTa ? 'தமிழ்' : 'Tamil',
    religion: 'Hindu',
    caste: '',
    subCaste: '',
    gothram: '',
    kuladeivam: '',
    diet: 'Vegetarian',
    habits: 'Non-Smoker • Teetotaller',
    hobbies: '',
    residenceStatus: '',
    maritalStatus: 'Unmarried',
    qualification: '',
    college: '',
    occupation: '',
    company: '',
    workLocation: '',
    annualIncome: '',
    fatherName: '',
    fatherOccupation: '',
    motherName: '',
    motherOccupation: '',
    siblings: '',
    nativePlace: birthPlace,
    assets: '',
    expectations: isTa
      ? 'நல்ல குணமும் குடும்பப் பாசமும் கொண்ட படித்த வரன்.'
      : 'Well-educated, caring partner with strong family values & horoscope match.',
    contactPhone: '',
    contactEmail: '',
    address: '',
  });

  if (!isOpen) return null;

  const theme = THEMES[themeId] || THEMES.maroon;
  const setField = (k, v) => setForm((prev) => ({ ...prev, [k]: v }));

  const casteOptions = getCasteGroupsForReligion(form.religion);
  const subCasteOptions = [
    ...(SUB_CASTE_BY_CASTE[form.caste] || []),
    ...GENERIC_SUB_CASTE_OPTIONS,
  ];
  const allSubCasteLookup = [
    ...Object.values(SUB_CASTE_BY_CASTE).flat(),
    ...GENERIC_SUB_CASTE_OPTIONS,
  ];

  // Localized display strings for A4 Preview & WhatsApp Share (preserves custom "Other" text verbatim)
  const displayComplexion = resolveOptionLabel(form.complexion, COMPLEXION_OPTIONS, lang);
  const displayWeight = resolveOptionLabel(form.weight, WEIGHT_OPTIONS, lang);
  const displayBloodGroup = resolveOptionLabel(form.bloodGroup, BLOOD_GROUP_OPTIONS, lang);
  const displayReligion = resolveOptionLabel(form.religion, RELIGION_OPTIONS, lang);
  const displayCaste = resolveOptionLabel(form.caste, casteOptions, lang);
  const displaySubCaste = resolveOptionLabel(form.subCaste, allSubCasteLookup, lang);
  const displayDiet = resolveOptionLabel(form.diet, DIET_OPTIONS, lang);
  const displayHabits = resolveOptionLabel(form.habits, HABITS_OPTIONS, lang);
  const displayMaritalStatus = resolveOptionLabel(form.maritalStatus, MARITAL_STATUS_OPTIONS, lang);
  const displayQualification = resolveOptionLabel(form.qualification, QUALIFICATION_GROUPS, lang);
  const communitySummary = [displayReligion, displayCaste, displaySubCaste].filter(Boolean).join(' / ');
  const casteSubCasteSummary = [displayCaste, displaySubCaste].filter(Boolean).join(' – ');

  const selectClass =
    'w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs text-slate-800 dark:text-stone-200';

  const handleReligionChange = (val) => {
    setForm((prev) => {
      const nextGroups = getCasteGroupsForReligion(val);
      const validCastes = new Set(
        nextGroups.flatMap((g) => g.items.map((it) => String(it.value || it).toLowerCase()))
      );
      const keepCaste = prev.caste && validCastes.has(prev.caste.toLowerCase());
      return {
        ...prev,
        religion: val,
        caste: keepCaste ? prev.caste : '',
        subCaste: keepCaste ? prev.subCaste : '',
      };
    });
  };

  const handleCasteChange = (val) => {
    setForm((prev) => {
      const allowedSubs = new Set(
        [...(SUB_CASTE_BY_CASTE[val] || []), ...GENERIC_SUB_CASTE_OPTIONS].map((s) =>
          String(s).toLowerCase()
        )
      );
      const keepSub = prev.subCaste && allowedSubs.has(prev.subCaste.toLowerCase());
      return {
        ...prev,
        caste: val,
        subCaste: keepSub ? prev.subCaste : '',
      };
    });
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handlePrint = () => {
    const safeName = String(form.fullName || nativeName || 'Client').replace(/\s+/g, '_');
    printElementById('printable-marriage-biodata', `${safeName}_Marriage_Biodata_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '6mm',
      printType: 'marriageBiodata',
    });
  };

  const handleWhatsAppShare = () => {
    const lines = [
      `✨ *${invocation}* ✨`,
      `💍 *${isTa ? 'திருமண பயோடேட்டா & ஜாதக விவரம்' : 'MARRIAGE BIODATA & HOROSCOPE'}*`,
      '',
      `👤 *${isTa ? 'பெயர்' : 'Name'}:* ${form.fullName || nativeName}`,
      `📅 *${isTa ? 'பிறந்த தேதி / நேரம்' : 'DOB / Time'}:* ${formattedDob}${autoAge ? ` (${autoAge} yrs)` : ''} • ${birthTime}`,
      `📍 *${isTa ? 'பிறந்த இடம்' : 'Birth Place'}:* ${birthPlace}`,
      fullTamilDate ? `🗓️ *${isTa ? 'தமிழ் தேதி' : 'Tamil Date'}:* ${fullTamilDate}` : '',
      form.height || displayWeight || displayComplexion
        ? `📏 *${isTa ? 'உயரம் / எடை / நிறம்' : 'Height / Weight / Colour'}:* ${[form.height, displayWeight, displayComplexion].filter(Boolean).join(' • ')}`
        : '',
      displayBloodGroup ? `🩸 *${isTa ? 'இரத்த வகை' : 'Blood Group'}:* ${displayBloodGroup}` : '',
      displayReligion ? `🕉️ *${isTa ? 'மதம்' : 'Religion'}:* ${displayReligion}` : '',
      casteSubCasteSummary ? `🏛️ *${isTa ? 'சமூகம் / உட்பிரிவு' : 'Caste / Sub-Caste'}:* ${casteSubCasteSummary}` : '',
      form.gothram ? `🙏 *${isTa ? 'கோத்திரம்' : 'Gothram'}:* ${form.gothram}` : '',
      displayDiet || displayHabits
        ? `🌿 *${isTa ? 'உணவு / பழக்கவழக்கம்' : 'Diet / Habits'}:* ${[displayDiet, displayHabits].filter(Boolean).join(' • ')}`
        : '',
      form.residenceStatus ? `🌍 *${isTa ? 'வசிப்பிடம் / விசா' : 'Residence / Visa'}:* ${form.residenceStatus}` : '',
      form.hobbies ? `🎯 *${isTa ? 'பொழுதுபோக்கு' : 'Hobbies'}:* ${form.hobbies}` : '',
      displayQualification ? `🎓 *${isTa ? 'கல்வி' : 'Education'}:* ${displayQualification}` : '',
      form.occupation ? `💼 *${isTa ? 'தொழில்' : 'Profession'}:* ${form.occupation}${form.company ? `, ${form.company}` : ''}` : '',
      showIncome && form.annualIncome ? `💰 *${isTa ? 'வருமானம்' : 'Income'}:* ${form.annualIncome}` : '',
      '',
      `🌟 *${isTa ? 'ஜாதக விவரம் (சுத்த திருக்கணிதம்)' : 'Horoscope (Suddha Thirukanitha)'}*`,
      `• ${isTa ? 'லக்னம்' : 'Lagna'}: ${getRasiLabel(analysis?.lagnaRasi ?? 0, lang)}`,
      `• ${isTa ? 'ராசி' : 'Rasi'}: ${getRasiLabel(analysis?.moonRasi ?? 0, lang)}`,
      `• ${isTa ? 'நட்சத்திரம் & பாதம்' : 'Nakshatra & Pada'}: ${nakshatraWithPada}`,
      dashaBalanceText ? `• ${isTa ? 'திசை இருப்பு' : 'Dasha Balance'}: ${dashaBalanceText}` : '',
      tithiYogaText ? `• ${isTa ? 'திதி / பக்ஷம்' : 'Tithi / Paksha'}: ${tithiYogaText}` : '',
      `• ${isTa ? 'நடப்பு தசை' : 'Current Dasha'}: ${currentDashaText}`,
      topMatchingStars ? `• ${isTa ? 'உத்தம பொருத்த நட்சத்திரங்கள்' : 'Best Matching Stars'}: ${topMatchingStars}` : '',
      '',
      form.fatherName ? `👨‍👩‍👧 *${isTa ? 'தந்தை' : 'Father'}:* ${form.fatherName}${form.fatherOccupation ? ` (${form.fatherOccupation})` : ''}` : '',
      form.motherName ? `👩 *${isTa ? 'தாய்' : 'Mother'}:* ${form.motherName}${form.motherOccupation ? ` (${form.motherOccupation})` : ''}` : '',
      showContact && form.contactPhone ? `📞 *${isTa ? 'தொடர்பு' : 'Contact'}:* ${form.contactPhone}` : '',
      '',
      `🌐 Powered by Astrojit (https://astrojit.co.in/)`,
    ].filter(Boolean);
    window.open(`https://wa.me/?text=${encodeURIComponent(lines.join('\n'))}`, '_blank', 'noopener,noreferrer');
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] bg-black/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1A1512] w-full max-w-6xl max-h-[94vh] rounded-2xl border border-rose-300/60 dark:border-rose-800/50 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 py-3 bg-gradient-to-r from-rose-900 via-[#7A1A22] to-[#1A1330] text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="text-sm font-black text-amber-100">
                {isTa ? 'திருமண பயோடேட்டா & ஜாதக அச்சு (A4)' : 'Designer Marriage Biodata & Horoscope Print Out (A4)'}
              </h3>
              <p className="text-[10.5px] text-rose-100/80">
                {isTa ? 'சுத்த திருக்கணித ஜாதக விவரங்கள் தானாக நிரப்பப்பட்டுள்ளன — குடும்ப விவரங்களைச் சேர்த்து அச்சிடுங்கள்' : 'Thirukanitha Horoscope, D1/D9 charts & matching stars auto-filled — add family & career details to print'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{isTa ? 'வாட்ஸ்அப்' : 'WhatsApp'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black cursor-pointer inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isTa ? 'A4 அச்சு / PDF' : 'Print / Save A4 PDF'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body: Left Form + Right Live A4 Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 flex-1 overflow-hidden">
          {/* LEFT: Compact Editable Form */}
          <div className="lg:col-span-5 p-4 overflow-y-auto space-y-4 border-b lg:border-b-0 lg:border-r border-stone-200 dark:border-stone-800 bg-stone-50/70 dark:bg-stone-950/40 text-xs">
            {/* Theme & Photo & Toggles */}
            <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2.5">
              <div className="text-[10.5px] font-black uppercase text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isTa ? 'வடிவமைப்பு, புகைப்படம் & தனியுரிமை' : 'Template Theme, Photo & Privacy'}</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {Object.values(THEMES).map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setThemeId(th.id)}
                    className={`px-2 py-1.5 rounded-lg text-[10px] font-bold border cursor-pointer text-center ${
                      themeId === th.id
                        ? 'bg-rose-700 text-white border-rose-800'
                        : 'bg-stone-50 dark:bg-stone-800 text-slate-700 dark:text-stone-300 border-stone-200 dark:border-stone-700'
                    }`}
                  >
                    {isTa ? th.ta : th.en}
                  </button>
                ))}
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 dark:text-stone-400 mb-0.5">
                  {isTa ? 'மங்கள தலைப்பு (குலதெய்வம் / சுபம்)' : 'Auspicious Header Invocation'}
                </label>
                <input
                  type="text"
                  value={invocation}
                  onChange={(e) => setInvocation(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs font-semibold"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label className="px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{photoUrl ? (isTa ? 'புகைப்படம் மாற்று' : 'Change Photo') : (isTa ? 'புகைப்படம் சேர்' : 'Upload Photo')}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {photoUrl && (
                  <button
                    type="button"
                    onClick={() => setPhotoUrl('')}
                    className="px-2 py-1.5 rounded-lg bg-rose-100 text-rose-700 text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{isTa ? 'நீக்கு' : 'Remove'}</span>
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { val: showLetterhead, set: setShowLetterhead, en: 'Studio Letterhead', ta: 'மைய லெட்டர்ஹெட்' },
                  { val: showIncome, set: setShowIncome, en: 'Show Income', ta: 'வருமானம் காட்டு' },
                  { val: showContact, set: setShowContact, en: 'Show Contact', ta: 'தொடர்பு காட்டு' },
                ].map((tg, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => tg.set((x) => !x)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border cursor-pointer inline-flex items-center gap-1 ${
                      tg.val ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-stone-100 border-stone-300 text-stone-500'
                    }`}
                  >
                    {tg.val ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{isTa ? tg.ta : tg.en}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Personal Details */}
            <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2">
              <div className="text-[10.5px] font-black uppercase text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>{isTa ? 'சுய விவரம்' : 'Personal & Community Details'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={form.fullName} onChange={(e) => setField('fullName', e.target.value)} placeholder={isTa ? 'முழு பெயர்' : 'Full Name'} className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'உயரம்' : 'Height'}
                  </label>
                  <SelectOrOther
                    value={form.height}
                    onChange={(v) => setField('height', v)}
                    options={HEIGHT_OPTIONS}
                    lang={lang}
                    placeholder={isTa ? 'உயரம் தேர்ந்தெடுக்க...' : 'Select Height...'}
                    otherPlaceholder={isTa ? 'உயரம் (எ.கா: 5\'7")' : 'Enter height (e.g. 5\'7")'}
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'எடை' : 'Weight'}
                  </label>
                  <SelectOrOther
                    value={form.weight}
                    onChange={(v) => setField('weight', v)}
                    options={WEIGHT_OPTIONS}
                    lang={lang}
                    placeholder={isTa ? 'எடை தேர்ந்தெடுக்க...' : 'Select Weight...'}
                    otherPlaceholder={isTa ? 'எடை (எ.கா: 65 kg)' : 'Enter weight (e.g. 65 kg)'}
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'நிறம் (Colour)' : 'Colour / Complexion'}
                  </label>
                  <SelectOrOther
                    value={form.complexion}
                    onChange={(v) => setField('complexion', v)}
                    options={COMPLEXION_OPTIONS}
                    lang={lang}
                    placeholder={isTa ? 'நிறம் தேர்ந்தெடுக்க...' : 'Select Colour...'}
                    otherPlaceholder={isTa ? 'நிறம் குறிப்பிடுக' : 'Specify colour / complexion'}
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'இரத்த வகை' : 'Blood Group'}
                  </label>
                  <SelectOrOther
                    value={form.bloodGroup}
                    onChange={(v) => setField('bloodGroup', v)}
                    options={BLOOD_GROUP_OPTIONS}
                    lang={lang}
                    allowOther={false}
                    placeholder={isTa ? 'இரத்த வகை (விருப்பம்)' : 'Blood Group (Optional)'}
                    className={selectClass}
                  />
                </div>

                {/* Split Religion / Caste / Sub-Caste Select-from-List */}
                <div className="col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-2 pt-0.5">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                      {isTa ? 'மதம்' : 'Religion'}
                    </label>
                    <SelectOrOther
                      value={form.religion}
                      onChange={handleReligionChange}
                      options={RELIGION_OPTIONS}
                      lang={lang}
                      placeholder={isTa ? 'மதம் தேர்வு...' : 'Select Religion...'}
                      otherPlaceholder={isTa ? 'மதம் குறிப்பிடுக' : 'Specify religion'}
                      className={selectClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                      {isTa ? 'சமூகம் (Caste)' : 'Caste'}
                    </label>
                    <SelectOrOther
                      key={`caste-${RELIGION_OPTIONS.some((r) => r.value === form.religion) ? form.religion : 'custom'}`}
                      value={form.caste}
                      onChange={handleCasteChange}
                      options={casteOptions}
                      lang={lang}
                      placeholder={isTa ? 'சமூகம் தேர்வு...' : 'Select Caste...'}
                      otherPlaceholder={isTa ? 'சமூகம் குறிப்பிடுக' : 'Specify caste'}
                      className={selectClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                      {isTa ? 'உட்பிரிவு (Sub-Caste)' : 'Sub-Caste'}
                    </label>
                    <SelectOrOther
                      key={`subcaste-${SUB_CASTE_BY_CASTE[form.caste] ? form.caste : 'custom'}`}
                      value={form.subCaste}
                      onChange={(v) => setField('subCaste', v)}
                      options={subCasteOptions}
                      lang={lang}
                      placeholder={isTa ? 'உட்பிரிவு தேர்வு...' : 'Select Sub-Caste...'}
                      otherPlaceholder={isTa ? 'உட்பிரிவு குறிப்பிடுக' : 'Specify sub-caste'}
                      className={selectClass}
                    />
                  </div>
                </div>

                <input type="text" value={form.gothram} onChange={(e) => setField('gothram', e.target.value)} placeholder={isTa ? 'கோத்திரம்' : 'Gothram'} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.kuladeivam} onChange={(e) => setField('kuladeivam', e.target.value)} placeholder={isTa ? 'குலதெய்வம்' : 'Kuladeivam'} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'உணவு பழக்கம் (சைவம் / அசைவம்)' : 'Diet (Veg / Non-Veg)'}
                  </label>
                  <SelectOrOther
                    value={form.diet}
                    onChange={(v) => setField('diet', v)}
                    options={DIET_OPTIONS}
                    lang={lang}
                    placeholder={isTa ? 'உணவு பழக்கம் தேர்வு...' : 'Select Diet...'}
                    otherPlaceholder={isTa ? 'உணவு பழக்கம் குறிப்பிடுக' : 'Specify diet'}
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'திருமண நிலை' : 'Marital Status'}
                  </label>
                  <SelectOrOther
                    value={form.maritalStatus}
                    onChange={(v) => setField('maritalStatus', v)}
                    options={MARITAL_STATUS_OPTIONS}
                    lang={lang}
                    placeholder={isTa ? 'திருமண நிலை தேர்வு...' : 'Select Marital Status...'}
                    otherPlaceholder={isTa ? 'திருமண நிலை குறிப்பிடுக' : 'Specify marital status'}
                    className={selectClass}
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'பழக்கவழக்கம் (புகை / மது)' : 'Habits (Smoking / Drinking)'}
                  </label>
                  <SelectOrOther
                    value={form.habits}
                    onChange={(v) => setField('habits', v)}
                    options={HABITS_OPTIONS}
                    lang={lang}
                    placeholder={isTa ? 'பழக்கவழக்கம் தேர்வு...' : 'Select Habits...'}
                    otherPlaceholder={isTa ? 'பழக்கவழக்கம் குறிப்பிடுக' : 'Specify habits'}
                    className={selectClass}
                  />
                </div>

                <input type="text" value={form.residenceStatus} onChange={(e) => setField('residenceStatus', e.target.value)} placeholder={isTa ? 'தற்போதைய வசிப்பிடம் / விசா (எ.கா: சென்னை / H1B USA)' : 'Residence / Visa / Citizenship (e.g. Chennai / H1B USA)'} className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.hobbies} onChange={(e) => setField('hobbies', e.target.value)} placeholder={isTa ? 'பொழுதுபோக்கு & ஆர்வங்கள் (இசை, பயணம், வாசிப்பு)' : 'Hobbies & Interests (e.g. Music, Travel, Reading)'} className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
              </div>
            </div>

            {/* Education & Career */}
            <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2">
              <div className="text-[10.5px] font-black uppercase text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" />
                <span>{isTa ? 'கல்வி & தொழில் விவரம்' : 'Education & Career'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'கல்வித் தகுதி' : 'Qualification'}
                  </label>
                  <SelectOrOther
                    value={form.qualification}
                    onChange={(v) => setField('qualification', v)}
                    options={QUALIFICATION_GROUPS}
                    lang={lang}
                    placeholder={isTa ? 'கல்வித் தகுதி தேர்வு...' : 'Select Qualification...'}
                    otherPlaceholder={isTa ? 'கல்வித் தகுதி (எ.கா: B.E / MBA)' : 'Specify qualification (e.g. B.E / MBA)'}
                    className={selectClass}
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'கல்லூரி / பல்கலைக்கழகம்' : 'College / University'}
                  </label>
                  <input type="text" value={form.college} onChange={(e) => setField('college', e.target.value)} placeholder={isTa ? 'கல்லூரி / பல்கலைக்கழகம்' : 'College / University'} className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                </div>
                <input type="text" value={form.occupation} onChange={(e) => setField('occupation', e.target.value)} placeholder={isTa ? 'பணி / பதவி' : 'Occupation / Role'} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.company} onChange={(e) => setField('company', e.target.value)} placeholder={isTa ? 'நிறுவனம்' : 'Company / Organization'} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'பணி இடம் (நகரம் / வெளிநாடு)' : 'Work Location'}
                  </label>
                  <GlobalCitySearchInput
                    value={form.workLocation}
                    onChangeText={(txt) => setField('workLocation', txt)}
                    onSelectCity={(c) => setField('workLocation', c.displayName || c.name)}
                    placeholder={isTa ? 'பணி நகரத்தைத் தேர்ந்தெடுக்கவும்...' : 'Select or search work city...'}
                    accent="rose"
                    showCoordBadge={false}
                    lang={lang}
                    inputClassName="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'ஆண்டு வருமானம்' : 'Annual Income'}
                  </label>
                  <input type="text" value={form.annualIncome} onChange={(e) => setField('annualIncome', e.target.value)} placeholder={isTa ? 'ஆண்டு வருமானம்' : 'Annual Income'} className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                </div>
              </div>
            </div>

            {/* Family & Contact */}
            <div className="p-3 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-2">
              <div className="text-[10.5px] font-black uppercase text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>{isTa ? 'குடும்பம், எதிர்பார்ப்பு & தொடர்பு' : 'Family, Expectations & Contact'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" value={form.fatherName} onChange={(e) => setField('fatherName', e.target.value)} placeholder={isTa ? 'தந்தை பெயர்' : "Father's Name"} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.fatherOccupation} onChange={(e) => setField('fatherOccupation', e.target.value)} placeholder={isTa ? 'தந்தை தொழில்' : "Father's Occupation"} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.motherName} onChange={(e) => setField('motherName', e.target.value)} placeholder={isTa ? 'தாய் பெயர்' : "Mother's Name"} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.motherOccupation} onChange={(e) => setField('motherOccupation', e.target.value)} placeholder={isTa ? 'தாய் தொழில்' : "Mother's Occupation"} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.siblings} onChange={(e) => setField('siblings', e.target.value)} placeholder={isTa ? 'சகோதர/சகோதரிகள்' : 'Siblings (e.g. 1 Younger Sister)'} className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'பூர்வீகம்' : 'Native Place'}
                  </label>
                  <GlobalCitySearchInput
                    value={form.nativePlace}
                    onChangeText={(txt) => setField('nativePlace', txt)}
                    onSelectCity={(c) => setField('nativePlace', c.displayName || c.name)}
                    placeholder={isTa ? 'பூர்வீக ஊரைத் தேர்ந்தெடுக்கவும்...' : 'Select or search native place...'}
                    accent="rose"
                    showCoordBadge={false}
                    lang={lang}
                    inputClassName="w-full pl-2.5 pr-8 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-stone-900 dark:text-stone-100 text-xs focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-stone-400 mb-0.5">
                    {isTa ? 'சொத்து விவரம் (விருப்பம்)' : 'Property / Assets (Optional)'}
                  </label>
                  <input type="text" value={form.assets} onChange={(e) => setField('assets', e.target.value)} placeholder={isTa ? 'சொத்து விவரம் (விருப்பம்)' : 'Property / Assets (Optional)'} className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                </div>
                <textarea rows={2} value={form.expectations} onChange={(e) => setField('expectations', e.target.value)} placeholder={isTa ? 'எதிர்பார்ப்பு' : 'Partner Expectations'} className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.contactPhone} onChange={(e) => setField('contactPhone', e.target.value)} placeholder={isTa ? 'தொலைபேசி / வாட்ஸ்அப் எண்' : 'Contact Phone / WhatsApp'} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.contactEmail} onChange={(e) => setField('contactEmail', e.target.value)} placeholder={isTa ? 'மின்னஞ்சல்' : 'Email Address'} className="px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
                <input type="text" value={form.address} onChange={(e) => setField('address', e.target.value)} placeholder={isTa ? 'முகவரி' : 'Residential Address'} className="col-span-2 px-2.5 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-xs" />
              </div>
            </div>
          </div>

          {/* RIGHT: Live Single-Page A4 Luxury Editorial Marriage Biodata Preview */}
          <div className="lg:col-span-7 p-4 overflow-y-auto bg-stone-200/80 dark:bg-stone-950 flex items-start justify-center">
            <div
              id="printable-marriage-biodata"
              className="w-full max-w-[730px] relative shadow-xl text-slate-900 shrink-0"
              style={{
                background: theme.bg,
                border: `2px solid ${theme.outerBorder}`,
                padding: '6px',
                fontFamily: "'Segoe UI', 'Nirmala UI', system-ui, sans-serif",
              }}
            >
              <style>{`
                @media print {
                  @page { size: A4 portrait; margin: 6mm; }
                  #printable-marriage-biodata {
                    box-shadow: none !important;
                    max-width: 100% !important;
                    width: 100% !important;
                    margin: 0 !important;
                    padding: 5px !important;
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                  #printable-marriage-biodata .bd-grid-2 {
                    display: grid !important;
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                    gap: 14px !important;
                  }
                  #printable-marriage-biodata .bd-horo-grid {
                    display: grid !important;
                    grid-template-columns: 1.05fr 1.25fr !important;
                    gap: 12px !important;
                    align-items: center !important;
                  }
                }
              `}</style>

              {/* Inner Ornamental Double Frame */}
              <div
                className="relative px-5 py-4 space-y-3"
                style={{ border: `1.2px solid ${theme.innerBorder}` }}
              >
                {/* Luxury Gold Corner Ornaments (SVG) */}
                {[
                  'top-1 left-1',
                  'top-1 right-1 -scale-x-100',
                  'bottom-1 left-1 -scale-y-100',
                  'bottom-1 right-1 -scale-x-100 -scale-y-100',
                ].map((pos, idx) => (
                  <svg
                    key={idx}
                    viewBox="0 0 28 28"
                    className={`w-5 h-5 absolute pointer-events-none ${pos}`}
                    style={{ color: theme.innerBorder }}
                  >
                    <path d="M2 26 L2 6 Q2 2 6 2 L26 2" fill="none" stroke="currentColor" strokeWidth="2.2" />
                    <path d="M6 20 L6 8 Q6 6 8 6 L20 6" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.7" />
                    <circle cx="9.5" cy="9.5" r="1.5" fill="currentColor" />
                  </svg>
                ))}

                {/* Top Letterhead Bar (Left: Astrojit Logo | Center: Referred Astrologer or Astrojit Default | Right: Astrologer Logo) */}
                {showLetterhead && (
                  <div
                    className="px-3 pt-1.5 pb-1.5 border-b text-[9.5px] space-y-0.5"
                    style={{ borderColor: `${theme.innerBorder}90` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-[23mm] shrink-0 flex items-center justify-start">
                        <img
                          src="/astrojit-logo.webp"
                          alt="AstroJit"
                          className="h-8 max-w-[22mm] w-auto object-contain"
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                        />
                      </div>
                      <div className="flex-1 text-center min-w-0 overflow-hidden">
                        <div className="font-black text-[10.5px] uppercase tracking-wide leading-tight truncate" style={{ color: theme.secText }}>
                          {letterhead?.line1 || letterhead?.studioName || 'ASTROJIT'}
                        </div>
                        {(letterhead?.line2 || letterhead?.tagline) && (
                          <div className="text-[8.5px] font-bold text-slate-700 leading-tight truncate">
                            {letterhead.line2 || letterhead.tagline}
                          </div>
                        )}
                        {(letterhead?.address1 || letterhead?.address2) && (
                          <div className="text-[8px] text-slate-500 leading-tight truncate">
                            {[letterhead.address1, letterhead.address2].filter(Boolean).join(' • ')}
                          </div>
                        )}
                        {(letterhead?.phoneEmail || letterhead?.phone) && (
                          <div className="text-[8px] font-semibold text-slate-700 leading-tight truncate">
                            {letterhead.phoneEmail || letterhead.phone}
                          </div>
                        )}
                      </div>
                      <div className="w-[23mm] shrink-0 flex items-center justify-end">
                        {(letterhead?.astrologerLogo || letterhead?.logoUrl) ? (
                          <img
                            src={letterhead.astrologerLogo || letterhead.logoUrl}
                            alt="Astrologer Logo"
                            className="h-8 max-w-[22mm] w-auto object-contain bg-white"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <span className="uppercase tracking-widest text-[7.5px] font-bold text-slate-500 text-right">
                            {isTa ? 'சுத்த திருக்கணிதம்' : 'Thirukanitha'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Editorial Centered / Portrait Hero Header */}
                <div
                  className="rounded-lg px-4 py-3 flex items-center justify-between gap-4"
                  style={{ background: theme.headerBg, color: theme.headerText }}
                >
                  <div className={`space-y-0.5 ${photoUrl ? 'text-left' : 'text-center w-full'}`}>
                    <div className="text-[9px] font-bold tracking-[0.18em] uppercase opacity-85">
                      ✦ {invocation} ✦
                    </div>
                    <div
                      className="text-xl font-black tracking-wide leading-snug"
                      style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                    >
                      {form.fullName || nativeName || (isTa ? 'மணமகள் / மணமகன் பெயர்' : 'Bride / Groom Name')}
                    </div>
                    <div className="text-[10px] font-medium opacity-90 tracking-wide">
                      {[
                        genderLabel,
                        autoAge ? `${autoAge} ${isTa ? 'வயது' : 'Yrs'}` : '',
                        form.height,
                        displayMaritalStatus,
                        communitySummary,
                      ]
                        .filter(Boolean)
                        .join('  •  ')}
                    </div>
                  </div>
                  {photoUrl && (
                    <img
                      src={photoUrl}
                      alt="Profile"
                      className="w-[68px] h-[82px] rounded-md object-cover border-2 border-amber-300 shadow-sm shrink-0 bg-white"
                    />
                  )}
                </div>

                {/* ROW 1: Personal & Birth Details | Education & Career */}
                <div className="grid grid-cols-1 sm:grid-cols-2 bd-grid-2 gap-4 text-[10.5px]">
                  {/* Personal */}
                  <div className="space-y-1.5">
                    <div
                      className="text-[9.5px] font-black uppercase tracking-[0.12em] pb-1 border-b-2 flex items-center gap-1.5"
                      style={{ color: theme.secText, borderColor: `${theme.innerBorder}` }}
                    >
                      <span>{isTa ? '01. சுய & பிறப்பு விவரம்' : '01. Personal & Birth Details'}</span>
                    </div>
                    <table className="w-full text-[10px] leading-snug">
                      <tbody className="divide-y divide-stone-200/60">
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500 w-[38%]">{isTa ? 'பிறந்த தேதி' : 'Date of Birth'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{formattedDob || '—'}{birthTime ? ` • ${birthTime}` : ''}</td>
                        </tr>
                        {fullTamilDate && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'தமிழ் தேதி' : 'Tamil Date'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{fullTamilDate}</td>
                          </tr>
                        )}
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'பிறந்த இடம்' : 'Birth Place'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{birthPlace || '—'}</td>
                        </tr>
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'உயரம் / எடை / நிறம்' : 'Height / Weight / Colour'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{[form.height, displayWeight, displayComplexion].filter(Boolean).join(' • ') || '—'}</td>
                        </tr>
                        {displayBloodGroup && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'இரத்த வகை' : 'Blood Group'}</td>
                            <td className="py-0.5 font-bold text-rose-800">{displayBloodGroup}</td>
                          </tr>
                        )}
                        {displayReligion && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'மதம்' : 'Religion'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{displayReligion}</td>
                          </tr>
                        )}
                        {displayCaste && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'சமூகம்' : 'Caste'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{displayCaste}</td>
                          </tr>
                        )}
                        {displaySubCaste && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'உட்பிரிவு' : 'Sub-Caste'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{displaySubCaste}</td>
                          </tr>
                        )}
                        {(form.gothram || form.kuladeivam) && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'கோத்திரம் / குலதெய்வம்' : 'Gothram / Deity'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{[form.gothram, form.kuladeivam].filter(Boolean).join(' • ')}</td>
                          </tr>
                        )}
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'மொழி / உணவு' : 'Tongue / Diet'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{[form.motherTongue, displayDiet].filter(Boolean).join(' • ')}</td>
                        </tr>
                        {displayHabits && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'பழக்கவழக்கம்' : 'Habits'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{displayHabits}</td>
                          </tr>
                        )}
                        {form.residenceStatus && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'வசிப்பிடம் / விசா' : 'Residence / Visa'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.residenceStatus}</td>
                          </tr>
                        )}
                        {form.hobbies && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'பொழுதுபோக்கு' : 'Hobbies'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.hobbies}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Education & Career */}
                  <div className="space-y-1.5">
                    <div
                      className="text-[9.5px] font-black uppercase tracking-[0.12em] pb-1 border-b-2 flex items-center gap-1.5"
                      style={{ color: theme.secText, borderColor: `${theme.innerBorder}` }}
                    >
                      <span>{isTa ? '02. கல்வி & தொழில் விவரம்' : '02. Education & Career'}</span>
                    </div>
                    <table className="w-full text-[10px] leading-snug">
                      <tbody className="divide-y divide-stone-200/60">
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500 w-[38%]">{isTa ? 'கல்வித் தகுதி' : 'Qualification'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{displayQualification || '—'}</td>
                        </tr>
                        {form.college && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'கல்லூரி' : 'Institution'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.college}</td>
                          </tr>
                        )}
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'பணி / பதவி' : 'Occupation'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{form.occupation || '—'}</td>
                        </tr>
                        {form.company && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'நிறுவனம்' : 'Organization'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.company}</td>
                          </tr>
                        )}
                        {form.workLocation && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'பணி இடம்' : 'Work Location'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.workLocation}</td>
                          </tr>
                        )}
                        {showIncome && form.annualIncome && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'வருமானம்' : 'Annual Income'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.annualIncome}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* ROW 2: Suddha Thirukanitha Horoscope + Dual Charts */}
                <div
                  className="rounded-lg px-3.5 py-2.5 space-y-2"
                  style={{ background: theme.secBg, border: `1px solid ${theme.innerBorder}80` }}
                >
                  <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: `${theme.innerBorder}70` }}>
                    <span className="text-[9.5px] font-black uppercase tracking-[0.12em]" style={{ color: theme.secText }}>
                      {isTa ? '03. ஜாதக விவரம் (சுத்த திருக்கணிதம் — D1 & D9)' : '03. Horoscope Profile (Suddha Thirukanitha — D1 & D9)'}
                    </span>
                    <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-white border" style={{ color: theme.secText, borderColor: theme.innerBorder }}>
                      {isTa ? `திருமண யோகம்: ${analysis?.marriageScore || 0}%` : `Marriage Index: ${analysis?.marriageScore || 0}%`}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 bd-horo-grid gap-3 items-center">
                    <div className="sm:col-span-5">
                      <table className="w-full text-[10px] leading-snug">
                        <tbody className="divide-y divide-stone-300/50">
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500 w-[38%]">{isTa ? 'லக்னம்' : 'Lagna'}</td>
                            <td className="py-0.5 font-bold text-slate-900">{getRasiLabel(analysis?.lagnaRasi ?? 0, lang)}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'ராசி' : 'Moon Rasi'}</td>
                            <td className="py-0.5 font-bold text-slate-900">{getRasiLabel(analysis?.moonRasi ?? 0, lang)}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'நட்சத்திரம் & பாதம்' : 'Nakshatra & Pada'}</td>
                            <td className="py-0.5 font-bold text-slate-900">{nakshatraWithPada}</td>
                          </tr>
                          {dashaBalanceText && (
                            <tr>
                              <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'திசை இருப்பு' : 'Dasha Balance'}</td>
                              <td className="py-0.5 font-semibold text-slate-900">{dashaBalanceText}</td>
                            </tr>
                          )}
                          {tithiYogaText && (
                            <tr>
                              <td className="py-0.5 pr-2 font-bold text-slate-500 align-top">{isTa ? 'திதி / பக்ஷம்' : 'Tithi / Paksha'}</td>
                              <td className="py-0.5 font-semibold text-slate-800">{tithiYogaText}</td>
                            </tr>
                          )}
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'நடப்பு தசை' : 'Current Dasha'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{currentDashaText}</td>
                          </tr>
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500 align-top">{isTa ? 'தோஷ நிலை' : 'Dosha Status'}</td>
                            <td className="py-0.5 font-semibold text-slate-800">{doshaSummary}</td>
                          </tr>
                        </tbody>
                      </table>
                      {topMatchingStars && (
                        <div className="mt-1.5 text-[9.5px] font-bold text-emerald-800 bg-white/80 rounded px-2 py-1 border border-emerald-200/80">
                          {isTa ? 'உத்தம பொருத்த நட்சத்திரங்கள்: ' : 'Best Match Stars: '}
                          <span className="font-semibold text-slate-800">{topMatchingStars}</span>
                        </div>
                      )}
                    </div>
                    <div className="sm:col-span-7 flex items-center justify-around gap-2">
                      <CompactBiodataChart
                        title={isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)'}
                        boxes={horoscope?.charts?.D1 || []}
                        isTa={isTa}
                        chartStyle={chartStyle}
                        borderColor={theme.accent}
                      />
                      <CompactBiodataChart
                        title={isTa ? 'நவாம்சம் (D9)' : 'Navamsa (D9)'}
                        boxes={analysis?.d9Boxes || []}
                        isTa={isTa}
                        chartStyle={chartStyle}
                        borderColor={theme.accent}
                      />
                    </div>
                  </div>
                </div>

                {/* ROW 3: Family Background | Partner Expectations & Contact */}
                <div className="grid grid-cols-1 sm:grid-cols-2 bd-grid-2 gap-4 text-[10.5px]">
                  <div className="space-y-1.5">
                    <div
                      className="text-[9.5px] font-black uppercase tracking-[0.12em] pb-1 border-b-2"
                      style={{ color: theme.secText, borderColor: `${theme.innerBorder}` }}
                    >
                      {isTa ? '04. குடும்ப விவரம்' : '04. Family Background'}
                    </div>
                    <table className="w-full text-[10px] leading-snug">
                      <tbody className="divide-y divide-stone-200/60">
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500 w-[36%]">{isTa ? 'தந்தை' : 'Father'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{form.fatherName || '—'}{form.fatherOccupation ? ` (${form.fatherOccupation})` : ''}</td>
                        </tr>
                        <tr>
                          <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'தாய்' : 'Mother'}</td>
                          <td className="py-0.5 font-semibold text-slate-900">{form.motherName || '—'}{form.motherOccupation ? ` (${form.motherOccupation})` : ''}</td>
                        </tr>
                        {form.siblings && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'சகோதர/சகோதரி' : 'Siblings'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.siblings}</td>
                          </tr>
                        )}
                        {form.nativePlace && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'பூர்வீகம்' : 'Native Place'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.nativePlace}</td>
                          </tr>
                        )}
                        {form.assets && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'சொத்து விவரம்' : 'Assets'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.assets}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <div className="space-y-1.5">
                    <div
                      className="text-[9.5px] font-black uppercase tracking-[0.12em] pb-1 border-b-2"
                      style={{ color: theme.secText, borderColor: `${theme.innerBorder}` }}
                    >
                      {isTa ? '05. எதிர்பார்ப்பு & தொடர்பு' : '05. Expectations & Contact'}
                    </div>
                    <table className="w-full text-[10px] leading-snug">
                      <tbody className="divide-y divide-stone-200/60">
                        {form.expectations && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500 w-[34%] align-top">{isTa ? 'எதிர்பார்ப்பு' : 'Expectations'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.expectations}</td>
                          </tr>
                        )}
                        {showContact && form.contactPhone && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'தொலைபேசி' : 'Phone'}</td>
                            <td className="py-0.5 font-bold text-slate-900">{form.contactPhone}</td>
                          </tr>
                        )}
                        {showContact && form.contactEmail && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500">{isTa ? 'மின்னஞ்சல்' : 'Email'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.contactEmail}</td>
                          </tr>
                        )}
                        {showContact && form.address && (
                          <tr>
                            <td className="py-0.5 pr-2 font-bold text-slate-500 align-top">{isTa ? 'முகவரி' : 'Address'}</td>
                            <td className="py-0.5 font-semibold text-slate-900">{form.address}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Clean Editorial Footer */}
                <div
                  className="text-center text-[8.5px] tracking-wide text-slate-500 pt-2 border-t"
                  style={{ borderColor: `${theme.innerBorder}70` }}
                >
                  {isTa
                    ? 'சுத்த திருக்கணித ஜாதக பயோடேட்டா • Astrojit (https://astrojit.co.in/)'
                    : 'Suddha Thirukanitha Marriage Biodata  •  Powered by Astrojit (https://astrojit.co.in/)'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
}
