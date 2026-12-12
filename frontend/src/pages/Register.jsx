import React, { useState } from 'react';
import { getTodayIsoLocal } from '../utils/dateUtils';
import {
  User,
  Compass,
  Store,
  Shield,
  Phone,
  Lock,
  Calendar,
  Clock,
  MapPin,
  Building2,
  UserCheck,
  Sparkles,
  ArrowLeft,
  KeyRound,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import LocationHierarchyInput from '../components/LocationHierarchyInput';
import OtpMobileInput from '../components/OtpMobileInput';
import LegalPolicyModal from '../components/LegalPolicyModal';

const REGISTRATION_LAUNCH_AT_MS = new Date('2026-12-14T00:00:00+05:30').getTime();
const REGISTRATION_PAUSED_MESSAGE = 'New registrations are paused until Dec 14th. We are launching Astrojit on Dec 14th!';

export default function Register({ defaultRole = 'client', onSwitchToLogin }) {
  const isRegistrationPaused = Date.now() < REGISTRATION_LAUNCH_AT_MS;
  const { registerClient, registerAstrologer, registerVendor } = useAuth();
  const [selectedRole, setSelectedRole] = useState(defaultRole === 'company' ? 'client' : defaultRole);
  const [astroType, setAstroType] = useState('individual');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalTab, setLegalTab] = useState(null); // 'terms' | 'privacy' | null

  // Shared Form State across tabs
  const [mobile, setMobile] = useState('');
  const [isMobileVerified, setIsMobileVerified] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Location State
  const [country, setCountry] = useState('India');
  const [state, setState] = useState('Tamil Nadu');
  const [city, setCity] = useState('');
  const [coords, setCoords] = useState(null);

  // Switch role handler: resets verification and clears error
  const handleRoleChange = (role) => {
    setSelectedRole(role);
    setError('');
    setMobile('');
    setIsMobileVerified(false);
    setPassword('');
    setConfirmPassword('');
    setCity('');
    setAcceptedTerms(false);
  };

  const handleClientSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegistrationPaused) {
      setError(REGISTRATION_PAUSED_MESSAGE);
      return;
    }

    if (!isMobileVerified) {
      setError('Please verify your 10-digit mobile number with OTP before completing registration.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (!city.trim()) {
      setError('Please select or enter your Birth Place / City.');
      return;
    }

    setIsLoading(true);
    const formData = new FormData(e.target);
    const data = {
      name: formData.get('name'),
      gender: formData.get('gender') || 'male',
      fatherName: formData.get('fatherName'),
      motherName: formData.get('motherName'),
      dob: formData.get('dob'),
      dobTime: formData.get('dobTime'),
      country,
      state,
      city: city.trim(),
      dobPlace: `${city.trim()}, ${state}, ${country}`,
      lat: coords?.lat,
      lon: coords?.lon,
      mobile: mobile.trim(),
      username: mobile.trim(),
      password,
      confirmPassword,
      astrologerReferralCode: formData.get('astrologerReferralCode'),
    };

    try {
      await registerClient(data);
    } catch (err) {
      setError(err.message || 'Client registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAstrologerSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegistrationPaused) {
      setError(REGISTRATION_PAUSED_MESSAGE);
      return;
    }

    if (!isMobileVerified) {
      setError('Please verify your 10-digit mobile number with OTP before completing registration.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (!city.trim()) {
      setError('Please select or enter your Office City / Town.');
      return;
    }

    setIsLoading(true);
    const formData = new FormData(e.target);
    const data = {
      type: astroType,
      name: formData.get('name'),
      contactPerson: astroType === 'company' ? formData.get('contactPerson') : undefined,
      mobile: mobile.trim(),
      username: mobile.trim(),
      password,
      confirmPassword,
      country,
      state,
      city: city.trim(),
      address: formData.get('address'),
      specializations: formData.get('specializations'),
      experience: formData.get('experience'),
      languages: formData.get('languages'),
      bio: formData.get('bio'),
      gstNumber: astroType === 'company' ? formData.get('gstNumber') : undefined,
    };

    try {
      await registerAstrologer(data);
    } catch (err) {
      setError(err.message || 'Astrologer registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVendorSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (isRegistrationPaused) {
      setError(REGISTRATION_PAUSED_MESSAGE);
      return;
    }

    if (!isMobileVerified) {
      setError('Please verify your 10-digit mobile number with OTP before completing registration.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    if (!city.trim()) {
      setError('Please select or enter your Store City.');
      return;
    }

    setIsLoading(true);
    const formData = new FormData(e.target);
    const data = {
      shopName: formData.get('shopName'),
      contactPerson: formData.get('contactPerson'),
      mobile: mobile.trim(),
      username: mobile.trim(),
      password,
      confirmPassword,
      country,
      state,
      city: city.trim(),
      address: formData.get('address'),
      pincode: formData.get('pincode'),
      gstNumber: formData.get('gstNumber'),
      category: formData.get('category'),
      upiId: formData.get('upiId'),
    };

    try {
      await registerVendor(data);
    } catch (err) {
      setError(err.message || 'Vendor registration failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto my-4 sm:my-8 space-y-4 sm:space-y-6">
      {/* Brand & Header */}
      <div className="text-center space-y-1.5 flex flex-col items-center">
        <Logo size="md" showTagline={false} />
        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-stone-100 tracking-tight">
          Create Your <span className="text-amber-600 dark:text-amber-400">Astrojit</span> Account
        </h2>
        <p className="text-xs text-slate-500 dark:text-stone-400">
          Mobile Number is your Username (verified via OTP for security)
        </p>
      </div>

      {/* Role Picker */}
      <div className="grid grid-cols-3 gap-1.5 sm:gap-2 bg-slate-100 dark:bg-stone-900 p-1 rounded-2xl border border-slate-200 dark:border-stone-800">
        <button
          onClick={() => handleRoleChange('client')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            selectedRole === 'client'
              ? 'bg-white dark:bg-stone-800 text-slate-950 dark:text-stone-100 shadow-xs border border-slate-300 dark:border-stone-700'
              : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
          }`}
        >
          <User className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Client
        </button>

        <button
          onClick={() => handleRoleChange('astrologer')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            selectedRole === 'astrologer'
              ? 'bg-white dark:bg-stone-800 text-slate-950 dark:text-stone-100 shadow-xs border border-slate-300 dark:border-stone-700'
              : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> Astrologer
        </button>

        <button
          onClick={() => handleRoleChange('vendor')}
          className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            selectedRole === 'vendor'
              ? 'bg-white dark:bg-stone-800 text-slate-950 dark:text-stone-100 shadow-xs border border-slate-300 dark:border-stone-700'
              : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
          }`}
        >
          <Store className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Vendor
        </button>
      </div>

      {/* Form Container */}
      <div className="bg-white dark:bg-[#1A1513] border border-amber-200/80 dark:border-stone-800 rounded-2xl p-4 sm:p-7 shadow-xs">
        {isRegistrationPaused && (
          <div className="mb-4 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 dark:from-amber-950/40 dark:via-stone-900 dark:to-amber-950/40 border border-amber-300 dark:border-amber-700/60 text-amber-950 dark:text-amber-200 text-xs p-3.5 rounded-xl font-bold flex items-start gap-2.5 shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div className="text-[12px] font-black text-[#7A1A22] dark:text-amber-300">
                Astrojit Grand Launch — December 14th
              </div>
              <p className="font-semibold text-amber-900 dark:text-amber-200/90 leading-relaxed">
                {REGISTRATION_PAUSED_MESSAGE}
              </p>
            </div>
          </div>
        )}
        {error && (
          <div className="mb-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400 text-xs p-3 rounded-xl font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. CLIENT REGISTRATION */}
        {selectedRole === 'client' && (
          <form onSubmit={handleClientSubmit} className="space-y-3.5 text-xs">
            <div className="border-b border-slate-100 dark:border-stone-800 pb-2.5 mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                <User className="w-4 h-4 text-amber-600" /> Client Registration & Birth Details
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                Birth details will automatically synthesize your certified One-Page Janma Kundli
              </p>
            </div>

            {/* Full Name */}
            <div>
              <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Full Name *</label>
              <input
                type="text"
                name="name"
                required
                placeholder="Enter Full Name"
                className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500 font-medium"
              />
            </div>

            {/* Parents' Names */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Father's Name</label>
                <input
                  type="text"
                  name="fatherName"
                  placeholder="Enter Father's Name"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Mother's Name</label>
                <input
                  type="text"
                  name="motherName"
                  placeholder="Enter Mother's Name"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Gender, DOB & Birth Time */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Gender *</label>
                <select
                  name="gender"
                  required
                  defaultValue="male"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500 font-medium"
                >
                  <option value="male">Male (ஆண்)</option>
                  <option value="female">Female (பெண்)</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-amber-600" /> Date of Birth (D.O.B) *
                </label>
                <input
                  type="date"
                  name="dob"
                  max={getTodayIsoLocal()}
                  required
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-600" /> Birth Time *
                </label>
                <input
                  type="time"
                  name="dobTime"
                  required
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Location Hierarchy: Country -> State/Province -> Birth Place (City) with 1-letter auto suggestions */}
            <div className="pt-1">
              <LocationHierarchyInput
                labelCity="Birth Place *"
                cityPlaceholder="Type city name (e.g. S, C, M...)"
                country={country}
                setCountry={setCountry}
                state={state}
                setState={setState}
                city={city}
                setCity={setCity}
                onLocationChange={(coordsData) => setCoords(coordsData)}
                theme="amber"
                required={true}
              />
            </div>

            {/* Mobile Number with OTP Verification */}
            <div className="pt-1">
              <OtpMobileInput
                mobile={mobile}
                setMobile={setMobile}
                isVerified={isMobileVerified}
                setIsVerified={setIsMobileVerified}
                role="client"
                theme="amber"
                required={true}
              />
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-amber-600" /> Password *
                </label>
                <input
                  type="password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Set password (min 6 chars)"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500 font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-amber-600" /> Confirm Password *
                  </label>
                  {confirmPassword && (
                    <span
                      className={`text-[10px] font-bold ${
                        password === confirmPassword ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {password === confirmPassword ? '✓ Passwords match' : '✕ Do not match'}
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Re-enter password"
                  className={`w-full bg-slate-50 dark:bg-stone-900/70 border rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none font-medium ${
                    confirmPassword && password !== confirmPassword
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-300 dark:border-stone-600 focus:border-amber-500'
                  }`}
                />
              </div>
            </div>

            {/* Astrologer Referral Code */}
            <div>
              <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                Astrologer Referral Code (Optional)
              </label>
              <input
                type="text"
                name="astrologerReferralCode"
                placeholder="e.g. PANDIT101 or ASTROVEDA"
                className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-amber-500 uppercase font-mono"
              />
            </div>

            <label className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 text-[11px] text-slate-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 shrink-0"
              />
              <span>
                I agree to the{' '}
                <button type="button" onClick={() => setLegalTab('terms')} className="font-bold text-[#7A1A22] dark:text-amber-300 underline cursor-pointer">
                  Terms &amp; Conditions
                </button>{' '}
                and{' '}
                <button type="button" onClick={() => setLegalTab('privacy')} className="font-bold text-[#7A1A22] dark:text-amber-300 underline cursor-pointer">
                  Privacy Policy
                </button>
                . (Generated astrological results are purely based on calculations; AstroJit is not responsible for outcomes.)
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !acceptedTerms}
              className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer text-sm mt-3 disabled:opacity-50"
            >
              {isLoading ? <Sparkles className="w-4 h-4 animate-spin" /> : null}
              Register & Generate My One-Page Horoscope
            </button>
          </form>
        )}

        {/* 2. ASTROLOGER REGISTRATION */}
        {selectedRole === 'astrologer' && (
          <form onSubmit={handleAstrologerSubmit} className="space-y-3.5 text-xs">
            <div className="border-b border-slate-100 dark:border-stone-800 pb-2.5 mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-indigo-600" /> Astrologer Practitioner Registration
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                Register as an Individual Astrologer or Astrological Firm
              </p>
            </div>

            {/* Individual vs Firm Selector */}
            <div className="flex gap-4 p-2 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-200 dark:border-stone-700">
              <label className="flex items-center gap-2 text-slate-800 dark:text-stone-200 font-bold cursor-pointer">
                <input
                  type="radio"
                  name="astroType"
                  value="individual"
                  checked={astroType === 'individual'}
                  onChange={() => setAstroType('individual')}
                  className="accent-indigo-600"
                />
                Individual Astrologer
              </label>
              <label className="flex items-center gap-2 text-slate-800 dark:text-stone-200 font-bold cursor-pointer">
                <input
                  type="radio"
                  name="astroType"
                  value="company"
                  checked={astroType === 'company'}
                  onChange={() => setAstroType('company')}
                  className="accent-indigo-600"
                />
                Astrological Firm / Co.
              </label>
            </div>

            {/* Name and Contact Person */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                  {astroType === 'company' ? 'Firm / Company Name *' : 'Astrologer Full Name *'}
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  placeholder={astroType === 'company' ? 'Enter Firm / Company Name' : 'Enter Astrologer Full Name'}
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>

              {astroType === 'company' ? (
                <div>
                  <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                    Contact Person / Lead Astrologer *
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    required
                    placeholder="Enter Contact Person Name"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              ) : (
                <div>
                  <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Experience</label>
                  <input
                    type="text"
                    name="experience"
                    placeholder="e.g. 15+ Years"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>

            {/* Location Hierarchy: Country -> State/Province -> City/Town with 1-letter auto suggestions */}
            <div className="pt-1">
              <LocationHierarchyInput
                labelCity="City / Town *"
                cityPlaceholder="Type city name (e.g. S, C, M...)"
                country={country}
                setCountry={setCountry}
                state={state}
                setState={setState}
                city={city}
                setCity={setCity}
                theme="indigo"
                required={true}
              />
            </div>

            {/* Street / Office Address */}
            <div>
              <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Office / Temple Street Address *</label>
              <input
                type="text"
                name="address"
                required
                placeholder="Street address, building, landmark..."
                className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Specializations & Languages */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Specializations</label>
                <input
                  type="text"
                  name="specializations"
                  placeholder="e.g. Vedic, Kundli, Vastu, KP"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Languages</label>
                <input
                  type="text"
                  name="languages"
                  placeholder="e.g. Tamil, English, Hindi"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {astroType === 'company' && (
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Registration / GSTIN Number</label>
                <input
                  type="text"
                  name="gstNumber"
                  placeholder="e.g. 29ABCDE1234F1Z5"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            )}

            <div>
              <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Professional Bio</label>
              <textarea
                name="bio"
                rows={2}
                placeholder="Summary of experience, lineage or astrological certifications..."
                className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
              ></textarea>
            </div>

            {/* Mobile Number with OTP Verification */}
            <div className="pt-1">
              <OtpMobileInput
                mobile={mobile}
                setMobile={setMobile}
                isVerified={isMobileVerified}
                setIsVerified={setIsMobileVerified}
                role="astrologer"
                theme="indigo"
                required={true}
              />
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-indigo-600" /> Password *
                </label>
                <input
                  type="password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Set password (min 6 chars)"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" /> Confirm Password *
                  </label>
                  {confirmPassword && (
                    <span
                      className={`text-[10px] font-bold ${
                        password === confirmPassword ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {password === confirmPassword ? '✓ Passwords match' : '✕ Do not match'}
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Re-enter password"
                  className={`w-full bg-slate-50 dark:bg-stone-900/70 border rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none font-medium ${
                    confirmPassword && password !== confirmPassword
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-300 dark:border-stone-600 focus:border-indigo-500'
                  }`}
                />
              </div>
            </div>

            <label className="flex items-start gap-2 p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/50 text-[11px] text-slate-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 shrink-0"
              />
              <span>
                I agree to the{' '}
                <button type="button" onClick={() => setLegalTab('terms')} className="font-bold text-indigo-700 dark:text-indigo-300 underline cursor-pointer">
                  Terms &amp; Conditions
                </button>{' '}
                and{' '}
                <button type="button" onClick={() => setLegalTab('privacy')} className="font-bold text-indigo-700 dark:text-indigo-300 underline cursor-pointer">
                  Privacy Policy
                </button>
                . (Generated astrological results are purely based on calculations; AstroJit is not responsible for generated predictions.)
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !acceptedTerms}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer text-sm mt-3 disabled:opacity-50"
            >
              {isLoading ? <Sparkles className="w-4 h-4 animate-spin" /> : null}
              Register Astrologer & Get Referral Code
            </button>
          </form>
        )}

        {/* 3. VENDOR REGISTRATION */}
        {selectedRole === 'vendor' && (
          <form onSubmit={handleVendorSubmit} className="space-y-3.5 text-xs">
            <div className="border-b border-slate-100 dark:border-stone-800 pb-2.5 mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                <Store className="w-4 h-4 text-emerald-600" /> Merchant & Vendor Partner Registration
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400">
                Supply puja samagri, energized gemstones, rudraksha, and sacred ritual services
              </p>
            </div>

            {/* Shop Name & Contact Person */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Shop / Business Name *</label>
                <input
                  type="text"
                  name="shopName"
                  required
                  placeholder="Enter Shop / Business Name"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Proprietor / Contact Person *</label>
                <input
                  type="text"
                  name="contactPerson"
                  required
                  placeholder="Enter Proprietor / Contact Person Name"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Category, GST, UPI */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Category</label>
                <select
                  name="category"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                >
                  <option value="Puja Samagri & Kits">Puja Samagri & Kits</option>
                  <option value="Rudraksha & Gemstones">Rudraksha & Gemstones</option>
                  <option value="Pooja & Homam Services">Pooja & Homam Services</option>
                  <option value="Yantras & Brass Idols">Yantras & Brass Idols</option>
                </select>
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">GSTIN / MSME</label>
                <input
                  type="text"
                  name="gstNumber"
                  placeholder="GST or MSME ID"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">UPI ID</label>
                <input
                  type="text"
                  name="upiId"
                  placeholder="yourname@upi"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Location Hierarchy: Country -> State/Province -> City with 1-letter auto suggestions */}
            <div className="pt-1">
              <LocationHierarchyInput
                labelCity="City *"
                cityPlaceholder="Type city name (e.g. S, C, M...)"
                country={country}
                setCountry={setCountry}
                state={state}
                setState={setState}
                city={city}
                setCity={setCity}
                theme="emerald"
                required={true}
              />
            </div>

            {/* Shop Address & Pincode */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Shop Street Address *</label>
                <input
                  type="text"
                  name="address"
                  required
                  placeholder="Shop number, market, street, landmark..."
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">Pincode</label>
                <input
                  type="text"
                  name="pincode"
                  placeholder="e.g. 636001"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500 font-mono"
                />
              </div>
            </div>

            {/* Mobile Number with OTP Verification */}
            <div className="pt-1">
              <OtpMobileInput
                mobile={mobile}
                setMobile={setMobile}
                isVerified={isMobileVerified}
                setIsVerified={setIsMobileVerified}
                role="vendor"
                theme="emerald"
                required={true}
              />
            </div>

            {/* Password & Confirm Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" /> Password *
                </label>
                <input
                  type="password"
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Set password (min 6 chars)"
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-emerald-500 font-medium"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-emerald-600" /> Confirm Password *
                  </label>
                  {confirmPassword && (
                    <span
                      className={`text-[10px] font-bold ${
                        password === confirmPassword ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {password === confirmPassword ? '✓ Passwords match' : '✕ Do not match'}
                    </span>
                  )}
                </div>
                <input
                  type="password"
                  name="confirmPassword"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                  placeholder="Re-enter password"
                  className={`w-full bg-slate-50 dark:bg-stone-900/70 border rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none font-medium ${
                    confirmPassword && password !== confirmPassword
                      ? 'border-rose-400 focus:border-rose-500'
                      : 'border-slate-300 dark:border-stone-600 focus:border-emerald-500'
                  }`}
                />
              </div>
            </div>

            <label className="flex items-start gap-2 p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 text-[11px] text-slate-700 dark:text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 shrink-0"
              />
              <span>
                I agree to the{' '}
                <button type="button" onClick={() => setLegalTab('terms')} className="font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer">
                  Terms &amp; Conditions
                </button>{' '}
                and{' '}
                <button type="button" onClick={() => setLegalTab('privacy')} className="font-bold text-emerald-700 dark:text-emerald-300 underline cursor-pointer">
                  Privacy Policy
                </button>
                . (All products, quality, delivery, refunds, and service issues are 100% the Vendor&apos;s sole responsibility; AstroJit is not responsible.)
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !acceptedTerms}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 cursor-pointer text-sm mt-3 disabled:opacity-50"
            >
              {isLoading ? <Sparkles className="w-4 h-4 animate-spin" /> : null}
              Register Vendor & Start Listing
            </button>
          </form>
        )}

        {/* Back to Login link */}
        <div className="mt-4 text-center text-xs text-slate-500 dark:text-stone-400">
          Already registered?{' '}
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-amber-700 dark:text-amber-400 hover:underline font-bold cursor-pointer"
          >
            Sign in with mobile number →
          </button>
        </div>
      </div>

      {legalTab && <LegalPolicyModal initialTab={legalTab} roleScope={selectedRole} onClose={() => setLegalTab(null)} />}
    </div>
  );
}
