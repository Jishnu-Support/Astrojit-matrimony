import React from 'react';
import { ShieldAlert, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';
import { useLang } from '../i18n';
import { NAKSHATRAS } from '../utils/thirukanithaEngine';

function resolveStarAndPada(person = {}, fallbackPerson = {}) {
  const starName = person.star || fallbackPerson.nakshatra || fallbackPerson.star || '';
  const starTa = person.starTamil || fallbackPerson.nakshatraTamil || '';
  let starIdx = typeof person.starIdx === 'number' ? person.starIdx : -1;

  if (starIdx < 0 && starName) {
    const norm = starName.trim().toLowerCase();
    starIdx = NAKSHATRAS.findIndex(
      (n) => n.en.toLowerCase() === norm || norm.includes(n.en.toLowerCase()) || n.en.toLowerCase().includes(norm)
    );
  }
  if (starIdx < 0 && starTa) {
    const normTa = starTa.trim();
    starIdx = NAKSHATRAS.findIndex((n) => n.ta === normTa);
  }
  if (starIdx < 0) starIdx = 0;

  const pada = Math.max(1, Math.min(4, Number(person.pada || fallbackPerson.pada || 1)));
  const nakObj = NAKSHATRAS[starIdx] || NAKSHATRAS[0];

  return {
    name: person.name || fallbackPerson.name || '',
    starIdx,
    starEn: nakObj.en,
    starTa: nakObj.ta,
    pada,
    absPada: starIdx * 4 + (pada - 1), // 0..107
  };
}

export default function VainasigamMatchCard({ matchReport }) {
  const { lang = 'en' } = useLang();
  const isTa = lang === 'ta';

  if (!matchReport) return null;

  const guja = matchReport.gujaDashaAnalysis || {};
  const girl = resolveStarAndPada(guja.girl || {}, matchReport.girl || {});
  const boy = resolveStarAndPada(guja.boy || {}, matchReport.boy || {});

  const brideToGroomPada = ((boy.absPada - girl.absPada + 108) % 108) + 1;
  const groomToBridePada = ((girl.absPada - boy.absPada + 108) % 108) + 1;
  const brideToGroomStar = ((boy.starIdx - girl.starIdx + 27) % 27) + 1;
  const groomToBrideStar = ((girl.starIdx - boy.starIdx + 27) % 27) + 1;

  const hasExact88BrideToGroom = brideToGroomPada === 88;
  const hasExact88GroomToBride = groomToBridePada === 88;
  const has22Star = brideToGroomStar === 22 || groomToBrideStar === 22;

  let statusKey = 'clear';
  let verdictEn = 'Porunthum — No Vainasigam (88th Pada) Dosham';
  let verdictTa = 'பொருந்தும் — வைநாசிகம் (88-ம் பாத தோஷம்) இல்லை';
  let summaryEn = 'Neither Bride-to-Groom nor Groom-to-Bride Nakshatra Pada falls on the 88th Pada (22nd star, 4th Pada).';
  let summaryTa = 'மணமகள்–மணமகன் இருவரது நட்சத்திர பாதங்களும் 88-வது பாதத்தில் (22-ம் நட்சத்திரம்) அமையாததால் வைநாசிக தோஷம் இல்லை.';

  if (hasExact88BrideToGroom || hasExact88GroomToBride) {
    statusKey = 'dosham';
    verdictEn = 'Vainasigam Dosham Present (88th Pada Match)';
    verdictTa = 'வைநாசிக தோஷம் உள்ளது (88-ம் பாத தோஷம்)';
    summaryEn = `${hasExact88BrideToGroom ? 'Groom’s Pada is the 88th Pada from Bride’s Pada' : 'Bride’s Pada is the 88th Pada from Groom’s Pada'} (22nd Nakshatra). Classical texts advise avoiding this match or performing remedial Shanti.`;
    summaryTa = `${hasExact88BrideToGroom ? 'மணமகளின் நட்சத்திர பாதத்திலிருந்து மணமகன் பாதம் 88-வது பாதமாகவும்' : 'மணமகன் நட்சத்திர பாதத்திலிருந்து மணமகள் பாதம் 88-வது பாதமாகவும்'} (22-ம் நட்சத்திரம்) அமைவதால் வைநாசிக தோஷம் உள்ளது.`;
  } else if (has22Star) {
    statusKey = 'watch';
    verdictEn = '22nd Nakshatra Proximity (Not Exact 88th Pada)';
    verdictTa = '22-ம் நட்சத்திரம் அமைந்துள்ளது (துல்லிய 88-ம் பாதம் அல்ல)';
    summaryEn = 'Stars are 22nd apart, though not the exact 88th Pada. Verify carefully with Dinam, Mahendram, and Vedhai Poruthams.';
    summaryTa = 'நட்சத்திர எண்ணிக்கையில் 22-வதாக அமைந்தாலும் 88-வது பாதமாக இல்லை; தினம், மகேந்திரம் மற்றும் வேதைப் பொருத்தங்களுடன் ஒப்பிட்டுப் பார்க்கவும்.';
  }

  return (
    <div className="space-y-3 text-xs">
      {/* Verdict Banner */}
      <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
        statusKey === 'clear'
          ? 'bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800 text-emerald-950 dark:text-emerald-200'
          : statusKey === 'watch'
            ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-200'
            : 'bg-rose-50/90 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800 text-rose-950 dark:text-rose-200'
      }`}>
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider opacity-80">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isTa ? 'வைநாசிகப் பொருத்தம் (88-ம் பாத சோதனை)' : 'Vainasigam (88th Pada Dosham Check)'}</span>
          </div>
          <div className="text-sm font-black flex items-center gap-1.5">
            {statusKey === 'clear' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> :
             statusKey === 'watch' ? <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" /> :
             <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />}
            <span>{isTa ? verdictTa : verdictEn}</span>
          </div>
          <p className="text-[11px] opacity-90">{isTa ? summaryTa : summaryEn}</p>
        </div>
      </div>

      {/* Directional Checks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50/40 dark:bg-rose-950/20 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-rose-900 dark:text-rose-300">
              {isTa ? 'மணமகள் → மணமகன் (முதன்மை)' : 'Bride → Groom (Primary)'}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              hasExact88BrideToGroom
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}>
              {isTa ? `${brideToGroomPada}-ம் பாதம்` : `Pada #${brideToGroomPada}`}
            </span>
          </div>
          <div className="text-[11px] text-slate-700 dark:text-stone-300">
            <strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? girl.starTa : girl.starEn} ({isTa ? `பாதம் ${girl.pada}` : `Pada ${girl.pada}`})
          </div>
          <div className="text-[11px] text-slate-700 dark:text-stone-300">
            <strong>{isTa ? 'மணமகன் நட்சத்திரம்:' : 'Groom Star Count:'}</strong> {brideToGroomStar} / 27 ({isTa ? '22-வது தவிர்க்கவும்' : 'Avoid 22nd'})
          </div>
        </div>

        <div className="p-3 rounded-xl border border-indigo-200 dark:border-indigo-800/50 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-indigo-900 dark:text-indigo-300">
              {isTa ? 'மணமகன் → மணமகள் (மாற்று சோதனை)' : 'Groom → Bride (Reverse Check)'}
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              hasExact88GroomToBride
                ? 'bg-rose-600 text-white'
                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}>
              {isTa ? `${groomToBridePada}-ம் பாதம்` : `Pada #${groomToBridePada}`}
            </span>
          </div>
          <div className="text-[11px] text-slate-700 dark:text-stone-300">
            <strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? boy.starTa : boy.starEn} ({isTa ? `பாதம் ${boy.pada}` : `Pada ${boy.pada}`})
          </div>
          <div className="text-[11px] text-slate-700 dark:text-stone-300">
            <strong>{isTa ? 'மணமகள் நட்சத்திரம்:' : 'Bride Star Count:'}</strong> {groomToBrideStar} / 27 ({isTa ? '22-வது தவிர்க்கவும்' : 'Avoid 22nd'})
          </div>
        </div>
      </div>
    </div>
  );
}
