import React, { useMemo, useState, useEffect } from 'react';
import {
  HeartHandshake, Heart, Sparkles, Clock, Compass, ShieldAlert,
  CheckCircle2, Printer, Share2, Calendar, Star, Award, Users, Flame, Home, FileText
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import {
  calculateMarriageGuidance,
  getPlanetLabel,
  getRasiLabel,
  getNakshatraLabel,
  getDirectionLabel,
  formatOrdinal,
} from '../utils/marriageGuidanceEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';
import MarriageBiodataBuilderModal from './MarriageBiodataBuilderModal';
import { GuidancePrintStyle, GuidancePrintHeader, GuidancePrintFooter } from './GuidancePrintHeader';
import { useLang } from '../i18n';
import { SHORT_PLANET_KN, SHORT_RASI_KN } from '../utils/kannadaVedicLabels';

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
  jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது', mandi: 'மாந்',
};
const SHORT_PLANET_EN = {
  lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer',
  jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket', mandi: 'Man',
};
const SHORT_RASI_TA = [
  'மேஷம்', 'ரிஷபம்', 'மிதுனம்', 'கடகம்', 'சிம்மம்', 'கன்னி',
  'துலாம்', 'விருச்', 'தனுசு', 'மகரம்', 'கும்பம்', 'மீனம்',
];
const SHORT_RASI_EN = [
  'Ari', 'Tau', 'Gem', 'Can', 'Leo', 'Vir',
  'Lib', 'Sco', 'Sag', 'Cap', 'Aqu', 'Pis',
];

function formatPoruthamScore(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return String(val ?? '');
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

const UI_TEXT = {
  title: {
    en: 'Vedic Marriage Guidance (Vivaha & D9 Navamsa Dossier)',
    ta: 'வேத ஜோதிட திருமண வழிகாட்டுதல் (D1 & D9 நவாம்ச ஆய்வு)',
    hi: 'वैदिक विवाह मार्गदर्शन (विवाह एवं D9 नवांश विश्लेषण)',
    kn: 'ವೈದಿಕ ವಿವಾಹ ಮಾರ್ಗದರ್ಶನ (D1 ಮತ್ತು D9 ನವಾಂಶ)',
    te: 'వైదిక వివాహ మార్గదర్శనం (D1 & D9 నవాంశ)',
    bn: 'বৈদিক বিবাহ নির্দেশিকা (D1 ও D9 নবাংশ)',
  },
  subtitle: {
    en: 'Marriage Timing, Love vs. Arranged, Spouse Profile, Doshas & Personalized Pariharam',
    ta: 'திருமண காலம், காதல்/நிச்சயம், வாழ்க்கைத் துணை விவரம், தோஷங்கள் & பரிகாரங்கள்',
    hi: 'विवाह समय, प्रेम/अरेंज्ड विवाह, जीवनसाथी विवरण, दोष एवं उपाय',
    kn: 'ವಿವಾಹ ಸಮಯ, ಪ್ರೇಮ/ನಿಶ್ಚಿತ, ಸಂಗಾತಿ ವಿವರ, ದೋಷಗಳು ಮತ್ತು ಪರಿಹಾರ',
    te: 'వివాహ సమయం, ప్రేమ/పెద్దలు కుదిర్చిన, జీవిత భాగస్వామి & పరిహారాలు',
    bn: 'বিবাহের সময়, প্রেম/পারিবারিক, জীবনসঙ্গী বিবরণ, দোষ ও প্রতিকার',
  },
  emptyPrompt: {
    en: 'Enter client birth details above and click "Calculate & View Horoscope" to generate the complete Marriage Guidance & D9 Navamsa dossier.',
    ta: 'மேலே உள்ள படிவத்தில் பிறந்த விவரங்களை உள்ளிட்டு "ஜாதகம் கணிக்க & பார்க்க" என்பதைக் கிளிக் செய்யவும்.',
    hi: 'संपूर्ण विवाह मार्गदर्शन रिपोर्ट के लिए ऊपर जन्म विवरण दर्ज करें और गणना करें।',
    kn: 'ಸಂಪೂರ್ಣ ವಿವಾಹ ಮಾರ್ಗದರ್ಶನ ವರದಿಗಾಗಿ ಮೇಲೆ ಜನ್ಮ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.',
    te: 'పూర్తి వివాహ మార్గదర్శన నివేదిక కోసం పైన జన్మ వివరాలు నమోదు చేయండి.',
    bn: 'সম্পূর্ণ বিবাহ নির্দেশিকা রিপোর্টের জন্য উপরে জন্ম বিবরণ দিন।',
  },
  printBtn: {
    en: 'Print / Save Marriage A4 PDF',
    ta: 'A4 திருமண அறிக்கை அச்சு / PDF',
    hi: 'A4 विवाह रिपोर्ट प्रिंट / PDF',
    kn: 'A4 ವಿವಾಹ ವರದಿ ಪ್ರಿಂಟ್ / PDF',
    te: 'A4 వివాహ నివేదిక ప్రింట్ / PDF',
    bn: 'A4 বিবাহ রিপোর্ট প্রিন্ট / PDF',
  },
  whatsappBtn: {
    en: 'WhatsApp Summary',
    ta: 'வாட்ஸ்அப் பகிர்வு',
    hi: 'व्हाट्सएप शेयर',
    kn: 'ವಾಟ್ಸಾಪ್ ಹಂಚಿಕೆ',
    te: 'వాట్సాప్ షేర్',
    bn: 'হোয়াটসঅ্যাপ শেয়ার',
  },
  sec1: {
    en: '1. Marriage Readiness & Overall Verdict',
    ta: '1. திருமண யோக மதிப்பீடு & சுருக்கம்',
    hi: '1. विवाह योग मूल्यांकन',
    kn: '1. ವಿವಾಹ ಯೋಗ ಮೌಲ್ಯಮಾಪನ',
    te: '1. వివాహ యోగ అంచనా',
    bn: '1. বিবাহ যোগ মূল্যায়ন',
  },
  sec2: {
    en: '2. D1 Rasi & D9 Navamsa (Marriage Strength Charts)',
    ta: '2. D1 ராசி & D9 நவாம்ச கட்டங்கள் (திருமண பலம்)',
    hi: '2. D1 राशि एवं D9 नवांश कुंडली',
    kn: '2. D1 ರಾಶಿ ಮತ್ತು D9 ನವಾಂಶ ಚಕ್ರ',
    te: '2. D1 రాశి & D9 నవాంశ చక్రాలు',
    bn: '2. D1 রাশি ও D9 নবাংশ ছক',
  },
  sec3: {
    en: '3. Love vs. Arranged Marriage Indicator',
    ta: '3. காதல் / நிச்சயிக்கப்பட்ட திருமண ஆய்வு',
    hi: '3. प्रेम विवाह बनाम अरेंज्ड मैरिज विश्लेषण',
    kn: '3. ಪ್ರೇಮ ವಿವಾಹ vs ನಿಶ್ಚಿತ ವಿವಾಹ',
    te: '3. ప్రేమ వివాహం vs పెద్దలు కుదిర్చిన వివాహం',
    bn: '3. প্রেম বিবাহ বনাম পারিবারিক বিবাহ',
  },
  sec4: {
    en: '4. Marriage Timing & Golden Windows (Dasha–Bhukti + Double Transit)',
    ta: '4. திருமண கால நிர்ணயம் & பொற்காலங்கள் (தசா-புக்தி + குரு/சனி கோச்சாரம்)',
    hi: '4. विवाह के शुभ समय एवं दशा-गोचर काल',
    kn: '4. ವಿವಾಹದ ಶುಭ ಕಾಲಗಳು (ದಶಾ-ಭುಕ್ತಿ + ಗುರು/ಶನಿ ಗೋಚಾರ)',
    te: '4. వివాహ శుభ సమయాలు (దశా-భుక్తి + గురు/శని గోచారం)',
    bn: '4. বিবাহের শুভ সময় (দশা-ভুক্তি + গোচর)',
  },
  sec5: {
    en: '5. Future Spouse Profile, Jaimini Darakaraka & Favorable Direction',
    ta: '5. வாழ்க்கைத் துணைவர் விவரம், தாரகாரகன் & சாதக திசை',
    hi: '5. भावी जीवनसाथी का स्वरूप, दारकारक एवं शुभ दिशा',
    kn: '5. ಭಾವಿ ಸಂಗಾತಿಯ ವಿವರ, ದಾರಕಾರಕ ಮತ್ತು ಶುಭ ದಿಕ್ಕು',
    te: '5. జీవిత భాగస్వామి వివరాలు, దారకారకుడు & శుభ దిశ',
    bn: '5. ভবিষ্যৎ জীবনসঙ্গীর বিবরণ, দারকারক ও শুভ দিক',
  },
  sec6: {
    en: '6. Matching Partner Blueprint (Best Nakshatras, Rasis & Pre-Marriage Checklist)',
    ta: '6. பொருத்தமான வரன் நட்சத்திரங்கள், ராசிகள் & சரிபார்ப்புப் பட்டியல்',
    hi: '6. उपयुक्त जीवनसाथी नक्षत्र, राशि एवं विवाह मिलान मार्गदर्शिका',
    kn: '6. ಸೂಕ್ತ ಸಂಗಾತಿ ನಕ್ಷತ್ರಗಳು, ರಾಶಿಗಳು ಮತ್ತು ಪರಿಶೀಲನಾ ಪಟ್ಟಿ',
    te: '6. తగిన భాగస్వామి నక్షత్రాలు, రాశులు & వివాహ సూచనలు',
    bn: '6. উপযুক্ত জীবনসঙ্গীর নক্ষত্র, রাশি ও বিবাহ নির্দেশিকা',
  },
  sec7: {
    en: '7. Doshas, Delay Factors & Positive Vivaha Yogas',
    ta: '7. தோஷங்கள், தாமத காரணிகள் & சுப திருமண யோகங்கள்',
    hi: '7. दोष, विलंब कारण एवं शुभ विवाह योग',
    kn: '7. ದೋಷಗಳು, ವಿಳಂಬ ಕಾರಣಗಳು ಮತ್ತು ಶುಭ ಯೋಗಗಳು',
    te: '7. దోషాలు, ఆలస్య కారణాలు & శుభ వివాహ యోగాలు',
    bn: '7. দোষ, বিলম্বের কারণ ও শুভ বিবাহ যোগ',
  },
  sec8: {
    en: '8. Six Marriage Houses Strength & Marital Harmony',
    ta: '8. ஆறு திருமண பாவங்களின் பலம் & இல்லற ஒற்றுமை',
    hi: '8. विवाह के छह प्रमुख भाव एवं दांपत्य सुख',
    kn: '8. ವಿವಾಹದ ಆರು ಪ್ರಮುಖ ಭಾವಗಳು ಮತ್ತು ದಾಂಪತ್ಯ ಸೌಖ್ಯ',
    te: '8. వివాహ ఆరు ముఖ్య భావాలు & దాంపత్య సౌఖ్యం',
    bn: '8. বিবাহের ছয়টি ভাব ও দাম্পত্য সুখ',
  },
  sec9: {
    en: '9. Personalized Remedies & Pariharam',
    ta: '9. தனிப்பட்ட பரிகாரங்கள் & ஆலோசனை',
    hi: '9. व्यक्तिगत उपाय एवं परिहार',
    kn: '9. ವೈಯಕ್ತಿಕ ಪರಿಹಾರಗಳು ಮತ್ತು ಸಲಹೆ',
    te: '9. వ్యక్తిగత పరిహారాలు & సూచనలు',
    bn: '9. ব্যক্তিগত প্রতিকার ও পরামর্শ',
  },
};

function t(key, lang) {
  return UI_TEXT[key]?.[lang] || UI_TEXT[key]?.en || key;
}

function MiniMarriageChart({ title, subtitle, boxes, highlightRasis = [], isTa, chartStyle = 'south' }) {
  const { lang } = useLang() || {};
  const isKn = !isTa && lang === 'kn';
  const shortMap = isTa ? SHORT_PLANET_TA : isKn ? SHORT_PLANET_KN : SHORT_PLANET_EN;

  if (chartStyle === 'north') {
    const northPlanets = [];
    let ascRasi = 0;
    (boxes || []).forEach((b) => {
      (b.occupants || []).forEach((o) => {
        const pid = typeof o === 'string' ? o : o.id;
        if (pid === 'lagna') {
          ascRasi = b.rasi;
        } else if (pid && pid !== 'mandi') {
          northPlanets.push({
            id: pid,
            rasi: b.rasi,
            short: shortMap[pid] || pid.slice(0, 3),
          });
        }
      });
    });
    return (
      <div className="bg-white dark:bg-[#1A1512] border border-rose-200/80 dark:border-rose-800/40 rounded-xl p-2.5">
        <div className="text-center mb-1.5">
          <div className="text-[11px] font-black text-rose-900 dark:text-rose-200">{title}</div>
          {subtitle && <div className="text-[9.5px] text-slate-500 dark:text-stone-400">{subtitle}</div>}
        </div>
        <div className="max-w-[215px] mx-auto">
          <NorthIndianChartGrid
            ascRasi={ascRasi}
            planets={northPlanets}
            lang={isTa ? 'ta' : isKn ? 'kn' : 'en'}
            centerTitle={title}
            compact
          />
        </div>
      </div>
    );
  }

  const byRasi = {};
  (boxes || []).forEach((b) => {
    byRasi[b.rasi] = b.occupants || [];
  });

  return (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-[#1A1512] border border-rose-200/80 dark:border-rose-800/40 rounded-xl p-2.5 print:p-1.5">
      <div className="text-center mb-1.5 print:mb-1">
        <div className="text-[11px] font-black text-rose-900 dark:text-rose-200">{title}</div>
        {subtitle && <div className="text-[9.5px] text-slate-500 dark:text-stone-400">{subtitle}</div>}
      </div>
      <div className="mg-chart-grid grid grid-cols-4 auto-rows-[minmax(54px,1fr)] gap-0 border-2 border-rose-700/70 dark:border-rose-600/60 bg-amber-50/40 dark:bg-stone-900/50 rounded-md w-full max-w-[238px] print:max-w-[212px] mx-auto">
        {Array.from({ length: 16 }).map((_, idx) => {
          const row = Math.floor(idx / 4);
          const col = idx % 4;
          const isCenter = (row === 1 || row === 2) && (col === 1 || col === 2);
          if (isCenter) {
            if (row === 1 && col === 1) {
              return (
                <div
                  key="center"
                  className="mg-chart-center col-span-2 row-span-2 flex flex-col items-center justify-center p-1 text-center bg-gradient-to-br from-rose-50/90 to-amber-50/80 dark:from-rose-950/40 dark:to-stone-900/70 border border-rose-200/70 dark:border-rose-900/40"
                >
                  <Heart className="w-4 h-4 text-rose-600 dark:text-rose-400 mb-0.5" />
                  <span className="text-[10px] font-black text-rose-900 dark:text-rose-200 leading-tight">{title}</span>
                  <span className="text-[8.5px] text-slate-500 dark:text-stone-400 mt-0.5">{isTa ? '7-ம் வீடு சிறப்பம்சம்' : isKn ? '7ನೇ ಮನೆ ಹೈಲೈಟ್' : '7H Highlighted'}</span>
                </div>
              );
            }
            return null;
          }
          const cell = SOUTH_CELLS.find((c) => c.row === row && c.col === col);
          if (!cell) return <div key={idx} />;
          const occs = byRasi[cell.rasi] || [];
          const isHighlight = highlightRasis.includes(cell.rasi);
          return (
            <div
              key={idx}
              className={`mg-chart-cell border border-rose-300/60 dark:border-rose-900/50 p-1 print:p-[2px] flex flex-col justify-start gap-0.5 min-h-[54px] print:min-h-[51px] min-w-0 ${
                isHighlight ? 'mg-chart-7h bg-rose-100/80 dark:bg-rose-900/40 ring-1 ring-inset ring-rose-400' : 'bg-white/90 dark:bg-stone-950/40'
              }`}
            >
              <span data-no-translate="true" className="text-[7.5px] print:text-[7px] font-bold text-slate-400 dark:text-stone-500 leading-tight truncate">
                {isTa ? SHORT_RASI_TA[cell.rasi] : isKn ? SHORT_RASI_KN[cell.rasi] : SHORT_RASI_EN[cell.rasi]}
              </span>
              <div className="flex flex-wrap gap-x-1 gap-y-[1px] leading-[1.15]">
                {occs.map((o, oi) => {
                  const pid = typeof o === 'string' ? o : o.id;
                  if (!pid || pid === 'mandi') return null;
                  const isAsc = pid === 'lagna';
                  return (
                    <span
                      key={oi}
                      className={`text-[8px] print:text-[7.5px] font-extrabold rounded leading-[1.15] ${
                        isAsc
                          ? 'bg-rose-700 text-white px-0.5'
                          : pid === 'venus' || pid === 'jupiter'
                          ? 'text-amber-800 dark:text-amber-300'
                          : 'text-slate-800 dark:text-stone-200'
                      }`}
                    >
                      {shortMap[pid] || pid.slice(0, 3)}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function MarriageGuidanceView({ horoscope, birthData, lang = 'en' }) {
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const letterhead = useMemo(() => getInitialLetterhead(user, isTa), [user, isTa]);
  const [chartStyle, setChartStyle] = useState(() => birthData?.chartStyle || 'south');
  const [showBiodataModal, setShowBiodataModal] = useState(false);
  const [isCalculated, setIsCalculated] = useState(false);

  useEffect(() => {
    const onCalc = (ev) => setIsCalculated(Boolean(ev?.detail?.ready));
    window.addEventListener('astrojit:guidance-calculated', onCalc);
    return () => window.removeEventListener('astrojit:guidance-calculated', onCalc);
  }, []);

  useEffect(() => {
    if (birthData?.chartStyle) setChartStyle(birthData.chartStyle);
  }, [birthData?.chartStyle]);

  const analysis = useMemo(
    () => calculateMarriageGuidance(horoscope, birthData),
    [horoscope, birthData]
  );

  const hasMandatoryBirthDetails =
    Boolean(String(birthData?.name || '').trim()) &&
    Boolean(String(birthData?.dob || '').trim()) &&
    Boolean((birthData?.dobTime || birthData?.tob || birthData?.time || birthData?.birthTime || birthData?.timeState?.hour || '').toString().trim()) &&
    Boolean((birthData?.city || birthData?.placeName || birthData?.place || birthData?.birthPlace || birthData?.pob || '').toString().trim());

  if (!isCalculated || !hasMandatoryBirthDetails || !horoscope || !analysis) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-8 text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-700 to-amber-600 text-amber-50 flex items-center justify-center mx-auto shadow-sm">
          <HeartHandshake className="w-6 h-6" />
        </div>
        <h3 className="text-base font-black text-slate-900 dark:text-stone-100">{t('title', lang)}</h3>
        <p className="text-xs text-slate-500 dark:text-stone-400 max-w-lg mx-auto leading-relaxed">
          {isTa
            ? 'முழு பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த ஊரை கட்டாயம் உள்ளிட்டு, "திருமண வழிகாட்டல் கணிக்க" பொத்தானைக் கிளிக் செய்த பின்னரே முடிவுகள் காண்பிக்கப்படும்.'
            : 'Enter mandatory Full Name, Date of Birth, Birth Time, and Birth City / Place above, then click "Calculate Marriage Guidance" to generate the complete Marriage Guidance & Biodata dossier.'}
        </p>
      </div>
    );
  }

  const nativeName = birthData?.name || horoscope?.summary?.name || (isTa ? 'வாடிக்கையாளர்' : 'Client');
  const d1Boxes = horoscope.charts?.D1 || [];

  const handlePrint = () => {
    const safeName = String(nativeName).replace(/\s+/g, '_');
    printElementById('printable-marriage-guidance', `${safeName}_Marriage_Guidance_D9_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '12mm 10mm',
      printType: 'marriageGuidance',
    });
  };

  const handleWhatsAppShare = () => {
    const peak = analysis.peakWindow;
    const peakText = peak
      ? `${getPlanetLabel(peak.mdId, lang)}–${getPlanetLabel(peak.bId, lang)} (${peak.startDate} – ${peak.endDate})`
      : '—';
    const dir1 = getDirectionLabel(analysis.dir1Rasi, lang);
    const dir2 = getDirectionLabel(analysis.dir2Rasi, lang);
    const topStars = (analysis.partnerBlueprint?.uttamaNakshatras || [])
      .slice(0, 6)
      .map((s) => `${getNakshatraLabel(s.nakIdx, lang)} (${formatPoruthamScore(s.score)}/10)`)
      .join(', ');
    const msg = isTa
      ? `✨ *ஆஸ்ட்ரோஜித் திருமண வழிகாட்டுதல் (சுத்த திருக்கணிதம்)* ✨\n\n` +
        `👤 *பெயர்:* ${nativeName}\n` +
        `🌟 *லக்னம் / ராசி:* ${getRasiLabel(analysis.lagnaRasi, 'ta')} / ${getRasiLabel(analysis.moonRasi, 'ta')}\n` +
        `💍 *திருமண யோக மதிப்பெண்:* ${analysis.marriageScore}% (${analysis.timingTagTa})\n` +
        `❤️ *திருமண வகை:* ${analysis.marriageTypeTa} (காதல் ${analysis.lovePct}% | நிச்சயம் ${analysis.arrangedPct}%)\n` +
        `📅 *சிறந்த திருமணக் காலம்:* ${peakText}\n` +
        `⭐ *உத்தம பொருத்த நட்சத்திரங்கள்:* ${topStars || '—'}\n` +
        `🧭 *சாதக திசை:* ${dir1}${dir2 !== dir1 ? ` / ${dir2}` : ''}\n` +
        `🕉️ *முக்கிய பரிகாரம்:* ${analysis.remedies[0]?.titleTa || ''}\n\n` +
        `🌐 https://astrojit.co.in/`
      : `✨ *Astrojit Vedic Marriage Guidance (Suddha Thirukanitha)* ✨\n\n` +
        `👤 *Name:* ${nativeName}\n` +
        `🌟 *Lagna / Rasi:* ${getRasiLabel(analysis.lagnaRasi, lang)} / ${getRasiLabel(analysis.moonRasi, lang)}\n` +
        `💍 *Marriage Readiness Score:* ${analysis.marriageScore}% (${analysis.timingTagEn})\n` +
        `❤️ *Marriage Style:* ${analysis.marriageTypeEn} (Love ${analysis.lovePct}% | Arranged ${analysis.arrangedPct}%)\n` +
        `📅 *Top Marriage Window:* ${peakText}\n` +
        `⭐ *Best Matching Partner Nakshatras:* ${topStars || '—'}\n` +
        `🧭 *Favorable Spouse Direction:* ${dir1}${dir2 !== dir1 ? ` / ${dir2}` : ''}\n` +
        `🕉️ *Key Remedy:* ${analysis.remedies[0]?.titleEn || ''}\n\n` +
        `🌐 https://astrojit.co.in/`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-700 to-[#7A1A22] text-amber-100 flex items-center justify-center shadow-xs">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">{t('title', lang)}</h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {nativeName} • {t('subtitle', lang)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setChartStyle('south')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'south' ? 'bg-rose-700 text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {isTa ? 'தென்னிந்தியா' : 'South Indian'}
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('north')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'north' ? 'bg-rose-700 text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {isTa ? 'வடஇந்தியா' : 'North Indian'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowBiodataModal(true)}
            className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isTa ? 'திருமண பயோடேட்டா அச்சு' : 'Marriage Biodata Print'}</span>
          </button>
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{t('whatsappBtn', lang)}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-rose-700 to-[#7A1A22] hover:from-rose-800 hover:to-[#5C1017] text-amber-100 text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('printBtn', lang)}</span>
          </button>
        </div>
      </div>

      {/* Printable Marriage Guidance Dossier */}
      <div id="printable-marriage-guidance" className="space-y-4 print:space-y-2.5 text-xs">
        <GuidancePrintStyle printId="printable-marriage-guidance" isTa={isTa} />
        {/* Print-safe CSS: prevents mid-card splits while allowing multi-row sections to flow without half-page blank gaps */}
        <style>{`
          @media print {
            #printable-marriage-guidance .mg-avoid-split {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            #printable-marriage-guidance .mg-allow-split,
            #printable-marriage-guidance .rounded-2xl.mg-allow-split {
              break-inside: auto !important;
              page-break-inside: auto !important;
            }
            #printable-marriage-guidance .mg-sec-head {
              break-after: avoid !important;
              page-break-after: avoid !important;
            }
            #printable-marriage-guidance .mg-print-grid-2 {
              display: grid !important;
              grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
              gap: 8px !important;
            }
            #printable-marriage-guidance .mg-print-grid-3 {
              display: grid !important;
              grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
              gap: 7px !important;
            }
            #printable-marriage-guidance .mg-print-grid-4 {
              display: grid !important;
              grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
              gap: 6px !important;
            }
            #printable-marriage-guidance .mg-print-dual {
              display: grid !important;
              grid-template-columns: 1.55fr 1fr !important;
              gap: 9px !important;
            }
            #printable-marriage-guidance .mg-s1-row {
              flex-wrap: nowrap !important;
              align-items: center !important;
              gap: 8px !important;
            }
          }
        `}</style>
        <GuidancePrintHeader
          birthData={birthData}
          horoscope={horoscope}
          user={user}
          isTa={isTa}
          titleEn="VEDIC MARRIAGE GUIDANCE & D9 NAVAMSA REPORT"
          titleTa="வேத ஜோதிட திருமண வழிகாட்டுதல் அறிக்கை (D9 நவாம்சம்)"
        />

        {/* SECTION 1: Marriage Readiness & Overall Verdict */}
        <div className="mg-avoid-split bg-gradient-to-br from-rose-950 via-[#5B1325] to-[#1A1330] text-white rounded-2xl p-4 sm:p-5 print:p-3 border border-amber-400/40 shadow-sm">
          <div className="mg-s1-row flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                <span>{t('sec1', lang)}</span>
              </div>
              <h4 className="text-base sm:text-lg print:text-sm font-black text-amber-100 leading-snug">
                {nativeName} — {isTa ? analysis.timingTagTa : analysis.timingTagEn}
              </h4>
              <p className="text-[11px] print:text-[10px] text-rose-100/85">
                {isTa
                  ? `லக்னம்: ${getRasiLabel(analysis.lagnaRasi, 'ta')} • 7-ம் வீடு: ${getRasiLabel(analysis.h7.rasiIdx, 'ta')} (${getPlanetLabel(analysis.h7.lordId, 'ta')}) • களத்திர காரகன்: ${getPlanetLabel(analysis.karakaId, 'ta')}`
                  : `Lagna: ${getRasiLabel(analysis.lagnaRasi, lang)} • 7th House: ${getRasiLabel(analysis.h7.rasiIdx, lang)} (Lord: ${getPlanetLabel(analysis.h7.lordId, lang)}) • Kalathra Karaka: ${getPlanetLabel(analysis.karakaId, lang)}`}
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="bg-white/10 backdrop-blur-xs border border-amber-300/40 rounded-2xl px-4 py-2.5 print:px-3 print:py-1.5 text-center shrink-0">
                <div className="text-2xl print:text-xl font-black text-amber-300 leading-none">{analysis.marriageScore}%</div>
                <div className="text-[9.5px] font-bold text-rose-100 mt-1 whitespace-nowrap">{isTa ? 'திருமண பலம்' : 'Marriage Index'}</div>
              </div>
              <div className="bg-white/10 backdrop-blur-xs border border-rose-300/30 rounded-2xl px-3.5 py-2.5 print:px-3 print:py-1.5 text-center shrink-0">
                <div className="text-xl print:text-lg font-black text-rose-200 leading-none">{analysis.d9Strength}%</div>
                <div className="text-[9.5px] font-bold text-rose-100 mt-1 whitespace-nowrap">{isTa ? 'D9 நவாம்சம்' : 'D9 Strength'}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 mg-print-grid-4 gap-2 mt-4 print:mt-3">
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
              <div className="text-[9.5px] text-rose-200 uppercase font-bold">{isTa ? '7-ம் அதிபதி நிலை' : '7th Lord Placement'}</div>
              <div className="text-xs font-black text-white mt-0.5">
                {getPlanetLabel(analysis.h7.lordId, lang)} ({analysis.h7.lordHouse}H)
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
              <div className="text-[9.5px] text-rose-200 uppercase font-bold">{isTa ? 'D9 நவாம்ச 7-ம் வீடு' : 'D9 7th Sign & Lord'}</div>
              <div className="text-xs font-black text-white mt-0.5">
                {getRasiLabel(analysis.d9SeventhRasi, lang)} ({getPlanetLabel(analysis.d9SeventhLord, lang)})
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
              <div className="text-[9.5px] text-rose-200 uppercase font-bold">{isTa ? 'ஜைமினி தாரகாரகன்' : 'Jaimini Darakaraka'}</div>
              <div className="text-xs font-black text-amber-200 mt-0.5">
                {analysis.darakaraka ? `${getPlanetLabel(analysis.darakaraka.id, lang)} (${analysis.darakaraka.degInSign.toFixed(1)}°)` : '—'}
              </div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/10">
              <div className="text-[9.5px] text-rose-200 uppercase font-bold">{isTa ? 'சாதக திசை' : 'Spouse Direction'}</div>
              <div className="text-xs font-black text-emerald-200 mt-0.5">
                {getDirectionLabel(analysis.dir1Rasi, lang)}
                {analysis.dir2Rasi !== analysis.dir1Rasi ? ` / ${getDirectionLabel(analysis.dir2Rasi, lang)}` : ''}
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2 & 4: D1 + D9 Dual Charts + Love vs Arranged */}
        <div className="mg-avoid-split grid grid-cols-1 lg:grid-cols-3 mg-print-dual gap-4">
          <div className="lg:col-span-2 bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-4 print:p-3 space-y-3">
            <div className="flex items-center gap-2 mg-sec-head">
              <Star className="w-4 h-4 text-rose-700 dark:text-rose-400" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec2', lang)}</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 mg-print-grid-2 gap-3">
              <MiniMarriageChart
                title={isTa ? 'D1 ராசி கட்டம்' : 'D1 Rasi Chart'}
                subtitle={isTa ? `7-ம் வீடு: ${getRasiLabel(analysis.h7.rasiIdx, 'ta')} (${analysis.h7.bindus} பரல்கள்)` : `7th House: ${getRasiLabel(analysis.h7.rasiIdx, lang)} (${analysis.h7.bindus} Bindus)`}
                boxes={d1Boxes}
                highlightRasis={[analysis.h7.rasiIdx]}
                isTa={isTa}
                chartStyle={chartStyle}
              />
              <MiniMarriageChart
                title={isTa ? 'D9 நவாம்ச கட்டம்' : 'D9 Navamsa Chart'}
                subtitle={isTa ? `D9 7-ம் வீடு: ${getRasiLabel(analysis.d9SeventhRasi, 'ta')} (${getPlanetLabel(analysis.d9SeventhLord, 'ta')})` : `D9 7th: ${getRasiLabel(analysis.d9SeventhRasi, lang)} (${getPlanetLabel(analysis.d9SeventhLord, lang)})`}
                boxes={analysis.d9Boxes}
                highlightRasis={[analysis.d9SeventhRasi]}
                isTa={isTa}
                chartStyle={chartStyle}
              />
            </div>
          </div>

          {/* SECTION 3: Love vs. Arranged Marriage Indicator */}
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-600" />
                <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec3', lang)}</h4>
              </div>
              <div className="p-3 rounded-xl bg-rose-50/80 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/40">
                <div className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300">
                  {isTa ? 'முதன்மை போக்கு' : 'Primary Tendency'}
                </div>
                <div className="text-sm font-black text-rose-950 dark:text-rose-100 mt-0.5">
                  {isTa ? analysis.marriageTypeTa : analysis.marriageTypeEn}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div>
                  <div className="flex justify-between text-[11px] font-bold mb-1">
                    <span className="text-rose-700 dark:text-rose-300">{isTa ? 'காதல் திருமண யோகம்' : 'Love / Self-Choice'}</span>
                    <span className="font-black text-slate-800 dark:text-stone-200">{analysis.lovePct}%</span>
                  </div>
                  <div className="guidance-bar-track h-2.5 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div className="guidance-bar-fill guidance-bar-love h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-600" style={{ width: `${analysis.lovePct}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold mb-1">
                    <span className="text-amber-700 dark:text-amber-300">{isTa ? 'நிச்சயிக்கப்பட்ட திருமணம்' : 'Arranged / Family-Guided'}</span>
                    <span className="font-black text-slate-800 dark:text-stone-200">{analysis.arrangedPct}%</span>
                  </div>
                  <div className="guidance-bar-track h-2.5 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                    <div className="guidance-bar-fill guidance-bar-arranged h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-600" style={{ width: `${analysis.arrangedPct}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {(() => {
              const extraSigs = ['venus', 'jupiter', 'rahu'].filter(
                (id) => id !== analysis.h5.lordId && id !== analysis.h7.lordId
              );
              const extraEn = extraSigs.map((id) => getPlanetLabel(id, lang));
              const extraTa = extraSigs.map((id) => getPlanetLabel(id, 'ta'));
              const joinWithAmp = (arr) =>
                arr.length <= 1 ? arr.join('') : `${arr.slice(0, -1).join(', ')} & ${arr[arr.length - 1]}`;
              return (
                <div className="text-[11px] text-slate-600 dark:text-stone-300 bg-stone-50 dark:bg-stone-900/60 rounded-xl p-2.5 border border-stone-200/70 dark:border-stone-800">
                  {isTa
                    ? `5-ம் (காதல்) அதிபதி ${getPlanetLabel(analysis.h5.lordId, 'ta')}, 7-ம் (திருமணம்) அதிபதி ${getPlanetLabel(analysis.h7.lordId, 'ta')}${extraTa.length ? `, ${joinWithAmp(extraTa)}` : ''} இணைப்புகளின் அடிப்படையில் கணிக்கப்பட்டது.`
                    : `Evaluated via 5th (Romance) Lord ${getPlanetLabel(analysis.h5.lordId, lang)}, 7th (Marriage) Lord ${getPlanetLabel(analysis.h7.lordId, lang)}${extraEn.length ? `, ${joinWithAmp(extraEn)}` : ''} linkages.`}
                </div>
              );
            })()}
          </div>
        </div>

        {/* SECTION 4: Marriage Timing & Golden Windows */}
        <div className="mg-allow-split bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mg-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec4', lang)}</h4>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-200">
              {isTa ? 'விம்சோத்தரி தசா-புக்தி + குரு/சனி கோச்சாரம்' : 'Vimshottari Dasha–Bhukti + Jupiter/Saturn Transit'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 mg-print-grid-3 gap-2.5">
            {analysis.timingWindows.map((w, idx) => (
              <div
                key={idx}
                className={`mg-avoid-split rounded-xl p-3 print:p-2 border transition-colors ${
                  w.doubleTransit
                    ? 'bg-gradient-to-br from-amber-50 to-rose-50 dark:from-amber-950/30 dark:to-rose-950/30 border-amber-400 dark:border-amber-600/60'
                    : w.isPeak
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/50'
                    : 'bg-stone-50/70 dark:bg-stone-900/50 border-stone-200 dark:border-stone-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="font-black text-slate-900 dark:text-stone-100 text-xs">
                    {getPlanetLabel(w.mdId, lang)} – {getPlanetLabel(w.bId, lang)}
                  </div>
                  {w.doubleTransit ? (
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-white shrink-0">
                      {isTa ? 'தங்க காலம்' : 'Golden'}
                    </span>
                  ) : w.isPeak ? (
                    <span className="text-[9.5px] font-black px-2 py-0.5 rounded-full bg-emerald-600 text-white shrink-0">
                      {isTa ? 'உச்ச காலம்' : 'Peak'}
                    </span>
                  ) : w.isOngoingToday ? (
                    <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-indigo-600 text-white shrink-0">
                      {isTa ? 'தற்போது' : 'Active'}
                    </span>
                  ) : w.hasTransitAlignment ? (
                    <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 shrink-0">
                      {isTa ? 'கோச்சார பலம்' : 'Transit Aid'}
                    </span>
                  ) : null}
                </div>
                <div className="text-[11px] font-bold text-rose-800 dark:text-rose-300 mt-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0" />
                  <span>{w.startDate} – {w.endDate}</span>
                </div>
                {typeof w.jupSign === 'number' && typeof w.satSign === 'number' && (
                  <div className="text-[9.5px] font-semibold text-slate-500 dark:text-stone-400 mt-0.5">
                    {isTa
                      ? `கோச்சாரம்: குரு (${SHORT_RASI_TA[w.jupSign]}) • சனி (${SHORT_RASI_TA[w.satSign]})`
                      : `Transit: Jup (${SHORT_RASI_EN[w.jupSign]}) • Sat (${SHORT_RASI_EN[w.satSign]})`}
                  </div>
                )}
                <p className="text-[10.5px] text-slate-600 dark:text-stone-300 mt-1.5 leading-relaxed">
                  {isTa ? w.reasonTa : w.reasonEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 5: Future Spouse Profile, Jaimini Darakaraka & Direction */}
        <div className="mg-allow-split bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mg-sec-head flex items-center gap-2">
            <Users className="w-4 h-4 text-rose-700 dark:text-rose-400" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec5', lang)}</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 mg-print-grid-3 gap-3">
            <div className="mg-avoid-split p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-900/40 space-y-1">
              <div className="text-[10px] font-black uppercase text-rose-800 dark:text-rose-300">
                {isTa ? 'குணம் & ஆளுமை' : 'Temperament & Personality'}
              </div>
              <div className="text-[11px] font-bold text-slate-800 dark:text-stone-100">
                {isTa ? `முதன்மை கிரகம்: ${getPlanetLabel(analysis.primarySpousePlanetId, 'ta')}` : `Primary Significator: ${getPlanetLabel(analysis.primarySpousePlanetId, lang)}`}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-stone-300 leading-relaxed">
                {isTa ? analysis.spouseProfile.traitsTa : analysis.spouseProfile.traitsEn}
              </p>
            </div>

            <div className="mg-avoid-split p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 space-y-1">
              <div className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">
                {isTa ? 'துணைவர் தொழில் & பின்னணி' : 'Likely Profession & Background'}
              </div>
              <p className="text-[11px] text-slate-700 dark:text-stone-200 leading-relaxed mt-1">
                {isTa ? analysis.spouseProfile.careerTa : analysis.spouseProfile.careerEn}
              </p>
              <p className="text-[10.5px] text-amber-900 dark:text-amber-200 font-semibold pt-1">
                {isTa ? analysis.spouseProfile.adviceTa : analysis.spouseProfile.adviceEn}
              </p>
            </div>

            <div className="mg-avoid-split p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/40 space-y-1.5">
              <div className="text-[10px] font-black uppercase text-indigo-800 dark:text-indigo-300 flex items-center gap-1">
                <Compass className="w-3.5 h-3.5" />
                <span>{isTa ? 'சாதக திசை & தொலைவு' : 'Favorable Direction & Distance'}</span>
              </div>
              <div className="text-sm font-black text-indigo-950 dark:text-indigo-100">
                {getDirectionLabel(analysis.dir1Rasi, lang)}
                {analysis.dir2Rasi !== analysis.dir1Rasi ? ` / ${getDirectionLabel(analysis.dir2Rasi, lang)}` : ''}
              </div>
              <p className="text-[11px] text-slate-600 dark:text-stone-300 leading-relaxed">
                {analysis.isDistantSpouse
                  ? (isTa
                      ? 'பிறந்த ஊரிலிருந்து தொலைதூர நகரம், வெளிமாநிலம் அல்லது வெளிநாட்டுத் தொடர்புள்ள வரன் அமைய அதிக வாய்ப்புள்ளது.'
                      : 'Strong indication of spouse from a different city, distant region, or with foreign/global settlement links.')
                  : (isTa
                      ? 'பிறந்த ஊர் அல்லது அருகிலுள்ள மாவட்டங்கள் மற்றும் அறிமுகமான குடும்ப வட்டத்திலிருந்து வரன் அமைய வாய்ப்புள்ளது.'
                      : 'Strong indication of spouse from your home region, nearby districts, or within a familiar family/social circle.')}
              </p>
            </div>
          </div>

          {/* Jaimini Darakaraka & Kalathra Karaka Synthesis */}
          {(analysis.darakaraka || analysis.karakaInfo) && (
            <div className="grid grid-cols-1 md:grid-cols-2 mg-print-grid-2 gap-2.5 pt-0.5">
              {analysis.darakaraka && (
                <div className="mg-avoid-split p-2.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-black uppercase text-rose-800 dark:text-rose-300">
                      {isTa ? 'ஜைமினி தாரகாரகன் (ஆன்ம துணை அறிகுறி)' : 'Jaimini Darakaraka (Soul-Partner Indicator)'}
                    </span>
                    <span className="text-[10px] font-black text-slate-800 dark:text-stone-200">
                      {getPlanetLabel(analysis.darakaraka.id, lang)} • {analysis.darakaraka.degInSign.toFixed(1)}°
                      {typeof analysis.darakaraka.rasiIdx === 'number'
                        ? ` • ${getRasiLabel(analysis.darakaraka.rasiIdx, lang)} (${analysis.darakaraka.house}H)`
                        : ''}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 dark:text-stone-300 leading-relaxed">
                    {isTa ? analysis.darakaraka.profile?.traitsTa : analysis.darakaraka.profile?.traitsEn}
                  </p>
                </div>
              )}

              {analysis.karakaInfo && (
                <div className="mg-avoid-split p-2.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">
                      {isTa ? 'களத்திர காரகன் (திருமண பாக்கியம்)' : 'Kalathra Karaka (Marital Significator)'}
                    </span>
                    <span className="text-[10px] font-black text-slate-800 dark:text-stone-200">
                      {getPlanetLabel(analysis.karakaInfo.id, lang)}
                      {typeof analysis.karakaInfo.rasiIdx === 'number'
                        ? ` • ${getRasiLabel(analysis.karakaInfo.rasiIdx, lang)} (${analysis.karakaInfo.house}H)`
                        : ''}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-slate-600 dark:text-stone-300 leading-relaxed">
                    {isTa ? analysis.karakaInfo.profile?.traitsTa : analysis.karakaInfo.profile?.traitsEn}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* SECTION 6: Matching Partner Blueprint (Best Nakshatras, Rasis & Pre-Marriage Checklist) */}
        {analysis.partnerBlueprint && (
          <div className="mg-allow-split bg-white dark:bg-[#1E1815] border border-emerald-300/80 dark:border-emerald-800/40 rounded-2xl p-4 print:p-3 space-y-3">
            <div className="mg-sec-head flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HeartHandshake className="w-4 h-4 text-emerald-600" />
                <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec6', lang)}</h4>
              </div>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200">
                {isTa
                  ? `ஜன்ம நட்சத்திரம்: ${getNakshatraLabel(analysis.partnerBlueprint.nativeNakIdx, 'ta')} (${getRasiLabel(analysis.partnerBlueprint.nativeRasiIdx, 'ta')})`
                  : `Janma Star: ${getNakshatraLabel(analysis.partnerBlueprint.nativeNakIdx, lang)} (${getRasiLabel(analysis.partnerBlueprint.nativeRasiIdx, lang)})`}
              </span>
            </div>

            {/* Top Uttama & Madhyama Nakshatras */}
            <div className="grid grid-cols-1 md:grid-cols-2 mg-print-grid-2 gap-3">
              <div className="mg-avoid-split p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-800/40 space-y-2">
                <div className="text-[10.5px] font-black uppercase text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-1">
                  <span>{isTa ? 'உத்தம பொருத்த நட்சத்திரங்கள் (7.5–10/10)' : 'Uttama — Best Matching Nakshatras (7.5–10/10)'}</span>
                  <span className="text-[9.5px] font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                    {isTa ? 'ரஜ்ஜு & வேதை சுத்தம்' : 'Rajju & Vedhai Clear'}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.partnerBlueprint.uttamaNakshatras.length > 0 ? (
                    analysis.partnerBlueprint.uttamaNakshatras.map((st) => (
                      <span
                        key={st.nakIdx}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-stone-900 border border-emerald-300/80 dark:border-emerald-700/60 text-[10.5px] font-bold text-emerald-950 dark:text-emerald-200"
                      >
                        <span>{getNakshatraLabel(st.nakIdx, lang)}</span>
                        <span className="text-[9px] text-slate-500 dark:text-stone-400">({getRasiLabel(st.rasiIdx, lang)})</span>
                        <span className="text-[9px] font-black px-1 rounded bg-emerald-600 text-white">{formatPoruthamScore(st.score)}/10</span>
                      </span>
                    ))
                  ) : (
                    <span className="text-[11px] text-slate-500">{isTa ? 'மத்திம பட்டியலைப் பார்க்கவும்' : 'See Good / Acceptable stars list'}</span>
                  )}
                </div>
              </div>

              <div className="mg-avoid-split p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-800/40 space-y-2">
                <div className="text-[10.5px] font-black uppercase text-amber-800 dark:text-amber-300">
                  {isTa ? 'மத்திம / ஏற்புடைய நட்சத்திரங்கள் (5.5–7/10)' : 'Madhyama — Good / Acceptable Nakshatras (5.5–7/10)'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.partnerBlueprint.madhyamaNakshatras.slice(0, 10).map((st) => (
                    <span
                      key={st.nakIdx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-stone-900 border border-amber-300/80 dark:border-amber-700/60 text-[10.5px] font-bold text-amber-950 dark:text-amber-200"
                    >
                      <span>{getNakshatraLabel(st.nakIdx, lang)}</span>
                      <span className="text-[9px] font-black text-amber-700 dark:text-amber-300">{formatPoruthamScore(st.score)}/10</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Best Matching Rasis & Nakshatras to Avoid */}
            <div className="grid grid-cols-1 md:grid-cols-2 mg-print-grid-2 gap-3">
              <div className="mg-avoid-split p-3 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-800/40 space-y-1.5">
                <div className="text-[10.5px] font-black uppercase text-indigo-800 dark:text-indigo-300">
                  {isTa ? 'சிறந்த வரன் ராசிகள் (சந்திர ராசி)' : 'Best Matching Partner Rasis (Moon Sign)'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.partnerBlueprint.bestRasis.map((r) => (
                    <span
                      key={r.rasiIdx}
                      className="px-2.5 py-0.5 rounded-full bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-300/70 dark:border-indigo-700/50 text-[10.5px] font-black text-indigo-900 dark:text-indigo-200"
                    >
                      {getRasiLabel(r.rasiIdx, lang)}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mg-avoid-split p-3 rounded-xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/70 dark:border-rose-800/40 space-y-1.5">
                <div className="text-[10.5px] font-black uppercase text-rose-800 dark:text-rose-300">
                  {isTa ? 'தவிர்க்க வேண்டிய நட்சத்திரங்கள் (ரஜ்ஜு / வேதை)' : 'Nakshatras to Avoid (Rajju / Vedhai Conflict)'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.partnerBlueprint.avoidNakshatras.map((st) => (
                    <span
                      key={st.nakIdx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-stone-900 border border-rose-300/80 dark:border-rose-700/60 text-[10px] font-bold text-rose-900 dark:text-rose-200"
                    >
                      <span>{getNakshatraLabel(st.nakIdx, lang)}</span>
                      <span className="text-[8.5px] text-rose-600 dark:text-rose-400">
                        ({(isTa ? st.reasonsTa : st.reasonsEn).join(', ')})
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Pre-Marriage Matching Checklist */}
            <div className="grid grid-cols-1 md:grid-cols-3 mg-print-grid-3 gap-2.5">
              <div className="mg-avoid-split p-2.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
                <div className="text-[10px] font-black uppercase text-rose-800 dark:text-rose-300">
                  {isTa ? 'செவ்வாய் & ராகு-கேது பொருத்த விதி' : 'Chevvai & Rahu–Ketu Match Rule'}
                </div>
                <p className="text-[10.5px] text-slate-700 dark:text-stone-300 leading-relaxed">
                  {isTa ? analysis.partnerBlueprint.chevvaiMatchRuleTa : analysis.partnerBlueprint.chevvaiMatchRuleEn}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-stone-400 leading-relaxed">
                  {isTa ? analysis.partnerBlueprint.rahuKetuRuleTa : analysis.partnerBlueprint.rahuKetuRuleEn}
                </p>
              </div>

              <div className="mg-avoid-split p-2.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">
                  {isTa ? 'தசா சந்தி & வயது இடைவெளி' : 'Dasha Sandhi & Ideal Age Gap'}
                </div>
                <p className="text-[10.5px] font-bold text-slate-800 dark:text-stone-200">
                  {isTa ? 'சிறந்த வயது இடைவெளி:' : 'Ideal Age Gap:'} {isTa ? analysis.partnerBlueprint.idealAgeGapTa : analysis.partnerBlueprint.idealAgeGapEn}
                </p>
                <p className="text-[10px] text-slate-600 dark:text-stone-300 leading-relaxed">
                  {isTa ? analysis.partnerBlueprint.dashaSandhiCautionTa : analysis.partnerBlueprint.dashaSandhiCautionEn}
                </p>
              </div>

              <div className="mg-avoid-split p-2.5 rounded-xl bg-stone-50/90 dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 space-y-1">
                <div className="text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                  {isTa ? 'சுப திருமண மாதங்கள் & கிழமைகள்' : 'Auspicious Wedding Months & Days'}
                </div>
                <p className="text-[10.5px] text-slate-700 dark:text-stone-300 leading-relaxed">
                  {isTa ? analysis.partnerBlueprint.auspiciousMonthsTa : analysis.partnerBlueprint.auspiciousMonthsEn}
                </p>
                <p className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                  {isTa ? 'சுப கிழமைகள்:' : 'Lucky Days:'} {isTa ? analysis.partnerBlueprint.luckyDaysTa : analysis.partnerBlueprint.luckyDaysEn}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 7: Doshas, Delay Factors & Positive Yogas */}
        <div className="mg-allow-split grid grid-cols-1 lg:grid-cols-2 mg-print-grid-2 gap-4">
          <div className="mg-allow-split bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
            <div className="mg-sec-head flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '7. தோஷங்கள் & தாமத காரணிகள்' : '7. Doshas & Delay Factors Check'}
              </h4>
            </div>
            <div className="space-y-2">
              {analysis.doshas.map((d, idx) => (
                <div
                  key={idx}
                  className={`mg-avoid-split p-3 rounded-xl border ${
                    d.severity === 'clear'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/40'
                      : d.severity === 'mild'
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40'
                      : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/40'
                  }`}
                >
                  <div className="font-black text-xs text-slate-900 dark:text-stone-100">
                    {isTa ? d.titleTa : d.titleEn}
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-stone-300 mt-1 leading-relaxed">
                    {isTa ? d.descTa : d.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mg-allow-split bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-4 print:p-3 space-y-2.5">
            <div className="mg-sec-head flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? 'சுப திருமண யோகங்கள்' : 'Positive Vivaha & Harmony Yogas'}
              </h4>
            </div>
            <div className="space-y-2">
              {analysis.yogas.map((y, idx) => (
                <div
                  key={idx}
                  className="mg-avoid-split p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/40"
                >
                  <div className="font-black text-xs text-emerald-950 dark:text-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{isTa ? y.titleTa : y.titleEn}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-stone-300 mt-1 leading-relaxed">
                    {isTa ? y.descTa : y.descEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SECTION 8: Six Marriage Houses Strength */}
        <div className="mg-allow-split bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mg-sec-head flex items-center gap-2">
            <Home className="w-4 h-4 text-rose-700 dark:text-rose-400" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec8', lang)}</h4>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 mg-print-grid-3 gap-2.5">
            {analysis.houseAnalysis.map((ha) => (
              <div
                key={ha.h}
                className="mg-avoid-split p-3 print:p-2 rounded-xl bg-stone-50/80 dark:bg-stone-900/50 border border-stone-200/80 dark:border-stone-800 space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-rose-900 dark:text-rose-200 text-xs">
                    {isTa ? `${ha.h}-ம் வீடு` : `${formatOrdinal(ha.h)} House`} • {getRasiLabel(ha.rasiIdx, lang)}
                  </span>
                  <span className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-200">
                    {ha.strength}%
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-500 dark:text-stone-400">{isTa ? ha.roleTa : ha.roleEn}</div>
                <div className="flex items-center justify-between text-[10.5px] font-semibold text-slate-700 dark:text-stone-300 pt-0.5">
                  <span>
                    {isTa ? 'அதிபதி:' : 'Lord:'} {getPlanetLabel(ha.lordId, lang)} ({ha.lordHouse}H)
                  </span>
                  <span>SAV: {ha.bindus}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 9: Personalized Remedies & Pariharam */}
        <div className="mg-allow-split bg-gradient-to-br from-amber-50/80 to-rose-50/60 dark:from-[#231A15] dark:to-[#1E1519] border border-amber-300/70 dark:border-amber-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mg-sec-head flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-600" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">{t('sec9', lang)}</h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 mg-print-grid-2 gap-2.5">
            {analysis.remedies.map((r, idx) => (
              <div
                key={idx}
                className="mg-avoid-split p-3 print:p-2.5 rounded-xl bg-white/90 dark:bg-stone-950/50 border border-amber-200/80 dark:border-amber-900/40"
              >
                <div className="font-black text-xs text-amber-900 dark:text-amber-200">
                  {idx + 1}. {isTa ? r.titleTa : r.titleEn}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-stone-300 mt-1 leading-relaxed">
                  {isTa ? r.descTa : r.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
        <GuidancePrintFooter isTa={isTa} />
      </div>

      {/* Designer Marriage Biodata Print Out Modal */}
      <MarriageBiodataBuilderModal
        isOpen={showBiodataModal}
        onClose={() => setShowBiodataModal(false)}
        horoscope={horoscope}
        birthData={birthData}
        analysis={analysis}
        lang={lang}
        chartStyle={chartStyle}
      />
    </div>
  );
}
