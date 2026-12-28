import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import TabDisclaimer from './TabDisclaimer';
import {
  Search,
  MapPin,
  Printer,
  FileSpreadsheet,
  Sparkles,
  Calendar,
  Clock,
  X,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Lock,
} from 'lucide-react';
import { API } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { GuidancePrintStyle, GuidancePrintHeader, GuidancePrintFooter } from './GuidancePrintHeader';
import LocationHierarchyInput from './LocationHierarchyInput';
import AdBannerSlot from './AdBannerSlot';
import { lookupCoordinates } from '../data/geoCoordinates';
import { printElementById } from '../utils/printHelper';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import {
  NAKSHATRA_LIST,
  RASI_LIST,
  resolveNakshatraIndex,
  computeTaraBalam,
  computeChandrabalam,
} from '../utils/taraChandrabalam';

const MUHURTHAM_FILTERS = [
  { id: 'all', en: 'All Muhurthams (Full Sheet)', ta: 'அனைத்து முகூர்த்தங்கள்' },
  { id: 'marriage', en: 'Marriage', ta: 'திருமணம்' },
  { id: 'grihapravesam', en: 'Griha Pravesham (Housewarming)', ta: 'கிரகப்பிரவேசம்' },
  { id: 'naming', en: 'Naming / Ear Piercing', ta: 'நாமகரணம் / காது குத்து' },
  { id: 'vehicle', en: 'New Vehicle', ta: 'புது வாகனம்' },
  { id: 'business', en: 'Business / Career Start', ta: 'தொழில் / வியாபாரம்' },
  { id: 'homam', en: 'Homam & Pariharam', ta: 'ஹோமம் & பரிகாரம்' },
];

const TAMIL_MONTH_OPTIONS = [
  { index: 0, en: 'Chithirai (Apr–May)', ta: 'சித்திரை (ஏப்–மே)' },
  { index: 1, en: 'Vaikasi (May–Jun)', ta: 'வைகாசி (மே–ஜூன்)' },
  { index: 2, en: 'Aani (Jun–Jul)', ta: 'ஆனி (ஜூன்–ஜூலை)' },
  { index: 3, en: 'Aadi (Jul–Aug)', ta: 'ஆடி (ஜூலை–ஆக)' },
  { index: 4, en: 'Avani (Aug–Sep)', ta: 'ஆவணி (ஆக–செப்)' },
  { index: 5, en: 'Purattasi (Sep–Oct)', ta: 'புரட்டாசி (செப்–அக்)' },
  { index: 6, en: 'Aippasi (Oct–Nov)', ta: 'ஐப்பசி (அக்–நவ)' },
  { index: 7, en: 'Karthigai (Nov–Dec)', ta: 'கார்த்திகை (நவ–டிச)' },
  { index: 8, en: 'Margazhi (Dec–Jan)', ta: 'மார்கழி (டிச–ஜன)' },
  { index: 9, en: 'Thai (Jan–Feb)', ta: 'தை (ஜன–பிப்)' },
  { index: 10, en: 'Maasi (Feb–Mar)', ta: 'மாசி (பிப்–மார்)' },
  { index: 11, en: 'Panguni (Mar–Apr)', ta: 'பங்குனி (மார்–ஏப்)' },
];

const YEAR_OPTIONS = Array.from({ length: 11 }, (_, idx) => 2025 + idx);

const TIMEZONE_OPTIONS = [
  { labelEn: 'Asia/Kolkata (IST, UTC+05:30)', labelTa: 'ஆசியா/கொல்கத்தா (IST, UTC+05:30)', value: 'Asia/Kolkata', offset: 5.5 },
  { labelEn: 'Asia/Colombo (SLT, UTC+05:30)', labelTa: 'ஆசியா/கொழும்பு (SLT, UTC+05:30)', value: 'Asia/Colombo', offset: 5.5 },
  { labelEn: 'Asia/Singapore (SGT, UTC+08:00)', labelTa: 'ஆசியா/சிங்கப்பூர் (SGT, UTC+08:00)', value: 'Asia/Singapore', offset: 8.0 },
  { labelEn: 'Asia/Kuala_Lumpur (MYT, UTC+08:00)', labelTa: 'ஆசியா/கோலாலம்பூர் (MYT, UTC+08:00)', value: 'Asia/Kuala_Lumpur', offset: 8.0 },
  { labelEn: 'Asia/Dubai (GST, UTC+04:00)', labelTa: 'ஆசியா/துபாய் (GST, UTC+04:00)', value: 'Asia/Dubai', offset: 4.0 },
  { labelEn: 'Europe/London (GMT/BST, UTC+00:00)', labelTa: 'ஐரோப்பா/லண்டன் (GMT/BST, UTC+00:00)', value: 'Europe/London', offset: 0.0 },
  { labelEn: 'America/New_York (EST, UTC-05:00)', labelTa: 'அமெரிக்கா/நியூயார்க் (EST, UTC-05:00)', value: 'America/New_York', offset: -5.0 },
  { labelEn: 'America/Los_Angeles (PST, UTC-08:00)', labelTa: 'அமெரிக்கா/லாஸ் ஏஞ்சல்ஸ் (PST, UTC-08:00)', value: 'America/Los_Angeles', offset: -8.0 },
  { labelEn: 'Australia/Sydney (AEST, UTC+10:00)', labelTa: 'ஆஸ்திரேலியா/சிட்னி (AEST, UTC+10:00)', value: 'Australia/Sydney', offset: 10.0 },
];

const PLANET_CODES = [
  { key: 'Sun', en: 'Su', ta: 'சூ', kn: 'ಸೂ' },
  { key: 'Mars', en: 'Ma', ta: 'செ', kn: 'ಕು' },
  { key: 'Mercury', en: 'Me', ta: 'பு', kn: 'ಬು' },
  { key: 'Jupiter', en: 'Ju', ta: 'கு', kn: 'ಗು' },
  { key: 'Venus', en: 'Ve', ta: 'சு', kn: 'ಶು' },
  { key: 'Saturn', en: 'Sa', ta: 'சனி', kn: 'ಶ' },
  { key: 'Rahu', en: 'Ra', ta: 'ரா', kn: 'ರಾ' },
  { key: 'Ketu', en: 'Ke', ta: 'கே', kn: 'ಕೇ' },
];

function resolveTimezoneNameByOffset(offset) {
  const n = Number(offset);
  const match = TIMEZONE_OPTIONS.find((item) => Math.abs(item.offset - n) < 0.01);
  return match ? match.value : 'Asia/Kolkata';
}

function formatLocalizedTime(str, isTa) {
  if (!str) return '';
  if (!isTa) return String(str);
  return String(str)
    .replace(/\bAM\b/g, 'மு.ப')
    .replace(/\bPM\b/g, 'பி.ப');
}

export default function PanchangamMuhurthamSheet({ lang: propLang = '', defaultLocation = null }) {
  const { user, hasSubFeatureAccess, requestPlanUpgrade } = useAuth();
  const { lang: ctxLang, tr: globalTr } = useLang() || {};
  const lang = propLang || ctxLang || 'en';
  const isTa = lang === 'ta';
  const isKn = lang === 'kn';
  const mapMuhurthamSubKey = (catId) => {
    if (catId === 'business') return 'muhurtham.vehicle';
    if (catId === 'all') return null;
    return `muhurtham.${catId}`;
  };
  const allowTaraChandra = !hasSubFeatureAccess || hasSubFeatureAccess('muhurtham.tarachandra');
  const tr = useCallback(
    (enText, taText, knText) => {
      if (isTa) return taText;
      if (isKn) return knText || (globalTr ? globalTr(enText, taText) : enText);
      return enText;
    },
    [isTa, isKn, globalTr]
  );

  const currentYear = new Date().getFullYear();
  const initialYear = YEAR_OPTIONS.includes(currentYear) ? currentYear : 2026;
  const initialCity = defaultLocation?.city || 'Chennai';
  const initialCoords = lookupCoordinates(initialCity, defaultLocation?.state || 'Tamil Nadu', defaultLocation?.country || 'India');

  const [year, setYear] = useState(initialYear);
  const [tamilMonthIndex, setTamilMonthIndex] = useState(0); // Chithirai default
  const [country, setCountry] = useState(defaultLocation?.country || 'India');
  const [state, setState] = useState(defaultLocation?.state || 'Tamil Nadu');
  const [city, setCity] = useState(initialCity);
  const [lat, setLat] = useState(String(initialCoords?.latDec ?? 13.0827));
  const [lon, setLon] = useState(String(initialCoords?.lonDec ?? 80.2707));
  const [timezone, setTimezone] = useState('Asia/Kolkata');
  const [utcOffset, setUtcOffset] = useState(initialCoords?.tz ?? 5.5);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sheet, setSheet] = useState(null);
  const [selectedRow, setSelectedRow] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [expandedTopics, setExpandedTopics] = useState({});
  const [reckoning, setReckoning] = useState('thirukanitha');
  const [showTitlePrintMenu, setShowTitlePrintMenu] = useState(false);
  const [selectedPrintTopicIds, setSelectedPrintTopicIds] = useState([]);
  const [activePrintTopicIds, setActivePrintTopicIds] = useState(null); // null = all 11 topics
  const [printTitleOverride, setPrintTitleOverride] = useState(null); // { en, ta } | null
  const [pendingPrint, setPendingPrint] = useState(null);
  const titleMenuRef = useRef(null);
  const toggleTopic = (id) => setExpandedTopics((prev) => ({ ...prev, [id]: !prev[id] }));

  useEffect(() => {
    if (!showTitlePrintMenu) return undefined;
    const onOutsideClick = (e) => {
      if (titleMenuRef.current && !titleMenuRef.current.contains(e.target)) {
        setShowTitlePrintMenu(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [showTitlePrintMenu]);

  useEffect(() => {
    if (!pendingPrint) return undefined;
    const job = pendingPrint;
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        printElementById(job.elementId, job.filename, {
          pageSize: 'A4 portrait',
          pageMargin: '12mm 10mm',
          printType: 'muhurtham',
        });
      });
    });
    setPendingPrint(null);
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [pendingPrint]);

  const openDateModal = useCallback((row, contextEn = '', contextTa = '', coupleMode = null) => {
    if (!row) return;
    setSelectedRow({
      ...row,
      _contextEn: contextEn || row._subEn || '',
      _contextTa: contextTa || row._subTa || '',
      _coupleMode: coupleMode || null,
    });
  }, []);
  const [janmaNakIdx, setJanmaNakIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_janma_nak');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });
  const [janmaRasiIdx, setJanmaRasiIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_janma_rasi');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });
  const [maleNakIdx, setMaleNakIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_muhurtham_male_nak');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });
  const [maleRasiIdx, setMaleRasiIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_muhurtham_male_rasi');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });
  const [femaleNakIdx, setFemaleNakIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_muhurtham_female_nak');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });
  const [femaleRasiIdx, setFemaleRasiIdx] = useState(() => {
    const saved = localStorage.getItem('astrojit_muhurtham_female_rasi');
    return saved !== null && saved !== '' ? Number(saved) : -1;
  });

  const persistIdx = (key, setter, val) => {
    const idx = Number(val);
    setter(idx);
    if (idx >= 0) localStorage.setItem(key, String(idx));
    else localStorage.removeItem(key);
  };

  // Exact Vedic mapping: each Nakshatra belongs to 1 Rasi (18 stars) or 2 Rasis (9 dual-sign stars);
  // conversely, each Rasi contains exactly 3 Nakshatras.
  const NAK_TO_RASIS = [
    [0], [0], [0, 1],        // 0 Ashwini, 1 Bharani, 2 Krittika
    [1], [1, 2], [2],        // 3 Rohini, 4 Mrigashira, 5 Ardra
    [2, 3], [3], [3],        // 6 Punarvasu, 7 Pushya, 8 Ashlesha
    [4], [4], [4, 5],        // 9 Magha, 10 P.Phalguni, 11 U.Phalguni
    [5], [5, 6], [6],        // 12 Hasta, 13 Chitra, 14 Swati
    [6, 7], [7], [7],        // 15 Vishakha, 16 Anuradha, 17 Jyeshtha
    [8], [8], [8, 9],        // 18 Mula, 19 P.Ashadha, 20 U.Ashadha
    [9], [9, 10], [10],      // 21 Shravana, 22 Dhanishta, 23 Shatabhisha
    [10, 11], [11], [11],    // 24 P.Bhadra, 25 U.Bhadra, 26 Revati
  ];

  const getFilteredRasisForNak = (nakIdx) => {
    if (nakIdx < 0 || !NAK_TO_RASIS[nakIdx]) return RASI_LIST;
    const allowed = new Set(NAK_TO_RASIS[nakIdx]);
    return RASI_LIST.filter((r) => allowed.has(r.idx));
  };

  const getFilteredNaksForRasi = (rasiIdx) => {
    if (rasiIdx < 0) return NAKSHATRA_LIST;
    return NAKSHATRA_LIST.filter((n) => (NAK_TO_RASIS[n.idx] || []).includes(rasiIdx));
  };

  const handleLinkedNakChange = (nakStorageKey, setNak, rasiStorageKey, setRasi, curRasiIdx, val) => {
    const nIdx = Number(val);
    persistIdx(nakStorageKey, setNak, nIdx);
    if (nIdx >= 0 && NAK_TO_RASIS[nIdx]) {
      const validRasis = NAK_TO_RASIS[nIdx];
      if (validRasis.length === 1) {
        persistIdx(rasiStorageKey, setRasi, validRasis[0]);
      } else if (!validRasis.includes(curRasiIdx)) {
        persistIdx(rasiStorageKey, setRasi, validRasis[0]);
      }
    }
  };

  const handleLinkedRasiChange = (rasiStorageKey, setRasi, nakStorageKey, setNak, curNakIdx, val) => {
    const rIdx = Number(val);
    persistIdx(rasiStorageKey, setRasi, rIdx);
    if (rIdx >= 0 && curNakIdx >= 0) {
      const validRasis = NAK_TO_RASIS[curNakIdx] || [];
      if (!validRasis.includes(rIdx)) {
        persistIdx(nakStorageKey, setNak, -1);
      }
    }
  };

  const handleJanmaNakChange = (val) =>
    handleLinkedNakChange('astrojit_janma_nak', setJanmaNakIdx, 'astrojit_janma_rasi', setJanmaRasiIdx, janmaRasiIdx, val);
  const handleJanmaRasiChange = (val) =>
    handleLinkedRasiChange('astrojit_janma_rasi', setJanmaRasiIdx, 'astrojit_janma_nak', setJanmaNakIdx, janmaNakIdx, val);
  const handleMaleNakChange = (val) =>
    handleLinkedNakChange('astrojit_muhurtham_male_nak', setMaleNakIdx, 'astrojit_muhurtham_male_rasi', setMaleRasiIdx, maleRasiIdx, val);
  const handleMaleRasiChange = (val) =>
    handleLinkedRasiChange('astrojit_muhurtham_male_rasi', setMaleRasiIdx, 'astrojit_muhurtham_male_nak', setMaleNakIdx, maleNakIdx, val);
  const handleFemaleNakChange = (val) =>
    handleLinkedNakChange('astrojit_muhurtham_female_nak', setFemaleNakIdx, 'astrojit_muhurtham_female_rasi', setFemaleRasiIdx, femaleRasiIdx, val);
  const handleFemaleRasiChange = (val) =>
    handleLinkedRasiChange('astrojit_muhurtham_female_rasi', setFemaleRasiIdx, 'astrojit_muhurtham_female_nak', setFemaleNakIdx, femaleNakIdx, val);

  const getPersonBadgeFor = useCallback((nakIdx, rasiIdx, row) => {
    if (nakIdx < 0 && rasiIdx < 0) return null;
    const dayNakIdx = resolveNakshatraIndex(row?.nakEn || row?.nakTa);
    const tara = nakIdx >= 0 && dayNakIdx >= 0 ? computeTaraBalam(nakIdx, dayNakIdx) : null;
    const dayRasiIdx = dayNakIdx >= 0 ? NAKSHATRA_LIST[dayNakIdx]?.rasiIdx ?? -1 : -1;
    const chandra = rasiIdx >= 0 && dayRasiIdx >= 0 ? computeChandrabalam(rasiIdx, dayRasiIdx) : null;
    return { tara, chandra };
  }, []);

  const getPersonalBadge = useCallback(
    (row) => getPersonBadgeFor(janmaNakIdx, janmaRasiIdx, row),
    [getPersonBadgeFor, janmaNakIdx, janmaRasiIdx],
  );

  const hasSinglePerson = janmaNakIdx >= 0 || janmaRasiIdx >= 0;
  const hasMaleDetails = maleNakIdx >= 0 || maleRasiIdx >= 0;
  const hasFemaleDetails = femaleNakIdx >= 0 || femaleRasiIdx >= 0;
  const hasCoupleDetails = hasMaleDetails || hasFemaleDetails;

  const renderBadgeChips = (pb, labelPrefix = null) => {
    if (!pb || (!pb.tara && !pb.chandra)) return null;
    return (
      <div className="flex flex-wrap items-center gap-1">
        {labelPrefix && (
          <span className="text-[10px] font-extrabold text-slate-600 dark:text-stone-300 mr-0.5">
            {labelPrefix}:
          </span>
        )}
        {pb.tara && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            pb.tara.quality === 'good'
              ? 'bg-emerald-100 text-emerald-800'
              : pb.tara.quality === 'avoid'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-amber-100 text-amber-800'
          }`}>
            {isTa ? pb.tara.ta : pb.tara.en}
          </span>
        )}
        {pb.chandra && (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            pb.chandra.isChandrashtamam
              ? 'bg-rose-600 text-white'
              : pb.chandra.quality === 'good'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-slate-100 text-slate-700'
          }`}>
            {isTa ? pb.chandra.labelTa : pb.chandra.labelEn}
          </span>
        )}
      </div>
    );
  };

  const loadSheet = useCallback(async (override = null) => {
    setLoading(true);
    setError('');
    try {
      const targetYear = Number(override?.year ?? year);
      const targetMonthIdx = Number(override?.tamilMonthIndex ?? tamilMonthIndex);
      const payload = {
        year: targetYear,
        tamilMonthIndex: targetMonthIdx,
        country: override?.country ?? country,
        state: override?.state ?? state,
        city: override?.city ?? city,
        lat: parseFloat(override?.lat ?? lat) || 13.0827,
        lon: parseFloat(override?.lon ?? lon) || 80.2707,
        utcOffset: Number(override?.utcOffset ?? utcOffset) || 5.5,
        timezone: override?.timezone ?? timezone,
        reckoning: override?.reckoning ?? reckoning,
      };
      const data = await API.getPanchangamMuhurthamSheet(payload);
      setSheet(data);
    } catch (err) {
      setError(err.message || tr('Failed to calculate Panchangam Muhurtham sheet.', 'பஞ்சாங்க முகூர்த்த அட்டவணை கணக்கிடுவதில் பிழை.'));
    } finally {
      setLoading(false);
    }
  }, [year, tamilMonthIndex, country, state, city, lat, lon, utcOffset, timezone, tr]);

  useEffect(() => {
    loadSheet({ year: initialYear, tamilMonthIndex: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLocationSelected = ({ country: nextC, state: nextS, city: nextCity, lat: nextLat, lon: nextLon }) => {
    const resolved = lookupCoordinates(nextCity, nextS, nextC);
    const parsedLat = Number.isFinite(nextLat) ? nextLat : resolved?.latDec;
    const parsedLon = Number.isFinite(nextLon) ? nextLon : resolved?.lonDec;
    const nextOffset = resolved?.tz ?? utcOffset;
    const nextTz = resolveTimezoneNameByOffset(nextOffset);
    if (Number.isFinite(parsedLat)) setLat(String(Number(parsedLat).toFixed(4)));
    if (Number.isFinite(parsedLon)) setLon(String(Number(parsedLon).toFixed(4)));
    setUtcOffset(nextOffset);
    setTimezone(nextTz);
  };

  const handleTimezoneSelect = (tzValue) => {
    setTimezone(tzValue);
    const found = TIMEZONE_OPTIONS.find((item) => item.value === tzValue);
    if (found) setUtcOffset(found.offset);
  };

  const handlePrintFull = () => {
    const mName = sheet?.config?.tamilMonthEn || 'Panchangam';
    setShowTitlePrintMenu(false);
    if (categoryFilter !== 'all') {
      setPendingPrint({
        elementId: 'printable-panchangam-filtered',
        filename: `Panchangam_${categoryFilter}_${mName}_${year}`,
      });
      return;
    }
    setActivePrintTopicIds(null);
    setPrintTitleOverride(null);
    setPendingPrint({
      elementId: 'printable-panchangam-report',
      filename: `Panchangam_Muhurtham_${mName}_${year}`,
    });
  };

  const handlePrintSingleTopic = (topic) => {
    if (!topic) return;
    const mName = sheet?.config?.tamilMonthEn || 'Panchangam';
    setShowTitlePrintMenu(false);
    setActivePrintTopicIds([topic.id]);
    setPrintTitleOverride({
      en: topic.printTitleEn || `${topic.titleEn.replace(/^\d+\.\s*/, '').toUpperCase()} — MUHURTHAM REPORT`,
      ta: topic.printTitleTa || `${topic.titleTa.replace(/^\d+\.\s*/, '')} — முகூர்த்த அறிக்கை`,
    });
    setPendingPrint({
      elementId: 'printable-panchangam-report',
      filename: `Panchangam_${topic.id}_${mName}_${year}`,
    });
  };

  const handlePrintSelectedTopics = () => {
    if (!selectedPrintTopicIds.length) return;
    const mName = sheet?.config?.tamilMonthEn || 'Panchangam';
    setShowTitlePrintMenu(false);
    if (selectedPrintTopicIds.length === 1) {
      const only = topicDefs.find((t) => t.id === selectedPrintTopicIds[0]);
      if (only) {
        handlePrintSingleTopic(only);
        return;
      }
    }
    setActivePrintTopicIds([...selectedPrintTopicIds]);
    setPrintTitleOverride({
      en: 'SELECTED SUBHA MUHURTHAM REPORT',
      ta: 'தேர்ந்தெடுக்கப்பட்ட சுப முகூர்த்த அறிக்கை',
    });
    setPendingPrint({
      elementId: 'printable-panchangam-report',
      filename: `Panchangam_Selected_${mName}_${year}`,
    });
  };

  const handlePrintSingleDate = () => {
    if (!selectedRow) return;
    const safeDate = String(selectedRow.isoDate || 'Date').replace(/[^0-9A-Za-z_-]+/g, '_');
    printElementById('printable-muhurtham-single-date', `Muhurtham_Pushkara_${safeDate}`, {
      pageSize: 'A4 portrait',
      pageMargin: '12mm 10mm',
      printType: 'muhurtham',
    });
  };

  const togglePrintTopicSelection = (id) => {
    setSelectedPrintTopicIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExportCsv = () => {
    if (!sheet) return;
    const rows = [];
    const pushRows = (catLabel, list) => {
      (list || []).forEach((r) => {
        rows.push([
          catLabel,
          isTa ? r.tamilDayStr : r.tamilDateEn,
          isTa ? r.engDateTa : r.engDateEn,
          isTa ? r.weekdayTa : r.weekdayEn,
          isTa ? r.tithiTa : r.tithiEn,
          isTa ? `${r.nakTa} பா.${r.pada}` : `${r.nakEn} P${r.pada}`,
          isTa ? r.tamilYogaTa : r.tamilYogaEn,
          isTa ? r.spanTa : r.spanEn,
          r.thaliWindow || '-',
          isTa ? r.lagnaTa : r.lagnaEn,
        ]);
      });
    };
    pushRows(tr('Marriage & Auspicious', 'திருமணம் / சுபம்'), sheet.tables?.marriage);
    pushRows(tr('Shanthi Muhurtham', 'சாந்தி முகூர்த்தம்'), sheet.tables?.shanthi);
    pushRows(tr('Grihapravesam', 'கிரகப்பிரவேசம்'), sheet.tables?.grihapravesam);
    pushRows(tr('Kumbabhishekam', 'கும்பாபிஷேகம்'), sheet.tables?.kumbabhishekam);
    pushRows(tr('Ear Piercing', 'காது குத்த'), sheet.tables?.kathuKuthu);
    pushRows(tr('New Vehicle', 'புது வாகனம் ஏற'), sheet.tables?.vehicle);
    pushRows(tr('Debt Repayment', 'கடன் தீர்க்க'), sheet.tables?.debtRepay);
    pushRows(tr('Subha Delivery', 'ஆபரேஷன் குழந்தை பெற'), sheet.tables?.delivery);

    const headers = isTa
      ? ['பிரிவு', 'தமிழ் தேதி', 'ஆங்கில தேதி', 'வாரம்', 'திதி', 'நட்சத்திரம்', 'யோகம்', 'நேரம்', 'தாலி கட்ட நேரம்', 'லக்னம்']
      : ['Category', 'Tamil Date', 'Eng Date', 'Day', 'Tithi', 'Nakshatra', 'Yoga', 'Time Span', 'Thali / Pushkara Window', 'Lagna'];
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = '\uFEFF' + [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Panchangam_Muhurtham_${sheet.config?.tamilMonthEn}_${year}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Helper to get planets sitting in a given South-Indian Rasi index (0..11)
  const getPlanetsInRasi = (rasiIdx) => {
    const init = sheet?.gochara?.initialPositions || {};
    return PLANET_CODES
      .filter((p) => init[p.key] === rasiIdx)
      .map((p) => (isTa ? p.ta : isKn ? p.kn : p.en))
      .join(' ');
  };

  const monthTitle = isTa
    ? `${sheet?.config?.tamilMonthTa || ''} மாதம்`
    : `${sheet?.config?.tamilMonthEn || ''} Month`;

  const monthTransits = sheet?.gochara?.transits || sheet?.transits || [];

  const topicDefs = useMemo(() => {
    if (!sheet) return [];
    return [
      {
        id: 'marriage',
        num: 1,
        icon: '💍',
        subKey: 'muhurtham.marriage',
        titleEn: '1. Marriage & Auspicious Ceremonies',
        titleTa: '1. திருமணம் & சுப காரிய முகூர்த்தம்',
        printTitleEn: 'MARRIAGE & AUSPICIOUS CEREMONIES — MUHURTHAM REPORT',
        printTitleTa: 'திருமணம் & சுப காரிய முகூர்த்த அறிக்கை',
        subEn: 'Marriage, Seemantham, Upanayanam, Vasalkal, Griharambam, Business Start & Vidyarambam',
        subTa: 'திருமணம், சீமந்தம், உபநயனம், வாசல்கால், கிரக ஆரம்பம், தொழில் தொடங்க & வித்யாரம்பம்',
        count: (sheet.tables?.marriage || []).length,
        coupleMode: 'marriage',
        showLagna: true,
        rows: sheet.tables?.marriage || [],
      },
      {
        id: 'shanthi',
        num: 2,
        icon: '🌙',
        subKey: 'muhurtham.marriage',
        titleEn: '2. Shanthi Muhurtham (Night)',
        titleTa: '2. சாந்தி முகூர்த்தம் (இரவு)',
        printTitleEn: 'SHANTHI MUHURTHAM (NIGHT) REPORT',
        printTitleTa: 'சாந்தி முகூர்த்தம் (இரவு) அறிக்கை',
        subEn: 'Auspicious night lagna & Pushkara intervals for Shanthi Muhurtham',
        subTa: 'சாந்தி முகூர்த்தத்திற்கான சுப இரவு லக்னம் & புஷ்கர நேரம்',
        count: (sheet.tables?.shanthi || []).length,
        coupleMode: 'marriage',
        showLagna: true,
        rows: sheet.tables?.shanthi || [],
      },
      {
        id: 'grihapravesam',
        num: 3,
        icon: '🏠',
        subKey: 'muhurtham.grihapravesam',
        titleEn: '3. Grihapravesam (Housewarming)',
        titleTa: '3. கிரகப்பிரவேசம் (புதுமனை புகுவிழா)',
        printTitleEn: 'GRIHAPRAVESAM (HOUSEWARMING) MUHURTHAM REPORT',
        printTitleTa: 'கிரகப்பிரவேசம் (புதுமனை புகுவிழா) முகூர்த்த அறிக்கை',
        subEn: 'Early morning auspicious Muhurtham dates, Tithi, Star & Lagna',
        subTa: 'அதிகாலை கிரகப்பிரவேச சுப முகூர்த்த நாட்கள், திதி, நட்சத்திரம் & லக்னம்',
        count: (sheet.tables?.grihapravesam || []).length,
        coupleMode: 'housewarming',
        showLagna: true,
        rows: sheet.tables?.grihapravesam || [],
      },
      {
        id: 'kumbabhishekam',
        num: 4,
        icon: '🛕',
        subKey: null,
        titleEn: '4. Kumbabhishekam',
        titleTa: '4. கும்பாபிஷேகம் (காலை)',
        printTitleEn: 'KUMBABHISHEKAM MUHURTHAM REPORT',
        printTitleTa: 'கும்பாபிஷேகம் முகூர்த்த அறிக்கை',
        subEn: 'Morning temple consecration & sacred installation Muhurthams',
        subTa: 'ஆலய கும்பாபிஷேக காலை சுப முகூர்த்த நாட்கள்',
        count: (sheet.tables?.kumbabhishekam || []).length,
        coupleMode: null,
        showLagna: true,
        rows: sheet.tables?.kumbabhishekam || [],
      },
      {
        id: 'kathuKuthu',
        num: 5,
        icon: '👂',
        subKey: 'muhurtham.naming',
        titleEn: '5. Ear Piercing (Kaathu Kuthu) & Naming',
        titleTa: '5. காது குத்து & நாமகரணம் (பெயர் சூட்டு விழா)',
        printTitleEn: 'EAR PIERCING & NAMING CEREMONY MUHURTHAM REPORT',
        printTitleTa: 'காது குத்து & நாமகரண முகூர்த்த அறிக்கை',
        subEn: 'Morning Muhurthams for Kaathu Kuthu and Namakaranam ceremonies',
        subTa: 'காது குத்த மற்றும் குழந்தைக்குப் பெயர் சூட்ட உகந்த காலை முகூர்த்த நாட்கள்',
        count: (sheet.tables?.kathuKuthu || []).length,
        coupleMode: null,
        showLagna: false,
        rows: sheet.tables?.kathuKuthu || [],
      },
      {
        id: 'vehicle',
        num: 6,
        icon: '🚗',
        subKey: 'muhurtham.vehicle',
        titleEn: '6. New Vehicle Purchase & Puja',
        titleTa: '6. புது வாகனம் வாங்க & பூஜை செய்ய',
        printTitleEn: 'NEW VEHICLE PURCHASE & PUJA MUHURTHAM REPORT',
        printTitleTa: 'புது வாகனம் வாங்க & பூஜை முகூர்த்த அறிக்கை',
        subEn: 'Auspicious morning timings for vehicle delivery & first drive',
        subTa: 'புதிய வாகனம் வாங்க, பூஜை செய்ய & ஓட்ட உகந்த காலை சுப நேரம்',
        count: (sheet.tables?.vehicle || []).length,
        coupleMode: null,
        showLagna: false,
        rows: sheet.tables?.vehicle || [],
      },
      {
        id: 'debtRepay',
        num: 7,
        icon: '💰',
        subKey: null,
        titleEn: '7. Debt Repayment (Kadan Theerka)',
        titleTa: '7. கடன் தீர்க்க (மதிய சுப நேரம்)',
        printTitleEn: 'DEBT REPAYMENT (KADAN THEERKA) MUHURTHAM REPORT',
        printTitleTa: 'கடன் தீர்க்க சுப முகூர்த்த அறிக்கை',
        subEn: 'Midday auspicious dates for settling debts & financial closure',
        subTa: 'கடன் அடைக்க & நிதிப் பிரச்சனை தீர உகந்த மதிய நாட்கள்',
        count: (sheet.tables?.debtRepay || []).length,
        coupleMode: null,
        showLagna: false,
        rows: sheet.tables?.debtRepay || [],
      },
      {
        id: 'delivery',
        num: 8,
        icon: '👶',
        subKey: null,
        titleEn: '8. Elective Delivery (Childbirth Muhurtham)',
        titleTa: '8. சுப பிரசவம் (ஆபரேஷன் செய்து குழந்தை பெற)',
        printTitleEn: 'ELECTIVE DELIVERY (CHILDBIRTH) MUHURTHAM REPORT',
        printTitleTa: 'சுப பிரசவ முகூர்த்த அறிக்கை',
        subEn: 'Auspicious Lagna & Nakshatra windows for elective childbirth',
        subTa: 'சுப லக்னம் மற்றும் நட்சத்திரத்துடன் கூடிய பிரசவ முகூர்த்த நேரங்கள்',
        count: (sheet.tables?.delivery || []).length,
        coupleMode: null,
        showLagna: true,
        rows: sheet.tables?.delivery || [],
      },
      {
        id: 'homam',
        num: 9,
        icon: '🔥',
        subKey: 'muhurtham.homam',
        titleEn: '9. Homam, Dosha Pariharam & Vastu Day',
        titleTa: '9. ஹோமம், தோஷ பரிகாரம் & வாஸ்து நாள்',
        printTitleEn: 'HOMAM, DOSHA PARIHARAM & VASTU DAY REPORT',
        printTitleTa: 'ஹோமம், தோஷ பரிகாரம் & வாஸ்து நாள் அறிக்கை',
        subEn: 'Ganapathi Homam, Sudarshana Homam, Dosha Parihara Shanthi, Thila Homam & Vastu timing',
        subTa: 'கணபதி ஹோமம், சுதர்ஸன ஹோமம், தோஷ பரிகாரம், திலஹோமம் & வாஸ்து நாள்',
        count:
          (sheet.tables?.ganapathiHomam || []).length +
          (sheet.tables?.sudarshanaHomam || []).length +
          (sheet.tables?.doshaParihara || []).length +
          (sheet.tables?.thilaHomam || []).length,
      },
      {
        id: 'observances',
        num: 10,
        icon: '🪔',
        subKey: null,
        titleEn: `10. ${sheet.config?.tamilMonthEn || ''} Special Observances & Festivals`,
        titleTa: `10. ${sheet.config?.tamilMonthTa || ''} மாத முக்கிய விசேஷங்கள் & விரத நாட்கள்`,
        printTitleEn: `${(sheet.config?.tamilMonthEn || '').toUpperCase()} SPECIAL OBSERVANCES & FESTIVALS`,
        printTitleTa: `${sheet.config?.tamilMonthTa || ''} மாத முக்கிய விசேஷங்கள் & விரத நாட்கள்`,
        subEn: 'Pradosham, Ekadashi, Pournami, Amavasya, Sankatahara Chaturthi & Solar Ingress',
        subTa: 'பிரதோஷம், ஏகாதசி, பௌர்ணமி, அமாவாசை, சங்கடஹர சதுர்த்தி & மாதப் பிறப்பு',
        count: (sheet.observances || []).length,
      },
      {
        id: 'transits',
        num: 11,
        icon: '🪐',
        subKey: null,
        titleEn: '11. Monthly Planetary Positions & Rasi Transits',
        titleTa: '11. மாத கிரக நிலை & ராசி பெயர்ச்சி பலன்கள்',
        printTitleEn: 'MONTHLY PLANETARY POSITIONS & RASI TRANSITS REPORT',
        printTitleTa: 'மாத கோச்சார ராசி சக்கரம் & கிரகப் பெயர்ச்சி அறிக்கை',
        subEn: 'Sun, Mars, Mercury, Jupiter, Venus & Saturn Rasi ingress dates in this month',
        subTa: 'சூரியன், செவ்வாய், புதன், குரு, சுக்கிரன் & சனி மாதப் பெயர்ச்சி தேதிகள்',
        count: monthTransits.length,
      },
    ];
  }, [sheet, monthTransits.length]);

  const reckoningLabel = reckoning === 'vakya'
    ? tr('Tamil Ephemeris (Vakya)', 'தமிழ் வாக்கிய பஞ்சாங்கம்')
    : tr('Thirukanitha (Drik / Lahiri)', 'திருக்கணிதம் (திருக் / லஹிரி)');

  const locationDisplay = [city, state, country].filter(Boolean).join(', ') || '—';

  const suitabilitySummary = useMemo(() => {
    const getNakName = (idx) => (idx >= 0 ? (isTa ? NAKSHATRA_LIST[idx]?.ta : NAKSHATRA_LIST[idx]?.en) : '');
    const getRasiName = (idx) => (idx >= 0 ? (isTa ? RASI_LIST[idx]?.ta : RASI_LIST[idx]?.en) : '');
    const parts = [];
    if (hasMaleDetails) {
      parts.push(`${tr('Male', 'ஆண்')}: ${[getNakName(maleNakIdx), getRasiName(maleRasiIdx)].filter(Boolean).join(' / ')}`);
    }
    if (hasFemaleDetails) {
      parts.push(`${tr('Female', 'பெண்')}: ${[getNakName(femaleNakIdx), getRasiName(femaleRasiIdx)].filter(Boolean).join(' / ')}`);
    }
    if (!parts.length && hasSinglePerson) {
      parts.push([getNakName(janmaNakIdx), getRasiName(janmaRasiIdx)].filter(Boolean).join(' / '));
    }
    return parts.length ? parts.join(' • ') : tr('General Subha Muhurtham', 'பொது சுப முகூர்த்தம்');
  }, [hasMaleDetails, hasFemaleDetails, hasSinglePerson, maleNakIdx, maleRasiIdx, femaleNakIdx, femaleRasiIdx, janmaNakIdx, janmaRasiIdx, isTa, tr]);

  const commonPrintDetails = useMemo(() => {
    if (!sheet) return null;
    const fromFmt = sheet.config?.fromDate ? formatDobDDMMYYYY(sheet.config.fromDate, sheet.config.fromDate) : '—';
    const toFmt = sheet.config?.toDate ? formatDobDDMMYYYY(sheet.config.toDate, sheet.config.toDate) : '—';
    const coordStr = `${Number(lat || 13.08).toFixed(2)}°N, ${Number(lon || 80.27).toFixed(2)}°E • ${timezone}`;
    return {
      subjectName: `${monthTitle} ${year}`,
      leftRows: [
        { label: tr('Tamil Month', 'தமிழ் மாதம்'), value: `${monthTitle} (${sheet.config?.totalDays || 30} ${tr('days', 'நாட்கள்')})`, highlight: true },
        { label: tr('Date Range', 'தேதி வரம்பு'), value: `${fromFmt} → ${toFmt}` },
        { label: tr('Panchangam', 'கணிப்பு முறை'), value: reckoningLabel },
      ],
      rightRows: [
        { label: tr('Location', 'இடம்'), value: locationDisplay },
        { label: tr('Coordinates', 'அட்ச / தீர்க்கம்'), value: coordStr },
        { label: tr('Suitability', 'பொருத்தம்'), value: suitabilitySummary },
      ],
    };
  }, [sheet, monthTitle, year, lat, lon, timezone, reckoningLabel, locationDisplay, suitabilitySummary, tr]);

  const singleDatePrintDetails = useMemo(() => {
    if (!selectedRow) return null;
    const tamilDt = isTa
      ? `${selectedRow.tamilDateTa || selectedRow.tamilDayStr || ''} (${selectedRow.weekdayFullTa || selectedRow.weekdayTa || ''})`
      : `${selectedRow.tamilDateEn || selectedRow.tamilDayStr || ''} (${selectedRow.weekdayFullEn || selectedRow.weekdayEn || ''})`;
    const engDt = selectedRow.isoDate ? formatDobDDMMYYYY(selectedRow.isoDate, selectedRow.isoDate) : (isTa ? selectedRow.engDateTa : selectedRow.engDateEn);
    const ceremonyLabel = isTa
      ? (selectedRow._contextTa || 'சுப முகூர்த்தம் & புஷ்கர நவாம்சம்')
      : (selectedRow._contextEn || 'Subha Muhurtham & Pushkara Navamsam');
    const spanLabel = isTa
      ? (selectedRow.spanTa || selectedRow.thaliWindow || '—')
      : (selectedRow.spanEn || selectedRow.thaliWindow || '—');
    return {
      subjectName: `${engDt} — ${tamilDt}`,
      leftRows: [
        { label: tr('Ceremony / Title', 'முகூர்த்த வகை'), value: ceremonyLabel, highlight: true },
        { label: tr('Tamil Date', 'தமிழ் தேதி'), value: tamilDt },
        { label: tr('English Date', 'ஆங்கில தேதி'), value: engDt },
      ],
      rightRows: [
        { label: tr('Location', 'இடம்'), value: locationDisplay },
        { label: tr('Panchangam', 'கணிப்பு முறை'), value: reckoningLabel },
        { label: tr('Ceremony Span', 'முகூர்த்த நேரம்'), value: spanLabel },
      ],
    };
  }, [selectedRow, isTa, locationDisplay, reckoningLabel, tr]);

  const renderSouthIndianGochara = () => (
    <div className="pm-gochara-grid grid grid-cols-4 border-2 border-slate-700 dark:border-stone-500 text-[10px] bg-white dark:bg-[#16110E] max-w-[260px] w-full mx-auto">
      {[11, 0, 1, 2].map((rIdx) => (
        <div key={rIdx} className="pm-gochara-cell min-h-[48px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
          <span className="text-[8px] opacity-60">{rIdx + 1}</span>
          <span data-no-translate="true" className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(rIdx)}</span>
        </div>
      ))}
      <div className="pm-gochara-cell min-h-[48px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
        <span className="text-[8px] opacity-60">11</span>
        <span data-no-translate="true" className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(10)}</span>
      </div>
      <div className="pm-gochara-center col-span-2 row-span-2 p-1.5 border border-slate-500 dark:border-stone-600 flex flex-col justify-center items-center text-center bg-amber-50/40 dark:bg-stone-900/80">
        <div className="font-black text-[9.5px] text-[#7A1A22] dark:text-amber-300 mb-0.5">
          {tr('Gochara Chakra', 'கோச்சார சக்கரம்', 'ಗೋಚಾರ ಚಕ್ರ')}
        </div>
        <div className="text-[8.5px] text-slate-600 dark:text-stone-400 font-semibold">{monthTitle}</div>
      </div>
      <div className="pm-gochara-cell min-h-[48px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
        <span className="text-[8px] opacity-60">4</span>
        <span data-no-translate="true" className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(3)}</span>
      </div>
      <div className="pm-gochara-cell min-h-[48px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
        <span className="text-[8px] opacity-60">10</span>
        <span data-no-translate="true" className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(9)}</span>
      </div>
      <div className="pm-gochara-cell min-h-[48px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
        <span className="text-[8px] opacity-60">5</span>
        <span data-no-translate="true" className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(4)}</span>
      </div>
      {[8, 7, 6, 5].map((rIdx) => (
        <div key={rIdx} className="pm-gochara-cell min-h-[48px] p-1 border border-slate-400 dark:border-stone-700 flex flex-col justify-between">
          <span className="text-[8px] opacity-60">{rIdx + 1}</span>
          <span data-no-translate="true" className="font-black text-center text-indigo-800 dark:text-amber-300">{getPlanetsInRasi(rIdx)}</span>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header & Controls Card */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60">
                <Sparkles className="w-3.5 h-3.5" />
                {reckoning === 'vakya'
                  ? tr('Tamil Ephemeris (Vakya) • Pushkara Navamsam', 'தமிழ் வாக்கிய பஞ்சாங்கம் • புஷ்கர நவாம்சம்')
                  : tr('Thirukanitha (Drik) • Pushkara Navamsam', 'திருக்கணிதம் (திருக்) • புஷ்கர நவாம்சம்')}
              </span>
              {sheet?.config?.fromDate && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                  <Calendar className="w-3.5 h-3.5" />
                  {sheet.config.fromDate} → {sheet.config.toDate} ({sheet.config.totalDays} {tr('days', 'நாட்கள்')})
                </span>
              )}
            </div>
            <h2 className="mt-2 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100">
              {tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்')}
            </h2>
          </div>

          {sheet && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = reckoning === 'vakya' ? 'thirukanitha' : 'vakya';
                  setReckoning(next);
                  loadSheet({ reckoning: next });
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 text-xs font-bold cursor-pointer"
              >
                {reckoning === 'vakya'
                  ? tr('Switch to Thirukanitha', 'திருக்கணிதத்திற்கு மாற்று')
                  : tr('Switch to Tamil Ephemeris', 'தமிழ் வாக்கியத்திற்கு மாற்று')}
              </button>

              {/* Title-Wise Print Popover */}
              <div className="relative" ref={titleMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowTitlePrintMenu((v) => !v)}
                  className="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-950/60 text-[#7A1A22] dark:text-amber-300 text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>{tr('Print by Title', 'தலைப்பு வாரியாக அச்சிடு')}</span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTitlePrintMenu ? 'rotate-180' : ''}`} />
                </button>

                {showTitlePrintMenu && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 z-40 rounded-2xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-[#1E1815] shadow-2xl overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-amber-50/90 dark:bg-stone-900 border-b border-amber-200 dark:border-stone-700 flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-black text-[#7A1A22] dark:text-amber-300">
                          {tr('Title-Wise Muhurtham Print (A4)', 'தலைப்பு வாரியான முகூர்த்த அச்சு (A4)')}
                        </div>
                        <div className="text-[10.5px] text-stone-500 dark:text-stone-400">
                          {tr('Print any 1 title directly or tick multiple titles', 'ஒரு தலைப்பை நேரடியாக அல்லது பல தலைப்புகளைத் தேர்ந்தெடுத்து அச்சிடவும்')}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowTitlePrintMenu(false)}
                        className="p-1 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="max-h-72 overflow-y-auto divide-y divide-stone-100 dark:divide-stone-800 p-1.5">
                      {topicDefs.map((t) => {
                        const locked = Boolean(t.subKey && hasSubFeatureAccess && !hasSubFeatureAccess(t.subKey));
                        const checked = selectedPrintTopicIds.includes(t.id);
                        return (
                          <div
                            key={t.id}
                            className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg ${
                              locked ? 'opacity-60' : 'hover:bg-amber-50/70 dark:hover:bg-stone-800/60'
                            }`}
                          >
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => togglePrintTopicSelection(t.id)}
                              className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <span
                                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                  checked
                                    ? 'bg-[#7A1A22] border-[#7A1A22] text-white'
                                    : 'border-stone-300 dark:border-stone-600 bg-white dark:bg-stone-900'
                                }`}
                              >
                                {checked && <Check className="w-3 h-3" />}
                              </span>
                              <span className="text-xs font-bold text-stone-800 dark:text-stone-200 truncate">
                                {isTa ? t.titleTa : t.titleEn}
                              </span>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-mono font-bold text-stone-500">({t.count})</span>
                              {locked ? (
                                <Lock className="w-3.5 h-3.5 text-amber-500" />
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handlePrintSingleTopic(t)}
                                  title={tr('Print only this title', 'இந்த தலைப்பை மட்டும் அச்சிடு')}
                                  className="px-2 py-1 rounded-lg bg-[#7A1A22]/10 hover:bg-[#7A1A22] text-[#7A1A22] hover:text-amber-100 dark:bg-amber-900/40 dark:text-amber-300 text-[10.5px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>{tr('Print', 'அச்சு')}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="px-3 py-2.5 bg-stone-50 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-700 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPrintTopicIds(
                              topicDefs
                                .filter((t) => !(t.subKey && hasSubFeatureAccess && !hasSubFeatureAccess(t.subKey)))
                                .map((t) => t.id)
                            )
                          }
                          className="text-[11px] font-bold text-[#7A1A22] dark:text-amber-300 hover:underline cursor-pointer"
                        >
                          {tr('Select All', 'அனைத்தும்')}
                        </button>
                        {selectedPrintTopicIds.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSelectedPrintTopicIds([])}
                            className="text-[11px] font-bold text-stone-500 hover:underline cursor-pointer"
                          >
                            {tr('Clear', 'அழி')}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={selectedPrintTopicIds.length === 0}
                        onClick={handlePrintSelectedTopics}
                        className="px-3 py-1.5 rounded-xl bg-[#7A1A22] hover:bg-[#5E1218] disabled:opacity-45 text-amber-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>
                          {tr(
                            `Print Selected (${selectedPrintTopicIds.length})`,
                            `தேர்ந்தவற்றை அச்சிடு (${selectedPrintTopicIds.length})`
                          )}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handlePrintFull}
                className="px-3.5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1218] text-amber-100 text-xs font-bold shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                {categoryFilter === 'all'
                  ? tr('Print Full Sheet / PDF', 'முழு அட்டவணை அச்சு / PDF')
                  : tr('Print Category / PDF', 'இப்பிரிவை அச்சிடு / PDF')}
              </button>
              <button type="button" onClick={handleExportCsv} className="px-3.5 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {tr('Export CSV', 'CSV ஏற்றுமதி')}
              </button>
            </div>
          )}
        </div>

        {/* Year + Tamil Month + Location Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end pt-3 border-t border-slate-200 dark:border-stone-800">
          <div className="lg:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Year', 'ஆண்டு')}</label>
            <select
              value={year}
              onChange={(e) => {
                const yVal = Number(e.target.value);
                setYear(yVal);
                loadSheet({ year: yVal });
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
            >
              {YEAR_OPTIONS.map((yr) => <option key={yr} value={yr}>{yr}</option>)}
            </select>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Tamil Month', 'தமிழ் மாதம்')}</label>
            <select
              value={tamilMonthIndex}
              onChange={(e) => {
                const mIdx = Number(e.target.value);
                setTamilMonthIndex(mIdx);
                loadSheet({ tamilMonthIndex: mIdx });
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
            >
              {TAMIL_MONTH_OPTIONS.map((mOpt) => (
                <option key={mOpt.index} value={mOpt.index}>{isTa ? mOpt.ta : mOpt.en}</option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Latitude', 'அட்சரேகை')}</label>
            <input type="number" step="0.0001" value={lat} onChange={(e) => setLat(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-mono font-semibold text-slate-900 dark:text-stone-100" />
          </div>

          <div className="lg:col-span-2 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400">{tr('Longitude', 'தீர்க்கரேகை')}</label>
            <input type="number" step="0.0001" value={lon} onChange={(e) => setLon(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-sm font-mono font-semibold text-slate-900 dark:text-stone-100" />
          </div>

          <div className="lg:col-span-2">
            <button type="button" onClick={() => loadSheet()} disabled={loading} className="w-full px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-sm font-bold shadow-xs cursor-pointer flex items-center justify-center gap-2">
              <Search className="w-4 h-4" />
              {loading ? tr('Calculating...', 'கணக்கிடுகிறது...') : tr('Calculate', 'கணக்கிடு')}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-9">
            <LocationHierarchyInput
              labelCountry={tr('Country *', 'நாடு *')}
              labelState={tr('State / Province *', 'மாநிலம் *')}
              labelCity={tr('City', 'நகரம்')}
              placeholderState={tr('State or Province', 'மாநிலம்')}
              cityPlaceholder={tr('Search city...', 'நகரம்...')}
              matchingCitiesLabel={tr('Matching Cities', 'பொருந்தும் நகரங்கள்')}
              clickToSelectLabel={tr('Click to select', 'தேர்வு')}
              country={country}
              setCountry={setCountry}
              state={state}
              setState={setState}
              city={city}
              setCity={setCity}
              onLocationChange={handleLocationSelected}
              required={false}
              theme="amber"
            />
          </div>
          <div className="lg:col-span-3 space-y-1">
            <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-amber-600" /> {tr('Timezone', 'நேர மண்டலம்')}
            </label>
            <select value={timezone} onChange={(e) => handleTimezoneSelect(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] text-xs font-semibold text-slate-900 dark:text-stone-100 cursor-pointer">
              {TIMEZONE_OPTIONS.map((tzOpt) => <option key={tzOpt.value} value={tzOpt.value}>{isTa ? tzOpt.labelTa : tzOpt.labelEn}</option>)}
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Muhurtham Category Filters & Personalized Tara/Chandrabalam Bar */}
        {sheet && (
          <div className="pt-3 border-t border-slate-200 dark:border-stone-800 space-y-3 print:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-stone-400 mr-1">
                {tr('Muhurtham Filter:', 'முகூர்த்த வகை:')}
              </span>
              {MUHURTHAM_FILTERS.map((f) => {
                const subKey = mapMuhurthamSubKey(f.id);
                const subLocked = Boolean(subKey && hasSubFeatureAccess && !hasSubFeatureAccess(subKey));
                return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setCategoryFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                    categoryFilter === f.id
                      ? 'bg-[#7A1A22] text-white border-[#7A1A22] shadow-xs'
                      : 'bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:bg-amber-50 dark:hover:bg-stone-800'
                  }`}
                >
                  <span>{isTa ? f.ta : f.en}</span>
                  {subLocked && <Lock className="w-3 h-3 text-amber-500" />}
                </button>
                );
              })}
            </div>

            {allowTaraChandra && (() => {
              const isMarriageCat = categoryFilter === 'marriage';
              const isHousewarmingCat = categoryFilter === 'grihapravesam';
              const isCoupleCat = isMarriageCat || isHousewarmingCat;
              const requiredSingleLabels = {
                naming: tr('Child / Person Details *', 'குழந்தை / நபர் விவரம் *'),
                vehicle: tr('Owner / Person Details *', 'உரிமையாளர் விவரம் *'),
                business: tr('Proprietor / Partner Details *', 'உரிமையாளர் / பங்குதாரர் விவரம் *'),
                homam: tr('Karta / Devotee Details *', 'கர்த்தா / பக்தர் விவரம் *'),
                all: tr('Personalized Tara Balam & Chandrabalam Check', 'தனிப்பட்ட தாரா பலம் & சந்திரபலம் சோதனை'),
              };
              const isSingleRequired = ['naming', 'vehicle', 'business', 'homam'].includes(categoryFilter);
              const singleMissingRequired = isSingleRequired && (janmaNakIdx < 0 || janmaRasiIdx < 0);
              const marriageMissingRequired = isMarriageCat && (maleNakIdx < 0 || maleRasiIdx < 0 || femaleNakIdx < 0 || femaleRasiIdx < 0);

              return (
                <div className="bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 rounded-xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-black text-amber-950 dark:text-amber-200">
                      <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>
                        {isMarriageCat
                          ? tr('Marriage Muhurtham — Male (Groom) & Female (Bride) Details', 'திருமண முகூர்த்தம் — ஆண் (மணமகன்) & பெண் (மணமகள்) விவரங்கள்')
                          : isHousewarmingCat
                          ? tr('Housewarming (Griha Pravesham) — Husband & Wife Details', 'கிரகப்பிரவேசம் — கணவர் & மனைவி விவரங்கள்')
                          : requiredSingleLabels[categoryFilter] || requiredSingleLabels.all}
                      </span>
                    </div>
                    {isMarriageCat && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 border border-rose-200 dark:border-rose-800/60">
                        {tr('Required (Both Male & Female)', 'கட்டாயம் (ஆண் & பெண் இருவரும்)')}
                      </span>
                    )}
                    {isHousewarmingCat && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-stone-800 dark:text-stone-300 border border-slate-200 dark:border-stone-700">
                        {tr('Optional (Not Mandatory)', 'விருப்பத் தேர்வு (கட்டாயமில்லை)')}
                      </span>
                    )}
                    {isSingleRequired && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
                        {tr('Required Details', 'தேவையான விவரங்கள்')}
                      </span>
                    )}
                  </div>

                  {/* Single Person Inputs (Shown ONLY for single-person categories like Naming, Vehicle, Business, Homam) */}
                  {isSingleRequired && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                      <div className="lg:col-span-4 text-[11px] font-bold text-amber-900 dark:text-amber-200">
                        {requiredSingleLabels[categoryFilter]}
                      </div>
                      <div className="lg:col-span-4">
                        <select
                          value={janmaNakIdx}
                          onChange={(e) => handleJanmaNakChange(e.target.value)}
                          className={`w-full px-2.5 py-1.5 rounded-lg border bg-white dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer ${
                            janmaNakIdx < 0
                              ? 'border-rose-300 dark:border-rose-700'
                              : 'border-amber-300 dark:border-amber-700'
                          }`}
                        >
                          <option value={-1}>{tr('-- Select Janma Nakshatra --', '-- ஜென்ம நட்சத்திரம் தேர்வு செய்க --')} *</option>
                          {getFilteredNaksForRasi(janmaNakIdx >= 0 ? -1 : janmaRasiIdx).map((n) => (
                            <option key={n.idx} value={n.idx}>{isTa ? n.ta : n.en}</option>
                          ))}
                        </select>
                      </div>
                      <div className="lg:col-span-4">
                        <select
                          value={janmaRasiIdx}
                          onChange={(e) => handleJanmaRasiChange(e.target.value)}
                          className={`w-full px-2.5 py-1.5 rounded-lg border bg-white dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer ${
                            janmaRasiIdx < 0
                              ? 'border-rose-300 dark:border-rose-700'
                              : 'border-amber-300 dark:border-amber-700'
                          }`}
                        >
                          <option value={-1}>{tr('-- Select Janma Rasi --', '-- ஜென்ம ராசி தேர்வு செய்க --')} *</option>
                          {getFilteredRasisForNak(janmaNakIdx).map((r) => (
                            <option key={r.idx} value={r.idx}>{isTa ? r.ta : r.en}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Couple Inputs: Male/Husband & Female/Wife (Shown for Marriage, Housewarming, and All Sheet) */}
                  {(isCoupleCat || categoryFilter === 'all') && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
                      {/* Male / Husband */}
                      <div className="bg-white/80 dark:bg-[#16110E]/70 border border-amber-200/80 dark:border-stone-700 rounded-lg p-2 space-y-1.5">
                        <div className="text-[11px] font-extrabold text-slate-800 dark:text-amber-200 flex items-center justify-between">
                          <span>
                            {isMarriageCat
                              ? tr('Male (Groom) Details *', 'ஆண் (மணமகன்) விவரம் *')
                              : isHousewarmingCat
                              ? tr('Husband Details (Optional)', 'கணவர் விவரம் (விருப்பத் தேர்வு)')
                              : tr('Male / Husband (Marriage & Housewarming)', 'ஆண் / கணவர் (திருமணம் & கிரகப்பிரவேசம்)')}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={maleNakIdx}
                            onChange={(e) => handleMaleNakChange(e.target.value)}
                            className={`w-full px-2 py-1.5 rounded-lg border bg-white dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer ${
                              isMarriageCat && maleNakIdx < 0
                                ? 'border-rose-300 dark:border-rose-700'
                                : 'border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            <option value={-1}>{tr('-- Nakshatra --', '-- நட்சத்திரம் --')}{isMarriageCat ? ' *' : ''}</option>
                            {getFilteredNaksForRasi(maleNakIdx >= 0 ? -1 : maleRasiIdx).map((n) => (
                              <option key={n.idx} value={n.idx}>{isTa ? n.ta : n.en}</option>
                            ))}
                          </select>
                          <select
                            value={maleRasiIdx}
                            onChange={(e) => handleMaleRasiChange(e.target.value)}
                            className={`w-full px-2 py-1.5 rounded-lg border bg-white dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer ${
                              isMarriageCat && maleRasiIdx < 0
                                ? 'border-rose-300 dark:border-rose-700'
                                : 'border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            <option value={-1}>{tr('-- Rasi --', '-- ராசி --')}{isMarriageCat ? ' *' : ''}</option>
                            {getFilteredRasisForNak(maleNakIdx).map((r) => (
                              <option key={r.idx} value={r.idx}>{isTa ? r.ta : r.en}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Female / Wife */}
                      <div className="bg-white/80 dark:bg-[#16110E]/70 border border-amber-200/80 dark:border-stone-700 rounded-lg p-2 space-y-1.5">
                        <div className="text-[11px] font-extrabold text-slate-800 dark:text-amber-200 flex items-center justify-between">
                          <span>
                            {isMarriageCat
                              ? tr('Female (Bride) Details *', 'பெண் (மணமகள்) விவரம் *')
                              : isHousewarmingCat
                              ? tr('Wife Details (Optional)', 'மனைவி விவரம் (விருப்பத் தேர்வு)')
                              : tr('Female / Wife (Marriage & Housewarming)', 'பெண் / மனைவி (திருமணம் & கிரகப்பிரவேசம்)')}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <select
                            value={femaleNakIdx}
                            onChange={(e) => handleFemaleNakChange(e.target.value)}
                            className={`w-full px-2 py-1.5 rounded-lg border bg-white dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer ${
                              isMarriageCat && femaleNakIdx < 0
                                ? 'border-rose-300 dark:border-rose-700'
                                : 'border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            <option value={-1}>{tr('-- Nakshatra --', '-- நட்சத்திரம் --')}{isMarriageCat ? ' *' : ''}</option>
                            {getFilteredNaksForRasi(femaleNakIdx >= 0 ? -1 : femaleRasiIdx).map((n) => (
                              <option key={n.idx} value={n.idx}>{isTa ? n.ta : n.en}</option>
                            ))}
                          </select>
                          <select
                            value={femaleRasiIdx}
                            onChange={(e) => handleFemaleRasiChange(e.target.value)}
                            className={`w-full px-2 py-1.5 rounded-lg border bg-white dark:bg-[#16110E] text-xs font-semibold text-slate-800 dark:text-stone-200 cursor-pointer ${
                              isMarriageCat && femaleRasiIdx < 0
                                ? 'border-rose-300 dark:border-rose-700'
                                : 'border-amber-300 dark:border-amber-700'
                            }`}
                          >
                            <option value={-1}>{tr('-- Rasi --', '-- ராசி --')}{isMarriageCat ? ' *' : ''}</option>
                            {getFilteredRasisForNak(femaleNakIdx).map((r) => (
                              <option key={r.idx} value={r.idx}>{isTa ? r.ta : r.en}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {marriageMissingRequired && (
                    <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">
                      {tr(
                        '* Required: Select both Male (Groom) and Female (Bride) Janma Nakshatra & Rasi to check Marriage Muhurtham suitability.',
                        '* கட்டாயம்: திருமண முகூர்த்தப் பொருத்தத்தைக் கணிக்க ஆண் (மணமகன்) மற்றும் பெண் (மணமகள்) இருவரின் நட்சத்திரம் & ராசியைத் தேர்வு செய்க.'
                      )}
                    </div>
                  )}
                  {singleMissingRequired && (
                    <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      {tr(
                        '* Required: Please select both Janma Nakshatra & Janma Rasi above to view Tara Balam & Chandrabalam suitability.',
                        '* கட்டாயம்: தாரா பலம் & சந்திரபலம் காண மேலே ஜென்ம நட்சத்திரம் மற்றும் ராசியைத் தேர்வு செய்க.'
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* FILTERED MUHURTHAM CATEGORY VIEW */}
      {sheet && categoryFilter !== 'all' && (() => {
        const activeSubKey = mapMuhurthamSubKey(categoryFilter);
        if (activeSubKey && hasSubFeatureAccess && !hasSubFeatureAccess(activeSubKey)) {
          return (
            <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-2.5">
              <Lock className="w-8 h-8 text-amber-600 mx-auto" />
              <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
                {tr('This Muhurtham Category Requires a Plan Upgrade', 'இந்த முகூர்த்தப் பிரிவு உங்கள் சந்தாவில் இல்லை')}
              </h4>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                {tr('Upgrade to a subscription plan that includes this Muhurtham section.', 'சந்தாத் திட்டங்கள் பகுதியில் இந்த அம்சம் உள்ள திட்டத்திற்கு மாறவும்.')}
              </p>
              {requestPlanUpgrade && (
                <button
                  type="button"
                  onClick={() => requestPlanUpgrade(activeSubKey, tr('Muhurtham Category', 'முகூர்த்தப் பிரிவு'))}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
                >
                  <span>{tr('View Upgrade Plan →', 'மேம்படுத்தல் திட்டங்களைக் காண்க →')}</span>
                </button>
              )}
            </div>
          );
        }
        const filterMap = {
          marriage: {
            titleEn: 'Marriage Muhurtham Dates',
            titleTa: 'திருமண முகூர்த்த நாட்கள்',
            rows: sheet.tables?.marriage || [],
          },
          grihapravesam: {
            titleEn: 'Griha Pravesham (Housewarming) Muhurthams',
            titleTa: 'கிரகப்பிரவேசம் (புதுமனை புகுவிழா) முகூர்த்த நாட்கள்',
            rows: sheet.tables?.grihapravesam || [],
          },
          naming: {
            titleEn: 'Naming Ceremony (Namakaranam) & Ear Piercing (Kaathu Kuthu)',
            titleTa: 'நாமகரணம் (பெயர் சூட்டு விழா) & காது குத்து முகூர்த்த நாட்கள்',
            rows: sheet.tables?.kathuKuthu || [],
          },
          vehicle: {
            titleEn: 'New Vehicle Purchase & First Drive Muhurthams',
            titleTa: 'புது வாகனம் வாங்க & பூஜை செய்ய முகூர்த்த நாட்கள்',
            rows: sheet.tables?.vehicle || [],
          },
          business: {
            titleEn: 'Business, Shop Opening & Career Start Muhurthams',
            titleTa: 'தொழில், கடை திறப்பு & வியாபார தொடக்க முகூர்த்த நாட்கள்',
            rows: [...(sheet.tables?.marriage || []), ...(sheet.tables?.vehicle || [])].filter(
              (r, idx, arr) => arr.findIndex((x) => x.isoDate === r.isoDate) === idx
            ),
          },
          homam: {
            titleEn: 'Ganapathi, Sudarshana, Dosha Parihara & Thila Homam Dates',
            titleTa: 'கணபதி, சுதர்ஸன, தோஷ பரிகார & திலஹோமம் நாட்கள்',
            rows: [
              ...(sheet.tables?.ganapathiHomam || []).map((r) => ({ ...r, _subTa: 'கணபதி ஹோமம்', _subEn: 'Ganapathi Homam' })),
              ...(sheet.tables?.sudarshanaHomam || []).map((r) => ({ ...r, _subTa: 'சுதர்ஸன ஹோமம்', _subEn: 'Sudarshana Homam' })),
              ...(sheet.tables?.doshaParihara || []).map((r) => ({ ...r, _subTa: 'தோஷ பரிகார சாந்தி', _subEn: 'Dosha Parihara' })),
              ...(sheet.tables?.thilaHomam || []).map((r) => ({ ...r, _subTa: 'திலஹோமம் / பித்ரு பூஜை', _subEn: 'Thila Homam' })),
            ],
          },
        };
        const activeFilter = filterMap[categoryFilter];
        if (!activeFilter) return null;

        const isCoupleFiltered = categoryFilter === 'marriage' || categoryFilter === 'grihapravesam';
        const showFilteredSuitability = isCoupleFiltered ? hasCoupleDetails : hasSinglePerson;
        const filterCoupleMode = categoryFilter === 'grihapravesam' ? 'housewarming' : (categoryFilter === 'marriage' ? 'marriage' : null);

        return (
          <div id="printable-panchangam-filtered" className="bg-white dark:bg-[#1A1512] border-2 border-amber-700/60 dark:border-stone-600 rounded-xl overflow-hidden shadow-md text-xs text-slate-900 dark:text-stone-100">
            <GuidancePrintStyle printId="printable-panchangam-filtered" isTa={isTa} />
            <style>{`
              @media print {
                #printable-panchangam-filtered { border: none !important; border-radius: 0 !important; box-shadow: none !important; overflow: visible !important; }
                #printable-panchangam-filtered .overflow-x-auto { overflow: visible !important; }
                #printable-panchangam-filtered table { width: 100% !important; border-collapse: collapse !important; font-size: 9.5px !important; line-height: 1.35 !important; }
                #printable-panchangam-filtered thead { display: table-header-group !important; }
                #printable-panchangam-filtered tr { break-inside: avoid !important; page-break-inside: avoid !important; }
                #printable-panchangam-filtered th { background: #F3F4F6 !important; color: #000000 !important; border: 1px solid #374151 !important; padding: 4px 5px !important; font-weight: 800 !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
                #printable-panchangam-filtered td { border: 1px solid #6B7280 !important; padding: 4px 5px !important; color: #000000 !important; white-space: normal !important; }
              }
            `}</style>
            <GuidancePrintHeader
              user={user}
              isTa={isTa}
              titleEn={activeFilter.titleEn.toUpperCase()}
              titleTa={activeFilter.titleTa}
              customDetails={commonPrintDetails}
            />
            <div className="print:hidden bg-amber-100/90 dark:bg-stone-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-amber-300 dark:border-stone-600">
              <div>
                <h3 className="font-black text-sm text-[#7A1A22] dark:text-amber-300">
                  {isTa ? activeFilter.titleTa : activeFilter.titleEn}
                </h3>
                <p className="text-[11px] text-stone-600 dark:text-stone-400">{monthTitle}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-white dark:bg-stone-900 border border-amber-300 dark:border-stone-700 font-bold text-[11px]">
                {activeFilter.rows.length} {tr('Auspicious Days', 'சுப நாட்கள்')}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 dark:bg-stone-900 border-b border-slate-300 dark:border-stone-700 font-bold text-left">
                    <th className="px-3 py-2">{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                    <th className="px-3 py-2">{tr('English Date', 'ஆங்கில தேதி')}</th>
                    <th className="px-3 py-2">{tr('Day', 'கிழமை')}</th>
                    <th className="px-3 py-2">{tr('Tithi', 'திதி')}</th>
                    <th className="px-3 py-2">{tr('Star', 'நட்சத்திரம்')}</th>
                    <th className="px-3 py-2">{tr('Yoga', 'யோகம்')}</th>
                    <th className="px-3 py-2">{tr('Time / Lagna', 'முகூர்த்த நேரம் / லக்னம்')}</th>
                    {showFilteredSuitability && (
                      <th className="px-3 py-2">
                        {categoryFilter === 'marriage'
                          ? tr('Male & Female Tara / Chandra', 'ஆண் & பெண் தாரா / சந்திர பலம்')
                          : categoryFilter === 'grihapravesam'
                          ? tr('Husband & Wife Tara / Chandra', 'கணவர் & மனைவி தாரா / சந்திர பலம்')
                          : tr('Personal Tara / Chandra', 'உங்கள் தாரா / சந்திர பலம்')}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {activeFilter.rows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-6 text-center text-slate-500 italic">
                        {tr('No Muhurthams found for this category in the selected month.', 'இந்த மாதத்தில் இப் பிரிவிற்கான முகூர்த்த நாட்கள் இல்லை.')}
                      </td>
                    </tr>
                  ) : (
                    activeFilter.rows.map((r, i) => {
                      const pb = getPersonalBadge(r);
                      const malePb = isCoupleFiltered ? getPersonBadgeFor(maleNakIdx, maleRasiIdx, r) : null;
                      const femalePb = isCoupleFiltered ? getPersonBadgeFor(femaleNakIdx, femaleRasiIdx, r) : null;
                      const mLabel = categoryFilter === 'grihapravesam' ? tr('Husband', 'கணவர்') : tr('Male', 'ஆண்');
                      const fLabel = categoryFilter === 'grihapravesam' ? tr('Wife', 'மனைவி') : tr('Female', 'பெண்');
                      return (
                        <tr
                          key={`${r.isoDate}-${i}`}
                          onClick={() => openDateModal(r, r._subEn || activeFilter.titleEn, r._subTa || activeFilter.titleTa, filterCoupleMode)}
                          className="border-b border-slate-200 dark:border-stone-800 hover:bg-amber-50/70 dark:hover:bg-stone-800/60 cursor-pointer"
                        >
                          <td className="px-3 py-2 font-black text-[#7A1A22] dark:text-amber-300">
                            {isTa ? (r.tamilDateTa || r.tamilDayStr) : (r.tamilDateEn || r.tamilDayStr)}
                            {r._subTa && (
                              <div className="text-[10px] font-semibold text-stone-500">{isTa ? r._subTa : r._subEn}</div>
                            )}
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap">{isTa ? r.engDateTa : r.engDateEn}</td>
                          <td className="px-3 py-2">{isTa ? r.weekdayTa : r.weekdayEn}</td>
                          <td className="px-3 py-2">{isTa ? (r.tithiShortTa || r.tithiTa) : r.tithiEn}</td>
                          <td className="px-3 py-2 font-semibold">{isTa ? (r.nakTa || r.nakShortTa) : r.nakEn}</td>
                          <td className="px-3 py-2">{isTa ? (r.tamilYogaTa || r.tamilYogaShortTa) : r.tamilYogaEn}</td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            {r.thaliWindow ? (
                              <span className="font-bold text-indigo-800 dark:text-amber-300">
                                {r.thaliWindow} ({isTa ? r.lagnaTa : r.lagnaEn})
                              </span>
                            ) : (
                              <span className="text-stone-500">{tr('Morning / Sunrise', 'காலை')}</span>
                            )}
                          </td>
                          {showFilteredSuitability && (
                            <td className="px-3 py-2">
                              {isCoupleFiltered ? (
                                <div className="space-y-1">
                                  {renderBadgeChips(malePb, mLabel)}
                                  {renderBadgeChips(femalePb, fLabel)}
                                </div>
                              ) : (
                                renderBadgeChips(pb)
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <GuidancePrintFooter isTa={isTa} leftNote={reckoningLabel} />
          </div>
        );
      })()}

      {/* NUMBERED SEPARATE TOPIC ACCORDION CARDS + UNIFIED A4 PORTRAIT PRINT REPORT */}
      {sheet && (() => {
        const renderMuhurthamTable = (rows, showLagna = true, coupleMode = null, ctxEn = '', ctxTa = '', forPrint = false) => {
          const useCouple = Boolean(coupleMode) && hasCoupleDetails;
          const showCol = useCouple || (!coupleMode && hasSinglePerson);
          const mLabel = coupleMode === 'housewarming' ? tr('Husband', 'கணவர்') : tr('Male', 'ஆண்');
          const fLabel = coupleMode === 'housewarming' ? tr('Wife', 'மனைவி') : tr('Female', 'பெண்');
          return (
            <div className={forPrint ? '' : 'overflow-x-auto'}>
              <table className={`w-full border-collapse ${forPrint ? 'pm-print-table text-[9.5px]' : 'text-xs'}`}>
                <thead>
                  <tr className="bg-amber-50/80 dark:bg-stone-900 border-b border-amber-200 dark:border-stone-700 font-bold text-left text-stone-700 dark:text-stone-300">
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Tamil Date', 'தமிழ் தேதி')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Eng Date', 'ஆங்கில தேதி')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Day', 'கிழமை')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Tithi', 'திதி')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Star', 'நட்சத்திரம்')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Yoga', 'யோகம்')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Nokku / Soolam', 'நோக்கு / சூலம்')}</th>
                    <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Time Window', 'சுப நேரம்')}</th>
                    {showLagna && <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{tr('Lagna', 'லக்னம்')}</th>}
                    {showCol && (
                      <th className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>
                        {coupleMode === 'marriage'
                          ? tr('Male & Female Tara / Chandra', 'ஆண் & பெண் தாரா / சந்திர பலம்')
                          : coupleMode === 'housewarming'
                          ? tr('Husband & Wife Tara / Chandra', 'கணவர் & மனைவி தாரா / சந்திர பலம்')
                          : tr('Personal Tara / Chandra', 'உங்கள் தாரா / சந்திர பலம்')}
                      </th>
                    )}
                    {!forPrint && <th className="px-2 py-2 text-right print:hidden">{tr('Action', 'செயல்')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={11} className="px-4 py-3 text-center text-slate-500 italic">
                        {tr('No auspicious dates in this month.', 'இந்த மாதத்தில் சுப நாட்கள் இல்லை.')}
                      </td>
                    </tr>
                  ) : (
                    rows.map((r, idx) => {
                      const pb = getPersonalBadge(r);
                      const malePb = useCouple ? getPersonBadgeFor(maleNakIdx, maleRasiIdx, r) : null;
                      const femalePb = useCouple ? getPersonBadgeFor(femaleNakIdx, femaleRasiIdx, r) : null;
                      return (
                        <tr
                          key={`${r.isoDate}-${idx}`}
                          onClick={forPrint ? undefined : () => openDateModal(r, ctxEn, ctxTa, coupleMode)}
                          className={`border-b border-stone-200 dark:border-stone-800 ${forPrint ? '' : 'hover:bg-amber-50/70 dark:hover:bg-stone-800/60 cursor-pointer'}`}
                        >
                          <td className={`${forPrint ? 'px-1.5 py-1' : 'px-3 py-2'} font-black text-[#7A1A22] dark:text-amber-300`}>{r.tamilDayStr || (isTa ? r.tamilDateTa : r.tamilDateEn)}</td>
                          <td className={`${forPrint ? 'px-1.5 py-1' : 'px-3 py-2'} whitespace-nowrap`}>{isTa ? r.engDateTa : r.engDateEn}</td>
                          <td className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{isTa ? r.weekdayTa : r.weekdayEn}</td>
                          <td className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{isTa ? (r.tithiShortTa || r.tithiTa) : r.tithiEn}</td>
                          <td className={`${forPrint ? 'px-1.5 py-1' : 'px-3 py-2'} font-semibold`}>{isTa ? (r.nakTa || r.nakShortTa) : r.nakEn}</td>
                          <td className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>{isTa ? (r.tamilYogaTa || r.tamilYogaShortTa) : r.tamilYogaEn}</td>
                          <td className={`${forPrint ? 'px-1.5 py-1 text-[9px]' : 'px-3 py-2 text-[11px]'} whitespace-nowrap`}>
                            {isTa ? `${r.nokkuShortTa || ''} / ${(r.soolamDirTa || '').slice(0, 2)}` : `${(r.nokkuEn || '').split(' ')[0]} / ${(r.soolamDirEn || '').slice(0, 1)}`}
                          </td>
                          <td className={`${forPrint ? 'px-1.5 py-1' : 'px-3 py-2'} font-bold text-indigo-800 dark:text-amber-300 whitespace-nowrap`}>{r.thaliWindow || (isTa ? r.spanTa : r.spanEn)}</td>
                          {showLagna && (
                            <td className={`${forPrint ? 'px-1.5 py-1' : 'px-3 py-2'} whitespace-nowrap font-semibold`}>
                              {isTa ? (r.lagnaTa || r.pushkaraDetail?.rasiShortTa || '—') : (r.lagnaEn || r.pushkaraDetail?.rasiEn || '—')}
                            </td>
                          )}
                          {showCol && (
                            <td className={forPrint ? 'px-1.5 py-1' : 'px-3 py-2'}>
                              {useCouple ? (
                                <div className="space-y-1">
                                  {renderBadgeChips(malePb, mLabel)}
                                  {renderBadgeChips(femalePb, fLabel)}
                                </div>
                              ) : (
                                renderBadgeChips(pb)
                              )}
                            </td>
                          )}
                          {!forPrint && (
                            <td className="px-2 py-2 text-right print:hidden">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-300/80 dark:border-stone-700 bg-amber-50/70 dark:bg-stone-800 text-[10.5px] font-bold text-[#7A1A22] dark:text-amber-300">
                                {tr('Details / Print', 'விவரம் / அச்சு')}
                              </span>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          );
        };

        const renderTopicBody = (topic, forPrint = false) => {
          const cleanEn = topic.titleEn.replace(/^\d+\.\s*/, '');
          const cleanTa = topic.titleTa.replace(/^\d+\.\s*/, '');

          if (topic.id === 'homam') {
            return (
              <div className="space-y-2.5 text-xs">
                <div className={forPrint ? 'pm-grid-2 grid grid-cols-2 gap-2' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3'}>
                  {[
                    { titleEn: 'Ganapathi Homam', titleTa: 'கணபதி ஹோமம்', list: sheet.tables?.ganapathiHomam || [] },
                    { titleEn: 'Sudarshana Homam', titleTa: 'சுதர்ஸன ஹோமம்', list: sheet.tables?.sudarshanaHomam || [] },
                    { titleEn: 'Dosha Parihara Shanthi', titleTa: 'தோஷ பரிகார சாந்தி', list: sheet.tables?.doshaParihara || [] },
                    { titleEn: 'Thila Homam / Pitru Puja', titleTa: 'திலஹோமம் / பித்ரு பூஜை', list: sheet.tables?.thilaHomam || [] },
                  ].map((box, bIdx) => (
                    <div key={bIdx} className="pm-avoid-split p-2.5 rounded-xl border border-amber-200 dark:border-stone-700 bg-amber-50/40 dark:bg-stone-900/50 space-y-1">
                      <div className="font-black text-[#7A1A22] dark:text-amber-300 border-b border-amber-200 dark:border-stone-700 pb-1">
                        {isTa ? box.titleTa : box.titleEn}
                      </div>
                      {box.list.length === 0 ? (
                        <div className="text-[11px] text-stone-500 italic">{tr('None in this month', 'இம்மாதம் இல்லை')}</div>
                      ) : (
                        box.list.map((d) => (
                          <div
                            key={d.isoDate}
                            onClick={forPrint ? undefined : () => openDateModal(d, box.titleEn, box.titleTa, null)}
                            className={`${forPrint ? 'text-[10px]' : 'cursor-pointer hover:underline'} text-stone-700 dark:text-stone-300 leading-snug`}
                          >
                            {isTa ? `${d.tamilDateTa} · ${d.engDateTa} (${d.weekdayTa})` : `${d.tamilDateEn} · ${d.engDateEn} (${d.weekdayEn})`}
                          </div>
                        ))
                      )}
                    </div>
                  ))}
                </div>

                <div className={forPrint ? 'pm-grid-2 grid grid-cols-2 gap-2' : 'grid grid-cols-1 md:grid-cols-2 gap-3'}>
                  {sheet.agniNakshatram && (
                    <div className="pm-avoid-split p-2.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/60 dark:bg-rose-950/25 flex flex-col justify-center">
                      <div className="font-black text-rose-900 dark:text-rose-200">
                        {tr('Agni Nakshatram Starts:', 'அக்னி நட்சத்திரம் ஆரம்பம்:')}{' '}
                        {isTa
                          ? `${sheet.agniNakshatram.start.tamilMonthTa} ${sheet.agniNakshatram.start.tamilDay} (${sheet.agniNakshatram.start.ddMmYyyy}) ${sheet.agniNakshatram.start.weekdayTa}`
                          : `${sheet.agniNakshatram.start.ddMmYyyy} (${sheet.agniNakshatram.start.weekdayEn})`}
                      </div>
                      <div className="text-[11px] font-semibold text-rose-800 dark:text-rose-300 mt-0.5">
                        {isTa ? `${sheet.agniNakshatram.start.timeTa} முதல்` : `From ${sheet.agniNakshatram.start.timeEn}`}
                      </div>
                    </div>
                  )}
                  <div className="pm-avoid-split p-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 flex flex-wrap items-center justify-between gap-2">
                    {sheet.vastuInfo ? (
                      <>
                        <span className="font-black text-emerald-900 dark:text-emerald-200">
                          {tr('Vastu Day:', 'வாஸ்து நாள்:')}{' '}
                          {isTa
                            ? `${sheet.vastuInfo.tamilMonthTa} ${sheet.vastuInfo.tamilDay} (${sheet.vastuInfo.gregorianDDMMYYYY}) ${sheet.vastuInfo.weekdayTa}`
                            : `${sheet.vastuInfo.tamilMonthEn} ${sheet.vastuInfo.tamilDay} (${sheet.vastuInfo.gregorianDDMMYYYY}) ${sheet.vastuInfo.weekdayEn}`}
                        </span>
                        <span className="font-bold text-emerald-800 dark:text-emerald-300">
                          {tr('Vastu Time:', 'வாஸ்து நேரம்:')} {isTa ? sheet.vastuInfo.timeTa : sheet.vastuInfo.timeEn}
                        </span>
                      </>
                    ) : (
                      <span className="font-semibold text-stone-600 dark:text-stone-400">
                        {tr('Vastu Day: None in this month', 'வாஸ்து நாள்: இம்மாதம் இல்லை')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          }

          if (topic.id === 'observances') {
            return (
              <div className={forPrint ? 'pm-grid-2 grid grid-cols-2 gap-2 text-[10px]' : 'grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs'}>
                {(sheet.observances || []).map((obs, idx) => (
                  <div key={idx} className="pm-avoid-split p-2.5 rounded-xl border border-amber-200 dark:border-stone-700 bg-amber-50/30 dark:bg-stone-900/50">
                    <div className="font-black text-[#7A1A22] dark:text-amber-300">{isTa ? obs.titleTa : obs.titleEn}</div>
                    <div className="text-stone-700 dark:text-stone-300 mt-0.5 leading-snug">{isTa ? obs.descTa : obs.descEn}</div>
                  </div>
                ))}
              </div>
            );
          }

          if (topic.id === 'transits') {
            return (
              <div className={forPrint ? 'pm-grid-2 grid grid-cols-2 gap-3 items-start text-[10px]' : 'grid grid-cols-1 md:grid-cols-12 gap-4 items-start text-xs'}>
                <div className={forPrint ? '' : 'md:col-span-5'}>
                  {renderSouthIndianGochara()}
                </div>
                <div className={forPrint ? 'space-y-1.5' : 'md:col-span-7 space-y-2'}>
                  <div className="font-black text-[#7A1A22] dark:text-amber-300">
                    {tr('Planetary Rasi Transits in This Month', 'இம்மாத கிரக ராசிப் பெயர்ச்சிகள்')}
                  </div>
                  {monthTransits.length === 0 ? (
                    <span className="text-stone-500 italic">{tr('No major planetary Rasi transits this month.', 'இம்மாதத்தில் முக்கிய கிரகப் பெயர்ச்சிகள் இல்லை.')}</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {monthTransits.map((trItem, idx) => (
                        <div key={idx} className="pm-transit-pill px-2.5 py-1 rounded-lg border border-amber-300 dark:border-stone-700 bg-amber-50/60 dark:bg-stone-900 font-bold text-stone-800 dark:text-stone-200">
                          {isTa ? trItem.labelTa : trItem.labelEn}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          }

          return (
            <div className="space-y-2">
              {topic.id === 'marriage' && sheet.agniNakshatram?.activeInMonth && (
                <div className="pm-avoid-split px-3 py-1.5 text-[10.5px] font-semibold bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800/50 rounded-xl">
                  {tr(
                    `Agni Nakshatram begins ${sheet.agniNakshatram.start.ddMmYyyy}; avoid Griharambam, Grihapravesam, Kumbabhishekam & Vasalkal during Kathiri.`,
                    `அக்னி நட்சத்திரம் ${sheet.agniNakshatram.start.tamilMonthTa} ${sheet.agniNakshatram.start.tamilDay} முதல் ஆரம்பமாவதால் அக்காலத்தில் கிரகாரம்பம், கிரகப்பிரவேசம், கும்பாபிஷேகம், வாசல்கால் வைப்பதைத் தவிர்க்கவும்.`
                  )}
                </div>
              )}
              {renderMuhurthamTable(topic.rows || [], topic.showLagna !== false, topic.coupleMode || null, cleanEn, cleanTa, forPrint)}
            </div>
          );
        };

        const topicsToPrint = activePrintTopicIds && activePrintTopicIds.length > 0
          ? topicDefs.filter((t) => activePrintTopicIds.includes(t.id))
          : topicDefs;

        return (
          <>
            {/* Interactive On-Screen 11 Numbered Topic Accordion Cards (only in All view) */}
            {categoryFilter === 'all' && (
            <div className="space-y-3 print:hidden">
              {topicDefs.map((topic) => {
                const isOpen = Boolean(expandedTopics[topic.id]);
                const topicLocked = Boolean(topic.subKey && hasSubFeatureAccess && !hasSubFeatureAccess(topic.subKey));
                return (
                  <div
                    key={topic.id}
                    className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl shadow-2xs overflow-hidden transition-all"
                  >
                    <div className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-50/50 dark:hover:bg-stone-800/40 transition-colors">
                      <button
                        type="button"
                        onClick={() => toggleTopic(topic.id)}
                        className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <span className="w-8 h-8 rounded-full bg-amber-100/80 dark:bg-stone-800 border border-amber-200 dark:border-stone-700 flex items-center justify-center text-xs font-black text-[#7A1A22] dark:text-amber-300 shrink-0">
                          {topic.num}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-black text-sm text-[#7A1A22] dark:text-amber-300 truncate">
                            <span>{topic.icon}</span>
                            <span className="truncate">{isTa ? topic.titleTa : topic.titleEn}</span>
                          </div>
                          <div className="text-[11.5px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                            {isTa ? topic.subTa : topic.subEn}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300/80 dark:border-amber-800 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                          {topic.count} {tr('Dates', 'நாட்கள்')}
                        </span>
                        {!topicLocked && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePrintSingleTopic(topic);
                            }}
                            title={tr('Print this title only (A4 PDF)', 'இந்த தலைப்பை மட்டும் அச்சிடு (A4 PDF)')}
                            className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-stone-900 hover:bg-[#7A1A22] hover:text-amber-100 hover:border-[#7A1A22] text-[#7A1A22] dark:text-amber-300 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">{tr('Print', 'அச்சிடு')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleTopic(topic.id)}
                          aria-label={isOpen ? 'Collapse' : 'Expand'}
                          className="p-1 rounded-lg text-stone-500 dark:text-stone-400 hover:bg-amber-100/60 dark:hover:bg-stone-800 cursor-pointer"
                        >
                          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {isOpen && (
                      <div className="px-4 pb-4 pt-2 border-t border-amber-100 dark:border-stone-800 bg-white dark:bg-[#1A1512]">
                        {renderTopicBody(topic, false)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            )}

            {/* Unified A4 Portrait Double-Border Print Sheet (Supports Full Monthly Sheet & Title-Wise Print) */}
            <div id="printable-panchangam-report" className="hidden print:block text-xs text-black bg-white">
              <GuidancePrintStyle printId="printable-panchangam-report" isTa={isTa} />
              <style>{`
                @media print {
                  #printable-panchangam-report {
                    display: block !important;
                  }
                  #printable-panchangam-report .pm-topic-section {
                    border: 1px solid #000000 !important;
                    border-radius: 2px !important;
                    padding: 5px 7px !important;
                    margin-bottom: 5px !important;
                    background: #FFFFFF !important;
                  }
                  #printable-panchangam-report .pm-topic-section.pm-section-keep {
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                  #printable-panchangam-report .pm-topic-section.pm-section-flow {
                    break-inside: auto !important;
                    page-break-inside: auto !important;
                  }
                  #printable-panchangam-report .pm-topic-section.pm-section-last {
                    margin-bottom: 0 !important;
                  }
                  #printable-panchangam-report .pm-topic-heading {
                    color: #7A1A22 !important;
                    font-size: 10.5px !important;
                    font-weight: 900 !important;
                    border-bottom: 1px solid #000000 !important;
                    padding-bottom: 2px !important;
                    margin-bottom: 4px !important;
                    break-after: avoid !important;
                    page-break-after: avoid !important;
                  }
                  #printable-panchangam-report .pm-topic-subline {
                    font-size: 8.5px !important;
                    line-height: 1.25 !important;
                    color: #374151 !important;
                    margin-bottom: 4px !important;
                    break-after: avoid !important;
                    page-break-after: avoid !important;
                  }
                  #printable-panchangam-report .pm-avoid-split {
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                  #printable-panchangam-report .pm-print-table {
                    width: 100% !important;
                    border-collapse: collapse !important;
                    font-size: 8.8px !important;
                    line-height: 1.25 !important;
                  }
                  #printable-panchangam-report .pm-print-table thead {
                    display: table-header-group !important;
                  }
                  #printable-panchangam-report .pm-print-table tr {
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                  #printable-panchangam-report .pm-print-table th {
                    background: #F3F4F6 !important;
                    color: #000000 !important;
                    border: 1px solid #374151 !important;
                    padding: 2.5px 4px !important;
                    font-weight: 800 !important;
                    text-align: left !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                  }
                  #printable-panchangam-report .pm-print-table td {
                    border: 1px solid #6B7280 !important;
                    padding: 2.5px 4px !important;
                    color: #000000 !important;
                    white-space: normal !important;
                    vertical-align: top !important;
                  }
                  #printable-panchangam-report .pm-grid-2 {
                    display: grid !important;
                    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                    gap: 5px !important;
                  }
                  #printable-panchangam-report .pm-grid-2 > .rounded-xl {
                    margin-bottom: 0 !important;
                    padding: 4px 6px !important;
                    border: 1px solid #6B7280 !important;
                    border-radius: 2px !important;
                  }
                  #printable-panchangam-report .pm-topic-section .space-y-2 > * + *,
                  #printable-panchangam-report .pm-topic-section .space-y-2\\.5 > * + * {
                    margin-top: 4px !important;
                  }
                  #printable-panchangam-report .pm-gochara-grid {
                    border: 1.5px solid #1F2937 !important;
                    background: #FFFFFF !important;
                    max-width: 215px !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                  }
                  #printable-panchangam-report .pm-gochara-cell {
                    border: 0.75px solid #4B5563 !important;
                    background: #FFFFFF !important;
                    min-height: 36px !important;
                    padding: 2px 3px !important;
                    color: #000000 !important;
                  }
                  #printable-panchangam-report .pm-gochara-center {
                    border: 0.75px solid #4B5563 !important;
                    background: #F3F4F6 !important;
                    color: #000000 !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                  }
                  #printable-panchangam-report .pm-transit-pill {
                    border: 1px solid #374151 !important;
                    border-radius: 3px !important;
                    background: #F9FAFB !important;
                    color: #000000 !important;
                    padding: 2px 6px !important;
                    font-size: 9px !important;
                    font-weight: 700 !important;
                    -webkit-print-color-adjust: exact !important;
                    print-color-adjust: exact !important;
                  }
                }
              `}</style>
              <GuidancePrintHeader
                user={user}
                isTa={isTa}
                titleEn={printTitleOverride?.en || 'PANCHANGAM & SUBHA MUHURTHAM REPORT'}
                titleTa={printTitleOverride?.ta || 'பஞ்சாங்கம் & சுப முகூர்த்த அறிக்கை'}
                customDetails={commonPrintDetails}
              />

              {(() => {
                const isCompactTopic = (t) =>
                  t.id === 'transits' ||
                  t.id === 'homam' ||
                  (t.id !== 'observances' && (t.rows?.length || 0) <= 7);

                const renderPrintSection = (topic, isLast = false) => {
                  const keepWhole = isCompactTopic(topic);
                  const countUnit = topic.id === 'observances'
                    ? tr('Observances', 'விசேஷங்கள்')
                    : topic.id === 'transits'
                    ? tr('Transits', 'பெயர்ச்சிகள்')
                    : tr('Dates', 'நாட்கள்');
                  return (
                    <div
                      key={`print-${topic.id}`}
                      className={`pm-topic-section ${keepWhole ? 'pm-section-keep' : 'pm-section-flow'} ${isLast ? 'pm-section-last' : ''}`}
                    >
                      <div className="pm-topic-heading flex items-baseline justify-between gap-2">
                        <span>{isTa ? topic.titleTa : topic.titleEn}</span>
                        <span className="text-[8.5px] font-bold text-stone-700 shrink-0 whitespace-nowrap">
                          {topic.count} {countUnit}
                        </span>
                      </div>
                      {topic.id === 'marriage' && (
                        <div className="pm-topic-subline">
                          {isTa ? topic.subTa : topic.subEn}
                        </div>
                      )}
                      {renderTopicBody(topic, true)}
                    </div>
                  );
                };

                if (topicsToPrint.length === 0) {
                  return <GuidancePrintFooter isTa={isTa} leftNote={reckoningLabel} />;
                }

                const preceding = topicsToPrint.slice(0, -1);
                const lastTopic = topicsToPrint[topicsToPrint.length - 1];
                const bindLastWithFooter = isCompactTopic(lastTopic);

                return (
                  <>
                    {preceding.map((topic) => renderPrintSection(topic, false))}
                    {bindLastWithFooter ? (
                      <div className="pm-avoid-split">
                        {renderPrintSection(lastTopic, true)}
                        <GuidancePrintFooter isTa={isTa} leftNote={reckoningLabel} />
                      </div>
                    ) : (
                      <>
                        {renderPrintSection(lastTopic, true)}
                        <GuidancePrintFooter isTa={isTa} leftNote={reckoningLabel} />
                      </>
                    )}
                  </>
                );
              })()}
            </div>
          </>
        );
      })()}

      {/* THIRUKANITHA PUSHKARA NAVAMSA & PANCHANGAM INSPECTOR MODAL */}
      {selectedRow && (() => {
        const useCoupleForModal = Boolean(selectedRow._coupleMode) && hasCoupleDetails;
        const showModalSuitability = useCoupleForModal || (!selectedRow._coupleMode && hasSinglePerson);
        const modalMalePb = useCoupleForModal ? getPersonBadgeFor(maleNakIdx, maleRasiIdx, selectedRow) : null;
        const modalFemalePb = useCoupleForModal ? getPersonBadgeFor(femaleNakIdx, femaleRasiIdx, selectedRow) : null;
        const modalSinglePb = !useCoupleForModal && hasSinglePerson ? getPersonalBadge(selectedRow) : null;
        const modalMLabel = selectedRow._coupleMode === 'housewarming' ? tr('Husband', 'கணவர்') : tr('Male', 'ஆண்');
        const modalFLabel = selectedRow._coupleMode === 'housewarming' ? tr('Wife', 'மனைவி') : tr('Female', 'பெண்');

        return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-stone-700 flex items-center justify-between gap-3 bg-slate-50 dark:bg-stone-900/80 print:hidden">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-amber-400">
                  {tr('Panchangam - Muhurtham • Thirukanitha Pushkara Navamsam', 'பஞ்சாங்கம் - முகூர்த்தம் • திருக்கணித புஷ்கர நவாம்சம்')}
                  {(selectedRow._contextEn || selectedRow._contextTa) && (
                    <span className="ml-1.5 text-[#7A1A22] dark:text-amber-300">
                      • {isTa ? selectedRow._contextTa : selectedRow._contextEn}
                    </span>
                  )}
                </div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100 mt-0.5">
                  {selectedRow.isoDate} — {isTa ? selectedRow.tamilDateTa : selectedRow.tamilDateEn} ({isTa ? selectedRow.weekdayFullTa : selectedRow.weekdayFullEn})
                </h3>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePrintSingleDate}
                  className="px-3 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1218] text-amber-100 text-xs font-bold shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{tr('Print Date / PDF', 'இந்த நாளை அச்சிடு')}</span>
                </button>
                <button type="button" onClick={() => setSelectedRow(null)} className="p-2 rounded-xl border border-slate-200 dark:border-stone-700 cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
            </div>

            <div id="printable-muhurtham-single-date" className="p-5 overflow-y-auto space-y-4 print:space-y-2 text-xs">
              <GuidancePrintStyle printId="printable-muhurtham-single-date" isTa={isTa} />
              <style>{`
                @media print {
                  #printable-muhurtham-single-date {
                    padding: 0 !important;
                    overflow: visible !important;
                    max-height: none !important;
                  }
                  #printable-muhurtham-single-date .rounded-xl {
                    padding: 4px 7px !important;
                    margin-bottom: 0 !important;
                  }
                  #printable-muhurtham-single-date .pm-date-grid-3 {
                    display: grid !important;
                    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
                    gap: 4px !important;
                  }
                  #printable-muhurtham-single-date .pm-date-grid-3 > div {
                    margin-bottom: 0 !important;
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                  #printable-muhurtham-single-date .pm-date-windows {
                    max-height: none !important;
                    overflow: visible !important;
                    padding-right: 0 !important;
                  }
                  #printable-muhurtham-single-date .pm-window-card {
                    border: 1px solid #4B5563 !important;
                    border-radius: 2px !important;
                    padding: 3px 5px !important;
                    font-size: 8.8px !important;
                    line-height: 1.25 !important;
                    background: #FFFFFF !important;
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                }
              `}</style>
              <GuidancePrintHeader
                user={user}
                isTa={isTa}
                titleEn="SUBHA MUHURTHAM & PUSHKARA NAVAMSAM REPORT"
                titleTa="சுப முகூர்த்தம் & புஷ்கர நவாம்ச அறிக்கை"
                customDetails={singleDatePrintDetails}
              />

              {/* Primary Pushkara Window Highlight */}
              {selectedRow.pushkaraDetail && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 space-y-1">
                  {selectedRow.spanEn && (
                    <div className="text-[11px] font-bold text-slate-700 dark:text-stone-300">
                      {tr('Ceremony Lagnam Span', 'முகூர்த்த லக்ன நேரம்')}:{' '}
                      <span className="font-black text-emerald-800 dark:text-emerald-200">{isTa ? selectedRow.spanTa : selectedRow.spanEn}</span>
                    </div>
                  )}
                  <div className="font-black text-emerald-900 dark:text-emerald-200 flex flex-wrap items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{tr('Recommended Thirukanitha Pushkara Navamsam Window:', 'பரிந்துரைக்கப்பட்ட திருக்கணித புஷ்கர நவாம்ச நேரம்:')}</span>
                    <span className="text-indigo-700 dark:text-amber-300">
                      {formatLocalizedTime(selectedRow.pushkaraDetail.startExact, isTa)} – {formatLocalizedTime(selectedRow.pushkaraDetail.endExact, isTa)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-700 dark:text-stone-300">
                    {isTa
                      ? `லக்னம்: ${selectedRow.pushkaraDetail.rasiTa} → நவாம்சம்: ${selectedRow.pushkaraDetail.navamsaTa} (பிரிவு #${selectedRow.pushkaraDetail.pushkaraDivNum}) • கால அளவு: ${selectedRow.pushkaraDetail.durationTa}`
                      : `Lagna: ${selectedRow.pushkaraDetail.rasiEn} → Navamsa: ${selectedRow.pushkaraDetail.navamsaEn} (Division #${selectedRow.pushkaraDetail.pushkaraDivNum}) • Duration: ${selectedRow.pushkaraDetail.durationEn}`}
                    {selectedRow.pushkaraDetail.isVargottama && (
                      <span className="ml-2 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px] border border-amber-300">
                        {tr('Vargottama', 'வர்க்கோத்தமம்')}
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500 dark:text-stone-400">
                    {tr('Sidereal Entry', 'தொடக்க பாகை')}: {selectedRow.pushkaraDetail.entryLongitude}° → {tr('Exit', 'முடிவு')}: {selectedRow.pushkaraDetail.exitLongitude}° (Lahiri {selectedRow.pushkaraDetail.ayanamsaDeg}°)
                  </div>
                </div>
              )}

              {/* Personalized Tara Balam & Chandrabalam Suitability (if configured) */}
              {showModalSuitability && (
                <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                  <div className="text-[10.5px] font-black uppercase text-[#7A1A22] dark:text-amber-300">
                    {tr('Personalized Tara Balam & Chandrabalam Check', 'தனிப்பட்ட தாரா பலம் & சந்திரபலம் பொருத்தம்')}
                  </div>
                  {useCoupleForModal ? (
                    <div className="space-y-1">
                      {renderBadgeChips(modalMalePb, modalMLabel)}
                      {renderBadgeChips(modalFemalePb, modalFLabel)}
                    </div>
                  ) : (
                    renderBadgeChips(modalSinglePb)
                  )}
                </div>
              )}

              {/* Daily Panchangam Angas & Excluded Periods */}
              <div className="pm-date-grid-3 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Tithi', 'திதி')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.tithiTa : selectedRow.tithiEn}</div>
                  <div className="text-[10px] text-indigo-700 dark:text-amber-300 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatLocalizedTime(selectedRow.tithiEnds, isTa)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Nakshatra', 'நட்சத்திரம்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? `${selectedRow.nakTa} பா.${selectedRow.pada}` : `${selectedRow.nakEn} P${selectedRow.pada}`}</div>
                  <div className="text-[10px] text-indigo-700 dark:text-amber-300 flex items-center gap-1"><Clock className="w-3 h-3" /> {formatLocalizedTime(selectedRow.nakEnds, isTa)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Amirthathi Yogam', 'அமிர்தாதி யோகம்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.tamilYogaTa : selectedRow.tamilYogaEn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Soolam & Pariharam', 'சூலம் & பரிகாரம்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.soolamTa : selectedRow.soolamEn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Nokku Naal', 'நோக்கு நாள்')}</div>
                  <div className="font-bold mt-0.5">{isTa ? selectedRow.nokkuTa : selectedRow.nokkuEn}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{tr('Sun Times', 'சூரிய நேரம்')}</div>
                  <div className="font-semibold">{tr('Rise', 'உதயம்')}: {formatLocalizedTime(selectedRow.sunrise, isTa)}</div>
                  <div className="font-semibold">{tr('Set', 'அஸ்தமனம்')}: {formatLocalizedTime(selectedRow.sunset, isTa)}</div>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 flex flex-wrap justify-between gap-3 font-mono text-[11px]">
                <span><strong>{tr('Rahu Kalam', 'ராகு காலம்')}:</strong> {formatLocalizedTime(selectedRow.rahuKalam, isTa)}</span>
                <span><strong>{tr('Yamagandam', 'எமகண்டம்')}:</strong> {formatLocalizedTime(selectedRow.yamagandam, isTa)}</span>
                <span><strong>{tr('Gulikai', 'குளிகை')}:</strong> {formatLocalizedTime(selectedRow.gulikai, isTa)}</span>
              </div>

              {/* All Pushkara Intervals on that 24h Day */}
              <div>
                <div className="font-black text-slate-800 dark:text-stone-200 mb-2 border-b border-slate-200 dark:border-stone-700 pb-1">
                  {tr('All Pushkara Navamsa Lagna Windows on This Date:', 'இந்நாளின் அனைத்து புஷ்கர நவாம்ச லக்ன நேரங்கள்:')}
                </div>
                <div className="pm-date-windows pm-date-grid-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1 print:max-h-none print:overflow-visible print:pr-0">
                  {(selectedRow.allPushkaraWindows || []).map((w, i) => (
                    <div key={i} className="pm-window-card p-2 rounded-lg border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900/70">
                      <div className="font-black text-indigo-700 dark:text-amber-300">
                        {formatLocalizedTime(w.startExact, isTa)} – {formatLocalizedTime(w.endExact, isTa)}
                      </div>
                      <div className="font-semibold">{isTa ? `${w.rasiTa} → ${w.navamsaTa}` : `${w.rasiEn} → ${w.navamsaEn}`} (#{w.pushkaraDivNum})</div>
                      <div className="font-mono text-[10px] text-slate-500">{w.entryLongitude}° → {w.exitLongitude}°</div>
                    </div>
                  ))}
                </div>
              </div>

              <GuidancePrintFooter isTa={isTa} leftNote={reckoningLabel} />
            </div>
          </div>
        </div>
        );
      })()}
      <AdBannerSlot placement="muhurtham" />
      <TabDisclaimer variant="panchangam" />
    </div>
  );
}
