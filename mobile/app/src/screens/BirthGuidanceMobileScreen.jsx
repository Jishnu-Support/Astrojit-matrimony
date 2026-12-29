import React, { useState, lazy, Suspense } from 'react';
import {
  Stethoscope, Briefcase, Building2, GraduationCap, Heart,
  Calendar, Clock, MapPin, User, Sparkles, Edit3, UserPlus
} from 'lucide-react';
import { calculateThirukanithaHoroscope } from '@shared/utils/thirukanithaEngine';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import LocationHierarchyInput from '@shared/components/LocationHierarchyInput';
import ClientLookupBar from '../components/ClientLookupBar';
import { resolveCityCoords } from '../utils/resolveCityCoords';

const MedicalAstrologyView = lazy(() => import('@shared/components/MedicalAstrologyView'));
const CareerGuidanceView = lazy(() => import('@shared/components/CareerGuidanceView'));
const BusinessGuidanceView = lazy(() => import('@shared/components/BusinessGuidanceView'));
const EducationGuidanceView = lazy(() => import('@shared/components/EducationGuidanceView'));
const MarriageGuidanceView = lazy(() => import('@shared/components/MarriageGuidanceView'));

const META = {
  medical: {
    icon: Stethoscope,
    badgeEn: 'Ayur Jyotish',
    badgeTa: 'மருத்துவ ஜோதிடம்',
    titleEn: 'Medical Astrology',
    titleTa: 'மருத்துவ ஜோதிடம்',
    ctaEn: 'Generate Ayur Jyotish Health Profile',
    ctaTa: 'மருத்துவ ஜோதிட அறிக்கை உருவாக்கு',
    View: MedicalAstrologyView,
  },
  career: {
    icon: Briefcase,
    badgeEn: '10th House & D10',
    badgeTa: 'தொழில் வழிகாட்டுதல்',
    titleEn: 'Career Guidance',
    titleTa: 'தொழில் வழிகாட்டுதல்',
    ctaEn: 'Generate Career Guidance Report',
    ctaTa: 'தொழில் வழிகாட்டுதல் அறிக்கை உருவாக்கு',
    View: CareerGuidanceView,
  },
  business: {
    icon: Building2,
    badgeEn: 'Wealth & Enterprise',
    badgeTa: 'வியாபார வழிகாட்டுதல்',
    titleEn: 'Business Guidance',
    titleTa: 'வியாபார வழிகாட்டுதல்',
    ctaEn: 'Generate Business Guidance Report',
    ctaTa: 'வியாபார வழிகாட்டுதல் அறிக்கை உருவாக்கு',
    View: BusinessGuidanceView,
  },
  education: {
    icon: GraduationCap,
    badgeEn: 'Academic & Higher Studies',
    badgeTa: 'கல்வி வழிகாட்டுதல்',
    titleEn: 'Education Guidance',
    titleTa: 'கல்வி வழிகாட்டுதல்',
    ctaEn: 'Generate Education Guidance Report',
    ctaTa: 'கல்வி வழிகாட்டுதல் அறிக்கை உருவாக்கு',
    View: EducationGuidanceView,
  },
  'marriage-guidance': {
    icon: Heart,
    badgeEn: '7th House & Vivaha Yogas',
    badgeTa: 'திருமண வழிகாட்டுதல்',
    titleEn: 'Marriage Guidance',
    titleTa: 'திருமண வழிகாட்டுதல்',
    ctaEn: 'Generate Marriage Guidance Report',
    ctaTa: 'திருமண வழிகாட்டுதல் அறிக்கை உருவாக்கு',
    View: MarriageGuidanceView,
  },
};

export default function BirthGuidanceMobileScreen({ mode = 'medical' }) {
  const { user, role } = useAuth();
  const { lang, tr } = useLang();
  const cfg = META[mode] || META.medical;
  const Icon = cfg.icon;
  const ActiveView = cfg.View;

  const emptyGuidanceForm = () => ({
    name: '',
    gender: 'Male',
    chartStyle: localStorage.getItem('astrojit_chart_style') || 'south',
    dob: '',
    dobTime: '',
    city: '',
    state: '',
    country: 'India',
    lat: null,
    lon: null,
    utcOffset: 5.5,
  });

  const isClientRole = role === 'client';
  const [form, setForm] = useState(() => {
    if (!isClientRole) return emptyGuidanceForm();
    const resolved = resolveCityCoords(user?.city || user?.birthPlace || '');
    return {
      ...emptyGuidanceForm(),
      name: user?.name || '',
      gender: user?.gender || 'Male',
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

  const [horoscope, setHoroscope] = useState(null);
  const [showForm, setShowForm] = useState(true);
  const [formError, setFormError] = useState('');

  const handleAddNewClient = () => {
    setForm(emptyGuidanceForm());
    setHoroscope(null);
    setFormError('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const compute = (input) => {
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
      const chartStyle = input.chartStyle || localStorage.getItem('astrojit_chart_style') || 'south';
      try { localStorage.setItem('astrojit_chart_style', chartStyle); } catch {}
      const h = calculateThirukanithaHoroscope({
        name: input.name.trim(),
        gender: input.gender || 'Male',
        chartStyle,
        dob: input.dob,
        dobTime: input.dobTime,
        city: cityName,
        placeName: cityName,
        lat: geo.lat,
        lon: geo.lon,
        utcOffset: geo.utcOffset,
      });
      setHoroscope(h);
      setShowForm(false);
    } catch (err) {
      console.error(`${mode} calc error:`, err);
      setFormError(err?.message || tr('Calculation failed. Please check birth details.', 'கணிப்பு தோல்வி.'));
    }
  };

  return (
    <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
      {/* Golden Sunrise Header */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm mobile-no-print">
        <CelestialDayBackdrop sunLeftPct={68} />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              <Icon className="w-3 h-3 text-[#7A1A22]" />
              {tr(cfg.badgeEn, cfg.badgeTa)}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1">
              {tr(cfg.titleEn, cfg.titleTa)}
            </h2>
            <p className="text-[11px] font-semibold text-[#6B3A18]">
              {tr('Search a saved client or enter birth details to generate your complete report.', 'வாடிக்கையாளரைத் தேடவும் அல்லது பிறப்பு விவரங்களை உள்ளிடவும்.')}
            </p>
          </div>
          {horoscope && (
            <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleAddNewClient}
                className="px-3 py-1.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-[10.5px] font-extrabold flex items-center gap-1 tap-scale"
              >
                <UserPlus className="w-3 h-3" /> {tr('Add New', 'புதியவர்')}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(!showForm)}
                className="px-3 py-1.5 rounded-xl bg-white/85 border border-[#E5C178] text-[10.5px] font-extrabold text-[#7A1A22] flex items-center gap-1 tap-scale"
              >
                <Edit3 className="w-3 h-3" /> {showForm ? tr('Hide', 'மறை') : tr('Edit', 'மாற்று')}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Client Lookup + Birth Details Form */}
      {showForm && (
        <div className="space-y-3 mobile-no-print">
          <ClientLookupBar
            onSelectClient={(c) => {
              setForm(c);
              compute(c);
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              compute(form);
            }}
            className="app-card p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#EFE2C6]">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#7A1A22]">
                {tr('Client Birth Details', 'வாடிக்கையாளர் விவரங்கள்')}
              </span>
              <button
                type="button"
                onClick={handleAddNewClient}
                className="px-2.5 py-1 rounded-lg bg-[#FFF5DF] border border-[#E5C178] text-[#7A1A22] text-[10.5px] font-extrabold flex items-center gap-1 tap-scale"
              >
                <UserPlus className="w-3 h-3" />
                {tr('Add New', 'புதியவர்')}
              </button>
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Full Name', 'முழு பெயர்')} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-sm font-bold"
              />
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
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold"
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
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-extrabold text-stone-700 block mb-1">
                  {tr('Gender', 'பாலினம்')}
                </label>
                <select
                  value={form.gender || 'Male'}
                  onChange={(e) => setForm({ ...form, gender: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900"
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
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold text-stone-900"
                >
                  <option value="south">{tr('South Indian', 'தென்னிந்திய கட்டம்')}</option>
                  <option value="north">{tr('North Indian', 'வட இந்திய கட்டம்')}</option>
                </select>
              </div>
            </div>

            <LocationHierarchyInput
              labelCountry={tr('Country', 'நாடு')}
              labelState={tr('State / Province', 'மாநிலம்')}
              labelCity={tr('City / Town *', 'ஊர் / நகரம் *')}
              cityPlaceholder={tr('Enter birth city or town', 'பிறந்த ஊரை உள்ளிடவும்')}
              country={form.country || 'India'}
              setCountry={(val) => setForm((p) => ({ ...p, country: val }))}
              state={form.state || ''}
              setState={(val) => setForm((p) => ({ ...p, state: val }))}
              city={form.city}
              setCity={(val) => setForm((p) => ({ ...p, city: val, lat: null, lon: null }))}
              required={false}
              onLocationChange={(loc) => {
                if (!loc) return;
                setForm((p) => ({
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

            {formError && (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] font-extrabold text-sm shadow flex items-center justify-center gap-2 tap-scale"
            >
              <Sparkles className="w-4 h-4" />
              {tr(cfg.ctaEn, cfg.ctaTa)}
            </button>
          </form>
        </div>
      )}

      {/* Full Website Guidance Component */}
      {horoscope && (
        <div className="mobile-module-surface">
          <Suspense fallback={<div className="py-10 text-center text-xs font-bold text-[#7A1A22] animate-pulse">Loading {cfg.titleEn}...</div>}>
            <ActiveView horoscope={horoscope} birthData={form} lang={lang} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
