import React, { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react';
import { ThemeProvider } from '@shared/context/ThemeContext';
import { AuthProvider, useAuth } from '@shared/context/AuthContext';
import { ClientBirthProvider } from '@shared/context/ClientBirthContext';
import { LanguageProvider, useLang } from '@shared/i18n';
import { API } from '@shared/api';
import { GEO_DATA, parseCoordinateToDec } from '@shared/data/geoCoordinates';

import MobileShell from './components/MobileShell';
import AuthScreen from './screens/AuthScreen';
import MobileHomeHub from './screens/MobileHomeHub';
import HoroscopeSwipeFlow from './screens/HoroscopeSwipeFlow';
import PanchangSwipeFlow from './screens/PanchangSwipeFlow';
import MatchMakingSwipeFlow from './screens/MatchMakingSwipeFlow';
import ReferredClientsScreen from './screens/ReferredClientsScreen';
import BirthGuidanceMobileScreen from './screens/BirthGuidanceMobileScreen';
import ConsultationsMobileScreen from './screens/ConsultationsMobileScreen';
import VlogsMobileScreen from './screens/VlogsMobileScreen';
import { getRoleFeatureCatalog } from './data/websiteFeatureCatalog';

const AlertsSubscriptionModal = lazy(() => import('@shared/components/AlertsSubscriptionModal'));

// Direct standalone full Astrojit feature modules (100% website parity, ZERO desktop wrapper chrome!)
const DailyPanchangam = lazy(() => import('@shared/components/DailyPanchangam'));
const DailyRasiPalanView = lazy(() => import('@shared/components/DailyRasiPalanView'));
const HoroscopeHub = lazy(() => import('@shared/components/HoroscopeHub'));
const KundliMatchmaking = lazy(() => import('@shared/components/KundliMatchmaking'));
const PanchangamMuhurthamSheet = lazy(() => import('@shared/components/PanchangamMuhurthamSheet'));
const PrasannamView = lazy(() => import('@shared/components/PrasannamView'));
const NumerologyView = lazy(() => import('@shared/components/NumerologyView'));
const BabyNamingView = lazy(() => import('@shared/components/BabyNamingView'));
const MedicalAstrologyView = lazy(() => import('@shared/components/MedicalAstrologyView'));
const AstrologyLibrary = lazy(() => import('@shared/components/AstrologyLibrary'));
const RoleSubscriptionPlans = lazy(() => import('@shared/components/RoleSubscriptionPlans'));
const FeedbackDesk = lazy(() => import('@shared/components/FeedbackDesk'));

// Role-specific dashboards for remaining role tabs (appointments, search, shop, vendor, company admin)
const Register = lazy(() => import('@shared/pages/Register'));
const ClientDashboard = lazy(() => import('@shared/pages/ClientDashboard'));
const AstrologerDashboard = lazy(() => import('@shared/pages/AstrologerDashboard'));
const VendorDashboard = lazy(() => import('@shared/pages/VendorDashboard'));
const CompanyDashboard = lazy(() => import('@shared/pages/CompanyDashboard'));
const AstroJitMatrimonyPage = lazy(() => import('@shared/pages/AstroJitMatrimonyPage'));
const ProfileModal = lazy(() => import('@shared/components/ProfileModal'));
const SettingsModal = lazy(() => import('@shared/components/SettingsModal'));

// Modules that offer a dedicated mobile Swipe Quick-Mode alongside the Full View
const DUAL_MODE_MODULES = new Set(['horoscope', 'panchangam', 'matchmaking']);

const MobileLoader = () => (
  <div className="min-h-[55vh] flex flex-col items-center justify-center p-8 text-[#7A1A22]">
    <img src="/astrojit-emblem.webp" alt="Astrojit" className="w-12 h-12 animate-pulse mb-2" />
    <span className="text-xs font-extrabold tracking-widest uppercase">Loading Astrojit...</span>
  </div>
);

function MobileAppContent() {
  const { user, role, loading, hasModuleAccess, upgradeTarget, clearUpgradeTarget } = useAuth();
  const { lang, tr } = useLang();

  useEffect(() => {
    if (upgradeTarget) {
      setActiveModule('subscriptions');
      setViewMode('module');
      setUseQuickSwipe(false);
      clearUpgradeTarget?.();
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [upgradeTarget, clearUpgradeTarget]);

  useEffect(() => {
    try {
      document.documentElement.lang = lang || 'en';
      document.documentElement.setAttribute('data-lang', lang || 'en');
    } catch {
      // ignore
    }
  }, [lang]);

  const [authView, setAuthView] = useState('login');
  const [registerRole, setRegisterRole] = useState('client');

  const [viewMode, setViewMode] = useState('home'); // 'home' | 'module' | 'matrimony'
  const [activeModule, setActiveModule] = useState('panchangam');
  // For horoscope: default to our rich 7-slide Swipe Flow (which includes All 39 Sections & Print!)
  // For panchangam & matchmaking: default to Full Native Standalone component (100% features) with Swipe Mode in Right Menu
  const [useQuickSwipe, setUseQuickSwipe] = useState(false);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [panchang, setPanchang] = useState(null);

  const recentStorageKey = useMemo(() => {
    const uid = user?.id || user?._id || user?.mobile || user?.username;
    return uid ? `astrojit_recent_modules_${role || 'user'}_${uid}` : null;
  }, [user, role]);

  const [recentModuleIds, setRecentModuleIds] = useState([]);

  useEffect(() => {
    if (!recentStorageKey) {
      setRecentModuleIds([]);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(recentStorageKey) || '[]');
      setRecentModuleIds(Array.isArray(saved) ? saved : []);
    } catch {
      setRecentModuleIds([]);
    }
  }, [recentStorageKey]);

  const [navMeta, setNavMeta] = useState({
    stepTitle: '',
    canStepBack: false,
    onStepBack: null,
    rightDrawer: null,
  });

  // Auto-detect user's live GPS city (or profile city) for Daily Panchangam instead of defaulting to Chennai
  useEffect(() => {
    if (!user) return;
    setViewMode('home');

    const parseTz = (tzVal) => {
      if (typeof tzVal === 'number' && Number.isFinite(tzVal)) return tzVal;
      if (typeof tzVal === 'string') {
        const m = tzVal.match(/^([+-]?)(\d{1,2}):?(\d{2})?$/);
        if (m) {
          const sign = m[1] === '-' ? -1 : 1;
          return sign * (parseInt(m[2], 10) + (parseInt(m[3] || '0', 10) / 60));
        }
        const n = parseFloat(tzVal);
        if (Number.isFinite(n)) return n;
      }
      return 5.5;
    };

    const findCityByName = (cityName) => {
      if (!cityName) return null;
      const needle = String(cityName).trim().toLowerCase();
      for (const [country, states] of Object.entries(GEO_DATA || {})) {
        for (const [state, cities] of Object.entries(states || {})) {
          const list = Array.isArray(cities) ? cities : Object.values(cities || {});
          for (const c of list) {
            const name = String(c?.name || '').trim();
            if (!name) continue;
            if (name.toLowerCase() === needle || name.toLowerCase().includes(needle)) {
              return {
                name,
                state,
                country,
                lat: parseCoordinateToDec(c.lat),
                lon: parseCoordinateToDec(c.lon),
                utcOffset: parseTz(c.tz),
              };
            }
          }
        }
      }
      return null;
    };

    const findNearestCity = (lat, lon) => {
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
      let best = null;
      let bestDist = Infinity;
      const cosLat = Math.cos((lat * Math.PI) / 180);
      for (const [country, states] of Object.entries(GEO_DATA || {})) {
        for (const [state, cities] of Object.entries(states || {})) {
          const list = Array.isArray(cities) ? cities : Object.values(cities || {});
          for (const c of list) {
            const name = String(c?.name || '').trim();
            if (!name) continue;
            const cLat = parseCoordinateToDec(c?.lat);
            const cLon = parseCoordinateToDec(c?.lon);
            if (!Number.isFinite(cLat) || !Number.isFinite(cLon)) continue;
            const dLat = cLat - lat;
            const dLon = (cLon - lon) * cosLat;
            const d = Math.hypot(dLat, dLon);
            if (d < bestDist) {
              bestDist = d;
              best = { name, state, country, lat: cLat, lon: cLon, utcOffset: parseTz(c.tz) };
            }
          }
        }
      }
      // Only accept a match within ~1.5 degrees (~165 km) so we never pick a random distant city
      return bestDist <= 1.5 && best ? best : { name: 'Current Location', state: '', country: '', lat, lon, utcOffset: -new Date().getTimezoneOffset() / 60 };
    };

    const applyLocation = (loc) => {
      if (!loc || !loc.name || /^\d+$/.test(String(loc.name))) return;
      try {
        localStorage.setItem('astrojit_panchang_location', JSON.stringify(loc));
        window.dispatchEvent(new CustomEvent('astrojit-panchang-location-updated', { detail: loc }));
      } catch {}
      API.getPanchangam({ lat: loc.lat, lon: loc.lon, city: loc.name, tz: loc.utcOffset })
        .then((res) => setPanchang(res))
        .catch(() => {});
    };

    // 1. Seed immediately from user's saved/profile city if available
    const savedLocRaw = localStorage.getItem('astrojit_panchang_location');
    let savedLoc = null;
    try { savedLoc = savedLocRaw ? JSON.parse(savedLocRaw) : null; } catch {}

    const userCityLoc = findCityByName(user?.city || user?.birthPlace);
    if (savedLoc && savedLoc.name && Number.isFinite(Number(savedLoc.lat))) {
      API.getPanchangam({ lat: savedLoc.lat, lon: savedLoc.lon, city: savedLoc.name, tz: savedLoc.utcOffset })
        .then((res) => setPanchang(res))
        .catch(() => {});
    } else if (userCityLoc) {
      applyLocation(userCityLoc);
    } else {
      API.getPanchangam().then((res) => setPanchang(res)).catch(() => {});
    }

    // 2. Refine with accurate native Android GPS (AndroidLocation) or Web Geolocation
    const manuallyPinned = localStorage.getItem('astrojit_panchang_location_manual') === '1';
    if (!manuallyPinned) {
      let resolvedViaNative = false;
      try {
        const nativeCoords = window.AndroidLocation?.getLastKnownLocation?.();
        if (nativeCoords && nativeCoords.includes(',')) {
          const [latStr, lonStr] = nativeCoords.split(',');
          const nLat = parseFloat(latStr);
          const nLon = parseFloat(lonStr);
          const nearest = findNearestCity(nLat, nLon);
          if (nearest) {
            applyLocation(nearest);
            resolvedViaNative = true;
          }
        }
      } catch {}

      if (!resolvedViaNative && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const nearest = findNearestCity(pos.coords.latitude, pos.coords.longitude);
            if (nearest) applyLocation(nearest);
          },
          () => {
            // Permission denied or unavailable — keep userCityLoc / savedLoc
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
        );
      }
    }
  }, [user]);

  const catalog = useMemo(() => getRoleFeatureCatalog(role, user, tr), [role, user, tr]);
  const allItems = useMemo(() => catalog.flatMap((g) => g.items), [catalog]);
  const activeModuleMeta = useMemo(
    () => allItems.find((i) => i.id === activeModule) || null,
    [allItems, activeModule]
  );

  const handleGoHome = useCallback(() => {
    setViewMode('home');
    setUseQuickSwipe(false);
    setNavMeta({ stepTitle: '', canStepBack: false, onStepBack: null, rightDrawer: null });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const handleSelectModule = useCallback((modId) => {
    setActiveModule(modId);
    setViewMode('module');
    // Horoscope & Marriage Match Making default to our horizontal scrolling all-sections pill bar flows!
    setUseQuickSwipe(modId === 'horoscope' || modId === 'matchmaking');
    setNavMeta({ stepTitle: '', canStepBack: false, onStepBack: null, rightDrawer: null });
    const allowed = !hasModuleAccess || hasModuleAccess(modId);
    if (allowed && recentStorageKey) {
      setRecentModuleIds((prev) => {
        const next = [modId, ...prev.filter((id) => id !== modId)].slice(0, 6);
        try { localStorage.setItem(recentStorageKey, JSON.stringify(next)); } catch {}
        return next;
      });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hasModuleAccess, recentStorageKey]);

  // Unified Back Handler (Top-Left ← button AND Android Hardware Back button)
  const handleBack = useCallback(() => {
    if (showProfileModal) { setShowProfileModal(false); return true; }
    if (showSettingsModal) { setShowSettingsModal(false); return true; }
    if (viewMode === 'matrimony') { handleGoHome(); return true; }
    if (viewMode === 'module') {
      if (navMeta.canStepBack && typeof navMeta.onStepBack === 'function') {
        navMeta.onStepBack();
        return true;
      }
      handleGoHome();
      return true;
    }
    return false;
  }, [showProfileModal, showSettingsModal, viewMode, navMeta, handleGoHome]);

  useEffect(() => {
    window.__ASTROJIT_ON_BACK__ = handleBack;
    return () => { delete window.__ASTROJIT_ON_BACK__; };
  }, [handleBack]);

  // Native Android FLAG_SECURE screenshot & screen-recording restriction inside AstroJit Library
  useEffect(() => {
    const protect = viewMode === 'module' && activeModule === 'library';
    try {
      window.AndroidSecurity?.setSecure?.(protect);
    } catch {}
    return () => {
      try { window.AndroidSecurity?.setSecure?.(false); } catch {}
    };
  }, [viewMode, activeModule]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF6EE] flex flex-col items-center justify-center text-[#7A1A22]">
        <img src="/astrojit-emblem.png" alt="Astrojit" className="w-16 h-16 rounded-2xl mb-3 animate-pulse" />
        <div className="text-lg font-black tracking-widest">ASTROJIT</div>
        <div className="text-[10px] tracking-widest uppercase opacity-75 mt-1">Loading Astrojit...</div>
      </div>
    );
  }

  // MANDATORY DATABASE LOGIN
  if (!user || !role) {
    if (authView === 'register') {
      return (
        <div className="min-h-screen bg-[#FAF6EE] px-3 py-4">
          <button
            type="button"
            onClick={() => setAuthView('login')}
            className="mb-3 px-3 py-1.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold"
          >
            ← {tr('Back to Sign In', 'உள்நுழைவுக்குத் திரும்பு')}
          </button>
          <Suspense fallback={<MobileLoader />}>
            <Register defaultRole={registerRole} onSwitchToLogin={() => setAuthView('login')} />
          </Suspense>
        </div>
      );
    }
    return (
      <AuthScreen
        onSwitchToRegister={(r) => {
          setRegisterRole(r || 'client');
          setAuthView('register');
        }}
      />
    );
  }

  const isSuperAdmin = role === 'company' && user?.adminLevel !== 'admin';

  const handleOpenProfile = () => {
    if (role === 'astrologer') handleSelectModule('profile');
    else setShowProfileModal(true);
  };

  if (viewMode === 'matrimony' && isSuperAdmin) {
    return (
      <Suspense fallback={<MobileLoader />}>
        <AstroJitMatrimonyPage onBackToAstrology={handleGoHome} />
      </Suspense>
    );
  }

  const isSwipeScreen =
    viewMode === 'module' &&
    ((activeModule === 'horoscope' && useQuickSwipe) ||
      (activeModule === 'panchangam' && useQuickSwipe) ||
      (activeModule === 'matchmaking' && useQuickSwipe) ||
      activeModule === 'referred');

  // Contextual Right Sidebar Drawer for EVERY module
  const effectiveRightDrawer = isSwipeScreen && navMeta.rightDrawer
    ? navMeta.rightDrawer
    : viewMode === 'module'
    ? {
        title: activeModuleMeta?.label || activeModule,
        items: [
          ...(DUAL_MODE_MODULES.has(activeModule)
            ? [{
                id: 'toggle-mode',
                label: useQuickSwipe
                  ? tr('Open Full Feature View', 'முழு அம்சப் பார்வையைத் திற')
                  : tr('Switch to Quick Swipe Mode', 'விரைவு ஸ்வைப் பயன்முறை'),
                desc: useQuickSwipe
                  ? tr('All sections & advanced controls', 'அனைத்து பிரிவுகளும் முழு கட்டுப்பாடுகளும்')
                  : tr('Guided step-by-step mobile cards', 'படிப்படியான மொபைல் அட்டைகள்'),
                active: false,
                onClick: () => setUseQuickSwipe((v) => !v),
              }]
            : []),
          {
            id: 'go-home',
            label: tr('All Feature Tiles (Home)', 'அனைத்து வசதிகள் (முகப்பு)'),
            desc: tr('Return to Astrojit home dashboard', 'முகப்புத் திரைக்குத் திரும்ப'),
            active: false,
            onClick: handleGoHome,
          },
          {
            id: 'open-profile',
            label: tr('My Profile & Settings', 'எனது சுயவிவரம்'),
            desc: tr('Account details & preferences', 'கணக்கு விவரங்கள் & அமைப்புகள்'),
            active: false,
            onClick: handleOpenProfile,
          },
        ],
      }
    : null;

  // Render the 100% complete working module cleanly inside our native MobileShell
  const renderActiveModule = () => {
    // 0. Strict Subscription Entitlement Enforcement (Matches Website PRO Lock Gate!)
    const alwaysUnlocked = new Set(['subscriptions', 'feedback', 'profile', 'panchangam']);
    if (hasModuleAccess && !alwaysUnlocked.has(activeModule) && !hasModuleAccess(activeModule)) {
      return (
        <div className="px-4 pt-8 pb-6 screen-enter">
          <div className="app-card-warm p-6 text-center space-y-3.5 max-w-md mx-auto">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#7A1A22] text-[#F6E2B3] flex items-center justify-center text-2xl shadow-md">
              🔒
            </div>
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-[#7A1A22] text-[10px] font-black uppercase tracking-wider">
                {tr('PRO Subscription Required', 'PRO சந்தா தேவை')}
              </span>
              <h2 className="text-base font-black text-[#4A1419]">
                {activeModuleMeta?.label || activeModule}
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                {tr(
                  'This feature is locked on your current plan. Upgrade your Astrojit subscription to unlock full access.',
                  'இந்த வசதி உங்கள் தற்போதைய திட்டத்தில் பூட்டப்பட்டுள்ளது. முழு அணுகலைப் பெற உங்கள் Astrojit சந்தாவை மேம்படுத்தவும்.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleSelectModule('subscriptions')}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#7A1A22] to-[#9E242E] text-[#F6E2B3] text-xs font-extrabold shadow-md tap-scale"
            >
              {tr('View Upgrade Plans →', 'சந்தா திட்டங்களைக் காண்க →')}
            </button>
            <button
              type="button"
              onClick={handleGoHome}
              className="w-full py-2.5 rounded-xl bg-white border border-[#E8CFA0] text-[#7A1A22] text-xs font-extrabold tap-scale"
            >
              {tr('Back to Home', 'முகப்புக்குத் திரும்பு')}
            </button>
          </div>
        </div>
      );
    }

    // 1. Horoscope (Default: 7-Slide Full Swipe Studio including All 39 Sections & Print A4/Booklet; Optional: HoroscopeHub)
    if (activeModule === 'horoscope') {
      if (useQuickSwipe) {
        return <HoroscopeSwipeFlow onRegisterNav={setNavMeta} />;
      }
      return (
        <div className="px-2.5 py-3 mobile-module-surface">
          <Suspense fallback={<MobileLoader />}>
            <HoroscopeHub />
          </Suspense>
        </div>
      );
    }

    // 2. Daily Panchangam (Default: Full DailyPanchangam in exact Sunrise theme; Optional: Quick Swipe)
    if (activeModule === 'panchangam') {
      if (useQuickSwipe) {
        return (
          <PanchangSwipeFlow
            initialData={panchang}
            onOpenFullWebsiteModule={() => setUseQuickSwipe(false)}
            onRegisterNav={setNavMeta}
          />
        );
      }
      return (
        <div className="px-2.5 py-3 mobile-module-surface">
          <Suspense fallback={<MobileLoader />}>
            <DailyPanchangam />
          </Suspense>
        </div>
      );
    }

    // 3. Marriage Match Making / Compatibility (Default: Full KundliMatchmaking; Optional: 3-Step Swipe)
    if (activeModule === 'matchmaking') {
      if (useQuickSwipe) {
        return (
          <MatchMakingSwipeFlow
            onOpenFullWebsiteModule={() => setUseQuickSwipe(false)}
            onRegisterNav={setNavMeta}
          />
        );
      }
      return (
        <div className="px-2.5 py-3 mobile-module-surface">
          <Suspense fallback={<MobileLoader />}>
            <KundliMatchmaking />
          </Suspense>
        </div>
      );
    }

    // 4. Dedicated Native Mobile Screens (Referred Clients, Medical/Career/Business/Education Guidance, Consultations)
    if (activeModule === 'referred') {
      return (
        <ReferredClientsScreen
          onRegisterNav={setNavMeta}
        />
      );
    }
    if (
      activeModule === 'medical' ||
      activeModule === 'career' ||
      activeModule === 'business' ||
      activeModule === 'education' ||
      activeModule === 'marriage-guidance'
    ) {
      return <BirthGuidanceMobileScreen mode={activeModule} />;
    }
    if (activeModule === 'appointments' && (role === 'astrologer' || role === 'client')) {
      return <ConsultationsMobileScreen />;
    }
    if (activeModule === 'vlogs') {
      return <VlogsMobileScreen />;
    }

    // 5. All Remaining Standalone Full Feature Modules (ZERO Desktop Wrapper Banner!)
    const standaloneMap = {
      'rasi-palan': <DailyRasiPalanView />,
      muhurtham: <PanchangamMuhurthamSheet lang={lang} />,
      prasannam: <PrasannamView />,
      numerology: <NumerologyView />,
      'baby-naming': <BabyNamingView />,
      medical: <MedicalAstrologyView lang={lang} />,
      library: <AstrologyLibrary onNavigate={handleSelectModule} />,
      subscriptions: <RoleSubscriptionPlans />,
      feedback: <FeedbackDesk />,
    };

    if (standaloneMap[activeModule]) {
      return (
        <div className="px-2.5 py-3 mobile-module-surface">
          <Suspense fallback={<MobileLoader />}>
            {standaloneMap[activeModule]}
          </Suspense>
        </div>
      );
    }

    // 6. Role-Specific Operational Tabs (appointments, search, shop, profile, vendor, all Company Admin tabs)
    return (
      <div className="px-2.5 py-3 mobile-module-surface mobile-embedded-module">
        <Suspense fallback={<MobileLoader />}>
          {role === 'client' && (
            <ClientDashboard activeTab={activeModule} onTabChange={handleSelectModule} />
          )}
          {role === 'astrologer' && (
            <AstrologerDashboard activeTab={activeModule} onTabChange={handleSelectModule} />
          )}
          {role === 'vendor' && (
            <VendorDashboard activeTab={activeModule} onTabChange={handleSelectModule} />
          )}
          {role === 'company' && (
            <CompanyDashboard activeTab={activeModule} onTabChange={handleSelectModule} />
          )}
        </Suspense>
      </div>
    );
  };

  return (
    <>
      <MobileShell
        viewMode={viewMode}
        activeModule={activeModule}
        activeModuleMeta={activeModuleMeta}
        stepTitle={isSwipeScreen ? navMeta.stepTitle : activeModuleMeta?.desc}
        canStepBack={navMeta.canStepBack}
        onBack={handleBack}
        onGoHome={handleGoHome}
        onSelectModule={handleSelectModule}
        onOpenProfile={handleOpenProfile}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenAlerts={() => setShowAlertsModal(true)}
        rightDrawerConfig={effectiveRightDrawer}
      >
        {viewMode === 'home' ? (
          <MobileHomeHub
            panchang={panchang}
            recentModuleIds={recentModuleIds}
            onSelectModule={handleSelectModule}
            onOpenProfile={handleOpenProfile}
            onOpenSettings={() => setShowSettingsModal(true)}
          />
        ) : (
          renderActiveModule()
        )}
      </MobileShell>

      {showProfileModal && (
        <Suspense fallback={null}>
          <ProfileModal isOpen={showProfileModal} onClose={() => setShowProfileModal(false)} />
        </Suspense>
      )}

      {showSettingsModal && (
        <Suspense fallback={null}>
          <SettingsModal isOpen={showSettingsModal} onClose={() => setShowSettingsModal(false)} />
        </Suspense>
      )}

      {showAlertsModal && (
        <Suspense fallback={null}>
          <AlertsSubscriptionModal isOpen={showAlertsModal} onClose={() => setShowAlertsModal(false)} panchang={panchang} />
        </Suspense>
      )}
    </>
  );
}

class MobileErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF6EE] flex items-center justify-center p-6 text-center">
          <div className="app-card p-6 max-w-sm w-full">
            <h2 className="text-base font-extrabold text-[#7A1A22] mb-1">Something went wrong</h2>
            <p className="text-xs text-stone-600 mb-4">{this.state.error?.message || 'Unexpected error'}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2.5 rounded-xl bg-[#7A1A22] text-[#F6E2B3] text-xs font-extrabold"
            >
              Reload Astrojit
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <MobileErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <ClientBirthProvider>
              <MobileAppContent />
            </ClientBirthProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </MobileErrorBoundary>
  );
}
