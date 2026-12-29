import React, { useState, useEffect, useMemo } from 'react';
import { Hash, Sparkles, ArrowRight, Edit3 } from 'lucide-react';
import { computeChaldeanNumerology } from '@shared/utils/thirukanithaEngine';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import SwipePager from '../components/SwipePager';

export default function NumerologySwipeFlow({ onOpenFullWebsiteModule, onRegisterNav }) {
  const { user } = useAuth();
  const { lang, tr } = useLang();

  const [step, setStep] = useState(1);
  const [slideIdx, setSlideIdx] = useState(0);
  const [name, setName] = useState(user?.name || 'Dharshan');
  const [dob, setDob] = useState(user?.dob || '1998-05-15');
  const [dobTime, setDobTime] = useState(user?.dobTime || '08:30');

  const tabs = useMemo(() => [
    { id: 'numbers', label: tr('Core Numbers', 'முக்கிய எண்கள்'), desc: tr('Name, Birth & Destiny vibrations', 'பெயர், பிறப்பு & விதி எண்கள்') },
    { id: 'resonance', label: tr('Planet & Colors', 'கிரகம் & நிறம்'), desc: tr('Ruling planet & lucky colors', 'ஆளும் கிரகம் & அதிர்ஷ்ட நிறங்கள்') },
    { id: 'full', label: tr('Name & Vehicle', 'பெயர் & வாகனம்'), desc: tr('Full name correction & vehicle plate', 'பெயர் திருத்தம் & வாகன எண்') },
  ], [lang]);

  useEffect(() => {
    onRegisterNav?.({
      stepTitle: step === 1
        ? tr('Step 1 of 2 • Name & DOB', 'படி 1/2 • பெயர் & பிறந்த தேதி')
        : `${name} • ${tabs[slideIdx]?.label || ''}`,
      canStepBack: step === 2,
      onStepBack: step === 2 ? () => setStep(1) : null,
      rightDrawer: {
        title: tr('Numerology Sub-Modules', 'எண் கணித பிரிவுகள்'),
        items: step === 2
          ? [
              ...tabs.map((t, idx) => ({ id: t.id, label: t.label, desc: t.desc, active: slideIdx === idx, onClick: () => setSlideIdx(idx) })),
              { id: 'edit', label: tr('Edit Name / DOB (Step 1)', 'பெயர் / தேதி மாற்று'), active: false, onClick: () => setStep(1) },
            ]
          : [
              { id: 'full-num', label: tr('Open Full Numerology Studio', 'முழு எண் கணிதத்தைத் திற'), active: false, onClick: onOpenFullWebsiteModule },
            ],
        footerAction: {
          label: tr('Open Full Name & Vehicle Analyzer', 'முழு பெயர் & வாகன எண் கணிப்பி'),
          onClick: onOpenFullWebsiteModule,
        },
      },
    });
  }, [step, slideIdx, name, tabs, lang]);

  const result = useMemo(() => {
    try {
      return computeChaldeanNumerology(name || 'Astrojit', dob || '1998-05-15');
    } catch {
      return null;
    }
  }, [name, dob]);

  if (step === 1) {
    return (
      <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
        <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-4 shadow-sm">
          <CelestialDayBackdrop sunLeftPct={65} />
          <div className="relative z-10">
            <span className="px-2.5 py-0.5 rounded-full bg-white/80 text-[10px] font-black text-[#7A1A22] uppercase">
              {tr('Step 1 of 2', 'படி 1 / 2')}
            </span>
            <h2 className="text-lg font-black text-[#4A1419] mt-1.5">
              {tr('Chaldean Numerology', 'சால்டியன் எண் கணிதம்')}
            </h2>
            <p className="text-[11px] font-semibold text-[#6B3A18] mt-0.5">
              {tr('Enter your full name and birth date to calculate Name, Birth & Destiny vibrations.', 'பெயர், பிறப்பு & விதி எண்களைக் கணிக்க உங்கள் பெயர் மற்றும் பிறந்த தேதியை உள்ளிடவும்.')}
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setStep(2);
            setSlideIdx(0);
          }}
          className="app-card p-4 space-y-3.5"
        >
          <div>
            <label className="text-[11px] font-extrabold text-stone-700 block mb-1">{tr('Full Name', 'முழு பெயர்')}</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-sm font-bold" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">{tr('Date of Birth', 'பிறந்த தேதி')}</label>
              <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold" />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-stone-700 block mb-1">{tr('Time of Birth', 'பிறந்த நேரம்')}</label>
              <input type="time" value={dobTime} onChange={(e) => setDobTime(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E7DAC3] text-xs font-bold" />
            </div>
          </div>
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] font-extrabold text-sm shadow-md flex items-center justify-center gap-2 tap-scale"
          >
            <Hash className="w-4 h-4" />
            {tr('Analyze Numerology', 'எண் கணிதம் பார்க்க')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  return (
    <SwipePager tabs={tabs} activeIndex={slideIdx} onChangeIndex={setSlideIdx}>
      {/* SLIDE 1: CORE NUMBERS */}
      <div className="space-y-3">
        <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] p-5 shadow-sm">
          <CelestialDayBackdrop sunLeftPct={60} />
          <div className="relative z-10 grid grid-cols-3 gap-2 text-center">
            <div className="bg-white/85 rounded-2xl p-3">
              <div className="text-[9px] uppercase font-extrabold text-[#8C5220]">{tr('Name No', 'பெயர் எண்')}</div>
              <div className="text-3xl font-black text-[#7A1A22] mt-1">{result?.nameNumber ?? result?.compound ?? '—'}</div>
            </div>
            <div className="bg-white/85 rounded-2xl p-3">
              <div className="text-[9px] uppercase font-extrabold text-[#8C5220]">{tr('Birth No', 'பிறப்பு எண்')}</div>
              <div className="text-3xl font-black text-[#7A1A22] mt-1">{result?.birthNumber ?? result?.psychicNumber ?? '—'}</div>
            </div>
            <div className="bg-white/85 rounded-2xl p-3">
              <div className="text-[9px] uppercase font-extrabold text-[#8C5220]">{tr('Destiny', 'விதி எண்')}</div>
              <div className="text-3xl font-black text-[#7A1A22] mt-1">{result?.destinyNumber ?? result?.lifePathNumber ?? '—'}</div>
            </div>
          </div>
        </div>
        <button type="button" onClick={() => setStep(1)} className="w-full py-3 rounded-2xl bg-white border border-[#EFE2C6] text-xs font-extrabold text-[#7A1A22] flex items-center justify-center gap-1.5 tap-scale">
          <Edit3 className="w-3.5 h-3.5" /> {tr('Test Another Name', 'வேறு பெயரைச் சோதிக்க')}
        </button>
      </div>

      {/* SLIDE 2: PLANETARY RESONANCE */}
      <div className="app-card p-4 space-y-2.5 text-xs">
        <div className="flex items-center gap-2 font-extrabold text-[#7A1A22]">
          <Sparkles className="w-4 h-4 text-[#E07A16]" />
          {tr('Vedic Planetary Resonance', 'கிரக அதிர்வு & பலன்கள்')}
        </div>
        {result?.compound && <div className="flex justify-between py-1.5 border-b border-[#F3ECE0]"><span className="text-stone-500 font-semibold">{tr('Compound Number', 'கூட்டு எண்')}</span><span className="font-extrabold text-stone-900">{result.compound}</span></div>}
        {result?.rulingPlanet && <div className="flex justify-between py-1.5 border-b border-[#F3ECE0]"><span className="text-stone-500 font-semibold">{tr('Ruling Planet', 'ஆளும் கிரகம்')}</span><span className="font-extrabold text-stone-900">{result.rulingPlanet}</span></div>}
        {result?.luckyColors && <div className="flex justify-between py-1.5 border-b border-[#F3ECE0]"><span className="text-stone-500 font-semibold">{tr('Lucky Colors', 'அதிர்ஷ்ட நிறங்கள்')}</span><span className="font-extrabold text-stone-900 text-right">{Array.isArray(result.luckyColors) ? result.luckyColors.join(', ') : result.luckyColors}</span></div>}
        {result?.meaning && <p className="text-stone-600 leading-relaxed pt-1">{result.meaning}</p>}
      </div>

      {/* SLIDE 3: FULL NAME CORRECTION & VEHICLE PLATE */}
      <div className="app-card-warm p-5 text-center space-y-3">
        <h4 className="text-base font-black text-[#4A1419]">{tr('Name Correction & Vehicle Number', 'பெயர் திருத்தம் & வாகன எண்')}</h4>
        <p className="text-xs text-stone-600 leading-relaxed">
          {tr('Open Astrojit’s full Numerology module for spelling corrections, business names, and vehicle registration compatibility.', 'பெயர் திருத்தம், தொழில் பெயர் மற்றும் வாகன எண் பரிசோதனைக்கு முழு எண் கணிதத்தைத் திறக்கவும்.')}
        </p>
        <button type="button" onClick={onOpenFullWebsiteModule} className="w-full py-3.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-sm shadow tap-scale">
          {tr('Open Full Numerology Module', 'முழு எண் கணிதத்தைத் திற')}
        </button>
      </div>
    </SwipePager>
  );
}
