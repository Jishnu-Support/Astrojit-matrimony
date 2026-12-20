import React, { useMemo, useState } from 'react';
import { Copy, Check, Share2, MessageCircle, Calendar, Sparkles, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  calculateDailyRasiPalan,
  buildAll12RasiWhatsAppText,
  buildAll27NakshatraWhatsAppText,
} from '../utils/dailyRasiPalanEngine';

function getTodayIstIso(offsetDays = 0) {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000 + offsetDays * 86400000);
  return ist.toISOString().slice(0, 10);
}

export default function DailyRasiPalanBroadcastPanel({
  initialDate,
  initialLang = 'en',
  dayData: externalDayData = null,
  onOpenPrintStudio = null,
}) {
  const { user } = useAuth();
  const [dateStr, setDateStr] = useState(initialDate || getTodayIstIso(0));
  const [msgLang, setMsgLang] = useState(initialLang === 'ta' ? 'ta' : 'en');
  const [broadcastMode, setBroadcastMode] = useState('detailed'); // 'detailed' | 'compact' | 'all27'
  const [includeNakshatras, setIncludeNakshatras] = useState(true);
  const [includeChandrashtamam, setIncludeChandrashtamam] = useState(true);
  const [includeBrand, setIncludeBrand] = useState(true);
  const [copied, setCopied] = useState(false);

  const isTa = msgLang === 'ta';

  const dayData = useMemo(() => {
    if (externalDayData && (!dateStr || externalDayData.date === dateStr)) {
      return externalDayData;
    }
    return calculateDailyRasiPalan(dateStr);
  }, [externalDayData, dateStr]);

  const astrologerBrand = useMemo(() => {
    if (!includeBrand || !user) return null;
    const ph = user.pagerHeader || {};
    return {
      centreName: ph.centreName || user.centreName || user.businessName || '',
      name: user.name || '',
      phone: ph.phone || user.mobile || '',
      city: ph.address || user.city || '',
    };
  }, [includeBrand, user]);

  const messageText = useMemo(() => {
    if (!dayData) return '';
    if (broadcastMode === 'all27') {
      return buildAll27NakshatraWhatsAppText(dayData, {
        lang: msgLang,
        astrologerBrand,
      });
    }
    return buildAll12RasiWhatsAppText(dayData, {
      lang: msgLang,
      style: broadcastMode,
      includeNakshatras,
      includeChandrashtamam,
      astrologerBrand,
    });
  }, [dayData, msgLang, broadcastMode, includeNakshatras, includeChandrashtamam, astrologerBrand]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const handleWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(messageText)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200/80 dark:border-stone-700">
        {/* Format Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'detailed', label: isTa ? 'முழு 12 ராசி + நட்சத்திரம்' : 'Detailed All 12 Rasis' },
            { id: 'compact', label: isTa ? 'சுருக்க 12 ராசி (குழு)' : 'Compact 12 Rasis (Group)' },
            { id: 'all27', label: isTa ? '27 நட்சத்திர தாரா பலம்' : 'All 27 Nakshatras' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setBroadcastMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-all ${
                broadcastMode === m.id
                  ? 'bg-[#6B1522] text-amber-100 shadow-xs'
                  : 'bg-white dark:bg-stone-800 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-700 hover:border-amber-400'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Language + Date */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg overflow-hidden border border-amber-300 dark:border-stone-700 bg-white dark:bg-stone-800">
            {[
              { id: 'en', label: 'English' },
              { id: 'ta', label: 'தமிழ்' },
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setMsgLang(l.id)}
                className={`px-3 py-1.5 text-xs font-bold cursor-pointer ${
                  msgLang === l.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-600 dark:text-stone-300 hover:bg-amber-50 dark:hover:bg-stone-700'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>

          {!externalDayData && (
            <div className="relative flex items-center">
              <Calendar className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 absolute left-2.5 pointer-events-none" />
              <input
                type="date"
                value={dateStr}
                onChange={(e) => e.target.value && setDateStr(e.target.value)}
                className="pl-8 pr-2.5 py-1.5 rounded-lg bg-white dark:bg-stone-800 text-slate-900 dark:text-stone-100 text-xs font-bold border border-amber-300 dark:border-stone-700"
              />
            </div>
          )}
        </div>
      </div>

      {/* Options Checkboxes */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          {broadcastMode === 'detailed' && (
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeNakshatras}
                onChange={(e) => setIncludeNakshatras(e.target.checked)}
                className="accent-[#6B1522] w-3.5 h-3.5"
              />
              {isTa ? 'நட்சத்திர தாரா பலம் சேர்' : 'Include Nakshatra Tara Bala'}
            </label>
          )}
          {broadcastMode !== 'all27' && (
            <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={includeChandrashtamam}
                onChange={(e) => setIncludeChandrashtamam(e.target.checked)}
                className="accent-[#6B1522] w-3.5 h-3.5"
              />
              {isTa ? 'சந்திராஷ்டம எச்சரிக்கை & நேரம்' : 'Include Chandrashtamam Alert & Timings'}
            </label>
          )}
          <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeBrand}
              onChange={(e) => setIncludeBrand(e.target.checked)}
              className="accent-[#6B1522] w-3.5 h-3.5"
            />
            {isTa ? 'ஜோதிடர் / மைய விபரம் சேர்' : 'Include Astrologer / Centre Branding'}
          </label>
        </div>

        <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
          {messageText.length.toLocaleString()} {isTa ? 'எழுத்துக்கள்' : 'chars'}
        </div>
      </div>

      {/* Live WhatsApp Preview Box */}
      <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-900/60 bg-[#E5DDD5] dark:bg-[#0B141A] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-900 dark:text-emerald-300 uppercase tracking-wider">
            <MessageCircle className="w-3.5 h-3.5" />
            {isTa ? 'WhatsApp நேரடி முன்னோட்டம்' : 'Live WhatsApp Broadcast Preview'}
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
            <Sparkles className="w-2.5 h-2.5" />
            {dayData?.date}
          </span>
        </div>
        <textarea
          readOnly
          value={messageText}
          rows={15}
          className="w-full rounded-xl bg-[#DCF8C6] dark:bg-[#005C4B] text-slate-900 dark:text-stone-100 text-xs font-mono leading-relaxed p-3.5 border border-emerald-400/50 dark:border-emerald-800 focus:outline-none resize-y"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {onOpenPrintStudio && (
          <button
            type="button"
            onClick={onOpenPrintStudio}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 dark:bg-amber-950/50 dark:hover:bg-amber-900/60 text-amber-950 dark:text-amber-200 text-xs font-black border border-amber-300 dark:border-amber-700 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            {isTa ? 'A4 அச்சு / PDF ஸ்டுடியோ' : 'A4 Print / PDF Studio'}
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-stone-700 dark:hover:bg-stone-600 text-white text-xs font-black cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? (isTa ? 'நகலெடுக்கப்பட்டது!' : 'Copied!') : (isTa ? 'முழு செய்தியை நகலெடு' : 'Copy Full Broadcast')}
        </button>
        <button
          type="button"
          onClick={handleWhatsApp}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          {isTa ? 'WhatsApp-இல் பகிர்' : 'Share on WhatsApp'}
        </button>
      </div>
    </div>
  );
}
