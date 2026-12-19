import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { API } from '../api';

const AuthContext = createContext();

// 30 minutes of inactivity in milliseconds
const INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000;
const LAST_ACTIVE_KEY = 'astrojit_last_active';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('astrojit_token') || null);
  const [role, setRole] = useState(localStorage.getItem('astrojit_role') || null);
  const [loading, setLoading] = useState(true);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [subscriptionLoaded, setSubscriptionLoaded] = useState(false);
  const [upgradeTarget, setUpgradeTarget] = useState(null);

  const requestPlanUpgrade = useCallback((featureKey = '', featureLabel = '') => {
    setUpgradeTarget({ key: featureKey, label: featureLabel, ts: Date.now() });
  }, []);

  const clearUpgradeTarget = useCallback(() => {
    setUpgradeTarget(null);
  }, []);

  const ALWAYS_FREE_MODULES = new Set(['panchangam', 'subscriptions', 'feedback', 'profile']);

  const normalizeModuleKey = (moduleId) => {
    if (moduleId === 'thirukanitha' || moduleId === 'horoscope_pagers' || moduleId === 'pager') {
      return 'horoscope';
    }
    return moduleId;
  };

  const refreshSubscription = useCallback(async () => {
    if (!localStorage.getItem('astrojit_token')) {
      setSubscription(null);
      setSubscriptionLoaded(false);
      return null;
    }
    try {
      const sub = await API.getMySubscription();
      setSubscription(sub);
      setSubscriptionLoaded(true);
      return sub;
    } catch {
      setSubscriptionLoaded(true);
      return null;
    }
  }, []);

  const hasModuleAccess = useCallback((rawModuleId) => {
    const moduleId = normalizeModuleKey(rawModuleId);
    if (!moduleId) return true;
    if (role === 'company' || role === 'vendor') return true;
    if (ALWAYS_FREE_MODULES.has(moduleId)) return true;
    if (!subscriptionLoaded) return true;
    if (subscription?.fullAccess) return true;
    if (!subscription?.activePlanId) return false;
    if (subscription?.subscriptionExpiresAt && new Date(subscription.subscriptionExpiresAt).getTime() < Date.now()) {
      return false;
    }
    const allowed = subscription?.entitlements?.allowedModules || [];
    return allowed.includes(moduleId);
  }, [role, subscription, subscriptionLoaded]);

  const hasSubFeatureAccess = useCallback((subFeatureId) => {
    if (!subFeatureId) return true;
    if (role === 'company' || role === 'vendor') return true;
    if (!subscriptionLoaded) return true;
    if (subscription?.fullAccess) return true;
    const parentMod = subFeatureId.split('.')[0];
    if (!hasModuleAccess(parentMod)) return false;
    const allowedSubs = subscription?.entitlements?.allowedSubFeatures;
    if (!Array.isArray(allowedSubs)) return true;
    return allowedSubs.includes(subFeatureId);
  }, [role, subscription, subscriptionLoaded, hasModuleAccess]);

  const logout = useCallback((isTimeout = false) => {
    const existingToken = localStorage.getItem('astrojit_token');
    if (existingToken) {
      API.logoutSession(isTimeout === true ? 'timeout' : 'manual').catch(() => {});
    }
    localStorage.removeItem('astrojit_token');
    localStorage.removeItem('astrojit_role');
    localStorage.removeItem(LAST_ACTIVE_KEY);
    try {
      sessionStorage.removeItem('astrojit_shared_client_birth');
      for (let i = sessionStorage.length - 1; i >= 0; i--) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('astrojit_shared_client_birth')) {
          sessionStorage.removeItem(k);
        }
      }
    } catch {}
    setToken(null);
    setRole(null);
    setUser(null);
    setSubscription(null);
    setSubscriptionLoaded(false);
    setSessionExpiredNotice(null);
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    } catch {}
  }, []);

  const clearSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(null);
  }, []);

  const recordActivity = useCallback(() => {
    const now = Date.now();
    localStorage.setItem(LAST_ACTIVE_KEY, now.toString());
  }, []);

  // Check auth and initial inactivity on startup
  useEffect(() => {
    async function checkAuth() {
      if (token) {
        const lastActive = localStorage.getItem(LAST_ACTIVE_KEY);
        // If last active was recorded and is older than 30 mins, logout immediately
        if (lastActive && Date.now() - Number(lastActive) >= INACTIVITY_TIMEOUT_MS) {
          logout(true);
          setLoading(false);
          return;
        }

        try {
          const res = await API.getMe();
          setUser(res.user);
          setRole(res.user.role);
          localStorage.setItem('astrojit_role', res.user.role);
          await refreshSubscription();
          if (!lastActive) {
            recordActivity();
          }
        } catch (err) {
          console.error('Session expired or invalid:', err);
          logout(false);
        }
      }
      setLoading(false);
    }
    checkAuth();
  }, [token, logout, recordActivity]);

  // Inactivity auto-logout tracker when authenticated
  useEffect(() => {
    if (!token || !user) return;

    let lastThrottledTime = Date.now();
    recordActivity();

    const handleUserActivity = () => {
      const now = Date.now();
      // Throttle localStorage writes to once every 3 seconds to avoid performance overhead
      if (now - lastThrottledTime > 3000) {
        lastThrottledTime = now;
        recordActivity();
      }
    };

    const checkInactivity = () => {
      const storedLast = localStorage.getItem(LAST_ACTIVE_KEY);
      const lastTime = storedLast ? Number(storedLast) : lastThrottledTime;
      if (Date.now() - lastTime >= INACTIVITY_TIMEOUT_MS) {
        console.warn('Auto-logging out due to 30 minutes of inactivity');
        logout(true);
      }
    };

    const ACTIVITY_EVENTS = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    ACTIVITY_EVENTS.forEach((ev) => window.addEventListener(ev, handleUserActivity, { passive: true }));

    // Periodic check every 10 seconds
    const intervalId = setInterval(checkInactivity, 10000);

    // Immediate check on tab focus or visibility change (e.g. waking up computer or switching back from another tab)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        checkInactivity();
        if (role === 'astrologer' || role === 'client') refreshSubscription();
      }
    };
    const handleFocusSub = () => {
      checkInactivity();
      if (role === 'astrologer' || role === 'client') refreshSubscription();
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocusSub);

    return () => {
      ACTIVITY_EVENTS.forEach((ev) => window.removeEventListener(ev, handleUserActivity));
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocusSub);
    };
  }, [token, user, role, logout, recordActivity, refreshSubscription]);

  const login = async (loginRole, mobile, password) => {
    const res = await API.login({ role: loginRole, mobile, password });
    localStorage.setItem('astrojit_token', res.token);
    localStorage.setItem('astrojit_role', res.user.role);
    recordActivity();
    setSessionExpiredNotice(null);
    setToken(res.token);
    setRole(res.user.role);
    setUser(res.user);
    refreshSubscription();
    return res.user;
  };

  const loginWithOtp = async (loginRole, mobile, otp) => {
    const res = await API.loginWithOtp({ role: loginRole, mobile, otp });
    localStorage.setItem('astrojit_token', res.token);
    localStorage.setItem('astrojit_role', res.user.role);
    recordActivity();
    setSessionExpiredNotice(null);
    setToken(res.token);
    setRole(res.user.role);
    setUser(res.user);
    refreshSubscription();
    return res.user;
  };

  const registerClient = async (formData) => {
    const res = await API.registerClient(formData);
    localStorage.setItem('astrojit_token', res.token);
    localStorage.setItem('astrojit_role', 'client');
    recordActivity();
    setSessionExpiredNotice(null);
    setToken(res.token);
    setRole('client');
    setUser(res.user);
    return res.user;
  };

  const registerAstrologer = async (formData) => {
    const res = await API.registerAstrologer(formData);
    localStorage.setItem('astrojit_token', res.token);
    localStorage.setItem('astrojit_role', 'astrologer');
    recordActivity();
    setSessionExpiredNotice(null);
    setToken(res.token);
    setRole('astrologer');
    setUser(res.user);
    return res.user;
  };

  const registerVendor = async (formData) => {
    const res = await API.registerVendor(formData);
    localStorage.setItem('astrojit_token', res.token);
    localStorage.setItem('astrojit_role', 'vendor');
    recordActivity();
    setSessionExpiredNotice(null);
    setToken(res.token);
    setRole('vendor');
    setUser(res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        token,
        loading,
        sessionExpiredNotice,
        clearSessionExpiredNotice,
        subscription,
        refreshSubscription,
        hasModuleAccess,
        hasSubFeatureAccess,
        upgradeTarget,
        requestPlanUpgrade,
        clearUpgradeTarget,
        login,
        loginWithOtp,
        registerClient,
        registerAstrologer,
        registerVendor,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
