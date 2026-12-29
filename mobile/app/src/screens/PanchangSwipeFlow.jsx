import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar, MapPin, Sun, Sunrise, Sunset, ShieldAlert, CheckCircle2,
  ChevronLeft, ChevronRight, Star, Sparkles
} from 'lucide-react';
import { API } from '@shared/api';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import { POPULAR_CITIES, RASI_DAILY_CARDS } from '../data/mobileData';
import { RASI_NAMES_6 } from '@shared/utils/dailyRasiPalanEngine';
import { localizePanchangValue } from '@shared/utils/multiLangDict';
import SwipePager from '../components/SwipePager';

export default function PanchangSwipeFlow({
  initialData,
  onOpenFullWebsiteModule,
  onRegisterNav,
}) {
  const { lang, tr } = useLang();

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [city, setCity] = useState('Chennai');
  const [data, setData] = useState(initialData || null);
  const [loading, setLoading] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  const tabs = useMemo(() => [
    { id: 'limbs', label: tr('5 Limbs', '5 அங்கங்கள்'), desc: tr('Tithi, Nakshatra, Yoga, Karana & Vaar', 'திதி, நட்சத்திரம், யோகம், கரணம் & கிழமை') },
    { id: 'timings', label: tr('Timings', 'நேரங்கள்'), desc: tr('Nalla Neram, Gowri, Rahu & Yamagandam', 'நல்ல நேரம், கௌரி, ராகு & எமகண்டம்') },
    { id: 'rasi', label: tr('Rasi Palan', 'ராசிபலன்'), desc: tr('Today’s 12-Sign daily forecast', 'இன்றைய 12 ராசிகளின் தினசரி பலன்') },
    { id: 'full', label: tr('Full Sheet', 'முழு அட்டவணை'), desc: tr('Hora, Lagna transitions & Muhurtham', 'ஹோரை, லக்ன மாற்றம் & முகூர்த்தம்') },
  ], [lang]);

  useEffect(() => {
    onRegisterNav?.({
      stepTitle: `${city} • ${tabs[slideIdx]?.label || ''}`,
      canStepBack: slideIdx > 0,
      onStepBack: slideIdx > 0 ? () => setSlideIdx((i) => Math.max(0, i - 1)) : null,
      rightDrawer: {
        title: tr('Panchangam Sub-Modules', 'பஞ்சாங்க துணை பிரிவுகள்'),
        items: tabs.map((t, idx) => ({
          id: t.id,
          label: t.label,
          desc: t.desc,
          active: slideIdx === idx,
          onClick: () => setSlideIdx(idx),
        })),
        footerAction: {
          label: tr('Open Full Panchangam & Muhurtham', 'முழு பஞ்சாங்கம் & முகூர்த்தம்'),
          onClick: onOpenFullWebsiteModule,
        },
      },
    });
  }, [city, slideIdx, tabs, lang]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const cityObj = POPULAR_CITIES.find((c) => c.city === city) || POPULAR_CITIES[0];
    API.getPanchangam(date, {
      city: cityObj.city,
      lat: cityObj.lat,
      lon: cityObj.lon,
      utcOffset: cityObj.utcOffset,
      reckoning: 'thirukanitha',
    })
      .then((res) => { if (active) setData(res); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [date, city]);

  const shiftDay = (delta) => {
    const d = new Date(`${date}T12:00:00`);
    d.setDate(d.getDate() + delta);
    setDate(d.toISOString().split('T')[0]);
  };

  const renderVal = (v) => {
    if (!v) return '—';
    if (typeof v === 'string') return v;
    if (typeof v === 'object') return v.time || v.name || v.morning || v.label || '—';
    return String(v);
  };

  return (
    <div className="screen-enter">
      {/* Compact Sunrise Date & City Selector */}
      <div className="px-3.5 pt-3 pb-2">
        <div className="relative rounded-2xl overflow-hidden border border-[#E9C884] p-3 shadow-xs">
          <CelestialDayBackdrop sunLeftPct={65} />
          <div className="relative z-10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button type="button" onClick={() => shiftDay(-1)} className="w-8 h-8 rounded-xl bg-white/80 text-[#7A1A22] flex items-center justify-center tap-scale">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div className="text-center flex-1 min-w-0">
                <div className="text-[10px] font-extrabold text-[#7A1A22] truncate">
                  {lang === 'ta'
                    ? (data?.tamilDate?.fullTa || 'திருக்கணித பஞ்சாங்கம்')
                    : lang === 'en'
                    ? (data?.tamilDate?.fullEn || 'Thirukanitha Panchangam')
                    : localizePanchangValue(data?.tamilDate?.fullEn || tr('Thirukanitha Daily Panchangam', 'திருக்கணித பஞ்சாங்கம்'), lang)}
                </div>
                <div className="text-xs font-black text-[#4A1419] truncate">{data?.formattedDate || date}</div>
              </div>
              <button type="button" onClick={() => shiftDay(1)} className="w-8 h-8 rounded-xl bg-white/80 text-[#7A1A22] flex items-center justify-center tap-scale">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white/90 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#7A1A22] shrink-0" />
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full text-[11px] font-bold bg-transparent focus:outline-none" />
              </div>
              <div className="bg-white/90 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#7A1A22] shrink-0" />
                <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full text-[11px] font-bold bg-transparent focus:outline-none">
                  {POPULAR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Swipe Pager for Sub-Modules */}
      <SwipePager tabs={tabs} activeIndex={slideIdx} onChangeIndex={setSlideIdx}>
        {/* SLIDE 1: 5 SACRED LIMBS */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="app-card-warm p-3 flex items-center gap-2.5">
              <Sunrise className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <div className="text-[9px] font-bold uppercase text-stone-500">{tr('Sunrise', 'சூரிய உதயம்')}</div>
                <div className="text-xs font-extrabold text-stone-900">{data?.sunMoonTimes?.sunrise || '06:28 AM'}</div>
              </div>
            </div>
            <div className="app-card-warm p-3 flex items-center gap-2.5">
              <Sunset className="w-5 h-5 text-orange-600 shrink-0" />
              <div>
                <div className="text-[9px] font-bold uppercase text-stone-500">{tr('Sunset', 'சூரிய அஸ்தமனம்')}</div>
                <div className="text-xs font-extrabold text-stone-900">{data?.sunMoonTimes?.sunset || '05:49 PM'}</div>
              </div>
            </div>
          </div>

          <div className="app-card p-4 divide-y divide-[#F3ECE0] text-xs">
            {[
              [tr('Vaar (Day)', 'கிழமை'), renderVal(data?.vaar?.name || data?.weekday?.name)],
              [tr('Tithi', 'திதி'), renderVal(data?.tithi?.name)],
              [tr('Nakshatra', 'நட்சத்திரம்'), renderVal(data?.nakshatra?.name)],
              [tr('Yoga', 'யோகம்'), renderVal(data?.yoga?.name)],
              [tr('Karana', 'கரணம்'), renderVal(data?.karana?.name)],
              [tr('Amirthathi Yogam', 'அமிர்தாதி யோகம்'), renderVal(data?.amirthathiYogam)],
              [tr('Nokku Naal', 'நோக்கு நாள்'), renderVal(data?.nokkuNaal)],
            ].map(([k, v]) => (
              <div key={k} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-semibold text-stone-500">{k}</span>
                <span className="font-extrabold text-stone-900 text-right">{loading ? '...' : v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* SLIDE 2: AUSPICIOUS & INAUSPICIOUS TIMINGS */}
        <div className="space-y-3">
          <div className="app-card p-4 border-l-4 border-l-emerald-600 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-emerald-800 uppercase text-[11px]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {tr('Auspicious Timings (Subha)', 'சுப நேரங்கள்')}
            </div>
            <div className="flex justify-between"><span className="text-stone-500 font-semibold">{tr('Nalla Neram (AM)', 'நல்ல நேரம் (காலை)')}</span><span className="font-extrabold text-emerald-700">{renderVal(data?.nallaNeram?.morning || data?.nallaNeram)}</span></div>
            {data?.nallaNeram?.evening && <div className="flex justify-between"><span className="text-stone-500 font-semibold">{tr('Nalla Neram (PM)', 'நல்ல நேரம் (மாலை)')}</span><span className="font-extrabold text-emerald-700">{renderVal(data.nallaNeram.evening)}</span></div>}
            <div className="flex justify-between"><span className="text-stone-500 font-semibold">{tr('Gowri Nalla Neram', 'கௌரி நல்ல நேரம்')}</span><span className="font-extrabold text-emerald-700">{renderVal(data?.gowriNallaNeram?.morning || data?.gowriNallaNeram)}</span></div>
          </div>

          <div className="app-card p-4 border-l-4 border-l-red-600 space-y-2 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-red-800 uppercase text-[11px]">
              <ShieldAlert className="w-4 h-4 text-red-600" />
              {tr('Inauspicious Timings (Avoid)', 'தவிர்க்க வேண்டிய நேரங்கள்')}
            </div>
            <div className="flex justify-between"><span className="text-stone-500 font-semibold">{tr('Rahu Kalam', 'ராகு காலம்')}</span><span className="font-extrabold text-red-700">{renderVal(data?.rahuKalam)}</span></div>
            <div className="flex justify-between"><span className="text-stone-500 font-semibold">{tr('Yamagandam', 'எமகண்டம்')}</span><span className="font-extrabold text-amber-700">{renderVal(data?.yamagandam)}</span></div>
            <div className="flex justify-between"><span className="text-stone-500 font-semibold">{tr('Gulika Kalam', 'குளிகை')}</span><span className="font-extrabold text-stone-700">{renderVal(data?.gulikaKalam)}</span></div>
            {data?.soolam && <div className="flex justify-between pt-1 border-t border-stone-100"><span className="text-stone-500 font-semibold">{tr('Soolam', 'சூலம்')}</span><span className="font-extrabold text-stone-900">{renderVal(data.soolam.direction || data.soolam)}</span></div>}
          </div>
        </div>

        {/* SLIDE 3: 12 RASI DAILY FORECAST */}
        <div className="space-y-2">
          {RASI_DAILY_CARDS.map((r, idx) => (
            <div key={r.id} className="app-card p-3 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FAF3E3] text-[#7A1A22] flex items-center justify-center text-xl font-bold shrink-0">
                {r.symbol}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#4A1419] truncate">
                    {RASI_NAMES_6?.[idx]?.[lang] || (lang === 'ta' ? r.ta : `${r.en} (${r.sub})`)}
                  </span>
                  <span className="text-[10px] font-bold text-amber-600 flex items-center gap-0.5 shrink-0"><Star className="w-3 h-3 fill-amber-500 text-amber-500" /> {r.rating}</span>
                </div>
                <p className="text-[11px] text-stone-600 leading-snug mt-0.5">{tr(r.predEn, r.predTa)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* SLIDE 4: FULL PANCHANGAM & MUHURTHAM SHEET */}
        <div className="app-card-warm p-5 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#7A1A22] text-[#F6E2B3] mx-auto flex items-center justify-center shadow">
            <Sparkles className="w-6 h-6" />
          </div>
          <h4 className="text-base font-black text-[#4A1419]">
            {tr('Full Panchangam, Hora & Muhurtham', 'முழு பஞ்சாங்கம், ஹோரை & முகூர்த்தம்')}
          </h4>
          <p className="text-xs text-stone-600 leading-relaxed">
            {tr('Open the complete interactive Panchangam table, Lagna transitions, and WhatsApp share sheet.', 'முழு பஞ்சாங்க அட்டவணை, லக்ன மாற்றங்கள் மற்றும் வாட்ஸ்அப் பகிர்வுக்கு முழு பக்கத்தைத் திறக்கவும்.')}
          </p>
          <button
            type="button"
            onClick={onOpenFullWebsiteModule}
            className="w-full py-3.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-sm shadow tap-scale"
          >
            {tr('Open Full Panchangam View', 'முழு பஞ்சாங்கத்தைத் திற')}
          </button>
        </div>
      </SwipePager>
    </div>
  );
}
