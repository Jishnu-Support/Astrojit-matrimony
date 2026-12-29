import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import {
  Heart, ArrowRight, Sparkles, Edit3, ChevronLeft, ChevronRight, Printer, Layers
} from 'lucide-react';
import { API } from '@shared/api';
import { calculateThirukanithaHoroscope } from '@shared/utils/thirukanithaEngine';
import { printElementById } from '@shared/utils/printHelper';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import LocationHierarchyInput from '@shared/components/LocationHierarchyInput';
import ClientLookupBar from '../components/ClientLookupBar';
import { resolveCityCoords } from '../utils/resolveCityCoords';

// All 14 Real Marriage Match Making Section Cards + Exact Website A4 Print
const MatchmakingRequestA4Print = lazy(() => import('@shared/components/MatchmakingRequestA4Print'));
const TamilPoruthamCard = lazy(() => import('@shared/components/TamilPoruthamCard'));
const GujaDashaChart = lazy(() => import('@shared/components/GujaDashaChart'));
const RahuKetuChart = lazy(() => import('@shared/components/RahuKetuChart'));
const ShashtashtagamMatchCard = lazy(() => import('@shared/components/ShashtashtagamMatchCard'));
const ChandranMatchCard = lazy(() => import('@shared/components/ChandranMatchCard'));
const GuruMatchCard = lazy(() => import('@shared/components/GuruMatchCard'));
const DasaSandhiMatchCard = lazy(() => import('@shared/components/DasaSandhiMatchCard'));
const MatchingNakshatrasCard = lazy(() => import('@shared/components/MatchingNakshatrasCard'));
const PaavasamyamMatchCard = lazy(() => import('@shared/components/PaavasamyamMatchCard'));
const VainasigamMatchCard = lazy(() => import('@shared/components/VainasigamMatchCard'));
const PakshaMatchCard = lazy(() => import('@shared/components/PakshaMatchCard'));
const MarsVenusMatchCard = lazy(() => import('@shared/components/MarsVenusMatchCard'));
const PuthrasthanamChart = lazy(() => import('@shared/components/PuthrasthanamChart'));

const CardLoader = () => (
  <div className="py-10 text-center text-xs font-extrabold text-[#7A1A22] animate-pulse">
    Loading section...
  </div>
);

export default function MatchMakingSwipeFlow({ onOpenFullWebsiteModule, onRegisterNav }) {
  const { user } = useAuth();
  const { lang, tr } = useLang();

  const [step, setStep] = useState(1); // 1 = Groom, 2 = Bride, 3 = All 14 Sections + All + Print
  const [activePill, setActivePill] = useState('1');
  const pillRefs = useRef({});

  const [boy, setBoy] = useState({ name: '', dob: '', dobTime: '', city: '', state: '', country: 'India', lat: null, lon: null, utcOffset: 5.5 });
  const [girl, setGirl] = useState({ name: '', dob: '', dobTime: '', city: '', state: '', country: 'India', lat: null, lon: null, utcOffset: 5.5 });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sections = useMemo(() => [
    { id: '1', label: tr('1. 10 Poruthams', '1. 10 பொருத்தம்') },
    { id: '2', label: tr('2. Ashtakoota (36)', '2. அஷ்டகூடம் (36)') },
    { id: '3', label: tr('3. Chevvai / Guja', '3. செவ்வாய் தோஷம்') },
    { id: '4', label: tr('4. Rahu-Ketu Dosha', '4. ராகு-கேது தோஷம்') },
    { id: '5', label: tr('5. Shashtashtagam', '5. சஷ்டாஷ்டகம்') },
    { id: '6', label: tr('6. Chandran Match', '6. சந்திரன் பொருத்தம்') },
    { id: '7', label: tr('7. Guru Bala', '7. குரு பலம்') },
    { id: '8', label: tr('8. Dasa Sandhi', '8. தசா சந்தி') },
    { id: '9', label: tr('9. 27-Star Scan', '9. 27 நட்சத்திரம்') },
    { id: '10', label: tr('10. Paavasamyam', '10. பாவசாம்யம்') },
    { id: '11', label: tr('11. Vainasigam', '11. வைநாசிகம்') },
    { id: '12', label: tr('12. Paksha Match', '12. பக்ஷ பொருத்தம்') },
    { id: '13', label: tr('13. Mars-Venus', '13. செவ்வாய்-சுக்கிரன்') },
    { id: '14', label: tr('14. Puthrasthanam', '14. புத்திரஸ்தானம்') },
    { id: 'all', label: tr('All 14 Sections', 'அனைத்து 14 பிரிவுகள்') },
    { id: 'print', label: tr('Print A4', 'அச்சு A4') },
  ], [lang]);

  const activeIdx = Math.max(0, sections.findIndex((s) => s.id === activePill));

  useEffect(() => {
    const pill = pillRefs.current[activePill];
    if (pill?.scrollIntoView) {
      pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activePill]);

  useEffect(() => {
    onRegisterNav?.({
      stepTitle: step === 1
        ? tr('Step 1 of 3 • Groom Details', 'படி 1/3 • மணமகன் விவரம்')
        : step === 2
        ? tr('Step 2 of 3 • Bride Details', 'படி 2/3 • மணமகள் விவரம்')
        : `${boy.name} ❤ ${girl.name} • ${sections[activeIdx]?.label || ''}`,
      canStepBack: step > 1,
      onStepBack: step > 1 ? () => setStep((s) => Math.max(1, s - 1)) : null,
      rightDrawer: {
        title: tr('All 14 Match Sections', 'அனைத்து 14 பொருத்தப் பிரிவுகள்'),
        items: step === 3
          ? [
              ...sections.map((s) => ({
                id: s.id,
                label: s.label,
                active: activePill === s.id,
                onClick: () => {
                  setActivePill(s.id);
                },
              })),
              { id: 'edit-boy', label: tr('Edit Groom (Step 1)', 'மணமகன் மாற்று'), active: false, onClick: () => setStep(1) },
              { id: 'edit-girl', label: tr('Edit Bride (Step 2)', 'மணமகள் மாற்று'), active: false, onClick: () => setStep(2) },
            ]
          : [
              { id: 'step1', label: tr('Step 1: Groom Details', 'படி 1: மணமகன்'), active: step === 1, onClick: () => setStep(1) },
              { id: 'step2', label: tr('Step 2: Bride Details', 'படி 2: மணமகள்'), active: step === 2, onClick: () => setStep(2) },
            ],
        footerAction: {
          label: tr('Astrologer Review & Full View', 'ஜோதிடர் சரிபார்ப்பு & முழு பார்வை'),
          onClick: onOpenFullWebsiteModule,
        },
      },
    });
  }, [step, activePill, activeIdx, boy.name, girl.name, sections, lang]);

  // Ensure Tamil-only backend rule explanations never leak when English or another language is selected
  // (Must be declared BEFORE any conditional return to satisfy React Rules of Hooks!)
  const localizedReport = useMemo(() => {
    if (!report || lang === 'ta' || !report.tamilPoruthams?.poruthams) return report;
    const hasTamilScript = (str) => /[\u0B80-\u0BFF]/.test(String(str || ''));
    const statusRuleEn = (item) => {
      const name = item.name || 'This Porutham';
      if (item.status === 'Uttamam') {
        return `${name} is Uttamam (Auspicious) — classical Thirukanitha Panchangam rules confirm strong marital harmony and mutual support.`;
      }
      if (item.status === 'Madhyamam') {
        return `${name} is Madhyamam (Moderate) — acceptable match under classical Thirukanitha Panchangam rules with balanced planetary influence.`;
      }
      return `${name} does not match (Porunthathu) under strict Nakshatra/Rasi rules — consult a senior Vedic astrologer for holistic chart evaluation.`;
    };
    return {
      ...report,
      tamilPoruthams: {
        ...report.tamilPoruthams,
        poruthams: report.tamilPoruthams.poruthams.map((p) => ({
          ...p,
          rule: hasTamilScript(p.rule) ? statusRuleEn(p) : p.rule,
        })),
      },
    };
  }, [report, lang]);

  const handleCalculate = async (e) => {
    e.preventDefault();
    if (
      !boy.name?.trim() || !boy.dob?.trim() || !boy.dobTime?.trim() || !boy.city?.trim() ||
      !girl.name?.trim() || !girl.dob?.trim() || !girl.dobTime?.trim() || !girl.city?.trim()
    ) {
      setError(tr('Please enter Name, Date of Birth, Birth Time, and City / Town for both Groom and Bride.', 'மணமகன் மற்றும் மணமகள் பெயர், பிறந்த தேதி, பிறந்த நேரம், பிறந்த ஊரை உள்ளிடவும்.'));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const enrichPerson = (p) => {
        const cityName = (p.city || 'Chennai').trim();
        const hasCoords = Number.isFinite(Number(p.lat)) && Number(p.lat) !== 0 && Number.isFinite(Number(p.lon)) && Number(p.lon) !== 0;
        const geo = hasCoords
          ? { lat: Number(p.lat), lon: Number(p.lon), utcOffset: p.utcOffset ?? 5.5 }
          : resolveCityCoords(cityName);
        const t = p.dobTime || '12:00';
        // Compute exact Thirukanitha Nakshatra, Pada & Moon Sign from DOB/Time/Place (#8: never default to Aries/Ashwini!)
        let computed = {};
        try {
          const h = calculateThirukanithaHoroscope({
            name: p.name.trim(),
            dob: p.dob,
            dobTime: t,
            city: cityName,
            placeName: cityName,
            lat: geo.lat,
            lon: geo.lon,
            utcOffset: geo.utcOffset,
          });
          const nakEn = h?.summary?.nakshatraEn || '';
          const rasiEn = h?.summary?.moonSignEn || '';
          const lagnaEn = h?.summary?.lagnaEn || '';
          const padaNum = Number(h?.summary?.pada) || 1;
          if (nakEn) {
            computed = {
              star: nakEn,
              nakshatra: nakEn,
              starNakshatra: nakEn,
              pada: padaNum,
              padam: padaNum,
              rasi: rasiEn,
              rashi: rasiEn,
              moonSign: rasiEn,
              lagna: lagnaEn,
            };
          }
        } catch {}
        return {
          ...p,
          ...computed,
          name: p.name.trim(),
          dob: p.dob,
          dobTime: t,
          time: t,
          city: cityName,
          dobPlace: cityName,
          birthPlace: cityName,
          state: p.state || geo.state || '',
          country: p.country || geo.country || 'India',
          lat: geo.lat,
          lon: geo.lon,
          utcOffset: geo.utcOffset,
        };
      };
      const boyPayload = enrichPerson(boy);
      const girlPayload = enrichPerson(girl);
      setBoy(boyPayload);
      setGirl(girlPayload);
      const res = await API.calculateMatch(boyPayload, girlPayload);
      setReport(res);
      setStep(3);
      setActivePill('1');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) {
      setError(err?.message || tr('Could not compute compatibility.', 'பொருத்தம் கணிக்க முடியவில்லை.'));
    } finally {
      setLoading(false);
    }
  };

  if (step === 1 || step === 2) {
    const isBoy = step === 1;
    const person = isBoy ? boy : girl;
    const setPerson = isBoy ? setBoy : setGirl;

    return (
      <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
        <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm">
          <CelestialDayBackdrop sunLeftPct={isBoy ? 40 : 75} />
          <div className="relative z-10">
            <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              {isBoy ? tr('Step 1 of 3 • Groom', 'படி 1 / 3 • மணமகன்') : tr('Step 2 of 3 • Bride', 'படி 2 / 3 • மணமகள்')}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1.5">
              {isBoy ? tr('Enter Groom (Boy) Details', 'மணமகன் விவரங்களை உள்ளிடவும்') : tr('Enter Bride (Girl) Details', 'மணமகள் விவரங்களை உள்ளிடவும்')}
            </h2>
            <p className="text-[11px] font-semibold text-[#6B3A18] mt-0.5">
              {isBoy
                ? tr('Enter Groom birth details, then tap Next for Bride details.', 'முதலில் மணமகன் விவரங்களை உள்ளிட்டு அடுத்து மணமகள் விவரத்திற்குச் செல்லவும்.')
                : tr('Enter Bride birth details to view all 14 Marriage Match sections & Print A4.', 'அனைத்து 14 திருமணப் பொருத்தப் பிரிவுகளையும் காண மணமகள் விவரங்களை உள்ளிடவும்.')}
            </p>
          </div>
        </div>

        <ClientLookupBar
          label={isBoy ? tr('Client Lookup — Select Groom', 'மணமகன் தேடல் (Client ID / மொபைல்)') : tr('Client Lookup — Select Bride', 'மணமகள் தேடல் (Client ID / மொபைல்)')}
          onSelectClient={(c) => {
            setPerson({
              name: c.name,
              dob: c.dob,
              dobTime: c.dobTime,
              city: c.city,
              lat: c.lat,
              lon: c.lon,
            });
          }}
        />

        <form
          onSubmit={(e) => {
            if (isBoy) {
              e.preventDefault();
              if (!boy.name?.trim() || !boy.dob?.trim() || !boy.dobTime?.trim() || !boy.city?.trim()) {
                setError(tr('Please enter Groom Name, Date of Birth, Birth Time, and City / Town.', 'மணமகன் பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த ஊரை உள்ளிடவும்.'));
                return;
              }
              setError('');
              setStep(2);
            } else {
              handleCalculate(e);
            }
          }}
          className="app-card p-4 space-y-3.5"
        >
          <div>
            <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
              {isBoy ? tr('Groom Name', 'மணமகன் பெயர்') : tr('Bride Name', 'மணமகள் பெயர்')} <span className="text-red-600">*</span>
            </label>
            <input type="text" required value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-sm font-bold" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">{tr('Date of Birth', 'பிறந்த தேதி')} <span className="text-red-600">*</span></label>
              <input type="date" required value={person.dob} onChange={(e) => setPerson({ ...person, dob: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold" />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">{tr('Birth Time', 'பிறந்த நேரம்')} <span className="text-red-600">*</span></label>
              <input type="time" required value={person.dobTime} onChange={(e) => setPerson({ ...person, dobTime: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold" />
            </div>
          </div>
          <div>
            <LocationHierarchyInput
              labelCountry={tr('Country', 'நாடு')}
              labelState={tr('State / Province', 'மாநிலம்')}
              labelCity={tr('City / Town *', 'ஊர் / நகரம் *')}
              cityPlaceholder={tr('Enter birth city or town', 'பிறந்த ஊரை உள்ளிடவும்')}
              country={person.country || 'India'}
              setCountry={(val) => setPerson((p) => ({ ...p, country: val }))}
              state={person.state || ''}
              setState={(val) => setPerson((p) => ({ ...p, state: val }))}
              city={person.city}
              setCity={(val) => setPerson((p) => ({ ...p, city: val, lat: null, lon: null }))}
              required={false}
              onLocationChange={(loc) => {
                if (!loc) return;
                setPerson((p) => ({
                  ...p,
                  country: loc.country || p.country || 'India',
                  state: loc.state || p.state || '',
                  city: loc.city || p.city,
                  lat: loc.lat != null ? Number(loc.lat) : p.lat,
                  lon: loc.lon != null ? Number(loc.lon) : p.lon,
                  utcOffset: loc.utcOffset != null ? Number(loc.utcOffset) : p.utcOffset,
                }));
              }}
            />
          </div>
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">{error}</div>}
          <div className="flex gap-2">
            {!isBoy && (
              <button type="button" onClick={() => setStep(1)} className="px-4 py-3.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-extrabold text-stone-700 tap-scale">
                ← {tr('Back', 'பின்')}
              </button>
            )}
            <button type="submit" disabled={loading} className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] font-extrabold text-sm shadow-md flex items-center justify-center gap-2 tap-scale">
              {isBoy ? (<>{tr('Next: Bride Details', 'அடுத்து: மணமகள் விவரம்')} <ArrowRight className="w-4 h-4" /></>) : (<><Heart className="w-4 h-4 fill-[#F6E2B3]" /> {loading ? tr('Checking...', 'கணிக்கிறது...') : tr('Check All 14 Sections', '14 பிரிவுகளைப் பார்க்க')}</>)}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Render helper for any of the 14 Marriage Match Making sections
  const renderSectionCard = (id) => {
    if (!localizedReport) return null;
    switch (id) {
      case '1': return <TamilPoruthamCard matchReport={localizedReport} />;
      case '2': {
        const kootas = report.kootas || [];
        const obtainedSum = kootas.reduce((s, k) => s + Number(k.obtained ?? 0), 0);
        const totalSum = kootas.reduce((s, k) => s + Number(k.total ?? k.max ?? 0), 0) || 36;
        return (
          <div className="app-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-black text-[#7A1A22]">{tr('Ashtakoota (36 Gunas)', 'அஷ்டகூடம் (36 குணங்கள்)')}</h4>
              <span className="px-2.5 py-1 rounded-full bg-[#7A1A22] text-[#F6E2B3] text-xs font-black">
                {obtainedSum} / {totalSum}
              </span>
            </div>
            <div className="divide-y divide-[#F3ECE0] text-xs">
              {kootas.map((k, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-stone-900">{k.koota || k.name}</div>
                    <div className="text-[10px] text-stone-500">{k.description || k.desc}</div>
                  </div>
                  <span className="font-black text-[#7A1A22] shrink-0">
                    {k.obtained ?? 0} / {k.total ?? k.max ?? 0}
                  </span>
                </div>
              ))}
            </div>
          </div>
        );
      }
      case '3': return <GujaDashaChart matchReport={report} />;
      case '4': return <RahuKetuChart matchReport={report} />;
      case '5': return <ShashtashtagamMatchCard matchReport={report} />;
      case '6': return <ChandranMatchCard matchReport={report} />;
      case '7': return <GuruMatchCard matchReport={report} />;
      case '8': return <DasaSandhiMatchCard matchReport={report} />;
      case '9': return <MatchingNakshatrasCard matchReport={report} />;
      case '10': return <PaavasamyamMatchCard matchReport={report} />;
      case '11': return <VainasigamMatchCard matchReport={report} />;
      case '12': return <PakshaMatchCard matchReport={report} />;
      case '13': return <MarsVenusMatchCard matchReport={report} />;
      case '14': return <PuthrasthanamChart matchReport={report} />;
      default: return null;
    }
  };

  return (
    <div className="screen-enter">
      {/* Sticky Horizontal Scrolling Pill Bar for All 14 Sections + All + Print */}
      <div className="sticky top-[56px] z-30 bg-[#FDF8F0]/95 backdrop-blur-sm border-b border-[#EFE2C6] px-3 py-2 mobile-no-print">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {sections.map((sec) => {
            const active = activePill === sec.id;
            const isSpecial = sec.id === 'all' || sec.id === 'print';
            return (
              <button
                key={sec.id}
                ref={(el) => { pillRefs.current[sec.id] = el; }}
                type="button"
                onClick={() => setActivePill(sec.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-extrabold transition-all tap-scale flex items-center gap-1 ${
                  active
                    ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-xs'
                    : isSpecial
                    ? 'bg-[#FFF5DF] text-[#7A1A22] border border-[#E5C178]'
                    : 'bg-white text-stone-700 border border-[#EAE0CC]'
                }`}
              >
                {sec.id === 'all' && <Layers className="w-3 h-3" />}
                {sec.id === 'print' && <Printer className="w-3 h-3" />}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between mt-1.5 px-1 text-[10.5px] font-extrabold">
          <button
            type="button"
            disabled={activeIdx <= 0}
            onClick={() => setActivePill(sections[Math.max(0, activeIdx - 1)].id)}
            className="inline-flex items-center gap-0.5 text-[#7A1A22] disabled:opacity-30 tap-scale"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="max-w-[115px] truncate">{activeIdx > 0 ? sections[activeIdx - 1].label : tr('Prev', 'முன்')}</span>
          </button>

          <button
            type="button"
            onClick={() => setStep(1)}
            className="px-2 py-0.5 rounded-lg bg-white border border-[#E8CFA0] text-[#7A1A22] text-[10px] font-extrabold inline-flex items-center gap-1 tap-scale"
          >
            <Edit3 className="w-2.5 h-2.5" /> {boy.name} ❤ {girl.name}
          </button>

          <button
            type="button"
            disabled={activeIdx >= sections.length - 2}
            onClick={() => setActivePill(sections[Math.min(sections.length - 2, activeIdx + 1)].id)}
            className="inline-flex items-center gap-0.5 text-[#7A1A22] disabled:opacity-30 tap-scale"
          >
            <span className="max-w-[115px] truncate">{activeIdx < sections.length - 2 ? sections[activeIdx + 1].label : tr('Next', 'அடுத்து')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Rendered Section(s) */}
      <div className="px-2.5 py-3 space-y-4 mobile-module-surface">
        <Suspense fallback={<CardLoader />}>
          {activePill === 'print' ? (
            <div className="space-y-3">
              <div className="app-card-warm p-4 space-y-3 mobile-no-print">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#7A1A22]">
                    {tr('Exact Website A4 Matchmaking PDF', 'அசல் A4 திருமணப் பொருத்த PDF')}
                  </div>
                  <h4 className="text-sm font-black text-[#4A1419] mt-0.5">
                    {boy.name} ❤ {girl.name}
                  </h4>
                  <p className="text-[11px] text-stone-600">
                    {tr('Includes all 14 Vedic Matchmaking sections in A4 print layout.', 'அனைத்து 14 திருமணப் பொருத்த பிரிவுகளும் A4 வடிவில் அடங்கும்.')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => printElementById('astrojit-matchmaking-req-a4', `${boy.name}_${girl.name}_Matchmaking_A4`, { pageSize: 'A4 portrait', pageMargin: '5mm', printType: 'matchmaking', mode: 'download' })}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] text-sm font-black flex items-center justify-center gap-2 shadow-md tap-scale"
                >
                  <Printer className="w-4 h-4" />
                  {tr('Download / Print A4 Matchmaking PDF', 'A4 திருமணப் பொருத்த PDF பதிவிறக்கு')}
                </button>
              </div>
              {/* Off-screen exact A4 mount so mobile screen never clips horizontally */}
              <div style={{ position: 'fixed', left: '-9999px', top: 0, width: '900px', opacity: 0, pointerEvents: 'none' }}>
                <MatchmakingRequestA4Print
                  req={{
                    id: 'MOBILE-A4',
                    boy: {
                      ...boy,
                      dobPlace: boy.dobPlace || boy.city || '—',
                      dobTime: (() => {
                        const [hs, ms] = String(boy.dobTime || '12:00').split(':');
                        const h = parseInt(hs, 10);
                        return Number.isNaN(h) ? boy.dobTime : `${h % 12 || 12}:${String(ms || '00').padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
                      })(),
                    },
                    girl: {
                      ...girl,
                      dobPlace: girl.dobPlace || girl.city || '—',
                      dobTime: (() => {
                        const [hs, ms] = String(girl.dobTime || '12:00').split(':');
                        const h = parseInt(hs, 10);
                        return Number.isNaN(h) ? girl.dobTime : `${h % 12 || 12}:${String(ms || '00').padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
                      })(),
                    },
                    matchReport: localizedReport,
                    createdAt: new Date().toISOString(),
                  }}
                  user={user}
                  lang={lang}
                />
              </div>
            </div>
          ) : activePill === 'all' ? (
            ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'].map((secId) => (
              <div key={secId} className="space-y-1.5">
                <div className="px-2 text-[11px] font-black uppercase tracking-wider text-[#7A1A22]">
                  {sections.find((s) => s.id === secId)?.label}
                </div>
                {renderSectionCard(secId)}
              </div>
            ))
          ) : (
            renderSectionCard(activePill)
          )}
        </Suspense>
      </div>
    </div>
  );
}
