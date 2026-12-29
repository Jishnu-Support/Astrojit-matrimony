import React, { useState, useMemo, lazy, Suspense } from 'react';
import {
  Menu, X, Home, Compass, Calendar, HeartHandshake, Clock,
  ArrowLeft, Shield, Users, IndianRupee, Store, ShoppingBag,
  MessageSquare, User, Settings, LogOut, Lock, Globe, SlidersHorizontal,
  Layers, ChevronRight, Bell, Sun, Moon, Video
} from 'lucide-react';
import { useAuth } from '@shared/context/AuthContext';
import { useTheme } from '@shared/context/ThemeContext';
import { useLang, LANGUAGES } from '@shared/i18n';
import { getRoleFeatureCatalog } from '../data/websiteFeatureCatalog';
import LegalPoliciesModal from './LegalPoliciesModal';

export default function MobileShell({
  viewMode,
  activeModule,
  activeModuleMeta,
  stepTitle,
  canStepBack,
  onBack,
  onGoHome,
  onSelectModule,
  onOpenProfile,
  onOpenSettings,
  onOpenAlerts,
  rightDrawerConfig, // { title, subtitle, items: [{ id, label, desc, active, onClick }], footerAction }
  children,
}) {
  const { user, role, logout, hasModuleAccess } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lang, setLanguage, tr, isTranslating } = useLang();
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);
  const [legalTab, setLegalTab] = useState(null);

  const catalog = useMemo(() => getRoleFeatureCatalog(role, user, tr), [role, user, lang]);

  // Role-adaptive 5-tab bottom navigation bar
  const getBottomTabs = () => {
    if (role === 'astrologer') {
      return [
        { id: '__home__', icon: Home, label: tr('Home', 'முகப்பு') },
        { id: 'horoscope', icon: Compass, label: tr('Horoscope', 'ஜாதகம்') },
        { id: 'matchmaking', icon: HeartHandshake, label: tr('Match', 'பொருத்தம்') },
        { id: 'appointments', icon: Clock, label: tr('Bookings', 'ஆலோசனை') },
        { id: 'panchangam', icon: Calendar, label: tr('Panchang', 'பஞ்சாங்கம்') },
      ];
    }
    if (role === 'vendor') {
      return [
        { id: '__home__', icon: Home, label: tr('Home', 'முகப்பு') },
        { id: 'catalog', icon: Store, label: tr('Products', 'பொருட்கள்') },
        { id: 'orders', icon: ShoppingBag, label: tr('Orders', 'ஆர்டர்கள்') },
        { id: 'feedback', icon: MessageSquare, label: tr('Support', 'உதவி') },
        { id: '__profile__', icon: User, label: tr('Profile', 'சுயவிவரம்') },
      ];
    }
    if (role === 'company') {
      return [
        { id: '__home__', icon: Home, label: tr('Home', 'முகப்பு') },
        { id: 'overview', icon: Shield, label: tr('Overview', 'கண்ணோட்டம்') },
        { id: 'clients', icon: Users, label: tr('Clients', 'பயனர்கள்') },
        { id: 'revenue', icon: IndianRupee, label: tr('Revenue', 'வருவாய்') },
        { id: 'horoscope', icon: Compass, label: tr('Horoscope', 'ஜாதகம்') },
      ];
    }
    // Client
    return [
      { id: '__home__', icon: Home, label: tr('Home', 'முகப்பு') },
      { id: 'panchangam', icon: Calendar, label: tr('Panchang', 'பஞ்சாங்கம்') },
      { id: 'horoscope', icon: Compass, label: tr('Horoscope', 'ஜாதகம்') },
      { id: 'matchmaking', icon: HeartHandshake, label: tr('Match', 'பொருத்தம்') },
      { id: 'appointments', icon: Clock, label: tr('Consult', 'ஆலோசனை') },
    ];
  };

  const tabs = getBottomTabs();

  const handleTabClick = (tabId) => {
    if (tabId === '__home__') onGoHome();
    else if (tabId === '__profile__') onOpenProfile();
    else onSelectModule(tabId);
  };

  const handleDrawerSelect = (modId, itemMeta) => {
    setLeftDrawerOpen(false);
    if (modId === '__home__') onGoHome();
    else onSelectModule(modId, itemMeta);
  };

  const hasRightDrawer = viewMode === 'module' && rightDrawerConfig?.items?.length > 0;

  return (
    <div className="min-h-screen bg-[#FDF8F0] flex flex-col w-full relative">
      {/* Sticky Astrojit Gradient App Bar with Gold Trim */}
      <header
        className="sticky top-0 z-40 h-14 text-white px-3 shadow-md flex items-center justify-between gap-2 border-b border-[#D9A94E]/35"
        style={{ background: 'linear-gradient(135deg, #7A1A22 0%, #5B1118 100%)' }}
      >
        <div className="flex items-center gap-2 min-w-0">
          {viewMode === 'module' ? (
            <>
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="w-9 h-9 rounded-xl bg-white/15 border border-amber-300/25 flex items-center justify-center text-[#F6E2B3] tap-scale shrink-0"
              >
                <ArrowLeft className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                onClick={() => setLeftDrawerOpen(true)}
                aria-label="All modules"
                className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-[#F6E2B3]/90 tap-scale shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#F6E2B3] truncate leading-tight">
                  {activeModuleMeta?.label || activeModule}
                </div>
                <div className="text-[9.5px] text-amber-100/80 truncate">
                  {stepTitle || (canStepBack ? tr('Tap ← for previous step', 'முந்தைய படிக்கு ← தட்டவும்') : tr('Swipe left/right for sub-modules', 'துணை பிரிவுகளுக்கு இடது/வலது ஸ்வைப்'))}
                </div>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setLeftDrawerOpen(true)}
                aria-label="Open menu"
                className="w-9 h-9 rounded-xl bg-white/15 border border-amber-300/25 flex items-center justify-center text-[#F6E2B3] tap-scale shrink-0"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 min-w-0 flex-1 overflow-hidden">
                <img
                  src="/astrojit-emblem.png"
                  alt="Astrojit"
                  className="w-8 h-8 rounded-xl bg-white/10 p-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1 overflow-hidden">
                  <div className="text-sm font-extrabold tracking-wide text-[#F6E2B3] leading-none truncate">
                    ASTROJIT
                  </div>
                  <div className="text-[9px] font-semibold tracking-wider text-amber-200/80 uppercase mt-0.5 truncate">
                    {user?.name || user?.shopName || user?.username || 'Member'}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* 6-Language Compact Picker */}
          <select
            value={lang}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Language"
            className="px-2 py-1 max-w-[82px] truncate rounded-full bg-white/15 border border-amber-300/30 text-[10.5px] font-bold text-[#F6E2B3] focus:outline-none touch-manipulation"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="text-stone-900">
                {l.native}
              </option>
            ))}
          </select>

          {/* 1-Tap Light / Dark Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            title={isDark ? tr('Light Mode', 'பகல் தீம்') : tr('Dark Mode', 'இரவு தீம்')}
            className="w-8 h-8 rounded-full bg-white/15 border border-amber-300/25 flex items-center justify-center text-[#F6E2B3] tap-scale touch-manipulation"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Daily Alerts Bell */}
          {onOpenAlerts && (
            <button
              type="button"
              onClick={onOpenAlerts}
              aria-label="Daily Panchangam Alerts"
              className="w-8 h-8 rounded-full bg-white/15 border border-amber-300/25 flex items-center justify-center text-[#F6E2B3] tap-scale"
            >
              <Bell className="w-4 h-4" />
            </button>
          )}

          {hasRightDrawer ? (
            <button
              type="button"
              onClick={() => setRightDrawerOpen(true)}
              aria-label="Sub-modules & options"
              className="h-9 px-2 rounded-xl bg-[#D9A94E] text-[#4A0D12] font-extrabold text-[10px] flex items-center gap-1 shadow tap-scale max-w-[84px] whitespace-nowrap overflow-hidden"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tr('Menu', 'பிரிவு')}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenProfile}
              className="w-8 h-8 rounded-full bg-[#D9A94E] text-[#561016] font-extrabold text-xs flex items-center justify-center shadow tap-scale"
              title={user?.name || 'Profile'}
            >
              {(user?.name || user?.shopName || user?.username || 'A').charAt(0).toUpperCase()}
            </button>
          )}
        </div>
      </header>

      {/* LEFT SIDEBAR DRAWER — All Main Website Modules */}
      {leftDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex"
          onClick={() => setLeftDrawerOpen(false)}
        >
          <aside
            className="w-[82%] max-w-[310px] h-full bg-[#FFFDF8] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="p-4 pt-5 border-b border-[#E9C884]"
              style={{ background: 'linear-gradient(135deg, #FCE7BA 0%, #FAD598 55%, #F5BC7A 100%)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/astrojit-emblem.png"
                    alt="Astrojit"
                    className="w-11 h-11 rounded-2xl bg-white/75 p-1 border border-[#E5C178] shadow-xs shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-black tracking-widest text-[#7A1A22]">ASTROJIT</div>
                    <div className="text-xs font-extrabold text-[#4A1419] truncate mt-0.5">
                      {user?.name || user?.shopName || user?.username}
                    </div>
                    <div className="text-[10px] font-bold uppercase text-[#7A1A22]/80">
                      {role} {user?.mobile ? `• ${user.mobile}` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setLeftDrawerOpen(false)}
                  className="w-8 h-8 rounded-xl bg-white/70 text-[#7A1A22] flex items-center justify-center tap-scale shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
              <button
                type="button"
                onClick={() => handleDrawerSelect('__home__')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-extrabold tap-scale ${
                  viewMode === 'home'
                    ? 'bg-[#7A1A22] text-[#F6E2B3] shadow-sm'
                    : 'text-stone-700 hover:bg-[#FAF3E3]'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" />
                <span>{tr('Home (All Feature Tiles)', 'முகப்பு (அனைத்து வசதிகள்)')}</span>
              </button>

              {catalog.map((group) => (
                <div key={group.category} className="space-y-1">
                  <div className="px-2.5 text-[10px] font-black uppercase tracking-wider text-[#7A1A22]/75">
                    {group.category}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = viewMode === 'module' && activeModule === item.id;
                    const locked = hasModuleAccess && !hasModuleAccess(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleDrawerSelect(item.id, item)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-left tap-scale ${
                          active
                            ? 'bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] shadow-sm'
                            : 'text-stone-700 hover:bg-[#FAF3E3]'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#F6E2B3]' : 'text-[#7A1A22]/80'}`} />
                        <span className="truncate flex-1">{item.label}</span>
                        {locked ? (
                          <Lock className="w-3 h-3 shrink-0 opacity-80" />
                        ) : item.badge ? (
                          <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full uppercase ${
                            active ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.badge}
                          </span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <div className="p-3 border-t border-[#EFE2C6] bg-[#FAF6EE] space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setLeftDrawerOpen(false); onOpenProfile(); }}
                  className="py-2 rounded-xl bg-white border border-[#EFE2C6] text-[10px] font-extrabold text-stone-700 flex flex-col items-center gap-0.5 tap-scale"
                >
                  <User className="w-3.5 h-3.5 text-[#7A1A22]" />
                  {tr('Profile', 'சுயவிவரம்')}
                </button>
                <button
                  type="button"
                  onClick={() => { setLeftDrawerOpen(false); onOpenSettings?.(); }}
                  className="py-2 rounded-xl bg-white border border-[#EFE2C6] text-[10px] font-extrabold text-stone-700 flex flex-col items-center gap-0.5 tap-scale"
                >
                  <Settings className="w-3.5 h-3.5 text-amber-700" />
                  {tr('Settings', 'அமைப்பு')}
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="py-2 rounded-xl bg-white border border-[#EFE2C6] text-[10px] font-extrabold text-[#7A1A22] flex flex-col items-center gap-0.5 tap-scale"
                >
                  {isDark ? <Sun className="w-3.5 h-3.5 text-amber-600" /> : <Moon className="w-3.5 h-3.5 text-indigo-700" />}
                  {isDark ? tr('Light', 'பகல்') : tr('Dark', 'இரவு')}
                </button>
              </div>
              <div className="flex items-center justify-center gap-2 text-[9.5px] font-bold text-stone-500 pt-0.5">
                <button type="button" onClick={() => { setLeftDrawerOpen(false); setLegalTab('privacy'); }}>Privacy</button>
                <span>•</span>
                <button type="button" onClick={() => { setLeftDrawerOpen(false); setLegalTab('terms'); }}>Terms</button>
                <span>•</span>
                <button type="button" onClick={() => { setLeftDrawerOpen(false); setLegalTab('refund'); }}>Refund</button>
                <span>•</span>
                <button type="button" onClick={() => { setLeftDrawerOpen(false); setLegalTab('disclaimer'); }}>Disclaimer</button>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLeftDrawerOpen(false);
                  logout();
                }}
                className="w-full min-h-[44px] py-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-extrabold text-red-700 flex items-center justify-center gap-1.5 tap-scale touch-manipulation cursor-pointer relative z-10"
              >
                <LogOut className="w-3.5 h-3.5" />
                {tr('Logout', 'வெளியேறு')}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* RIGHT SIDEBAR DRAWER — Contextual Sub-Modules & Deep Actions */}
      {rightDrawerOpen && hasRightDrawer && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex justify-end"
          onClick={() => setRightDrawerOpen(false)}
        >
          <aside
            className="w-[78%] max-w-[300px] h-full bg-[#FFFDF8] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="p-4 pt-5 border-b border-[#E9C884] flex items-center justify-between gap-2"
              style={{ background: 'linear-gradient(135deg, #FCE7BA 0%, #FAD598 100%)' }}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-black uppercase tracking-wider text-[#7A1A22]/80 flex items-center gap-1">
                  <Layers className="w-3 h-3" />
                  {tr('Sub-Modules & Actions', 'துணை பிரிவுகள்')}
                </div>
                <div className="text-sm font-black text-[#4A1419] truncate mt-0.5">
                  {rightDrawerConfig.title}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRightDrawerOpen(false)}
                className="w-8 h-8 rounded-xl bg-white/75 text-[#7A1A22] flex items-center justify-center tap-scale shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {rightDrawerConfig.items.map((sub, idx) => (
                <button
                  key={sub.id || idx}
                  type="button"
                  onClick={() => {
                    setRightDrawerOpen(false);
                    sub.onClick?.();
                  }}
                  className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between gap-2 tap-scale ${
                    sub.active
                      ? 'bg-[#7A1A22] text-[#F6E2B3] border-[#7A1A22] shadow-sm'
                      : 'bg-white text-stone-800 border-[#EFE2C6]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">{sub.label}</div>
                    {sub.desc && (
                      <div className={`text-[10px] truncate mt-0.5 ${sub.active ? 'text-amber-100/80' : 'text-stone-500'}`}>
                        {sub.desc}
                      </div>
                    )}
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${sub.active ? 'text-[#F6E2B3]' : 'text-stone-300'}`} />
                </button>
              ))}
            </div>

            {rightDrawerConfig.footerAction && (
              <div className="p-3 border-t border-[#EFE2C6] bg-[#FAF6EE]">
                <button
                  type="button"
                  onClick={() => {
                    setRightDrawerOpen(false);
                    rightDrawerConfig.footerAction.onClick?.();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold tap-scale"
                >
                  {rightDrawerConfig.footerAction.label}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 mobile-content-pad w-full max-w-5xl mx-auto">
        {children}
      </main>

      {/* Floating Glass 5-Tab Bottom Navigation Dock */}
      <div
        className="fixed bottom-0 left-0 right-0 z-40 px-3 pt-1 pointer-events-none"
        style={{ paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))' }}
      >
        <nav className="floating-nav-dock rounded-2xl max-w-md mx-auto pointer-events-auto">
          <div className="grid grid-cols-5 min-h-[64px] py-1.5 px-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active =
                (tab.id === '__home__' && viewMode === 'home') ||
                (viewMode === 'module' && activeModule === tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabClick(tab.id)}
                  className="flex flex-col items-center justify-center gap-0.5 tap-scale relative min-w-0 px-0.5"
                >
                  <div
                    className={`px-3 py-1 rounded-xl transition-all ${
                      active
                        ? 'bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] shadow-sm'
                        : 'text-stone-400'
                    }`}
                  >
                    <Icon className="w-4.5 h-4.5" strokeWidth={active ? 2.4 : 1.9} />
                  </div>
                  <span
                    className={`text-[8.5px] font-extrabold leading-tight text-center tracking-tight whitespace-nowrap py-0.5 ${
                      active ? 'text-[#7A1A22]' : 'text-stone-500'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {legalTab && (
        <LegalPoliciesModal
          initialTab={legalTab}
          roleScope={role || 'all'}
          onClose={() => setLegalTab(null)}
        />
      )}
    </div>
  );
}
