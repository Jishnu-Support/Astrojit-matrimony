import React, { useState } from 'react';
import {
  Compass, Heart, Calendar, Clock, Hash, Sparkles, Users, PhoneCall,
  Sun, Moon, ChevronRight, Star, Video, ShieldAlert, CheckCircle2, X
} from 'lucide-react';
import { RASI_DAILY_CARDS } from '../data/mobileData';

export default function HomeScreen({
  lang,
  user,
  panchang,
  astrologers,
  onNavigate,
  onOpenTool,
}) {
  const [selectedRasi, setSelectedRasi] = useState(null);
  const tr = (en, ta) => (lang === 'ta' ? ta : en);

  const quickTools = [
    { id: 'horoscope', icon: Compass, label: tr('Free Kundli', 'இலவச ஜாதகம்'), bg: 'bg-amber-50 text-amber-700 border-amber-200/70', action: () => onNavigate('horoscope') },
    { id: 'matchmaking', icon: Heart, label: tr('Match Making', 'திருமண பொருத்தம்'), bg: 'bg-rose-50 text-rose-700 border-rose-200/70', action: () => onOpenTool('matchmaking') },
    { id: 'panchang', icon: Calendar, label: tr('Panchangam', 'பஞ்சாங்கம்'), bg: 'bg-orange-50 text-orange-700 border-orange-200/70', action: () => onNavigate('panchang') },
    { id: 'muhurtham', icon: Clock, label: tr('Muhurtham', 'முகூர்த்தம்'), bg: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', action: () => onNavigate('panchang') },
    { id: 'numerology', icon: Hash, label: tr('Numerology', 'எண் கணிதம்'), bg: 'bg-indigo-50 text-indigo-700 border-indigo-200/70', action: () => onOpenTool('numerology') },
    { id: 'prasannam', icon: Sparkles, label: tr('Prasannam', 'பிரசன்னம்'), bg: 'bg-purple-50 text-purple-700 border-purple-200/70', action: () => onOpenTool('prasannam') },
    { id: 'matrimony', icon: Users, label: tr('Matrimony', 'மணமாலை'), bg: 'bg-pink-50 text-pink-700 border-pink-200/70', action: () => onOpenTool('matrimony') },
    { id: 'consult', icon: PhoneCall, label: tr('Live Consult', 'ஜோதிடர் ஆலோசனை'), bg: 'bg-red-50 text-[#7A1A22] border-red-200/70', action: () => onNavigate('consult') },
  ];

  const tamilLabel = lang === 'ta'
    ? (panchang?.tamilDate?.fullTa || panchang?.tamilDate?.labelTa || 'தினசரி பஞ்சாங்கம்')
    : (panchang?.tamilDate?.fullEn || panchang?.tamilDate?.labelEn || 'Daily Thirukanitha');

  const nallaNeram = panchang?.nallaNeram?.morning || panchang?.timings?.nallaNeram || '09:30 AM - 10:30 AM';
  const rahuKalam = panchang?.rahuKalam?.time || panchang?.timings?.rahuKalam || '10:30 AM - 12:00 PM';
  const yamagandam = panchang?.yamagandam?.time || panchang?.timings?.yamagandam || '03:00 PM - 04:30 PM';

  return (
    <div className="px-4 pt-4 space-y-5 screen-enter">
      {/* 1. Cosmic Hero Card (AstroSage-inspired daily digest) */}
      <div className="hero-maroon-card p-5 text-white relative overflow-hidden">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-amber-300/30 text-[10px] font-bold text-[#F6E2B3]">
              <Sun className="w-3 h-3 text-amber-300" />
              {tamilLabel}
            </div>
            <h2 className="text-lg font-extrabold mt-2 leading-tight">
              {user
                ? tr(`Vanakkam, ${user.name?.split(' ')[0] || 'Friend'}`, `வணக்கம், ${user.name?.split(' ')[0] || 'நண்பரே'}`)
                : tr('Vanakkam, Welcome to Astrojit', 'வணக்கம், Astrojit-க்கு நல்வரவு')}
            </h2>
            <p className="text-[11px] text-amber-100/80 mt-0.5">
              {panchang?.formattedDate || new Date().toDateString()} • {panchang?.city || 'Chennai'}
            </p>
          </div>
          <img src="/astrojit-emblem.webp" alt="" className="w-11 h-11 opacity-90 shrink-0" />
        </div>

        {/* Today's Tithi & Nakshatra Pill Row */}
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-xl p-2.5">
            <div className="text-[9px] uppercase tracking-wider text-amber-200/75 font-bold">
              {tr('Tithi', 'திதி')}
            </div>
            <div className="text-xs font-extrabold text-[#F6E2B3] truncate mt-0.5">
              {panchang?.tithi?.name || 'Shukla Paksha'}
            </div>
          </div>
          <div className="bg-black/20 backdrop-blur-sm border border-white/10 rounded-xl p-2.5">
            <div className="text-[9px] uppercase tracking-wider text-amber-200/75 font-bold">
              {tr('Nakshatra', 'நட்சத்திரம்')}
            </div>
            <div className="text-xs font-extrabold text-[#F6E2B3] truncate mt-0.5">
              {panchang?.nakshatra?.name || 'Loading...'}
            </div>
          </div>
        </div>

        {/* Quick Auspicious / Rahu Strip */}
        <div className="mt-3 pt-3 border-t border-white/15 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5 text-emerald-300 font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{tr('Nalla Neram:', 'நல்ல நேரம்:')} {typeof nallaNeram === 'string' ? nallaNeram : '—'}</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('panchang')}
            className="text-[#F6E2B3] font-bold flex items-center gap-0.5 tap-scale"
          >
            {tr('Full', 'முழுமை')}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Live Rahu Kalam & Yamagandam Alert Chips */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="app-card p-3 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-red-50 border border-red-200/70 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-4 h-4 text-red-600" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-stone-400">{tr('Rahu Kalam', 'ராகு காலம்')}</div>
            <div className="text-xs font-extrabold text-stone-800 truncate">{typeof rahuKalam === 'string' ? rahuKalam : '—'}</div>
          </div>
        </div>
        <div className="app-card p-3 flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200/70 flex items-center justify-center shrink-0">
            <Moon className="w-4 h-4 text-amber-600" />
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase text-stone-400">{tr('Yamagandam', 'எமகண்டம்')}</div>
            <div className="text-xs font-extrabold text-stone-800 truncate">{typeof yamagandam === 'string' ? yamagandam : '—'}</div>
          </div>
        </div>
      </div>

      {/* 3. AstroSage-Style 8-Icon Quick Services Grid */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-extrabold text-stone-900">
            {tr('Vedic Astrology Services', 'வேத ஜோதிட சேவைகள்')}
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('more')}
            className="text-xs font-bold text-[#7A1A22] tap-scale"
          >
            {tr('See All', 'அனைத்தும்')}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2.5">
          {quickTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={tool.action}
                className="app-card p-2.5 flex flex-col items-center text-center gap-1.5 tap-scale"
              >
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center ${tool.bg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold text-stone-800 leading-tight line-clamp-2">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Daily Rasi Palan (Horoscope) Swipeable Carousel */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">
              {tr('Daily Rasi Palan', 'இன்றைய ராசிபலன்')}
            </h3>
            <p className="text-[11px] text-stone-500">
              {tr('Tap your moon sign for today’s forecast', 'இன்றைய பலனை அறிய உங்கள் ராசியைத் தட்டவும்')}
            </p>
          </div>
        </div>
        <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
          {RASI_DAILY_CARDS.map((rasi) => (
            <button
              key={rasi.id}
              type="button"
              onClick={() => setSelectedRasi(rasi)}
              className="shrink-0 w-24 app-card-warm p-3 flex flex-col items-center text-center tap-scale"
            >
              <div className="w-10 h-10 rounded-full bg-[#7A1A22]/10 text-[#7A1A22] flex items-center justify-center text-xl font-bold mb-1.5">
                {rasi.symbol}
              </div>
              <div className="text-xs font-extrabold text-stone-900 leading-tight">
                {lang === 'ta' ? rasi.ta : rasi.en}
              </div>
              <div className="text-[10px] text-stone-500">{rasi.sub}</div>
              <div className="mt-1.5 inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700">
                <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                {rasi.rating}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 5. Live Astrologers Strip */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <div>
            <h3 className="text-sm font-extrabold text-stone-900">
              {tr('Talk to Verified Astrologers', 'அனுபவமிக்க ஜோதிடர்களுடன் பேச')}
            </h3>
            <p className="text-[11px] text-stone-500">
              {tr('Instant Google Meet & chat consultations', 'நேரடி Google Meet மற்றும் உரையாடல் ஆலோசனை')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('consult')}
            className="text-xs font-bold text-[#7A1A22] tap-scale"
          >
            {tr('View All', 'அனைத்தும்')}
          </button>
        </div>

        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4">
          {(astrologers?.length ? astrologers : [
            { id: 'demo1', name: 'Balaji Astrologer', specialization: 'Thirukanitha & Matchmaking', experience: '15 yrs', fee: 499, isOnline: true },
            { id: 'demo2', name: 'Dharshan R', specialization: 'Vedic & Prasannam', experience: '10 yrs', fee: 399, isOnline: true },
          ]).slice(0, 6).map((astro) => (
            <div key={astro.id || astro.username} className="shrink-0 w-44 app-card p-3.5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7A1A22] to-[#B02B36] text-[#F6E2B3] font-extrabold text-base flex items-center justify-center shadow-sm">
                    {(astro.name || 'A').charAt(0).toUpperCase()}
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold ${
                    astro.isOnline !== false ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-stone-100 text-stone-500'
                  }`}>
                    {astro.isOnline !== false ? tr('● Online', '● ஆன்லைன்') : tr('Busy', 'பிஸி')}
                  </span>
                </div>
                <div className="text-xs font-extrabold text-stone-900 truncate">{astro.name}</div>
                <div className="text-[10px] text-stone-500 truncate mt-0.5">
                  {astro.specialization || tr('Vedic Astrology', 'வேத ஜோதிடம்')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('consult')}
                className="mt-3 w-full py-2 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-[11px] font-bold flex items-center justify-center gap-1.5 tap-scale"
              >
                <Video className="w-3.5 h-3.5" />
                {tr('Book Session', 'முன்பதிவு')}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Daily Rasi Palan Bottom Sheet */}
      {selectedRasi && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setSelectedRasi(null)}
        >
          <div
            className="w-full max-w-md bg-[#FFFDF8] rounded-t-3xl p-5 pb-8 shadow-2xl sheet-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#7A1A22] text-[#F6E2B3] text-2xl flex items-center justify-center shadow">
                  {selectedRasi.symbol}
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-stone-900">
                    {lang === 'ta' ? selectedRasi.ta : `${selectedRasi.en} (${selectedRasi.sub})`}
                  </h4>
                  <div className="text-xs text-stone-500">
                    {tr('Today’s Daily Horoscope', 'இன்றைய தினசரி ராசிபலன்')}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRasi(null)}
                className="p-2 rounded-full bg-stone-100 text-stone-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-stone-700 leading-relaxed bg-[#FAF6EE] border border-[#EFE5D3] rounded-2xl p-4">
              {lang === 'ta' ? selectedRasi.predTa : selectedRasi.predEn}
            </p>

            <div className="grid grid-cols-3 gap-2.5 mt-4">
              <div className="app-card p-2.5 text-center">
                <div className="text-[10px] font-bold text-stone-400 uppercase">{tr('Lucky No', 'அதிர்ஷ்ட எண்')}</div>
                <div className="text-sm font-extrabold text-[#7A1A22] mt-0.5">{selectedRasi.luckyNo}</div>
              </div>
              <div className="app-card p-2.5 text-center">
                <div className="text-[10px] font-bold text-stone-400 uppercase">{tr('Lucky Color', 'அதிர்ஷ்ட நிறம்')}</div>
                <div className="text-xs font-extrabold text-stone-800 mt-1 truncate">{selectedRasi.color}</div>
              </div>
              <div className="app-card p-2.5 text-center">
                <div className="text-[10px] font-bold text-stone-400 uppercase">{tr('Score', 'மதிப்பெண்')}</div>
                <div className="text-sm font-extrabold text-amber-600 mt-0.5">★ {selectedRasi.rating}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
