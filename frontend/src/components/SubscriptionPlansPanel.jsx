import React, { useEffect, useState } from 'react';
import { CreditCard, Plus, Edit3, Trash2, CheckCircle2, XCircle, Save, X, Sparkles } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';

const MODULE_OPTIONS = [
  {
    id: 'panchangam',
    en: 'Daily Panchangam & Gocharam',
    ta: 'தினசரி பஞ்சாங்கம் & கோச்சாரம்',
    subs: [
      { id: 'panchangam.sankalpam', en: 'Daily Puja Sankalpam & Ganesha Sloka', ta: 'தினசரி பூஜை சங்கல்பம் & சுலோகம்' },
      { id: 'panchangam.gocharam', en: 'Daily Gocharam (Planetary Transits)', ta: 'தினசரி கோச்சாரம்' },
      { id: 'panchangam.hora', en: 'Graha Hora, Gowri & Nalla Neram', ta: 'ஹோரை, கௌரி & நல்ல நேரம்' },
      { id: 'panchangam.moon', en: 'Moon Phase & Lunar Cycle', ta: 'சந்திர நிலை & பிறை' },
    ],
  },
  {
    id: 'horoscope',
    en: 'Horoscope (Charts, Analysis & Print)',
    ta: 'ஜாதகம் (கட்டங்கள், ஆய்வு & அச்சு)',
    subs: [
      { id: 'horoscope.screen', en: 'Horoscope Screen View', ta: 'ஜாதக திரைப் பார்வை' },
      { id: 'horoscope.onepage', en: '1-Page A4 Print (5mm)', ta: '1-பக்க A4 அச்சு' },
      { id: 'horoscope.booklet', en: 'Multi-Page Booklet Print', ta: 'புத்தக அச்சு' },
      { id: 'horoscope.chart.D1', en: 'D1 Rasi', ta: 'D1 ராசி' },
      { id: 'horoscope.chart.Bhava', en: 'Bhava Chart', ta: 'பாவக சக்கரம்' },
      { id: 'horoscope.chart.Gocharam', en: 'Gocharam Chart', ta: 'கோச்சாரம்' },
      { id: 'horoscope.chart.D2', en: 'D2 Hora', ta: 'D2 ஹோரை' },
      { id: 'horoscope.chart.D3', en: 'D3 Drekkana', ta: 'D3 திரேக்காணம்' },
      { id: 'horoscope.chart.D4', en: 'D4 Chaturthamsa', ta: 'D4 சதுர்த்தாம்சம்' },
      { id: 'horoscope.chart.D6', en: 'D6 Shashtamsa', ta: 'D6 ஷஷ்டாம்சம்' },
      { id: 'horoscope.chart.D7', en: 'D7 Saptamsa', ta: 'D7 சப்தாம்சம்' },
      { id: 'horoscope.chart.D8', en: 'D8 Ashtamsa', ta: 'D8 அஷ்டாம்சம்' },
      { id: 'horoscope.chart.D9', en: 'D9 Navamsa', ta: 'D9 நவாம்சம்' },
      { id: 'horoscope.chart.D10', en: 'D10 Dasamsa', ta: 'D10 தசாம்சம்' },
      { id: 'horoscope.chart.D12', en: 'D12 Dwadasamsa', ta: 'D12 துவாதசாம்சம்' },
      { id: 'horoscope.chart.D16', en: 'D16 Shodasamsa', ta: 'D16 ஷோடசாம்சம்' },
      { id: 'horoscope.chart.D20', en: 'D20 Vimsamsa', ta: 'D20 விம்சாம்சம்' },
      { id: 'horoscope.chart.D24', en: 'D24 Chaturvimsamsa', ta: 'D24 சதுர்விம்சாம்சம்' },
      { id: 'horoscope.chart.D27', en: 'D27 Saptavimsamsa', ta: 'D27 சப்தவிம்சாம்சம்' },
      { id: 'horoscope.chart.D30', en: 'D30 Trimsamsa', ta: 'D30 திரிம்சாம்சம்' },
      { id: 'horoscope.chart.D40', en: 'D40 Khavedamsa', ta: 'D40 கவேதாம்சம்' },
      { id: 'horoscope.chart.D45', en: 'D45 Akshavedamsa', ta: 'D45 அக்ஷவேதாம்சம்' },
      { id: 'horoscope.chart.D60', en: 'D60 Shashtiamsa', ta: 'D60 சஷ்டியாம்சம்' },
      { id: 'horoscope.planets', en: 'Planetary Positions Table', ta: 'கிரக நிலை அட்டவணை' },
      { id: 'horoscope.sripati', en: 'Sripati Bhava Sphutam', ta: 'ஸ்ரீபதி பாவ ஸ்புடம்' },
      { id: 'horoscope.shadbala', en: 'Shadbala & Bhava Bala', ta: 'ஷட்பலம் & பாவக பலம்' },
      { id: 'horoscope.ashtakavarga', en: 'Ashtakavarga (337 Bindus)', ta: 'அஷ்டகவர்க்கம்' },
      { id: 'horoscope.dasha', en: 'Vimshottari Dasha & Bhukti', ta: 'விம்சோத்தரி தசா-புக்தி' },
      { id: 'horoscope.hora', en: 'Planetary Hora (Orai)', ta: 'ஹோரை கணிதம்' },
      { id: 'horoscope.shodashavarga', en: 'Shodashavarga Strength', ta: 'ஷோடசவர்க்க பலம்' },
    ],
  },
  {
    id: 'matchmaking',
    en: 'Marriage Match Making',
    ta: 'திருமணப் பொருத்தம்',
    subs: [
      { id: 'matchmaking.tamil', en: 'Tamil 10 Porutham (Dasha Porutham)', ta: 'தமிழ் 10 பொருத்தம்' },
      { id: 'matchmaking.ashtakoota', en: 'Ashtakoota 36 Gunas', ta: 'அஷ்டகூடம் 36 குணங்கள்' },
      { id: 'matchmaking.paavasamyam', en: 'Paavasamyam (Malefic Balance)', ta: 'பாவசாம்யம் (தோஷ சமநிலை)' },
      { id: 'matchmaking.chevvai', en: 'Chevvai (Guja) Dosha & Dasha', ta: 'செவ்வாய் தோஷம் & தசை' },
      { id: 'matchmaking.rahu', en: 'Rahu–Ketu Sarpa Dosha', ta: 'ராகு-கேது சர்ப்ப தோஷம்' },
      { id: 'matchmaking.shashtashtagam', en: 'Shashtashtagam (6/8 Axis)', ta: 'ஷஷ்டாஷ்டகம் (6/8)' },
      { id: 'matchmaking.chandran', en: 'Chandran Alignment', ta: 'சந்திரன் பொருத்தம்' },
      { id: 'matchmaking.guru', en: 'Guru Balam Analysis', ta: 'குரு பலம் ஆய்வு' },
      { id: 'matchmaking.dasa_sandhi', en: 'Dasa Sandhi Check', ta: 'தசா சந்தி சோதனை' },
      { id: 'matchmaking.matching_nakshatras', en: 'Matching Nakshatra Pair', ta: 'நட்சத்திரப் பொருத்த ஜோடி' },
      { id: 'matchmaking.print', en: 'Matchmaking A4 Print Report', ta: 'திருமணப் பொருத்த A4 அச்சு' },
    ],
  },
  {
    id: 'muhurtham',
    en: 'Panchangam - Muhurtham',
    ta: 'பஞ்சாங்கம் - முகூர்த்தம்',
    subs: [
      { id: 'muhurtham.marriage', en: 'Marriage & Shanthi (Bride & Groom)', ta: 'திருமணம் & சாந்தி (ஆண்-பெண்)' },
      { id: 'muhurtham.grihapravesam', en: 'Griha Pravesham (Husband & Wife)', ta: 'கிரகப்பிரவேசம் (கணவர்-மனைவி)' },
      { id: 'muhurtham.naming', en: 'Naming & Ear Piercing (Kaathu Kuthu)', ta: 'நாமகரணம் & காது குத்து' },
      { id: 'muhurtham.vehicle', en: 'New Vehicle & Business Start', ta: 'புது வாகனம் & தொழில்' },
      { id: 'muhurtham.homam', en: 'Homam, Pariharam, Delivery & Debt Clearing', ta: 'ஹோமம், பிரசவம் & கடன் தீர்க்க' },
      { id: 'muhurtham.tarachandra', en: 'Personalized Tara Balam & Chandrabalam', ta: 'தனிப்பட்ட தாரா & சந்திர பலம்' },
    ],
  },
  {
    id: 'prasannam',
    en: 'Prasannam (Horary / Jamakol)',
    ta: 'பிரசன்னம் (ஜாமக்கோள்)',
    subs: [
      { id: 'prasannam.jamakol', en: 'Jamakol Aarudam & Udayam Chart', ta: 'ஜாமக்கோள் ஆருடம் & உதயம்' },
      { id: 'prasannam.print', en: 'Prasannam Printable Report', ta: 'பிரசன்ன அச்சு அறிக்கை' },
    ],
  },
  {
    id: 'numerology',
    en: 'Numerology (Chaldean & Pythagorean)',
    ta: 'எண் கணிதம்',
    subs: [
      { id: 'numerology.correction', en: 'Name Correction (Chaldean & Pythagorean)', ta: 'பெயர் திருத்தம்' },
      { id: 'numerology.child', en: 'Child Naming Numerology', ta: 'குழந்தை பெயர் எண் கணிதம்' },
      { id: 'numerology.vehicle', en: 'Vehicle Number Numerology', ta: 'வாகன எண் கணிதம்' },
      { id: 'numerology.business', en: 'Business Title Numerology', ta: 'வணிகப் பெயர் எண் கணிதம்' },
      { id: 'numerology.mobile_house', en: 'Mobile & House Number Numerology', ta: 'மொபைல் & வீட்டு எண் கணிதம்' },
      { id: 'numerology.partner', en: 'Partner Numerology Match', ta: 'கூட்டாளர் எண் பொருத்தம்' },
      { id: 'numerology.forecast', en: '9-Year Personal Forecast', ta: '9-ஆண்டு தனிநபர் பலன்' },
    ],
  },
  {
    id: 'baby-naming',
    en: 'Baby Naming (Nakshatra)',
    ta: 'குழந்தை பெயர் சூட்டல்',
    subs: [
      { id: 'baby-naming.birth', en: 'Birth Date & Nakshatra Pada Finder', ta: 'பிறந்த தேதி நட்சத்திர பாதம்' },
      { id: 'baby-naming.manual', en: 'Manual Nakshatra & Syllable Lookup', ta: 'நட்சத்திர எழுத்து தேடல்' },
    ],
  },
  {
    id: 'medical',
    en: 'Medical Astrology',
    ta: 'மருத்துவ ஜோதிடம்',
    subs: [
      { id: 'medical.prakriti', en: 'Vata-Pitta-Kapha Prakriti & Organ Map', ta: 'வாத-பித்த-கப & உறுப்பு ஆய்வு' },
      { id: 'medical.dasha', en: 'Dasha Health Alerts & Remedies', ta: 'தசா ஆரோக்கிய எச்சரிக்கை & பரிகாரம்' },
      { id: 'medical.print', en: 'Medical Astrology Printable Report', ta: 'மருத்துவ ஜோதிட அச்சு' },
    ],
  },
  {
    id: 'appointments',
    en: 'Consultations & Google Meet',
    ta: 'ஆலோசனை & வீடியோ',
    subs: [
      { id: 'appointments.video', en: 'Google Meet Video Consultations', ta: 'Google Meet வீடியோ ஆலோசனை' },
      { id: 'appointments.booking', en: 'Appointment Scheduling & History', ta: 'முன்பதிவு & வரலாறு' },
    ],
  },
  {
    id: 'search',
    en: 'Client Horoscope History',
    ta: 'வாடிக்கையாளர் ஜாதக வரலாறு',
    subs: [{ id: 'search.history', en: 'Client Lookup & Saved Horoscopes', ta: 'சேமித்த ஜாதகத் தேடல்' }],
  },
  {
    id: 'referred',
    en: 'Referred Clients & CRM',
    ta: 'பரிந்துரை வாடிக்கையாளர்கள்',
    subs: [{ id: 'referred.crm', en: 'Horoscope & Matchmaking CRM + Receipts', ta: 'வாடிக்கையாளர் CRM & ரசீது' }],
  },
  {
    id: 'library',
    en: 'AstroJit Library',
    ta: 'ஆஸ்ட்ரோஜித் நூலகம்',
    subs: [{ id: 'library.slokas', en: 'Daily Slokas, Stotrams & Manuals', ta: 'சுலோகங்கள் & நூல்கள்' }],
  },
  {
    id: 'matrimony',
    en: 'Vedic Matrimony Portal',
    ta: 'வைதீக மேட்ரிமோனி',
    subs: [{ id: 'matrimony.portal', en: 'Horoscope-Verified Matrimony Profiles', ta: 'திருமண சுயவிவரங்கள்' }],
  },
  {
    id: 'shop',
    en: 'Puja & Spiritual Shop',
    ta: 'பூஜைப் பொருட்கள் அங்காடி',
    subs: [{ id: 'shop.store', en: 'Spiritual Products & Order Booking', ta: 'பூஜைப் பொருட்கள் & ஆர்டர்' }],
  },
];

const ALL_SUBFEATURE_IDS = MODULE_OPTIONS.flatMap((m) => m.subs.map((s) => s.id));

const PRINT_LIMIT_FIELDS = [
  { key: 'horoscopeOnePage', en: 'Horoscope 1-Page Print', ta: '1-பக்க ஜாதக அச்சு' },
  { key: 'horoscopeMultiPage', en: 'Horoscope Multi-Page Booklet', ta: 'பல-பக்க ஜாதகப் புத்தகம்' },
  { key: 'matchmaking', en: 'Marriage Matchmaking Print', ta: 'திருமணப் பொருத்த அச்சு' },
  { key: 'panchangam', en: 'Daily Panchangam Print', ta: 'தினசரி பஞ்சாங்க அச்சு' },
  { key: 'muhurtham', en: 'Muhurtham Sheet Print', ta: 'முகூர்த்த அட்டவணை அச்சு' },
  { key: 'medical', en: 'Medical Astrology Print', ta: 'மருத்துவ ஜோதிட அச்சு' },
  { key: 'numerology', en: 'Numerology Print', ta: 'எண் கணித அச்சு' },
  { key: 'prasannam', en: 'Prasannam / Jamakol Print', ta: 'பிரசன்ன அச்சு' },
  { key: 'babyNaming', en: 'Baby Naming Print', ta: 'குழந்தை பெயர் அச்சு' },
  { key: 'registrationSlip', en: 'Client Registration Slip', ta: 'வாடிக்கையாளர் பதிவு சீட்டு' },
];

const DEFAULT_PRINT_LIMITS = PRINT_LIMIT_FIELDS.reduce((acc, f) => {
  acc[f.key] = 0;
  return acc;
}, {});

const DEFAULT_ENTITLEMENTS = {
  allowedModules: MODULE_OPTIONS.map((m) => m.id),
  allowedSubFeatures: ALL_SUBFEATURE_IDS,
  maxHoroscopesPerMonth: 0,
  maxMatchesPerMonth: 0,
  maxPrintsPerMonth: 0,
  printLimits: { ...DEFAULT_PRINT_LIMITS },
  maxProductListings: 0,
  allowPdfExport: true,
  allowAiInsights: true,
  prioritySupport: false,
};

const EMPTY_FORM = {
  name: '',
  nameTa: '',
  targetRole: 'client',
  billingCycle: 'monthly',
  priceInr: '',
  originalPriceInr: '',
  badge: '',
  isTrial: false,
  validityMode: 'cycle',
  fixedExpiryDate: '',
  featuresText: '',
  active: true,
  entitlements: { ...DEFAULT_ENTITLEMENTS }
};

export default function SubscriptionPlansPanel() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // 'new' | plan.id | null
  const [form, setForm] = useState(EMPTY_FORM);
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusMsg, setStatusMsg] = useState('');

  const loadPlans = () => {
    setLoading(true);
    API.getSubscriptionPlans(true)
      .then((res) => setPlans(res?.plans || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPlans();
  }, []);

  const openNewForm = () => {
    setEditingId('new');
    setForm(EMPTY_FORM);
    setStatusMsg('');
  };

  const openEditForm = (plan) => {
    setEditingId(plan.id);
    setForm({
      name: plan.name || '',
      nameTa: plan.nameTa || '',
      targetRole: plan.targetRole || 'client',
      billingCycle: plan.billingCycle || 'monthly',
      priceInr: String(plan.priceInr ?? ''),
      originalPriceInr: String(plan.originalPriceInr ?? ''),
      badge: plan.badge || '',
      isTrial: Boolean(plan.isTrial || plan.billingCycle === 'trial'),
      validityMode: plan.validityMode === 'fixed_date' ? 'fixed_date' : 'cycle',
      fixedExpiryDate: plan.fixedExpiryDate || '',
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      active: plan.active !== false,
      entitlements: {
        ...DEFAULT_ENTITLEMENTS,
        ...(plan.entitlements || {}),
        printLimits: {
          ...DEFAULT_PRINT_LIMITS,
          ...(plan.entitlements?.printLimits || {}),
        },
        allowedModules: Array.isArray(plan.entitlements?.allowedModules)
          ? plan.entitlements.allowedModules
          : DEFAULT_ENTITLEMENTS.allowedModules,
        allowedSubFeatures: Array.isArray(plan.entitlements?.allowedSubFeatures)
          ? plan.entitlements.allowedSubFeatures
          : ALL_SUBFEATURE_IDS.filter((sf) =>
              (Array.isArray(plan.entitlements?.allowedModules) ? plan.entitlements.allowedModules : DEFAULT_ENTITLEMENTS.allowedModules).includes(sf.split('.')[0])
            ),
      }
    });
    setStatusMsg('');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || form.priceInr === '') return;
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        nameTa: form.nameTa.trim(),
        targetRole: form.targetRole,
        billingCycle: form.billingCycle,
        priceInr: Number(form.priceInr),
        originalPriceInr: Number(form.originalPriceInr) || 0,
        badge: form.badge.trim(),
        isTrial: Boolean(form.isTrial || form.billingCycle === 'trial'),
        validityMode: form.validityMode === 'fixed_date' ? 'fixed_date' : 'cycle',
        fixedExpiryDate: form.validityMode === 'fixed_date' ? String(form.fixedExpiryDate || '').trim() : '',
        features: form.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
        entitlements: {
          allowedModules: form.entitlements?.allowedModules || DEFAULT_ENTITLEMENTS.allowedModules,
          allowedSubFeatures: form.entitlements?.allowedSubFeatures || ALL_SUBFEATURE_IDS,
          maxHoroscopesPerMonth: Math.max(0, parseInt(form.entitlements?.maxHoroscopesPerMonth, 10) || 0),
          maxMatchesPerMonth: Math.max(0, parseInt(form.entitlements?.maxMatchesPerMonth, 10) || 0),
          maxPrintsPerMonth: Math.max(0, parseInt(form.entitlements?.maxPrintsPerMonth, 10) || 0),
          printLimits: PRINT_LIMIT_FIELDS.reduce((acc, f) => {
            acc[f.key] = Math.max(0, parseInt(form.entitlements?.printLimits?.[f.key], 10) || 0);
            return acc;
          }, {}),
          maxProductListings: Math.max(0, parseInt(form.entitlements?.maxProductListings, 10) || 0),
          allowPdfExport: form.entitlements?.allowPdfExport !== false,
          allowAiInsights: form.entitlements?.allowAiInsights !== false,
          prioritySupport: Boolean(form.entitlements?.prioritySupport),
        },
        active: Boolean(form.active)
      };

      if (editingId === 'new') {
        await API.createSubscriptionPlan(payload);
        setStatusMsg(tr('Subscription plan created.', 'சந்தாத் திட்டம் உருவாக்கப்பட்டது.'));
      } else {
        await API.updateSubscriptionPlan(editingId, payload);
        setStatusMsg(tr('Subscription plan updated.', 'சந்தாத் திட்டம் புதுப்பிக்கப்பட்டது.'));
      }
      setEditingId(null);
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to save plan');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (plan) => {
    try {
      await API.updateSubscriptionPlan(plan.id, { active: plan.active === false });
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(tr(`Delete plan "${plan.name}"?`, `"${plan.name}" திட்டத்தை நீக்கவா?`))) return;
    try {
      await API.deleteSubscriptionPlan(plan.id);
      loadPlans();
    } catch (err) {
      alert(err.message || 'Failed to delete plan');
    }
  };

  const visiblePlans = roleFilter === 'all' ? plans : plans.filter((p) => p.targetRole === roleFilter);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <Sparkles className="w-3.5 h-3.5" />
              {tr('Super Admin Subscription Control', 'சூப்பர் அட்மின் சந்தா மேலாண்மை')}
            </span>
            <h2 className="mt-1.5 text-lg font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#7A1A22] dark:text-amber-300" />
              <span>{tr('Editable Subscription Plans', 'திருத்தக்கூடிய சந்தாத் திட்டங்கள்')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {tr(
                'Create, edit pricing, update features, and activate/pause subscription plans for Clients, Astrologers, and Matrimony.',
                'வாடிக்கையாளர், ஜோதிடர் மற்றும் மேட்ரிமோனி சந்தாத் திட்டங்களை உருவாக்கி, விலை & அம்சங்களைத் திருத்தவும்.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{tr('New Plan', 'புதிய திட்டம்')}</span>
          </button>
        </div>

        {/* Role Filter */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-amber-100 dark:border-stone-800">
          {[
            { id: 'all', label: tr('All Plans', 'அனைத்தும்') },
            { id: 'client', label: tr('Client', 'வாடிக்கையாளர்') },
            { id: 'astrologer', label: tr('Astrologer', 'ஜோதிடர்') },
            { id: 'matrimony', label: tr('Matrimony', 'மேட்ரிமோனி') },
            { id: 'vendor', label: tr('Vendor', 'வணிகர்') }
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRoleFilter(r.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                roleFilter === r.id
                  ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                  : 'bg-stone-50 dark:bg-stone-900 text-stone-600 dark:text-stone-400 border-stone-200 dark:border-stone-700'
              }`}
            >
              {r.label}
            </button>
          ))}
          {statusMsg && <span className="ml-auto text-xs font-bold text-emerald-700 dark:text-emerald-400">✓ {statusMsg}</span>}
        </div>
      </div>

      {/* Create / Edit Form */}
      {editingId && (
        <form onSubmit={handleSave} className="bg-[#FFFDF7] dark:bg-[#1E1815] border-2 border-amber-400 dark:border-amber-600 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
          <div className="flex items-center justify-between border-b border-amber-200/70 dark:border-stone-700 pb-2">
            <h3 className="text-sm font-black text-[#7A1A22] dark:text-amber-300">
              {editingId === 'new' ? tr('Create Subscription Plan', 'புதிய சந்தாத் திட்டம்') : tr('Edit Subscription Plan', 'சந்தாத் திட்டத்தைத் திருத்து')}
            </h3>
            <button type="button" onClick={() => setEditingId(null)} className="text-stone-400 hover:text-stone-700 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Plan Name (English)*', 'திட்டப் பெயர் (ஆங்கிலம்)*')}</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Plan Name (Tamil)', 'திட்டப் பெயர் (தமிழ்)')}</label>
              <input
                type="text"
                value={form.nameTa}
                onChange={(e) => setForm({ ...form, nameTa: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Badge Label', 'பேட்ஜ்')}</label>
              <input
                type="text"
                value={form.badge}
                onChange={(e) => setForm({ ...form, badge: e.target.value })}
                placeholder="Popular / Pro / Best Value"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
              />
            </div>

            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Target Audience', 'பயனர் பிரிவு')}</label>
              <select
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="client">Client</option>
                <option value="astrologer">Astrologer</option>
                <option value="matrimony">Matrimony</option>
                <option value="vendor">Vendor</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Billing Cycle', 'கால அளவு')}</label>
              <select
                value={form.billingCycle}
                onChange={(e) => {
                  const nextCycle = e.target.value;
                  if (nextCycle === 'trial') {
                    setForm({
                      ...form,
                      billingCycle: 'trial',
                      isTrial: true,
                      priceInr: '0',
                      badge: form.badge || 'Free Trial',
                      validityMode: 'fixed_date',
                      fixedExpiryDate: form.fixedExpiryDate || '2026-12-31',
                    });
                  } else {
                    setForm({ ...form, billingCycle: nextCycle, isTrial: false });
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="trial">Trial (Free)</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="one_time">One Time</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('Price (₹)*', 'விலை (₹)*')}</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.priceInr}
                  onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">{tr('MRP (₹)', 'அசல் விலை (₹)')}</label>
                <input
                  type="number"
                  min="0"
                  value={form.originalPriceInr}
                  onChange={(e) => setForm({ ...form, originalPriceInr: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Validity Mode: Standard Cycle vs Fixed Global Expiry Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50">
            <div>
              <label className="block font-bold text-amber-900 dark:text-amber-300 mb-1">
                {tr('Validity Option', 'செல்லுபடியாகும் முறை')}
              </label>
              <select
                value={form.validityMode}
                onChange={(e) => setForm({
                  ...form,
                  validityMode: e.target.value,
                  fixedExpiryDate: e.target.value === 'fixed_date' ? (form.fixedExpiryDate || '2026-12-31') : '',
                })}
                className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-bold"
              >
                <option value="cycle">{tr('Standard Cycle (From Activation)', 'வழக்கமான காலம் (செயல்படுத்திய நாளிலிருந்து)')}</option>
                <option value="fixed_date">{tr('Fixed End Date (Same for All Users)', 'நிலையான இறுதி தேதி (அனைவருக்கும் ஒரே தேதி)')}</option>
              </select>
            </div>

            {form.validityMode === 'fixed_date' && (
              <div>
                <label className="block font-bold text-amber-900 dark:text-amber-300 mb-1">
                  {tr('Fixed Valid Till Date*', 'நிலையான முடிவு தேதி*')}
                </label>
                <input
                  type="date"
                  required
                  value={form.fixedExpiryDate}
                  onChange={(e) => setForm({ ...form, fixedExpiryDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono font-bold"
                />
              </div>
            )}

            <div className="flex items-center">
              <label className="inline-flex items-center gap-2 font-bold text-stone-700 dark:text-stone-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isTrial)}
                  onChange={(e) => setForm({
                    ...form,
                    isTrial: e.target.checked,
                    priceInr: e.target.checked ? '0' : form.priceInr,
                  })}
                  className="w-4 h-4 accent-emerald-600 rounded"
                />
                <span>{tr('Mark as One-Time Trial Plan', 'ஒருமுறை இலவச சோதனைத் திட்டம்')}</span>
              </label>
            </div>

            {form.validityMode === 'fixed_date' && form.fixedExpiryDate && (
              <div className="sm:col-span-3 text-[11px] font-semibold text-amber-900 dark:text-amber-200">
                ⚠️ {tr(
                  `Strict Fixed Cutoff: This plan will automatically expire after ${form.fixedExpiryDate} (11:59 PM IST) for ALL users, irrespective of when they activated it.`,
                  `கண்டிப்பான கால வரம்பு: பயனர்கள் எப்போது செயல்படுத்தினாலும் ${form.fixedExpiryDate} (இரவு 11:59) பிறகு இந்தத் திட்டம் தானாக முடிவடையும்.`
                )}
              </div>
            )}
          </div>

          <div className="text-xs">
            <label className="block font-bold text-stone-600 dark:text-stone-400 mb-1">
              {tr('Included Features (one per line)', 'திட்ட அம்சங்கள் (ஒவ்வொரு வரியிலும் ஒன்று)')}
            </label>
            <textarea
              rows={3}
              value={form.featuresText}
              onChange={(e) => setForm({ ...form, featuresText: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900"
            />
          </div>

          {/* Plan Activity & Entitlement Controls */}
          <div className="p-3 rounded-xl bg-white/80 dark:bg-stone-900/60 border border-amber-200 dark:border-stone-700 space-y-3 text-xs">
            <div className="font-black text-[#7A1A22] dark:text-amber-300">
              {tr('Plan Activity & Entitlement Controls (Modules, Quotas & Permissions)', 'திட்ட செயல்பாடு & வரம்பு கட்டுப்பாடுகள்')}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold text-stone-600 dark:text-stone-400">
                  {tr('Allowed Platform Features (Select features included in this plan)', 'அனுமதிக்கப்பட்ட தள அம்சங்கள் (திட்டத்தில் சேர்க்க வேண்டியதைத் தேர்ந்தெடுக்கவும்)')}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, entitlements: { ...form.entitlements, allowedModules: MODULE_OPTIONS.map((m) => m.id), allowedSubFeatures: ALL_SUBFEATURE_IDS } })}
                    className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                  >
                    {tr('Select All', 'அனைத்தையும் தேர்ந்தெடு')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, entitlements: { ...form.entitlements, allowedModules: ['panchangam'], allowedSubFeatures: ['panchangam.sankalpam', 'panchangam.gocharam', 'panchangam.hora', 'panchangam.moon'] } })}
                    className="text-[10px] font-bold px-2 py-0.5 rounded bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300 hover:bg-stone-300 cursor-pointer"
                  >
                    {tr('Clear', 'நீக்கு')}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {MODULE_OPTIONS.map((m) => {
                  const modChecked = (form.entitlements?.allowedModules || []).includes(m.id);
                  const currentSubs = form.entitlements?.allowedSubFeatures || [];
                  const modSubIds = m.subs.map((s) => s.id);
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-2.5 space-y-2 transition-colors ${
                        modChecked
                          ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700/60'
                          : 'bg-stone-50/70 dark:bg-stone-900/40 border-stone-200 dark:border-stone-800 opacity-80'
                      }`}
                    >
                      <label className="flex items-center justify-between gap-2 cursor-pointer">
                        <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#7A1A22] dark:text-amber-200">
                          <input
                            type="checkbox"
                            checked={modChecked}
                            onChange={(e) => {
                              const prevMods = form.entitlements?.allowedModules || [];
                              const nextMods = e.target.checked
                                ? [...new Set([...prevMods, m.id])]
                                : prevMods.filter((id) => id !== m.id);
                              const nextSubs = e.target.checked
                                ? [...new Set([...currentSubs, ...modSubIds])]
                                : currentSubs.filter((sf) => !modSubIds.includes(sf));
                              setForm({
                                ...form,
                                entitlements: {
                                  ...form.entitlements,
                                  allowedModules: nextMods,
                                  allowedSubFeatures: nextSubs,
                                },
                              });
                            }}
                          />
                          <span>{isTa ? m.ta : m.en}</span>
                        </span>
                        <span className="text-[10px] font-bold text-stone-500 dark:text-stone-400">
                          {modSubIds.filter((sf) => currentSubs.includes(sf)).length}/{modSubIds.length}
                        </span>
                      </label>

                      <div className="flex flex-wrap gap-1.5 pl-5">
                        {m.subs.map((sf) => {
                          const subChecked = modChecked && currentSubs.includes(sf.id);
                          return (
                            <label
                              key={sf.id}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                                subChecked
                                  ? 'bg-white dark:bg-[#1E1815] border-amber-400/80 text-slate-800 dark:text-stone-200'
                                  : 'bg-stone-100/80 dark:bg-stone-800/60 border-stone-200 dark:border-stone-700 text-stone-500'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={subChecked}
                                onChange={(e) => {
                                  const nextSubs = e.target.checked
                                    ? [...new Set([...currentSubs, sf.id])]
                                    : currentSubs.filter((id) => id !== sf.id);
                                  const prevMods = form.entitlements?.allowedModules || [];
                                  const nextMods = e.target.checked
                                    ? [...new Set([...prevMods, m.id])]
                                    : prevMods;
                                  setForm({
                                    ...form,
                                    entitlements: {
                                      ...form.entitlements,
                                      allowedModules: nextMods,
                                      allowedSubFeatures: nextSubs,
                                    },
                                  });
                                }}
                              />
                              <span>{isTa ? sf.ta : sf.en}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Max Horoscopes / Month (0 = Unlimited)', 'மாத ஜாதக வரம்பு (0 = வரம்பற்றது)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxHoroscopesPerMonth ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxHoroscopesPerMonth: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Max Matchmaking / Month (0 = Unlimited)', 'மாத பொருத்த வரம்பு (0 = வரம்பற்றது)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxMatchesPerMonth ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxMatchesPerMonth: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Total Prints Cap / Month (0 = Unlimited)', 'மொத்த மாத அச்சு வரம்பு (0 = வரம்பற்றது)')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxPrintsPerMonth ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxPrintsPerMonth: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-stone-600 dark:text-stone-400 mb-1">
                  {tr('Max Vendor Listings (0 = Unlimited)', 'விற்பனையாளர் பொருட்கள் வரம்பு')}
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.entitlements?.maxProductListings ?? 0}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, maxProductListings: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono"
                />
              </div>
            </div>

            {/* Separate Monthly Print Limits per Document Type */}
            <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-stone-900/60 border border-amber-200/80 dark:border-stone-700 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                {tr('Separate Monthly Print Limits by Report Type (0 = Unlimited)', 'ஒவ்வொரு அச்சு வகைக்குமான தனித்தனி மாத வரம்பு (0 = வரம்பற்றது)')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                {PRINT_LIMIT_FIELDS.map((pf) => (
                  <div key={pf.key}>
                    <label className="block text-[10.5px] font-bold text-stone-600 dark:text-stone-400 mb-0.5 truncate" title={isTa ? pf.ta : pf.en}>
                      {isTa ? pf.ta : pf.en}
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={form.entitlements?.printLimits?.[pf.key] ?? 0}
                      onChange={(e) => setForm({
                        ...form,
                        entitlements: {
                          ...form.entitlements,
                          printLimits: {
                            ...DEFAULT_PRINT_LIMITS,
                            ...(form.entitlements?.printLimits || {}),
                            [pf.key]: e.target.value,
                          },
                        },
                      })}
                      className="w-full px-2.5 py-1 rounded-lg border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.entitlements?.allowPdfExport !== false}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, allowPdfExport: e.target.checked } })}
                />
                <span>{tr('Allow A4 PDF Export', 'A4 PDF பதிவிறக்கம்')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.entitlements?.allowAiInsights !== false}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, allowAiInsights: e.target.checked } })}
                />
                <span>{tr('Allow AI Insights', 'AI ஆலோசனை')}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.entitlements?.prioritySupport)}
                  onChange={(e) => setForm({ ...form, entitlements: { ...form.entitlements, prioritySupport: e.target.checked } })}
                />
                <span>{tr('Priority Support', 'முன்னுரிமை உதவி')}</span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              <span>{tr('Plan Active (Visible to Users)', 'திட்டம் செயல்பாட்டில் உள்ளது')}</span>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-3.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-xs font-bold cursor-pointer"
              >
                {tr('Cancel', 'ரத்து')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A1A22] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? tr('Saving...', 'சேமிக்கிறது...') : tr('Save Plan', 'சேமி')}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Plans Grid */}
      {loading ? (
        <div className="text-center py-8 text-xs text-stone-500">{tr('Loading subscription plans...', 'திட்டங்கள் ஏற்றப்படுகின்றன...')}</div>
      ) : (
        <div
          className={
            visiblePlans.length === 1
              ? 'grid grid-cols-1 max-w-md mx-auto gap-3.5'
              : visiblePlans.length === 2
              ? 'grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-3.5'
              : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5'
          }
        >
          {visiblePlans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 bg-white dark:bg-[#1E1815] shadow-xs ${
                plan.active !== false
                  ? 'border-amber-200 dark:border-stone-700'
                  : 'border-stone-200 dark:border-stone-800 opacity-70'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-[#7A1A22] dark:text-amber-300">
                        {plan.targetRole}
                      </span>
                      {plan.badge && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 mt-1.5">
                      {isTa && plan.nameTa ? plan.nameTa : plan.name}
                    </h3>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    plan.active !== false
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-stone-100 text-stone-500 border-stone-300'
                  }`}>
                    {plan.active !== false ? tr('Active', 'செயலில்') : tr('Paused', 'நிறுத்தம்')}
                  </span>
                </div>
                {plan.entitlements && (
                  <div className="text-[10px] text-stone-600 dark:text-stone-400 bg-amber-50/60 dark:bg-stone-900/60 border border-amber-200/70 dark:border-stone-800 rounded-lg px-2 py-1 flex flex-wrap gap-x-2 gap-y-0.5">
                    <span><strong>{tr('Modules:', 'பகுதிகள்:')}</strong> {plan.entitlements.allowedModules?.length ?? 14}</span>
                    <span><strong>{tr('Sub-Sections:', 'உட்பிரிவுகள்:')}</strong> {plan.entitlements.allowedSubFeatures?.length ?? ALL_SUBFEATURE_IDS.length}</span>
                    <span><strong>{tr('Matches:', 'பொருத்தம்:')}</strong> {plan.entitlements.maxMatchesPerMonth || '∞'}</span>
                    <span><strong>{tr('Charts:', 'ஜாதகம்:')}</strong> {plan.entitlements.maxHoroscopesPerMonth || '∞'}</span>
                    <span><strong>{tr('Prints:', 'அச்சு:')}</strong> {plan.entitlements.maxPrintsPerMonth || '∞'}</span>
                    {PRINT_LIMIT_FIELDS.filter((pf) => Number(plan.entitlements?.printLimits?.[pf.key] || 0) > 0).map((pf) => (
                      <span key={pf.key} className="text-amber-800 dark:text-amber-300">
                        <strong>{isTa ? pf.ta : pf.en}:</strong> {plan.entitlements.printLimits[pf.key]}
                      </span>
                    ))}
                    {plan.targetRole === 'vendor' && (
                      <span><strong>{tr('Listings:', 'பொருட்கள்:')}</strong> {plan.entitlements.maxProductListings || '∞'}</span>
                    )}
                    <span><strong>PDF:</strong> {plan.entitlements.allowPdfExport !== false ? '✓' : '✗'}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-black text-[#7A1A22] dark:text-amber-300">
                    {Number(plan.priceInr) === 0 ? tr('FREE', 'இலவசம்') : `₹${plan.priceInr}`}
                  </span>
                  {plan.originalPriceInr > plan.priceInr && (
                    <span className="text-xs line-through text-stone-400">₹{plan.originalPriceInr}</span>
                  )}
                  <span className="text-xs font-semibold text-stone-500">
                    {(plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) || plan.billingCycle === 'one_time'
                      ? tr('until 31st Dec', 'டிசம்பர் 31 வரை')
                      : `/ ${plan.billingCycle}`}
                  </span>
                </div>
                {plan.validityMode === 'fixed_date' && plan.fixedExpiryDate && (
                  <div className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-800/60 text-amber-900 dark:text-amber-200">
                    📅 {tr(`Fixed Validity for All: Valid till ${plan.fixedExpiryDate}`, `அனைவருக்கும் நிலையான காலம்: ${plan.fixedExpiryDate} வரை`)}
                  </div>
                )}

                <ul className="space-y-1 text-xs text-stone-600 dark:text-stone-300 pt-1 border-t border-stone-100 dark:border-stone-800">
                  {(plan.features || []).map((f, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => handleToggleActive(plan)}
                  className="text-[11px] font-bold text-stone-600 dark:text-stone-400 hover:text-[#7A1A22] flex items-center gap-1 cursor-pointer"
                >
                  {plan.active !== false ? <XCircle className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{plan.active !== false ? tr('Pause', 'நிறுத்து') : tr('Activate', 'செயல்படுத்து')}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEditForm(plan)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-[#7A1A22] dark:text-amber-300 text-xs font-bold hover:bg-amber-200 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{tr('Edit', 'திருத்து')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(plan)}
                    className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
