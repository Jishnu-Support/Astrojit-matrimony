import React, { useMemo, useState } from 'react';
import { Copy, Check, Share2, MessageCircle, Calendar, Sparkles, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import {
  calculateDailyRasiPalan,
  buildAll12RasiWhatsAppText,
  buildAll27NakshatraWhatsAppText,
  BROADCAST_PRINT_UI,
} from '../utils/dailyRasiPalanEngine';

function getTodayIstIso(offsetDays = 0) {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 3600 * 1000 + offsetDays * 86400000);
  return ist.toISOString().slice(0, 10);
}

export default function DailyRasiPalanBroadcastPanel({
  initialDate,
  dayData: externalDayData = null,
  onOpenPrintStudio = null,
}) {
  const { user } = useAuth();
  const { lang } = useLang();
  const L = BROADCAST_PRINT_UI[lang] || BROADCAST_PRINT_UI.en;

  const [dateStr, setDateStr] = useState(initialDate || getTodayIstIso(0));
  const [broadcastMode, setBroadcastMode] = useState('detailed'); // 'detailed' | 'compact' | 'all27'
  const [includeNakshatras, setIncludeNakshatras] = useState(true);
  const [includeChandrashtamam, setIncludeChandrashtamam] = useState(true);
  const [includeBrand, setIncludeBrand] = useState(true);
  const [copied, setCopied] = useState(false);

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
        lang,
        astrologerBrand,
      });
    }
    return buildAll12RasiWhatsAppText(dayData, {
      lang,
      style: broadcastMode,
      includeNakshatras,
      includeChandrashtamam,
      astrologerBrand,
    });
  }, [dayData, lang, broadcastMode, includeNakshatras, includeChandrashtamam, astrologerBrand]);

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
      {/* Controls Bar (uses top navbar language automatically) */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-amber-50/70 dark:bg-stone-900 border border-amber-200/80 dark:border-stone-700">
        {/* Format Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'detailed', label: L.tabDetailed },
            { id: 'compact', label: L.tabCompact },
            { id: 'all27', label: L.tabAll27 },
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

        {/* Date selector when opened standalone (e.g., in WhatsApp Format Studio) */}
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
              {L.optNakshatras}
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
              {L.optChandrashtamam}
            </label>
          )}
          <label className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-stone-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeBrand}
              onChange={(e) => setIncludeBrand(e.target.checked)}
              className="accent-[#6B1522] w-3.5 h-3.5"
            />
            {L.optBrand}
          </label>
        </div>

        <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400">
          {messageText.length.toLocaleString()} {L.chars}
        </div>
      </div>

      {/* Live WhatsApp Preview Box */}
      <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-900/60 bg-[#E5DDD5] dark:bg-[#0B141A] p-3">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-emerald-900 dark:text-emerald-300 uppercase tracking-wider">
            <MessageCircle className="w-3.5 h-3.5" />
            {L.waPreviewTitle}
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
            {L.openPrintStudio}
          </button>
        )}
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 dark:bg-stone-700 dark:hover:bg-stone-600 text-white text-xs font-black cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? L.copied : L.copyBroadcast}
        </button>
        <button
          type="button"
          onClick={handleWhatsApp}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black shadow-xs cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          {L.shareWa}
        </button>
      </div>
    </div>
  );
}
