import React, { useRef, useState } from 'react';
import { X, Printer, FileText, Star, Sparkles } from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import {
  RASI_NAMES_6,
  RASI_LORDS_6,
  RASI_DIRS_6,
  RASI_NAKSHATRA_ENTRIES,
  BROADCAST_PRINT_UI,
  localizeNakshatraName,
  getLocalizedTaraName,
  formatIstDateTime,
  formatChandrashtamamTransition,
} from '../utils/dailyRasiPalanEngine';

const PRINT_STYLES = `
  @page { size: A4 portrait; margin: 6mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 0; font-family: 'Segoe UI', 'Noto Sans Tamil', 'Noto Sans Devanagari', 'Noto Sans Kannada', 'Noto Sans Telugu', 'Noto Sans Bengali', Arial, sans-serif; color: #1c1917; background: #fff; }
  .a4-sheet {
    width: 198mm;
    min-height: 283mm;
    max-height: 284mm;
    margin: 0 auto 8mm auto;
    padding: 4.5mm 5mm;
    border: 2px solid #7A1A22;
    outline: 1px solid #D97706;
    outline-offset: -3.5px;
    background: #fff;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    page-break-after: always;
    break-after: page;
    overflow: hidden;
  }
  .a4-sheet:last-child { page-break-after: auto; break-after: auto; margin-bottom: 0; }
  .lh-wrap { border-bottom: 1.5px solid #7A1A22; padding-bottom: 3.5px; margin-bottom: 4px; flex-shrink: 0; }
  .lh-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0; }
  .lh-side-left { width: 108px; flex-shrink: 0; display: flex; align-items: center; justify-content: flex-start; }
  .lh-side-right { width: 108px; flex-shrink: 0; display: flex; flex-direction: column; align-items: flex-end; justify-content: center; gap: 2px; }
  .lh-logo { max-height: 46px; max-width: 104px; width: auto; height: auto; object-fit: contain; flex-shrink: 0; }
  .lh-astro-logo { max-height: 36px; max-width: 100px; width: auto; height: auto; object-fit: contain; background: #fff; flex-shrink: 0; }
  .lh-center { flex: 1; min-width: 0; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 1px; overflow: hidden; }
  .lh-inv { font-size: 8px; font-weight: 800; color: #92400E; letter-spacing: 1.2px; text-transform: uppercase; line-height: 1.15; }
  .lh-title { font-size: 13px; font-weight: 900; color: #7A1A22; line-height: 1.15; letter-spacing: 0.3px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lh-sub { font-size: 8.5px; color: #57534E; line-height: 1.2; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lh-page-num { font-size: 8px; font-weight: 800; color: #7A1A22; white-space: nowrap; }
  .banner { background: #7A1A22; color: #FEF3C7; padding: 4px 8px; border-radius: 3px; display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; font-weight: 800; margin-bottom: 4px; }
  .banner-badge { background: #F59E0B; color: #1C1917; padding: 1px 6px; border-radius: 99px; font-size: 8.5px; font-weight: 900; }
  .gocharam-strip { background: #FFFBEB; border: 1px solid #F59E0B; border-radius: 4px; padding: 4px 7px; margin-bottom: 4px; font-size: 8.5px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px; }
  .ch-box { background: #FFF1F2; border: 1px solid #FDA4AF; border-radius: 4px; padding: 4px 7px; margin-bottom: 5px; font-size: 8.3px; line-height: 1.3; }
  .ch-title { color: #9F1239; font-weight: 900; }
  .grid-2x3 { display: grid; grid-template-columns: 1fr 1fr; gap: 4.5px; flex: 1; align-content: start; }
  .rasi-card { border: 1px solid #D6D3D1; border-radius: 4px; padding: 4.5px 6px; background: #FFFEFC; display: flex; flex-direction: column; gap: 2.5px; break-inside: avoid; }
  .rasi-card.ch-active { border-color: #E11D48; background: #FFF5F6; }
  .rasi-head { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #E7E5E4; padding-bottom: 2px; }
  .rasi-name { font-size: 10px; font-weight: 900; color: #7A1A22; }
  .rasi-rate { font-size: 8.5px; font-weight: 900; padding: 1px 5px; border-radius: 99px; background: #FEF3C7; color: #92400E; }
  .rasi-rate.warn { background: #FFE4E6; color: #9F1239; }
  .rasi-tag { font-size: 7.8px; font-weight: 800; color: #92400E; }
  .rasi-ov { font-size: 8px; line-height: 1.25; color: #292524; }
  .areas-mini { display: grid; grid-template-columns: 1fr 1fr; gap: 2.5px 6px; font-size: 7.4px; line-height: 1.2; color: #44403C; border-top: 1px dashed #E7E5E4; padding-top: 2px; }
  .nak-pills { display: flex; flex-wrap: wrap; gap: 2.5px; padding-top: 2px; border-top: 1px dashed #E7E5E4; }
  .nak-pill { font-size: 7px; font-weight: 700; padding: 1px 4px; border-radius: 3px; background: #F5F5F4; border: 1px solid #D6D3D1; color: #1C1917; }
  .nak-pill.great { background: #ECFDF5; border-color: #6EE7B7; color: #065F46; }
  .nak-pill.caution { background: #FFF1F2; border-color: #FDA4AF; color: #9F1239; }
  .lucky-bar { font-size: 7.3px; color: #57534E; background: #FAF3E0; padding: 2px 5px; border-radius: 3px; display: flex; flex-wrap: wrap; gap: 6px; font-weight: 700; }
  .remedy-line { font-size: 7.3px; color: #7A1A22; font-weight: 700; }
  .single-areas { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin: 6px 0; }
  .single-area { border: 1px solid #E7E5E4; border-radius: 5px; padding: 6px 8px; background: #FAFAF9; }
  .single-area-head { display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 800; color: #7A1A22; margin-bottom: 3px; }
  .bar-bg { height: 5px; background: #E7E5E4; border-radius: 99px; overflow: hidden; margin-bottom: 4px; }
  .bar-fill { height: 100%; background: #D97706; border-radius: 99px; }
  .single-naks { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px; margin: 6px 0; }
  .single-nak { border: 1px solid #D6D3D1; border-radius: 5px; padding: 6px; background: #fff; font-size: 8.2px; line-height: 1.3; }
  .tbl-27 { width: 100%; border-collapse: collapse; font-size: 8px; line-height: 1.22; }
  .tbl-27 th { background: #FAF3E0; color: #7A1A22; font-weight: 900; border: 1px solid #D6D3D1; padding: 2.5px 4px; text-align: left; }
  .tbl-27 td { border: 1px solid #E7E5E4; padding: 2px 4px; vertical-align: middle; }
  .tbl-27 tr.row-peak { background: #FFE4E6; font-weight: 800; }
  .tbl-27 tr.row-great { background: #F0FDF4; }
  .tbl-27 tr.row-caution { background: #FFF7ED; }
  .page-foot { border-top: 1px solid #D6D3D1; padding-top: 3px; margin-top: 4px; display: flex; justify-content: space-between; font-size: 7.8px; color: #57534E; font-weight: 600; }
`;

export default function DailyRasiPalanPrintModal({
  isOpen,
  onClose,
  dayData,
  activeRasi,
  localizedDate = '',
  initialTemplate = 'all12',
}) {
  const { lang } = useLang();
  const { user } = useAuth();
  const [template, setTemplate] = useState(initialTemplate);
  const printContentRef = useRef(null);

  const isTa = lang === 'ta';
  const L = BROADCAST_PRINT_UI[lang] || BROADCAST_PRINT_UI.en;
  const rasiLabel = (idx) => RASI_NAMES_6[idx]?.[lang] || RASI_NAMES_6[idx]?.en || '';
  const lordLabel = (l) => RASI_LORDS_6[l]?.[lang] || l || '';
  const dirLabel = (d) => RASI_DIRS_6[d]?.[lang] || d || '';
  const nakName = (en, ta) => localizeNakshatraName(en, ta, lang);
  const taraName = (taraNum) => getLocalizedTaraName(taraNum, lang);

  const lh = getInitialLetterhead(user, isTa);
  const useCustomBrand = Boolean(lh && (lh.isReferredAstrologer || (user?.role !== 'client' && lh.line1)));
  const brand = useCustomBrand
    ? {
        invocation: lh.invocation || `|| ${L.invocation} ||`,
        title: lh.line1 || 'ASTROJIT',
        subtitle: lh.line2 || L.brandTagline,
        address: [lh.address1, lh.address2].filter(Boolean).join(' • '),
        contact: lh.phoneEmail || '',
        astrologerLogo: lh.astrologerLogo || '',
      }
    : {
        invocation: `|| ${L.invocation} ||`,
        title: 'ASTROJIT',
        subtitle: L.brandTagline,
        address: 'Powered by Jishnu Infotech Private Limited',
        contact: '+91 95668 23219 • https://astrojit.co.in/',
        astrologerLogo: '',
      };

  if (!isOpen || !dayData) return null;

  const chIdx = dayData.chandrashtamamRasiIdx;
  const chTiming = dayData.chandrashtamamTiming;
  const chStars = (RASI_NAKSHATRA_ENTRIES[chIdx] || []).map((entry) => {
    const nk = dayData.nakshatras?.[entry.idx];
    const name = nakName(nk?.nameEn, nk?.nameTa);
    return entry.pada ? `${name} (${entry.pada})` : name;
  });
  const rasiTimingStr = chTiming
    ? `${formatIstDateTime(chTiming.rasiStartMs, lang)} → ${formatIstDateTime(chTiming.rasiEndMs, lang)} IST`
    : '';
  const peakTimingStr = chTiming
    ? `${formatIstDateTime(chTiming.peakStarStartMs, lang)} → ${formatIstDateTime(chTiming.peakStarEndMs, lang)} IST`
    : '';
  const transitionText = formatChandrashtamamTransition(dayData, lang);
  const moonNakDisplay = nakName(dayData.moonNakEn, dayData.moonNakTa);
  const peakNakDisplay = nakName(dayData.peakChandrashtamaNakEn, dayData.peakChandrashtamaNakTa);

  const handlePrintNow = () => {
    const html = printContentRef.current?.innerHTML;
    if (!html) return;
    const win = window.open('', '_blank', 'width=920,height=1100');
    if (!win) {
      window.print();
      return;
    }
    const docTitle = `Astrojit_Daily_Rasi_Palan_${dayData.date}_${template}_${lang}`;
    win.document.open();
    win.document.write(`<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <title>${docTitle}</title>
  <style>${PRINT_STYLES}</style>
</head>
<body>${html}</body>
</html>`);
    win.document.close();
    setTimeout(() => {
      win.focus();
      win.print();
    }, 350);
  };

  const renderLetterhead = (pageLabel) => (
    <div className="lh-wrap">
      <div className="lh-row">
        <div className="lh-side-left">
          <img
            src={`${window.location.origin}/astrojit-logo.webp`}
            alt="AstroJit"
            className="lh-logo"
            onError={(e) => { e.currentTarget.style.display = 'none'; }}
          />
        </div>
        <div className="lh-center">
          <div className="lh-inv">{brand.invocation}</div>
          <div className="lh-title">{brand.title}</div>
          {brand.subtitle && <div className="lh-sub" style={{ fontWeight: 700, color: '#292524' }}>{brand.subtitle}</div>}
          {brand.address && <div className="lh-sub">{brand.address}</div>}
          {brand.contact && <div className="lh-sub" style={{ fontWeight: 700, color: '#1c1917' }}>{brand.contact}</div>}
        </div>
        <div className="lh-side-right">
          {brand.astrologerLogo && (
            <img
              src={brand.astrologerLogo}
              alt="Astrologer Logo"
              className="lh-astro-logo"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
          )}
          <div className="lh-page-num">
            {pageLabel}
          </div>
        </div>
      </div>
    </div>
  );

  const renderFooter = (pageLabel) => (
    <div className="page-foot">
      <span>{dayData.date} • {L.footerCredit}</span>
      <span>ASTROJIT • https://astrojit.co.in/ • {pageLabel}</span>
    </div>
  );

  const renderRasiGridCard = (r, idx) => (
    <div key={r.key} className={`rasi-card ${r.isChandrashtamam ? 'ch-active' : ''}`}>
      <div className="rasi-head">
        <div className="rasi-name">
          {r.symbol} {idx + 1}. {rasiLabel(r.index)}
        </div>
        <div className={`rasi-rate ${r.isChandrashtamam ? 'warn' : ''}`}>
          {r.isChandrashtamam ? '⚠️ 8H • ' : ''}★ {r.rating}/5
        </div>
      </div>
      <div className="rasi-tag">
        {isTa ? r.tagTa : r.tagEn} • {L.colLord}: {lordLabel(r.lordEn)}
      </div>
      <div className="rasi-ov">{isTa ? r.overviewTa : r.overviewEn}</div>
      <div className="areas-mini">
        <div><strong>{L.career} ({r.scores.career}%):</strong> {isTa ? r.careerTa : r.careerEn}</div>
        <div><strong>{L.finance} ({r.scores.finance}%):</strong> {isTa ? r.financeTa : r.financeEn}</div>
        <div><strong>{L.family} ({r.scores.family}%):</strong> {isTa ? r.familyTa : r.familyEn}</div>
        <div><strong>{L.health} ({r.scores.health}%):</strong> {isTa ? r.healthTa : r.healthEn}</div>
      </div>
      <div className="nak-pills">
        {(r.nakshatraPalans || []).map((nk) => {
          const disp = nk.padaLabel ? `${nakName(nk.nameEn, nk.nameTa)} (${nk.padaLabel})` : nakName(nk.nameEn, nk.nameTa);
          return (
            <span
              key={`${r.index}-${nk.index}-${nk.padaLabel}`}
              className={`nak-pill ${nk.isPeakChandrashtamam || nk.tone === 'caution' ? 'caution' : nk.tone === 'great' ? 'great' : ''}`}
            >
              ★ {disp}: {taraName(nk.taraNum)} ({nk.rating})
            </span>
          );
        })}
      </div>
      <div className="lucky-bar">
        <span>🎨 {isTa ? r.luckyColorTa : r.luckyColorEn}</span>
        <span>🔢 {r.luckyNumber}</span>
        <span>🧭 {dirLabel(r.luckyDirEn)}</span>
        <span>⏰ {r.luckyTime}</span>
      </div>
      <div className="remedy-line">
        🙏 {isTa ? r.remedyTa : r.remedyEn}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white dark:bg-[#1B1614] border border-amber-300/60 dark:border-stone-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Top Modal Controls */}
        <div className="p-4 border-b border-slate-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#4A0E17] to-[#6B1522] text-white">
          <div className="flex items-center gap-2.5">
            <Printer className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-sm sm:text-base font-black">{L.modalPrintTitle}</h2>
              <p className="text-[11px] text-amber-200/90">{localizedDate}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all12', icon: FileText, label: L.tplAll12 },
              { id: 'single', icon: Sparkles, label: `${L.tplSingle} (${rasiLabel(activeRasi?.index || 0)})` },
              { id: 'all27', icon: Star, label: L.tplAll27 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTemplate(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    template === tab.id
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'bg-white/10 text-amber-100 hover:bg-white/20'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}

            <button
              type="button"
              onClick={handlePrintNow}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              {L.printNow}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Scaled A4 Preview Area */}
        <div className="flex-1 overflow-auto bg-slate-200/80 dark:bg-stone-950 p-4">
          <style>{PRINT_STYLES}</style>
          <div ref={printContentRef}>
            {/* TEMPLATE A: ALL 12 RASIS (2 A4 PAGES — NO PART 1 / PART 2 LABELS) */}
            {template === 'all12' && (
              <>
                <div className="a4-sheet">
                  <div>
                    {renderLetterhead(`${L.page} 1 / 2`)}
                    <div className="banner">
                      <span>✨ {L.pdfAll12Title}</span>
                      <span className="banner-badge">{localizedDate}</span>
                    </div>
                    <div className="gocharam-strip">
                      <span>🌙 <strong>{L.todaysMoon}:</strong> {rasiLabel(dayData.moonRasiIdx)} ({moonNakDisplay} – {L.pada} {dayData.moonPada})</span>
                      <span>🪐 <strong>{L.jupiter}:</strong> {rasiLabel(dayData.jupRasiIdx)} • <strong>{L.saturn}:</strong> {rasiLabel(dayData.satRasiIdx)}</span>
                    </div>
                    <div className="ch-box">
                      <span className="ch-title">⚠️ {L.chToday}:</span>{' '}
                      <strong>{rasiLabel(chIdx)}</strong> ({chStars.join(', ')}) |{' '}
                      <strong>{L.rasiTiming}:</strong> {rasiTimingStr} |{' '}
                      <strong>★ {L.peakStar}:</strong> {peakNakDisplay} ({peakTimingStr})
                      {transitionText ? <div style={{ marginTop: '2px', color: '#92400E', fontWeight: 700 }}>🔄 {transitionText}</div> : null}
                    </div>
                    <div className="grid-2x3">
                      {dayData.rasis.slice(0, 6).map((r, i) => renderRasiGridCard(r, i))}
                    </div>
                  </div>
                  {renderFooter(`${L.page} 1 / 2`)}
                </div>

                <div className="a4-sheet">
                  <div>
                    {renderLetterhead(`${L.page} 2 / 2`)}
                    <div className="banner">
                      <span>✨ {L.pdfAll12Title}</span>
                      <span className="banner-badge">{localizedDate}</span>
                    </div>
                    <div className="grid-2x3">
                      {dayData.rasis.slice(6, 12).map((r, i) => renderRasiGridCard(r, i + 6))}
                    </div>
                  </div>
                  {renderFooter(`${L.page} 2 / 2`)}
                </div>
              </>
            )}

            {/* TEMPLATE B: SINGLE RASI CLIENT HANDOUT (1 A4 PAGE) */}
            {template === 'single' && activeRasi && (
              <div className="a4-sheet">
                <div>
                  {renderLetterhead(`${L.page} 1 / 1`)}
                  <div className="banner">
                    <span>{activeRasi.symbol} {rasiLabel(activeRasi.index)} — {L.pdfSingleSubtitle}</span>
                    <span className="banner-badge">★ {activeRasi.rating} / 5</span>
                  </div>
                  <div className="gocharam-strip">
                    <span>🗓️ <strong>{localizedDate}</strong></span>
                    <span>🌙 {rasiLabel(dayData.moonRasiIdx)} ({moonNakDisplay})</span>
                    <span>{L.colLord}: <strong>{lordLabel(activeRasi.lordEn)}</strong> • {L.todaysMoon}: {activeRasi.moonHouse}H • {L.jupiter}: {activeRasi.jupHouse}H • {L.saturn}: {activeRasi.satHouse}H</span>
                  </div>

                  {(activeRasi.isChandrashtamam || (chTiming?.transition?.isToday && activeRasi.index === chTiming.transition.toRasiIdx)) && (
                    <div className="ch-box">
                      <div className="ch-title">⚠️ {L.chAlert}</div>
                      {activeRasi.isChandrashtamam && <div>{L.rasiTiming}: <strong>{rasiTimingStr}</strong> | ★ {peakNakDisplay}: <strong>{peakTimingStr}</strong></div>}
                      {transitionText && <div style={{ color: '#92400E', fontWeight: 700 }}>🔄 {transitionText}</div>}
                    </div>
                  )}

                  <div style={{ border: '1px solid #F59E0B', background: '#FFFBEB', borderRadius: '5px', padding: '8px 10px', marginBottom: '6px' }}>
                    <div style={{ fontSize: '9px', fontWeight: 900, color: '#7A1A22', marginBottom: '3px', textTransform: 'uppercase' }}>
                      {L.overview} — {isTa ? activeRasi.tagTa : activeRasi.tagEn}
                    </div>
                    <div style={{ fontSize: '10px', lineHeight: 1.45, color: '#1C1917' }}>
                      {isTa ? activeRasi.overviewTa : activeRasi.overviewEn}
                    </div>
                    {(isTa ? activeRasi.transitNotesTa : activeRasi.transitNotesEn).map((n, i) => (
                      <div key={i} style={{ fontSize: '8.5px', color: '#92400E', fontWeight: 700, marginTop: '3px' }}>🪐 {n}</div>
                    ))}
                  </div>

                  <div className="single-areas">
                    {[
                      { t: L.career, s: activeRasi.scores.career, txt: isTa ? activeRasi.careerTa : activeRasi.careerEn },
                      { t: L.finance, s: activeRasi.scores.finance, txt: isTa ? activeRasi.financeTa : activeRasi.financeEn },
                      { t: L.family, s: activeRasi.scores.family, txt: isTa ? activeRasi.familyTa : activeRasi.familyEn },
                      { t: L.health, s: activeRasi.scores.health, txt: isTa ? activeRasi.healthTa : activeRasi.healthEn },
                    ].map((a) => (
                      <div key={a.t} className="single-area">
                        <div className="single-area-head">
                          <span>{a.t}</span>
                          <span>{a.s}%</span>
                        </div>
                        <div className="bar-bg"><div className="bar-fill" style={{ width: `${a.s}%` }} /></div>
                        <div style={{ fontSize: '8.8px', lineHeight: 1.35, color: '#292524' }}>{a.txt}</div>
                      </div>
                    ))}
                  </div>

                  <div style={{ fontSize: '9.5px', fontWeight: 900, color: '#7A1A22', marginTop: '6px' }}>
                    ⭐ {L.nakPalan}
                  </div>
                  <div className="single-naks">
                    {(activeRasi.nakshatraPalans || []).map((nk) => {
                      const disp = nk.padaLabel ? `${nakName(nk.nameEn, nk.nameTa)} (${nk.padaLabel})` : nakName(nk.nameEn, nk.nameTa);
                      return (
                        <div key={`${nk.index}-${nk.padaLabel}`} className="single-nak" style={{ borderColor: nk.isPeakChandrashtamam ? '#E11D48' : '#D6D3D1', background: nk.isPeakChandrashtamam ? '#FFF1F2' : '#fff' }}>
                          <div style={{ fontWeight: 900, color: '#7A1A22', fontSize: '9px' }}>
                            ⭐ {disp} (★ {nk.rating})
                          </div>
                          <div style={{ fontWeight: 800, color: '#92400E', margin: '2px 0' }}>
                            {taraName(nk.taraNum)} {nk.isPeakChandrashtamam ? '⚠️ 17th' : ''}
                          </div>
                          <div style={{ color: '#292524' }}>{isTa ? nk.palanTa : nk.palanEn}</div>
                          <div style={{ marginTop: '3px', fontWeight: 700, color: '#44403C' }}>
                            💡 {isTa ? nk.tipTa : nk.tipEn}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="lucky-bar" style={{ fontSize: '8.8px', padding: '6px 10px', justifyContent: 'space-between', marginTop: '6px' }}>
                    <span>🎨 <strong>{L.color}:</strong> {isTa ? activeRasi.luckyColorTa : activeRasi.luckyColorEn}</span>
                    <span>🔢 <strong>{L.number}:</strong> {activeRasi.luckyNumber}</span>
                    <span>⏰ <strong>{L.time}:</strong> {activeRasi.luckyTime}</span>
                    <span>🧭 <strong>{L.direction}:</strong> {dirLabel(activeRasi.luckyDirEn)}</span>
                  </div>

                  <div style={{ border: '1px solid #7A1A22', background: '#FDF2F2', borderRadius: '5px', padding: '7px 10px', marginTop: '6px', fontSize: '9px' }}>
                    <strong style={{ color: '#7A1A22' }}>🙏 {L.remedy}:</strong>{' '}
                    <span>{isTa ? activeRasi.remedyTa : activeRasi.remedyEn}</span>
                  </div>
                </div>
                {renderFooter(`${L.page} 1 / 1`)}
              </div>
            )}

            {/* TEMPLATE C: ALL 27 NAKSHATRAS TARA BALA CHART (1 A4 PAGE) */}
            {template === 'all27' && (
              <div className="a4-sheet">
                <div>
                  {renderLetterhead(`${L.page} 1 / 1`)}
                  <div className="banner">
                    <span>⭐ {L.pdfAll27Title}</span>
                    <span className="banner-badge">{localizedDate}</span>
                  </div>
                  <div className="gocharam-strip">
                    <span>🌙 <strong>{L.todaysStar}:</strong> {moonNakDisplay} ({rasiLabel(dayData.moonRasiIdx)})</span>
                    <span>⚠️ <strong>{L.peakStar}:</strong> {peakNakDisplay} ({peakTimingStr})</span>
                  </div>
                  <table className="tbl-27">
                    <thead>
                      <tr>
                        <th style={{ width: '4%' }}>#</th>
                        <th style={{ width: '16%' }}>{L.colNakshatra}</th>
                        <th style={{ width: '13%' }}>{L.colRasi}</th>
                        <th style={{ width: '10%' }}>{L.colLord}</th>
                        <th style={{ width: '16%' }}>{L.colTara}</th>
                        <th style={{ width: '7%' }}>★</th>
                        <th style={{ width: '34%' }}>{L.colGuidance}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dayData.nakshatras || []).map((nk, i) => (
                        <tr
                          key={nk.index}
                          className={nk.isPeakChandrashtamam ? 'row-peak' : nk.tone === 'great' ? 'row-great' : nk.tone === 'caution' ? 'row-caution' : ''}
                        >
                          <td>{i + 1}</td>
                          <td style={{ fontWeight: 800, color: '#7A1A22' }}>
                            {nakName(nk.nameEn, nk.nameTa)}{nk.isPeakChandrashtamam ? ' ⚠️' : ''}
                          </td>
                          <td>{rasiLabel(nk.primaryRasiIdx).split(' ')[0]}</td>
                          <td>{lordLabel(nk.lordEn)}</td>
                          <td style={{ fontWeight: 700 }}>{taraName(nk.taraNum)}</td>
                          <td style={{ fontWeight: 800 }}>{nk.rating}</td>
                          <td>{isTa ? nk.tipTa : nk.tipEn}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {renderFooter(`${L.page} 1 / 1`)}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
