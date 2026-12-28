import React, { useState, useEffect } from 'react';
import {
  X, Check, Sparkles, User, Heart, Briefcase, GraduationCap,
  Users, MapPin, Phone, ShieldCheck, Camera, AlertCircle, Save
} from 'lucide-react';
import { useLang } from '../i18n';
import { API } from '../api';
import { getTodayIsoLocal, isFutureDob } from '../utils/dateUtils';
import {
  NAKSHATRA_MAP,
  RASI_MAP,
  formatNakshatra,
  formatRasi,
  formatDosha,
  formatMaritalStatus
} from '../matrimonyLocalization';
import { NAK_TO_RASIS } from '../utils/nakshatraRasiMap';
import GlobalCitySearchInput from './GlobalCitySearchInput';
import LocationHierarchyInput from './LocationHierarchyInput';
import { SelectOrOther, MultiSelectChips } from './MatrimonySelectControls';
import {
  HEIGHT_OPTIONS,
  WEIGHT_OPTIONS,
  AGE_OPTIONS,
  SIBLING_COUNT_OPTIONS,
  BLOOD_GROUP_OPTIONS,
  MOTHER_TONGUE_OPTIONS,
  CASTE_GROUPS,
  SUB_CASTE_BY_CASTE,
  GENERIC_SUB_CASTE_OPTIONS,
  GOTRA_OPTIONS,
  KULAM_OPTIONS,
  KULADEIVAM_OPTIONS,
  QUALIFICATION_GROUPS,
  DEGREE_SPECIALIZATION_OPTIONS,
  OCCUPATION_GROUPS,
  ANNUAL_INCOME_OPTIONS,
  PARENT_OCCUPATION_OPTIONS,
  PARTNER_CASTE_PREF_OPTIONS,
  PARTNER_EDUCATION_PREF_OPTIONS,
  PARTNER_STATE_CITY_OPTIONS,
} from '../utils/matrimonyOptions';
import { getMatrimonyPhoto, handleMatrimonyPhotoError, isValidMatrimonyPhotoSrc } from '../utils/matrimonyPhoto';

const NAKSHATRA_KEYS = Object.keys(NAKSHATRA_MAP);
const CANONICAL_RASIS = [
  'Mesha (Aries)', 'Vrishabha (Taurus)', 'Mithuna (Gemini)', 'Karkata (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchika (Scorpio)',
  'Dhanus (Sagittarius)', 'Makara (Capricorn)', 'Kumbha (Aquarius)', 'Meena (Pisces)'
];
const RASI_ALIAS_TO_IDX = {
  mesha: 0, aries: 0, vrishabha: 1, rishabham: 1, taurus: 1, mithuna: 2, gemini: 2,
  karkata: 3, cancer: 3, simha: 4, leo: 4, kanya: 5, virgo: 5, tula: 6, thula: 6, libra: 6,
  vrishchika: 7, scorpio: 7, dhanus: 8, sagittarius: 8, makara: 9, capricorn: 9,
  kumbha: 10, aquarius: 10, meena: 11, pisces: 11
};
const resolveRasiIdx = (raw) => {
  if (!raw) return -1;
  const exact = CANONICAL_RASIS.indexOf(raw);
  if (exact >= 0) return exact;
  const low = String(raw).toLowerCase();
  for (const [key, idx] of Object.entries(RASI_ALIAS_TO_IDX)) {
    if (low.includes(key)) return idx;
  }
  return -1;
};

const AVATAR_PRESETS = [
  { label: 'Groom 1', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80', gender: 'Groom' },
  { label: 'Groom 2', url: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=600&auto=format&fit=crop&q=80', gender: 'Groom' },
  { label: 'Groom 3', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600&auto=format&fit=crop&q=80', gender: 'Groom' },
  { label: 'Bride 1', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600&auto=format&fit=crop&q=80', gender: 'Bride' },
  { label: 'Bride 2', url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=600&auto=format&fit=crop&q=80', gender: 'Bride' },
  { label: 'Bride 3', url: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=600&auto=format&fit=crop&q=80', gender: 'Bride' },
];

const HEIGHT_LIST = HEIGHT_OPTIONS;
const normalizeHeightVal = (raw, fallback = '') => {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (HEIGHT_LIST.includes(s)) return s;
  const byPrefix = HEIGHT_LIST.find((h) => h.startsWith(s));
  return byPrefix || fallback;
};

export default function MatrimonyProfileEditModal({ profile, isOpen, onClose, onSaveSuccess }) {
  const { lang } = useLang();

  const tr = (en, ta, kn, hi) => {
    if (lang === 'ta') return ta || en;
    if (lang === 'kn') return kn || en;
    if (lang === 'hi') return hi || en;
    return en;
  };

  const [activeTab, setActiveTab] = useState('basic'); // 'basic', 'horoscope', 'career', 'family', 'contact', 'partner'
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const buildInitialForm = (p = {}) => {
    const rawProfVis = String(p.profileVisibility || p.account?.profileVisibility || 'Public').toLowerCase();
    const resolvedProfVis = rawProfVis === 'private' || rawProfVis.includes('request') || rawProfVis === 'hidden'
      ? 'Private'
      : 'Public';
    const rawContactPriv = String(p.contactPrivacy || p.contactVisibility || p.contact?.visibility || '').toLowerCase();
    const resolvedContactPriv = rawContactPriv === 'public'
      ? 'public'
      : (rawContactPriv ? 'private' : (resolvedProfVis === 'Private' ? 'private' : 'public'));
    const rawPhotoPriv = String(p.photoPrivacy || 'public').toLowerCase();
    const resolvedPhotoPriv = rawPhotoPriv === 'private' || rawPhotoPriv.includes('blur') || rawPhotoPriv.includes('accepted')
      ? 'private'
      : 'public';

    return {
      name: p.name || '',
      profileType: p.profileType || (p.gender === 'female' ? 'Bride' : 'Groom'),
      gender: p.gender || (p.profileType === 'Bride' ? 'female' : 'male'),
      profileCreatedBy: p.profileCreatedBy || 'Self',
      dob: p.dob || '',
      height: p.height || '',
      weight: p.weight || '',
      maritalStatus: p.maritalStatus || 'Never Married',
      motherTongue: p.motherTongue || '',
      physicalStatus: p.physicalStatus || 'Normal',
      bloodGroup: p.bloodGroup || '',
      aboutMe: p.aboutMe || '',
      photoUrl: [p.primaryPhotoUrl, p.photoUrl, p.primaryPhoto].find(isValidMatrimonyPhotoSrc) || '',

      // Horoscope
      starNakshatra: p.nakshatra || p.starNakshatra || '',
      rasiMoonSign: p.rasi || p.rasiMoonSign || '',
      lagnamAscendant: p.lagna || p.lagnamAscendant || '',
      padam: p.pada || p.padam || '',
      manglikDosha: p.manglikStatus || p.manglikDosha || 'No Dosha',
      birthTime: p.dobTime || p.birthTime || '',
      birthPlace: p.dobPlace || p.birthPlace || p.pob || '',
      birthState: p.birthState || p.state || '',
      birthCountry: p.birthCountry || p.country || '',
      lat: Number.isFinite(Number(p.lat ?? p.latitude)) ? Number(p.lat ?? p.latitude) : '',
      lon: Number.isFinite(Number(p.lon ?? p.longitude)) ? Number(p.lon ?? p.longitude) : '',
      utcOffset: Number.isFinite(Number(p.utcOffset)) ? Number(p.utcOffset) : 5.5,
      coordLocked: Boolean(Number.isFinite(Number(p.lat ?? p.latitude)) && Number.isFinite(Number(p.lon ?? p.longitude))),
      gotra: p.gotra || '',
      kulam: p.kulam || '',
      kuladeivam: p.kuladeivam || '',
      caste: p.caste || '',
      subCaste: p.subCaste || '',
      religion: p.religion || 'Hindu',

      // Education & Career
      highestEducation: p.highestEducation || '',
      degree: p.degree || '',
      college: p.college || '',
      occupation: p.occupation || '',
      company: p.company || p.companyName || '',
      annualIncome: p.annualIncome || '',
      workLocation: p.workLocation || p.city || '',

      // Family
      fatherName: p.fatherName || '',
      fatherOccupation: p.fatherOccupation || '',
      motherName: p.motherName || '',
      motherOccupation: p.motherOccupation || '',
      brothersCount: p.brothersCount !== undefined ? p.brothersCount : 0,
      sistersCount: p.sistersCount !== undefined ? p.sistersCount : 0,
      familyType: p.familyType || 'Nuclear',
      familyStatus: p.familyStatus || 'Middle Class',
      familyValues: p.familyValues || 'Traditional',
      nativePlace: p.nativePlace || '',
      familyDescription: p.familyDescription || '',

      // Location, Contact & Privacy (Unified Public / Private)
      country: p.country || 'India',
      city: p.city || '',
      state: p.state || '',
      currentResidence: p.currentResidence || '',
      mobile: p.contact?.mobile || p.mobile || '',
      whatsapp: p.contact?.whatsapp || p.whatsappNumber || p.mobile || '',
      email: p.contact?.email || p.email || '',
      profileVisibility: resolvedProfVis,
      contactPrivacy: resolvedContactPriv,
      photoPrivacy: resolvedPhotoPriv,
      visibility: resolvedProfVis,

      // Partner Expectations (Full Categorized Suite)
      partnerAgeMin: p.partnerPreferences?.minAge || p.partnerAgeMin || 21,
      partnerAgeMax: p.partnerPreferences?.maxAge || p.partnerAgeMax || 35,
      partnerHeightMin: normalizeHeightVal(p.partnerPreferences?.minHeight || p.partnerHeightMin, "5'0\" (152 cm)"),
      partnerHeightMax: normalizeHeightVal(p.partnerPreferences?.maxHeight || p.partnerHeightMax, "6'0\" (183 cm)"),
      partnerMaritalStatus: p.partnerPreferences?.maritalStatus || p.partnerMaritalStatus || 'Never Married',
      partnerPhysicalStatus: p.partnerPreferences?.physicalStatus || p.partnerPhysicalStatus || 'Normal',
      partnerBodyType: p.partnerPreferences?.bodyType || p.partnerBodyType || "Doesn't Matter",
      partnerReligion: p.partnerPreferences?.religion || p.partnerReligion || 'Hindu',
      partnerCaste: p.partnerPreferences?.caste || p.partnerCaste || '',
      partnerSubCaste: p.partnerPreferences?.subCaste || p.partnerSubCaste || '',
      partnerGothramPreference: p.partnerPreferences?.gothramPreference || p.partnerGothramPreference || 'Exclude Same Gothram',
      partnerMotherTongue: p.partnerPreferences?.motherTongue || p.partnerMotherTongue || '',
      partnerEducation: p.partnerPreferences?.education || p.partnerEducation || '',
      partnerEmploymentType: p.partnerPreferences?.employmentType || p.partnerEmploymentType || "Doesn't Matter",
      partnerOccupation: p.partnerPreferences?.occupation || p.partnerOccupation || '',
      partnerIncome: p.partnerPreferences?.income || p.partnerIncome || 'Any / Open',
      partnerLocationCountry: p.partnerPreferences?.country || p.partnerLocationCountry || 'India',
      partnerLocationStateCity: p.partnerPreferences?.stateCity || p.partnerLocationStateCity || '',
      partnerRelocationPreference: p.partnerPreferences?.relocation || p.partnerRelocationPreference || 'Open to Relocate',
      partnerDiet: p.partnerPreferences?.diet || p.partnerDiet || "Doesn't Matter",
      partnerSmoking: p.partnerPreferences?.smoking || p.partnerSmoking || 'Strictly Non-Smoker',
      partnerDrinking: p.partnerPreferences?.drinking || p.partnerDrinking || 'Strictly Non-Drinker',
      partnerFamilyType: p.partnerPreferences?.familyType || p.partnerFamilyType || "Doesn't Matter",
      partnerFamilyValues: p.partnerPreferences?.familyValues || p.partnerFamilyValues || "Doesn't Matter",
      partnerHoroscopeMatch: p.partnerPreferences?.horoscopeMatch || p.partnerHoroscopeMatch || 'Must Match',
      partnerMinPorutham: p.partnerPreferences?.minPorutham || p.partnerMinPorutham || 'Min 7/10 Poruthams',
      partnerDoshaPreference: p.partnerPreferences?.doshaPreference || p.partnerDoshaPreference || 'No Dosha / Matching Dosha',
      partnerRahuKetuPreference: p.partnerPreferences?.rahuKetuPreference || p.partnerRahuKetuPreference || 'No Dosha / Matching Dosha',
      partnerPreferredStars: p.partnerPreferences?.preferredStars || p.partnerPreferredStars || '',
      specialExpectations: p.partnerPreferences?.specialExpectations || p.partnerExpectations || '',
    };
  };

  // Form State initialized & kept in sync when profile changes or modal re-opens
  const [formData, setFormData] = useState(() => buildInitialForm(profile || {}));

  useEffect(() => {
    if (isOpen && profile) {
      setFormData(buildInitialForm(profile));
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!formData.name.trim()) {
      setErrorMsg(tr('Please enter full name', 'முழுப் பெயரை உள்ளிடவும்', 'ಹೆಸರನ್ನು ನಮೂದಿಸಿ', 'कृपया नाम दर्ज करें'));
      return;
    }

    try {
      setSaving(true);
      const targetId = profile.id || profile.matrimonyId;
      if (!targetId) {
        setErrorMsg(tr('Profile ID is missing.', 'சுயவிவர எண் இல்லை.'));
        setSaving(false);
        return;
      }

      // Prepare payload maintaining consistency across all photo, privacy & astro aliases
      const syncedPhoto = isValidMatrimonyPhotoSrc(formData.photoUrl) ? formData.photoUrl.trim() : '';
      const nextProfVis = formData.profileVisibility === 'Private' ? 'Private' : 'Public';
      const nextContactPriv = formData.contactPrivacy === 'public' ? 'public' : 'private';
      const nextContactVisLabel = nextContactPriv === 'public' ? 'Public' : 'Private';
      const nextPhotoPriv = formData.photoPrivacy === 'private' ? 'private' : 'public';

      const payload = {
        ...formData,
        photoUrl: syncedPhoto,
        primaryPhotoUrl: syncedPhoto,
        primaryPhoto: syncedPhoto,
        whatsappNumber: formData.whatsapp,
        profileVisibility: nextProfVis,
        contactPrivacy: nextContactPriv,
        contactVisibility: nextContactVisLabel,
        photoPrivacy: nextPhotoPriv,
        dobTime: formData.birthTime,
        dobPlace: formData.birthPlace,
        pob: formData.birthPlace,
        nakshatra: formData.starNakshatra,
        rasi: formData.rasiMoonSign,
        lagna: formData.lagnamAscendant,
        pada: formData.padam,
        manglikStatus: formData.manglikDosha,
        companyName: formData.company,
        contact: {
          mobile: formData.mobile,
          whatsapp: formData.whatsapp,
          email: formData.email,
          visibility: nextContactVisLabel,
        },
        partnerExpectations: formData.specialExpectations,
        partnerPreferences: {
          ...(profile.partnerPreferences || {}),
          minAge: Number(formData.partnerAgeMin),
          maxAge: Number(formData.partnerAgeMax),
          minHeight: formData.partnerHeightMin,
          maxHeight: formData.partnerHeightMax,
          maritalStatus: formData.partnerMaritalStatus,
          physicalStatus: formData.partnerPhysicalStatus,
          bodyType: formData.partnerBodyType,
          religion: formData.partnerReligion,
          caste: formData.partnerCaste,
          subCaste: formData.partnerSubCaste,
          gothramPreference: formData.partnerGothramPreference,
          motherTongue: formData.partnerMotherTongue,
          education: formData.partnerEducation,
          employmentType: formData.partnerEmploymentType,
          occupation: formData.partnerOccupation,
          income: formData.partnerIncome,
          country: formData.partnerLocationCountry,
          stateCity: formData.partnerLocationStateCity,
          relocation: formData.partnerRelocationPreference,
          diet: formData.partnerDiet,
          smoking: formData.partnerSmoking,
          drinking: formData.partnerDrinking,
          familyType: formData.partnerFamilyType,
          familyValues: formData.partnerFamilyValues,
          horoscopeMatch: formData.partnerHoroscopeMatch,
          minPorutham: formData.partnerMinPorutham,
          doshaPreference: formData.partnerDoshaPreference,
          rahuKetuPreference: formData.partnerRahuKetuPreference,
          preferredStars: formData.partnerPreferredStars,
          specialExpectations: formData.specialExpectations,
        },
        account: {
          ...(profile.account || {}),
          profileVisibility: nextProfVis,
        }
      };

      const res = await API.updateMatrimonyProfile(targetId, payload);
      if (res && res.profile) {
        onSaveSuccess(res.profile);
      } else {
        onSaveSuccess({ ...profile, ...payload });
      }
      window.dispatchEvent(new Event('astrojit-matrimony-updated'));
      onClose();
    } catch (err) {
      console.error('Failed to update matrimony profile:', err);
      setErrorMsg(err.message || tr('Failed to save changes. Please try again.', 'சேமிப்பதில் பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.', 'ದೋಷ ಸಂಭವಿಸಿದೆ.', 'त्रुटि हुई।'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Top Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-stone-800 flex items-center justify-between bg-gradient-to-r from-rose-50 via-pink-50 to-amber-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-rose-600 via-pink-600 to-amber-500 flex items-center justify-center text-white shadow-md shadow-rose-500/20">
              <User className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100">
                  {tr('Edit Matrimony Profile', 'சுயவிவரத்தைத் திருத்து', 'ಪ್ರೊಫೈಲ್ ಸಂಪಾದಿಸಿ', 'प्रोफाइल संपादित करें')}
                </h3>
                <span className="text-[10px] font-bold bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300 px-2 py-0.5 rounded-full font-mono">
                  {profile?.id || profile?.matrimonyId || '—'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                {tr('Update personal, horoscope, family, and partner preference details', 'தனிப்பட்ட, ஜாதக, குடும்ப மற்றும் எதிர்பார்ப்பு விவரங்களை மாற்றவும்', 'ವೈಯಕ್ತಿಕ ಹಾಗೂ ಜಾತಕ ವಿವರಗಳನ್ನು ನವೀಕರಿಸಿ', 'व्यक्तिगत एवं कुंडली विवरण अद्यतन करें')}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-white rounded-full transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 px-4 pt-3 bg-slate-50 dark:bg-stone-900/70 border-b border-slate-200 dark:border-stone-700 overflow-x-auto text-xs font-bold scrollbar-none">
          {[
            { id: 'basic', label: tr('Basic & Photo', 'அடிப்படை & படம்', 'ಮೂಲ & ಫೋಟೋ', 'मूल एवं फोटो'), icon: User },
            { id: 'horoscope', label: tr('Horoscope & Vedic', 'ஜாதக விவரம்', 'ಜಾತಕ ವಿವರ', 'कुंडली विवरण'), icon: Sparkles },
            { id: 'career', label: tr('Education & Career', 'கல்வி & தொழில்', 'ಶಿಕ್ಷಣ & ವೃತ್ತಿ', 'शिक्षा एवं व्यवसाय'), icon: GraduationCap },
            { id: 'family', label: tr('Family Background', 'குடும்ப விவரம்', 'ಕುಟುಂಬ ವಿವರ', 'परिवार विवरण'), icon: Users },
            { id: 'contact', label: tr('Location & Contact', 'இருப்பிடம் & தொடர்பு', 'ಸ್ಥಳ & ಸಂಪರ್ಕ', 'स्थान एवं संपर्क'), icon: MapPin },
            { id: 'partner', label: tr('Partner Expectations', 'எதிர்பார்ப்புகள்', 'ನಿರೀಕ್ಷೆಗಳು', 'जीवनसाथी अपेक्षाएं'), icon: Heart },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-t-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                  isActive
                    ? 'bg-white dark:bg-[#1E1815] text-rose-700 dark:text-rose-400 border-t-2 border-rose-600 shadow-2xs font-black'
                    : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100 hover:bg-slate-100 dark:hover:bg-stone-800'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-rose-600' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Scrollable Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-xl text-rose-800 dark:text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* TAB 1: BASIC & PHOTO */}
          {activeTab === 'basic' && (
            <div className="space-y-5">
              {/* Profile Photo & Quick Presets */}
              <div className="p-4 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-2xl space-y-3">
                <label className="block text-xs font-bold text-slate-800 dark:text-stone-200">
                  {tr('Profile Photograph', 'சுயவிவரப் புகைப்படம்', 'ಪ್ರೊಫೈಲ್ ಭಾವಚಿತ್ರ', 'प्रोफाइल फोटो')}
                </label>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className="relative w-20 h-24 sm:w-24 sm:h-28 rounded-2xl overflow-hidden shrink-0 border-2 border-rose-400 shadow-md">
                    <img
                      src={getMatrimonyPhoto({ ...profile, primaryPhotoUrl: formData.photoUrl, photoUrl: formData.photoUrl })}
                      onError={handleMatrimonyPhotoError(profile)}
                      alt={formData.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <div className="flex-1 space-y-2 w-full">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white text-xs font-bold cursor-pointer shadow-xs transition">
                        <Camera className="w-3.5 h-3.5" />
                        <span>{tr('Upload / Change Photo', 'புகைப்படம் பதிவேற்று / மாற்று', 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ', 'फोटो अपलोड / बदलें')}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              const img = new Image();
                              img.onload = () => {
                                const maxDim = 640;
                                let w = img.width;
                                let h = img.height;
                                if (w > maxDim || h > maxDim) {
                                  const ratio = Math.min(maxDim / w, maxDim / h);
                                  w = Math.round(w * ratio);
                                  h = Math.round(h * ratio);
                                }
                                const canvas = document.createElement('canvas');
                                canvas.width = w;
                                canvas.height = h;
                                const ctx = canvas.getContext('2d');
                                ctx.drawImage(img, 0, 0, w, h);
                                handleChange('photoUrl', canvas.toDataURL('image/jpeg', 0.82));
                              };
                              img.src = reader.result;
                            };
                            reader.readAsDataURL(file);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {formData.photoUrl && (
                        <button
                          type="button"
                          onClick={() => handleChange('photoUrl', '')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-rose-50 text-slate-600 dark:text-stone-300 text-xs font-bold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>{tr('Remove', 'நீக்கு')}</span>
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formData.photoUrl.startsWith('data:image/') ? '' : formData.photoUrl}
                      onChange={(e) => handleChange('photoUrl', e.target.value)}
                      placeholder={formData.photoUrl.startsWith('data:image/')
                        ? tr('Uploaded photo ready (or paste image URL to replace)', 'பதிவேற்றிய புகைப்படம் தயார் (அல்லது URL ஒட்டவும்)')
                        : 'https://... (optional image URL)'}
                      className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:outline-hidden focus:ring-2 focus:ring-rose-400"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-stone-400 font-medium">
                        {tr('Quick Avatars:', 'மாதிரி படங்கள்:', 'ಮಾದರಿ ಚಿತ್ರಗಳು:', 'नमूना फोटो:')}
                      </span>
                      {AVATAR_PRESETS.map((av, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleChange('photoUrl', av.url)}
                          className="w-7 h-7 rounded-full overflow-hidden border border-slate-300 dark:border-stone-600 hover:scale-110 transition-transform cursor-pointer"
                          title={av.label}
                        >
                          <img src={av.url} alt={av.label} className="w-full h-full object-cover object-top" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Basic Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Full Name*', 'முழுப் பெயர்*', 'ಪೂರ್ಣ ಹೆಸರು*', 'पूरा नाम*')}
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Profile Type*', 'வரன் வகை*', 'ವರನ್ ವಿಧ*', 'वर-वधू प्रकार*')}
                  </label>
                  <select
                    value={formData.profileType}
                    onChange={(e) => handleChange('profileType', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="Groom">{tr('Groom', 'மணமகன்', 'ವರ', 'वर')}</option>
                    <option value="Bride">{tr('Bride', 'மணமகள்', 'ವಧು', 'वधू')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Date of Birth*', 'பிறந்த தேதி*', 'ಹುಟ್ಟಿದ ದಿನಾಂಕ*', 'जन्म तिथि*')}
                  </label>
                  <input
                    type="date"
                    max={getTodayIsoLocal()}
                    value={formData.dob}
                    onChange={(e) => {
                      if (isFutureDob(e.target.value)) return;
                      handleChange('dob', e.target.value);
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Height*', 'உயரம்*', 'ಎತ್ತರ*', 'ऊंचाई*')}
                  </label>
                  <select
                    value={formData.height}
                    onChange={(e) => handleChange('height', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    {HEIGHT_LIST.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Weight', 'எடை', 'ತೂಕ', 'वजन')}
                  </label>
                  <SelectOrOther
                    value={formData.weight}
                    onChange={(val) => handleChange('weight', val)}
                    options={WEIGHT_OPTIONS}
                    lang={lang}
                    placeholder={tr('Select Weight', 'எடையைத் தேர்ந்தெடுக்கவும்', 'ತೂಕ ಆಯ್ಕೆಮಾಡಿ', 'वजन चुनें')}
                    otherPlaceholder="e.g. 76 kg"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Marital Status*', 'திருமண நிலை*', 'ವೈವಾಹಿಕ ಸ್ಥಿತಿ*', 'वैवाहिक स्थिति*')}
                  </label>
                  <select
                    value={formData.maritalStatus}
                    onChange={(e) => handleChange('maritalStatus', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="Never Married">{formatMaritalStatus('Never Married', lang)}</option>
                    <option value="Divorced">{formatMaritalStatus('Divorced', lang)}</option>
                    <option value="Widowed">{formatMaritalStatus('Widowed', lang)}</option>
                    <option value="Awaiting Divorce">{formatMaritalStatus('Awaiting Divorce', lang)}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Mother Tongue', 'தாய்மொழி', 'ತಾಯ್ನುಡಿ', 'मातृभाषा')}
                  </label>
                  <SelectOrOther
                    value={formData.motherTongue}
                    onChange={(val) => handleChange('motherTongue', val)}
                    options={MOTHER_TONGUE_OPTIONS}
                    lang={lang}
                    placeholder={tr('Select Mother Tongue', 'தாய்மொழியைத் தேர்ந்தெடுக்கவும்', 'ಮಾತೃಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ', 'मातृभाषा चुनें')}
                    otherPlaceholder={tr('Specify mother tongue', 'தாய்மொழியை எழுதுக')}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Physical Status', 'உடல் நிலை', 'ದೈಹಿಕ ಸ್ಥಿತಿ', 'शारीरिक स्थिति')}
                  </label>
                  <select
                    value={formData.physicalStatus}
                    onChange={(e) => handleChange('physicalStatus', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="Normal">{tr('Normal', 'இயல்பானது', 'ಸಾಮಾನ್ಯ', 'सामान्य')}</option>
                    <option value="Differently Abled">{tr('Differently Abled', 'மாற்றுத்திறனாளி', 'ವಿಶೇಷ ಚೇತನ', 'दिव्यांग')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Blood Group', 'இரத்த வகை', 'ರಕ್ತದ ಗುಂಪು', 'रक्त समूह')}
                  </label>
                  <SelectOrOther
                    value={formData.bloodGroup}
                    onChange={(val) => handleChange('bloodGroup', val)}
                    options={BLOOD_GROUP_OPTIONS}
                    lang={lang}
                    allowOther={false}
                    placeholder={tr('Select Blood Group', 'இரத்த வகையைத் தேர்ந்தெடுக்கவும்', 'ರಕ್ತದ ಗುಂಪು', 'रक्त समूह चुनें')}
                  />
                </div>
              </div>

              {/* About Me */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Profile Description / About Me', 'சுயவிவர விளக்கம் / என்னைப் பற்றி', 'ನನ್ನ ಬಗ್ಗೆ ವಿವರಣೆ', 'प्रोफाइल विवरण')}
                </label>
                <textarea
                  rows={3}
                  value={formData.aboutMe}
                  onChange={(e) => handleChange('aboutMe', e.target.value)}
                  className="w-full p-3 text-xs border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  placeholder={tr('Write a brief description about your personality, lifestyle, values...', 'உங்கள் பண்புகள், வாழ்க்கை முறை, ஆன்மீக மதிப்பீடுகளைப் பற்றி குறிப்பிடவும்...', 'ವಿವರಣೆ ಬರೆಯಿರಿ...', 'संक्षिप्त विवरण लिखें...')}
                />
              </div>
            </div>
          )}

          {/* TAB 2: HOROSCOPE & VEDIC */}
          {activeTab === 'horoscope' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl flex items-center gap-2 text-xs text-amber-900 dark:text-amber-300 font-semibold">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{tr('Thirukanitha Vedic Panchangam Alignment - Essential for 10 Poruthams Matching', 'திருக்கணிதப் பஞ்சாங்க ஆய்வு - 10 திருமணப் பொருத்தங்களுக்கு இன்றியமையாதது', 'ತಿರುಕಣಿತ ವೈದಿಕ ಹೊಂದಾಣಿಕೆ ವಿವರ', 'थिरुकणिता वैदिक पंचांग विवरण')}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Star / Nakshatra*', 'நட்சத்திரம்*', 'ನಕ್ಷತ್ರ*', 'नक्षत्र*')}
                  </label>
                  <select
                    value={formData.starNakshatra}
                    onChange={(e) => {
                      const val = e.target.value;
                      const nIdx = NAKSHATRA_KEYS.indexOf(val);
                      const validRasiIdxs = nIdx >= 0 ? (NAK_TO_RASIS[nIdx] || []) : [];
                      const curRasiIdx = resolveRasiIdx(formData.rasiMoonSign);
                      let nextRasi = formData.rasiMoonSign;
                      if (validRasiIdxs.length === 1) {
                        nextRasi = CANONICAL_RASIS[validRasiIdxs[0]];
                      } else if (validRasiIdxs.length > 1 && !validRasiIdxs.includes(curRasiIdx)) {
                        nextRasi = CANONICAL_RASIS[validRasiIdxs[0]];
                      }
                      setFormData(prev => ({ ...prev, starNakshatra: val, rasiMoonSign: nextRasi }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-rose-700 dark:text-rose-400 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="">-- {tr('Select', 'தேர்வு செய்க', 'ಆಯ್ಕೆಮಾಡಿ', 'चुनें')} --</option>
                    {(() => {
                      const curRasiIdx = !formData.starNakshatra ? resolveRasiIdx(formData.rasiMoonSign) : -1;
                      const list = curRasiIdx >= 0
                        ? NAKSHATRA_KEYS.filter((_, i) => (NAK_TO_RASIS[i] || []).includes(curRasiIdx))
                        : NAKSHATRA_KEYS;
                      return list.map(k => (
                        <option key={k} value={k}>{formatNakshatra(k, lang)}</option>
                      ));
                    })()}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Rasi / Moon Sign*', 'ராசி*', 'ರಾಶಿ*', 'राशि*')}
                  </label>
                  <select
                    value={resolveRasiIdx(formData.rasiMoonSign) >= 0 ? CANONICAL_RASIS[resolveRasiIdx(formData.rasiMoonSign)] : formData.rasiMoonSign}
                    onChange={(e) => {
                      const rVal = e.target.value;
                      const rIdx = resolveRasiIdx(rVal);
                      const nIdx = NAKSHATRA_KEYS.indexOf(formData.starNakshatra);
                      let nextNak = formData.starNakshatra;
                      if (rIdx >= 0 && nIdx >= 0 && !(NAK_TO_RASIS[nIdx] || []).includes(rIdx)) {
                        nextNak = '';
                      }
                      setFormData(prev => ({ ...prev, rasiMoonSign: rVal, starNakshatra: nextNak }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-rose-700 dark:text-rose-400 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="">-- {tr('Select', 'தேர்வு செய்க', 'ಆಯ್ಕೆಮಾಡಿ', 'चुनें')} --</option>
                    {(() => {
                      const nIdx = NAKSHATRA_KEYS.indexOf(formData.starNakshatra);
                      const validRasiIdxs = nIdx >= 0 ? (NAK_TO_RASIS[nIdx] || []) : null;
                      const list = validRasiIdxs
                        ? CANONICAL_RASIS.filter((_, i) => validRasiIdxs.includes(i))
                        : CANONICAL_RASIS;
                      return list.map(k => (
                        <option key={k} value={k}>{formatRasi(k, lang)}</option>
                      ));
                    })()}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Lagnam / Ascendant', 'லக்னம்', 'ಲಗ್ನ', 'लग्न')}
                  </label>
                  <select
                    value={resolveRasiIdx(formData.lagnamAscendant) >= 0 ? CANONICAL_RASIS[resolveRasiIdx(formData.lagnamAscendant)] : formData.lagnamAscendant}
                    onChange={(e) => handleChange('lagnamAscendant', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-medium text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="">-- {tr('Select', 'தேர்வு செய்க', 'ಆಯ್ಕೆಮಾಡಿ', 'चुनें')} --</option>
                    {CANONICAL_RASIS.map(k => (
                      <option key={k} value={k}>{formatRasi(k, lang)}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Padam*', 'பாதம்*', 'ಪಾದ*', 'चरण*')}
                  </label>
                  <select
                    value={formData.padam}
                    onChange={(e) => handleChange('padam', Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    {[1, 2, 3, 4].map(p => (
                      <option key={p} value={p}>{p} {tr('Padam', 'பாதம்', 'ಪಾದ', 'चरण')}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Chevvai / Manglik Dosha*', 'செவ்வாய் தோஷம்*', 'ಕುಜ ದೋಷ*', 'मंगल दोष*')}
                  </label>
                  <select
                    value={formData.manglikDosha}
                    onChange={(e) => handleChange('manglikDosha', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-medium text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="No Chevvai Dosha">{formatDosha('No Chevvai Dosha', lang)}</option>
                    <option value="Chevvai Dosha Cancelled">{formatDosha('Chevvai Dosha Cancelled', lang)}</option>
                    <option value="Chevvai Dosham Present">{formatDosha('Chevvai Dosham Present', lang)}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Birth Time', 'பிறந்த நேரம்', 'ಹುಟ್ಟಿದ ಸಮಯ', 'जन्म समय')}
                  </label>
                  <input
                    type="time"
                    value={formData.birthTime}
                    onChange={(e) => handleChange('birthTime', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Birth Place (Worldwide)', 'பிறந்த இடம் (உலகளாவிய நகரம்)', 'ಹುಟ್ಟಿದ ಸ್ಥಳ (ವಿಶ್ವಾದ್ಯಂತ)', 'जन्म स्थान (विश्वव्यापी)')}
                  </label>
                  <GlobalCitySearchInput
                    value={formData.birthPlace}
                    lat={formData.lat}
                    lon={formData.lon}
                    utcOffset={formData.utcOffset}
                    state={formData.birthState}
                    country={formData.birthCountry}
                    coordLocked={formData.coordLocked}
                    accent="rose"
                    lang={lang}
                    placeholder={tr('Search any city worldwide (Hosur, Dubai, London)...', 'உலகில் எந்த ஊரையும் தேடுங்கள் (Hosur, Dubai, London)...')}
                    inputClassName="w-full px-3 py-2 pr-8 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-rose-400"
                    onChangeText={(val) => {
                      setFormData((prev) => ({
                        ...prev,
                        birthPlace: val,
                        coordLocked: false,
                      }));
                    }}
                    onSelectCity={(city) => {
                      setFormData((prev) => ({
                        ...prev,
                        birthPlace: city.name,
                        birthState: city.state || '',
                        birthCountry: city.country || '',
                        lat: city.lat,
                        lon: city.lon,
                        utcOffset: city.utcOffset,
                        coordLocked: true,
                      }));
                    }}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Caste & Sub-caste', 'சாதி & உட்பிரிவு', 'ಜಾತಿ & ಉಪಜಾತಿ', 'जाति एवं उपजाति')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <SelectOrOther
                      value={formData.caste}
                      onChange={(val) => handleChange('caste', val)}
                      options={CASTE_GROUPS}
                      lang={lang}
                      placeholder={tr('Select Caste', 'சாதியைத் தேர்ந்தெடுக்கவும்', 'ಜಾತಿ ಆಯ್ಕೆಮಾಡಿ', 'जाति चुनें')}
                      otherPlaceholder={tr('Specify caste', 'சாதியைக் குறிப்பிடுக')}
                    />
                    <SelectOrOther
                      value={formData.subCaste}
                      onChange={(val) => handleChange('subCaste', val)}
                      options={[...(SUB_CASTE_BY_CASTE[formData.caste] || []), ...GENERIC_SUB_CASTE_OPTIONS]}
                      lang={lang}
                      placeholder={tr('Select Sub-caste', 'உட்பிரிவைத் தேர்ந்தெடுக்கவும்', 'ಉಪಜಾತಿ ಆಯ್ಕೆಮಾಡಿ', 'उपजाति चुनें')}
                      otherPlaceholder={tr('Specify sub-caste', 'உட்பிரிவைக் குறிப்பிடுக')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {tr('Gotra', 'கோத்திரம்', 'ಗೋತ್ರ', 'गोत्र')}
                    </label>
                    <SelectOrOther
                      value={formData.gotra}
                      onChange={(val) => handleChange('gotra', val)}
                      options={GOTRA_OPTIONS}
                      lang={lang}
                      placeholder={tr('Select Gotra', 'கோத்திரம்', 'ಗೋತ್ರ', 'गोत्र')}
                      otherPlaceholder="e.g. Kashyapa, Bharadwaja"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {tr('Kulam / Kootam', 'குலம் / கூட்டம்', 'ಕುಲ / ಕೂಟ', 'कुल')}
                    </label>
                    <SelectOrOther
                      value={formData.kulam}
                      onChange={(val) => handleChange('kulam', val)}
                      options={KULAM_OPTIONS}
                      lang={lang}
                      placeholder={tr('Select Kulam', 'குலம்', 'ಕುಲ', 'कुल')}
                      otherPlaceholder={tr('e.g. Kannan, Sellan', 'குலத்தைக் குறிப்பிடுக')}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {tr('Kuladeivam', 'குலதெய்வம்', 'ಕುಲದೇವತೆ', 'कुलदेवता')}
                    </label>
                    <SelectOrOther
                      value={formData.kuladeivam}
                      onChange={(val) => handleChange('kuladeivam', val)}
                      options={KULADEIVAM_OPTIONS}
                      lang={lang}
                      placeholder={tr('Select Kuladeivam', 'குலதெய்வம்', 'ಕುಲದೇವತೆ', 'कुलदेवता')}
                      otherPlaceholder={tr('e.g. Murugan, Mariamman', 'குலதெய்வம்')}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EDUCATION & CAREER */}
          {activeTab === 'career' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Highest Education Qualification*', 'உயர்கல்வித் தகுதி*', 'ಉನ್ನತ ಶಿಕ್ಷಣ*', 'उच्चतम शिक्षा*')}
                </label>
                <SelectOrOther
                  value={formData.highestEducation}
                  onChange={(val) => handleChange('highestEducation', val)}
                  options={QUALIFICATION_GROUPS}
                  lang={lang}
                  placeholder={tr('Select Qualification', 'கல்வித் தகுதியைத் தேர்ந்தெடுக்கவும்')}
                  otherPlaceholder="e.g. B.Tech, M.S, MBA, MBBS"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Degree / Field of Study', 'பட்டம் / துறை', 'ಪದವಿ', 'डिग्री')}
                </label>
                <SelectOrOther
                  value={formData.degree}
                  onChange={(val) => handleChange('degree', val)}
                  options={DEGREE_SPECIALIZATION_OPTIONS}
                  lang={lang}
                  placeholder={tr('Select Specialization', 'துறையைத் தேர்ந்தெடுக்கவும்')}
                  otherPlaceholder="e.g. Computer Science, Finance"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('College / University Name', 'கல்லூரி / பல்கலைக்கழகம்', 'ಕಾಲೇಜು / ವಿವಿ', 'कॉलेज / विश्वविद्यालय')}
                </label>
                <input
                  type="text"
                  value={formData.college}
                  onChange={(e) => handleChange('college', e.target.value)}
                  placeholder="e.g. IIT Madras / Anna University"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Occupation / Designation*', 'பணி / பதவி*', 'ಹುದ್ದೆ*', 'व्यवसाय / पद*')}
                </label>
                <SelectOrOther
                  value={formData.occupation}
                  onChange={(val) => handleChange('occupation', val)}
                  options={OCCUPATION_GROUPS}
                  lang={lang}
                  placeholder={tr('Select Occupation / Role', 'பணி / பதவியைத் தேர்ந்தெடுக்கவும்')}
                  otherPlaceholder="e.g. Software Engineering Lead"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Company / Organization', 'நிறுவனத்தின் பெயர்', 'ಸಂಸ್ಥೆ', 'कंपनी')}
                </label>
                <input
                  type="text"
                  value={formData.company}
                  onChange={(e) => handleChange('company', e.target.value)}
                  placeholder="e.g. TCS, Infosys, Microsoft"
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Annual Income*', 'ஆண்டு வருமானம்*', 'ವಾರ್ಷಿಕ ಆದಾಯ*', 'वार्षिक आय*')}
                </label>
                <SelectOrOther
                  value={formData.annualIncome}
                  onChange={(val) => handleChange('annualIncome', val)}
                  options={ANNUAL_INCOME_OPTIONS}
                  lang={lang}
                  placeholder={tr('Select Annual Income', 'ஆண்டு வருமானத்தைத் தேர்ந்தெடுக்கவும்')}
                  otherPlaceholder="e.g. ₹25 – 35 LPA"
                  required
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-emerald-700 dark:text-emerald-400 focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Work Location City & State', 'பணிபுரியும் நகரம் & மாநிலம்', 'ಕೆಲಸದ ಸ್ಥಳ', 'कार्य स्थल')}
                </label>
                <GlobalCitySearchInput
                  value={formData.workLocation}
                  showCoordBadge={false}
                  lang={lang}
                  accent="indigo"
                  placeholder={tr('Search work city (Bengaluru, Chennai, Dubai...)', 'பணிபுரியும் நகரத்தைத் தேடு...')}
                  onChangeText={(val) => handleChange('workLocation', val)}
                  onSelectCity={(c) =>
                    handleChange(
                      'workLocation',
                      c.country && c.country !== 'India' ? `${c.name}, ${c.country}` : c.state ? `${c.name}, ${c.state}` : c.name
                    )
                  }
                />
              </div>
            </div>
          )}

          {/* TAB 4: FAMILY BACKGROUND */}
          {activeTab === 'family' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr("Father's Name*", 'தந்தையின் பெயர்*', 'ತಂದೆಯ ಹೆಸರು*', 'पिता का नाम*')}
                </label>
                <input
                  type="text"
                  value={formData.fatherName}
                  onChange={(e) => handleChange('fatherName', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr("Father's Occupation", 'தந்தையின் தொழில்', 'ತಂದೆಯ ಉದ್ಯೋಗ', 'पिता का व्यवसाय')}
                </label>
                <SelectOrOther
                  value={formData.fatherOccupation}
                  onChange={(val) => handleChange('fatherOccupation', val)}
                  options={PARENT_OCCUPATION_OPTIONS}
                  lang={lang}
                  placeholder={tr("Select Father's Occupation", 'தந்தையின் தொழிலைத் தேர்ந்தெடுக்கவும்')}
                  otherPlaceholder={tr('Specify occupation', 'தொழிலைக் குறிப்பிடுக')}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr("Mother's Name*", 'தாயின் பெயர்*', 'ತಾಯಿಯ ಹೆಸರು*', 'माता का नाम*')}
                </label>
                <input
                  type="text"
                  value={formData.motherName}
                  onChange={(e) => handleChange('motherName', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr("Mother's Occupation", 'தாயின் தொழில்', 'ತಾಯಿಯ ಉದ್ಯೋಗ', 'माता का व्यवसाय')}
                </label>
                <SelectOrOther
                  value={formData.motherOccupation}
                  onChange={(val) => handleChange('motherOccupation', val)}
                  options={PARENT_OCCUPATION_OPTIONS}
                  lang={lang}
                  placeholder={tr("Select Mother's Occupation", 'தாயின் தொழிலைத் தேர்ந்தெடுக்கவும்')}
                  otherPlaceholder={tr('Specify occupation', 'தொழிலைக் குறிப்பிடுக')}
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Brothers Count', 'சகோதரர்கள் எண்ணிக்கை', 'ಸಹೋದರರ ಸಂಖ್ಯೆ', 'भाई')}
                </label>
                <select
                  value={formData.brothersCount ?? 0}
                  onChange={(e) => handleChange('brothersCount', Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                >
                  {SIBLING_COUNT_OPTIONS.map((n) => (
                    <option key={`eb-${n}`} value={n}>
                      {n === 0 ? tr('None (0)', 'இல்லை (0)') : `${n}${n === 6 ? '+' : ''}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Sisters Count', 'சகோதரிகள் எண்ணிக்கை', 'ಸಹೋದರಿಯರ ಸಂಖ್ಯೆ', 'बहन')}
                </label>
                <select
                  value={formData.sistersCount ?? 0}
                  onChange={(e) => handleChange('sistersCount', Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                >
                  {SIBLING_COUNT_OPTIONS.map((n) => (
                    <option key={`es-${n}`} value={n}>
                      {n === 0 ? tr('None (0)', 'இல்லை (0)') : `${n}${n === 6 ? '+' : ''}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Family Type', 'குடும்ப வகை', 'ಕುಟುಂಬ ಪ್ರಕಾರ', 'परिवार का प्रकार')}
                </label>
                <select
                  value={formData.familyType}
                  onChange={(e) => handleChange('familyType', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                >
                  <option value="Nuclear">{tr('Nuclear Family', 'தனிக்குடும்பம்', 'ಚಿಕ್ಕ ಕುಟುಂಬ', 'एकल परिवार')}</option>
                  <option value="Joint">{tr('Joint Family', 'கூட்டுக்குடும்பம்', 'ಅವಿಭಕ್ತ ಕುಟುಂಬ', 'संयुक्त परिवार')}</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Native Place', 'சொந்த ஊர்', 'ಮೂಲ ಊರು', 'मूल निवास')}
                </label>
                <GlobalCitySearchInput
                  value={formData.nativePlace}
                  showCoordBadge={false}
                  lang={lang}
                  accent="amber"
                  placeholder={tr('Search native town / city...', 'சொந்த ஊரைத் தேடு...')}
                  onChangeText={(val) => handleChange('nativePlace', val)}
                  onSelectCity={(c) => handleChange('nativePlace', c.name)}
                />
              </div>
            </div>
          )}

          {/* TAB 5: LOCATION & CONTACT */}
          {activeTab === 'contact' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="sm:col-span-2">
                <LocationHierarchyInput
                  labelCountry={tr('Country*', 'நாடு*', 'ದೇಶ*', 'देश*')}
                  labelState={tr('State / Province*', 'மாநிலம்*', 'ರಾಜ್ಯ*', 'राज्य*')}
                  labelCity={tr('City / Town*', 'வசிக்கும் நகரம்*', 'ನಗರ*', 'शहर*')}
                  cityPlaceholder={tr('Select or search current city...', 'வசிக்கும் நகரத்தைத் தேர்ந்தெடுக்கவும்...')}
                  country={formData.country || 'India'}
                  setCountry={(val) => handleChange('country', val)}
                  state={formData.state || 'Tamil Nadu'}
                  setState={(val) => handleChange('state', val)}
                  city={formData.city || ''}
                  setCity={(val) => handleChange('city', val)}
                  onLocationChange={(loc) => {
                    if (!loc) return;
                    setFormData((prev) => ({
                      ...prev,
                      ...(loc.country ? { country: loc.country } : {}),
                      ...(loc.state ? { state: loc.state } : {}),
                      ...(loc.city ? { city: loc.city } : {}),
                    }));
                  }}
                  required
                  theme="amber"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Mobile Number*', 'அலைபேசி எண்*', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ*', 'मोबाइल नंबर*')}
                </label>
                <input
                  type="tel"
                  value={formData.mobile}
                  onChange={(e) => handleChange('mobile', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('WhatsApp Number', 'வாட்ஸ்அப் எண்', 'ವಾಟ್ಸಾಪ್ ಸಂಖ್ಯೆ', 'व्हाट्सएप')}
                </label>
                <input
                  type="tel"
                  value={formData.whatsapp}
                  onChange={(e) => handleChange('whatsapp', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Email Address', 'மின்னஞ்சல் முகவரி', 'ಇಮೇಲ್', 'ईमेल')}
                </label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-2xl bg-rose-50/60 dark:bg-stone-900/70 border border-rose-200/80 dark:border-stone-700">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Profile Visibility', 'சுயவிவரப் பார்வை நிலை', 'ಪ್ರೊಫೈಲ್ ಗೋಚರತೆ', 'प्रोफाइल दृश्यता')}
                  </label>
                  <select
                    value={formData.profileVisibility}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        profileVisibility: val,
                        visibility: val,
                        ...(val === 'Private' ? { contactPrivacy: 'private' } : {}),
                      }));
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 font-bold focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="Public">{tr('🌐 Public (Visible in Browse)', '🌐 பொது (வரன் தேடலில் தெரியும்)')}</option>
                    <option value="Private">{tr('🔒 Private (Hidden from Public Browse)', '🔒 தனிப்பட்ட (பொதுத் தேடலில் மறைக்கப்படும்)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Contact Details Visibility', 'தொடர்பு விவரப் பார்வை', 'ಸಂಪರ್ಕ ಗೋಚರತೆ', 'संपर्क विवरण दृश्यता')}
                  </label>
                  <select
                    value={formData.contactPrivacy}
                    onChange={(e) => handleChange('contactPrivacy', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 font-bold focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="public">{tr('📞 Public (Visible to Members)', '📞 பொது (தொடர்பு எண் தெரியும்)')}</option>
                    <option value="private">{tr('🔐 Private (Accepted / Unlocked Only)', '🔐 தனிப்பட்ட (ஏற்பு / திறப்பிற்குப் பின்)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Photo Privacy', 'புகைப்பட தனியுரிமை', 'ಫೋಟೋ ಗೌಪ್ಯತೆ', 'फोटो गोपनीयता')}
                  </label>
                  <select
                    value={formData.photoPrivacy}
                    onChange={(e) => handleChange('photoPrivacy', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 font-bold focus:ring-2 focus:ring-rose-400"
                  >
                    <option value="public">{tr('📷 Public (Clear Photo)', '📷 பொது (தெளிவான படம்)')}</option>
                    <option value="private">{tr('🔒 Private (Blur Until Accepted)', '🔒 தனிப்பட்ட (ஏற்பு வரை மங்கல்)')}</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: PARTNER EXPECTATIONS (Expanded Categorized Preferences) */}
          {activeTab === 'partner' && (
            <div className="space-y-4 text-xs">
              {/* Basic & Community */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Preferred Age Range', 'வயது வரம்பு', 'ವಯಸ್ಸಿನ ಶ್ರೇಣಿ', 'आयु सीमा')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={formData.partnerAgeMin || ''}
                      onChange={(e) => {
                        const minAge = parseInt(e.target.value, 10) || '';
                        setFormData((prev) => ({
                          ...prev,
                          partnerAgeMin: minAge,
                          partnerAgeMax: minAge && prev.partnerAgeMax && Number(prev.partnerAgeMax) < minAge ? minAge : prev.partnerAgeMax,
                        }));
                      }}
                      className="w-1/2 px-2 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold"
                    >
                      <option value="">{tr('Min', 'குறைந்தது')}</option>
                      {AGE_OPTIONS.map((a) => <option key={`eamin-${a}`} value={a}>{a}</option>)}
                    </select>
                    <span>–</span>
                    <select
                      value={formData.partnerAgeMax || ''}
                      onChange={(e) => handleChange('partnerAgeMax', parseInt(e.target.value, 10) || '')}
                      className="w-1/2 px-2 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-bold"
                    >
                      <option value="">{tr('Max', 'அதிகம்')}</option>
                      {AGE_OPTIONS.filter((a) => !formData.partnerAgeMin || a >= Number(formData.partnerAgeMin)).map((a) => <option key={`eamax-${a}`} value={a}>{a}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Height Range (Min – Max)', 'உயர வரம்பு', 'ಎತ್ತರ ಶ್ರೇಣಿ', 'ऊंचाई सीमा')}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <select
                      value={formData.partnerHeightMin || ''}
                      onChange={(e) => handleChange('partnerHeightMin', e.target.value)}
                      className="w-1/2 px-1.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-[11px]"
                    >
                      <option value="">{tr('Min', 'குறைந்தது')}</option>
                      {HEIGHT_LIST.map((h) => <option key={`ehmin-${h}`} value={h}>{h}</option>)}
                    </select>
                    <span>–</span>
                    <select
                      value={formData.partnerHeightMax || ''}
                      onChange={(e) => handleChange('partnerHeightMax', e.target.value)}
                      className="w-1/2 px-1.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-[11px]"
                    >
                      <option value="">{tr('Max', 'அதிகம்')}</option>
                      {HEIGHT_LIST.map((h) => <option key={`ehmax-${h}`} value={h}>{h}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Marital Status', 'திருமண நிலை', 'ವೈವಾಹಿಕ ಸ್ಥಿತಿ', 'वैवाहिक स्थिति')}
                  </label>
                  <select value={formData.partnerMaritalStatus} onChange={(e) => handleChange('partnerMaritalStatus', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="Never Married">{tr('Never Married', 'முதல் மணம்')}</option>
                    <option value="Divorced">{tr('Divorced', 'விவாகரத்து')}</option>
                    <option value="Widowed">{tr('Widowed', 'துணை இழந்தவர்')}</option>
                    <option value="Divorced / Widowed">{tr('Divorced / Widowed', 'விவாகரத்து / துணை இழந்தவர்')}</option>
                    <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Religion', 'மதம்')}</label>
                  <select value={formData.partnerReligion} onChange={(e) => handleChange('partnerReligion', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="Hindu">Hindu</option>
                    <option value="Jain">Jain</option>
                    <option value="Sikh">Sikh</option>
                    <option value="Christian">Christian</option>
                    <option value="Muslim">Muslim</option>
                    <option value="Any / No Bar">Any / No Bar</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Caste / Community', 'சாதி / சமூகம்')}</label>
                  <SelectOrOther
                    value={formData.partnerCaste}
                    onChange={(val) => handleChange('partnerCaste', val)}
                    options={PARTNER_CASTE_PREF_OPTIONS}
                    lang={lang}
                    placeholder={tr('Select Preferred Caste', 'விரும்பும் சாதி')}
                    otherPlaceholder="Same Caste / Open"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Mother Tongue', 'தாய்மொழி')}</label>
                  <SelectOrOther
                    value={formData.partnerMotherTongue}
                    onChange={(val) => handleChange('partnerMotherTongue', val)}
                    options={MOTHER_TONGUE_OPTIONS}
                    lang={lang}
                    placeholder={tr("Any / Doesn't Matter", 'எதுவும் / பொருட்டல்ல')}
                    otherPlaceholder={tr('Specify mother tongue', 'தாய்மொழி')}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Education', 'கல்வித் தகுதி')}</label>
                  <SelectOrOther
                    value={formData.partnerEducation}
                    onChange={(val) => handleChange('partnerEducation', val)}
                    options={PARTNER_EDUCATION_PREF_OPTIONS}
                    lang={lang}
                    placeholder={tr('Select Education', 'கல்வித் தகுதி')}
                    otherPlaceholder="Graduate / Engineering / MBA"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Employment Sector', 'பணித் துறை')}</label>
                  <select value={formData.partnerEmploymentType} onChange={(e) => handleChange('partnerEmploymentType', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="Doesn't Matter">Doesn't Matter</option>
                    <option value="Private / IT / MNC">Private / IT / MNC</option>
                    <option value="Government / PSU">Government / PSU</option>
                    <option value="Business / Entrepreneur">Business / Entrepreneur</option>
                    <option value="Doctor / CA / Self-Employed">Doctor / CA / Self-Employed</option>
                    <option value="Homemaker / Working Both OK">Working or Homemaker OK</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Annual Income', 'ஆண்டு வருமானம்')}</label>
                  <select value={formData.partnerIncome} onChange={(e) => handleChange('partnerIncome', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="Any / Open">Any / Open</option>
                    <option value="₹3 LPA & Above">₹3 LPA &amp; Above</option>
                    <option value="₹6 LPA & Above">₹6 LPA &amp; Above</option>
                    <option value="₹10 LPA & Above">₹10 LPA &amp; Above</option>
                    <option value="₹15 LPA & Above">₹15 LPA &amp; Above</option>
                    <option value="₹25 LPA & Above">₹25 LPA &amp; Above</option>
                    <option value="₹50 LPA & Above">₹50 LPA &amp; Above</option>
                    <option value="Abroad Salary (USD / AED / GBP / SGD)">Abroad (USD / AED / GBP / SGD)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Preferred Country', 'விரும்பும் நாடு')}</label>
                  <select value={formData.partnerLocationCountry} onChange={(e) => handleChange('partnerLocationCountry', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="India">India Only</option>
                    <option value="India or Abroad (NRI)">India or Abroad (NRI)</option>
                    <option value="USA / Canada">USA / Canada</option>
                    <option value="UK / Europe">UK / Europe</option>
                    <option value="UAE / Gulf / Middle East">UAE / Gulf / Middle East</option>
                    <option value="Singapore / Malaysia">Singapore / Malaysia</option>
                    <option value="Australia / New Zealand">Australia / New Zealand</option>
                    <option value="Any Worldwide">Any Worldwide</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Preferred State / Cities (Select from list)', 'விரும்பும் மாநிலம் / நகரங்கள்')}</label>
                  <MultiSelectChips
                    value={formData.partnerLocationStateCity}
                    onChange={(val) => handleChange('partnerLocationStateCity', val)}
                    options={PARTNER_STATE_CITY_OPTIONS}
                    lang={lang}
                    accent="emerald"
                    compact
                    customPlaceholder={tr('Add city / state...', 'ஊர் / மாநிலம் சேர்...')}
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Diet Preference', 'உணவு விருப்பம்')}</label>
                  <select value={formData.partnerDiet} onChange={(e) => handleChange('partnerDiet', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="Doesn't Matter">Doesn't Matter</option>
                    <option value="Vegetarian">Vegetarian Only</option>
                    <option value="Vegetarian / Eggetarian">Veg / Eggetarian</option>
                    <option value="Non-Vegetarian">Non-Vegetarian OK</option>
                    <option value="Pure Veg / Sattvic / Jain">Pure Veg / Sattvic / Jain</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Smoking / Drinking', 'புகை / மது')}</label>
                  <div className="grid grid-cols-2 gap-1">
                    <select value={formData.partnerSmoking} onChange={(e) => handleChange('partnerSmoking', e.target.value)}
                      className="px-1.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-[11px]">
                      <option value="Strictly Non-Smoker">No Smoke</option>
                      <option value="Occasionally OK">Occ. Smoke</option>
                      <option value="Doesn't Matter">Any Smoke</option>
                    </select>
                    <select value={formData.partnerDrinking} onChange={(e) => handleChange('partnerDrinking', e.target.value)}
                      className="px-1.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-[11px]">
                      <option value="Strictly Non-Drinker">No Drink</option>
                      <option value="Social / Occasionally OK">Soc. Drink</option>
                      <option value="Doesn't Matter">Any Drink</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Family Type & Values', 'குடும்பம் & பண்பாடு')}</label>
                  <div className="grid grid-cols-2 gap-1">
                    <select value={formData.partnerFamilyType} onChange={(e) => handleChange('partnerFamilyType', e.target.value)}
                      className="px-1.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-[11px]">
                      <option value="Doesn't Matter">Any Family</option>
                      <option value="Nuclear Family">Nuclear</option>
                      <option value="Joint Family">Joint</option>
                    </select>
                    <select value={formData.partnerFamilyValues} onChange={(e) => handleChange('partnerFamilyValues', e.target.value)}
                      className="px-1.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-[11px]">
                      <option value="Doesn't Matter">Any Values</option>
                      <option value="Traditional">Traditional</option>
                      <option value="Moderate">Moderate</option>
                      <option value="Liberal / Modern">Modern</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Min Porutham / Guna', 'குறைந்தபட்ச பொருத்தம்')}</label>
                  <select value={formData.partnerMinPorutham} onChange={(e) => handleChange('partnerMinPorutham', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="Any">Any Score</option>
                    <option value="Min 6/10 Poruthams">Min 6/10 Poruthams</option>
                    <option value="Min 7/10 Poruthams">Min 7/10 Poruthams</option>
                    <option value="Min 8/10 Poruthams">Min 8/10 Poruthams</option>
                    <option value="Min 18/36 Gunas">Min 18/36 Gunas</option>
                    <option value="Min 24/36 Gunas">Min 24/36 Gunas</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Chevvai Dosha', 'செவ்வாய் தோஷம்')}</label>
                  <select value={formData.partnerDoshaPreference} onChange={(e) => handleChange('partnerDoshaPreference', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="No Dosha / Matching Dosha">No Dosha / Matching Dosha</option>
                    <option value="No Chevvai Dosha Only">Shuddha Jathagam Only</option>
                    <option value="Must have Chevvai Dosha">Must have Chevvai Dosha</option>
                    <option value="Doesn't Matter">Doesn't Matter</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Rahu-Ketu / Naga Dosha', 'ராகு-கேது தோஷம்')}</label>
                  <select value={formData.partnerRahuKetuPreference} onChange={(e) => handleChange('partnerRahuKetuPreference', e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815]">
                    <option value="No Dosha / Matching Dosha">No Dosha / Matching Dosha</option>
                    <option value="No Rahu-Ketu Dosha">No Rahu-Ketu Dosha Only</option>
                    <option value="Doesn't Matter">Doesn't Matter</option>
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">{tr('Preferred Stars (Select from list)', 'விரும்பும் நட்சத்திரங்கள் (பட்டியலில் தேர்ந்தெடுக்கவும்)')}</label>
                  <MultiSelectChips
                    value={formData.partnerPreferredStars}
                    onChange={(val) => handleChange('partnerPreferredStars', val)}
                    options={NAKSHATRA_KEYS}
                    formatLabel={(n) => formatNakshatra(n, lang)}
                    lang={lang}
                    accent="violet"
                    compact
                    allowCustom={false}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Partner Expectations & Notes', 'வாழ்க்கைத் துணை பற்றிய எதிர்பார்ப்புகள்', 'ನಿರೀಕ್ಷೆಗಳ ವಿವರ', 'जीवनसाथी से अपेक्षाएं')}
                </label>
                <textarea
                  rows={3}
                  value={formData.specialExpectations}
                  onChange={(e) => handleChange('specialExpectations', e.target.value)}
                  className="w-full p-3 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-800 dark:text-stone-200 focus:ring-2 focus:ring-rose-400"
                  placeholder={tr('Specify career expectations, family values, location preferences...', 'பணி, குடும்ப மதிப்புகள் மற்றும் குணங்கள் குறித்த எதிர்பார்ப்புகளைக் குறிப்பிடவும்...', 'ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ...', 'अपेक्षाएं दर्ज करें...')}
                />
              </div>
            </div>
          )}

          {/* Modal Footer Buttons */}
          <div className="pt-4 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-stone-400 hover:bg-slate-100 dark:hover:bg-stone-800 rounded-xl transition-colors cursor-pointer"
            >
              {tr('Cancel', 'ரத்து செய்', 'ರದ್ದುಮಾಡಿ', 'रद्द करें')}
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Sparkles className="w-4 h-4 animate-spin" />
                  <span>{tr('Saving...', 'சேமிக்கப்படுகிறது...', 'ಉಳಿಸಲಾಗುತ್ತಿದೆ...', 'सहेज रहे हैं...')}</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  <span>{tr('Save Changes', 'மாற்றங்களைச் சேமிக்க', 'ಬದಲಾವಣೆಗಳನ್ನು ಉಳಿಸಿ', 'परिवर्तन सहेजें')}</span>
                </>
              )}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
