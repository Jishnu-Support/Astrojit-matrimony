import React, { useState, useEffect } from 'react';
import {
  Calendar, MapPin, Sun, Sunrise, Sunset, ShieldAlert, CheckCircle2,
  ChevronLeft, ChevronRight, Sparkles, Compass
} from 'lucide-react';
import { API } from '@shared/api';
import { POPULAR_CITIES } from '../data/mobileData';

export default function PanchangScreen({ lang, initialData }) {
  const tr = (en, ta) => (lang === 'ta' ? ta : en);

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [city, setCity] = useState('Chennai');
  const [data, setData] = useState(initialData || null);
  const [loading, setLoading] = useState(false);

  const fetchPanchang = async (targetDate, targetCity) => {
    setLoading(true);
    try {
      const cityObj = POPULAR_CITIES.find((c) => c.city === targetCity) || POPULAR_CITIES[0];
      const res = await API.getPanchangam(targetDate, {
        city: cityObj.city,
        lat: cityObj.lat,
        lon: cityObj.lon,
        utcOffset: cityObj.utcOffset,
        reckoning: 'thirukanitha',
      });
      setData(res);
    } catch (err) {
      console.error('Panchang fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPanchang(date, city);
  }, [date, city]);

  const shiftDay = (delta) => {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + delta);
    setDate(d.toISOString().split('T')[0]);
  };

  const renderVal = (v) => {
    if (!v) return '—';
    if (typeof v === 'string') return v;
    if (typeof v === 'object') return v.time || v.name || v.morning || v.label || JSON.stringify(v);
    return String(v);
  };

  return (
    <div className="px-4 pt-4 space-y-4 screen-enter">
      {/* Date & City Selector Header */}
      <div className="hero-maroon-card p-4 text-white">
        <div className="flex items-center justify-between gap-2 mb-3">
          <button
            type="button"
            onClick={() => shiftDay(-1)}
            className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center tap-scale"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center flex-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-200/80">
              {lang === 'ta'
                ? (data?.tamilDate?.fullTa || 'திருக்கணித பஞ்சாங்கம்')
                : (data?.tamilDate?.fullEn || 'Thirukanitha Panchangam')}
            </div>
            <div className="text-sm font-extrabold text-[#F6E2B3] mt-0.5">
              {data?.formattedDate || date}
            </div>
          </div>
          <button
            type="button"
            onClick={() => shiftDay(1)}
            className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center tap-scale"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-stone-900">
          <div className="bg-white/95 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#7A1A22] shrink-0" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full text-xs font-bold bg-transparent focus:outline-none"
            />
          </div>
          <div className="bg-white/95 rounded-xl px-3 py-1.5 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#7A1A22] shrink-0" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full text-xs font-bold bg-transparent focus:outline-none"
            >
              {POPULAR_CITIES.map((c) => (
                <option key={c.city} value={c.city}>{c.city}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading && (
        <div className="text-center py-3 text-xs font-bold text-[#7A1A22] animate-pulse">
          {tr('Calculating exact Panchangam...', 'துல்லியமான பஞ்சாங்கம் கணிக்கப்படுகிறது...')}
        </div>
      )}

      {/* Sunrise / Sunset Strip */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="app-card-warm p-3 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <Sunrise className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-stone-400">{tr('Sunrise', 'சூரிய உதயம்')}</div>
            <div className="text-xs font-extrabold text-stone-900">
              {data?.sunMoonTimes?.sunrise || data?.astronomicalData?.sunrise || '06:08 AM'}
            </div>
          </div>
        </div>
        <div className="app-card-warm p-3 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center">
            <Sunset className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-stone-400">{tr('Sunset', 'சூரிய அஸ்தமனம்')}</div>
            <div className="text-xs font-extrabold text-stone-900">
              {data?.sunMoonTimes?.sunset || data?.astronomicalData?.sunset || '05:54 PM'}
            </div>
          </div>
        </div>
      </div>

      {/* 5 Limbs of Panchangam */}
      <div className="app-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Sun className="w-4 h-4 text-[#E07A16]" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-800">
            {tr('Panchanga — Five Sacred Limbs', 'பஞ்சாங்கம் — ஐந்து அங்கங்கள்')}
          </h3>
        </div>
        <div className="divide-y divide-[#F3ECE0] text-xs">
          {[
            [tr('Vaar (Day)', 'கிழமை'), renderVal(data?.vaar?.name || data?.weekday?.name)],
            [tr('Tithi', 'திதி'), renderVal(data?.tithi?.name)],
            [tr('Nakshatra', 'நட்சத்திரம்'), renderVal(data?.nakshatra?.name)],
            [tr('Yoga', 'யோகம்'), renderVal(data?.yoga?.name)],
            [tr('Karana', 'கரணம்'), renderVal(data?.karana?.name)],
            [tr('Amirthathi Yogam', 'அமிர்தாதி யோகம்'), renderVal(data?.amirthathiYogam)],
            [tr('Nokku Naal', 'நோக்கு நாள்'), renderVal(data?.nokkuNaal)],
          ].map(([label, val]) => (
            <div key={label} className="py-2.5 flex items-center justify-between gap-3">
              <span className="font-semibold text-stone-500">{label}</span>
              <span className="font-extrabold text-stone-900 text-right">{val}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Auspicious Timings */}
      <div className="app-card p-4 border-l-4 border-l-emerald-600">
        <div className="flex items-center gap-2 mb-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
            {tr('Auspicious Timings (Subha Muhurtham)', 'சுப நேரங்கள் (நல்ல நேரம்)')}
          </h3>
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-500 font-semibold">{tr('Nalla Neram (AM)', 'நல்ல நேரம் (காலை)')}</span>
            <span className="font-extrabold text-emerald-700">{renderVal(data?.nallaNeram?.morning || data?.nallaNeram)}</span>
          </div>
          {data?.nallaNeram?.evening && (
            <div className="flex justify-between">
              <span className="text-stone-500 font-semibold">{tr('Nalla Neram (PM)', 'நல்ல நேரம் (மாலை)')}</span>
              <span className="font-extrabold text-emerald-700">{renderVal(data.nallaNeram.evening)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-stone-500 font-semibold">{tr('Gowri Nalla Neram', 'கௌரி நல்ல நேரம்')}</span>
            <span className="font-extrabold text-emerald-700">{renderVal(data?.gowriNallaNeram?.morning || data?.gowriNallaNeram)}</span>
          </div>
        </div>
      </div>

      {/* Inauspicious Timings */}
      <div className="app-card p-4 border-l-4 border-l-red-600">
        <div className="flex items-center gap-2 mb-2.5">
          <ShieldAlert className="w-4 h-4 text-red-600" />
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-red-800">
            {tr('Inauspicious Timings (Avoid)', 'தவிர்க்க வேண்டிய நேரங்கள்')}
          </h3>
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-stone-500 font-semibold">{tr('Rahu Kalam', 'ராகு காலம்')}</span>
            <span className="font-extrabold text-red-700">{renderVal(data?.rahuKalam)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 font-semibold">{tr('Yamagandam', 'எமகண்டம்')}</span>
            <span className="font-extrabold text-amber-700">{renderVal(data?.yamagandam)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-stone-500 font-semibold">{tr('Gulika Kalam', 'குளிகை')}</span>
            <span className="font-extrabold text-stone-700">{renderVal(data?.gulikaKalam)}</span>
          </div>
          {data?.soolam && (
            <div className="flex justify-between pt-1 border-t border-stone-100">
              <span className="text-stone-500 font-semibold">{tr('Soolam', 'சூலம்')}</span>
              <span className="font-extrabold text-stone-800">{renderVal(data.soolam.direction || data.soolam)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
