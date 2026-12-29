import React, { useState, useMemo } from 'react';
import {
  Search, Sun, CheckCircle2, ShieldAlert, Lock, User, Settings, LogOut,
  Sparkles, Sunrise, Sunset, Star, X, Share2, Clock
} from 'lucide-react';
import { useAuth } from '@shared/context/AuthContext';
import { useLang } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import { calculateDailyRasiPalan, RASI_NAMES_6, buildRasiPalanWhatsAppText } from '@shared/utils/dailyRasiPalanEngine';
import { localizePanchangValue } from '@shared/utils/multiLangDict';
import LegalPoliciesModal from '../components/LegalPoliciesModal';
import { getRoleFeatureCatalog } from '../data/websiteFeatureCatalog';
import { RASI_DAILY_CARDS } from '../data/mobileData';

export default function MobileHomeHub({
  panchang,
  recentModuleIds = [],
  onSelectModule,
  onOpenProfile,
  onOpenSettings,
}) {
  const { user, role, logout, hasModuleAccess } = useAuth();
  const { lang, tr } = useLang();
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [selectedRasi, setSelectedRasi] = useState(null);
  const [legalTab, setLegalTab] = useState(null);

  const liveRasiDay = useMemo(() => {
    try {
      const now = new Date();
      const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      return calculateDailyRasiPalan(iso);
    } catch {
      return null;
    }
  }, []);

  const catalog = useMemo(() => getRoleFeatureCatalog(role, user, tr), [role, user, lang]);
  const allItemsFlat = useMemo(() => catalog.flatMap((g) => g.items), [catalog]);
  const recentItems = useMemo(
    () => recentModuleIds.map((id) => allItemsFlat.find((x) => x.id === id)).filter(Boolean).slice(0, 4),
    [recentModuleIds, allItemsFlat]
  );

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog
      .filter((g) => selectedCat === 'all' || g.category === selectedCat)
      .map((group) => ({
        ...group,
        items: q
          ? group.items.filter(
              (item) =>
                item.label.toLowerCase().includes(q) ||
                item.desc.toLowerCase().includes(q) ||
                item.id.toLowerCase().includes(q)
            )
          : group.items,
      }))
      .filter((g) => g.items.length > 0);
  }, [catalog, query, selectedCat]);

  const totalFeatures = catalog.reduce((sum, g) => sum + g.items.length, 0);

  const tamilLabel = lang === 'ta'
    ? (panchang?.tamilDate?.fullTa || panchang?.tamilDate?.labelTa || 'திருக்கணித பஞ்சாங்கம்')
    : lang === 'en'
    ? (panchang?.tamilDate?.fullEn || panchang?.tamilDate?.labelEn || 'Thirukanitha Daily Panchangam')
    : localizePanchangValue(panchang?.tamilDate?.fullEn || panchang?.tamilDate?.labelEn || tr('Thirukanitha Daily Panchangam', 'திருக்கணித பஞ்சாங்கம்'), lang);

  const nallaNeram = panchang?.nallaNeram?.morning || panchang?.timings?.nallaNeram || '09:15 AM - 10:15 AM';
  const rahuKalam = panchang?.rahuKalam?.time || panchang?.timings?.rahuKalam || '10:30 AM - 12:00 PM';
  const sunrise = panchang?.sunMoonTimes?.sunrise || panchang?.astronomicalData?.sunrise || '06:28 AM';
  const sunset = panchang?.sunMoonTimes?.sunset || panchang?.astronomicalData?.sunset || '05:49 PM';

  const roleBadge = role === 'company'
    ? (user?.adminLevel === 'admin' ? tr('Admin Portal', 'நிர்வாகம்') : tr('Super Admin', 'சூப்பர் நிர்வாகி'))
    : role === 'astrologer'
    ? tr('Astrologer Portal', 'ஜோதிடர்')
    : role === 'vendor'
    ? tr('Vendor Portal', 'வணிகர்')
    : tr('Client Portal', 'வாடிக்கையாளர்');

  return (
    <div className="px-3.5 pt-3.5 space-y-4 screen-enter">
      {/* 1. VANAKKAM HERO CARD — Exact Daily Panchangam Golden Sunrise & Lotus Pond Theme */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-[#E9C884] shadow-md">
        <CelestialDayBackdrop sunLeftPct={68} />

        <div className="relative z-10 p-4 pb-3.5">
          {/* Top Row: Tamil Date Pill + Astrojit Emblem */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/75 backdrop-blur-xs border border-[#E5C178] text-[10px] font-extrabold text-[#7A1A22] shadow-2xs">
                <Sun className="w-3 h-3 text-[#D97706]" />
                {tamilLabel}
              </div>

              <h2 className="text-[20px] font-black text-[#4A1419] mt-2 leading-snug truncate drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                {tr('Vanakkam', 'வணக்கம்')}, {user?.name || user?.shopName || user?.username || tr('User', 'பயனர்')}
              </h2>

              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-[#7A1A22] text-[#F6E2B3] font-extrabold text-[10px] shadow-2xs">
                  {roleBadge}
                </span>
                <span className="text-[11px] font-bold text-[#6B3A18]">
                  • {totalFeatures} {tr('Features Ready', 'வசதிகள்')}
                </span>
              </div>
            </div>

            <img
              src="/astrojit-emblem.webp"
              alt="Astrojit"
              className="w-12 h-12 rounded-2xl bg-white/60 p-1 border border-[#E5C178] shadow-xs shrink-0"
            />
          </div>

          {/* Live Tithi, Nakshatra, Nalla Neram & Sunrise/Sunset Strip (tap opens Daily Panchangam) */}
          {role !== 'vendor' && (
            <button
              type="button"
              onClick={() => onSelectModule('panchangam')}
              className="w-full mt-3.5 text-left tap-scale"
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-white/80 backdrop-blur-sm border border-[#EAD4A5] rounded-2xl px-3 py-2 shadow-2xs">
                  <div className="text-[9px] uppercase tracking-wider text-[#8C5220] font-extrabold">
                    {tr('Tithi', 'திதி')}
                  </div>
                  <div className="text-xs font-extrabold text-[#4A1419] truncate mt-0.5">
                    {panchang?.tithi?.name ? localizePanchangValue(panchang.tithi.name, lang) : tr('Tap to view live', 'பார்க்க தட்டவும்')}
                  </div>
                </div>
                <div className="bg-white/80 backdrop-blur-sm border border-[#EAD4A5] rounded-2xl px-3 py-2 shadow-2xs">
                  <div className="text-[9px] uppercase tracking-wider text-[#8C5220] font-extrabold">
                    {tr('Nakshatra', 'நட்சத்திரம்')}
                  </div>
                  <div className="text-xs font-extrabold text-[#4A1419] truncate mt-0.5">
                    {panchang?.nakshatra?.name ? localizePanchangValue(panchang.nakshatra.name, lang) : tr('Thirukanitha', 'திருக்கணிதம்')}
                  </div>
                </div>
              </div>

              {/* Nalla Neram & Rahu Kalam Frosted Pills */}
              <div className="grid grid-cols-2 gap-2 mt-2">
                <div className="bg-emerald-50/90 backdrop-blur-sm border border-emerald-200 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[8px] font-extrabold uppercase text-emerald-800/80 leading-none">
                      {tr('Nalla Neram', 'நல்ல நேரம்')}
                    </div>
                    <div className="text-[10px] font-extrabold text-emerald-900 truncate mt-0.5">
                      {typeof nallaNeram === 'string' ? nallaNeram : '—'}
                    </div>
                  </div>
                </div>
                <div className="bg-rose-50/90 backdrop-blur-sm border border-rose-200 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#7A1A22] shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[8px] font-extrabold uppercase text-[#7A1A22]/80 leading-none">
                      {tr('Rahu Kalam', 'ராகு காலம்')}
                    </div>
                    <div className="text-[10px] font-extrabold text-[#7A1A22] truncate mt-0.5">
                      {typeof rahuKalam === 'string' ? rahuKalam : '—'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Sunrise & Sunset Pills matching Daily Panchangam bottom */}
              <div className="flex items-center justify-between gap-2 mt-3 pt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/85 backdrop-blur-xs text-[10px] font-extrabold text-stone-800 shadow-2xs">
                  <Sunrise className="w-3 h-3 text-amber-600" />
                  {tr('Sunrise:', 'உதயம்:')} {sunrise}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/85 backdrop-blur-xs text-[10px] font-extrabold text-stone-800 shadow-2xs">
                  <Sunset className="w-3 h-3 text-orange-600" />
                  {tr('Sunset:', 'அஸ்தமனம்:')} {sunset}
                </span>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* 2. Quick Feature Search Bar + Category Filter Chips */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7A1A22]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr('Search features (Horoscope, Panchangam, Match Making...)', 'ஜாதகம், பஞ்சாங்கம், பொருத்தம், எண் கணிதம் தேடுங்கள்...')}
            className="w-full pl-10 pr-4 py-3 rounded-2xl bg-white border border-[#EFE2C6] text-xs font-semibold text-stone-800 shadow-xs focus:outline-none focus:border-[#7A1A22]"
          />
        </div>

        {catalog.length > 1 && !query && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCat('all')}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold transition-all tap-scale ${
                selectedCat === 'all'
                  ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-xs'
                  : 'bg-white text-stone-600 border border-[#EFE2C6]'
              }`}
            >
              {tr('All Features', 'அனைத்தும்')} ({totalFeatures})
            </button>
            {catalog.map((g) => (
              <button
                key={g.category}
                type="button"
                onClick={() => setSelectedCat(g.category)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold transition-all tap-scale ${
                  selectedCat === g.category
                    ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-xs'
                    : 'bg-white text-stone-600 border border-[#EFE2C6]'
                }`}
              >
                {g.category}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 2b. Recently Used Quick-Jump Strip */}
      {recentItems.length > 0 && !query && (
        <div className="space-y-1.5">
          <div className="text-[10px] font-black uppercase tracking-wider text-[#7A1A22]/80 px-1">
            {tr('Recently Used', 'சமீபத்தில் பயன்படுத்தியவை')}
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3.5 px-3.5 pb-0.5">
            {recentItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectModule(item.id, item)}
                  className="shrink-0 bg-white border border-[#EBD5A7] rounded-full pl-2 pr-3 py-1.5 flex items-center gap-1.5 shadow-2xs tap-scale"
                >
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center ${item.accent}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[11px] font-extrabold text-[#4A1419]">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ALL WEBSITE FEATURES IN ASTROSAGE-STYLE BOX TILES (2-Column Grid) */}
      <div className="space-y-5">
        {filteredCatalog.map((group) => (
          <section key={group.category} className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-[11px] font-black uppercase tracking-wider text-[#7A1A22] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E07A16]" />
                {group.category}
              </h3>
              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-[#F5EBD7] text-[#7A1A22]">
                {group.items.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const locked = hasModuleAccess && !hasModuleAccess(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectModule(item.id, item)}
                    className="feature-tile p-3.5 flex flex-col justify-between text-left min-h-[144px] min-w-0 overflow-hidden"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-1.5 mb-2">
                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.accent}`}>
                          <Icon className="w-5 h-5" />
                        </div>

                        {locked ? (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[8px] font-black uppercase">
                            <Lock className="w-2.5 h-2.5" /> PRO
                          </span>
                        ) : item.badge ? (
                          <span className={`px-1.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-wider ${
                            item.badge === 'NEW'
                              ? 'bg-rose-100 text-rose-700'
                              : item.badge === 'Live'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.badge}
                          </span>
                        ) : null}
                      </div>

                      <div className="text-[12.5px] font-extrabold text-[#3D1216] leading-snug line-clamp-2">
                        {item.label}
                      </div>
                    </div>

                    <p className="text-[10px] text-stone-500 leading-snug mt-1.5 line-clamp-2">
                      {item.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        {filteredCatalog.length === 0 && (
          <div className="app-card p-6 text-center text-xs font-semibold text-stone-500">
            {tr('No matching features found. Try another keyword.', 'பொருந்தும் வசதிகள் எதுவும் இல்லை.')}
          </div>
        )}
      </div>

      {/* 4. Account Quick Actions */}
      <div className="pt-1 pb-2">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenProfile}
            className="bg-white border border-[#EFE2C6] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-stone-700 tap-scale"
          >
            <User className="w-4 h-4 text-[#7A1A22]" />
            {tr('Profile', 'சுயவிவரம்')}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="bg-white border border-[#EFE2C6] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-stone-700 tap-scale"
          >
            <Settings className="w-4 h-4 text-amber-700" />
            {tr('Settings', 'அமைப்புகள்')}
          </button>
          <button
            type="button"
            onClick={logout}
            className="bg-white border border-[#EFE2C6] rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1 text-[11px] font-bold text-red-700 tap-scale"
          >
            <LogOut className="w-4 h-4 text-red-600" />
            {tr('Logout', 'வெளியேறு')}
          </button>
        </div>
      </div>

      {/* 5. Legal & Compliance Footer (Terms, Privacy, Refund & Disclaimer) */}
      <footer className="app-card p-3.5 text-center space-y-2">
        <div className="text-[10px] font-black uppercase tracking-wider text-[#7A1A22]">
          {tr('Legal & Platform Policies', 'சட்ட விதிமுறைகள் & கொள்கைகள்')}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {[
            { id: 'terms', label: tr('Terms & Conditions', 'விதிமுறைகள்') },
            { id: 'privacy', label: tr('Privacy Policy', 'தனியுரிமைக் கொள்கை') },
            { id: 'refund', label: tr('Refund Policy', 'பணம் திரும்ப') },
            { id: 'disclaimer', label: tr('Disclaimer', 'பொறுப்புத் துறப்பு') },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLegalTab(item.id)}
              className="px-2.5 py-1 rounded-full bg-[#FAF6EE] border border-[#E8CFA0] text-[10.5px] font-extrabold text-[#7A1A22] tap-scale"
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="text-[10px] text-stone-500">
          © 2026 Astrojit • Jishnu Infotech Private Limited
        </div>
      </footer>

      {legalTab && (
        <LegalPoliciesModal
          initialTab={legalTab}
          roleScope={role || 'all'}
          onClose={() => setLegalTab(null)}
        />
      )}

      {/* Daily Rasi Palan Bottom Sheet */}
      {selectedRasi && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end justify-center"
          onClick={() => setSelectedRasi(null)}
        >
          <div
            className="w-full max-w-md bg-[#FFFDF8] rounded-t-3xl p-5 pb-8 shadow-2xl sheet-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-stone-300 mx-auto mb-3" />
            {(() => {
              const rasiIdx = RASI_DAILY_CARDS.findIndex((r) => r.en === selectedRasi.en);
              const liveR = liveRasiDay?.rasis?.[rasiIdx >= 0 ? rasiIdx : 0];
              const rasiTitle = RASI_NAMES_6?.[rasiIdx]?.[lang] || (lang === 'ta' ? selectedRasi.ta : `${selectedRasi.en} (${selectedRasi.sub})`);
              const predText = liveR
                ? (lang === 'ta' ? liveR.overviewTa : liveR.overviewEn) || tr(selectedRasi.predEn, selectedRasi.predTa)
                : tr(selectedRasi.predEn, selectedRasi.predTa);
              const luckyNo = liveR?.luckyNumber || selectedRasi.luckyNo;
              const luckyColor = tr(liveR?.luckyColorEn || selectedRasi.color, liveR?.luckyColorTa || selectedRasi.color);
              const scoreVal = liveR?.rating || selectedRasi.rating;
              return (
                <>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-[#7A1A22] text-[#F6E2B3] text-2xl flex items-center justify-center shadow">
                        {selectedRasi.symbol}
                      </div>
                      <div>
                        <h4 className="text-base font-extrabold text-[#4A1419]">
                          {rasiTitle}
                        </h4>
                        <div className="text-xs text-stone-500">
                          {tr('Today’s Daily Horoscope', 'இன்றைய தினசரி ராசிபலன்')}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedRasi(null)}
                      className="p-2 rounded-full bg-stone-100 text-stone-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-sm text-stone-700 leading-relaxed bg-[#FAF6EE] border border-[#EFE2C6] rounded-2xl p-4">
                    {predText}
                  </p>

                  <div className="grid grid-cols-3 gap-2.5 mt-4">
                    <div className="app-card p-2.5 text-center">
                      <div className="text-[10px] font-bold text-stone-400 uppercase">{tr('Lucky No', 'அதிர்ஷ்ட எண்')}</div>
                      <div className="text-sm font-extrabold text-[#7A1A22] mt-0.5">{luckyNo}</div>
                    </div>
                    <div className="app-card p-2.5 text-center">
                      <div className="text-[10px] font-bold text-stone-400 uppercase">{tr('Lucky Color', 'நிறம்')}</div>
                      <div className="text-xs font-extrabold text-stone-800 mt-1 truncate">{luckyColor}</div>
                    </div>
                    <div className="app-card p-2.5 text-center">
                      <div className="text-[10px] font-bold text-stone-400 uppercase">{tr('Score', 'மதிப்பெண்')}</div>
                      <div className="text-sm font-extrabold text-amber-600 mt-0.5">★ {scoreVal}</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const text = liveR && liveRasiDay
                        ? buildRasiPalanWhatsAppText(liveRasiDay, liveR, lang)
                        : `✨ Astrojit Daily Rasi Palan — ${rasiTitle}\n${predText}\nLucky No: ${luckyNo} • Lucky Color: ${luckyColor}\nhttps://astrojit.co.in`;
                      if (window.AndroidShare?.openWhatsApp) {
                        window.AndroidShare.openWhatsApp(text, '');
                      } else {
                        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                      }
                    }}
                    className="mt-4 w-full py-3 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow tap-scale"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    {tr('Share Today’s Rasi Palan on WhatsApp', 'இன்றைய ராசிபலனை வாட்ஸ்அப்பில் பகிர்')}
                  </button>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
