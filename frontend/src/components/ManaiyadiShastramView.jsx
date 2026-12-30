import React, { useMemo, useState, useEffect } from 'react';
import {
  Ruler, Sparkles, CheckCircle2, ShieldAlert, Printer, Share2,
  DoorOpen, Layers, Search, Award, Wand2, Lock
} from 'lucide-react';
import { NAKSHATRAS } from '../utils/thirukanithaEngine';
import {
  MANAIYADI_TABLE,
  calculateManaiyadiAndAayadi,
  readSharedPropertyDetails,
  writeSharedPropertyDetails,
  nakToDefaultRasi,
} from '../utils/vastuManaiyadiEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { getInitialLetterhead } from './LetterheadBrandingModal';

const TITLE_I18N = {
  en: 'Mana Adi Shastram & Aayadi Ganitham Calculator',
  ta: 'மனையடி சாஸ்திரம் & ஆயாதி கணிதம் (அடி அளவு ஆய்வு)',
  hi: 'मनैयडि शास्त्र एवं आयादि गणित कैलकुलेटर',
  kn: 'ಮನೆಯಡಿ ಶಾಸ್ತ್ರ ಮತ್ತು ಆಯಾದಿ ಗಣಿತ ಕ್ಯಾಲ್ಕುಲೇಟರ್',
  te: 'మనైయడి శాస్త్రం & ఆయాది గణితం క్యాలిక్యులేటర్',
  bn: 'মানাইয়াড়ি শাস্ত্র ও আয়াদি গণিত ক্যালকুলেটর',
};

export default function ManaiyadiShastramView({ horoscope, birthData, lang = 'en', onNavigate }) {
  const { user, getFeatureQuota, requestPlanUpgrade } = useAuth();
  const isTa = lang === 'ta';
  const letterhead = useMemo(() => getInitialLetterhead(user, isTa, birthData), [user, isTa, birthData?.referredAstrologer]);
  const manaiyadiQuota = getFeatureQuota ? getFeatureQuota('module', 'manaiyadi') : { unlimited: true, limit: 0, used: 0, exhausted: false, fingerprints: [] };

  const shared = useMemo(() => readSharedPropertyDetails(), []);
  const defaultNak = horoscope?.planets?.find((p) => p.id === 'moon')?.nakshatraIndex ?? horoscope?.summary?.nakshatraIndex ?? 0;

  const [clientName, setClientName] = useState(() => shared?.clientName ?? birthData?.name ?? horoscope?.summary?.name ?? '');
  const [lengthFt, setLengthFt] = useState(() => Number(shared?.lengthFt ?? shared?.buildLength) || 30);
  const [lengthIn, setLengthIn] = useState(() => Number(shared?.lengthIn) || 0);
  const [breadthFt, setBreadthFt] = useState(() => Number(shared?.breadthFt ?? shared?.buildBreadth) || 20);
  const [breadthIn, setBreadthIn] = useState(() => Number(shared?.breadthIn) || 0);
  const [ownerNakIdx, setOwnerNakIdx] = useState(() => (typeof shared?.ownerNakIdx === 'number' ? shared.ownerNakIdx : defaultNak));
  const [doors, setDoors] = useState(() => Number(shared?.doors) || 4);
  const [windows, setWindows] = useState(() => Number(shared?.windows) || 6);
  const [steps, setSteps] = useState(() => Number(shared?.steps) || 17);
  const [tableFilter, setTableFilter] = useState('good'); // 'all' | 'good' | 'avoid'
  const [unlockedManaiyadiFps, setUnlockedManaiyadiFps] = useState({});
  const [manaiyadiQuotaErr, setManaiyadiQuotaErr] = useState('');
  const [consumingManaiyadi, setConsumingManaiyadi] = useState(false);

  const currentManaiyadiFp = [
    String(clientName || 'owner').trim().toLowerCase(),
    `${lengthFt}x${lengthIn}`,
    `${breadthFt}x${breadthIn}`,
    String(ownerNakIdx),
  ].join('|');
  const isManaiyadiUnlocked =
    manaiyadiQuota.unlimited ||
    Boolean(unlockedManaiyadiFps[currentManaiyadiFp]) ||
    (Boolean(currentManaiyadiFp) && manaiyadiQuota.fingerprints.includes(currentManaiyadiFp));

  const handleUnlockManaiyadi = async () => {
    setManaiyadiQuotaErr('');
    if (!user || manaiyadiQuota.unlimited || isManaiyadiUnlocked) return;
    setConsumingManaiyadi(true);
    try {
      await API.consumeFeatureQuota({
        category: 'module',
        featureKey: 'manaiyadi',
        fingerprint: currentManaiyadiFp,
        summary: `${clientName || 'Owner'} • ${lengthFt}'${lengthIn}" × ${breadthFt}'${breadthIn}"`,
      });
      setUnlockedManaiyadiFps((prev) => ({ ...prev, [currentManaiyadiFp]: true }));
      window.dispatchEvent(new Event('astrojit-subscription-updated'));
    } catch (err) {
      setManaiyadiQuotaErr(
        err?.message ||
          (manaiyadiQuota.isPerMonth
            ? (isTa ? 'மனையடி சாஸ்திர மாதாந்திர வரம்பு முடிந்துவிட்டது.' : 'Monthly Mana Adi Shastram limit reached on your plan. Please upgrade.')
            : (isTa ? 'மனையடி சாஸ்திர தொகுப்பு வரம்பு முடிந்துவிட்டது.' : 'Pack Mana Adi Shastram limit reached on your plan. Please upgrade.'))
      );
    } finally {
      setConsumingManaiyadi(false);
    }
  };

  // Continuously sync Mana Adi details to shared bridge so Vastu Shastram reflects every change automatically
  useEffect(() => {
    writeSharedPropertyDetails({
      clientName,
      lengthFt,
      lengthIn,
      breadthFt,
      breadthIn,
      buildLength: lengthFt,
      buildBreadth: breadthFt,
      ownerNakIdx,
      ownerRasi: nakToDefaultRasi(ownerNakIdx),
      doors,
      windows,
      steps,
    });
  }, [clientName, lengthFt, lengthIn, breadthFt, breadthIn, ownerNakIdx, doors, windows, steps]);

  const calc = useMemo(
    () =>
      calculateManaiyadiAndAayadi({
        lengthFt,
        lengthIn,
        breadthFt,
        breadthIn,
        ownerNakIdx,
        doors,
        windows,
        steps,
      }),
    [lengthFt, lengthIn, breadthFt, breadthIn, ownerNakIdx, doors, windows, steps]
  );

  const refRows = useMemo(() => {
    const entries = Object.entries(MANAIYADI_TABLE).map(([ft, info]) => ({ feet: Number(ft), ...info }));
    if (tableFilter === 'good') return entries.filter((e) => e.good);
    if (tableFilter === 'avoid') return entries.filter((e) => !e.good);
    return entries;
  }, [tableFilter]);

  const handlePrint = () => {
    const safeName = String(clientName || 'Client').replace(/\s+/g, '_');
    printElementById('printable-manaiyadi-shastram', `${safeName}_Manaiyadi_Aayadi_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '6mm',
      printType: 'manaiyadi',
    });
  };

  const handleWhatsAppShare = () => {
    const msg = isTa
      ? `📐 *ஆஸ்ட்ரோஜித் மனையடி சாஸ்திரம் & ஆயாதி கணிதம்* 📐\n\n` +
        `👤 *உரிமையாளர்:* ${clientName || 'வாடிக்கையாளர்'} (${calc.ownerNakNameTa})\n` +
        `📏 *அளவு:* ${calc.lengthFt} அடி × ${calc.breadthFt} அடி (${calc.area} ச.அடி • ${calc.kuzhiExact} குழி)\n` +
        `• நீளம் (${calc.lengthPalan.feet} அடி): ${calc.lengthPalan.good ? '✅ உத்தமம்' : '⚠️ தவிர்க்க'} — ${calc.lengthPalan.ta}\n` +
        `• அகலம் (${calc.breadthPalan.feet} அடி): ${calc.breadthPalan.good ? '✅ உத்தமம்' : '⚠️ தவிர்க்க'} — ${calc.breadthPalan.ta}\n` +
        `⭐ *20-பிரிவு ஆயாதி மதிப்பெண்:* ${calc.aayadiScore}% (${calc.passCount}/${calc.totalChecks})\n` +
        `🚪 *கதவு / ஜன்னல் / படி:* ${calc.counts.doors} / ${calc.counts.windows} / ${calc.counts.steps}\n\n` +
        `🌐 https://astrojit.co.in/`
      : `📐 *Astrojit Mana Adi Shastram & Aayadi Ganitham* 📐\n\n` +
        `👤 *Owner:* ${clientName || 'Client'} (${calc.ownerNakNameEn})\n` +
        `📏 *Dimensions:* ${calc.lengthFt} ft × ${calc.breadthFt} ft (${calc.area} sq.ft • ${calc.kuzhiExact} Kuzhi)\n` +
        `• Length (${calc.lengthPalan.feet} ft): ${calc.lengthPalan.good ? '✅ Auspicious' : '⚠️ Avoid'} — ${calc.lengthPalan.en}\n` +
        `• Breadth (${calc.breadthPalan.feet} ft): ${calc.breadthPalan.good ? '✅ Auspicious' : '⚠️ Avoid'} — ${calc.breadthPalan.en}\n` +
        `⭐ *20-Fold Shilpa Porutham Score:* ${calc.aayadiScore}% (${calc.passCount}/${calc.totalChecks})\n` +
        `🚪 *Doors / Windows / Steps:* ${calc.counts.doors} / ${calc.counts.windows} / ${calc.counts.steps}\n\n` +
        `🌐 https://astrojit.co.in/`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-700 to-[#0F2340] text-amber-100 flex items-center justify-center shadow-xs">
            <Ruler className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              {TITLE_I18N[lang] || TITLE_I18N.en}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {isTa
                ? 'நீளம் × அகலம் அடி பலன், 20-பிரிவு ஆயாதி சில்ப பொருத்தம் (கர்ப்பம், நேத்திரம், பஞ்சகம், சூத்திரம்), தாரா பலம் & 6–60 அடி அட்டவணை'
                : 'Length × Breadth Manaiyadi Palan, 20-Fold Classical Shilpa Porutham (incl. Garbham, Netharam, Panchagam, Sutharam) & 6–60 ft Chart'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigate && (
            <button
              type="button"
              onClick={() => {
                try {
                  sessionStorage.setItem('astrojit_vastu_handoff', JSON.stringify({ buildLength: lengthFt, buildBreadth: breadthFt, clientName }));
                } catch { /* ignore */ }
                onNavigate('vastu');
              }}
              className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isTa ? 'வாஸ்து வரைபடம் திறக்க →' : 'Open Vastu Blueprint →'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleWhatsAppShare}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{isTa ? 'வாட்ஸ்அப்' : 'WhatsApp'}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-700 to-[#0F2340] hover:from-emerald-800 hover:to-[#081529] text-amber-100 text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'A4 மனையடி அறிக்கை PDF' : 'Print / Save Manaiyadi A4 PDF'}</span>
          </button>
        </div>
      </div>

      {/* Interactive Calculator Inputs (No-Print) */}
      <div className="bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-4 space-y-3 no-print">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'உரிமையாளர் பெயர்' : 'Owner / Client Name'}
            </label>
            <input
              type="text"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder={isTa ? 'பெயரை உள்ளிடவும்...' : 'Enter owner name...'}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-semibold text-slate-900 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
              {isTa ? 'உரிமையாளர் ஜன்ம நட்சத்திரம்' : 'Owner Janma Nakshatra'}
            </label>
            <select
              value={ownerNakIdx}
              onChange={(e) => setOwnerNakIdx(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            >
              {NAKSHATRAS.map((n, idx) => (
                <option key={idx} value={idx}>{isTa ? n.ta : n.en}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
                {isTa ? 'நீளம் (அடி)' : 'Length (Feet)'}
              </label>
              <input
                type="number"
                min="4"
                max="300"
                value={lengthFt}
                onChange={(e) => setLengthFt(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
                {isTa ? 'அங்குலம் (In)' : 'Inches'}
              </label>
              <input
                type="number"
                min="0"
                max="11"
                value={lengthIn}
                onChange={(e) => setLengthIn(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
                {isTa ? 'அகலம் (அடி)' : 'Breadth (Feet)'}
              </label>
              <input
                type="number"
                min="4"
                max="300"
                value={breadthFt}
                onChange={(e) => setBreadthFt(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-black text-slate-900 dark:text-stone-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300 mb-1">
                {isTa ? 'அங்குலம் (In)' : 'Inches'}
              </label>
              <input
                type="number"
                min="0"
                max="11"
                value={breadthIn}
                onChange={(e) => setBreadthIn(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
              />
            </div>
          </div>
        </div>

        {/* Doors / Windows / Steps Inputs */}
        <div className="grid grid-cols-3 gap-3 pt-1">
          <div>
            <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
              {isTa ? 'மொத்த கதவுகள் (Doors)' : 'Total Doors Count'}
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={doors}
              onChange={(e) => setDoors(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
              {isTa ? 'மொத்த ஜன்னல்கள் (Windows)' : 'Total Windows Count'}
            </label>
            <input
              type="number"
              min="1"
              max="80"
              value={windows}
              onChange={(e) => setWindows(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            />
          </div>
          <div>
            <label className="block text-[10.5px] font-bold text-slate-600 dark:text-stone-400 mb-1">
              {isTa ? 'படிக்கட்டு எண்ணிக்கை (Steps)' : 'Staircase Steps Count'}
            </label>
            <input
              type="number"
              min="1"
              max="60"
              value={steps}
              onChange={(e) => setSteps(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-bold text-slate-900 dark:text-stone-100"
            />
          </div>
        </div>

        {!manaiyadiQuota.unlimited && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200/70 dark:border-stone-700">
            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-black border ${
              manaiyadiQuota.exhausted
                ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-700'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
            }`}>
              {isTa ? 'மனையடி வரம்பு:' : 'Mana Adi Quota:'} {manaiyadiQuota.used}/{manaiyadiQuota.limit}
            </span>
            <button
              type="button"
              disabled={consumingManaiyadi}
              onClick={handleUnlockManaiyadi}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-700 to-[#0F2340] hover:from-emerald-800 hover:to-[#081529] text-amber-100 text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {consumingManaiyadi
                  ? (isTa ? 'சரிபார்க்கிறது...' : 'Verifying Quota...')
                  : isManaiyadiUnlocked
                  ? (isTa ? 'கணிக்கப்பட்டது ✓' : 'Calculated ✓')
                  : (isTa ? 'மனையடி சாஸ்திரம் கணிக்கவும்' : 'Calculate Mana Adi Shastram')}
              </span>
            </button>
          </div>
        )}
      </div>

      {manaiyadiQuotaErr ? (
        <div className="bg-white dark:bg-[#1E1815] border-2 border-rose-300 dark:border-rose-700/60 rounded-2xl p-6 text-center space-y-2.5">
          <Lock className="w-8 h-8 text-rose-600 mx-auto" />
          <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
            {manaiyadiQuota.isPerMonth
              ? (isTa ? 'மனையடி சாஸ்திர மாதாந்திர வரம்பு முடிந்துவிட்டது' : 'Monthly Mana Adi Shastram Limit Reached')
              : (isTa ? 'மனையடி சாஸ்திர தொகுப்பு வரம்பு முடிந்துவிட்டது' : 'Pack Mana Adi Shastram Limit Reached')}
          </h4>
          <p className="text-xs text-slate-600 dark:text-stone-400">{manaiyadiQuotaErr}</p>
          {requestPlanUpgrade && (
            <button
              type="button"
              onClick={() => requestPlanUpgrade('manaiyadi', isTa ? 'மனையடி சாஸ்திரம்' : 'Mana Adi Shastram')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs cursor-pointer"
            >
              <span>{isTa ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
            </button>
          )}
        </div>
      ) : !isManaiyadiUnlocked ? (
        <div className="bg-emerald-50/70 dark:bg-[#1E1815] border-2 border-dashed border-emerald-300 dark:border-emerald-700/60 rounded-2xl p-6 text-center space-y-2">
          <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
            {isTa
              ? `நீளம், அகலம் & நட்சத்திரத்தை உள்ளிட்டு மேலே உள்ள "மனையடி சாஸ்திரம் கணிக்கவும்" பொத்தானை அழுத்தவும் (${manaiyadiQuota.used}/${manaiyadiQuota.limit} பயன்படுத்தப்பட்டது).`
              : `Enter plot dimensions & owner Nakshatra above, then click "Calculate Mana Adi Shastram" to view the full 20-Fold Aayadi report (${manaiyadiQuota.used}/${manaiyadiQuota.limit} used this month).`}
          </p>
        </div>
      ) : null}

      {/* PRINTABLE MANAIYADI & AAYADI DOSSIER */}
      {isManaiyadiUnlocked && (
      <div id="printable-manaiyadi-shastram" className="space-y-4 print:space-y-3 text-xs">
        <style>{`
          @media print {
            #printable-manaiyadi-shastram .mn-avoid-split { break-inside: avoid !important; page-break-inside: avoid !important; }
            #printable-manaiyadi-shastram .mn-sec-head { break-after: avoid !important; page-break-after: avoid !important; }
            #printable-manaiyadi-shastram .mn-print-grid-2 { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)) !important; gap: 8px !important; }
            #printable-manaiyadi-shastram .mn-print-grid-3 { display: grid !important; grid-template-columns: repeat(3, minmax(0, 1fr)) !important; gap: 8px !important; }
          }
        `}</style>

        {/* Print-only Studio Letterhead (Left: Astrojit Logo | Center: Referred Astrologer or Astrojit Default | Right: Astrologer Logo) */}
        <div className="hidden print:block border-b-2 border-emerald-900 pb-2 mb-3 space-y-1.5">
          {letterhead?.invocation && (
            <div className="text-center text-[9px] font-bold text-stone-800 tracking-[0.14em] uppercase">
              {letterhead.invocation}
            </div>
          )}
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
              <div className="text-sm font-black text-emerald-950 uppercase tracking-wide leading-tight">
                {letterhead?.line1 || letterhead?.studioName || 'ASTROJIT'}
              </div>
              {letterhead?.line2 && (
                <div className="text-[10px] font-bold text-stone-800 leading-tight">
                  {letterhead.line2}
                </div>
              )}
              {(letterhead?.address1 || letterhead?.address2) && (
                <div className="text-[9px] text-slate-600 leading-tight">
                  {[letterhead.address1, letterhead.address2].filter(Boolean).join(' • ')}
                </div>
              )}
              {letterhead?.phoneEmail && (
                <div className="text-[9px] font-semibold text-black leading-tight">
                  {letterhead.phoneEmail}
                </div>
              )}
            </div>
            <div className="w-[34mm] shrink-0 flex items-center justify-end">
              {(letterhead?.astrologerLogo || letterhead?.logoUrl) && (
                <img
                  src={letterhead.astrologerLogo || letterhead.logoUrl}
                  alt="Astrologer Logo"
                  className="h-12 w-auto max-w-[33mm] object-contain bg-white"
                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                />
              )}
            </div>
          </div>
          <div className="flex items-center justify-between pt-1 border-t border-emerald-300/80 text-[10px]">
            <div className="font-black text-emerald-900">{TITLE_I18N[lang] || TITLE_I18N.en}</div>
            <div className="text-slate-600 font-semibold">
              {clientName || (isTa ? 'வாடிக்கையாளர்' : 'Client')} • {calc.lengthFt} × {calc.breadthFt} ft ({calc.area} sq.ft • {calc.kuzhiExact} {isTa ? 'குழி' : 'Kuzhi'})
            </div>
          </div>
        </div>

        {/* 1. Summary Banner */}
        <div className="mn-avoid-split bg-gradient-to-br from-[#0B2239] via-[#123846] to-[#1A4236] text-white rounded-2xl p-4 sm:p-5 print:p-3.5 border border-amber-400/40 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                <span>{isTa ? 'மனையடி & 20-பிரிவு ஆயாதி கணித சுருக்கம்' : 'Manaiyadi & 20-Fold Aayadi Ganitham Summary'}</span>
              </div>
              <h4 className="text-base sm:text-lg font-black text-amber-100">
                {calc.lengthFt} {isTa ? 'அடி' : 'ft'} × {calc.breadthFt} {isTa ? 'அடி' : 'ft'} = {calc.area} {isTa ? 'சதுர அடி' : 'sq.ft'}
                <span className="ml-2 text-xs sm:text-sm font-extrabold text-emerald-200">
                  ({calc.kuzhiExact} {isTa ? 'குழி' : 'Kuzhi'})
                </span>
              </h4>
              <p className="text-[11px] text-emerald-100/85">
                {isTa
                  ? `உரிமையாளர்: ${clientName || 'வாடிக்கையாளர்'} • ஜன்ம நட்சத்திரம்: ${calc.ownerNakNameTa}`
                  : `Owner: ${clientName || 'Client'} • Janma Nakshatra: ${calc.ownerNakNameEn}`}
              </p>
            </div>
            <div className="bg-white/10 border border-amber-300/50 rounded-2xl px-5 py-2.5 text-center">
              <div className="text-2xl font-black text-amber-300 leading-none">{calc.aayadiScore}%</div>
              <div className="text-[9.5px] font-bold text-emerald-100 mt-1">
                {isTa ? `ஆயாதி (${calc.passCount}/${calc.totalChecks})` : `Aayadi (${calc.passCount}/${calc.totalChecks})`}
              </div>
            </div>
          </div>
        </div>

        {/* 2. Length & Breadth Manaiyadi Palan */}
        <div className="mn-avoid-split grid grid-cols-1 md:grid-cols-2 mn-print-grid-2 gap-3">
          {[
            { labelEn: 'Length Measurement (Neelam)', labelTa: 'நீள அடி அளவு பலன்', data: calc.lengthPalan },
            { labelEn: 'Breadth Measurement (Agalam)', labelTa: 'அகல அடி அளவு பலன்', data: calc.breadthPalan },
          ].map((item, idx) => (
            <div
              key={idx}
              className={`mn-avoid-split p-4 print:p-3 rounded-2xl border ${
                item.data.good
                  ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300/80 dark:border-emerald-800/50'
                  : 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300/80 dark:border-rose-800/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10.5px] font-black uppercase text-slate-700 dark:text-stone-300">
                  {isTa ? item.labelTa : item.labelEn}
                </div>
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-full ${
                    item.data.good ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {item.data.feet} {isTa ? 'அடி' : 'ft'} • {item.data.good ? (isTa ? 'உத்தமம்' : 'Auspicious') : (isTa ? 'தவிர்க்க' : 'Avoid')}
                </span>
              </div>
              <div className="text-sm font-black text-slate-900 dark:text-stone-100 mt-1.5">
                {isTa ? item.data.ta : item.data.en}
              </div>
            </div>
          ))}
        </div>

        {/* Smart Nearby Dimension Suggestions (No-Print clickable + Print visible) */}
        {calc.suggestions.length > 0 && (
          <div className="mn-avoid-split bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300/80 dark:border-amber-800/40 rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-900 dark:text-amber-200">
              <Wand2 className="w-3.5 h-3.5" />
              <span>
                {isTa
                  ? 'அருகிலுள்ள உத்தம மனையடி + ஆயாதி அளவுகள் (±2 அடிக்குள் — கிளிக் செய்து பயன்படுத்தலாம்)'
                  : 'Nearby Ideal Manaiyadi + Aayadi Dimensions (within ±2 ft — click to apply)'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {calc.suggestions.map((sg, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setLengthFt(sg.length);
                    setLengthIn(0);
                    setBreadthFt(sg.breadth);
                    setBreadthIn(0);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-stone-900 border border-amber-400/80 hover:bg-amber-100 dark:hover:bg-stone-800 text-[11px] font-bold text-slate-900 dark:text-stone-100 cursor-pointer"
                >
                  {sg.length} × {sg.breadth} ft ({sg.area} sq.ft) • {isTa ? `வரவு ${sg.aayam} > செலவு ${sg.vyayam}` : `Inc ${sg.aayam} > Exp ${sg.vyayam}`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 3. 20-Fold Classical Shilpa Porutham */}
        <div className="bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mn-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-emerald-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa
                  ? '1. 20-பிரிவு சில்ப & ஆயாதி பொருத்தம் (ஷோடச ஆயாதி + கர்ப்பம், நேத்திரம், பஞ்சகம், சூத்திரம்)'
                  : '1. 20-Fold Classical Shilpa Porutham (Shodasa Aayadi + Garbham, Netharam, Panchagam, Sutharam)'}
              </h4>
            </div>
            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-200">
              {calc.passCount} / {calc.totalChecks} {isTa ? 'பொருத்தம்' : 'Matched'} ({calc.aayadiScore}%)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mn-print-grid-2 gap-2.5">
            {calc.aayadiItems.map((it) => (
              <div
                key={it.id}
                className={`mn-avoid-split p-3 print:p-2.5 rounded-xl border ${
                  it.good
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200/80 dark:border-emerald-800/40'
                    : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200/80 dark:border-rose-800/40'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-black text-[11px] text-slate-900 dark:text-stone-100">
                    {isTa ? it.ta : it.en}
                  </span>
                  {it.good ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  )}
                </div>
                <div className="text-xs font-black text-emerald-900 dark:text-emerald-200 mt-1">
                  {isTa ? it.valTa : it.valEn}
                </div>
                <p className="text-[10.5px] text-slate-600 dark:text-stone-300 mt-1 leading-relaxed">
                  {isTa ? it.noteTa : it.noteEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Doors, Windows & Staircase Count Checker */}
        <div className="mn-avoid-split bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mn-sec-head flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-amber-600" />
            <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
              {isTa ? '2. கதவு, ஜன்னல் & மாடிப் படிக்கட்டு கணக்கு' : '2. Doors, Windows & Staircase Step Count Check'}
            </h4>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 mn-print-grid-3 gap-2.5">
            <div className={`mn-avoid-split p-3 rounded-xl border ${calc.counts.doorsOk ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200' : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200'}`}>
              <div className="font-black text-xs text-slate-900 dark:text-stone-100">
                {isTa ? `கதவுகள்: ${calc.counts.doors}` : `Doors: ${calc.counts.doors}`} — {calc.counts.doorsOk ? (isTa ? 'உத்தமம்' : 'Auspicious') : (isTa ? 'மாற்றவும்' : 'Adjust')}
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-stone-300 mt-1">
                {isTa ? 'இரட்டைப்படை எண்ணிக்கை (2, 4, 6, 8, 12...) சிறந்தது; 10, 20, 30 தவிர்க்கவும்.' : 'Even count (2, 4, 6, 8, 12...) is auspicious; avoid 10, 20, 30.'}
              </p>
            </div>
            <div className={`mn-avoid-split p-3 rounded-xl border ${calc.counts.windowsOk ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200' : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200'}`}>
              <div className="font-black text-xs text-slate-900 dark:text-stone-100">
                {isTa ? `ஜன்னல்கள்: ${calc.counts.windows}` : `Windows: ${calc.counts.windows}`} — {calc.counts.windowsOk ? (isTa ? 'உத்தமம்' : 'Auspicious') : (isTa ? 'மாற்றவும்' : 'Adjust')}
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-stone-300 mt-1">
                {isTa ? 'இரட்டைப்படை எண்ணிக்கை (2, 4, 6, 8...) காற்றோட்டமும் வளமும் தரும்.' : 'Even count (2, 4, 6, 8...) brings balanced airflow & harmony.'}
              </p>
            </div>
            <div className={`mn-avoid-split p-3 rounded-xl border ${calc.counts.stepsOk ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200' : 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200'}`}>
              <div className="font-black text-xs text-slate-900 dark:text-stone-100">
                {isTa ? `படிக்கட்டுகள்: ${calc.counts.steps}` : `Stair Steps: ${calc.counts.steps}`} — {calc.counts.stepsIdeal ? (isTa ? 'மிக உத்தமம்' : 'Ideal') : calc.counts.stepsOk ? (isTa ? 'நல்லது' : 'Good') : (isTa ? 'மாற்றவும்' : 'Adjust')}
              </div>
              <p className="text-[10.5px] text-slate-600 dark:text-stone-300 mt-1">
                {isTa ? 'ஒற்றைப்படை (11, 15, 17, 19, 21, 23) — 3-ஆல் வகுக்க மீதி 2 வருவது மிக உத்தமம்.' : 'Odd count (11, 15, 17, 19, 21, 23); remainder 2 when divided by 3 is ideal.'}
              </p>
            </div>
          </div>
        </div>

        {/* 5. Quick Reference Manaiyadi Table (6-60 Feet) */}
        <div className="bg-white dark:bg-[#1E1815] border border-emerald-200/80 dark:border-emerald-800/40 rounded-2xl p-4 print:p-3 space-y-3">
          <div className="mn-sec-head flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs sm:text-sm">
                {isTa ? '3. தமிழ் மனையடி சாஸ்திர அட்டவணை (6 – 60 அடி)' : '3. Tamil Manaiyadi Shastram Reference Chart (6 – 60 Feet)'}
              </h4>
            </div>
            <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-900 p-1 rounded-xl no-print">
              {[
                { id: 'good', en: 'Auspicious Only', ta: 'சுப அளவுகள்' },
                { id: 'all', en: 'All (4–60 ft)', ta: 'அனைத்தும்' },
                { id: 'avoid', en: 'Avoid', ta: 'தவிர்க்க' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTableFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                    tableFilter === tab.id ? 'bg-emerald-700 text-white' : 'text-stone-600 dark:text-stone-400'
                  }`}
                >
                  {isTa ? tab.ta : tab.en}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 mn-print-grid-3 gap-2">
            {refRows.map((row) => (
              <div
                key={row.feet}
                className={`mn-avoid-split px-2.5 py-2 rounded-xl border flex items-start justify-between gap-2 ${
                  row.good
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/15 border-emerald-200/70 dark:border-emerald-900/40'
                    : 'bg-rose-50/40 dark:bg-rose-950/15 border-rose-200/70 dark:border-rose-900/40'
                }`}
              >
                <div>
                  <div className="font-black text-[11px] text-slate-900 dark:text-stone-100">
                    {row.feet} {isTa ? 'அடி' : 'Feet'}
                  </div>
                  <div className="text-[10px] text-slate-600 dark:text-stone-300 leading-snug">
                    {isTa ? row.ta : row.en}
                  </div>
                </div>
                <span
                  className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                    row.good ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                  }`}
                >
                  {row.good ? (isTa ? 'சுபம்' : 'GOOD') : (isTa ? 'தவிர்' : 'AVOID')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
