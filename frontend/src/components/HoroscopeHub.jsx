import React, { useState, useEffect, Suspense } from 'react';
import TabDisclaimer from './TabDisclaimer';
import {
  Sparkles,
  Printer,
  Monitor,
  FileText,
  Clock,
  ArrowLeft,
  BookOpen,
  Lock
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useClientBirth } from '../context/ClientBirthContext';
import { API } from '../api';
import { buildCanonicalPersonFingerprint } from '../utils/quotaFingerprint';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { TabLoader } from './ModuleLoader';
import ThirukanithaHoroscopeView from './ThirukanithaHoroscopeView';
import BirthDetailsIntakeCard from './BirthDetailsIntakeCard';

const loadA4PatrikaPrint = () => import('./HoroscopeA4PatrikaPrint');
const loadMultiPagePrint = () => import('./HoroscopeMultiPagePrint');
const HoroscopeA4PatrikaPrint = lazyWithRetry(loadA4PatrikaPrint);
const HoroscopeMultiPagePrint = lazyWithRetry(loadMultiPagePrint);

export default function HoroscopeHub({
  initialClient = null,
  onClose,
  hideClientLookup = false,
  onClientSaved
}) {
  const { lang } = useLang();
  const { user, subscription, hasSubFeatureAccess, getFeatureQuota, requestPlanUpgrade } = useAuth();
  const isTa = lang === 'ta';
  const allowPdfExport = subscription?.entitlements?.allowPdfExport !== false;
  const allowScreen = !hasSubFeatureAccess || hasSubFeatureAccess('horoscope.screen');
  const allowOnePage = allowPdfExport && (!hasSubFeatureAccess || hasSubFeatureAccess('horoscope.onepage'));
  const allowBooklet = allowPdfExport && (!hasSubFeatureAccess || hasSubFeatureAccess('horoscope.booklet'));
  const onePageQuota = getFeatureQuota ? getFeatureQuota('horoscope', 'onePagePrint') : { unlimited: true, limit: 0, used: 0, fingerprints: [] };
  const bookletQuota = getFeatureQuota ? getFeatureQuota('horoscope', 'bookletPrint') : { unlimited: true, limit: 0, used: 0, fingerprints: [] };

  // Toggle Mode: 'screen' (Horoscope Screen View) | 'print' (Horoscope Print)
  const [horoscopeMode, setHoroscopeMode] = useState('screen');
  // Print Sub-Mode: 'onepage' (A4 1-Pager) | 'multipage' (Half A4 / A5 Multi-Pager)
  const [printFormat, setPrintFormat] = useState('onepage');
  const [printQuotaBlocked, setPrintQuotaBlocked] = useState({ onepage: '', multipage: '' });
  const [unlockedPrintViews, setUnlockedPrintViews] = useState({});

  // Client view should not have the previous client search bar; astrologer portal requires it
  const shouldHideLookup = Boolean(hideClientLookup || user?.role === 'client');

  const {
    clientData,
    updateField,
    activeBirthData,
    calculatedHoroscope,
    calcKey,
    selectClient,
    refreshCalculations
  } = useClientBirth();

  const activePersonFp = buildCanonicalPersonFingerprint({
    name: activeBirthData?.name,
    dob: activeBirthData?.dob,
    dobTime: activeBirthData?.dobTime,
    dobPlace: activeBirthData?.city || activeBirthData?.placeName,
  });

  const ensurePrintViewQuota = async (targetFormat) => {
    const featureKey = targetFormat === 'onepage' ? 'onePagePrint' : 'bookletPrint';
    const quota = targetFormat === 'onepage' ? onePageQuota : bookletQuota;
    if (!user || quota.unlimited || !activeBirthData?.name?.trim() || !activeBirthData?.dob?.trim()) {
      setPrintQuotaBlocked((prev) => ({ ...prev, [targetFormat]: '' }));
      return true;
    }
    const cacheKey = `${featureKey}::${activePersonFp}`;
    if (unlockedPrintViews[cacheKey] || (activePersonFp && quota.fingerprints.includes(activePersonFp))) {
      setPrintQuotaBlocked((prev) => ({ ...prev, [targetFormat]: '' }));
      return true;
    }
    try {
      await API.consumeFeatureQuota({
        category: 'horoscope',
        featureKey,
        fingerprint: activePersonFp,
        summary: `${activeBirthData.name} • ${activeBirthData.dob}`,
      });
      setUnlockedPrintViews((prev) => ({ ...prev, [cacheKey]: true }));
      setPrintQuotaBlocked((prev) => ({ ...prev, [targetFormat]: '' }));
      window.dispatchEvent(new Event('astrojit-subscription-updated'));
      return true;
    } catch (err) {
      const msg = err?.message || (quota.isPerMonth
        ? (isTa ? 'இந்த அச்சுப் பார்வைக்கான மாதாந்திர வரம்பு முடிந்துவிட்டது.' : 'Monthly limit reached for this Horoscope print view.')
        : (isTa ? 'இந்த அச்சுப் பார்வைக்கான தொகுப்பு வரம்பு முடிந்துவிட்டது.' : 'Pack limit reached for this Horoscope print view.'));
      setPrintQuotaBlocked((prev) => ({ ...prev, [targetFormat]: msg }));
      return false;
    }
  };

  const openPrintMode = (fmt = printFormat) => {
    refreshCalculations();
    setPrintFormat(fmt);
    setHoroscopeMode('print');
    ensurePrintViewQuota(fmt);
  };

  // Sync state if initialClient prop is passed from outside
  useEffect(() => {
    if (initialClient) {
      selectClient(initialClient);
    }
  }, [initialClient, selectClient]);

  return (
    <div className="space-y-5">
      {/* ======================================================== */}
      {/* 1. HOROSCOPE MAIN TITLE & SCREEN/PRINT TOGGLE BAR */}
      {/* ======================================================== */}
      <div className="bg-white/95 dark:bg-[#251E1A] p-4 sm:p-5 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#7A1A22] to-[#99222C] text-amber-200 flex items-center justify-center text-xl sm:text-2xl shadow-md shadow-red-950/20 shrink-0">
            🪐
          </div>
          <div>
            <h1 className="text-lg sm:text-2xl font-black text-[#7A1A22] dark:text-[#E8838B] tracking-tight flex items-center gap-2">
              <span>{isTa ? 'ஜாதகம்' : 'Horoscope'}</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                {isTa ? 'திருக்கணித பராசர முறை' : 'Thirukanitha Parashara'}
              </span>
            </h1>
          </div>
        </div>

        {/* View Mode Toggle: Horoscope Screen View & Horoscope Print */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <div className="flex items-center gap-1.5 p-1 bg-stone-100 dark:bg-stone-900/80 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                refreshCalculations();
                setHoroscopeMode('screen');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                horoscopeMode === 'screen'
                  ? 'bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/60 dark:hover:bg-stone-800/60'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{isTa ? 'ஜாதகத் திரை பார்வை' : 'Horoscope Screen View'}</span>
            </button>

            <button
              type="button"
              onClick={() => openPrintMode(printFormat)}
              onMouseEnter={() => { loadA4PatrikaPrint().catch(() => {}); loadMultiPagePrint().catch(() => {}); }}
              onTouchStart={() => { loadA4PatrikaPrint().catch(() => {}); loadMultiPagePrint().catch(() => {}); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                horoscopeMode === 'print'
                  ? 'bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 shadow-sm'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/60 dark:hover:bg-stone-800/60'
              }`}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isTa ? 'ஜாதகம் அச்சு' : 'Horoscope Print'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. CONDITIONAL VIEW: SCREEN VIEW vs PRINT VIEW */}
      {/* ======================================================== */}
      {horoscopeMode === 'screen' ? (
        !allowScreen ? (
          <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-2.5">
            <Lock className="w-8 h-8 text-amber-600 mx-auto" />
            <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'ஜாதகத் திரை பார்வை உங்கள் சந்தாவில் இல்லை' : 'Horoscope Screen View Requires a Plan Upgrade'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {isTa ? 'சந்தாத் திட்டங்கள் பகுதியில் இந்த அம்சம் உள்ள திட்டத்திற்கு மாறவும்.' : 'Upgrade to a subscription plan that includes Screen View.'}
            </p>
            {requestPlanUpgrade && (
              <button
                type="button"
                onClick={() => requestPlanUpgrade('horoscope.screen', isTa ? 'ஜாதகத் திரை பார்வை' : 'Horoscope Screen View')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
              >
                <span>{isTa ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
              </button>
            )}
          </div>
        ) : (
        <>
          {/* BIRTH DETAILS INTAKE FORM WITH PREVIOUS CLIENT SEARCH */}
          <div className="print:hidden">
            <BirthDetailsIntakeCard
              module="horoscope"
              hideClientLookup={shouldHideLookup}
              onCalculate={() => refreshCalculations()}
              onClientSaved={onClientSaved}
            />
          </div>

          {/* THIRUKANITHA HOROSCOPE SCREEN VIEW (DIRECTLY PRINTABLE) */}
          <div className="space-y-4">
            <ThirukanithaHoroscopeView
              key={`horo-${calcKey}`}
              initialData={activeBirthData}
              initialHoroscope={calculatedHoroscope}
              onClose={onClose}
              onSwitchToPrint={() => openPrintMode(printFormat)}
            />
          </div>
        </>
        )
      ) : (
        <div className="space-y-4">
          {/* Print Format Switcher: 1-Page A4 vs Multi-Page Half A4 (A5: 148 x 210 mm) */}
          <div className="bg-white/95 dark:bg-[#251E1A] px-4 py-2.5 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 shadow-xs flex flex-wrap items-center justify-between gap-2 print:hidden">
            <span className="text-xs font-bold text-stone-700 dark:text-stone-300">
              {isTa ? 'அச்சு வடிவமைப்பு:' : 'Print Format:'}
            </span>
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 dark:bg-stone-900/80 rounded-xl border border-stone-200 dark:border-stone-800 max-w-full">
              <button
                type="button"
                onClick={() => {
                  setPrintFormat('onepage');
                  ensurePrintViewQuota('onepage');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  printFormat === 'onepage'
                    ? 'bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isTa ? '1-பக்க ஜாதகம் (A4)' : '1-Page Patrika (A4)'}</span>
                {!onePageQuota.unlimited && (
                  <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-black/20">
                    {onePageQuota.used}/{onePageQuota.limit}
                  </span>
                )}
                {!allowOnePage && <Lock className="w-3 h-3 text-amber-400" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPrintFormat('multipage');
                  ensurePrintViewQuota('multipage');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  printFormat === 'multipage'
                    ? 'bg-gradient-to-r from-[#7A1A22] to-[#99222C] text-amber-100 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isTa ? 'பலபக்க புத்தகம் (Half A4 / A5)' : 'Multi-Page Booklet (Half A4 / A5)'}</span>
                {!bookletQuota.unlimited && (
                  <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded bg-black/20">
                    {bookletQuota.used}/{bookletQuota.limit}
                  </span>
                )}
                {!allowBooklet && <Lock className="w-3 h-3 text-amber-400" />}
              </button>
            </div>
          </div>

          {((printFormat === 'onepage' && printQuotaBlocked.onepage) || (printFormat === 'multipage' && printQuotaBlocked.multipage)) ? (
            <div className="bg-white dark:bg-[#1E1815] border-2 border-rose-300 dark:border-rose-700/60 rounded-2xl p-6 text-center space-y-2.5">
              <Lock className="w-8 h-8 text-rose-600 mx-auto" />
              <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
                {(printFormat === 'onepage' ? onePageQuota : bookletQuota).isPerMonth
                  ? (isTa ? 'மாதாந்திர வரம்பு முடிந்துவிட்டது' : 'Monthly Feature Limit Reached')
                  : (isTa ? 'தொகுப்பு வரம்பு முடிந்துவிட்டது' : 'Pack Feature Limit Reached')}
              </h4>
              <p className="text-xs text-slate-600 dark:text-stone-400">
                {printFormat === 'onepage' ? printQuotaBlocked.onepage : printQuotaBlocked.multipage}
              </p>
              {requestPlanUpgrade && (
                <button
                  type="button"
                  onClick={() => requestPlanUpgrade(
                    printFormat === 'onepage' ? 'horoscope.onepage' : 'horoscope.booklet',
                    printFormat === 'onepage' ? (isTa ? '1-பக்க ஜாதகம் (A4)' : '1-Page Patrika (A4)') : (isTa ? 'பலபக்க புத்தகம் (Half A4)' : 'Multi-Page Booklet')
                  )}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
                >
                  <span>{isTa ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
                </button>
              )}
            </div>
          ) : ((printFormat === 'onepage' && !allowOnePage) || (printFormat === 'multipage' && !allowBooklet)) ? (
            <div className="bg-white dark:bg-[#1E1815] border-2 border-amber-300 dark:border-amber-700/60 rounded-2xl p-6 text-center space-y-2.5">
              <Lock className="w-8 h-8 text-amber-600 mx-auto" />
              <h4 className="text-sm font-black text-slate-900 dark:text-stone-100">
                {isTa ? 'இந்த அச்சு வடிவம் உங்கள் சந்தாவில் இல்லை' : 'This Horoscope Print Format Requires a Plan Upgrade'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                {isTa ? 'சந்தாத் திட்டங்கள் பகுதியில் இந்த அம்சம் உள்ள திட்டத்திற்கு மாறவும்.' : 'Upgrade to a subscription plan that includes this print format.'}
              </p>
              {requestPlanUpgrade && (
                <button
                  type="button"
                  onClick={() => requestPlanUpgrade(
                    printFormat === 'onepage' ? 'horoscope.onepage' : 'horoscope.booklet',
                    printFormat === 'onepage' ? (isTa ? '1-பக்க ஜாதகம் (A4)' : '1-Page Patrika (A4)') : (isTa ? 'பலபக்க புத்தகம் (Half A4)' : 'Multi-Page Booklet')
                  )}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-xs transition-all cursor-pointer"
                >
                  <span>{isTa ? 'மேம்படுத்தல் திட்டங்களைக் காண்க →' : 'View Upgrade Plan →'}</span>
                </button>
              )}
            </div>
          ) : !activeBirthData?.name?.trim() || !activeBirthData?.dob?.trim() ? (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 rounded-2xl p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#7A1A22] dark:text-amber-300">
                {isTa
                  ? '⚠️ அச்சு எடுப்பதற்கு முன் பெயர் மற்றும் பிறந்த தேதியை உள்ளிடவும்.'
                  : '⚠️ Please enter Name & Date of Birth in Screen View before printing.'}
              </p>
              <button
                type="button"
                onClick={() => setHoroscopeMode('screen')}
                className="px-4 py-2 rounded-xl bg-[#7A1A22] text-white text-xs font-bold cursor-pointer"
              >
                {isTa ? 'திரை பார்வைக்குச் செல்லவும்' : 'Go to Screen View'}
              </button>
            </div>
          ) : printFormat === 'onepage' ? (
            <Suspense fallback={<TabLoader message={isTa ? '1-பக்க ஜாதக அச்சு ஏற்றப்படுகிறது...' : 'Loading 1-Page Print layout...'} />}>
              <HoroscopeA4PatrikaPrint
                key={`print-a4-${calcKey}`}
                birthData={activeBirthData}
                horoscopeData={calculatedHoroscope}
                onSwitchToScreen={() => setHoroscopeMode('screen')}
              />
            </Suspense>
          ) : (
            <Suspense fallback={<TabLoader message={isTa ? 'பலபக்க ஜாதக புத்தகம் ஏற்றப்படுகிறது...' : 'Loading Multi-Page Booklet...'} />}>
              <HoroscopeMultiPagePrint
                key={`print-a5-${calcKey}`}
                birthData={activeBirthData}
                horoscopeData={calculatedHoroscope}
                onSwitchToScreen={() => setHoroscopeMode('screen')}
                onSwitchToOnePage={() => setPrintFormat('onepage')}
              />
            </Suspense>
          )}
        </div>
      )}
      <TabDisclaimer variant="horoscope" />
    </div>
  );
}
