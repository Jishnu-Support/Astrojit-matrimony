import React, { useState, useMemo } from 'react';
import { Star, Search, CheckCircle2, AlertTriangle, XCircle, Sparkles, ChevronDown, ChevronUp, Printer } from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { printElementById } from '../utils/printHelper';
import { getInitialLetterhead } from './LetterheadBrandingModal';

function NakshatraResultTile({ item, isTa, isExpanded, onToggle }) {
  const tierStyles =
    item.tier === 'uttamam'
      ? 'bg-emerald-50/75 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 hover:border-emerald-400'
      : item.tier === 'madhyamam'
      ? 'bg-amber-50/75 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 hover:border-amber-400'
      : 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 hover:border-rose-300';

  const scoreBadge =
    item.tier === 'uttamam'
      ? 'bg-emerald-600 text-white'
      : item.tier === 'madhyamam'
      ? 'bg-amber-600 text-white'
      : 'bg-rose-600 text-white';

  return (
    <div className={`rounded-xl border transition-all overflow-hidden ${tierStyles}`}>
      <button
        type="button"
        onClick={onToggle}
        className="w-full p-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <div className="font-bold text-xs text-stone-900 dark:text-stone-100 flex flex-wrap items-center gap-1.5">
            <span>{isTa ? item.starTamil : item.starName}</span>
            <span className="text-[10px] font-medium text-stone-500 dark:text-stone-400">
              ({isTa ? item.rasiTamil : item.rasiName})
            </span>
          </div>
          <div className="text-[10px] text-stone-600 dark:text-stone-400 flex flex-wrap items-center gap-1.5 mt-0.5">
            <span>{isTa ? item.padaLabelTa : item.padaLabelEn}</span>
            {item.subha68 && (
              <span className="px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 font-semibold">
                {isTa ? 'சுப 6/8' : 'Subha 6/8'}
              </span>
            )}
            {item.rajjuExempt && (
              <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 font-semibold">
                {isTa ? 'ஆரோக-அவரோக விதிவிலக்கு' : 'Aroha-Avaroha'}
              </span>
            )}
            {item.tier === 'avoid' && (item.failReasonsEn?.length > 0) && (
              <span className="text-rose-700 dark:text-rose-400 font-semibold">
                · {(isTa ? item.failReasonsTa : item.failReasonsEn).join(', ')}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${scoreBadge}`}>
            {item.totalScore}/10
          </span>
          {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" /> : <ChevronDown className="w-3.5 h-3.5 text-stone-500 dark:text-stone-400" />}
        </div>
      </button>

      {isExpanded && (
        <div className="px-2.5 pb-2.5 pt-1.5 border-t border-black/10 bg-white/85 dark:bg-[#1E1815]/85">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[10px]">
            {(item.poruthams || []).map((p, idx) => (
              <div
                key={idx}
                className={`px-2 py-1 rounded border flex items-center justify-between gap-1 ${
                  p.points >= 1
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-300'
                    : p.points > 0
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-300'
                    : 'bg-rose-50/60 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-800 dark:text-rose-300'
                }`}
              >
                <span className="truncate font-semibold">{isTa ? p.nameTamil : p.name}</span>
                <span className="font-bold shrink-0">{p.points}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MatchingNakshatrasCard({ matchReport, standaloneData = null }) {
  const { lang } = useLang();
  const { user } = useAuth();
  const isTa = lang === 'ta';

  const pairAnalysis = matchReport?.matchingNakshatrasAnalysis;
  const [targetSide, setTargetSide] = useState('forGirl'); // 'forGirl' | 'forBoy'
  const [tierFilter, setTierFilter] = useState('all'); // 'all' | 'uttamam' | 'madhyamam' | 'avoid'
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedKey, setExpandedKey] = useState(null);

  const activeData = useMemo(() => {
    if (standaloneData) return standaloneData;
    if (!pairAnalysis) return null;
    return targetSide === 'forBoy' ? pairAnalysis.forBoy : pairAnalysis.forGirl;
  }, [standaloneData, pairAnalysis, targetSide]);

  const filteredSlots = useMemo(() => {
    if (!activeData) return [];
    let list = activeData.allSlots || [];
    if (tierFilter !== 'all') {
      list = list.filter((x) => x.tier === tierFilter);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (x) =>
          x.starName.toLowerCase().includes(q) ||
          x.starTamil.includes(q) ||
          x.rasiName.toLowerCase().includes(q) ||
          x.rasiTamil.includes(q)
      );
    }
    return list;
  }, [activeData, tierFilter, searchQuery]);

  if (!activeData) {
    return (
      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-xs text-amber-950 dark:text-amber-200">
        {isTa
          ? 'பொருந்தும் 27 நட்சத்திர பட்டியலைக் காண பொருத்தத்தை மீண்டும் கணக்கிடவும்.'
          : 'Please recalculate the match (or click Find Matching Stars) to inspect all 27 matching Nakshatras.'}
      </div>
    );
  }

  const { source, lookingFor, counts } = activeData;
  const isFindingGroomStars = lookingFor === 'groom';

  return (
    <div className="space-y-4 pt-2 text-xs">
      {/* 1. Source Horoscope Summary & Partner Direction Switcher */}
      <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-gradient-to-r from-amber-50/80 via-white to-emerald-50/60 dark:from-amber-950/40 dark:via-slate-900/80 dark:to-emerald-950/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 font-black text-xs sm:text-sm text-[#7A1A22] dark:text-amber-300">
              <Star className="w-4 h-4 text-amber-600 fill-amber-500/20" />
              <span>
                {isFindingGroomStars
                  ? (isTa ? 'மணமகளுக்குப் பொருந்தும் மணமகன் நட்சத்திரங்கள்' : 'Compatible Groom Nakshatras (For Bride)')
                  : (isTa ? 'மணமகனுக்குப் பொருந்தும் மணமகள் நட்சத்திரங்கள்' : 'Compatible Bride Nakshatras (For Groom)')}
              </span>
            </span>
          </div>
          <p className="text-[11px] text-stone-700 dark:text-stone-300 font-medium">
            {isTa
              ? `ஜாதகர்: ${source.name} · நட்சத்திரம்: ${source.starTamil} (${source.pada}-ம் பாதம், ${source.rasiTamil})`
              : `Chart: ${source.name} · Birth Star: ${source.starName} (Pada ${source.pada}, ${source.rasiName})`}
          </p>
        </div>

        {/* Toggle Bride vs Groom + Print Sheet Button */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
          {!standaloneData && pairAnalysis && (
            <div className="inline-flex rounded-lg bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700 p-0.5">
              <button
                type="button"
                onClick={() => { setTargetSide('forGirl'); setExpandedKey(null); }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  targetSide === 'forGirl'
                    ? 'bg-[#7A1A22] text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {isTa ? 'மணமகளுக்கான வரன்கள்' : 'For Bride (Find Groom)'}
              </button>
              <button
                type="button"
                onClick={() => { setTargetSide('forBoy'); setExpandedKey(null); }}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  targetSide === 'forBoy'
                    ? 'bg-[#7A1A22] text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                {isTa ? 'மணமகனுக்கான வரன்கள்' : 'For Groom (Find Bride)'}
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => printElementById('printable-matching-nakshatras-sheet', `Matching_Nakshatras_${source.name || 'Finder'}`, { pageSize: 'A4 portrait', pageMargin: '8mm' })}
            className="px-3 py-1.5 rounded-lg bg-[#7A1A22] hover:bg-[#5E1219] text-white text-[11px] font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'அச்சு / PDF பட்டியல்' : 'Print / Save A4 Sheet'}</span>
          </button>
        </div>
      </div>

      {/* 2. Tier Summary Cards & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTierFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
              tierFilter === 'all'
                ? 'bg-stone-800 text-white border-stone-800'
                : 'bg-white dark:bg-[#1E1815] text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-stone-50 dark:hover:bg-stone-800'
            }`}
          >
            {isTa ? `அனைத்தும் (${counts.totalSlots})` : `All (${counts.totalSlots})`}
          </button>
          <button
            type="button"
            onClick={() => setTierFilter('uttamam')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
              tierFilter === 'uttamam'
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="w-3 h-3" />
            <span>{isTa ? `உத்தமம் (${counts.uttamam})` : `Uttamam / Best (${counts.uttamam})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTierFilter('madhyamam')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
              tierFilter === 'madhyamam'
                ? 'bg-amber-600 text-white border-amber-600'
                : 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/50 hover:bg-amber-100 dark:hover:bg-amber-900/50'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span>{isTa ? `மத்திமம் (${counts.madhyamam})` : `Madhyamam (${counts.madhyamam})`}</span>
          </button>
          <button
            type="button"
            onClick={() => setTierFilter('avoid')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
              tierFilter === 'avoid'
                ? 'bg-rose-700 text-white border-rose-700'
                : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50 hover:bg-rose-100'
            }`}
          >
            <XCircle className="w-3 h-3" />
            <span>{isTa ? `தவிர்க்கவும் (${counts.avoid})` : `Avoid / Dosha (${counts.avoid})`}</span>
          </button>
        </div>

        <div className="relative w-full md:w-56">
          <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isTa ? 'நட்சத்திரம் / ராசி தேடு...' : 'Filter Nakshatra or Rasi...'}
            className="w-full bg-white dark:bg-[#1E1815] border border-stone-300 dark:border-stone-600 rounded-lg pl-8 pr-2.5 py-1.5 text-[11px] text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#7A1A22]"
          />
        </div>
      </div>

      {/* 3. Matching Nakshatra Cards Grid */}
      {filteredSlots.length === 0 ? (
        <div className="p-4 text-center rounded-xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-700 text-stone-500 dark:text-stone-400 text-xs">
          {isTa ? 'தேடலுக்குப் பொருத்தமான நட்சத்திரம் இல்லை.' : 'No matching Nakshatras found for this filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {filteredSlots.map((item) => (
            <NakshatraResultTile
              key={item.key}
              item={item}
              isTa={isTa}
              isExpanded={expandedKey === item.key}
              onToggle={() => setExpandedKey(expandedKey === item.key ? null : item.key)}
            />
          ))}
        </div>
      )}

      {/* 4. Classical Guidance */}
      <div className="p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-[11px] text-stone-700 dark:text-stone-300 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-[#7A1A22] dark:text-amber-300">
            {isTa ? 'நட்சத்திரத் தேர்வு குறிப்பு:' : 'Nakshatra Selection Note:'}
          </strong>{' '}
          {isTa
            ? 'எந்த நட்சத்திரத்தையும் கிளிக் செய்து 10 பொருத்தங்களின் முழுப் பட்டியலைப் பார்க்கலாம். உத்தமம் பிரிவில் ரஜ்ஜு மற்றும் வேதை தோஷமின்றி ≥ 7 பொருத்தம் உள்ள நட்சத்திரங்கள் வரிசைப்படுத்தப்பட்டுள்ளன.'
            : 'Click any Nakshatra card to expand its 10-Porutham breakdown. Uttamam matches satisfy Rajju & Vedha clearance with ≥ 7/10 Poruthams (split by Pada where a star spans two Rasis).'}
        </div>
      </div>

      {/* 5. Dedicated A4 Printable Matching Nakshatras & Rasi Finder Sheet */}
      {(() => {
        const lh = getInitialLetterhead(user, isTa);
        const allSlots = activeData.allSlots || [];
        const uttamamList = allSlots.filter((x) => x.tier === 'uttamam');
        const madhyamamList = allSlots.filter((x) => x.tier === 'madhyamam');
        const avoidList = allSlots.filter((x) => x.tier === 'avoid');

        return (
          <div id="printable-matching-nakshatras-sheet" className="hidden print:block bg-white text-black p-4 space-y-3 text-[11px]">
            {/* Letterhead Header (Left: Astrojit Logo | Center: Referred Astrologer or Astrojit Default | Right: Astrologer Logo) */}
            <div className="border-b-2 border-[#7A1A22] pb-2 space-y-1">
              <div className="text-center text-[10px] font-bold text-[#7A1A22] tracking-widest">
                {lh.invocation || (isTa ? '|| ஓம் ஸ்ரீ கணேசாய நமஹ ||' : '|| OM SRI GANESHAYA NAMAH ||')}
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="w-[34mm] shrink-0 flex items-center justify-start">
                  <img
                    src="/astrojit-logo.webp"
                    alt="AstroJit"
                    className="h-12 w-auto max-w-[33mm] object-contain"
                    onError={(e) => { e.currentTarget.style.display = 'none'; }}
                  />
                </div>
                <div className="flex-1 text-center min-w-0 space-y-0.5">
                  <div className="text-base font-black uppercase text-[#7A1A22] leading-tight">
                    {lh.line1 || lh.centerName || 'ASTROJIT'}
                  </div>
                  {(lh.line2 || lh.tagline) && (
                    <div className="text-[10px] font-bold text-stone-700 leading-tight">{lh.line2 || lh.tagline}</div>
                  )}
                  {(lh.address1 || lh.address2) && (
                    <div className="text-[9px] text-stone-600 leading-tight">
                      {[lh.address1, lh.address2].filter(Boolean).join(' • ')}
                    </div>
                  )}
                  {lh.phoneEmail && (
                    <div className="text-[9px] font-semibold text-black leading-tight">{lh.phoneEmail}</div>
                  )}
                </div>
                <div className="w-[34mm] shrink-0 flex items-center justify-end">
                  {lh.astrologerLogo && (
                    <img
                      src={lh.astrologerLogo}
                      alt="Astrologer Logo"
                      className="h-12 w-auto max-w-[33mm] object-contain bg-white"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }}
                    />
                  )}
                </div>
              </div>
              <h1 className="text-sm font-black uppercase mt-1 text-center text-black">
                {isFindingGroomStars
                  ? (isTa ? 'மணமகளுக்குப் பொருந்தும் மணமகன் நட்சத்திரம் & ராசி பட்டியல்' : 'COMPATIBLE GROOM NAKSHATRA & RASI FINDER SHEET')
                  : (isTa ? 'மணமகனுக்குப் பொருந்தும் மணமகள் நட்சத்திரம் & ராசி பட்டியல்' : 'COMPATIBLE BRIDE NAKSHATRA & RASI FINDER SHEET')}
              </h1>
            </div>

            {/* Source Profile Summary */}
            <div className="border border-stone-400 rounded p-2 bg-amber-50/40 flex flex-wrap justify-between gap-2 text-[11px]">
              <div>
                <strong>{isTa ? 'ஜாதகர் பெயர்:' : 'Name:'}</strong> {source.name}
              </div>
              <div>
                <strong>{isTa ? 'ஜென்ம நட்சத்திரம்:' : 'Birth Star:'}</strong> {isTa ? source.starTamil : source.starName} ({isTa ? `${source.pada}-ம் பாதம்` : `Pada ${source.pada}`})
              </div>
              <div>
                <strong>{isTa ? 'ராசி:' : 'Rasi:'}</strong> {isTa ? source.rasiTamil : source.rasiName}
              </div>
            </div>

            {/* Uttamam Matches */}
            <div>
              <h2 className="text-xs font-black bg-emerald-100 text-emerald-950 px-2 py-1 border border-emerald-400">
                {isTa ? `1. உத்தமம் (மிகச் சிறந்த பொருத்தம் — ${uttamamList.length})` : `1. UTTAMAM / BEST MATCHES (${uttamamList.length})`}
              </h2>
              <table className="w-full border-collapse text-[10px] border border-stone-400">
                <thead>
                  <tr className="bg-stone-100 border-b border-stone-400 text-left">
                    <th className="p-1 border-r border-stone-300">#</th>
                    <th className="p-1 border-r border-stone-300">{isTa ? 'நட்சத்திரம்' : 'Nakshatra'}</th>
                    <th className="p-1 border-r border-stone-300">{isTa ? 'ராசி' : 'Rasi'}</th>
                    <th className="p-1 border-r border-stone-300">{isTa ? 'பாதம்' : 'Pada'}</th>
                    <th className="p-1 border-r border-stone-300 text-center">{isTa ? 'மதிப்பெண்' : 'Score'}</th>
                    <th className="p-1">{isTa ? 'குறிப்பு' : 'Notes'}</th>
                  </tr>
                </thead>
                <tbody>
                  {uttamamList.map((item, idx) => (
                    <tr key={item.key} className="border-b border-stone-300">
                      <td className="p-1 border-r border-stone-300">{idx + 1}</td>
                      <td className="p-1 border-r border-stone-300 font-bold">{isTa ? item.starTamil : item.starName}</td>
                      <td className="p-1 border-r border-stone-300">{isTa ? item.rasiTamil : item.rasiName}</td>
                      <td className="p-1 border-r border-stone-300">{isTa ? item.padaLabelTa : item.padaLabelEn}</td>
                      <td className="p-1 border-r border-stone-300 text-center font-black">{item.totalScore}/10</td>
                      <td className="p-1">
                        {[
                          item.subha68 ? (isTa ? 'சுப 6/8' : 'Subha 6/8') : null,
                          item.rajjuExempt ? (isTa ? 'ஆரோக-அவரோக' : 'Aroha-Avaroha') : null,
                        ].filter(Boolean).join(', ') || (isTa ? 'ரஜ்ஜு & வேதை சுத்தம்' : 'Rajju & Vedha Clear')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Madhyamam Matches */}
            {madhyamamList.length > 0 && (
              <div>
                <h2 className="text-xs font-black bg-amber-100 text-amber-950 px-2 py-1 border border-amber-400">
                  {isTa ? `2. மத்திமம் (ஏற்கத்தக்க பொருத்தம் — ${madhyamamList.length})` : `2. MADHYAMAM / ACCEPTABLE MATCHES (${madhyamamList.length})`}
                </h2>
                <table className="w-full border-collapse text-[10px] border border-stone-400">
                  <thead>
                    <tr className="bg-stone-100 border-b border-stone-400 text-left">
                      <th className="p-1 border-r border-stone-300">#</th>
                      <th className="p-1 border-r border-stone-300">{isTa ? 'நட்சத்திரம்' : 'Nakshatra'}</th>
                      <th className="p-1 border-r border-stone-300">{isTa ? 'ராசி' : 'Rasi'}</th>
                      <th className="p-1 border-r border-stone-300">{isTa ? 'பாதம்' : 'Pada'}</th>
                      <th className="p-1 text-center">{isTa ? 'மதிப்பெண்' : 'Score'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {madhyamamList.map((item, idx) => (
                      <tr key={item.key} className="border-b border-stone-300">
                        <td className="p-1 border-r border-stone-300">{idx + 1}</td>
                        <td className="p-1 border-r border-stone-300 font-bold">{isTa ? item.starTamil : item.starName}</td>
                        <td className="p-1 border-r border-stone-300">{isTa ? item.rasiTamil : item.rasiName}</td>
                        <td className="p-1 border-r border-stone-300">{isTa ? item.padaLabelTa : item.padaLabelEn}</td>
                        <td className="p-1 text-center font-bold">{item.totalScore}/10</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Avoid List Compact */}
            {avoidList.length > 0 && (
              <div className="border border-rose-300 rounded p-2 bg-rose-50/40">
                <div className="font-black text-rose-900 text-[10.5px] mb-1">
                  {isTa ? `3. தவிர்க்க வேண்டிய நட்சத்திரங்கள் (${avoidList.length})` : `3. AVOID / DOSHA STARS (${avoidList.length})`}
                </div>
                <div className="text-[9.5px] leading-relaxed">
                  {avoidList.map((item) => (
                    <span key={item.key} className="inline-block mr-3">
                      <strong>{isTa ? item.starTamil : item.starName}</strong> ({isTa ? item.rasiTamil : item.rasiName}, {item.totalScore}/10
                      {(isTa ? item.failReasonsTa : item.failReasonsEn)?.length ? ` — ${(isTa ? item.failReasonsTa : item.failReasonsEn).join('/')}` : ''})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="text-center text-[9.5px] text-stone-600 border-t border-stone-300 pt-1.5">
              {lh.phone ? `${lh.phone} • ` : ''}Generated by AstroJit Vedic Matchmaking System
            </div>
          </div>
        );
      })()}
    </div>
  );
}
