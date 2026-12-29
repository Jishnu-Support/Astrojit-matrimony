import React, { useState } from 'react';
import { Heart, ArrowLeft, Sparkles, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { API } from '@shared/api';
import { POPULAR_CITIES } from '../data/mobileData';

export default function MatchMakingScreen({ lang, onBack }) {
  const tr = (en, ta) => (lang === 'ta' ? ta : en);

  const [boy, setBoy] = useState({ name: 'Arjun', dob: '1996-04-12', dobTime: '09:15', city: 'Chennai', lat: 13.0827, lon: 80.2707 });
  const [girl, setGirl] = useState({ name: 'Priya', dob: '1998-08-22', dobTime: '07:45', city: 'Coimbatore', lat: 11.0168, lon: 76.9558 });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCalculate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await API.calculateMatch(
        { ...boy, time: boy.dobTime },
        { ...girl, time: girl.dobTime }
      );
      setReport(res);
    } catch (err) {
      setError(err?.message || tr('Could not compute compatibility.', 'பொருத்தம் கணிக்க முடியவில்லை.'));
    } finally {
      setLoading(false);
    }
  };

  const poruthams = report?.poruthams || report?.tamilPorutham?.poruthams || report?.checks || [];
  const totalScore = report?.totalScore ?? report?.tamilPorutham?.score ?? report?.score ?? null;
  const maxScore = report?.maxScore ?? 10;

  return (
    <div className="px-4 pt-4 space-y-4 screen-enter">
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-xl bg-white border border-[#EFE5D3] flex items-center justify-center text-[#7A1A22] tap-scale"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-base font-extrabold text-stone-900">
            {tr('Marriage Match Making', 'திருமண பொருத்தம் (10 பொருத்தம்)')}
          </h2>
          <p className="text-[11px] text-stone-500">
            {tr('10 Porutham, Paavasamyam & Dosha check', 'தச பொருத்தம், பாவசாமியம் & தோஷ பரிசோதனை')}
          </p>
        </div>
      </div>

      <form onSubmit={handleCalculate} className="space-y-3">
        {/* Boy Card */}
        <div className="app-card p-3.5 space-y-2 border-l-4 border-l-blue-600">
          <div className="text-xs font-extrabold text-blue-800 uppercase tracking-wider">
            {tr('Groom (Boy) Details', 'மணமகன் விவரம்')}
          </div>
          <input
            type="text"
            value={boy.name}
            onChange={(e) => setBoy({ ...boy, name: e.target.value })}
            placeholder={tr('Boy Name', 'மணமகன் பெயர்')}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={boy.dob}
              onChange={(e) => setBoy({ ...boy, dob: e.target.value })}
              className="px-2 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[11px] font-bold"
            />
            <input
              type="time"
              value={boy.dobTime}
              onChange={(e) => setBoy({ ...boy, dobTime: e.target.value })}
              className="px-2 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[11px] font-bold"
            />
            <select
              value={boy.city}
              onChange={(e) => {
                const c = POPULAR_CITIES.find((x) => x.city === e.target.value);
                setBoy({ ...boy, city: e.target.value, lat: c?.lat || 13.08, lon: c?.lon || 80.27 });
              }}
              className="px-2 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[11px] font-bold"
            >
              {POPULAR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
            </select>
          </div>
        </div>

        {/* Girl Card */}
        <div className="app-card p-3.5 space-y-2 border-l-4 border-l-rose-600">
          <div className="text-xs font-extrabold text-rose-800 uppercase tracking-wider">
            {tr('Bride (Girl) Details', 'மணமகள் விவரம்')}
          </div>
          <input
            type="text"
            value={girl.name}
            onChange={(e) => setGirl({ ...girl, name: e.target.value })}
            placeholder={tr('Girl Name', 'மணமகள் பெயர்')}
            className="w-full px-3 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-bold"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="date"
              value={girl.dob}
              onChange={(e) => setGirl({ ...girl, dob: e.target.value })}
              className="px-2 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[11px] font-bold"
            />
            <input
              type="time"
              value={girl.dobTime}
              onChange={(e) => setGirl({ ...girl, dobTime: e.target.value })}
              className="px-2 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[11px] font-bold"
            />
            <select
              value={girl.city}
              onChange={(e) => {
                const c = POPULAR_CITIES.find((x) => x.city === e.target.value);
                setGirl({ ...girl, city: e.target.value, lat: c?.lat || 11.01, lon: c?.lon || 76.95 });
              }}
              className="px-2 py-2 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-[11px] font-bold"
            >
              {POPULAR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
            </select>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#B02B36] text-[#F6E2B3] font-extrabold text-sm flex items-center justify-center gap-2 shadow-md tap-scale"
        >
          <Heart className="w-4 h-4 fill-[#F6E2B3]" />
          {loading ? tr('Checking Compatibility...', 'பொருத்தம் பார்க்கிறது...') : tr('Check Marriage Match', 'திருமண பொருத்தம் பார்க்க')}
        </button>
      </form>

      {/* Compatibility Result */}
      {report && (
        <div className="space-y-3">
          <div className="hero-maroon-card p-5 text-white text-center">
            <div className="text-[10px] font-bold uppercase tracking-widest text-amber-200/80">
              {tr('Compatibility Verdict', 'பொருத்த முடிவு')}
            </div>
            <div className="text-4xl font-black text-[#F6E2B3] my-1.5">
              {totalScore !== null ? `${totalScore} / ${maxScore}` : (report.verdict || 'Calculated')}
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-amber-100">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              {report.verdict || report.recommendation || tr('Detailed Porutham Report Ready', 'விரிவான பொருத்த அறிக்கை தயார்')}
            </div>
          </div>

          {Array.isArray(poruthams) && poruthams.length > 0 && (
            <div className="app-card p-3.5 divide-y divide-[#F3ECE0]">
              {poruthams.map((p, idx) => {
                const matched = p.matched ?? p.status === 'Pass' ?? p.score > 0;
                return (
                  <div key={idx} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-stone-900">{p.name || p.title}</div>
                      {p.description && <div className="text-[10px] text-stone-500 mt-0.5">{p.description}</div>}
                    </div>
                    <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                      matched ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}>
                      {matched ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      {matched ? tr('Match', 'பொருந்தும்') : tr('No', 'இல்லை')}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
