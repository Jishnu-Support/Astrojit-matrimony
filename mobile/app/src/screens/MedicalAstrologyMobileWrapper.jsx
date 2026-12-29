import React, { useState, lazy, Suspense } from 'react';
import { Stethoscope, Calendar, Clock, MapPin, User, Sparkles, Edit3 } from 'lucide-react';
import { calculateThirukanithaHoroscope } from '@shared/utils/thirukanithaEngine';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import { POPULAR_CITIES } from '../data/mobileData';
import ClientLookupBar from '../components/ClientLookupBar';

const MedicalAstrologyView = lazy(() => import('@shared/components/MedicalAstrologyView'));

export default function MedicalAstrologyMobileWrapper() {
  const { user } = useAuth();
  const { lang, tr } = useLang();

  const [form, setForm] = useState({
    name: user?.name || 'Native',
    dob: user?.dob || '1998-05-15',
    dobTime: user?.dobTime || '08:30',
    city: user?.city || 'Chennai',
    lat: 13.0827,
    lon: 80.2707,
    utcOffset: 5.5,
  });

  const [horoscope, setHoroscope] = useState(null);
  const [showForm, setShowForm] = useState(true);

  const compute = (input) => {
    try {
      const h = calculateThirukanithaHoroscope({
        name: input.name || 'Native',
        dob: input.dob,
        dobTime: input.dobTime,
        city: input.city,
        placeName: input.city,
        lat: input.lat,
        lon: input.lon,
        utcOffset: input.utcOffset,
      });
      setHoroscope(h);
      setShowForm(false);
    } catch (err) {
      console.error('Medical Astrology calc error:', err);
    }
  };

  return (
    <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
      {/* Golden Sunrise Header */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm">
        <CelestialDayBackdrop sunLeftPct={68} />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              <Stethoscope className="w-3 h-3 text-teal-700" />
              {tr('Ayur Jyotish', 'மருத்துவ ஜோதிடம்')}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1">
              {tr('Medical Astrology', 'மருத்துவ ஜோதிடம்')}
            </h2>
            <p className="text-[11px] font-semibold text-[#6B3A18]">
              {tr('Search a client or enter birth details to generate the full health profile.', 'வாடிக்கையாளரைத் தேடவும் அல்லது பிறப்பு விவரங்களை உள்ளிடவும்.')}
            </p>
          </div>
          {horoscope && (
            <button
              type="button"
              onClick={() => setShowForm(!showForm)}
              className="px-3 py-1.5 rounded-xl bg-white/85 border border-[#E5C178] text-[10.5px] font-extrabold text-[#7A1A22] flex items-center gap-1 shrink-0 tap-scale"
            >
              <Edit3 className="w-3 h-3" /> {showForm ? tr('Hide', 'மறை') : tr('Edit', 'மாற்று')}
            </button>
          )}
        </div>
      </div>

      {/* Client Lookup + Birth Input Form */}
      {showForm && (
        <div className="space-y-3">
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
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                <User className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Full Name', 'முழு பெயர்')}
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-sm font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Date of Birth', 'பிறந்த தேதி')}
                </label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                  <Clock className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Birth Time', 'பிறந்த நேரம்')}
                </label>
                <input
                  type="time"
                  value={form.dobTime}
                  onChange={(e) => setForm({ ...form, dobTime: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-extrabold text-stone-700 flex items-center gap-1 mb-1">
                <MapPin className="w-3.5 h-3.5 text-[#7A1A22]" /> {tr('Birth City', 'பிறந்த ஊர்')}
              </label>
              <select
                value={form.city}
                onChange={(e) => {
                  const c = POPULAR_CITIES.find((x) => x.city === e.target.value);
                  setForm({ ...form, city: e.target.value, lat: c?.lat || 13.08, lon: c?.lon || 80.27, utcOffset: c?.utcOffset || 5.5 });
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold"
              >
                {POPULAR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}, {c.state}</option>)}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] font-extrabold text-sm shadow flex items-center justify-center gap-2 tap-scale"
            >
              <Sparkles className="w-4 h-4" />
              {tr('Generate Ayur Jyotish Health Profile', 'மருத்துவ ஜோதிட அறிக்கை உருவாக்கு')}
            </button>
          </form>
        </div>
      )}

      {/* Full Medical Astrology Component */}
      {horoscope && (
        <div className="mobile-module-surface">
          <Suspense fallback={<div className="py-10 text-center text-xs font-bold text-[#7A1A22] animate-pulse">Loading Medical Astrology...</div>}>
            <MedicalAstrologyView horoscope={horoscope} birthData={form} lang={lang} />
          </Suspense>
        </div>
      )}
    </div>
  );
}
