import React, { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import {
  Sparkles, Calendar, Clock, User, ArrowRight, Edit3,
  ChevronLeft, ChevronRight, Printer, Layers, Download,
  BookmarkPlus, CheckCircle2, Award, UserPlus
} from 'lucide-react';
import { calculateThirukanithaHoroscope } from '@shared/utils/thirukanithaEngine';
import { printElementById } from '@shared/utils/printHelper';
import { API } from '@shared/api';
import { useAuth } from '@shared/context/AuthContext';
import { useClientBirth } from '@shared/context/ClientBirthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import LocationHierarchyInput from '@shared/components/LocationHierarchyInput';
import LetterheadBrandingModal, { getInitialLetterhead } from '@shared/components/LetterheadBrandingModal';
import ClientLookupBar from '../components/ClientLookupBar';
import { resolveCityCoords } from '../utils/resolveCityCoords';

const ThirukanithaHoroscopeView = lazy(() => import('@shared/components/ThirukanithaHoroscopeView'));
const HoroscopeA4PatrikaPrint = lazy(() => import('@shared/components/HoroscopeA4PatrikaPrint'));
const HoroscopeMultiPagePrint = lazy(() => import('@shared/components/HoroscopeMultiPagePrint'));

const SectionLoader = () => (
  <div className="py-12 text-center text-xs font-extrabold text-[#7A1A22] animate-pulse">
    Loading Thirukanitha Horoscope engine...
  </div>
);

export default function HoroscopeSwipeFlow({ onRegisterNav }) {
  const { user, role, requestPlanUpgrade } = useAuth();
  const { selectClient: syncGlobalClientBirth } = useClientBirth();
  const { lang, tr } = useLang();

  const [step, setStep] = useState(1); // 1 = Birth Details, 2 = Scrolling Sections + All + Print
  const [activePill, setActivePill] = useState('1'); // '1'..'22' | 'all' | 'print'
  const [downloadingType, setDownloadingType] = useState(null); // null | '1pager' | 'multipager'
  const [printStatus, setPrintStatus] = useState(null); // { error: string, isQuota?: boolean } | null
  const [showLetterhead, setShowLetterhead] = useState(false);
  const [letterhead, setLetterhead] = useState(() => getInitialLetterhead(user, lang === 'ta'));
  const [saveProfileMsg, setSaveProfileMsg] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [formError, setFormError] = useState('');
  const [loadedFromSearch, setLoadedFromSearch] = useState(false);
  const [duplicateMatch, setDuplicateMatch] = useState(null);

  const pillRefs = useRef({});
  const containerRef = useRef(null);

  const blankForm = () => ({
    name: '',
    mobile: '',
    gender: 'Male',
    chartStyle: localStorage.getItem('astrojit_chart_style') || 'south',
    fatherName: '',
    motherName: '',
    nativePlace: '',
    dob: '',
    dobTime: '',
    city: '',
    state: '',
    country: 'India',
    lat: null,
    lon: null,
    utcOffset: 5.5,
  });

  // Only pre-fill own birth data for Client role; Astrologer & Admin start blank for each new client
  const isClientRole = role === 'client';
  const [form, setForm] = useState(() => {
    if (!isClientRole) return blankForm();
    const resolved = resolveCityCoords(user?.city || user?.birthPlace || '');
    return {
      ...blankForm(),
      name: user?.name || '',
      mobile: user?.mobile || '',
      gender: user?.gender || 'Male',
      fatherName: user?.fatherName || '',
      motherName: user?.motherName || '',
      nativePlace: user?.nativePlace || '',
      dob: user?.dob || '',
      dobTime: user?.dobTime || '',
      city: user?.city || user?.birthPlace || '',
      state: user?.state || resolved.state || '',
      country: user?.country || resolved.country || 'India',
      lat: user?.lat ? Number(user.lat) : resolved.lat,
      lon: user?.lon ? Number(user.lon) : resolved.lon,
      utcOffset: user?.utcOffset != null ? Number(user.utcOffset) : resolved.utcOffset,
    };
  });

  const [savedProfiles, setSavedProfiles] = useState([]);
  const [horoscope, setHoroscope] = useState(null);

  useEffect(() => {
    if (user) {
      API.getClientProfiles()
        .then((res) => setSavedProfiles(res?.profiles || res || []))
        .catch(() => {});
    }
  }, [user]);

  // Web-parity duplicate client detection when manually typing birth details (NOT shown when loaded from search)
  useEffect(() => {
    if (step !== 1 || loadedFromSearch || !(role === 'astrologer' || role === 'company')) {
      setDuplicateMatch(null);
      return;
    }
    const dobVal = (form.dob || '').trim();
    const timeVal = (form.dobTime || '').trim();
    const placeVal = (form.city || '').trim();
    if (!dobVal || !timeVal || placeVal.length < 2) {
      setDuplicateMatch(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await API.checkDuplicateClient({
          dob: dobVal,
          dobTime: timeVal,
          gender: form.gender || 'Male',
          dobPlace: placeVal,
        });
        if (!cancelled) {
          if (res?.exists && res?.client) {
            setDuplicateMatch(res);
          } else {
            setDuplicateMatch(null);
          }
        }
      } catch {
        if (!cancelled) setDuplicateMatch(null);
      }
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step, loadedFromSearch, role, form.dob, form.dobTime, form.gender, form.city]);

  const sections = useMemo(() => [
    { id: '1', label: tr('1. Birth Summary', '1. ஜனன விவரம்') },
    { id: '2', label: tr('2. Charts (D1–D60)', '2. வர்க்கச் சக்கரங்கள்') },
    { id: '3', label: tr('3. Planetary Positions', '3. கிரக நிலைகள்') },
    { id: '4', label: tr('4. Dasha & Antaras', '4. விம்சோத்தரி தசா புக்தி') },
    { id: '5', label: tr('5. Sripati Bhava', '5. ஸ்ரீபதி பாவம்') },
    { id: '6', label: tr('6. Shadbala & Bhava Bala', '6. ஷட்பலம் & பாவ பலம்') },
    { id: '7', label: tr('7. Dasavarga Strength', '7. தசவர்க்க பலம்') },
    { id: '8', label: tr('8. Ashtakavarga (337)', '8. அஷ்டகவர்க்கம் (337)') },
    { id: '9', label: tr('9. Gocharam (Transit)', '9. கோச்சாரப் பலன்கள்') },
    { id: '10', label: tr('10. Hora (Orai)', '10. ஹோரை கணிதம்') },
    { id: '11', label: tr('11. Upagrahas', '11. உபகிரகங்கள்') },
    { id: '12', label: tr('12. Special Lagnas', '12. சிறப்பு லக்னங்கள்') },
    { id: '13', label: tr('13. Relationships & Avastha', '13. கிரக நட்பு & அவஸ்தை') },
    { id: '14', label: tr('14. Aspect Angles', '14. பார்வை கோணங்கள்') },
    { id: '15', label: tr('15. Pancha Pakshi', '15. பஞ்ச பட்சி') },
    { id: '16', label: tr('16. 4 Roles & Tara Bala', '16. பாசகர்-வேதகர் & தாரா பலம்') },
    { id: '17', label: tr('17. Dignities & Aspects', '17. கிரக நிலை & பார்வை') },
    { id: '18', label: tr('18. Numerology', '18. எண் கணிதம்') },
    { id: '19', label: tr('19. Jathaga Yogas', '19. ஜாதக யோகங்கள்') },
    { id: '20', label: tr('20. Dasha Phalam', '20. தசா பலன்கள்') },
    { id: '21', label: tr('21. Varsha Palan', '21. வருஷ பலன்') },
    { id: '22', label: tr('22. Pariharam', '22. பரிகாரம்') },
    { id: 'all', label: tr('All Sections', 'அனைத்துப் பிரிவுகள்') },
    { id: 'print', label: tr('Download PDF / Print', 'PDF பதிவிறக்கு') },
  ], [lang]);

  const activeIdx = Math.max(0, sections.findIndex((s) => s.id === activePill));

  const computeAndAdvance = (input) => {
    if (!input.name?.trim() || !input.dob?.trim() || !input.dobTime?.trim() || !input.city?.trim()) {
      setFormError(tr('Please enter Full Name, Date of Birth, Birth Time, and City / Town.', 'முழு பெயர், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த ஊரை உள்ளிடவும்.'));
      return;
    }
    setFormError('');
    try {
      const cityName = (input.city || 'Chennai').trim();
      const hasCoords = Number.isFinite(Number(input.lat)) && Number(input.lat) !== 0 && Number.isFinite(Number(input.lon)) && Number(input.lon) !== 0;
      const geo = hasCoords
        ? { lat: Number(input.lat), lon: Number(input.lon), utcOffset: input.utcOffset ?? 5.5 }
        : resolveCityCoords(cityName);

      const normalizedInput = {
        ...input,
        name: input.name.trim(),
        gender: input.gender || 'Male',
        fatherName: input.fatherName || '',
        motherName: input.motherName || '',
        nativePlace: input.nativePlace || '',
        chartStyle: input.chartStyle || 'south',
        dob: input.dob,
        dobTime: input.dobTime || '12:00',
        country: input.country || geo.country || 'India',
        state: input.state || geo.state || '',
        city: cityName,
        placeName: cityName,
        lat: geo.lat,
        lon: geo.lon,
        utcOffset: geo.utcOffset,
      };

      try { localStorage.setItem('astrojit_chart_style', normalizedInput.chartStyle); } catch {}
      setForm(normalizedInput);
      // Sync global ClientBirthContext so ThirukanithaHoroscopeView & Sripati Bhava match website 100% (#55-#59)
      if (typeof syncGlobalClientBirth === 'function') {
        syncGlobalClientBirth(normalizedInput);
      }

      const result = calculateThirukanithaHoroscope(normalizedInput);
      setHoroscope(result);
      setStep(2);
      setActivePill('1');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (err) {
      console.error('Horoscope error:', err);
      setFormError(err?.message || tr('Could not calculate horoscope. Please check birth details.', 'ஜாதகம் கணிக்க முடியவில்லை.'));
    }
  };

  // Direct Save or Update Client Profile from Step 1
  const handleSaveOrUpdateClient = async () => {
    if (!form.name.trim()) return;
    setSavingProfile(true);
    setSaveProfileMsg('');
    try {
      if (role === 'astrologer' || role === 'company') {
        let existingId = null;
        if (form.mobile && form.mobile.replace(/\D/g, '').length >= 10) {
          const dup = await API.checkDuplicateClient({ name: form.name, mobile: form.mobile, dob: form.dob }).catch(() => null);
          existingId = dup?.existingClient?.id || dup?.existingClient?._id || null;
        }
        if (existingId) {
          await API.updateClientByAstrologer(existingId, { ...form, time: form.dobTime, birthPlace: form.city });
          setSaveProfileMsg(tr('Existing client updated!', 'வாடிக்கையாளர் புதுப்பிக்கப்பட்டார்!'));
        } else if (form.mobile && form.mobile.replace(/\D/g, '').length >= 10) {
          await API.registerClientByAstrologer({ ...form, time: form.dobTime, birthPlace: form.city });
          setSaveProfileMsg(tr('New client added!', 'புதிய வாடிக்கையாளர் சேர்க்கப்பட்டார்!'));
        } else {
          await API.saveClientProfile({ ...form, time: form.dobTime });
          setSaveProfileMsg(tr('Profile saved!', 'சுயவிவரம் சேமிக்கப்பட்டது!'));
        }
      } else {
        await API.saveClientProfile({ ...form, time: form.dobTime });
        setSaveProfileMsg(tr('Profile saved!', 'சுயவிவரம் சேமிக்கப்பட்டது!'));
      }
      const res = await API.getClientProfiles().catch(() => null);
      if (res) setSavedProfiles(res.profiles || res || []);
    } catch (err) {
      setSaveProfileMsg(err?.message || tr('Save failed', 'சேமிப்பு தோல்வி'));
    } finally {
      setSavingProfile(false);
      setTimeout(() => setSaveProfileMsg(''), 2800);
    }
  };

  // Download-Only Offscreen PDF Print Trigger (NO screen preview clutter!)
  const triggerDirectPdfDownload = (type) => {
    setPrintStatus(null);
    setDownloadingType(type);
    const safeName = (form.name || 'Horoscope').replace(/[^a-zA-Z0-9_-]/g, '_');
    const targetId = type === '1pager' ? 'astrojit-horoscope-1page' : 'astrojit-horoscope-multipage';
    const docTitle = type === '1pager' ? `${safeName}_Jathagam_1Page_A4` : `${safeName}_HalfA4_Booklet`;
    const opts = type === '1pager'
      ? { pageSize: 'A4 portrait', pageMargin: '4mm 5mm', printType: 'horoscopeOnePage', mode: 'download' }
      : { pageSize: 'A4 portrait', pageMargin: '5mm 5mm 5mm 15mm', printType: 'horoscopeMultiPage', mode: 'download' };

    // Poll briefly until offscreen lazy component renders the exact print DOM element
    let attempts = 0;
    const poll = setInterval(() => {
      attempts += 1;
      const el = document.getElementById(targetId);
      if (el) {
        clearInterval(poll);
        printElementById(targetId, docTitle, opts)
          .then((res) => {
            if (res && res.ok === false) {
              setPrintStatus({ error: res.error, isQuota: res.isQuota });
            }
          })
          .catch((err) => {
            setPrintStatus({ error: err?.message || tr('Could not open PDF print dialog.', 'PDF அச்சு திறக்க முடியவில்லை.') });
          })
          .finally(() => {
            setTimeout(() => setDownloadingType(null), 1500);
          });
      } else if (attempts >= 40) {
        clearInterval(poll);
        setDownloadingType(null);
        setPrintStatus({ error: tr('PDF layout took too long to prepare. Please tap again.', 'PDF தயாரிப்பு தாமதமானது. மீண்டும் முயற்சிக்கவும்.') });
      }
    }, 200);
  };

  useEffect(() => {
    const pill = pillRefs.current[activePill];
    if (pill?.scrollIntoView) {
      pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    if (step !== 2 || activePill === 'print') return;
    const timer = setTimeout(() => {
      const root = containerRef.current;
      if (!root) return;
      if (activePill === 'all') {
        const buttons = Array.from(root.querySelectorAll('button'));
        const expandBtn = buttons.find((b) => /Expand All|அனைத்தும் விரி/i.test(b.textContent || ''));
        if (expandBtn) expandBtn.click();
      } else {
        const secEl = root.querySelector(`#horoscope-section-${activePill}`);
        if (secEl && secEl.children.length <= 1) {
          const headerBtn = secEl.querySelector('button');
          if (headerBtn) headerBtn.click();
        }
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [step, activePill]);

  useEffect(() => {
    onRegisterNav?.({
      stepTitle: step === 1
        ? tr('Step 1 of 2 • Birth Details', 'படி 1/2 • பிறப்பு விவரம்')
        : `${form.name} • ${sections[activeIdx]?.label || ''}`,
      canStepBack: step === 2,
      onStepBack: step === 2 ? () => setStep(1) : null,
      rightDrawer: {
        title: tr('All Horoscope Sections', 'அனைத்து ஜாதகப் பிரிவுகள்'),
        items: step === 2
          ? [
              ...sections.map((s) => ({
                id: s.id,
                label: s.label,
                active: activePill === s.id,
                onClick: () => setActivePill(s.id),
              })),
              { id: 'edit-birth', label: tr('Edit Birth Details (Step 1)', 'பிறப்பு விவரம் மாற்று'), active: false, onClick: () => setStep(1) },
            ]
          : [
              { id: 'compute', label: tr('Generate Horoscope', 'ஜாதகம் கணிக்கவும்'), active: false, onClick: () => computeAndAdvance(form) },
            ],
        footerAction: step === 2
          ? { label: tr('Download 1-Page / Booklet PDF', 'PDF பதிவிறக்கு'), onClick: () => setActivePill('print') }
          : null,
      },
    });
  }, [step, activePill, activeIdx, form.name, sections, lang]);

  // STEP 1: GUIDED BIRTH DETAILS INPUT WITH WORLDWIDE LOCATION & CLIENT LOOKUP
  if (step === 1) {
    return (
      <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
        <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] shadow-sm p-4">
          <CelestialDayBackdrop sunLeftPct={72} />
          <div className="relative z-10">
            <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              {tr('Step 1 of 2', 'படி 1 / 2')}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1.5">
              {tr('Enter Birth Details', 'பிறப்பு விவரங்களை உள்ளிடவும்')}
            </h2>
            <p className="text-[11px] font-semibold text-[#6B3A18] mt-0.5">
              {tr('Search any saved client or pick any city worldwide for all 22 Thirukanitha sections & direct PDF download.', 'வாடிக்கையாளரைத் தேடவும் அல்லது உலகின் எந்த ஊரையும் தேர்வு செய்து முழு ஜாதகம் & PDF பெறவும்.')}
            </p>
          </div>
        </div>

        <ClientLookupBar
          onSelectClient={(c) => {
            setLoadedFromSearch(true);
            setDuplicateMatch(null);
            setForm((prev) => ({ ...prev, ...c }));
            computeAndAdvance({ ...form, ...c });
          }}
        />

        {savedProfiles.length > 0 && (
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 pb-1">
            {savedProfiles.map((p, idx) => (
              <button
                key={p.id || idx}
                type="button"
                onClick={() => {
                  const next = {
                    ...form,
                    name: p.name || 'Native',
                    mobile: p.mobile || '',
                    dob: p.dob || '1998-05-15',
                    dobTime: p.dobTime || p.time || '08:30',
                    city: p.city || 'Chennai',
                    state: p.state || 'Tamil Nadu',
                    country: p.country || 'India',
                    lat: Number(p.lat) || 13.0827,
                    lon: Number(p.lon) || 80.2707,
                    utcOffset: Number(p.utcOffset) || 5.5,
                  };
                  setLoadedFromSearch(true);
                  setDuplicateMatch(null);
                  setForm(next);
                  computeAndAdvance(next);
                }}
                className="shrink-0 bg-white border border-[#EFE2C6] rounded-2xl px-3 py-2 flex items-center gap-2 shadow-2xs tap-scale"
              >
                <div className="w-7 h-7 rounded-lg bg-[#7A1A22]/10 text-[#7A1A22] flex items-center justify-center font-extrabold text-xs">
                  {(p.name || 'N').charAt(0).toUpperCase()}
                </div>
                <div className="text-left">
                  <div className="text-xs font-extrabold text-stone-900">{p.name}</div>
                  <div className="text-[10px] text-stone-500">{p.dob} • {p.city || 'India'}</div>
                </div>
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            computeAndAdvance(form);
          }}
          className="app-card p-4 space-y-3.5"
        >
          {/* New Profile Reset Header (#54) */}
          <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#EFE2C6]">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#7A1A22]">
              {tr('Birth Details Intake', 'பிறப்பு விவரங்கள்')}
            </span>
            <button
              type="button"
              onClick={() => {
                setLoadedFromSearch(false);
                setDuplicateMatch(null);
                setForm(blankForm());
                setHoroscope(null);
                setFormError('');
                setSaveProfileMsg('');
              }}
              className="px-2.5 py-1 rounded-lg bg-[#FFF5DF] border border-[#E5C178] text-[#7A1A22] text-[10.5px] font-extrabold flex items-center gap-1 tap-scale"
            >
              <UserPlus className="w-3 h-3" />
              {tr('New Profile', 'புதிய சுயவிவரம்')}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Full Name *', 'முழு பெயர் *')}
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={tr('Enter full name', 'முழு பெயரை உள்ளிடவும்')}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
                {tr('Mobile (Optional)', 'மொபைல் (விருப்பம்)')}
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                placeholder={tr('Enter mobile number', 'மொபைல் எண்ணை உள்ளிடவும்')}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                <Calendar className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Date of Birth', 'பிறந்த தேதி')} <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                required
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                <Clock className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Birth Time', 'பிறந்த நேரம்')} <span className="text-red-600">*</span>
              </label>
              <input
                type="time"
                required
                value={form.dobTime}
                onChange={(e) => setForm({ ...form, dobTime: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              />
            </div>
          </div>

          {/* Gender & Chart Format / System (#50, #51) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
                {tr('Gender', 'பாலினம்')}
              </label>
              <select
                value={form.gender || 'Male'}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              >
                <option value="Male">{tr('Male', 'ஆண்')}</option>
                <option value="Female">{tr('Female', 'பெண்')}</option>
                <option value="Other">{tr('Other', 'மற்றவை')}</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
                {tr('Chart Format / System', 'கட்ட அமைப்பு')}
              </label>
              <select
                value={form.chartStyle || 'south'}
                onChange={(e) => setForm({ ...form, chartStyle: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              >
                <option value="south">{tr('South Indian', 'தென்னிந்திய முறை')}</option>
                <option value="north">{tr('North Indian', 'வட இந்திய முறை')}</option>
              </select>
            </div>
          </div>

          {/* Father's Name, Mother's Name & Native Place (Optional — #50, #51) */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
                {tr("Father's Name (Optional)", 'தந்தை பெயர் (விருப்பம்)')}
              </label>
              <input
                type="text"
                value={form.fatherName || ''}
                onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                placeholder={tr("Enter father's name", 'தந்தை பெயரை உள்ளிடவும்')}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
                {tr("Mother's Name (Optional)", 'தாய் பெயர் (விருப்பம்)')}
              </label>
              <input
                type="text"
                value={form.motherName || ''}
                onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                placeholder={tr("Enter mother's name", 'தாய் பெயரை உள்ளிடவும்')}
                className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
              {tr('Native Place / Town (Optional)', 'பூர்வீக ஊர் (விருப்பம்)')}
            </label>
            <input
              type="text"
              value={form.nativePlace || ''}
              onChange={(e) => setForm({ ...form, nativePlace: e.target.value })}
              placeholder={tr('Enter native place or town', 'பூர்வீக ஊரை உள்ளிடவும்')}
              className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900 focus:outline-none focus:border-[#7A1A22]"
            />
          </div>

          {/* Worldwide Country -> State -> City Picker (optional indicators matching website — #52) */}
          <div className="horoscope-optional-location">
            <LocationHierarchyInput
              labelCountry={tr('Country', 'நாடு')}
              labelState={tr('State / Province', 'மாநிலம்')}
              labelCity={tr('City / Town *', 'ஊர் / நகரம் *')}
              cityPlaceholder={tr('Enter birth city or town', 'பிறந்த ஊரை உள்ளிடவும்')}
              country={form.country}
              setCountry={(val) => setForm((p) => ({ ...p, country: val }))}
              state={form.state}
              setState={(val) => setForm((p) => ({ ...p, state: val }))}
              city={form.city}
              setCity={(val) => setForm((p) => ({ ...p, city: val, lat: null, lon: null }))}
              required={false}
              onLocationChange={(loc) => {
                if (!loc) return;
                setForm((p) => ({
                  ...p,
                  country: loc.country || p.country,
                  state: loc.state || p.state,
                  city: loc.city || p.city,
                  lat: loc.lat != null ? Number(loc.lat) : p.lat,
                  lon: loc.lon != null ? Number(loc.lon) : p.lon,
                  utcOffset: loc.utcOffset != null ? Number(loc.utcOffset) : p.utcOffset,
                }));
              }}
            />
          </div>

          {duplicateMatch && !loadedFromSearch && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-400 text-xs space-y-1">
              <div className="font-black text-amber-900">
                {tr(
                  `Client Already Registered: ${duplicateMatch.client?.name || ''} ${duplicateMatch.client?.clientCode ? `(${duplicateMatch.client.clientCode})` : ''}`,
                  `வாடிக்கையாளர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார்: ${duplicateMatch.client?.name || ''} ${duplicateMatch.client?.clientCode ? `(${duplicateMatch.client.clientCode})` : ''}`
                )}
              </div>
              <div className="text-[11px] font-semibold text-amber-800">
                {tr(
                  'This person is already registered — duplicate entry is restricted. Use Client Lookup above to open their existing record.',
                  'இந்த நபர் ஏற்கனவே பதிவு செய்யப்பட்டுள்ளார் — நகல் பதிவு அனுமதிக்கப்படாது. மேலே உள்ள தேடல் மூலம் அவரது பதிவைத் திறக்கவும்.'
                )}
              </div>
            </div>
          )}

          {formError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
              {formError}
            </div>
          )}

          {saveProfileMsg && (
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> {saveProfileMsg}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSaveOrUpdateClient}
              disabled={savingProfile || Boolean(duplicateMatch && !loadedFromSearch)}
              className="px-3.5 py-3.5 rounded-xl bg-[#FFF5DF] border border-[#E5C178] text-[#7A1A22] font-extrabold text-xs flex items-center gap-1.5 tap-scale shrink-0 disabled:opacity-50"
            >
              <BookmarkPlus className="w-4 h-4" />
              {savingProfile ? '...' : tr('Save / Update', 'சேமி')}
            </button>
            <button
              type="submit"
              className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] font-extrabold text-sm shadow-md flex items-center justify-center gap-2 tap-scale"
            >
              <Sparkles className="w-4 h-4" />
              {tr('Generate Horoscope', 'ஜாதகம் கணிக்கவும்')}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    );
  }

  // STEP 2: HORIZONTAL SCROLLING PILL BAR + DOWNLOAD-ONLY PRINT HUB
  return (
    <div className="screen-enter">
      {/* Sticky Horizontal Scrolling Section Pill Bar */}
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
                {sec.id === 'print' && <Download className="w-3 h-3" />}
                <span>{sec.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between mt-1.5 px-1 text-[10.5px] font-extrabold gap-2">
          <button
            type="button"
            onClick={() => {
              if (activeIdx <= 0) setStep(1);
              else setActivePill(sections[activeIdx - 1].id);
            }}
            className="inline-flex items-center gap-0.5 text-[#7A1A22] tap-scale touch-manipulation min-w-0"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {activeIdx > 0 ? sections[activeIdx - 1].label : tr('Birth Details', 'பிறப்பு விவரம்')}
            </span>
          </button>

          <button
            type="button"
            disabled={activeIdx >= sections.length - 1}
            onClick={() => setActivePill(sections[Math.min(sections.length - 1, activeIdx + 1)].id)}
            className="inline-flex items-center gap-0.5 text-[#7A1A22] disabled:opacity-30 tap-scale touch-manipulation min-w-0"
          >
            <span className="truncate">{activeIdx < sections.length - 1 ? sections[activeIdx + 1].label : tr('Next', 'அடுத்து')}</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>

        {/* Clean Single-Line Action Row: Edit Client Details & Print PDF (#5, #6) */}
        <div className="flex items-center gap-2 mt-1.5">
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex-1 py-1.5 px-3 rounded-xl bg-white border border-[#E5C178] text-[#7A1A22] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-2xs tap-scale touch-manipulation"
          >
            <Edit3 className="w-3.5 h-3.5 shrink-0" /> {tr('Edit Client Details', 'விவரம் மாற்று')}
          </button>
          {activePill !== 'print' && (
            <button
              type="button"
              onClick={() => setActivePill('print')}
              className="flex-1 py-1.5 px-3 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-2xs tap-scale touch-manipulation"
            >
              <Download className="w-3.5 h-3.5 shrink-0" /> {tr('Download / Print PDF', 'PDF பதிவிறக்கு')}
            </button>
          )}
        </div>
      </div>

      {/* Section Content Body */}
      <div className="px-2.5 py-3 mobile-module-surface">
        {activePill === 'print' ? (
          <div className="space-y-3.5 px-1">
            {/* CLEAN DOWNLOAD-ONLY PRINT HUB (ZERO PREVIEW CLUTTER!) */}
            <div className="app-card-warm p-4 space-y-3">
              <div>
                <div className="text-[10px] font-black uppercase tracking-wider text-[#7A1A22]">
                  {tr('Direct PDF Download (Updated Website Format)', 'நேரடி PDF பதிவிறக்கம் (அசல் வடிவம்)')}
                </div>
                <h3 className="text-base font-black text-[#4A1419] mt-0.5">{form.name}</h3>
                <p className="text-[11px] text-stone-600">
                  {form.dob} • {(() => {
                    const [hStr, mStr] = String(form.dobTime || '12:00').split(':');
                    const h = parseInt(hStr, 10);
                    if (Number.isNaN(h)) return form.dobTime || '';
                    const ap = h >= 12 ? 'PM' : 'AM';
                    const h12 = h % 12 || 12;
                    return `${h12}:${String(mStr || '00').padStart(2, '0')} ${ap}`;
                  })()} • {form.city}
                </p>
              </div>

              <button
                type="button"
                disabled={Boolean(downloadingType)}
                onClick={() => triggerDirectPdfDownload('1pager')}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] shadow-md flex items-center justify-between gap-3 text-left tap-scale disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Printer className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black">{tr('Download 1-Page A4 Horoscope PDF', '1-பக்க A4 ஜாதகம் பதிவிறக்கு')}</div>
                    <div className="text-[10.5px] text-amber-100/85">
                      {downloadingType === '1pager'
                        ? tr('Preparing updated 1-Page A4 PDF...', '1-பக்க A4 PDF தயாராகிறது...')
                        : tr('Updated Astrojit 1-Page Patrika sheet', 'புதுப்பிக்கப்பட்ட 1-பக்க ஜாதக ஏடு')}
                    </div>
                  </div>
                </div>
                <Download className="w-5 h-5 shrink-0" />
              </button>

              <button
                type="button"
                disabled={Boolean(downloadingType)}
                onClick={() => triggerDirectPdfDownload('multipager')}
                className="w-full p-4 rounded-2xl bg-gradient-to-r from-[#D97706] to-[#B45309] text-white shadow-md flex items-center justify-between gap-3 text-left tap-scale disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-sm font-black">{tr('Download Multi-Page Booklet PDF', 'முழு ஜாதகப் புத்தகம் பதிவிறக்கு')}</div>
                    <div className="text-[10.5px] text-amber-50/90">
                      {downloadingType === 'multipager'
                        ? tr('Preparing Multi-Page Booklet PDF...', 'முழு ஜாதகப் புத்தகம் தயாராகிறது...')
                        : tr('Complete A4 Booklet with Dasha & Charts', 'முழு தசா புக்தி & கட்டங்களுடன் புத்தகம்')}
                    </div>
                  </div>
                </div>
                <Download className="w-5 h-5 shrink-0" />
              </button>

              {printStatus?.error && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 space-y-2">
                  <div>{printStatus.error}</div>
                  {printStatus.isQuota && requestPlanUpgrade && (
                    <button
                      type="button"
                      onClick={() => requestPlanUpgrade('horoscope_print', 'Horoscope PDF Print')}
                      className="px-3.5 py-2 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold tap-scale"
                    >
                      {tr('View Upgrade Plan →', 'மேம்படுத்தல் திட்டங்களைக் காண்க →')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Letterhead Branding for Astrologer / Admin */}
            {(role === 'astrologer' || role === 'company') && (
              <button
                type="button"
                onClick={() => setShowLetterhead(true)}
                className="w-full app-card p-3.5 flex items-center justify-between gap-3 text-left tap-scale"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF5DF] border border-[#E8CFA0] text-[#7A1A22] flex items-center justify-center shrink-0">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-[#4A1419]">{tr('Letterhead Branding', 'லெட்டர்ஹெட் அமைப்பு')}</div>
                    <div className="text-[10.5px] text-stone-500">
                      {letterhead?.line1 || tr('Customize printed header & astrologer logo', 'அச்சு தலைப்பு & லோகோ அமைப்பு')}
                    </div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#7A1A22] shrink-0" />
              </button>
            )}

            {/* Off-Screen Hidden Print Mount (renders ONLY while generating PDF, using the NEW website A4 Patrika format!) */}
            {downloadingType === '1pager' && (
              <div style={{ position: 'fixed', left: '-9999px', top: 0, width: '900px', opacity: 0, pointerEvents: 'none' }}>
                <Suspense fallback={null}>
                  <HoroscopeA4PatrikaPrint birthData={form} horoscopeData={horoscope} />
                </Suspense>
              </div>
            )}

            {downloadingType === 'multipager' && (
              <div style={{ position: 'fixed', left: '-9999px', top: 0, width: '900px', opacity: 0, pointerEvents: 'none' }}>
                <Suspense fallback={null}>
                  <HoroscopeMultiPagePrint birthData={form} horoscopeData={horoscope} />
                </Suspense>
              </div>
            )}
          </div>
        ) : (
          <div
            ref={containerRef}
            className={activePill === 'all' ? '' : 'horoscope-single-section horoscope-hide-jump-bar'}
            data-sec={activePill}
          >
            <Suspense fallback={<SectionLoader />}>
              <ThirukanithaHoroscopeView
                initialData={form}
                initialHoroscope={horoscope}
                onSwitchToPrint={() => setActivePill('print')}
              />
            </Suspense>
          </div>
        )}
      </div>

      {/* Letterhead Branding Modal rendered in document.body portal so it sits cleanly above top & bottom bars */}
      {showLetterhead && typeof document !== 'undefined' && createPortal(
        <div className="relative z-[120]">
          <LetterheadBrandingModal
            isOpen={showLetterhead}
            onClose={() => setShowLetterhead(false)}
            letterhead={letterhead}
            onSave={(next) => setLetterhead(next)}
            isTa={lang === 'ta'}
          />
        </div>,
        document.body
      )}
    </div>
  );
}
