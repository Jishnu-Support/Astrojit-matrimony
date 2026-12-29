import React, { useState, useMemo } from 'react';
import { ArrowLeft, Hash, Sparkles } from 'lucide-react';
import { computeChaldeanNumerology } from '@shared/utils/thirukanithaEngine';

export default function NumerologyScreen({ lang, user, onBack }) {
  const tr = (en, ta) => (lang === 'ta' ? ta : en);
  const [name, setName] = useState(user?.name || 'Dharshan');
  const [dob, setDob] = useState(user?.dob || '1998-05-15');

  const result = useMemo(() => {
    try {
      return computeChaldeanNumerology(name || 'Astrojit', dob || '1998-05-15');
    } catch {
      return null;
    }
  }, [name, dob]);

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
            {tr('Chaldean Numerology', 'சால்டியன் எண் கணிதம்')}
          </h2>
          <p className="text-[11px] text-stone-500">
            {tr('Name vibration, Destiny & Birth number analysis', 'பெயர் அதிர்வு, பிறப்பு & விதி எண் கணிப்பு')}
          </p>
        </div>
      </div>

      <div className="app-card p-4 space-y-3">
        <div>
          <label className="text-[10px] font-bold uppercase text-stone-400 block mb-1">{tr('Full Name', 'முழு பெயர்')}</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-sm font-bold"
          />
        </div>
        <div>
          <label className="text-[10px] font-bold uppercase text-stone-400 block mb-1">{tr('Date of Birth', 'பிறந்த தேதி')}</label>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-sm font-bold"
          />
        </div>
      </div>

      {result && (
        <div className="space-y-3">
          <div className="hero-maroon-card p-5 text-white grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[10px] uppercase text-amber-200/80 font-bold">{tr('Name No', 'பெயர் எண்')}</div>
              <div className="text-3xl font-black text-[#F6E2B3] mt-1">{result.nameNumber ?? result.compound ?? '—'}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-amber-200/80 font-bold">{tr('Birth No', 'பிறப்பு எண்')}</div>
              <div className="text-3xl font-black text-[#F6E2B3] mt-1">{result.birthNumber ?? result.psychicNumber ?? '—'}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-amber-200/80 font-bold">{tr('Destiny', 'விதி எண்')}</div>
              <div className="text-3xl font-black text-[#F6E2B3] mt-1">{result.destinyNumber ?? result.lifePathNumber ?? '—'}</div>
            </div>
          </div>

          <div className="app-card p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-extrabold text-[#7A1A22]">
              <Sparkles className="w-4 h-4 text-[#E07A16]" />
              {tr('Vedic Planetary Resonance', 'கிரக அதிர்வு & பலன்கள்')}
            </div>
            {result.compound && (
              <div className="flex justify-between py-1.5 border-b border-[#F3ECE0]">
                <span className="text-stone-500 font-semibold">{tr('Compound Number', 'கூட்டு எண்')}</span>
                <span className="font-extrabold text-stone-900">{result.compound}</span>
              </div>
            )}
            {result.rulingPlanet && (
              <div className="flex justify-between py-1.5 border-b border-[#F3ECE0]">
                <span className="text-stone-500 font-semibold">{tr('Ruling Planet', 'ஆளும் கிரகம்')}</span>
                <span className="font-extrabold text-stone-900">{result.rulingPlanet}</span>
              </div>
            )}
            {result.luckyColors && (
              <div className="flex justify-between py-1.5 border-b border-[#F3ECE0]">
                <span className="text-stone-500 font-semibold">{tr('Lucky Colors', 'அதிர்ஷ்ட நிறங்கள்')}</span>
                <span className="font-extrabold text-stone-900 text-right">
                  {Array.isArray(result.luckyColors) ? result.luckyColors.join(', ') : result.luckyColors}
                </span>
              </div>
            )}
            {result.meaning && (
              <p className="text-stone-600 leading-relaxed pt-1">{result.meaning}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
