import React, { useState } from 'react';
import {
  Phone, Lock, Eye, EyeOff, ShieldCheck, UserCheck, UserPlus, Sparkles,
  KeyRound, ArrowLeft, Sun, Moon
} from 'lucide-react';
import { API } from '@shared/api';
import { useAuth } from '@shared/context/AuthContext';
import { useTheme } from '@shared/context/ThemeContext';
import { useLang, LANGUAGES } from '@shared/i18n';
import CelestialDayBackdrop from '@shared/components/CelestialDayBackdrop';
import LegalPoliciesModal from '../components/LegalPoliciesModal';

const ROLES = [
  { id: 'client', en: 'Client', ta: 'வாடிக்கையாளர்' },
  { id: 'astrologer', en: 'Astrologer', ta: 'ஜோதிடர்' },
  { id: 'vendor', en: 'Vendor', ta: 'வணிகர்' },
  { id: 'company', en: 'Admin', ta: 'நிர்வாகம்' },
];

export default function AuthScreen({ onSwitchToRegister }) {
  const { login, loginWithOtp, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lang, setLanguage, tr } = useLang();
  const [legalTab, setLegalTab] = useState(null);

  const [role, setRole] = useState('client');
  const [authMode, setAuthMode] = useState('password'); // 'password' | 'otp' | 'forgot'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [resetVerified, setResetVerified] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSendOtp = async () => {
    setError('');
    setInfoMsg('');
    const cleaned = username.trim().replace(/\D/g, '');
    if (cleaned.length < 10) {
      setError(tr('Enter a valid 10-digit registered mobile number.', 'சரியான 10 இலக்க மொபைல் எண்ணை உள்ளிடவும்.'));
      return;
    }
    setLoading(true);
    try {
      const res = await API.sendLoginOtp({ role, mobile: cleaned.slice(-10) });
      setOtpSent(true);
      const demoHint = res?.devOtp || res?.otp ? ` (OTP: ${res.devOtp || res.otp})` : '';
      setInfoMsg(
        (res?.message || tr('OTP sent to your WhatsApp / Mobile! Enter it below to sign in.', 'OTP அனுப்பப்பட்டது! உள்நுழைய கீழே உள்ளிடவும்.')) +
          demoHint
      );
    } catch (err) {
      setError(err?.message || tr('Could not send OTP. Please check your registered mobile number.', 'OTP அனுப்ப முடியவில்லை.'));
    } finally {
      setLoading(false);
    }
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (authMode === 'forgot') {
      setLoading(true);
      try {
        if (!resetVerified) {
          await API.forgotPasswordVerify({ role, mobile: username.trim() });
          setResetVerified(true);
          setInfoMsg(tr('Account verified! Enter your new password below.', 'கணக்கு சரிபார்க்கப்பட்டது! புதிய கடவுச்சொல்லை உள்ளிடவும்.'));
        } else {
          if (!newPassword || newPassword.length < 4) {
            setError(tr('Enter a new password (min 4 chars).', 'குறைந்தது 4 எழுத்துகள் கொண்ட புதிய கடவுச்சொல்லை உள்ளிடவும்.'));
            setLoading(false);
            return;
          }
          await API.forgotPasswordReset({ role, mobile: username.trim(), newPassword });
          setInfoMsg(tr('Password reset successful! Sign in with your new password.', 'கடவுச்சொல் மாற்றப்பட்டது! புதிய கடவுச்சொல்லுடன் உள்நுழையவும்.'));
          setAuthMode('password');
          setResetVerified(false);
          setNewPassword('');
        }
      } catch (err) {
        setError(err?.message || tr('Password reset failed.', 'கடவுச்சொல் மீட்டமைப்பு தோல்வி.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    if (authMode === 'otp') {
      if (!username.trim() || !otp.trim()) {
        setError(tr('Enter mobile number and OTP.', 'மொபைல் எண் மற்றும் OTP-ஐ உள்ளிடவும்.'));
        return;
      }
      setLoading(true);
      try {
        const loggedUser = await loginWithOtp(role, username.trim(), otp.trim());
        if (loggedUser?.role && loggedUser.role !== role) {
          logout();
          setError(
            tr(
              `Access restricted: These credentials belong to the ${loggedUser.role.toUpperCase()} portal, not the ${role.toUpperCase()} portal.`,
              `அணுகல் மறுக்கப்பட்டது: இந்த விவரங்கள் ${loggedUser.role} கணக்கிற்கு உரியவை.`
            )
          );
        }
      } catch (err) {
        setError(err?.message || tr('Invalid OTP. Please try again.', 'தவறான OTP. மீண்டும் முயற்சிக்கவும்.'));
      } finally {
        setLoading(false);
      }
      return;
    }

    // Standard Password Login
    if (!username.trim() || !password) {
      setError(tr('Please enter your registered mobile/username and password.', 'பதிவு செய்யப்பட்ட மொபைல் எண்/பயனர்பெயர் மற்றும் கடவுச்சொல்லை உள்ளிடவும்.'));
      return;
    }
    setLoading(true);
    try {
      const loggedUser = await login(role, username.trim(), password);
      if (loggedUser?.role && loggedUser.role !== role) {
        logout();
        setError(
          tr(
            `Access restricted: These credentials belong to the ${loggedUser.role.toUpperCase()} portal, not the ${role.toUpperCase()} portal.`,
            `அணுகல் மறுக்கப்பட்டது: இந்த விவரங்கள் ${loggedUser.role} கணக்கிற்கு உரியவை.`
          )
        );
      }
    } catch (err) {
      const msg = err?.message || '';
      if (/failed to fetch|network/i.test(msg)) {
        setError(
          tr(
            'Unable to connect. Please check your internet connection and try again.',
            'இணைக்க முடியவில்லை. உங்கள் இணைய இணைப்பைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'
          )
        );
      } else {
        setError(msg || tr('Invalid credentials. Please check and try again.', 'தவறான விவரங்கள். சரிபார்த்து மீண்டும் முயற்சிக்கவும்.'));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] flex flex-col max-w-md mx-auto shadow-2xl">
      {/* Golden Dawn / Daily Panchangam Theme Header */}
      <div className="relative overflow-hidden border-b-2 border-[#E9C884] rounded-b-[32px] shadow-md">
        <CelestialDayBackdrop sunLeftPct={72} />

        <div className="relative z-10 pt-8 pb-12 px-5">
          <div className="flex items-center justify-between mb-5 gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/astrojit-emblem.png" alt="Astrojit" className="w-11 h-11 rounded-2xl bg-white/80 p-1 border border-[#E5C178] shadow-xs shrink-0" />
              <div className="min-w-0">
                <div className="text-lg font-black tracking-widest text-[#7A1A22] leading-none">ASTROJIT</div>
                <div className="text-[9px] font-bold tracking-wider text-[#6B3A18] uppercase mt-0.5 truncate">
                  {tr('Ancient Vedic Wisdom, Engineered for Precision', 'வேத ஜோதிடம் & திருக்கணித பஞ்சாங்கம்')}
                </div>
              </div>
            </div>

            {/* Theme Toggle & 6-Language Selector */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
                className="w-8 h-8 rounded-full bg-white/90 border border-[#E5C178] text-[#7A1A22] flex items-center justify-center shadow-2xs tap-scale"
              >
                {isDark ? <Sun className="w-4 h-4 text-amber-600" /> : <Moon className="w-4 h-4" />}
              </button>
              <select
                value={lang}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Language"
                className="px-2.5 py-1.5 rounded-full bg-white/90 border border-[#E5C178] text-[11px] font-extrabold text-[#7A1A22] shadow-2xs focus:outline-none shrink-0"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.native}</option>
                ))}
              </select>
            </div>
          </div>

          <h1 className="text-2xl font-black text-[#4A1419] leading-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.65)]">
            {authMode === 'forgot'
              ? tr('Reset Your Password', 'கடவுச்சொல் மீட்டமைப்பு')
              : tr('Sign In to Astrojit', 'Astrojit-இல் உள்நுழையவும்')}
          </h1>
          <p className="text-xs font-semibold text-[#6B3A18] mt-1 leading-relaxed">
            {tr(
              'Use your registered Astrojit database credentials (Password or OTP) to access all Vedic astrology modules.',
              'உங்கள் பதிவு செய்யப்பட்ட Astrojit கணக்கு விவரங்களுடன் உள்நுழைந்து அனைத்து ஜோதிட சேவைகளையும் பயன்படுத்துங்கள்.'
            )}
          </p>
        </div>
      </div>

      {/* Warm Website-Themed Login Card */}
      <div className="px-4 -mt-7 flex-1 flex flex-col pb-6 relative z-20">
        <div className="bg-white border-2 border-[#EFE2C6] rounded-3xl p-5 shadow-md">
          {/* Role Switcher Pills */}
          <div className="mb-3.5">
            <label className="text-[10.5px] font-black uppercase tracking-wider text-[#7A1A22]/80 block mb-1.5">
              {tr('Select Account Role', 'கணக்கு வகை')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#FAF6EE] p-1.5 rounded-xl border border-[#EFE2C6]">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={`py-2 px-2 rounded-lg text-[11px] font-extrabold leading-tight text-center transition-all tap-scale ${
                    role === r.id
                      ? 'bg-gradient-to-r from-[#D97706] to-[#B45309] text-white shadow-sm'
                      : 'text-stone-600'
                  }`}
                >
                  {tr(r.en, r.ta)}
                </button>
              ))}
            </div>
          </div>

          {/* Password vs OTP Mode Toggle */}
          {authMode !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1.5 bg-[#FAF6EE] p-1 rounded-xl border border-[#EFE2C6] mb-4">
              <button
                type="button"
                onClick={() => { setAuthMode('password'); setError(''); setInfoMsg(''); }}
                className={`py-1.5 rounded-lg text-[11px] font-extrabold tap-scale ${
                  authMode === 'password' ? 'bg-[#7A1A22] text-[#F6E2B3]' : 'text-stone-600'
                }`}
              >
                {tr('Password Login', 'கடவுச்சொல்')}
              </button>
              <button
                type="button"
                onClick={() => { setAuthMode('otp'); setError(''); setInfoMsg(''); }}
                className={`py-1.5 rounded-lg text-[11px] font-extrabold tap-scale ${
                  authMode === 'otp' ? 'bg-[#7A1A22] text-[#F6E2B3]' : 'text-stone-600'
                }`}
              >
                {tr('OTP Login', 'OTP உள்நுழைவு')}
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="text-xs font-extrabold text-stone-700 block mb-1.5">
                {tr('Registered Mobile / Username', 'பதிவு செய்த மொபைல் / பயனர்பெயர்')}
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#B45309] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={
                    role === 'company'
                      ? tr('Enter admin username', 'நிர்வாகி பயனர்பெயர்')
                      : tr('Enter your mobile number', 'உங்கள் மொபைல் எண்ணை உள்ளிடவும்')
                  }
                  autoComplete="username"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-sm font-bold text-stone-900 focus:outline-none focus:border-[#D97706] focus:bg-white"
                />
              </div>
            </div>

            {authMode === 'password' && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-extrabold text-stone-700">{tr('Password', 'கடவுச்சொல்')}</label>
                  <button
                    type="button"
                    onClick={() => { setAuthMode('forgot'); setResetVerified(false); setError(''); setInfoMsg(''); }}
                    className="text-[11px] font-bold text-[#7A1A22]"
                  >
                    {tr('Forgot Password?', 'கடவுச்சொல் மறந்ததா?')}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#B45309] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tr('Enter your password', 'கடவுச்சொல்லை உள்ளிடவும்')}
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-sm font-bold text-stone-900 focus:outline-none focus:border-[#D97706] focus:bg-white"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 p-1">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {authMode === 'otp' && (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={loading}
                  className="w-full py-2.5 rounded-xl bg-[#FFF5DF] border border-[#E5C178] text-[#7A1A22] text-xs font-extrabold tap-scale"
                >
                  {otpSent ? tr('Resend OTP', 'OTP மீண்டும் அனுப்பு') : tr('Send Login OTP', 'OTP அனுப்பு')}
                </button>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#B45309] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder={tr('Enter OTP code', 'OTP குறியீட்டை உள்ளிடவும்')}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-sm font-bold tracking-widest text-stone-900 focus:outline-none focus:border-[#D97706] focus:bg-white"
                  />
                </div>
              </div>
            )}

            {authMode === 'forgot' && resetVerified && (
              <div>
                <label className="text-xs font-extrabold text-stone-700 block mb-1.5">{tr('New Password', 'புதிய கடவுச்சொல்')}</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={tr('Enter new password', 'புதிய கடவுச்சொல்லை உள்ளிடவும்')}
                  className="w-full px-4 py-3 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-sm font-bold text-stone-900 focus:outline-none focus:border-[#D97706]"
                />
              </div>
            )}

            {infoMsg && <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">{infoMsg}</div>}
            {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 leading-relaxed">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#D97706] via-[#C2610C] to-[#7A1A22] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2 tap-scale disabled:opacity-60"
            >
              <UserCheck className="w-4 h-4" />
              {loading
                ? tr('Please wait...', 'காத்திருக்கவும்...')
                : authMode === 'forgot'
                ? (resetVerified ? tr('Save New Password', 'புதிய கடவுச்சொல்லைச் சேமி') : tr('Verify Account', 'கணக்கைச் சரிபார்'))
                : authMode === 'otp'
                ? tr('Verify OTP & Sign In', 'OTP சரிபார்த்து உள்நுழை')
                : tr('Sign In to Astrojit', 'உள்நுழையவும்')}
            </button>

            {authMode === 'forgot' && (
              <button
                type="button"
                onClick={() => { setAuthMode('password'); setResetVerified(false); setError(''); setInfoMsg(''); }}
                className="w-full py-2 text-xs font-extrabold text-[#7A1A22] flex items-center justify-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> {tr('Back to Sign In', 'உள்நுழைவுக்குத் திரும்பு')}
              </button>
            )}
          </form>

          {role !== 'company' && onSwitchToRegister && authMode !== 'forgot' && (
            <div className="mt-4 pt-4 border-t border-[#EFE2C6] text-center">
              <button
                type="button"
                onClick={() => onSwitchToRegister(role)}
                className="w-full py-2.5 rounded-xl bg-[#FFF8EB] border border-[#E8CFA0] text-[#7A1A22] font-extrabold text-xs flex items-center justify-center gap-1.5 tap-scale"
              >
                <UserPlus className="w-3.5 h-3.5 text-[#D97706]" />
                {tr(`Create New ${role.charAt(0).toUpperCase() + role.slice(1)} Account`, 'புதிய கணக்கை உருவாக்கவும்')}
              </button>
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 space-y-2 text-center">
          <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[10.5px] font-bold text-[#7A1A22] dark:text-amber-300">
            <button type="button" onClick={() => setLegalTab('terms')} className="underline underline-offset-2">
              {tr('Terms & Conditions', 'விதிமுறைகள்')}
            </button>
            <span className="text-stone-400">•</span>
            <button type="button" onClick={() => setLegalTab('privacy')} className="underline underline-offset-2">
              {tr('Privacy Policy', 'தனியுரிமை')}
            </button>
            <span className="text-stone-400">•</span>
            <button type="button" onClick={() => setLegalTab('refund')} className="underline underline-offset-2">
              {tr('Refund Policy', 'பணம் திரும்ப')}
            </button>
            <span className="text-stone-400">•</span>
            <button type="button" onClick={() => setLegalTab('disclaimer')} className="underline underline-offset-2">
              {tr('Disclaimer', 'பொறுப்புத் துறப்பு')}
            </button>
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[10.5px] text-stone-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>{tr('Connected to Live Astrojit Database', 'நேரடி Astrojit தரவுத்தளத்துடன் இணைக்கப்பட்டுள்ளது')}</span>
          </div>
        </div>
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
