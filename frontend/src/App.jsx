import React, { useState, useEffect, useLayoutEffect, lazy, Suspense } from 'react';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ClientBirthProvider, getAuthIdentity } from './context/ClientBirthContext';
import { LanguageProvider, useLang } from './i18n';
import Navbar from './components/Navbar';
import Logo from './components/Logo';
import Login from './pages/Login';
import Sidebar from './components/Sidebar';
import CosmicZodiac3DBackground from './components/CosmicZodiac3DBackground';
import DarkSkyBackdrop from './components/DarkSkyBackdrop';
import GalaxyBackdrop from './components/GalaxyBackdrop';
import DawnSkyBackdrop from './components/DawnSkyBackdrop';
import { API } from './api';

// Auto-recover from stale chunk errors after a fresh deployment (15s cooldown guard)
function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed') ||
    msg.includes('Loading chunk') ||
    msg.includes('Loading CSS chunk') ||
    msg.includes("reading 'default'")
  );
}

function triggerStaleChunkReload() {
  const key = 'astrojit_chunk_reload_ts';
  const last = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - last > 15000) {
    sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
    return true;
  }
  return false;
}

function lazyWithRetry(importer) {
  return lazy(() =>
    importer()
      .then((mod) => {
        if (!mod || !mod.default) {
          if (triggerStaleChunkReload()) return new Promise(() => {});
          throw new Error('Stale module bundle detected after deployment. Please reload.');
        }
        return mod;
      })
      .catch((err) => {
        if (isChunkLoadError(err) && triggerStaleChunkReload()) {
          return new Promise(() => {});
        }
        throw err;
      })
  );
}

const Register = lazyWithRetry(() => import('./pages/Register'));
const ClientDashboard = lazyWithRetry(() => import('./pages/ClientDashboard'));
const AstrologerDashboard = lazyWithRetry(() => import('./pages/AstrologerDashboard'));
const VendorDashboard = lazyWithRetry(() => import('./pages/VendorDashboard'));
const CompanyDashboard = lazyWithRetry(() => import('./pages/CompanyDashboard'));
const AstroJitMatrimonyPage = lazyWithRetry(() => import('./pages/AstroJitMatrimonyPage'));
const ProfileModal = lazyWithRetry(() => import('./components/ProfileModal'));
const SettingsModal = lazyWithRetry(() => import('./components/SettingsModal'));

const PageLoader = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center py-12 text-amber-800 dark:text-amber-400">
    <Logo size="md" showTagline={false} className="animate-pulse mb-2" />
    <span className="text-xs font-bold tracking-wider uppercase">Loading...</span>
  </div>
);

function AppContent() {
  const { user, role, loading } = useAuth();
  const [authView, setAuthView] = useState('login');
  const [registerRole, setRegisterRole] = useState('astrologer');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [activeModule, setActiveModule] = useState(() => {
    return 'panchangam';
  });

  useEffect(() => {
    if (role === 'company') setActiveModule('overview');
    else if (role === 'astrologer') setActiveModule('panchangam');
    else if (role === 'vendor') setActiveModule('catalog');
    else setActiveModule('panchangam');
  }, [role]);

  const [currentView, setCurrentView] = useState(() => {
    return window.location.hash.includes('matrimony') ? 'matrimony' : 'astrology';
  });
  const [matrimonyPublicEnabled, setMatrimonyPublicEnabled] = useState(false);

  // Reset auth view to login whenever the user logs out (manual or auto session timeout)
  useEffect(() => {
    if (!user || !role) {
      setAuthView('login');
    }
  }, [user, role]);

  // Automatically track usage of every feature/module when any authenticated user navigates
  const lastTrackedFeatureRef = React.useRef({ key: '', ts: 0 });
  useEffect(() => {
    if (!user || !role) return;
    const modKey = currentView === 'matrimony' ? 'matrimony' : (activeModule || 'panchangam');
    // Skip logging passive Super Admin audit-log viewing to prevent self-noise
    if (role === 'company' && modKey === 'activity_logs') return;

    const dedupeKey = `${user.id || user.mobile || role}:${modKey}`;
    const now = Date.now();
    if (
      lastTrackedFeatureRef.current.key === dedupeKey &&
      now - lastTrackedFeatureRef.current.ts < 15000
    ) {
      return;
    }
    lastTrackedFeatureRef.current = { key: dedupeKey, ts: now };

    const MODULE_LABELS = {
      panchangam: ['panchangam', 'Daily Panchangam'],
      'rasi-palan': ['rasi-palan', 'Daily Rasi Palan'],
      horoscope: ['horoscope', 'Horoscope (Jadhagam)'],
      matchmaking: ['matchmaking', 'Marriage Match Making'],
      muhurtham: ['muhurtham', 'Panchangam - Muhurtham'],
      prasannam: ['prasannam', 'Prasannam (Horary / Jamakol)'],
      numerology: ['numerology', 'Numerology'],
      'baby-naming': ['baby-naming', 'Baby Naming'],
      medical: ['medical', 'Medical Astrology'],
      career: ['guidance', 'Career Guidance (D10)'],
      business: ['guidance', 'Business Guidance'],
      education: ['guidance', 'Education Guidance (D24)'],
      appointments: ['appointments', 'Consultations & Appointments'],
      search: ['clients', 'Client Horoscope History'],
      referred: ['clients', 'Referred Clients'],
      library: ['library', 'AstroJit Library'],
      matrimony: ['matrimony', 'Vedic Matrimony Portal'],
      shop: ['shop', 'Puja & Spiritual Shop'],
      subscriptions: ['subscriptions', 'Subscription Plans'],
      feedback: ['feedback', 'Feedback & Support'],
      profile: ['profile', 'Profile & Letterhead Settings'],
      overview: ['admin', 'System Overview'],
      clients: ['clients', 'All Clients Directory'],
      astrologers: ['admin', 'Astrologer Network'],
      festival_greetings: ['admin', 'Festival Greetings Manager'],
      broadcasts: ['admin', 'Broadcast Alerts'],
      whatsapp_format: ['admin', 'WhatsApp Format'],
      coupons: ['subscriptions', 'Coupons & Referrals'],
      revenue: ['payments', 'Revenue & Payouts'],
      orders: ['payments', 'Orders & Refunds'],
      ads: ['ads', 'Ad Manager'],
      catalog: ['shop', 'Vendor Catalog'],
    };

    const [logModule, prettyName] = MODULE_LABELS[modKey] || [modKey, modKey];
    const actorLabel = user.name || user.shopName || user.mobile || role;
    API.trackActivity({
      module: logModule,
      action: 'FEATURE_USED',
      severity: 'info',
      targetId: modKey,
      summary: `${actorLabel} (${role}) opened ${prettyName}`,
    }).catch(() => {});
  }, [user?.id, role, activeModule, currentView]);

  // Maintain clean page-wise scroll position: always reset scroll to top on login/logout,
  // auto session timeout, view change, or module switch.
  useLayoutEffect(() => {
    const resetScrollTop = () => {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    };
    resetScrollTop();
    const rafId = window.requestAnimationFrame(resetScrollTop);
    return () => window.cancelAnimationFrame(rafId);
  }, [Boolean(user), role, authView, currentView, activeModule]);

  useEffect(() => {
    let active = true;
    const loadMatrimonyGate = async () => {
      try {
        const res = await API.getMatrimonySettings();
        if (active && res?.settings) {
          setMatrimonyPublicEnabled(Boolean(res.settings.publicEnabled));
        }
      } catch {
        // Default safely to Super Admin only
      }
    };
    loadMatrimonyGate();
    const onSettingsChanged = (e) => {
      if (e?.detail && typeof e.detail.publicEnabled === 'boolean') {
        setMatrimonyPublicEnabled(e.detail.publicEnabled);
      } else {
        loadMatrimonyGate();
      }
    };
    window.addEventListener('astrojit-matrimony-settings-changed', onSettingsChanged);
    return () => {
      active = false;
      window.removeEventListener('astrojit-matrimony-settings-changed', onSettingsChanged);
    };
  }, []);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash.includes('matrimony')) {
        setCurrentView('matrimony');
      } else {
        setCurrentView('astrology');
      }
    };
    handleHashChange();
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const openMatrimony = () => {
    setCurrentView('matrimony');
    window.location.hash = '#/matrimony';
  };

  const backToAstrology = () => {
    setCurrentView('astrology');
    window.location.hash = '';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF8F1] dark:bg-transparent relative flex flex-col items-center justify-center text-slate-700 dark:text-slate-300">
        <DarkSkyBackdrop />
        <div className="relative z-10 flex flex-col items-center">
          <Logo size="lg" showTagline={false} className="animate-pulse mb-3" />
          <p className="text-xs text-amber-800 dark:text-amber-400 font-bold tracking-wider uppercase">Loading Astrojit...</p>
        </div>
      </div>
    );
  }

  const isCompanyStaff = role === 'company';
  const canAccessMatrimony = isCompanyStaff || matrimonyPublicEnabled;

  // If Matrimony view is selected, render full-page AstroJit Matrimony portal (Admins & Super Admins always, others only when Public Rollout is ON)
  if (currentView === 'matrimony' && canAccessMatrimony) {
    return (
      <div className="relative min-h-screen">
        <DarkSkyBackdrop />
        <div className="relative z-10">
          <Suspense fallback={<PageLoader />}>
            <AstroJitMatrimonyPage
              onBackToAstrology={backToAstrology}
              matrimonyPublicEnabled={matrimonyPublicEnabled}
            />
          </Suspense>
        </div>
      </div>
    );
  }

  if (!user || !role) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#030816] text-slate-800 dark:text-slate-100 relative overflow-x-clip flex flex-col justify-between">
        {/* Dark-theme-only Galaxy starfield backdrop & Light-theme-only Golden Dawn backdrop */}
        <GalaxyBackdrop />
        <DawnSkyBackdrop />
        <Navbar onOpenMatrimony={openMatrimony} matrimonyPublicEnabled={matrimonyPublicEnabled} />
        <main className={`mx-auto px-3 sm:px-6 lg:px-10 py-4 sm:py-6 relative z-10 w-full flex-1 flex flex-col ${authView === 'login' ? 'max-w-[1440px]' : 'max-w-7xl justify-center items-center'}`}>
          {authView === 'login' ? (
            <Login
              onSwitchToRegister={(role) => {
                setRegisterRole(role);
                setAuthView('register');
              }}
            />
          ) : (
            <Suspense fallback={<PageLoader />}>
              <Register
                defaultRole={registerRole}
                onSwitchToLogin={() => setAuthView('login')}
              />
            </Suspense>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF8F1] dark:bg-transparent text-slate-800 dark:text-slate-100 relative flex">
      <DarkSkyBackdrop />

      {/* Sidebar Navigation */}
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        activeModule={activeModule}
        onSelectModule={(modId) => {
          setActiveModule(modId);
          if (currentView === 'matrimony') backToAstrology();
        }}
        onOpenProfile={() => {
          if (role === 'astrologer') {
            setActiveModule('profile');
            if (currentView === 'matrimony') backToAstrology();
          } else {
            setShowProfileModal(true);
          }
        }}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenMatrimony={openMatrimony}
        currentView={currentView}
      />

      {/* Main Content Area: dynamically offset on desktop for the fixed sidebar */}
      <div className={`relative z-10 flex-1 flex flex-col min-w-0 overflow-x-clip transition-all duration-300 ${
        isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-64'
      }`}>
        <Navbar
          onOpenMatrimony={openMatrimony}
          matrimonyPublicEnabled={matrimonyPublicEnabled}
          onToggleSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          onOpenProfile={() => {
          if (role === 'astrologer') {
            setActiveModule('profile');
            if (currentView === 'matrimony') backToAstrology();
          } else {
            setShowProfileModal(true);
          }
        }}
          onOpenSettings={() => setShowSettingsModal(true)}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-8">
          <Suspense fallback={<PageLoader />}>
            {role === 'client' && <ClientDashboard key={`client:${user?.id || user?.mobile || 'u'}`} activeTab={activeModule} onTabChange={setActiveModule} />}
            {role === 'astrologer' && <AstrologerDashboard key={`astrologer:${user?.id || user?.mobile || 'u'}`} activeTab={activeModule} onTabChange={setActiveModule} />}
            {role === 'vendor' && <VendorDashboard key={`vendor:${user?.id || user?.mobile || 'u'}`} activeTab={activeModule} onTabChange={setActiveModule} />}
            {role === 'company' && <CompanyDashboard key={`company:${user?.id || user?.username || 'u'}`} activeTab={activeModule} onTabChange={setActiveModule} />}
          </Suspense>
        </main>
      </div>

      {/* Profile Modal */}
      {showProfileModal && (
        <Suspense fallback={null}>
          <ProfileModal
            isOpen={showProfileModal}
            onClose={() => setShowProfileModal(false)}
          />
        </Suspense>
      )}

      {/* Settings Modal */}
      {showSettingsModal && (
        <Suspense fallback={null}>
          <SettingsModal
            isOpen={showSettingsModal}
            onClose={() => setShowSettingsModal(false)}
          />
        </Suspense>
      )}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
    if (isChunkLoadError(error)) {
      triggerStaleChunkReload();
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FBF8F1] flex flex-col items-center justify-center p-6 text-center text-slate-800">
          <div className="bg-white border border-red-200 shadow-md rounded-2xl p-6 max-w-md w-full">
            <span className="text-3xl mb-2 inline-block">⚠️</span>
            <h2 className="text-lg font-bold text-red-800 mb-1">பிழை ஏற்பட்டது / Something went wrong</h2>
            <p className="text-xs text-stone-600 mb-4">
              {this.state.error?.message || 'Unexpected application error.'}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-[#7A1A22] text-white rounded-lg text-xs font-bold shadow hover:bg-[#5C1017] transition-all cursor-pointer"
            >
              பக்கத்தை மீண்டும் ஏற்றுக (Reload App)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function ScopedClientBirthProvider({ children }) {
  const { user, role } = useAuth();
  const authKey = getAuthIdentity(user, role) || 'guest';
  return (
    <ClientBirthProvider key={authKey}>
      {children}
    </ClientBirthProvider>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <ScopedClientBirthProvider>
              <AppContent />
            </ScopedClientBirthProvider>
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
