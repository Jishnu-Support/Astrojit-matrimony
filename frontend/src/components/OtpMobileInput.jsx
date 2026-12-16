import React, { useState, useEffect, useRef } from 'react';
import { Phone, ShieldCheck, CheckCircle2, AlertCircle, RefreshCw, KeyRound } from 'lucide-react';
import { API } from '../api';
import { clean10DigitMobile } from '../utils/phoneUtils';

export default function OtpMobileInput({
  mobile,
  setMobile,
  isVerified,
  setIsVerified,
  role = 'client',
  theme = 'amber',
  required = true,
}) {
  const containerRef = useRef(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: '' }
  const [demoOtp, setDemoOtp] = useState('');
  const [countdown, setCountdown] = useState(0);

  // Countdown timer for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  // If user edits mobile number after verification, reset verified state
  const handleMobileChange = (e) => {
    const val = clean10DigitMobile(e.target.value);
    setMobile(val);
    if (isVerified) {
      setIsVerified(false);
      setOtpSent(false);
      setOtp('');
      setFeedback(null);
    }
  };

  const collectFormDraftDetails = () => {
    const draft = {};
    try {
      const formEl = containerRef.current?.closest('form');
      if (!formEl) return draft;
      const fd = new FormData(formEl);
      for (const [key, val] of fd.entries()) {
        if (!key || /password|otp|confirm/i.test(key)) continue;
        const str = typeof val === 'string' ? val.trim() : '';
        if (str) draft[key] = str.slice(0, 300);
      }
      // Also capture controlled location selects/inputs (country/state/city) if not named
      const selects = formEl.querySelectorAll('select');
      if (selects[0]?.value && !draft.country) draft.country = selects[0].value;
      if (selects[1]?.value && !draft.state) draft.state = selects[1].value;
    } catch {
      // ignore DOM read errors
    }
    return draft;
  };

  const handleSendOtp = async (preferredChannel = 'whatsapp') => {
    if (!mobile || mobile.length !== 10) {
      setFeedback({ type: 'error', text: 'Please enter a valid 10-digit mobile number first.' });
      return;
    }
    setIsSending(true);
    setFeedback(null);
    try {
      const draftDetails = collectFormDraftDetails();
      const res = await API.sendRegisterOtp({ mobile, role, draftDetails, preferredChannel });
      setOtpSent(true);
      setDemoOtp(res.demoOtp || '');
      setCountdown(res.cooldownSeconds || 30);
      setFeedback({
        type: 'success',
        text: res.message || `OTP sent to +91 ${mobile}`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to send OTP.' });
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length < 4) {
      setFeedback({ type: 'error', text: 'Please enter the verification OTP code.' });
      return;
    }
    setIsVerifying(true);
    setFeedback(null);
    try {
      await API.verifyRegisterOtp({ mobile, otp });
      setIsVerified(true);
      setFeedback({ type: 'success', text: 'Mobile number verified successfully!' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Invalid OTP code. Please try again.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const borderFocusClass =
    theme === 'indigo'
      ? 'focus:border-indigo-500'
      : theme === 'emerald'
      ? 'focus:border-emerald-500'
      : 'focus:border-amber-500';

  const accentColorClass =
    theme === 'indigo'
      ? 'text-indigo-600'
      : theme === 'emerald'
      ? 'text-emerald-600'
      : 'text-amber-600';

  const btnBgClass =
    theme === 'indigo'
      ? 'bg-indigo-600 hover:bg-indigo-700'
      : theme === 'emerald'
      ? 'bg-emerald-600 hover:bg-emerald-700'
      : 'bg-amber-600 hover:bg-amber-700';

  return (
    <div ref={containerRef} className="space-y-2">
      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1">
            <Phone className={`w-3.5 h-3.5 ${accentColorClass}`} /> Mobile Number (Username) *
          </label>
          {isVerified ? (
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-900/45 px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified (Username)
            </span>
          ) : (
            <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
              Mobile Number = Username
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <span className="absolute left-3 top-2.5 text-slate-500 dark:text-stone-400 font-bold text-xs select-none pointer-events-none">
              +91
            </span>
            <input
              type="tel"
              name="mobile"
              value={mobile}
              onChange={handleMobileChange}
              onPaste={(e) => {
                e.preventDefault();
                const pasted = e.clipboardData.getData('text');
                const cleaned = clean10DigitMobile(pasted);
                setMobile(cleaned);
                if (isVerified) {
                  setIsVerified(false);
                  setOtpSent(false);
                  setOtp('');
                  setFeedback(null);
                }
              }}
              required={required}
              maxLength={14}
              placeholder="----------"
              className={`w-full bg-slate-50 dark:bg-stone-850 border border-slate-300 dark:border-stone-700 rounded-xl pl-11 pr-3 py-2 text-slate-900 dark:text-white font-mono font-bold focus:outline-none ${borderFocusClass}`}
            />
          </div>

          {!isVerified && (
            <button
              type="button"
              onClick={() => handleSendOtp('whatsapp')}
              disabled={isSending || countdown > 0 || mobile.length !== 10}
              className={`px-3.5 py-2 rounded-xl text-white font-bold text-xs transition-all shadow-xs cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${btnBgClass}`}
            >
              {isSending ? (
                'Sending...'
              ) : countdown > 0 ? (
                `Resend in ${countdown}s`
              ) : otpSent ? (
                'Resend OTP'
              ) : (
                'Send OTP'
              )}
            </button>
          )}
        </div>
      </div>

      {/* OTP Input and Verify Button when OTP is sent & not yet verified */}
      {otpSent && !isVerified && (
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <label className="text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1 text-[11px]">
              <KeyRound className={`w-3.5 h-3.5 ${accentColorClass}`} /> Enter Verification OTP *
            </label>
            {demoOtp && (
              <span className="text-[10px] font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-2 py-0.5 rounded">
                OTP: {demoOtp}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
              placeholder="Enter 6-digit OTP"
              className={`flex-1 bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono font-bold tracking-widest text-center focus:outline-none ${borderFocusClass}`}
            />

            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={isVerifying || otp.length < 4}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
            >
              {isVerifying ? 'Verifying...' : 'Verify OTP'}
            </button>
          </div>

          {countdown <= 10 && (
            <div className="flex items-center justify-between pt-1 text-[10.5px] text-slate-500 dark:text-stone-400">
              <span>WhatsApp unavailable or offline?</span>
              <button
                type="button"
                disabled={isSending}
                onClick={() => handleSendOtp('sms')}
                className="font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer disabled:opacity-50"
              >
                Get OTP via Call / SMS
              </button>
            </div>
          )}
        </div>
      )}

      {/* Status Feedback Message */}
      {feedback && (
        <div
          className={`p-2.5 rounded-xl text-[11px] font-bold flex items-start gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50'
              : feedback.type === 'notice'
              ? 'bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700/60'
              : 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
          ) : feedback.type === 'notice' ? (
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
