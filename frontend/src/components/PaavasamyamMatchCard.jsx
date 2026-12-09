import React from 'react';
import { Scale, ShieldCheck, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useLang } from '../i18n';

// Classical 4-Planet Paavasamyam: Mars, Saturn, Sun, Rahu (Ketu is NOT counted separately to avoid 1-7/2-8 double counting)
const MALEFIC_PLANETS = [
  { name: 'Mars', en: 'Mars', ta: 'செவ்வாய்' },
  { name: 'Saturn', en: 'Saturn', ta: 'சனி' },
  { name: 'Sun', en: 'Sun', ta: 'சூரியன்' },
  { name: 'Rahu', en: 'Rahu', ta: 'ராகு' },
];

const DOSHA_HOUSES = new Set([1, 2, 4, 7, 8, 12]);

// Own (Aatchi) & Exaltation (Ucham) Rasi indices (0=Aries..11=Pisces) for classical Nivrutti
const DIGNIFIED_SIGNS = {
  Mars: new Set([0, 7, 9]),     // Aries, Scorpio, Capricorn
  Saturn: new Set([6, 9, 10]),  // Libra, Capricorn, Aquarius
  Sun: new Set([0, 4]),         // Aries, Leo
};

function extractPersonPaava(person = {}) {
  const cells = person.chartCells || [];
  const planetSignMap = {};
  cells.forEach((cell) => {
    (cell.occupants || []).forEach((occ) => {
      if (occ?.name) planetSignMap[occ.name] = cell.signIdx;
    });
  });

  const lagnaIdx = typeof person.lagnaRasiIdx === 'number' ? person.lagnaRasiIdx : planetSignMap.Lagna;
  const moonIdx = typeof person.moonRasiIdx === 'number' ? person.moonRasiIdx : planetSignMap.Moon;
  const venusIdx = typeof person.venusRasiIdx === 'number' ? person.venusRasiIdx : planetSignMap.Venus;
  const jupiterIdx = typeof person.jupiterRasiIdx === 'number' ? person.jupiterRasiIdx : planetSignMap.Jupiter;

  const isJupiterProtected = (pIdx) => {
    if (typeof jupiterIdx !== 'number' || typeof pIdx !== 'number') return false;
    const h = ((pIdx - jupiterIdx + 12) % 12) + 1;
    return h === 1 || h === 5 || h === 7 || h === 9;
  };

  const evalFromRef = (refIdx, weight) => {
    if (typeof refIdx !== 'number') return { hits: [], score: 0 };
    const hits = [];
    let score = 0;
    MALEFIC_PLANETS.forEach((mp) => {
      const pIdx = planetSignMap[mp.name];
      if (typeof pIdx === 'number') {
        const house = ((pIdx - refIdx + 12) % 12) + 1;
        if (DOSHA_HOUSES.has(house)) {
          const dignified = Boolean(DIGNIFIED_SIGNS[mp.name]?.has(pIdx));
          const jupProtected = isJupiterProtected(pIdx);
          const effectiveWeight = (dignified || jupProtected) ? 0 : weight;
          score += effectiveWeight;
          hits.push({ ...mp, house, weight: effectiveWeight, cancelled: effectiveWeight === 0 });
        }
      }
    });
    return { hits, score: Number(score.toFixed(1)) };
  };

  const fromLagna = evalFromRef(lagnaIdx, 1.0);
  const fromMoon = evalFromRef(moonIdx, 0.5);
  const fromVenus = evalFromRef(venusIdx, 0.5);
  const totalPoints = Number((fromLagna.score + fromMoon.score + fromVenus.score).toFixed(1));

  return {
    name: person.name,
    lagnaRasi: person.lagnaRasi,
    lagnaRasiTamil: person.lagnaRasiTamil,
    fromLagna,
    fromMoon,
    fromVenus,
    totalPoints,
  };
}

export default function PaavasamyamMatchCard({ matchReport }) {
  const { lang = 'en' } = useLang();
  const isTa = lang === 'ta';

  if (!matchReport) return null;

  const guja = matchReport.gujaDashaAnalysis || {};
  const girlData = extractPersonPaava(guja.girl || {});
  const boyData = extractPersonPaava(guja.boy || {});

  const diff = Number(Math.abs(boyData.totalPoints - girlData.totalPoints).toFixed(1));
  const signedDiff = Number((boyData.totalPoints - girlData.totalPoints).toFixed(1)); // positive => Groom >= Bride
  const groomHigherOrEqual = signedDiff >= 0;

  let statusKey = 'balanced';
  let verdictEn = 'Balanced (Paavasamyam Achieved)';
  let verdictTa = 'உத்தமம் — பாவசாம்யம் சமநிலையில் உள்ளது';
  let summaryEn = 'Bride and Groom carry balanced malefic strength across Lagna, Moon, and Venus (1, 2, 4, 7, 8, 12 houses).';
  let summaryTa = 'மணமகள் மற்றும் மணமகன் ஜாதகங்களில் லக்னம், சந்திரன், சுக்கிரன் வழியான பாவ கிரக பலம் சமநிலையில் உள்ளது.';

  if (signedDiff < -1.5 || diff > 3.0) {
    statusKey = 'imbalanced';
    verdictEn = signedDiff < -1.5 ? 'Imbalanced — Bride Paava Exceeds Groom' : 'Imbalanced — Remedies Advised';
    verdictTa = signedDiff < -1.5 ? 'கவனம் தேவை — மணமகள் பாவம் அதிகம் (பரிகாரம் பரிந்துரை)' : 'கவனம் தேவை — பாவசாம்ய வேறுபாடு (பரிகாரம் பரிந்துரை)';
    summaryEn = signedDiff < -1.5
      ? `Bride Paava (${girlData.totalPoints}) exceeds Groom (${boyData.totalPoints}) by ${diff} pts. Classical Paavasamyam requires Groom Paava >= Bride Paava (within 1.5 pts); consult for Pariharam.`
      : `Paava point difference is ${diff} pts. Groom chart has significantly higher malefic strength than Bride; consult for Pariharam.`;
    summaryTa = signedDiff < -1.5
      ? `மணமகள் பாவ புள்ளிகள் (${girlData.totalPoints}) மணமகனை விட (${boyData.totalPoints}) ${diff} புள்ளிகள் அதிகம். சாஸ்திரப்படி மணமகன் பாவம் >= மணமகள் பாவம் இருக்க வேண்டும்; பரிகாரம் பரிந்துரைக்கப்படுகிறது.`
      : `இரு ஜாதகங்களுக்கும் இடையே ${diff} பாவ புள்ளிகள் வேறுபாடு உள்ளது. திருமணத்திற்கு முன் தகுந்த பரிகாரம் பரிந்துரைக்கப்படுகிறது.`;
  } else if (diff > 1.0) {
    statusKey = 'moderate';
    verdictEn = groomHigherOrEqual ? 'Acceptable (Groom >= Bride Paava)' : 'Moderate Match (Minor Variance)';
    verdictTa = groomHigherOrEqual ? 'ஏற்புடையது (மணமகன் பாவம் >= மணமகள் பாவம்)' : 'மத்திமம் (சிறிய பாவ வேறுபாடு)';
    summaryEn = `Mild Paava difference (${diff} pts), which is acceptable in classical matchmaking when other Poruthams align.`;
    summaryTa = `சிறிய அளவிலான (${diff} புள்ளிகள்) பாவ வேறுபாடு உள்ளது; மற்ற பொருத்தங்கள் நன்றாக இருந்தால் ஏற்கத்தக்கது.`;
  }

  const renderPersonCard = (p, roleLabel, isGroom) => (
    <div className={`p-3.5 rounded-xl border space-y-2.5 ${
      isGroom
        ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-800/50'
        : 'bg-rose-50/50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-800/50'
    }`}>
      <div className="flex items-center justify-between gap-2 border-b border-black/10 dark:border-white/10 pb-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-stone-400 block">
            {roleLabel}
          </span>
          <span className="font-black text-sm text-slate-900 dark:text-stone-100">
            {p.name || roleLabel}
          </span>
        </div>
        <div className="text-right">
          <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-stone-400 block">
            {isTa ? 'மொத்த பாவ புள்ளிகள்' : 'Total Paava'}
          </span>
          <span className={`text-xl font-black font-mono ${
            isGroom ? 'text-indigo-700 dark:text-indigo-300' : 'text-rose-700 dark:text-rose-300'
          }`}>
            {p.totalPoints}
          </span>
        </div>
      </div>

      {[
        { labelEn: 'From Lagna (1.0 / planet)', labelTa: 'லக்னத்திலிருந்து (1.0)', data: p.fromLagna },
        { labelEn: 'From Moon (0.5 / planet)', labelTa: 'சந்திரனிலிருந்து (0.5)', data: p.fromMoon },
        { labelEn: 'From Venus (0.5 / planet)', labelTa: 'சுக்கிரனிலிருந்து (0.5)', data: p.fromVenus },
      ].map((row, idx) => (
        <div key={idx} className="bg-white/80 dark:bg-[#1E1815] rounded-lg p-2 border border-slate-200/80 dark:border-stone-700/70 space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-700 dark:text-stone-300">{isTa ? row.labelTa : row.labelEn}</span>
            <span className="font-mono font-black text-[#7A1A22] dark:text-amber-300">{row.data.score}</span>
          </div>
          <div className="flex flex-wrap gap-1">
            {row.data.hits.length === 0 ? (
              <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                {isTa ? 'பாவ கிரகம் இல்லை (சுபம்)' : 'No malefics in 1/2/4/7/8/12'}
              </span>
            ) : (
              row.data.hits.map((h, hi) => (
                <span key={hi} className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${
                  h.cancelled
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 line-through'
                    : 'bg-amber-100/80 dark:bg-amber-950/50 border-amber-300/70 dark:border-amber-800 text-[#7A1A22] dark:text-amber-200'
                }`} title={h.cancelled ? (isTa ? 'ஆட்சி/உச்சம் அல்லது குரு பார்வையால் நிவர்த்தி (0 புள்ளி)' : 'Cancelled via Own/Exalted sign or Jupiter aspect (0 pts)') : ''}>
                  {isTa ? h.ta : h.en} · H{h.house}{h.cancelled ? ' (0)' : ''}
                </span>
              ))
            )}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="space-y-4 text-xs">
      {/* Header Banner */}
      <div className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        statusKey === 'balanced'
          ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
          : statusKey === 'moderate'
            ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
            : 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200'
      }`}>
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-80">
            <Scale className="w-3.5 h-3.5" />
            <span>{isTa ? 'பாவசாம்யம் (தோஷ சமநிலை ஆய்வு)' : 'Paavasamyam (Malefic Balance Check)'}</span>
          </div>
          <div className="text-sm sm:text-base font-black flex items-center gap-1.5">
            {statusKey === 'balanced' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> :
             statusKey === 'moderate' ? <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" /> :
             <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
            <span>{isTa ? verdictTa : verdictEn}</span>
          </div>
          <p className="text-[11px] opacity-90">{isTa ? summaryTa : summaryEn}</p>
        </div>

        <div className="bg-white/80 dark:bg-[#1E1815] px-3 py-2 rounded-lg border border-current/20 text-center shrink-0">
          <span className="text-[10px] font-bold uppercase block opacity-75">{isTa ? 'வேறுபாடு' : 'Difference'}</span>
          <span className="text-lg font-black font-mono">{diff}</span>
        </div>
      </div>

      {/* Side-by-side Bride & Groom Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {renderPersonCard(girlData, isTa ? 'மணமகள் (Bride)' : 'Bride', false)}
        {renderPersonCard(boyData, isTa ? 'மணமகன் (Groom)' : 'Groom', true)}
      </div>

      <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-stone-900/60 border border-slate-200 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-400">
        {isTa
          ? 'விதி: சூரியன், செவ்வாய், சனி, ராகு ஆகிய 4 பாவ கிரகங்கள் லக்னம் (1.0), சந்திரன் (0.5), சுக்கிரன் (0.5) ஆகியவற்றிலிருந்து 1, 2, 4, 7, 8, 12-ம் வீடுகளில் நிற்பதைக் கொண்டு பாவ புள்ளிகள் கணக்கிடப்படுகின்றன (ஆட்சி/உச்சம் மற்றும் குரு பார்வை/சேர்க்கை நிவர்த்தி நீங்கலாக; மணமகன் பாவம் >= மணமகள் பாவம் உத்தமம்).'
          : 'Rule: Evaluates the 4 classical malefics (Sun, Mars, Saturn & Rahu — excluding Ketu to avoid 1/7 & 2/8 double-counting) in houses 1, 2, 4, 7, 8, and 12 from Lagna (1.0 pt), Moon (0.5 pt), and Venus (0.5 pt), applying Own/Exalted & Jupiter-aspect Nivrutti (0 pts) and verifying Groom Paava >= Bride Paava.'}
      </div>
    </div>
  );
}
