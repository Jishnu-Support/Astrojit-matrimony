import React, { useState, useEffect } from 'react';
import {
  Heart, HeartHandshake, Sparkles, CheckCircle2, Phone, User, Calendar, MapPin,
  ExternalLink, ArrowRight, ShieldCheck, Search, Filter, Briefcase, GraduationCap,
  Users, Lock, ChevronRight, ChevronLeft, Plus, Eye, Check, AlertCircle, Bookmark,
  Star, FileText, Camera, RefreshCw, X, MessageSquare, Award, Clock
} from 'lucide-react';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { API } from '../api';
import { formatNakshatra, formatRasi, formatDosha, formatMaritalStatus } from '../matrimonyLocalization';
import { calculateThirukanithaHoroscope, NAKSHATRAS, RASHIS } from '../utils/thirukanithaEngine';
import { lookupCoordinates } from '../data/geoCoordinates';
import { NAK_TO_RASIS } from '../utils/nakshatraRasiMap';
import { formatDobDDMMYYYY, getTodayIsoLocal, isFutureDob } from '../utils/dateUtils';
import MarriageBiodataModal from './MarriageBiodataModal';
import AdBannerSlot from './AdBannerSlot';
import AstrologerConsultationModal from './AstrologerConsultationModal';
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
  RELIGION_OPTIONS,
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
  WORK_EXPERIENCE_OPTIONS,
  PARENT_OCCUPATION_OPTIONS,
  CITIZENSHIP_OPTIONS,
  LANGUAGES_KNOWN_OPTIONS,
  HOBBIES_OPTIONS,
  FAMILY_ASSETS_OPTIONS,
  PARTNER_CASTE_PREF_OPTIONS,
  PARTNER_SUBCASTE_PREF_OPTIONS,
  PARTNER_EDUCATION_PREF_OPTIONS,
  PARTNER_OCCUPATION_PREF_OPTIONS,
  PARTNER_STATE_CITY_OPTIONS,
  getOptionLabel,
  getOptionValue,
} from '../utils/matrimonyOptions';
import { getMatrimonyPhoto, handleMatrimonyPhotoError } from '../utils/matrimonyPhoto';

const NAKSHATRA_OPTIONS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta',
  'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati'
];

const RASI_OPTIONS = [
  'Mesha (Aries)', 'Vrishabha (Taurus)', 'Mithuna (Gemini)', 'Karkata (Cancer)',
  'Simha (Leo)', 'Kanya (Virgo)', 'Tula (Libra)', 'Vrishchika (Scorpio)',
  'Dhanus (Sagittarius)', 'Makara (Capricorn)', 'Kumbha (Aquarius)', 'Meena (Pisces)'
];

/**
 * Accurately calculate Vedic Thirukanitha Ephemeris details from Astrojit profile
 * Returns empty values if profile has no DOB/Birth Time (strictly NO demo data)
 */
export function getHoroscopeDetailsFromProfile(p) {
  if (!p || !p.dob || !p.dobTime) {
    return {
      starNakshatra: '',
      rasiMoonSign: '',
      lagnamAscendant: '',
      padam: '',
      manglikDosha: 'No Chevvai Dosha',
    };
  }

  try {
    const latVal = p.lat ?? p.latitude;
    const lonVal = p.lon ?? p.longitude;
    const tzVal = p.utcOffset ?? p.tz;
    const horo = calculateThirukanithaHoroscope({
      name: p.name || 'Native',
      dob: p.dob,
      dobTime: p.dobTime,
      placeName: p.dobPlace || p.birthPlace || p.city || 'Salem',
      city: p.city || p.dobPlace || p.birthPlace || 'Salem',
      lat: latVal !== '' && latVal != null && Number.isFinite(Number(latVal)) ? Number(latVal) : 11.6643,
      lon: lonVal !== '' && lonVal != null && Number.isFinite(Number(lonVal)) ? Number(lonVal) : 78.1460,
      utcOffset: tzVal !== '' && tzVal != null && Number.isFinite(Number(tzVal)) ? Number(tzVal) : 5.5,
    });

    if (horo && horo.summary) {
      const nakObj = NAKSHATRAS[horo.summary.moonNak];
      const matchedRasi = RASI_OPTIONS[horo.summary.moonRasi] || '';
      const matchedLagna = RASI_OPTIONS[horo.summary.lagnaRasi] || '';

      const mars = (horo.planets || []).find(pl => pl.id === 'mars');
      let manglikDosha = 'No Chevvai Dosha';
      if (mars && horo.summary.lagnaRasi !== undefined) {
        const houseFromLagna = ((mars.rasi - horo.summary.lagnaRasi + 12) % 12) + 1;
        const houseFromMoon = ((mars.rasi - horo.summary.moonRasi + 12) % 12) + 1;
        if ([2, 4, 7, 8, 12].includes(houseFromLagna) || [2, 4, 7, 8, 12].includes(houseFromMoon)) {
          manglikDosha = 'Chevvai Dosham Present';
        }
      }

      return {
        starNakshatra: nakObj?.en || '',
        rasiMoonSign: matchedRasi,
        lagnamAscendant: matchedLagna,
        padam: horo.summary.moonPada || 1,
        manglikDosha,
      };
    }
  } catch (err) {
    console.error('Error computing Thirukanitha horoscope for matrimony profile:', err);
  }

  return {
    starNakshatra: '',
    rasiMoonSign: '',
    lagnamAscendant: '',
    padam: '',
    manglikDosha: 'No Chevvai Dosha',
  };
}

export function formatTimeForInput(val) {
  if (!val) return '';
  const str = String(val).trim();
  const m24 = str.match(/^([01]?\d|2[0-3]):([0-5]\d)$/);
  if (m24) {
    return `${m24[1].padStart(2, '0')}:${m24[2]}`;
  }
  const m12 = str.match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (m12) {
    let h = parseInt(m12[1], 10);
    const m = m12[2];
    const isPm = (m12[3] || '').toLowerCase() === 'pm';
    const isAm = (m12[3] || '').toLowerCase() === 'am';
    if (isPm && h < 12) h += 12;
    if (isAm && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${m}`;
  }
  return str;
}

export function calculateAgeFromDob(dob) {
  if (!dob) return '';
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return '';
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(18, age);
}

export default function MatrimonyPortal({ isModal = false, onClose, defaultTab = 'browse', hideHeroBanner = false }) {
  const { lang, t } = useLang();
  const { user } = useAuth();

  // Pure Unilingual Helper: strict display based on currently selected language
  const tr = (en, ta, kn, hi, te, bn) => {
    if (lang === 'ta') return ta || en;
    if (lang === 'kn') return kn || en;
    if (lang === 'hi') return hi || en;
    if (lang === 'te') return te || en;
    if (lang === 'bn') return bn || en;
    return en;
  };

  // Navigation tab
  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    if (defaultTab) {
      setActiveTab(defaultTab);
    }
  }, [defaultTab]);
  
  // Data states
  const [profiles, setProfiles] = useState([]);
  const [myOwnProfile, setMyOwnProfile] = useState(null);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [autofillSources, setAutofillSources] = useState(null);
  const [selectedPersonId, setSelectedPersonId] = useState('client-self');
  const [interests, setInterests] = useState([]);
  const [shortlists, setShortlists] = useState([]);
  const [interestBusyId, setInterestBusyId] = useState(null);
  const [unlockedIds, setUnlockedIds] = useState({});
  const [autofillSuccessMsg, setAutofillSuccessMsg] = useState('');

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [genderFilter, setGenderFilter] = useState('All');
  const [casteFilter, setCasteFilter] = useState('All');
  const [nakshatraFilter, setNakshatraFilter] = useState('All');

  // Compatibility Modal State
  const [compatibilityModal, setCompatibilityModal] = useState({
    isOpen: false,
    loading: false,
    result: null,
    candidate: null,
  });

  // Contact Modal State
  const [contactModal, setContactModal] = useState({
    isOpen: false,
    profile: null,
  });

  // Biodata Modal State
  const [biodataModalProfile, setBiodataModalProfile] = useState(null);

  // 2-Profile Matchmaking Selection State (select any 2 profiles for Poruthams & Dosha Analysis)
  const [selectedForMatch, setSelectedForMatch] = useState([]);

  // Astrologer Consultation Modal State
  const [consultationModal, setConsultationModal] = useState({
    isOpen: false,
    candidate: null,
    result: null,
  });

  // Family Member Modal State
  const [familyModalOpen, setFamilyModalOpen] = useState(false);
  const [newFamilyMember, setNewFamilyMember] = useState({
    name: '',
    relation: 'Sister',
    gender: 'Bride',
    dob: '',
    dobTime: '',
    dobPlace: '',
    fatherName: user?.fatherName || '',
    motherName: user?.motherName || '',
    mobile: '',
    occupation: '',
    highestEducation: '',
  });

  // Wizard state (Steps 1 to 10)
  const [wizardStep, setWizardStep] = useState(1);
  const [wizardError, setWizardError] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [registeredProfileResult, setRegisteredProfileResult] = useState(null);

  const safeUserMobile = /^\d{10,12}$/.test(String(user?.mobile || '').replace(/\D/g, ''))
    ? String(user?.mobile || '').replace(/\D/g, '').slice(-10)
    : '';

  // 12-section Registration Form State
  const [formData, setFormData] = useState({
    // 1. Basic Profile Information
    profileCreatedBy: 'Self',
    profileType: 'Groom',
    name: user?.name || '',
    gender: 'Male',
    dob: user?.dob || '',
    age: '',
    height: '',
    weight: '',
    maritalStatus: 'Never Married',
    physicalStatus: 'Normal',
    bloodGroup: '',
    motherTongue: '',
    aboutMe: '',

    // 2. Personal & Lifestyle
    religion: 'Hindu',
    caste: '',
    subCaste: '',
    community: '',
    sect: '',
    gotra: '',
    kulam: '',
    kuladeivam: '',
    manglikDosha: 'No',
    eatingHabits: 'Vegetarian',
    drinkingHabits: 'No',
    smokingHabits: 'No',
    hobbies: '',
    personality: '',
    languagesKnown: '',

    // 3. Religious & Horoscope
    starNakshatra: '',
    rasiMoonSign: '',
    lagnamAscendant: '',
    padam: '',
    dashaBalanceAtBirth: '',
    doshamDetails: '',
    birthTime: user?.dobTime || '',
    birthPlace: user?.dobPlace || '',
    birthState: user?.state || '',
    birthCountry: user?.country || '',
    lat: Number.isFinite(Number(user?.lat)) ? Number(user.lat) : '',
    lon: Number.isFinite(Number(user?.lon)) ? Number(user.lon) : '',
    utcOffset: Number.isFinite(Number(user?.utcOffset)) ? Number(user.utcOffset) : 5.5,
    coordLocked: Boolean(user?.dobPlace && Number.isFinite(Number(user?.lat))),
    horoscopeMatchingPreference: 'Must Match',
    horoscopeDocUrl: '',
    horoscopeDocName: '',

    // 4. Education
    highestEducation: '',
    degree: '',
    specialization: '',
    college: '',
    passingYear: '',
    additionalQualifications: '',
    certifications: '',
    educationDescription: '',

    // 5. Career & Employment
    employmentStatus: '',
    occupation: '',
    jobTitle: '',
    companyName: '',
    industry: '',
    workLocationCountry: 'India',
    workLocationState: '',
    workLocationCity: '',
    annualIncome: '',
    monthlyIncome: '',
    workExperience: '',
    careerDescription: '',

    // 6. Family Background
    fatherName: user?.fatherName || '',
    fatherOccupation: '',
    motherName: user?.motherName || '',
    motherOccupation: '',
    brothersCount: 0,
    brothersMarried: 0,
    sistersCount: 0,
    sistersMarried: 0,
    familyType: 'Nuclear',
    familyStatus: 'Middle Class',
    familyValues: 'Traditional',
    nativePlace: '',
    maternalUncle: '',
    familyAssets: '',
    familyOrigin: '',
    familyDescription: '',

    // 7. Location Details
    country: 'India',
    state: '',
    district: '',
    city: '',
    currentResidence: '',
    citizenship: 'Indian',
    residentialStatus: 'Citizen',
    willingToRelocate: 'Yes',

    // 8. Physical Appearance
    bodyType: '',
    complexion: '',
    physicalDisability: 'None',
    primaryPhotoUrl: '',
    photoPrivacy: 'Public',

    // 9. Partner Preferences (Full Categorized Suite)
    partnerAgeMin: '',
    partnerAgeMax: '',
    partnerHeightMin: '',
    partnerHeightMax: '',
    partnerMaritalStatus: 'Never Married',
    partnerPhysicalStatus: 'Normal',
    partnerBodyType: "Doesn't Matter",
    partnerReligion: 'Hindu',
    partnerCaste: '',
    partnerSubCaste: '',
    partnerGothramPreference: 'Exclude Same Gothram',
    partnerMotherTongue: '',
    partnerEducation: '',
    partnerEmploymentType: "Doesn't Matter",
    partnerOccupation: '',
    partnerIncome: 'Any / Open',
    partnerLocationCountry: 'India',
    partnerLocationStateCity: '',
    partnerRelocationPreference: 'Open to Relocate',
    partnerDiet: "Doesn't Matter",
    partnerSmoking: 'Strictly Non-Smoker',
    partnerDrinking: 'Strictly Non-Drinker',
    partnerFamilyType: "Doesn't Matter",
    partnerFamilyValues: "Doesn't Matter",
    partnerHoroscopeMatch: 'Must Match',
    partnerMinPorutham: 'Min 7/10 Poruthams',
    partnerDoshaPreference: 'No Dosha / Matching Dosha',
    partnerRahuKetuPreference: 'No Dosha / Matching Dosha',
    partnerPreferredStars: '',
    partnerExpectations: '',

    // 10. Contact Information
    mobile: safeUserMobile,
    altMobile: '',
    email: '',
    whatsappNumber: safeUserMobile,
    contactPerson: user?.name || '',
    contactPersonRelation: 'Self',
    preferredContactMethod: 'WhatsApp & Direct Call',
    bestTimeToCall: 'Evening (6 PM – 9 PM)',
    contactVisibility: 'Public',

    // 11. Profile Photos & Documents
    photoGallery: [],

    // 12. Account & Security Details
    loginMobile: safeUserMobile,
    profileVisibility: 'Public',
    termsAccepted: false,
    privacyAccepted: false,
  });

  // Calculate age automatically whenever DOB changes
  useEffect(() => {
    if (formData.dob) {
      const birth = new Date(formData.dob);
      if (!isNaN(birth.getTime())) {
        const today = new Date();
        let calculatedAge = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
          calculatedAge--;
        }
        setFormData(prev => ({ ...prev, age: Math.max(18, calculatedAge) }));
      }
    }
  }, [formData.dob]);

  // Auto-calculate Thirukanitha horoscope from provided birth details
  const handleAutoComputeHoroscope = (birthDate, birthTime, birthPlace, coordsOverride = null) => {
    const d = birthDate || formData.dob;
    const t = birthTime || formData.birthTime;
    const p = birthPlace || formData.birthPlace || formData.city;
    if (!d || !t) return;
    const latVal = coordsOverride?.lat ?? (formData.lat !== '' ? formData.lat : user?.lat);
    const lonVal = coordsOverride?.lon ?? (formData.lon !== '' ? formData.lon : user?.lon);
    const tzVal = coordsOverride?.utcOffset ?? (formData.utcOffset !== '' ? formData.utcOffset : user?.utcOffset);
    const computed = getHoroscopeDetailsFromProfile({
      dob: d,
      dobTime: t,
      dobPlace: p,
      city: p,
      lat: latVal,
      lon: lonVal,
      utcOffset: tzVal,
    });
    if (computed.starNakshatra) {
      setFormData(prev => ({
        ...prev,
        starNakshatra: computed.starNakshatra,
        rasiMoonSign: computed.rasiMoonSign,
        lagnamAscendant: computed.lagnamAscendant,
        padam: computed.padam,
        manglikDosha: computed.manglikDosha
      }));
    }
  };

  // Synchronize profile details strictly from Astrojit profile whenever user changes
  useEffect(() => {
    if (!user) return;

    let computedHoro = { starNakshatra: '', rasiMoonSign: '', lagnamAscendant: '', padam: '', manglikDosha: 'No Chevvai Dosha' };
    if (user.dob && user.dobTime) {
      computedHoro = getHoroscopeDetailsFromProfile(user);
    }

    setFormData(prev => ({
      ...prev,
      name: user.name || prev.name || '',
      gender: user.gender === 'female' ? 'Female' : (user.gender === 'male' ? 'Male' : prev.gender),
      profileType: (user.gender === 'female' || user.profileType === 'Bride') ? 'Bride' : (user.gender === 'male' || user.profileType === 'Groom' ? 'Groom' : prev.profileType),
      dob: user.dob || prev.dob || '',
      birthTime: user.dobTime || prev.birthTime || '',
      birthPlace: user.dobPlace || user.city || prev.birthPlace || '',
      country: user.country || prev.country || 'India',
      state: user.state || prev.state || '',
      city: user.city || user.dobPlace || prev.city || '',
      fatherName: user.fatherName || prev.fatherName || '',
      motherName: user.motherName || prev.motherName || '',
      mobile: user.mobile || prev.mobile || '',
      whatsappNumber: user.mobile || prev.whatsappNumber || '',
      loginMobile: user.mobile || prev.loginMobile || '',
      email: user.email || prev.email || '',
      caste: user.caste || prev.caste || '',
      gotra: user.gotra || prev.gotra || '',
      kulam: user.kulam || prev.kulam || '',
      religion: user.religion || prev.religion || 'Hindu',
      contactPerson: user.name || prev.contactPerson || '',
      starNakshatra: computedHoro.starNakshatra || prev.starNakshatra || '',
      rasiMoonSign: computedHoro.rasiMoonSign || prev.rasiMoonSign || '',
      lagnamAscendant: computedHoro.lagnamAscendant || prev.lagnamAscendant || '',
      padam: computedHoro.padam || prev.padam || '',
      manglikDosha: computedHoro.manglikDosha || prev.manglikDosha || 'No Chevvai Dosha',
    }));
  }, [user]);

  // Load Initial Data (Profiles, Own Profile, Autofill Sources, Shortlists, Interests, Unlocks)
  const loadInitialData = async () => {
    try {
      setLoadingProfiles(true);
      const [profs, myProfRes, sources, ints, shorts, unlocksRes] = await Promise.all([
        API.getMatrimonyProfiles(),
        API.getMyMatrimonyProfile().catch(() => ({ hasProfile: false, profile: null })),
        API.getMatrimonyAutofillSources(user?.id).catch(() => null),
        API.getMatrimonyInterests().catch(() => []),
        API.getMatrimonyShortlists().catch(() => []),
        API.getMatrimonyUnlocks(user?.id).catch(() => ({ unlocks: [] })),
      ]);

      const activeProfs = (profs || [])
        .filter((p) => !p.status || p.status === 'active')
        .sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
      setProfiles(activeProfs);
      setMyOwnProfile(myProfRes?.hasProfile ? myProfRes.profile : null);
      setAutofillSources(sources);
      setInterests(ints || []);
      setShortlists(shorts || []);
      const uMap = {};
      (unlocksRes?.unlocks || []).forEach((u) => {
        if (u.profileId) uMap[u.profileId] = true;
        if (u.internalProfileId) uMap[u.internalProfileId] = true;
      });
      setUnlockedIds(uMap);
    } catch (err) {
      console.error('Error loading initial matrimony data:', err);
    } finally {
      setLoadingProfiles(false);
    }
  };

  useEffect(() => {
    loadInitialData();
    const onUpdated = () => loadInitialData();
    window.addEventListener('astrojit-matrimony-updated', onUpdated);
    return () => window.removeEventListener('astrojit-matrimony-updated', onUpdated);
  }, []);

  // Handle Person Selection & 1-Click Autofill from Astrojit profile
  const handleAutofillPerson = (personId) => {
    setSelectedPersonId(personId);
    setActiveTab('register');

    const isSelf = personId === 'client-self';
    const foundClient = !isSelf && (autofillSources?.clientsList || []).find(cl => cl.id === personId);
    const fm = !isSelf && !foundClient && (autofillSources?.familyMembers || []).find(m => m.id === personId);

    const c = isSelf ? (autofillSources?.client || user) : (foundClient || null);

    if (c) {
      const horoDetails = getHoroscopeDetailsFromProfile(c);
      const targetDob = c.dob || user?.dob || '';
      const calculatedAge = c.age || calculateAgeFromDob(targetDob) || '';
      const birthTimeVal = formatTimeForInput(c.dobTime || c.birthTime || user?.dobTime || '');
      const birthPlaceStr = c.dobPlace || c.city || user?.dobPlace || user?.city || '';
      const cityStr = c.city || user?.city || (birthPlaceStr ? birthPlaceStr.split(',')[0].trim() : '');
      const stateStr = c.state || user?.state || (birthPlaceStr && birthPlaceStr.includes(',') ? birthPlaceStr.split(',')[1].trim() : 'Tamil Nadu');
      const countryStr = c.country || user?.country || 'India';
      const isBride = (c.gender === 'female' || c.gender === 'Female' || c.profileType === 'Bride');

      setFormData(prev => ({
        ...prev,
        // 1. Basic Profile Information
        profileCreatedBy: isSelf ? 'Self' : 'Astrologer / Manager',
        profileType: isBride ? 'Bride' : 'Groom',
        name: c.name || user?.name || prev.name || '',
        gender: isBride ? 'Female' : 'Male',
        dob: targetDob || prev.dob || '',
        age: calculatedAge || prev.age || '',
        maritalStatus: c.maritalStatus || prev.maritalStatus || 'Never Married',
        motherTongue: c.motherTongue || prev.motherTongue || (lang === 'ta' ? 'Tamil' : lang === 'kn' ? 'Kannada' : lang === 'hi' ? 'Hindi' : 'Tamil'),
        physicalStatus: c.physicalStatus || prev.physicalStatus || 'Normal',

        // 2. Personal & Lifestyle
        religion: c.religion || user?.religion || prev.religion || 'Hindu',
        caste: c.caste || user?.caste || prev.caste || '',
        subCaste: c.subCaste || user?.subCaste || prev.subCaste || '',
        gotra: c.gotra || user?.gotra || prev.gotra || '',
        kulam: c.kulam || user?.kulam || prev.kulam || '',

        // 3. Religious & Horoscope
        starNakshatra: horoDetails.starNakshatra || c.horoscope?.nakshatra || prev.starNakshatra || '',
        rasiMoonSign: horoDetails.rasiMoonSign || c.horoscope?.rasi || prev.rasiMoonSign || '',
        lagnamAscendant: horoDetails.lagnamAscendant || c.horoscope?.lagna || prev.lagnamAscendant || '',
        padam: horoDetails.padam || c.horoscope?.pada || prev.padam || '',
        manglikDosha: horoDetails.manglikDosha || c.horoscope?.chevvaiDosha || prev.manglikDosha || 'No Chevvai Dosha',
        birthTime: birthTimeVal || prev.birthTime || '',
        birthPlace: birthPlaceStr || prev.birthPlace || '',
        birthState: stateStr || prev.birthState || '',
        birthCountry: countryStr || prev.birthCountry || '',
        lat: Number.isFinite(Number(c.lat ?? c.latitude)) ? Number(c.lat ?? c.latitude) : prev.lat,
        lon: Number.isFinite(Number(c.lon ?? c.longitude)) ? Number(c.lon ?? c.longitude) : prev.lon,
        utcOffset: Number.isFinite(Number(c.utcOffset)) ? Number(c.utcOffset) : (prev.utcOffset ?? 5.5),
        coordLocked: Boolean(Number.isFinite(Number(c.lat ?? c.latitude)) && Number.isFinite(Number(c.lon ?? c.longitude))),
        horoscopeMatchingPreference: 'Must Match',

        // 4. Education & Career
        highestEducation: c.highestEducation || c.education || user?.highestEducation || user?.education || prev.highestEducation || '',
        degree: c.degree || c.highestEducation || c.education || prev.degree || '',
        occupation: c.occupation || user?.occupation || prev.occupation || '',
        jobTitle: c.jobTitle || c.occupation || user?.occupation || prev.jobTitle || '',
        annualIncome: c.annualIncome || user?.annualIncome || prev.annualIncome || '',
        workLocationCity: cityStr || prev.workLocationCity || '',
        workLocationState: stateStr || prev.workLocationState || '',
        workLocationCountry: countryStr || prev.workLocationCountry || 'India',

        // 5. Family Background
        fatherName: c.fatherName || user?.fatherName || prev.fatherName || '',
        motherName: c.motherName || user?.motherName || prev.motherName || '',
        nativePlace: c.nativePlace || cityStr || birthPlaceStr || prev.nativePlace || '',

        // 6. Location Details
        country: countryStr,
        state: stateStr,
        city: cityStr,
        district: c.district || cityStr || prev.district || '',
        currentResidence: c.currentResidence || cityStr || birthPlaceStr || prev.currentResidence || '',
        citizenship: 'Indian',
        residentialStatus: 'Citizen',

        // 7. Contact Information
        mobile: c.mobile || user?.mobile || prev.mobile || '',
        whatsappNumber: c.whatsappNumber || c.mobile || user?.mobile || prev.whatsappNumber || '',
        loginMobile: c.mobile || user?.mobile || prev.loginMobile || '',
        email: c.email || user?.email || prev.email || '',
        contactPerson: `${c.name || user?.name || prev.contactPerson || ''}`,
        contactPersonRelation: isSelf ? 'Self' : 'Astrologer / Manager',
        preferredContactMethod: 'WhatsApp & Direct Call',
        contactVisibility: 'Public',

        // 8. Security & Account
        profileVisibility: 'Public',
        termsAccepted: true,
        privacyAccepted: true,
      }));

      const starLabel = horoDetails.starNakshatra || c.horoscope?.nakshatra;
      const rasiLabel = horoDetails.rasiMoonSign || c.horoscope?.rasi;
      setAutofillSuccessMsg(
        tr(
          `Successfully gathered Astrojit details for ${c.name}!${starLabel ? ` Star: ${starLabel}, Rasi: ${rasiLabel}.` : ''}`,
          `Astrojit சுயவிவரத்திலிருந்து ${c.name} அவர்களின் விவரங்கள் வெற்றிகரமாக நிரப்பப்பட்டன!${starLabel ? ` நட்சத்திரம்: ${starLabel}, ராசி: ${rasiLabel}.` : ''}`,
          `Astrojit ಪ್ರೊಫೈಲ್‌ನಿಂದ ${c.name} ವಿವರಗಳನ್ನು ಯಶಸ್ವಿಯಾಗಿ ಭರ್ತಿ ಮಾಡಲಾಗಿದೆ!`,
          `Astrojit प्रोफाइल से ${c.name} के संबंधित विवरण सफलतापूर्वक भर दिए गए हैं!`
        )
      );
      setTimeout(() => setAutofillSuccessMsg(''), 6000);
      return;
    }

    if (fm) {
      const isBride = (fm.gender || '').toLowerCase().includes('bride') || (fm.relation || '').toLowerCase().includes('sister') || (fm.relation || '').toLowerCase().includes('daughter');
      const horoDetails = getHoroscopeDetailsFromProfile(fm);
      const calculatedAge = fm.age || calculateAgeFromDob(fm.dob) || '';
      const birthTimeVal = formatTimeForInput(fm.dobTime || '');
      const birthPlaceStr = fm.dobPlace || '';
      const cityStr = (birthPlaceStr ? birthPlaceStr.split(',')[0].trim() : '') || 'Chennai';
      const stateStr = (birthPlaceStr && birthPlaceStr.includes(',') ? birthPlaceStr.split(',')[1].trim() : 'Tamil Nadu');

      setFormData(prev => ({
        ...prev,
        profileCreatedBy: fm.relation === 'Sister' ? 'Brother' : fm.relation === 'Brother' ? 'Brother' : (fm.relation || 'Relative'),
        profileType: isBride ? 'Bride' : 'Groom',
        name: fm.name || '',
        gender: isBride ? 'Female' : 'Male',
        dob: fm.dob || '',
        age: calculatedAge,
        birthTime: birthTimeVal,
        birthPlace: birthPlaceStr,
        country: 'India',
        state: stateStr,
        city: cityStr,
        nativePlace: cityStr,
        currentResidence: cityStr,
        fatherName: fm.fatherName || user?.fatherName || '',
        motherName: fm.motherName || user?.motherName || '',
        mobile: fm.mobile || user?.mobile || '',
        whatsappNumber: fm.mobile || user?.mobile || '',
        loginMobile: user?.mobile || '',
        email: fm.email || '',
        occupation: fm.occupation || '',
        maritalStatus: fm.maritalStatus || 'Never Married',
        highestEducation: fm.highestEducation || '',
        contactPerson: `${user?.name || ''}`,
        contactPersonRelation: fm.relation || 'Relative',
        starNakshatra: horoDetails.starNakshatra || fm.horoscope?.nakshatra || '',
        rasiMoonSign: horoDetails.rasiMoonSign || fm.horoscope?.rasi || '',
        lagnamAscendant: horoDetails.lagnamAscendant || fm.horoscope?.lagna || '',
        padam: horoDetails.padam || fm.horoscope?.pada || '',
        manglikDosha: horoDetails.manglikDosha || fm.horoscope?.chevvaiDosha || 'No Chevvai Dosha',
        primaryPhotoUrl: fm.photoUrl || '',
        termsAccepted: true,
        privacyAccepted: true,
      }));

      setAutofillSuccessMsg(
        tr(
          `Successfully gathered details for ${fm.name} (${fm.relation}) from Astrojit family profile!`,
          `Astrojit குடும்ப சுயவிவரத்திலிருந்து ${fm.name} (${fm.relation}) விவரங்கள் பெறப்பட்டன!`,
          `Astrojit ಕುಟುಂಬ ಪ್ರೊಫೈಲ್‌ನಿಂದ ${fm.name} ವಿವರಗಳನ್ನು ಪಡೆಯಲಾಗಿದೆ!`,
          `Astrojit पारिवारिक प्रोफाइल से ${fm.name} के विवरण प्राप्त किए गए!`
        )
      );
      setTimeout(() => setAutofillSuccessMsg(''), 6000);
    }
  };

  // Add Family Member Modal Submit
  const handleCreateFamilyMember = async (e) => {
    e.preventDefault();
    try {
      const res = await API.addFamilyMember(newFamilyMember);
      if (res.success) {
        setFamilyModalOpen(false);
        await loadInitialData();
        setSelectedPersonId(res.familyMember.id);
        handleAutofillPerson(res.familyMember.id);
        setAutofillSuccessMsg(
          tr(
            `Family member ${newFamilyMember.name} added and horoscope computed!`,
            `குடும்ப உறுப்பினர் ${newFamilyMember.name} சேர்க்கப்பட்டு ஜாதகம் கணக்கிடப்பட்டது!`,
            `ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಲಾಗಿದೆ ಮತ್ತು ಜಾತಕ ಲೆಕ್ಕಹಾಕಲಾಗಿದೆ!`,
            `पारिवारिक सदस्य जोड़े गए एवं कुंडली गणना पूर्ण हुई!`
          )
        );
        setTimeout(() => setAutofillSuccessMsg(''), 6000);
      }
    } catch (err) {
      alert('Error adding family member: ' + err.message);
    }
  };

  // Wizard Profile Submission
  const handleRegisterProfileSubmit = async (e) => {
    if (e) e.preventDefault();
    setFormSubmitting(true);
    try {
      const res = await API.registerMatrimonyProfile(formData);
      if (res.success) {
        setRegisteredProfileResult(res.profile);
        setMyOwnProfile(res.profile);
        await loadInitialData();
      }
    } catch (err) {
      alert('Failed to register matrimony profile: ' + err.message);
    } finally {
      setFormSubmitting(false);
    }
  };

  // Helper: check whether a profile belongs to the logged-in user
  const isMyOwnMatrimonyProfile = (p) => {
    if (!p) return false;
    if (p.isOwner && user?.role !== 'company') return true;
    const ownIds = new Set([myOwnProfile?.id, myOwnProfile?.matrimonyId].filter(Boolean));
    if (ownIds.has(p.id) || ownIds.has(p.matrimonyId)) return true;
    if (user?.id && (p.clientId === user.id || p.userId === user.id)) return true;
    return false;
  };

  // Helper: determine if viewer can already view contact details (Public contact, Owner, Admin, Accepted Interest, or Unlocked)
  const isContactDirectlyVisible = (p) => {
    if (!p) return false;
    const pid = p.matrimonyId || p.id;
    const isOwner = isMyOwnMatrimonyProfile(p);
    if (isOwner || user?.role === 'company') return true;
    if (p.contactUnlocked === true || unlockedIds[pid] || unlockedIds[p.id]) return true;
    const hasAccepted = interests.some(
      (i) =>
        i.status === 'accepted' &&
        (i.toProfileId === pid || i.toProfileId === p.id || i.fromProfileId === pid || i.fromProfileId === p.id)
    );
    if (hasAccepted) return true;
    const profVis = String(p.profileVisibility || p.account?.profileVisibility || 'Public').toLowerCase();
    const contactPriv = String(p.contactPrivacy || p.contactVisibility || p.contact?.visibility || '').toLowerCase();
    return profVis !== 'private' && contactPriv === 'public';
  };

  // Send Interest
  const handleSendInterest = async (toProfileId) => {
    try {
      const fromId = myOwnProfile?.matrimonyId || myOwnProfile?.id || user?.id;
      if (!fromId) {
        alert(tr('Please register your Matrimony profile first before sending an interest.', 'விருப்பம் அனுப்புவதற்கு முன் முதலில் உங்கள் வரன் சுயவிவரத்தைப் பதிவு செய்யவும்.', 'ಆಸಕ್ತಿ ಕಳುಹಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ.', 'रुचि भेजने से पहले कृपया अपनी मैट्रिमोनी प्रोफाइल पंजीकृत करें।'));
        setActiveTab('register');
        return;
      }
      if (fromId === toProfileId || (myOwnProfile?.id && myOwnProfile.id === toProfileId)) {
        alert(tr('You cannot send an interest to your own profile.', 'உங்கள் சொந்த சுயவிவரத்திற்கு விருப்பம் அனுப்ப முடியாது.'));
        return;
      }
      setInterestBusyId(toProfileId);
      await API.sendMatrimonyInterest({
        fromProfileId: fromId,
        toProfileId,
        message: 'Namaste! We came across your matrimony profile and found strong alignment. Would love to connect and share horoscopes.',
      });
      alert(tr('Interest sent successfully to candidate!', 'விருப்பக் கோரிக்கை வெற்றிகரமாக அனுப்பப்பட்டது!', 'ಆಸಕ್ತಿಯ ವಿನಂತಿ ಯಶಸ್ವಿಯಾಗಿ ಕಳುಹಿಸಲಾಗಿದೆ!', 'रुचि अनुरोध सफलतापूर्वक भेजा गया!'));
      const [updatedInts, updatedShorts] = await Promise.all([
        API.getMatrimonyInterests().catch(() => interests),
        API.getMatrimonyShortlists().catch(() => shortlists),
      ]);
      setInterests(updatedInts || []);
      setShortlists(updatedShorts || []);
    } catch (err) {
      alert('Failed to send interest: ' + err.message);
    } finally {
      setInterestBusyId(null);
    }
  };

  // Accept / Reject / Withdraw Interest Request
  const handleUpdateInterestStatus = async (interestId, nextStatus) => {
    if (!interestId) return;
    try {
      setInterestBusyId(interestId);
      const res = await API.updateMatrimonyInterestStatus(interestId, nextStatus);
      if (res?.success) {
        const [updatedInts, updatedShorts, updatedProfs] = await Promise.all([
          API.getMatrimonyInterests().catch(() => []),
          API.getMatrimonyShortlists().catch(() => []),
          API.getMatrimonyProfiles().catch(() => null),
        ]);
        setInterests(updatedInts || []);
        setShortlists(updatedShorts || []);
        if (Array.isArray(updatedProfs)) {
          const activeProfs = updatedProfs
            .filter((p) => !p.status || p.status === 'active')
            .sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
          setProfiles(activeProfs);
        }
      }
    } catch (err) {
      alert(err?.message || tr('Failed to update interest status', 'விருப்ப நிலையை மாற்ற முடியவில்லை'));
    } finally {
      setInterestBusyId(null);
    }
  };

  // Toggle Shortlist Bookmark (Add or Remove/Reject from Shortlist)
  const handleToggleShortlist = async (profileId) => {
    try {
      await API.toggleMatrimonyShortlist({
        userId: user?.id,
        profileId,
      });
      const updatedShorts = await API.getMatrimonyShortlists();
      setShortlists(updatedShorts || []);
    } catch (err) {
      alert('Error updating shortlist: ' + err.message);
    }
  };

  // Open Contact Modal (directly if Public/Owner/Accepted/Unlocked; else unlock via backend)
  const handleUnlockContact = async (profile) => {
    if (!profile) return;
    const pid = profile.matrimonyId || profile.id;
    const rawMob = String(profile.mobile || profile.contact?.mobile || '');
    const alreadyUnmasked = isContactDirectlyVisible(profile) && !rawMob.includes('*');

    if (alreadyUnmasked) {
      setContactModal({
        isOpen: true,
        profile: {
          ...profile,
          contactUnlocked: true,
          mobile: profile.mobile || profile.contact?.mobile || '',
          whatsappNumber: profile.whatsappNumber || profile.contact?.whatsapp || profile.mobile || '',
          email: profile.email || profile.contact?.email || '',
        },
      });
      return;
    }

    try {
      const res = await API.unlockMatrimonyContact(pid);
      if (res?.success) {
        setUnlockedIds((prev) => ({
          ...prev,
          [pid]: true,
          ...(profile.id ? { [profile.id]: true } : {}),
        }));
        const unmaskedMobile = res.contact?.mobile || profile.mobile || profile.contact?.mobile;
        const unmaskedWhatsapp = res.contact?.whatsapp || profile.whatsappNumber || profile.contact?.whatsapp;
        const unmaskedEmail = res.contact?.email || profile.email || profile.contact?.email;
        setProfiles((prev) =>
          prev.map((item) => {
            const itemPid = item.matrimonyId || item.id;
            if (itemPid !== pid && item.id !== profile.id) return item;
            return {
              ...item,
              contactUnlocked: true,
              photoProtected: false,
              mobile: unmaskedMobile,
              whatsappNumber: unmaskedWhatsapp,
              email: unmaskedEmail,
              contact: {
                ...(item.contact || {}),
                mobile: unmaskedMobile,
                whatsapp: unmaskedWhatsapp,
                email: unmaskedEmail,
              },
            };
          })
        );
        setContactModal({
          isOpen: true,
          profile: {
            ...profile,
            contactUnlocked: true,
            photoProtected: false,
            mobile: unmaskedMobile,
            whatsappNumber: unmaskedWhatsapp,
            email: unmaskedEmail,
          },
        });
      }
    } catch (err) {
      alert(err?.message || 'Unable to unlock contact');
    }
  };

  const handleReportProfile = async (profile) => {
    const pid = profile.matrimonyId || profile.id;
    const reason = window.prompt(
      tr('Reason for reporting this profile (e.g. Fake details, Wrong photo, Spam):', 'இந்த சுயவிவரத்தைப் புகாரளிக்கும் காரணம்:'),
      'Suspicious / Fake Details'
    );
    if (!reason || !reason.trim()) return;
    try {
      await API.reportMatrimonyProfile(pid, reason.trim());
      alert(tr('Report submitted to Astrojit Super Admin for review.', 'புகார் அஸ்ட்ரோஜித் நிர்வாகத்திற்கு அனுப்பப்பட்டது.'));
    } catch (err) {
      alert(err?.message || 'Failed to submit report');
    }
  };

  const validateWizardStep = (step) => {
    const missing = [];
    const digitsOf = (v) => String(v || '').replace(/\D/g, '');

    if (step === 1) {
      if (!String(formData.profileCreatedBy || '').trim()) missing.push(tr('Profile Created By', 'பதிவு செய்பவர்'));
      if (!String(formData.profileType || '').trim()) missing.push(tr('Bride / Groom', 'மணமகள் / மணமகன்'));
      if (digitsOf(formData.loginMobile || formData.mobile).length < 10) {
        missing.push(tr('Valid 10-Digit Mobile Number', 'சரியான 10 இலக்க மொபைல் எண்'));
      }
    } else if (step === 2) {
      if (!String(formData.name || '').trim()) missing.push(tr('Candidate Full Name', 'முழுப் பெயர்'));
      if (!String(formData.gender || '').trim()) missing.push(tr('Gender', 'பாலினம்'));
      if (!String(formData.dob || '').trim()) missing.push(tr('Date of Birth', 'பிறந்த தேதி'));
      if (!String(formData.height || '').trim()) missing.push(tr('Height', 'உயரம்'));
      if (!String(formData.maritalStatus || '').trim()) missing.push(tr('Marital Status', 'திருமண நிலை'));
    } else if (step === 3) {
      if (!String(formData.religion || '').trim()) missing.push(tr('Religion', 'மதம்'));
      if (!String(formData.caste || '').trim()) missing.push(tr('Caste', 'சாதி'));
    } else if (step === 4) {
      if (!String(formData.birthTime || '').trim()) missing.push(tr('Birth Time', 'பிறந்த நேரம்'));
      if (!String(formData.birthPlace || '').trim()) missing.push(tr('Birth Place', 'பிறந்த ஊர்'));
    } else if (step === 5) {
      if (!String(formData.highestEducation || formData.degree || '').trim()) missing.push(tr('Highest Education / Degree', 'கல்வித் தகுதி'));
      if (!String(formData.occupation || '').trim()) missing.push(tr('Occupation', 'தொழில்'));
    } else if (step === 6) {
      if (!String(formData.fatherName || '').trim()) missing.push(tr("Father's Name", 'தந்தையின் பெயர்'));
      if (!String(formData.motherName || '').trim()) missing.push(tr("Mother's Name", 'தாயாரின் பெயர்'));
      if (!String(formData.nativePlace || '').trim()) missing.push(tr('Native Place', 'சொந்த ஊர்'));
    } else if (step === 7) {
      if (!String(formData.state || '').trim()) missing.push(tr('State', 'மாநிலம்'));
      if (!String(formData.city || '').trim()) missing.push(tr('City', 'நகரம்'));
    } else if (step === 9) {
      if (digitsOf(formData.mobile || formData.loginMobile).length < 10) {
        missing.push(tr('Valid 10-Digit Contact Mobile Number', 'சரியான 10 இலக்க தொடர்பு எண்'));
      }
      if (!String(formData.contactPerson || '').trim()) missing.push(tr('Contact Person Name', 'தொடர்பு நபர் பெயர்'));
    } else if (step === 10) {
      if (!formData.termsAccepted) missing.push(tr('Accept Terms & Privacy Policy', 'விதிமுறைகள் & தனியுரிமை ஒப்புதல்'));
    }

    if (missing.length > 0) {
      setWizardError(
        `${tr('Please fill mandatory fields before continuing:', 'தொடர்வதற்கு முன் கட்டாய விவரங்களை நிரப்பவும்:')} ${missing.join(', ')}`
      );
      return false;
    }
    setWizardError('');
    return true;
  };

  const handleNextWizardStep = () => {
    if (validateWizardStep(wizardStep)) {
      setWizardStep((prev) => Math.min(10, prev + 1));
    }
  };

  const handleStepPillClick = (targetStep) => {
    if (targetStep <= wizardStep) {
      setWizardError('');
      setWizardStep(targetStep);
      return;
    }
    for (let s = wizardStep; s < targetStep; s += 1) {
      if (!validateWizardStep(s)) {
        setWizardStep(s);
        return;
      }
    }
    setWizardError('');
    setWizardStep(targetStep);
  };

  // Toggle a profile in the 2-profile Matchmaking selector (max 2 profiles)
  const handleToggleSelectForMatch = (profile) => {
    const pid = profile.matrimonyId || profile.id;
    setSelectedForMatch((prev) => {
      const exists = prev.some((item) => (item.matrimonyId || item.id) === pid);
      if (exists) {
        return prev.filter((item) => (item.matrimonyId || item.id) !== pid);
      }
      if (prev.length >= 2) {
        // Replace the oldest selection so selecting a new pair is effortless
        return [prev[1], profile];
      }
      return [...prev, profile];
    });
  };

  // Enrich any Matrimony profile with exact Thirukanitha Star, Rasi, Pada, Lagna & Coordinates
  // (Identical to Marriage Matchmaking Portal so 10 Poruthams & 36 Gunas match 100%)
  const enrichProfileForMatch = (p) => {
    if (!p?.dob) return p;
    try {
      let dobIso = String(p.dob).trim();
      const dmy = dobIso.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
      if (dmy) dobIso = `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
      const rawTime = String(p.dobTime || p.birthTime || p.tob || p.time || '12:00').trim();
      let dobTime = '12:00';
      const ampm = rawTime.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
      if (ampm) {
        let hr = parseInt(ampm[1], 10);
        if (ampm[3].toUpperCase() === 'PM' && hr < 12) hr += 12;
        if (ampm[3].toUpperCase() === 'AM' && hr === 12) hr = 0;
        dobTime = `${String(hr).padStart(2, '0')}:${ampm[2]}`;
      } else if (/^\d{1,2}:\d{2}/.test(rawTime)) {
        const parts = rawTime.match(/^(\d{1,2}):(\d{2})/);
        dobTime = `${parts[1].padStart(2, '0')}:${parts[2]}`;
      }
      const place = p.dobPlace || p.birthPlace || p.pob || p.city || 'Chennai';
      const coords = lookupCoordinates(place, p.birthState || p.state || 'Tamil Nadu', p.birthCountry || p.country || 'India');
      const lat = Number.isFinite(Number(p.lat ?? p.latitude)) ? Number(p.lat ?? p.latitude) : (coords?.latDec || 13.0827);
      const lon = Number.isFinite(Number(p.lon ?? p.longitude)) ? Number(p.lon ?? p.longitude) : (coords?.lonDec || 80.2707);
      const utcOffset = Number.isFinite(Number(p.utcOffset ?? p.tz)) ? Number(p.utcOffset ?? p.tz) : (coords?.tz || 5.5);
      const h = calculateThirukanithaHoroscope({
        name: p.fullName || p.name || 'Native',
        dob: dobIso,
        dobTime,
        city: place,
        placeName: place,
        lat,
        lon,
        utcOffset,
      });
      const nakEn = h?.summary?.nakshatraEn || (typeof h?.summary?.moonNak === 'number' ? NAKSHATRAS[h.summary.moonNak]?.en : '');
      const rasiEn = h?.summary?.moonSignEn || (typeof h?.summary?.moonRasi === 'number' ? RASHIS[h.summary.moonRasi]?.en : '');
      const lagnaEn = h?.summary?.lagnaEn || (typeof h?.summary?.lagnaRasi === 'number' ? RASHIS[h.summary.lagnaRasi]?.en : '');
      const padaNum = Number(h?.summary?.pada || h?.summary?.moonPada) || 1;
      if (nakEn) {
        return {
          ...p,
          dob: dobIso,
          dobTime,
          birthTime: dobTime,
          time: dobTime,
          lat,
          lon,
          utcOffset,
          star: nakEn,
          nakshatra: nakEn,
          starNakshatra: nakEn,
          pada: padaNum,
          padam: padaNum,
          rasi: rasiEn || p.rasi,
          rashi: rasiEn || p.rasi,
          moonSign: rasiEn || p.rasiMoonSign,
          rasiMoonSign: rasiEn || p.rasiMoonSign,
          lagna: lagnaEn || p.lagna,
          lagnamAscendant: lagnaEn || p.lagnamAscendant,
        };
      }
    } catch {}
    return p;
  };

  // Run full Poruthams & Dosha Analysis for two explicitly selected profiles
  const handleMatchTwoProfiles = async (profileA, profileB) => {
    if (!profileA || !profileB) return;
    const isABride = (profileA.profileType || profileA.gender || '').toLowerCase().includes('bride') || (profileA.gender || '').toLowerCase().includes('female');
    const isBBride = (profileB.profileType || profileB.gender || '').toLowerCase().includes('bride') || (profileB.gender || '').toLowerCase().includes('female');

    let boy = profileA;
    let girl = profileB;
    if (isABride && !isBBride) {
      girl = profileA;
      boy = profileB;
    } else if (!isABride && isBBride) {
      boy = profileA;
      girl = profileB;
    }

    setCompatibilityModal({
      isOpen: true,
      loading: true,
      result: null,
      candidate: girl,
    });

    try {
      const enrichedBoy = enrichProfileForMatch(boy);
      const enrichedGirl = enrichProfileForMatch(girl);
      const data = await API.checkMatrimonyCompatibility({
        boyProfileId: boy?.matrimonyId || boy?.id,
        girlProfileId: girl?.matrimonyId || girl?.id,
        boyData: enrichedBoy,
        girlData: enrichedGirl,
      });

      setCompatibilityModal({
        isOpen: true,
        loading: false,
        result: data,
        candidate: girl,
      });
    } catch (err) {
      console.error('Two-profile compatibility error:', err);
      alert('Could not calculate compatibility: ' + err.message);
      setCompatibilityModal(prev => ({ ...prev, loading: false, isOpen: false }));
    }
  };

  // Compatibility Check (matches candidate strictly against logged-in user's own profile / birth data)
  const handleCheckCompatibility = async (candidate) => {
    const candId = candidate?.matrimonyId || candidate?.id;
    const ownId = myOwnProfile?.matrimonyId || myOwnProfile?.id;
    const isCandidateBride =
      (candidate.profileType || '').toLowerCase().includes('bride') ||
      (candidate.gender || '').toLowerCase() === 'female';

    let myProfile = null;
    if (myOwnProfile && ownId !== candId) {
      myProfile = myOwnProfile;
    } else if (autofillSources?.client?.dob) {
      const c = autofillSources.client;
      myProfile = {
        id: c.id,
        name: c.name || user?.name || 'You',
        gender: c.gender === 'Bride' ? 'Female' : 'Male',
        profileType: c.gender || (isCandidateBride ? 'Groom' : 'Bride'),
        dob: c.dob,
        birthTime: c.dobTime || '06:30',
        birthPlace: c.dobPlace || c.city || 'Chennai, India',
        lat: c.lat,
        lon: c.lon,
        utcOffset: c.utcOffset,
      };
    } else if (user?.dob) {
      myProfile = {
        id: user.id,
        name: user.name || 'You',
        gender: user.gender || (isCandidateBride ? 'Male' : 'Female'),
        profileType: user.gender === 'female' ? 'Bride' : 'Groom',
        dob: user.dob,
        birthTime: user.dobTime || '06:30',
        birthPlace: user.dobPlace || user.city || 'Chennai, India',
        lat: user.lat,
        lon: user.lon,
        utcOffset: user.utcOffset,
      };
    } else if (user?.role === 'company') {
      // For Super Admin previewing without a personal profile, match against an opposite-gender profile
      myProfile = profiles.find((p) => {
        const pid = p.matrimonyId || p.id;
        if (pid === candId) return false;
        const pIsBride = (p.profileType || '').toLowerCase().includes('bride') || (p.gender || '').toLowerCase() === 'female';
        return pIsBride !== isCandidateBride;
      }) || null;
    }

    if (!myProfile) {
      alert(
        tr(
          'Please register your Matrimony profile first, or select any 2 profiles using "Select to Match" to compare Poruthams & Dosha.',
          'பொருத்தம் பார்க்க முதலில் உங்கள் வரன் சுயவிவரத்தைப் பதிவு செய்யவும் அல்லது "பொருத்தத்திற்கு தேர்ந்தெடு" மூலம் 2 வரன்களைத் தேர்ந்தெடுக்கவும்.',
          'ಹೊಂದಾಣಿಕೆ ಪರಿಶೀಲಿಸಲು ಮೊದಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ ಅಥವಾ 2 ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
          'मिलान देखने के लिए पहले अपनी प्रोफाइल पंजीकृत करें या 2 प्रोफाइल चुनें।'
        )
      );
      return;
    }

    setCompatibilityModal({
      isOpen: true,
      loading: true,
      result: null,
      candidate,
    });

    try {
      const boy = isCandidateBride ? myProfile : candidate;
      const girl = isCandidateBride ? candidate : myProfile;
      const enrichedBoy = enrichProfileForMatch(boy);
      const enrichedGirl = enrichProfileForMatch(girl);

      const data = await API.checkMatrimonyCompatibility({
        boyProfileId: boy?.matrimonyId || boy?.id,
        girlProfileId: girl?.matrimonyId || girl?.id,
        boyData: enrichedBoy,
        girlData: enrichedGirl,
      });

      setCompatibilityModal({
        isOpen: true,
        loading: false,
        result: data,
        candidate,
      });
    } catch (err) {
      console.error('Compatibility error:', err);
      alert('Could not calculate compatibility: ' + err.message);
      setCompatibilityModal(prev => ({ ...prev, loading: false, isOpen: false }));
    }
  };

  // Filtered Profiles
  const filteredProfiles = profiles.filter(p => {
    if (genderFilter !== 'All') {
      const type = (p.profileType || p.gender || '').toLowerCase();
      if (genderFilter === 'Brides' && !type.includes('bride') && !type.includes('female')) return false;
      if (genderFilter === 'Grooms' && !type.includes('groom') && !type.includes('male')) return false;
    }
    if (casteFilter !== 'All') {
      const pCaste = (p.caste || '').toLowerCase();
      const filterTokens = casteFilter.toLowerCase().split(/[/-]/).map((s) => s.trim()).filter((s) => s.length >= 3);
      const matched = pCaste.includes(casteFilter.toLowerCase()) || filterTokens.some((tok) => pCaste.includes(tok));
      if (!matched) return false;
    }
    if (nakshatraFilter !== 'All' && !(p.starNakshatra || p.nakshatra || '').toLowerCase().includes(nakshatraFilter.toLowerCase())) {
      return false;
    }
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const match = (p.name || '').toLowerCase().includes(q) ||
        (p.matrimonyId || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        (p.occupation || '').toLowerCase().includes(q) ||
        (p.highestEducation || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  // Calculate completeness progress for registration form
  const computeCurrentCompleteness = () => {
    let score = 20;
    if (formData.name && formData.dob) score += 10;
    if (formData.starNakshatra && formData.rasiMoonSign) score += 15;
    if (formData.highestEducation && formData.occupation) score += 15;
    if (formData.fatherName && formData.motherName) score += 15;
    if (formData.partnerAgeMin && formData.partnerEducation) score += 10;
    if (formData.mobile && formData.email) score += 15;
    return Math.min(100, score);
  };

  return (
    <div className={`space-y-4 sm:space-y-6 ${isModal ? 'max-h-[88vh] overflow-y-auto p-1' : ''}`}>
      {/* Top Header Card */}
      {!hideHeroBanner && (
        <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 rounded-3xl p-5 sm:p-7 text-white shadow-xl relative overflow-hidden">
        {isModal && onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer transition-all"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider bg-white/20 backdrop-blur-md px-3 py-1 rounded-full border border-white/30">
                {tr('VEDIC MATRIMONY & JATHAGAM', 'வைதீக திருமணத் தகவல் மையம்', 'ವೈದಿಕ ಮ್ಯಾಟ್ರಿಮೋನಿ & ಜಾತಕ', 'वैदिक मैट्रिमोनी एवं कुंडली')}
              </span>
              <span className="text-[11px] font-bold bg-amber-300 text-slate-950 px-3 py-1 rounded-full flex items-center gap-1 shadow-xs">
                <Sparkles className="w-3.5 h-3.5" /> {tr('10 Poruthams & 36 Gunas Verified', '10 பொருத்தங்கள் & 36 குணங்கள் சரிபார்க்கப்பட்டது', '10 ಹೊಂದಾಣಿಕೆಗಳು & 36 ಗುಣಗಳು', '10 पोरुथम एवं 36 गुण सत्यापित')}
              </span>
              <span className="text-[11px] font-bold bg-emerald-400 text-slate-950 px-2.5 py-1 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> {tr('100% Privacy Control', '100% பாதுகாப்பு', '100% ಗೌಪ್ಯತೆ ರಕ್ಷಣೆ', '100% गोपनीयता संरक्षण')}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">
              {tr('Astrojit Vedic Matrimony Portal', 'அஸ்ட்ரோஜித் வைதீக திருமணத் தகவல் மையம்', 'ಆಸ್ಟ್ರೋಜಿತ್ ವೈದಿಕ ವಿವಾಹ ಪೋರ್ಟಲ್', 'एस्ट्रोजित वैदिक विवाह पोर्टल')}
            </h1>
            <p className="text-xs sm:text-sm text-rose-50 leading-relaxed font-medium">
              {tr(
                'Connect with verified life partners with authentic 10 Poruthams & 36 Gunas Vedic alignment. Direct profile registration & family member integration.',
                'உங்கள் குடும்ப உறுப்பினர்களுக்கான மங்களகரமான வரன்களை 10 பொருத்தங்கள் மற்றும் 36 குணங்கள் துல்லிய அஷ்டகூட ஆய்வுடன் கண்டறியுங்கள்.',
                'ನಿಖರ 10 ಹೊಂದಾಣಿಕೆಗಳು ಮತ್ತು 36 ಗುಣಗಳ ಆಧಾರದ ಮೇಲೆ ಪರಿಶೀಲಿತ ಜೀವನ ಸಂಗಾತಿಯನ್ನು ಕಂಡುಕೊಳ್ಳಿ.',
                '10 पोरुथम एवं 36 गुण वैदिक मिलान के साथ सुयोग्य वर-वधू खोजें। परिवार के सदस्यों का त्वरित पंजीकरण।'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => { setActiveTab('register'); setWizardStep(1); }}
              className="px-4 py-2.5 bg-white dark:bg-[#1E1815] text-rose-700 dark:text-rose-400 hover:bg-rose-50 rounded-xl text-xs font-black shadow-md flex items-center gap-2 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {tr('Register New Profile', 'புதிய வரன் பதிவு செய்க', 'ಹೊಸ ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ', 'नई प्रोफाइल पंजीकृत करें')}
            </button>
            <button
              onClick={() => setActiveTab('family')}
              className="px-3.5 py-2.5 bg-white/20 hover:bg-white/30 backdrop-blur-sm border border-white/30 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Users className="w-4 h-4" />
              {tr('Family Members', 'குடும்ப உறுப்பினர்கள்', 'ಕುಟುಂಬ ಸದಸ್ಯರು', 'पारिवारिक सदस्य')}
            </button>
          </div>
        </div>

        {/* Portal Navigation Pills */}
        <div className="flex items-center gap-2 mt-5 pt-4 border-t border-white/20 overflow-x-auto pb-1 text-xs font-bold">
          <button
            onClick={() => setActiveTab('browse')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'browse'
                ? 'bg-white dark:bg-[#1E1815] text-rose-900 dark:text-rose-300 shadow-md font-black'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Search className="w-4 h-4" />
            {tr('Browse Profiles', 'வரன் தேடல்', 'ವರನ್ ಹುಡುಕಾಟ', 'वर-वधू खोजें')}
            <span className="ml-1 px-1.5 py-0.2 bg-rose-200 text-rose-900 dark:text-rose-300 rounded-full text-[10px]">
              {profiles.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('register')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'register'
                ? 'bg-white dark:bg-[#1E1815] text-rose-900 dark:text-rose-300 shadow-md font-black'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <FileText className="w-4 h-4" />
            {tr('10-Step Registration', 'வரன் பதிவு', 'ಹಂತ-ಹಂತದ ನೋಂದಣಿ', 'पंजीकरण फॉर्म')}
          </button>

          <button
            onClick={() => setActiveTab('family')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'family'
                ? 'bg-white dark:bg-[#1E1815] text-rose-900 dark:text-rose-300 shadow-md font-black'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Users className="w-4 h-4" />
            {tr('Family & Autofill', 'குடும்பம் & தானியங்கு நிரப்புதல்', 'ಕುಟುಂಬ & ಸ್ವಯಂ ಭರ್ತಿ', 'परिवार एवं स्वतः भरण')}
            <span className="ml-1 px-1.5 py-0.2 bg-amber-200 dark:bg-amber-900/50 text-amber-950 dark:text-amber-200 rounded-full text-[10px]">
              {(autofillSources?.familyMembers || []).length + 1}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('interests')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'interests'
                ? 'bg-white dark:bg-[#1E1815] text-rose-900 dark:text-rose-300 shadow-md font-black'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Heart className="w-4 h-4" />
            {tr('Interests & Shortlists', 'விருப்பங்கள் & சேமித்தவை', 'ಆಸಕ್ತಿಗಳು & ಉಳಿಸಿದವು', 'रुचियां व पसंदीदा')}
            <span className="ml-1 px-1.5 py-0.2 bg-pink-200 text-pink-950 rounded-full text-[10px]">
              {shortlists.length}
            </span>
          </button>
        </div>
      </div>
      )}

      {/* Success Notification Banner */}
      {autofillSuccessMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700/60 text-emerald-900 dark:text-emerald-300 p-4 rounded-2xl flex items-center justify-between shadow-xs animate-in fade-in duration-200">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-xs sm:text-sm font-bold">{autofillSuccessMsg}</p>
          </div>
          <button onClick={() => setAutofillSuccessMsg('')} className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 text-xs font-bold cursor-pointer">
            {tr('Dismiss', 'நீக்குக', 'ಮುಚ್ಚಿ', 'हटाएं')}
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: BROWSE PROFILES */}
      {/* ========================================================================= */}
      {activeTab === 'browse' && (
        <div className="space-y-4 sm:space-y-5">
          {/* Filters Bar */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder={tr(
                    'Search by name, profession, city, Matrimony ID...',
                    'பெயர், தொழில், ஊர், வரன் ஐடி தேடுக...',
                    'ಹೆಸರು, ವೃತ್ತಿ, ಊರು ಅಥವಾ ಐಡಿ ಮೂಲಕ ಹುಡುಕಿ...',
                    'नाम, पेशा, शहर या विवाह आईडी से खोजें...'
                  )}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs focus:ring-2 focus:ring-rose-400 focus:outline-hidden"
                />
              </div>

              {/* Filter Controls */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {/* Gender / Profile Type */}
                <div className="flex items-center bg-slate-100 dark:bg-stone-800/80 p-1 rounded-xl">
                  {['All', 'Brides', 'Grooms'].map((g) => (
                    <button
                      key={g}
                      onClick={() => setGenderFilter(g)}
                      className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                        genderFilter === g
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100'
                      }`}
                    >
                      {g === 'All' 
                        ? tr('All', 'அனைத்தும்', 'ಎಲ್ಲವೂ', 'सभी') 
                        : g === 'Brides' 
                        ? tr('Brides', 'மணமகள்', 'ವಧು', 'वधू') 
                        : tr('Grooms', 'மணமகன்', 'ವರ', 'वर')}
                    </button>
                  ))}
                </div>

                {/* Caste Filter */}
                <select
                  value={casteFilter}
                  onChange={(e) => setCasteFilter(e.target.value)}
                  className="px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-700 dark:text-stone-300 font-medium focus:outline-hidden max-w-[195px]"
                >
                  <option value="All">{tr('All Castes', 'அனைத்து சாதி / சமூகம்', 'ಎಲ್ಲಾ ಜಾತಿಗಳು', 'सभी जातियां')}</option>
                  {CASTE_GROUPS.map((grp, gi) => (
                    <optgroup key={gi} label={lang === 'ta' ? grp.groupTa : grp.groupEn}>
                      {grp.items.map((opt) => {
                        const val = getOptionValue(opt);
                        return (
                          <option key={val} value={val}>
                            {getOptionLabel(opt, lang)}
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>

                {/* Star Filter */}
                <select
                  value={nakshatraFilter}
                  onChange={(e) => setNakshatraFilter(e.target.value)}
                  className="px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] text-slate-700 dark:text-stone-300 font-medium focus:outline-hidden"
                >
                  <option value="All">{tr('All Nakshatras', 'அனைத்து நட்சத்திரங்கள்', 'ಎಲ್ಲಾ ನಕ್ಷತ್ರಗಳು', 'सभी नक्षत्र')}</option>
                  {NAKSHATRA_OPTIONS.map((n) => (
                    <option key={n} value={n}>{formatNakshatra(n, lang)}</option>
                  ))}
                </select>

                <button
                  onClick={loadInitialData}
                  className="p-2 border border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100 rounded-xl hover:bg-slate-50 dark:hover:bg-stone-800 transition-colors"
                  title={tr('Refresh', 'புதுப்பிக்க', 'ನವೀಕರಿಸಿ', 'रिफ्रेश')}
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Status Bar */}
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-stone-400 pt-2 border-t border-slate-100 dark:border-stone-800">
              <span className="font-semibold text-slate-700 dark:text-stone-300">
                {tr(
                  `Showing ${filteredProfiles.length} verified matrimony profiles`,
                  `காண்பிக்கப்படும் வரன்கள்: ${filteredProfiles.length}`,
                  `${filteredProfiles.length} ಪರಿಶೀಲಿತ ಪ್ರೊಫೈಲ್‌ಗಳು`,
                  `प्रदर्शित सत्यापित प्रोफाइलें: ${filteredProfiles.length}`
                )}
              </span>
              <span className="flex items-center gap-1.5 text-rose-600 font-bold">
                <Sparkles className="w-3.5 h-3.5" /> {tr('Thirukanitha Panchangam Verified', 'திருக்கணிதப் பஞ்சாங்க சான்றளிக்கப்பட்டது', 'ತಿರುಕಣಿತ ಪಂಚಾಂಗ ಪರಿಶೀಲಿತ', 'थिरुकणिता पंचांग सत्यापित')}
              </span>
            </div>
          </div>

          {/* Profiles Grid */}
          {loadingProfiles ? (
            <div className="p-12 text-center bg-white dark:bg-[#1E1815] rounded-3xl border border-slate-200 dark:border-stone-700">
              <Sparkles className="w-8 h-8 text-rose-500 animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500 dark:text-stone-400 font-bold">
                {tr('Loading Matrimony Profiles...', 'வரன்கள் பதிவேற்றப்படுகின்றன...', 'ಪ್ರೊಫೈಲ್‌ಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...', 'प्रोफाइलें लोड हो रही हैं...')}
              </p>
            </div>
          ) : filteredProfiles.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-[#1E1815] rounded-3xl border border-slate-200 dark:border-stone-700 space-y-3">
              <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-600 flex items-center justify-center mx-auto">
                <Search className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-stone-100">
                {tr('No Matrimony Profiles Match the Filter', 'பொருத்தமான வரன்கள் இல்லை', 'ಯಾವುದೇ ಪ್ರೊಫೈಲ್ ಕಂಡುಬಂದಿಲ್ಲ', 'कोई प्रोफाइल नहीं मिली')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                {tr('Try broadening your search criteria or register a new candidate.', 'வடிப்பானை மாற்றி அமைக்கவும் அல்லது புதிய வரனை பதிவு செய்யவும்.', 'ಶೋಧಕಗಳನ್ನು ಬದಲಿಸಿ ಅಥವಾ ಹೊಸ ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ.', 'कृपया फिल्टर बदलें या नया पंजीकरण करें।')}
              </p>
              <button
                onClick={() => { setSearchTerm(''); setGenderFilter('All'); setCasteFilter('All'); setNakshatraFilter('All'); }}
                className="px-4 py-2 bg-rose-600 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                {tr('Reset Filters', 'வடிப்பான்களை மீட்டமைக்க', 'ಫಿಲ್ಟರ್ ಮರುಹೊಂದಿಸಿ', 'फिल्टर रीसेट करें')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProfiles.map((p) => {
                const pid = p.matrimonyId || p.id;
                const pIds = new Set([p.id, p.matrimonyId].filter(Boolean));
                const isShortlisted = shortlists.some((s) => pIds.has(s.profileId));
                const isSelectedForMatch = selectedForMatch.some((item) => (item.matrimonyId || item.id) === pid);
                const isBride = (p.profileType || p.gender || '').toLowerCase().includes('bride') || (p.gender || '').toLowerCase().includes('female');
                const isOwner = isMyOwnMatrimonyProfile(p);
                const isPrivateProfile = /private|request|hidden/i.test(String(p.profileVisibility || p.account?.profileVisibility || 'Public'));
                const isContactPublic = !isPrivateProfile && String(p.contactPrivacy || p.contactVisibility || p.contact?.visibility || '').toLowerCase() === 'public';
                const relatedInterests = interests.filter((i) => pIds.has(i.toProfileId) || pIds.has(i.fromProfileId));
                const receivedPendingInt = relatedInterests.find((i) => i.direction === 'received' && i.status === 'pending');
                const acceptedInt = relatedInterests.find((i) => i.status === 'accepted');
                const sentPendingInt = relatedInterests.find((i) => i.direction === 'sent' && i.status === 'pending');
                const isUnlocked = isContactDirectlyVisible(p);
                const blurPhoto = !isOwner && (
                  p.photoProtected !== undefined
                    ? Boolean(p.photoProtected)
                    : (/blur|private|accepted/i.test(String(p.photoPrivacy || '')) && !isUnlocked)
                );

                return (
                  <div
                    key={pid}
                    className={`bg-white dark:bg-[#1E1815] border rounded-3xl overflow-hidden shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between group ${
                      isSelectedForMatch
                        ? 'border-rose-500 ring-2 ring-rose-400/70'
                        : p.isFeatured
                        ? 'border-amber-400 dark:border-amber-600 ring-1 ring-amber-300/60'
                        : 'border-slate-200/90 dark:border-stone-700'
                    }`}
                  >
                    {/* Top Image & Header */}
                    <div>
                      <div className="relative h-56 sm:h-64 bg-slate-100 dark:bg-stone-800/80 overflow-hidden">
                        <img
                          src={getMatrimonyPhoto(p)}
                          onError={handleMatrimonyPhotoError(p)}
                          alt={p.name}
                          className={`w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 ${blurPhoto ? 'blur-md scale-110' : ''}`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-black/20" />

                        {/* Top Badges */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full text-white backdrop-blur-md border ${
                              isBride ? 'bg-pink-600/90 border-pink-400' : 'bg-indigo-600/90 border-indigo-400'
                            }`}>
                              {isBride ? tr('Bride', 'மணமகள்', 'ವಧು', 'वधू') : tr('Groom', 'மணமகன்', 'ವರ', 'वर')}
                            </span>
                            {p.isFeatured && (
                              <span className="text-[9.5px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-500 text-white border border-amber-300 shadow-xs">
                                ★ FEATURED
                              </span>
                            )}
                            {isPrivateProfile ? (
                              <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-amber-900/85 text-amber-200 border border-amber-400/50">
                                🔒 {tr('Private', 'தனிப்பட்ட')}
                              </span>
                            ) : (
                              <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-900/75 text-emerald-200 border border-emerald-400/40">
                                🌐 {tr('Public', 'பொது')}
                              </span>
                            )}
                            {blurPhoto && (
                              <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-slate-900/75 text-amber-200 border border-white/20">
                                🔒 {tr('Protected Photo', 'பாதுகாக்கப்பட்ட படம்')}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleReportProfile(p)}
                              className="p-1.5 rounded-full bg-slate-900/50 hover:bg-rose-600 text-white backdrop-blur-md transition-all cursor-pointer"
                              title={tr('Report profile', 'புகாரளி')}
                            >
                              <AlertCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleToggleShortlist(pid)}
                              className={`p-2 rounded-full backdrop-blur-md transition-all cursor-pointer ${
                                isShortlisted
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-slate-900/60 text-white hover:bg-slate-900/90'
                              }`}
                              title={tr('Shortlist profile', 'சேமிக்க', 'ಉಳಿಸಿ', 'पसंदीदा में जोड़ें')}
                            >
                              <Bookmark className={`w-4 h-4 ${isShortlisted ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>

                        {/* Bottom Overlay Info on Photo */}
                        <div className="absolute bottom-3 left-3 right-3 text-white">
                          <div className="flex items-center gap-1.5 text-[10px] text-amber-300 font-bold">
                            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                            <span>{tr('ID', 'எண்', 'ಐಡಿ', 'आईडी')}: {p.matrimonyId || p.id}</span>
                            <span>•</span>
                            <span className="text-white/90">{p.completenessScore || 90}% {tr('Complete', 'முழுமை', 'ಪೂರ್ಣ', 'पूर्ण')}</span>
                          </div>
                          <h3 className="text-lg font-black tracking-tight">{p.name}</h3>
                          <p className="text-xs text-slate-200 flex items-center gap-2">
                            <span>{p.age} {tr('Yrs', 'வயது', 'ವರ್ಷ', 'वर्ष')}</span>
                            <span>•</span>
                            <span>{p.height || "5'6\""}</span>
                            <span>•</span>
                            <span>{p.city || p.workLocationCity || 'Chennai'}</span>
                          </p>
                        </div>
                      </div>

                      {/* Card Content Details */}
                      <div className="p-4 space-y-3">
                        {/* Vedic Astrological Chip */}
                        <div className="p-2.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 dark:border-amber-800/50 rounded-2xl flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-base">🕉️</span>
                            <div>
                              <p className="font-bold text-amber-950 dark:text-amber-200">
                                {formatNakshatra(p.starNakshatra || p.nakshatra || 'Magha', lang)} ({p.padam || 1} {tr('Padam', 'பாதம்', 'ಪಾದ', 'चरण')})
                              </p>
                              <p className="text-[10px] text-amber-800 dark:text-amber-300">
                                {formatRasi(p.rasiMoonSign || p.rasi || 'Simha', lang)} • {formatDosha(p.manglikDosha || p.manglikStatus || 'No Chevvai Dosha', lang)}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold bg-amber-200/70 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 px-2 py-0.5 rounded-full">
                            {tr('Thirukanitha', 'திருக்கணிதம்', 'ತಿರುಕಣಿತ', 'थिरुकणिता')}
                          </span>
                        </div>

                        {/* Education & Occupation */}
                        <div className="space-y-1.5 text-xs text-slate-600 dark:text-stone-400">
                          <div className="flex items-center gap-2">
                            <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="font-semibold text-slate-900 dark:text-stone-100 truncate">
                              {p.highestEducation || p.degree || 'Degree'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Briefcase className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="truncate">{p.occupation || 'Professional'} {p.companyName ? `at ${p.companyName}` : ''}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="truncate">{[p.caste || 'Caste', p.subCaste, p.kulam || p.gotra].filter(Boolean).join(', ')}</span>
                          </div>
                        </div>

                        {/* Brief About Me Snippet */}
                        {p.aboutMe && (
                          <p className="text-[11px] text-slate-500 dark:text-stone-400 line-clamp-2 italic border-t border-slate-100 dark:border-stone-800 pt-2">
                            "{p.aboutMe}"
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Card Actions Footer */}
                    <div className="p-4 pt-0 space-y-2">
                      {/* Dual Action: Select 2 Profiles to Match + Instant Compatibility */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleSelectForMatch(p)}
                          className={`py-2.5 px-2.5 text-xs font-black rounded-xl border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            isSelectedForMatch
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-xs'
                              : 'bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700/60'
                          }`}
                          title={tr('Select any 2 profiles for Poruthams & Dosha Analysis', 'பொருத்தம் & தோஷ ஆய்விற்கு 2 வரன்களைத் தேர்ந்தெடுக்கவும்')}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {isSelectedForMatch
                              ? tr('Selected ✓', 'தேர்வு ✓')
                              : tr('Select to Match', 'பொருத்த தேர்வு')}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCheckCompatibility(p)}
                          className="py-2.5 px-2.5 bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs font-black rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        >
                          <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{tr('Quick Match', 'உடனடி பொருத்தம்')}</span>
                        </button>
                      </div>

                      {/* If this candidate sent YOU a pending interest, show instant Accept / Reject bar */}
                      {receivedPendingInt && (
                        <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-amber-900 dark:text-amber-200 truncate">
                            💌 {tr('Sent you an Interest', 'விருப்பம் அனுப்பியுள்ளார்')}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              disabled={interestBusyId === receivedPendingInt.id}
                              onClick={() => handleUpdateInterestStatus(receivedPendingInt.id, 'accepted')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black cursor-pointer disabled:opacity-50"
                            >
                              ✓ {tr('Accept', 'ஏற்க')}
                            </button>
                            <button
                              type="button"
                              disabled={interestBusyId === receivedPendingInt.id}
                              onClick={() => handleUpdateInterestStatus(receivedPendingInt.id, 'rejected')}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-black cursor-pointer disabled:opacity-50"
                            >
                              ✕ {tr('Reject', 'நிராகரி')}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Secondary Buttons Row */}
                      <div className="grid grid-cols-3 gap-1.5 text-xs">
                        {acceptedInt ? (
                          <button
                            type="button"
                            onClick={() => setActiveTab('interests')}
                            className="py-2 px-2 border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                            title={tr('Interest Accepted', 'விருப்பம் ஏற்கப்பட்டது')}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{tr('Accepted', 'ஏற்கப்பட்டது')}</span>
                          </button>
                        ) : sentPendingInt ? (
                          <button
                            type="button"
                            disabled={interestBusyId === sentPendingInt.id}
                            onClick={() => handleUpdateInterestStatus(sentPendingInt.id, 'withdrawn')}
                            className="py-2 px-2 border border-amber-300 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
                            title={tr('Click to withdraw pending interest', 'விருப்பத்தை ரத்து செய்ய கிளிக் செய்க')}
                          >
                            <Clock className="w-3.5 h-3.5" />
                            <span>{tr('Pending', 'நிலுவை')}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={interestBusyId === pid}
                            onClick={() => handleSendInterest(pid)}
                            className="py-2 px-2 border border-pink-200 bg-pink-50/70 dark:bg-pink-950/30 hover:bg-pink-100 text-pink-700 font-bold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                            title={tr('Send Interest', 'விருப்பம் அனுப்ப')}
                          >
                            <Heart className="w-3.5 h-3.5 fill-pink-500 text-pink-500" />
                            <span>{tr('Interest', 'விருப்பம்', 'ಆಸಕ್ತಿ', 'रुचि')}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleUnlockContact(p)}
                          className={`py-2 px-2 border font-bold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer ${
                            isUnlocked
                              ? 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100'
                              : 'border-rose-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 hover:bg-slate-100 text-slate-700 dark:text-stone-300'
                          }`}
                          title={
                            isUnlocked
                              ? (isContactPublic ? tr('Public Contact — Click to View', 'பொது தொடர்பு — காண்க') : tr('Unlocked Contact — Click to View', 'திறக்கப்பட்ட தொடர்பு — காண்க'))
                              : tr('Private Contact — Unlock or Accept Interest', 'தனிப்பட்ட தொடர்பு — திறக்க')
                          }
                        >
                          {isUnlocked ? <Phone className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5 text-rose-600" />}
                          <span>{isUnlocked ? tr('Contact', 'தொடர்பு', 'ಸಂಪರ್ಕ', 'संपर्क') : tr('Unlock', 'திறக்க', 'ಅನ್‌ಲಾಕ್', 'अनलॉक')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setBiodataModalProfile(p)}
                          className="py-2 px-2 border border-amber-300 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 font-bold rounded-xl flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          title={tr('View Traditional Vedic Bio-Data', 'ஜாதக பயோடேட்டா பார்க்க')}
                        >
                          <FileText className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                          <span>{tr('Bio-Data', 'ஜாதகம்', 'ಜಾತಕ', 'बायो-डेटा')}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: 10-STEP PROFILE REGISTRATION WIZARD */}
      {/* ========================================================================= */}
      {activeTab === 'register' && (
        <div className="space-y-5">
          {/* Registration Header & Person Selector Bar */}
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-rose-100 dark:border-rose-900/40 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300 px-2.5 py-0.5 rounded-full">
                    {tr('COMPLETE 10-STEP PROFILE WIZARD', '10 நிலை வரன் பதிவு', '10 ಹಂತಗಳ ನೋಂದಣಿ ವಿಧಾನ', '10 चरणीय पूर्ण पंजीकरण')}
                  </span>
                  <span className="text-[10px] font-bold bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 px-2.5 py-0.5 rounded-full">
                    {computeCurrentCompleteness()}% {tr('Complete', 'முழுமை', 'ಪೂರ್ಣ', 'पूर्ण')}
                  </span>
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-stone-100 mt-1">
                  {tr('Register Complete Matrimony Profile', 'வைதீக வரன் முழு விவர பதிவு', 'ಸಂಪೂರ್ಣ ವೈದಿಕ ವಿವಾಹ ನೋಂದಣಿ', 'संपूर्ण वैदिक विवाह प्रोफाइल पंजीकरण')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-stone-400">
                  {tr(
                    'Select a saved Astrojit client or family member to autofill details & compute Thirukanitha horoscope instantly.',
                    'அஸ்ட்ரோஜித் கணக்கிலிருந்து சுயவிவரம் அல்லது குடும்ப உறுப்பினரைத் தேர்ந்தெடுத்து தானியங்கு முறையில் நிரப்பலாம்.',
                    'ಉಳಿಸಿದ ಆಸ್ಟ್ರೋಜಿತ್ ಕ್ಲೈಂಟ್ ಅಥವಾ ಕುಟುಂಬ ಸದಸ್ಯರನ್ನು ಆಯ್ಕೆಮಾಡಿ ಮತ್ತು ಜಾತಕವನ್ನು ತಕ್ಷಣ ಭರ್ತಿ ಮಾಡಿ.',
                    'सहेजे गए सदस्य का चयन करें और थिरुकणिता कुंडली सहित विवरण स्वतः भरें।'
                  )}
                </p>
              </div>

              {/* Person Selector Dropdown & Autofill Action */}
              <div className="flex items-center gap-2 bg-rose-50/70 dark:bg-rose-950/30 p-2 rounded-2xl border border-rose-200 dark:border-rose-800/50">
                <div className="flex flex-col text-xs">
                  <span className="text-[10px] font-bold text-rose-900 dark:text-rose-300 uppercase">
                    {tr('REGISTER PROFILE FOR:', 'வரன் பதிவு யாருக்கு:', 'ಪ್ರೊಫೈಲ್ ನೋಂದಣಿ ಯಾರಿಗೆ:', 'प्रोफाइल पंजीकरण किसके लिए:')}
                  </span>
                  <select
                    value={selectedPersonId}
                    onChange={(e) => handleAutofillPerson(e.target.value)}
                    className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-stone-200 focus:outline-hidden"
                  >
                    <option value="client-self">
                      {user?.name || tr('Primary Account', 'முதன்மை கணக்கு')} ({tr('Self', 'சுய விவரம்', 'ಸ್ವತಃ', 'स्वयं')})
                    </option>
                    {(autofillSources?.clientsList || []).filter(cl => cl.id !== user?.id && cl.mobile !== user?.mobile).length > 0 && (
                      <optgroup label={tr('Registered Astrojit Clients', 'பதிவுசெய்த பயனர்கள்', 'ನೋಂದಾಯಿತ ಕ್ಲೈಂಟ್‌ಗಳು', 'पंजीकृत सदस्य')}>
                        {(autofillSources.clientsList || [])
                          .filter(cl => cl.id !== user?.id && cl.mobile !== user?.mobile)
                          .map((cl) => (
                            <option key={cl.id} value={cl.id}>
                              {cl.name} ({cl.gender === 'Bride' ? tr('Bride', 'மணமகள்') : tr('Groom', 'மணமகன்')} • {cl.mobile})
                            </option>
                          ))}
                      </optgroup>
                    )}
                    {(autofillSources?.familyMembers || []).length > 0 && (
                      <optgroup label={tr('Family Members', 'குடும்ப உறுப்பினர்கள்', 'ಕುಟುಂಬ ಸದಸ್ಯರು', 'पारिवारिक सदस्य')}>
                        {(autofillSources?.familyMembers || []).map((fm) => {
                          const isFmBride = fm.gender === 'Bride' || fm.gender === 'female' || (fm.relation || '').toLowerCase().includes('sister') || (fm.relation || '').toLowerCase().includes('daughter');
                          return (
                            <option key={fm.id} value={fm.id}>
                              {fm.name} ({tr(fm.relation, fm.relation === 'Sister' ? 'சகோதரி' : fm.relation === 'Brother' ? 'சகோதரன்' : fm.relation === 'Son' ? 'மகன்' : fm.relation === 'Daughter' ? 'மகள்' : 'உறவினர்')} - {isFmBride ? tr('Bride', 'மணமகள்', 'ವಧು', 'वधू') : tr('Groom', 'மணமகன்', 'ವರ', 'वर')})
                            </option>
                          );
                        })}
                      </optgroup>
                    )}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => handleAutofillPerson(selectedPersonId)}
                  className="px-3 py-2 bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-950 font-black rounded-xl text-xs flex items-center gap-1 shadow-sm hover:brightness-105 transition-all cursor-pointer shrink-0"
                  title={tr('Autofill details and calculate horoscope', 'தானியங்கு நிரப்புதல் மற்றும் ஜாதகம் கணக்கிடுதல்', 'ಸ್ವಯಂ ಭರ್ತಿ', 'स्वतः भरें')}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {tr('1-Click Autofill', 'தானியங்கு நிரப்புதல்', 'ಸ್ವಯಂಚಾಲಿತ ಭರ್ತಿ', '1-क्लिक स्वतः भरें')}
                </button>
              </div>
            </div>

            {/* Stepper Wizard Progress Indicators */}
            <div className="overflow-x-auto pb-2">
              <div className="flex items-center gap-1.5 min-w-[700px]">
                {[
                  { step: 1, title: tr('Creator & Account', 'கணக்கு விவரங்கள்', 'ಖಾತೆ ವಿವರ', 'खाता विवरण') },
                  { step: 2, title: tr('Basic Info', 'அடிப்படைத் தகவல்', 'ಮೂಲ ಮಾಹಿತಿ', 'मूल जानकारी') },
                  { step: 3, title: tr('Lifestyle & Caste', 'வாழ்க்கை & சாதி', 'ಜೀವನಶೈಲಿ & ಜಾತಿ', 'जीवनशैली व जाति') },
                  { step: 4, title: tr('Horoscope', 'ஜாதக விவரம்', 'ಜಾತಕ', 'कुंडली') },
                  { step: 5, title: tr('Education & Career', 'கல்வி & தொழில்', 'ಶಿಕ್ಷಣ & ಉದ್ಯೋಗ', 'शिक्षा एवं करियर') },
                  { step: 6, title: tr('Family Details', 'குடும்ப விவரம்', 'ಕುಟುಂಬ ವಿವರ', 'पारिवारिक विवरण') },
                  { step: 7, title: tr('Location & Photo', 'இருப்பிடம் & படம்', 'ಸ್ಥಳ & ಫೋಟೋ', 'स्थान एवं फोटो') },
                  { step: 8, title: tr('Partner Preferences', 'எதிர்பார்ப்புகள்', 'ನಿರೀಕ್ಷೆಗಳು', 'साथी की प्राथमिकता') },
                  { step: 9, title: tr('Contact & Privacy', 'தொடர்பு & பாதுகாப்பு', 'ಸಂಪರ್ಕ & ಗೌಪ್ಯತೆ', 'संपर्क एवं गोपनीयता') },
                  { step: 10, title: tr('Preview & Publish', 'முன்னோட்டம் & பதிவு', 'ಪೂರ್ವವೀಕ್ಷಣೆ & ಪ್ರಕಟಣೆ', 'पूर्वावलोकन एवं प्रकाशन') },
                ].map((s) => (
                  <button
                    key={s.step}
                    type="button"
                    onClick={() => handleStepPillClick(s.step)}
                    className={`flex-1 py-2 px-2 rounded-xl text-center text-xs font-bold transition-all cursor-pointer ${
                      wizardStep === s.step
                        ? 'bg-rose-600 text-white shadow-md'
                        : wizardStep > s.step
                        ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50'
                        : 'bg-slate-100 dark:bg-stone-800/80 text-slate-500 dark:text-stone-400 hover:bg-slate-200 dark:hover:bg-stone-700'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1">
                      {wizardStep > s.step ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <span className="text-[10px]">{s.step}.</span>
                      )}
                      <span className="truncate">{s.title}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Form Step Body */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl p-5 sm:p-7 shadow-xs">
            {registeredProfileResult ? (
              /* Success Celebration State */
              <div className="text-center py-8 space-y-4 max-w-md mx-auto">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/45 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 dark:text-stone-100">
                  {tr('Matrimony Profile Successfully Activated!', 'வரன் பதிவு வெற்றிகரமாக முடிந்தது!', 'ವಿವಾಹ ಪ್ರೊಫೈಲ್ ಯಶಸ್ವಿಯಾಗಿ ಸಕ್ರಿಯಗೊಂಡಿದೆ!', 'विवाह प्रोफाइल सफलतापूर्वक सक्रिय हो गई!')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-stone-400">
                  {tr('Assigned Matrimony ID:', 'ஒதுக்கப்பட்ட வரன் எண்:', 'ನಿಗದಿಪಡಿಸಿದ ಮ್ಯಾಟ್ರಿಮೋನಿ ಐಡಿ:', 'आवंटित विवाह आईडी:')}{' '}
                  <strong className="text-rose-600">{registeredProfileResult.matrimonyId}</strong>.
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    onClick={() => { setRegisteredProfileResult(null); setActiveTab('browse'); }}
                    className="px-5 py-2.5 bg-rose-600 text-white text-xs font-black rounded-xl shadow-md cursor-pointer"
                  >
                    {tr('Browse Matches', 'வரன் பட்டியலைக் காண்க', 'ಹೊಂದಾಣಿಕೆಗಳನ್ನು ವೀಕ್ಷಿಸಿ', 'सुयोग्य मिलान देखें')}
                  </button>
                  <button
                    onClick={() => { setRegisteredProfileResult(null); setWizardStep(1); }}
                    className="px-4 py-2.5 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    {tr('Register Another Profile', 'மற்றொரு வரன் பதிவு', 'ಇನ್ನೊಂದು ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ', 'अन्य प्रोफाइल पंजीकृत करें')}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleRegisterProfileSubmit} className="space-y-6">
                {/* STEP 1: Account Registration & Creator */}
                {wizardStep === 1 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <User className="w-5 h-5 text-rose-600" />
                        {tr('Step 1: Profile Creator & Account Credentials', 'நிலை 1: கணக்கு மற்றும் பதிவு விவரங்கள்', 'ಹಂತ 1: ಪ್ರೊಫೈಲ್ ಮತ್ತು ಖಾತೆಯ ವಿವರಗಳು', 'चरण 1: प्रोफाइल एवं खाता विवरण')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr('Specify who is creating this profile and basic account verification details.', 'பதிவு செய்பவர் யார் மற்றும் அடிப்படை சரிபார்ப்பு விவரங்களைக் குறிப்பிடவும்.', 'ಪ್ರೊಫೈಲ್ ರಚಿಸುವವರು ಯಾರು ಎಂಬುದನ್ನು ತಿಳಿಸಿ.', 'बताएं कि यह प्रोफाइल कौन बना रहा है एवं सत्यापन विवरण दें।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Profile Created By*', 'பதிவு செய்பவர்*', 'ಪ್ರೊಫೈಲ್ ರಚಿಸಿದವರು*', 'प्रोफाइल निर्माता*')}
                        </label>
                        <select
                          value={formData.profileCreatedBy}
                          onChange={(e) => setFormData({ ...formData, profileCreatedBy: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Self">{tr('Self', 'சுய விவரம்', 'ಸ್ವತಃ', 'स्वयं')}</option>
                          <option value="Father">{tr('Father', 'தந்தை', 'ತಂದೆ', 'पिता')}</option>
                          <option value="Mother">{tr('Mother', 'தாய்', 'ತಾಯಿ', 'माता')}</option>
                          <option value="Brother">{tr('Brother', 'சகோதரன்', 'ಸಹೋದರ', 'भाई')}</option>
                          <option value="Sister">{tr('Sister', 'சகோதரி', 'ಸಹೋದರಿ', 'बहन')}</option>
                          <option value="Relative">{tr('Relative', 'உறவினர்', 'ಸಂಬಂಧಿ', 'रिश्तेदार')}</option>
                          <option value="Friend">{tr('Friend', 'நண்பர்', 'ಸ್ನೇಹಿತ', 'मित्र')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Profile Type*', 'வரன் வகை*', 'ಪ್ರೊಫೈಲ್ ಪ್ರಕಾರ*', 'प्रोफाइल प्रकार*')}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, profileType: 'Groom', gender: 'Male' })}
                            className={`py-2 text-xs font-black rounded-xl border transition-all cursor-pointer ${
                              formData.profileType === 'Groom'
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-slate-50 dark:bg-stone-900/70 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                            }`}
                          >
                            🤵 {tr('Groom', 'மணமகன்', 'ವರ', 'वर')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormData({ ...formData, profileType: 'Bride', gender: 'Female' })}
                            className={`py-2 text-xs font-black rounded-xl border transition-all cursor-pointer ${
                              formData.profileType === 'Bride'
                                ? 'bg-pink-600 text-white border-pink-600'
                                : 'bg-slate-50 dark:bg-stone-900/70 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                            }`}
                          >
                            👰 {tr('Bride', 'மணமகள்', 'ವಧು', 'वधू')}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Login / Contact Mobile*', 'அலைபேசி எண்*', 'ಸಂಪರ್ಕ ಮೊಬೈಲ್*', 'मोबाइल नंबर*')}
                        </label>
                        <input
                          type="tel"
                          value={formData.mobile}
                          onChange={(e) => setFormData({ ...formData, mobile: e.target.value, loginMobile: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Email Address*', 'மின்னஞ்சல் முகவரி*', 'ಇಮೇಲ್ ವಿಳಾಸ*', 'ईमेल पता*')}
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('WhatsApp Number', 'வாட்ஸ்அப் எண்', 'ವಾಟ್ಸಾಪ್ ಸಂಖ್ಯೆ', 'व्हाट्सएप नंबर')}
                        </label>
                        <input
                          type="tel"
                          value={formData.whatsappNumber}
                          onChange={(e) => setFormData({ ...formData, whatsappNumber: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Profile Visibility', 'பார்வை நிலை', 'ಗೋಚರತೆ', 'प्रोफाइल दृश्यता')}
                        </label>
                        <select
                          value={formData.profileVisibility}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData((prev) => ({
                              ...prev,
                              profileVisibility: val,
                              ...(val === 'Private' ? { contactVisibility: 'Private' } : {}),
                            }));
                          }}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Public">{tr('🌐 Public (Visible in Browse)', '🌐 பொது (வரன் தேடலில் தெரியும்)', 'ಸಾರ್ವಜನಿಕ', 'सार्वजनिक')}</option>
                          <option value="Private">{tr('🔒 Private (Hidden from Public Browse)', '🔒 தனிப்பட்ட (மறைக்கப்படும்)', 'ಖಾಸಗಿ', 'निजी (अनुरोध पर)')}</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 2: Basic Profile Information */}
                {wizardStep === 2 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <User className="w-5 h-5 text-rose-600" />
                        {tr('Step 2: Basic Profile Information', 'நிலை 2: அடிப்படைத் தகவல்கள்', 'ಹಂತ 2: ಮೂಲ ಪ್ರೊಫೈಲ್ ಮಾಹಿತಿ', 'चरण 2: मूल व्यक्तिगत विवरण')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr("Candidate's name, date of birth, age, height, weight, and bio.", 'பெயர், பிறந்த தேதி, வயது, உயரம், எடை மற்றும் சுயகுறிப்பு.', 'ಹೆಸರು, ಹುಟ್ಟಿದ ದಿನಾಂಕ, ವಯಸ್ಸು, ಎತ್ತರ, ತೂಕ ಮತ್ತು ಸಂಕ್ಷಿಪ್ತ ಪರಿಚಯ.', 'नाम, जन्म तिथि, आयु, ऊंचाई, वजन एवं बायो।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Candidate Full Name*', 'முழுப் பெயர்*', 'ಪೂರ್ಣ ಹೆಸರು*', 'पूरा नाम*')}
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Date of Birth*', 'பிறந்த தேதி*', 'ಹುಟ್ಟಿದ ದಿನಾಂಕ*', 'जन्म तिथि*')}
                        </label>
                        <input
                          type="date"
                          max={getTodayIsoLocal()}
                          value={formData.dob}
                          onChange={(e) => {
                            if (isFutureDob(e.target.value)) return;
                            setFormData({ ...formData, dob: e.target.value });
                            handleAutoComputeHoroscope(e.target.value, formData.birthTime, formData.birthPlace);
                          }}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Age (Auto-Calculated)', 'வயது (கணக்கிடப்பட்டது)', 'ವಯಸ್ಸು (ಸ್ವಯಂ ಲೆಕ್ಕ)', 'आयु (स्वतः गणना)')}
                        </label>
                        <div className="px-3 py-2 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-black text-rose-600 flex items-center justify-between">
                          <span>{formData.age} {tr('Years', 'வயது', 'ವರ್ಷಗಳು', 'वर्ष')}</span>
                          <span className="text-[10px] text-slate-400 font-normal">{tr('Calculated from DOB', 'பிறந்த தேதியிலிருந்து', 'ಹುಟ್ಟಿದ ದಿನಾಂಕದಿಂದ', 'जन्म तिथि से गणना')}</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Height*', 'உயரம்*', 'ಎತ್ತರ*', 'कद (ऊंचाई)*')}
                        </label>
                        <select
                          value={formData.height}
                          onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          {HEIGHT_OPTIONS.map((h) => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Weight (Optional)', 'எடை (விருப்பத்தேர்வு)', 'ತೂಕ (ಐಚ್ಛಿಕ)', 'वजन (वैकल्पिक)')}
                        </label>
                        <SelectOrOther
                          value={formData.weight}
                          onChange={(val) => setFormData({ ...formData, weight: val })}
                          options={WEIGHT_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Weight', 'எடையைத் தேர்ந்தெடுக்கவும்', 'ತೂಕ ಆಯ್ಕೆಮಾಡಿ', 'वजन चुनें')}
                          otherPlaceholder={tr('e.g. 68 kg', 'உதா: 68 கிலோ')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Marital Status*', 'திருமண நிலை*', 'ವೈವಾಹಿಕ ಸ್ಥಿತಿ*', 'वैवाहिक स्थिति*')}
                        </label>
                        <select
                          value={formData.maritalStatus}
                          onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Never Married">{tr('Never Married', 'முதல் மணம்', 'ಅವಿವಾಹಿತ', 'अविवाहित')}</option>
                          <option value="Divorced">{tr('Divorced', 'விவாகரத்து', 'ವಿಚ್ಛೇದಿತ', 'तलाकशुदा')}</option>
                          <option value="Widowed">{tr('Widowed', 'துணையை இழந்தவர்', 'ವಿಧವೆ/ವಿಧುರ', 'विधवा/विधुर')}</option>
                          <option value="Awaiting Divorce">{tr('Awaiting Divorce', 'விவாகரத்து நிலுவையில்', 'ವಿಚ್ಛೇದನ ನಿರೀಕ್ಷೆಯಲ್ಲಿ', 'तलाक प्रक्रियाधीन')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Mother Tongue*', 'தாய்மொழி*', 'ಮಾತೃಭಾಷೆ*', 'मातृभाषा*')}
                        </label>
                        <SelectOrOther
                          value={formData.motherTongue}
                          onChange={(val) => setFormData({ ...formData, motherTongue: val })}
                          options={MOTHER_TONGUE_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Mother Tongue', 'தாய்மொழியைத் தேர்ந்தெடுக்கவும்', 'ಮಾತೃಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ', 'मातृभाषा चुनें')}
                          otherPlaceholder={tr('Specify mother tongue', 'தாய்மொழியை எழுதுக')}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Blood Group', 'இரத்த வகை', 'ರಕ್ತದ ಗುಂಪು', 'रक्त समूह')}
                        </label>
                        <select
                          value={formData.bloodGroup}
                          onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="">{tr('Select Blood Group', 'இரத்த வகையைத் தேர்ந்தெடுக்கவும்', 'ರಕ್ತದ ಗುಂಪನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'रक्त समूह चुनें')}</option>
                          <option value="A+">A+</option>
                          <option value="A-">A-</option>
                          <option value="B+">B+</option>
                          <option value="B-">B-</option>
                          <option value="O+">O+</option>
                          <option value="O-">O-</option>
                          <option value="AB+">AB+</option>
                          <option value="AB-">AB-</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Physical Status', 'உடல் நிலை', 'ದೈಹಿಕ ಸ್ಥಿತಿ', 'शारीरिक स्थिति')}
                        </label>
                        <select
                          value={formData.physicalStatus}
                          onChange={(e) => setFormData({ ...formData, physicalStatus: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Normal">{tr('Normal', 'இயல்பு நிலை', 'ಸಾಮಾನ್ಯ', 'सामान्य')}</option>
                          <option value="Differently Abled">{tr('Differently Abled', 'மாற்றுத் திறனாளி', 'ವಿಶೇಷ ಚೇತನ', 'दिव्यांग')}</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('About Me / Description', 'சுயவிவரக் குறிப்பு', 'ನನ್ನ ಬಗ್ಗೆ', 'मेरे बारे में')}
                        </label>
                        <textarea
                          rows={3}
                          value={formData.aboutMe}
                          onChange={(e) => setFormData({ ...formData, aboutMe: e.target.value })}
                          placeholder={tr('Brief description about values, personality, and aspirations...', 'சுயவிவரம், வாழ்க்கை விழுமியங்கள் பற்றிய சிறு குறிப்பு...', 'ನಿಮ್ಮ ವ್ಯಕ್ತಿತ್ವ ಮತ್ತು ಮೌಲ್ಯಗಳ ಬಗ್ಗೆ ಸಂಕ್ಷಿಪ್ತ ವಿವರಣೆ...', 'अपने व्यक्तित्व एवं जीवन मूल्यों के बारे में संक्षेप में लिखें...')}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs focus:ring-2 focus:ring-rose-400"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 3: Personal & Lifestyle Details */}
                {wizardStep === 3 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-amber-600" />
                        {tr('Step 3: Personal, Community & Lifestyle Details', 'நிலை 3: வாழ்க்கை முறை & சமூகம்', 'ಹಂತ 3: ವೈಯಕ್ತಿಕ ಮತ್ತು ಜೀವನಶೈಲಿ', 'चरण 3: व्यक्तिगत एवं जीवनशैली विवरण')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr('Religion, caste, gotra, kulam, food habits, lifestyle choices, and hobbies.', 'மதம், சாதி, கோத்திரம், குலம், உணவுப் பழக்கம், வாழ்க்கை முறை மற்றும் பொழுதுபோக்குகள்.', 'ಧರ್ಮ, ಜಾತಿ, ಗೋತ್ರ, ಕುಲ, ಆಹಾರ ಪದ್ಧತಿ ಹಾಗೂ ಹವ್ಯಾಸಗಳು.', 'धर्म, जाति, गोत्र, कुल, खान-पान एवं जीवनशैली।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Religion*', 'மதம்*', 'ಧರ್ಮ*', 'धर्म*')}
                        </label>
                        <SelectOrOther
                          value={formData.religion}
                          onChange={(val) => setFormData({ ...formData, religion: val })}
                          options={RELIGION_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Religion', 'மதத்தைத் தேர்ந்தெடுக்கவும்', 'ಧರ್ಮ ಆಯ್ಕೆಮಾಡಿ', 'धर्म चुनें')}
                          otherPlaceholder={tr('Specify religion', 'மதத்தைக் குறிப்பிடுக')}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Caste*', 'சாதி*', 'ಜಾತಿ*', 'जाति*')}
                        </label>
                        <SelectOrOther
                          value={formData.caste}
                          onChange={(val) => setFormData({ ...formData, caste: val })}
                          options={CASTE_GROUPS}
                          lang={lang}
                          placeholder={tr('Select Caste / Community', 'சாதி / சமூகத்தைத் தேர்ந்தெடுக்கவும்', 'ಜಾತಿ ಆಯ್ಕೆಮಾಡಿ', 'जाति चुनें')}
                          otherPlaceholder={tr('e.g. Specify caste / community', 'உதா: சாதியைக் குறிப்பிடுக')}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Sub-Caste', 'உட்பிரிவு', 'ಉಪಜಾತಿ', 'उपजाति')}
                        </label>
                        <SelectOrOther
                          value={formData.subCaste}
                          onChange={(val) => setFormData({ ...formData, subCaste: val })}
                          options={[...(SUB_CASTE_BY_CASTE[formData.caste] || []), ...GENERIC_SUB_CASTE_OPTIONS]}
                          lang={lang}
                          placeholder={tr('Select Sub-Caste', 'உட்பிரிவைத் தேர்ந்தெடுக்கவும்', 'ಉಪಜಾತಿ ಆಯ್ಕೆಮಾಡಿ', 'उपजाति चुनें')}
                          otherPlaceholder={tr('e.g. Vadama, Brahacharanam', 'உட்பிரிவைக் குறிப்பிடுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Gotra', 'கோத்திரம்', 'ಗೋತ್ರ', 'गोत्र')}
                        </label>
                        <SelectOrOther
                          value={formData.gotra}
                          onChange={(val) => setFormData({ ...formData, gotra: val })}
                          options={GOTRA_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Gotra', 'கோத்திரத்தைத் தேர்ந்தெடுக்கவும்', 'ಗೋತ್ರ ಆಯ್ಕೆಮಾಡಿ', 'गोत्र चुनें')}
                          otherPlaceholder={tr('Specify Gotra', 'கோத்திரத்தைக் குறிப்பிடுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Kulam / Kootam', 'குலம் / கூட்டம்', 'ಕುಲ / ಕೂಟ', 'कुल')}
                        </label>
                        <SelectOrOther
                          value={formData.kulam}
                          onChange={(val) => setFormData({ ...formData, kulam: val })}
                          options={KULAM_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Kulam / Kootam', 'குலம் / கூட்டத்தைத் தேர்ந்தெடுக்கவும்', 'ಕುಲ ಆಯ್ಕೆಮಾಡಿ', 'कुल चुनें')}
                          otherPlaceholder={tr('e.g. Kannan, Sellan, Villai', 'குலத்தைக் குறிப்பிடுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Kuladeivam (Family Deity)', 'குலதெய்வம்', 'ಕುಲದೇವತೆ', 'कुलदेवता')}
                        </label>
                        <SelectOrOther
                          value={formData.kuladeivam}
                          onChange={(val) => setFormData({ ...formData, kuladeivam: val })}
                          options={KULADEIVAM_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Kuladeivam', 'குலதெய்வத்தைத் தேர்ந்தெடுக்கவும்', 'ಕುಲದೇವತೆ ಆಯ್ಕೆಮಾಡಿ', 'कुलदेवता चुनें')}
                          otherPlaceholder={tr('Specify family deity & temple', 'குலதெய்வம் & ஊர்')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Eating Habits', 'உணவுப் பழக்கம்', 'ಆಹಾರ ಪದ್ಧತಿ', 'खान-पान')}
                        </label>
                        <select
                          value={formData.eatingHabits}
                          onChange={(e) => setFormData({ ...formData, eatingHabits: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Vegetarian">{tr('Vegetarian', 'சைவம்', 'ಸಸ್ಯಾಹಾರಿ', 'शाकाहारी')}</option>
                          <option value="Eggetarian">{tr('Eggetarian', 'முட்டை மட்டும்', 'ಮೊಟ್ಟೆ ಸೇವನೆ', 'अंडाहारी')}</option>
                          <option value="Non-Vegetarian">{tr('Non-Vegetarian', 'அசைவம்', 'ಮಾಂಸಾಹಾರಿ', 'मांसाहारी')}</option>
                          <option value="Vegan">{tr('Vegan', 'வீகன்', 'ಸಂಪೂರ್ಣ ಸಸ್ಯಾಹಾರಿ', 'वीगन')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Drinking & Smoking Habits', 'மது & புகை பழக்கம்', 'ಮದ್ಯಪಾನ ಮತ್ತು ಧೂಮಪಾನ ಅಭ್ಯಾಸ', 'धूम्रपान एवं मद्यपान')}
                        </label>
                        <select
                          value={formData.drinkingHabits}
                          onChange={(e) => setFormData({ ...formData, drinkingHabits: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="No">{tr('No', 'இல்லை', 'ಇಲ್ಲ', 'नहीं')}</option>
                          <option value="Occasionally">{tr('Occasionally', 'எப்போதாவது', 'ಅಪರೂಪಕ್ಕೆ', 'कभी-कभी')}</option>
                          <option value="Yes">{tr('Yes', 'உண்டு', 'ಹೌದು', 'हाँ')}</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Languages Known (Select from list)', 'தெரிந்த மொழிகள் (பட்டியலில் தேர்ந்தெடுக்கவும்)', 'ತಿಳಿದಿರುವ ಭಾಷೆಗಳು', 'ज्ञात भाषाएं')}
                        </label>
                        <MultiSelectChips
                          value={formData.languagesKnown}
                          onChange={(val) => setFormData({ ...formData, languagesKnown: val })}
                          options={LANGUAGES_KNOWN_OPTIONS}
                          lang={lang}
                          accent="amber"
                          customPlaceholder={tr('Add another language...', 'மற்ற மொழியைச் சேர்...')}
                        />
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Hobbies & Interests (Select from list)', 'விருப்பங்கள் & பொழுதுபோக்கு (பட்டியலில் தேர்ந்தெடுக்கவும்)', 'ಹವ್ಯಾಸಗಳು', 'शौक एवं रुचियां')}
                        </label>
                        <MultiSelectChips
                          value={formData.hobbies}
                          onChange={(val) => setFormData({ ...formData, hobbies: val })}
                          options={HOBBIES_OPTIONS}
                          lang={lang}
                          accent="rose"
                          customPlaceholder={tr('Add another hobby...', 'மற்ற விருப்பத்தைச் சேர்...')}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 4: Religious & Horoscope Details */}
                {wizardStep === 4 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3 flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                          <Star className="w-5 h-5 text-amber-500" />
                          {tr('Step 4: Religious & Horoscope Details', 'நிலை 4: ஜாதக விவரங்கள்', 'ಹಂತ 4: ಜಾತಕ ವಿವರಗಳು', 'चरण 4: धार्मिक एवं कुंडली विवरण')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-stone-400">
                          {tr('Thirukanitha Vedic astrological details used for 36 Gunas & 10 Poruthams matching.', 'திருக்கணித பஞ்சாங்க முறைப்படி 10 பொருத்தங்கள் மற்றும் 36 குணங்கள் ஆய்வுக்கான விவரங்கள்.', 'ತಿರುಕಣಿತ ಪದ್ಧತಿಯಂತೆ 10 ಹೊಂದಾಣಿಕೆಗಳು ಮತ್ತು 36 ಗುಣಗಳ ಲೆಕ್ಕಾಚಾರ.', 'थिरुकणिता पंचांग अनुसार 10 पोरुथम एवं 36 गुण मिलान विवरण।')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAutoComputeHoroscope()}
                        className="text-[11px] font-bold bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-300 px-3 py-1 rounded-full flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                        title={tr('Recalculate Thirukanitha horoscope from DOB & Birth Time', 'பிறந்த நேரம் & தேதியிலிருந்து திருக்கணித ஜாதகத்தை கணக்கிடு', 'ಜನನ ವಿವರಗಳಿಂದ ತಿರುಕಣಿತ ಲೆಕ್ಕಾಚಾರ', 'जन्म विवरण से थिरुकणिता गणना')}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <span>{tr('Auto-Calculate from Profile', 'சுயவிவரத்திலிருந்து கணக்கிடு', 'ಪ್ರೊಫೈಲ್‌ನಿಂದ ಲೆಕ್ಕಾಚಾರ', 'प्रोफाइल से गणना करें')}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Star / Nakshatra*', 'நட்சத்திரம்*', 'ನಕ್ಷತ್ರ*', 'नक्षत्र*')}
                        </label>
                        <select
                          value={formData.starNakshatra}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nIdx = NAKSHATRA_OPTIONS.indexOf(val);
                            const validRasiIdxs = nIdx >= 0 ? (NAK_TO_RASIS[nIdx] || []) : [];
                            const curRasiIdx = RASI_OPTIONS.indexOf(formData.rasiMoonSign);
                            let nextRasi = formData.rasiMoonSign;
                            if (validRasiIdxs.length === 1) {
                              nextRasi = RASI_OPTIONS[validRasiIdxs[0]] || '';
                            } else if (validRasiIdxs.length > 1 && !validRasiIdxs.includes(curRasiIdx)) {
                              nextRasi = RASI_OPTIONS[validRasiIdxs[0]] || '';
                            }
                            setFormData({ ...formData, starNakshatra: val, rasiMoonSign: nextRasi });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-bold text-rose-700 dark:text-rose-400 focus:ring-2 focus:ring-rose-400"
                          required
                        >
                          <option value="">{tr('Select Nakshatra', 'நட்சத்திரத்தைத் தேர்ந்தெடுக்கவும்', 'ನಕ್ಷತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'नक्षत्र चुनें')}</option>
                          {(() => {
                            const curRasiIdx = !formData.starNakshatra ? RASI_OPTIONS.indexOf(formData.rasiMoonSign) : -1;
                            const filteredNaks = curRasiIdx >= 0
                              ? NAKSHATRA_OPTIONS.filter((_, i) => (NAK_TO_RASIS[i] || []).includes(curRasiIdx))
                              : NAKSHATRA_OPTIONS;
                            return filteredNaks.map((n) => (
                              <option key={n} value={n}>{formatNakshatra(n, lang)}</option>
                            ));
                          })()}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Rasi / Moon Sign*', 'ராசி*', 'ರಾಶಿ*', 'राशि*')}
                        </label>
                        <select
                          value={formData.rasiMoonSign}
                          onChange={(e) => {
                            const rVal = e.target.value;
                            const rIdx = RASI_OPTIONS.indexOf(rVal);
                            const nIdx = NAKSHATRA_OPTIONS.indexOf(formData.starNakshatra);
                            const nextNak = (rIdx >= 0 && nIdx >= 0 && !(NAK_TO_RASIS[nIdx] || []).includes(rIdx))
                              ? ''
                              : formData.starNakshatra;
                            setFormData({ ...formData, rasiMoonSign: rVal, starNakshatra: nextNak });
                          }}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-bold text-rose-700 dark:text-rose-400 focus:ring-2 focus:ring-rose-400"
                          required
                        >
                          <option value="">{tr('Select Rasi', 'ராசியைத் தேர்ந்தெடுக்கவும்', 'ರಾಶಿಯನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'राशि चुनें')}</option>
                          {(() => {
                            const nIdx = NAKSHATRA_OPTIONS.indexOf(formData.starNakshatra);
                            const validRasiIdxs = nIdx >= 0 ? (NAK_TO_RASIS[nIdx] || []) : null;
                            const filteredRasis = validRasiIdxs
                              ? RASI_OPTIONS.filter((_, i) => validRasiIdxs.includes(i))
                              : RASI_OPTIONS;
                            return filteredRasis.map((r) => (
                              <option key={r} value={r}>{formatRasi(r, lang)}</option>
                            ));
                          })()}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Lagnam / Ascendant', 'லக்னம்', 'ಲಗ್ನ', 'लग्न')}
                        </label>
                        <select
                          value={formData.lagnamAscendant}
                          onChange={(e) => setFormData({ ...formData, lagnamAscendant: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="">{tr('Select Lagna', 'லக்னத்தைத் தேர்ந்தெடுக்கவும்', 'ಲಗ್ನವನ್ನು ಆಯ್ಕೆಮಾಡಿ', 'लग्न चुनें')}</option>
                          {RASI_OPTIONS.map((r) => (
                            <option key={r} value={r}>{formatRasi(r, lang)}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Padam*', 'பாதம்*', 'ಪಾದ*', 'चरण*')}
                        </label>
                        <select
                          value={formData.padam}
                          onChange={(e) => setFormData({ ...formData, padam: parseInt(e.target.value) || '' })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-bold focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="">{tr('Select Pada', 'பாதத்தைத் தேர்ந்தெடுக்கவும்', 'ಪಾದ ಆಯ್ಕೆಮಾಡಿ', 'चरण चुनें')}</option>
                          <option value={1}>{tr('Pada 1', '1 ஆம் பாதம்', 'ಪಾದ 1', 'चरण 1')}</option>
                          <option value={2}>{tr('Pada 2', '2 ஆம் பாதம்', 'ಪಾದ 2', 'चरण 2')}</option>
                          <option value={3}>{tr('Pada 3', '3 ஆம் பாதம்', 'ಪಾದ 3', 'चरण 3')}</option>
                          <option value={4}>{tr('Pada 4', '4 ஆம் பாதம்', 'ಪಾದ 4', 'चरण 4')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Chevvai / Manglik Dosham', 'செவ்வாய் தோஷம்', 'ಕುಜ / ಮಾಂಗಲ್ಯ ದೋಷ', 'मांगलिक / मंगल दोष')}
                        </label>
                        <select
                          value={formData.manglikDosha}
                          onChange={(e) => setFormData({ ...formData, manglikDosha: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="No Chevvai Dosha">{tr('No Dosha', 'தோஷம் இல்லை', 'ದೋಷವಿಲ್ಲ', 'ದೋಷ ಮುಕ್ತ')}</option>
                          <option value="Chevvai Dosham Present">{tr('Dosha Present', 'தோஷம் உண்டு', 'ದೋಷವಿದೆ', 'दोष युक्त')}</option>
                          <option value="Dosham Cancelled">{tr('Dosha Cancelled', 'தோஷ நிவர்த்தி', 'ದೋಷ ನಿವಾರಣೆ', 'दोष निवारण')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Birth Time', 'பிறந்த நேரம்', 'ಜನನ ಸಮಯ', 'जन्म समय')}
                        </label>
                        <input
                          type="time"
                          value={formData.birthTime}
                          onChange={(e) => {
                            setFormData({ ...formData, birthTime: e.target.value });
                            handleAutoComputeHoroscope(formData.dob, e.target.value, formData.birthPlace);
                          }}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Birth Place (Worldwide)', 'பிறந்த இடம் (உலகளாவிய நகரம்)', 'ಜನನ ಸ್ಥಳ (ವಿಶ್ವಾದ್ಯಂತ)', 'जन्म स्थान (विश्वव्यापी)')}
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
                          inputClassName="w-full px-3 py-2 pr-8 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium bg-white dark:bg-[#1E1815] text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-rose-400"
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
                            handleAutoComputeHoroscope(formData.dob, formData.birthTime, city.name, {
                              lat: city.lat,
                              lon: city.lon,
                              utcOffset: city.utcOffset,
                            });
                          }}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Dasha Balance at Birth', 'பிறப்பு தசா இருப்பு', 'ಜನನ ದಶಾ ಶೇಷ', 'जन्म दशा शेष')}
                        </label>
                        <input
                          type="text"
                          placeholder={tr('e.g. Venus Dasha 12 Yrs 4 Mos', 'உதா: சுக்கிர தசை 12 வரு 4 மா', 'ಉದಾ: ಶುಕ್ರ ದಶೆ 12 ವರ್ಷ', 'उदा: शुक्र दशा 12 वर्ष')}
                          value={formData.dashaBalanceAtBirth}
                          onChange={(e) => setFormData({ ...formData, dashaBalanceAtBirth: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Horoscope Matching Preference', 'பொருத்த விருப்பம்', 'ಜಾತಕ ಹೊಂದಾಣಿಕೆ ಆದ್ಯತೆ', 'कुंडली मिलान प्राथमिकता')}
                        </label>
                        <select
                          value={formData.horoscopeMatchingPreference}
                          onChange={(e) => setFormData({ ...formData, horoscopeMatchingPreference: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Must Match">{tr('Must Match', 'பொருத்தம் அவசியம்', 'ಹೊಂದಾಣಿಕೆ ಅಗತ್ಯ', 'मिलान आवश्यक')}</option>
                          <option value="Flexible / Moderate">{tr('Flexible / Moderate', 'நெகிழ்வான பொருத்தம்', 'ಹೊಂದಿಕೊಳ್ಳುವ', 'लचीला')}</option>
                          <option value="Not Mandatory">{tr('Not Mandatory', 'கட்டாயமில்லை', 'ಕಡ್ಡಾಯವಲ್ಲ', 'अनिवार्य नहीं')}</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Upload Scanned Jathagam / Horoscope (Optional PDF or Image)', 'ஜாதக நகல் பதிவேற்றுக (PDF / படம் — விருப்பம்)', 'ಜಾತಕ ಪ್ರತಿಯನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ', 'कुंडली प्रति अपलोड करें (वैकल्पिक)')}
                        </label>
                        <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-dashed border-amber-300 dark:border-amber-800/60 bg-amber-50/40 dark:bg-stone-900/40">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer">
                            <FileText className="w-3.5 h-3.5" />
                            <span>{formData.horoscopeDocUrl ? tr('Replace Jathagam File', 'ஜாதகக் கோப்பை மாற்று', 'ಫೈಲ್ ಬದಲಿಸಿ', 'फाइल बदलें') : tr('Browse Jathagam (PDF/Image)', 'ஜாதகம் பதிவேற்று', 'ಜಾತಕ ಅಪ್‌ಲೋಡ್', 'कुंडली अपलोड करें')}</span>
                            <input
                              type="file"
                              accept="application/pdf,image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                if (file.size > 3 * 1024 * 1024) {
                                  alert(tr('Please upload a file under 3 MB.', '3 MB-க்கு கீழ் உள்ள கோப்பைத் தேர்ந்தெடுக்கவும்.', '3 MB ಗಿಂತ ಕಡಿಮೆ ಫೈಲ್ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.', 'कृपया 3 MB से कम की फाइल अपलोड करें।'));
                                  return;
                                }
                                const reader = new FileReader();
                                reader.onload = () => {
                                  setFormData((prev) => ({
                                    ...prev,
                                    horoscopeDocUrl: reader.result,
                                    horoscopeDocName: file.name,
                                  }));
                                };
                                reader.readAsDataURL(file);
                                e.target.value = '';
                              }}
                            />
                          </label>
                          {formData.horoscopeDocUrl ? (
                            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-4 h-4" />
                              <span className="truncate max-w-[220px]">{formData.horoscopeDocName || 'Jathagam Attached'}</span>
                              <button
                                type="button"
                                onClick={() => setFormData((prev) => ({ ...prev, horoscopeDocUrl: '', horoscopeDocName: '' }))}
                                className="text-rose-600 hover:underline text-[11px] cursor-pointer"
                              >
                                {tr('Remove', 'நீக்கு', 'ತೆಗೆ', 'हटाएं')}
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-500 dark:text-stone-400">
                              {tr('Attach handwritten or printed Jathagam (max 3 MB) alongside Astrojit Thirukanitha chart.', 'கையெழுத்து அல்லது அச்சிடப்பட்ட ஜாதக நகலை (3 MB வரை) இணைக்கலாம்.', 'ಹಸ್ತಲಿಖಿತ ಅಥವಾ ಮುದ್ರಿತ ಜಾತಕ ಲಗತ್ತಿಸಿ.', 'हस्तलिखित या मुद्रित कुंडली संलग्न करें।')}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 5: Education & Career Details */}
                {wizardStep === 5 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <GraduationCap className="w-5 h-5 text-indigo-600" />
                        {tr('Step 5: Education & Career Details', 'நிலை 5: கல்வி & தொழில் விவரங்கள்', 'ಹಂತ 5: ಶಿಕ್ಷಣ ಮತ್ತು ಉದ್ಯೋಗ', 'चरण 5: शिक्षा एवं आजीविका विवरण')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr('Qualifications, employment status, designation, company, and annual income.', 'கல்வித் தகுதி, பணி நிலை, பதவி, நிறுவனம் மற்றும் ஆண்டு வருமானம்.', 'ವಿದ್ಯಾರ್ಹತೆ, ಉದ್ಯೋಗ, ಹುದ್ದೆ ಹಾಗೂ ವಾರ್ಷಿಕ ಆದಾಯ.', 'शिक्षा, पद, कंपनी एवं वार्षिक आय।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Highest Qualification*', 'உயர் கல்வி*', 'ಗರಿಷ್ಠ ವಿದ್ಯಾರ್ಹತೆ*', 'उच्चतम शिक्षा*')}
                        </label>
                        <SelectOrOther
                          value={formData.highestEducation}
                          onChange={(val) => setFormData({ ...formData, highestEducation: val })}
                          options={QUALIFICATION_GROUPS}
                          lang={lang}
                          placeholder={tr('Select Qualification', 'கல்வித் தகுதியைத் தேர்ந்தெடுக்கவும்', 'ವಿದ್ಯಾರ್ಹತೆ ಆಯ್ಕೆಮಾಡಿ', 'शिक्षा चुनें')}
                          otherPlaceholder={tr('e.g. Specify qualification', 'கல்வித் தகுதியைக் குறிப்பிடுக')}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Degree & Major', 'பட்டம் & துறை', 'ಪದವಿ & ವಿಭಾಗ', 'डिग्री एवं विषय')}
                        </label>
                        <SelectOrOther
                          value={formData.degree}
                          onChange={(val) => setFormData({ ...formData, degree: val })}
                          options={DEGREE_SPECIALIZATION_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Specialization', 'துறையைத் தேர்ந்தெடுக்கவும்', 'ವಿಭಾಗ ಆಯ್ಕೆಮಾಡಿ', 'विषय चुनें')}
                          otherPlaceholder={tr('e.g. Computer Science, Finance', 'பட்டம் / துறையை எழுதுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('College / University', 'கல்லூரி / பல்கலைக்கழகம்', 'ಕಾಲೇಜು / ವಿಶ್ವವಿದ್ಯಾಲಯ', 'कॉलेज / विश्वविद्यालय')}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. IIT Madras, Anna University"
                          value={formData.college}
                          onChange={(e) => setFormData({ ...formData, college: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Employment Status*', 'பணி நிலை*', 'ಉದ್ಯೋಗ ಸ್ಥಿತಿ*', 'रोजगार स्थिति*')}
                        </label>
                        <select
                          value={formData.employmentStatus}
                          onChange={(e) => setFormData({ ...formData, employmentStatus: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Employed in Private Sector">{tr('Private Sector', 'தனியார் துறை', 'ಖಾಸಗಿ ವಲಯ', 'निजी क्षेत्र')}</option>
                          <option value="Employed in Govt / PSU">{tr('Government / PSU', 'அரசுப் பணி', 'ಸರ್ಕಾರಿ ವಲಯ', 'सरकारी क्षेत्र')}</option>
                          <option value="Business / Entrepreneur">{tr('Business / Entrepreneur', 'சொந்த தொழில்', 'ವ್ಯಾಪಾರ / ಉದ್ಯಮಿ', 'व्यवसाय / उद्यमी')}</option>
                          <option value="Self Employed Professional">{tr('Self-Employed Professional', 'தொழில்முறை நிபுணர்', 'ಸ್ವಯಂ ಉದ್ಯೋಗಿ', 'स्व-नियोजित पेशेवर')}</option>
                          <option value="Not Working">{tr('Not Working', 'வேலையில் இல்லை', 'ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ', 'कार्यरत नहीं')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Occupation / Job Title*', 'தொழில் / பதவி*', 'ಹುದ್ದೆ / ಉದ್ಯೋಗ*', 'पद / व्यवसाय*')}
                        </label>
                        <SelectOrOther
                          value={formData.occupation}
                          onChange={(val) => setFormData({ ...formData, occupation: val, jobTitle: val })}
                          options={OCCUPATION_GROUPS}
                          lang={lang}
                          placeholder={tr('Select Occupation / Role', 'தொழில் / பதவியைத் தேர்ந்தெடுக்கவும்', 'ಉದ್ಯೋಗ ಆಯ್ಕೆಮಾಡಿ', 'व्यवसाय चुनें')}
                          otherPlaceholder={tr('e.g. Specify job title', 'தொழில் / பதவியை எழுதுக')}
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Company / Organization Name', 'நிறுவனத்தின் பெயர்', 'ಸಂಸ್ಥೆಯ ಹೆಸರು', 'कंपनी का नाम')}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Microsoft, TCS, Infosys"
                          value={formData.companyName}
                          onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Annual Income*', 'ஆண்டு வருமானம்*', 'ವಾರ್ಷಿಕ ಆದಾಯ*', 'वार्षिक आय*')}
                        </label>
                        <SelectOrOther
                          value={formData.annualIncome}
                          onChange={(val) => setFormData({ ...formData, annualIncome: val })}
                          options={ANNUAL_INCOME_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Annual Income', 'ஆண்டு வருமானத்தைத் தேர்ந்தெடுக்கவும்', 'ಆದಾಯ ಆಯ್ಕೆಮಾಡಿ', 'वार्षिक आय चुनें')}
                          otherPlaceholder={tr('e.g. ₹ 25 LPA / $120K', 'வருமானத்தைக் குறிப்பிடுக')}
                          required
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-semibold text-emerald-700 dark:text-emerald-400 focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Work Location', 'பணிபுரியும் இடம்', 'ಕೆಲಸದ ಸ್ಥಳ', 'कार्य स्थल')}
                        </label>
                        <GlobalCitySearchInput
                          value={formData.workLocationCity}
                          showCoordBadge={false}
                          lang={lang}
                          accent="indigo"
                          placeholder={tr('Search work city (Chennai, Bengaluru, Dubai...)', 'பணிபுரியும் நகரத்தைத் தேடு...')}
                          onChangeText={(val) => setFormData({ ...formData, workLocationCity: val })}
                          onSelectCity={(c) =>
                            setFormData({
                              ...formData,
                              workLocationCity: c.country && c.country !== 'India' ? `${c.name}, ${c.country}` : c.state ? `${c.name}, ${c.state}` : c.name,
                            })
                          }
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Work Experience', 'அனுபவம்', 'ಕಾರ್ಯಾನುಭವ', 'कार्य अनुभव')}
                        </label>
                        <SelectOrOther
                          value={formData.workExperience}
                          onChange={(val) => setFormData({ ...formData, workExperience: val })}
                          options={WORK_EXPERIENCE_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Experience', 'அனுபவத்தைத் தேர்ந்தெடுக்கவும்', 'ಅನುಭವ ಆಯ್ಕೆಮಾಡಿ', 'अनुभव चुनें')}
                          otherPlaceholder={tr('e.g. 6+ Years', 'உதா: 6+ ஆண்டுகள்')}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 6: Family Details */}
                {wizardStep === 6 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <Users className="w-5 h-5 text-emerald-600" />
                        {tr('Step 6: Family Background Details', 'நிலை 6: குடும்ப விவரங்கள்', 'ಹಂತ 6: ಕುಟುಂಬದ ವಿವರಗಳು', 'चरण 6: पारिवारिक विवरण')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr("Parents' details, siblings, family values, and native place.", 'பெற்றோர் விவரங்கள், உடன் பிறந்தவர்கள், குடும்பப் பண்பாடு மற்றும் சொந்த ஊர்.', 'ಪೋಷಕರ ವಿವರ, ಸಹೋದರ-ಸಹೋದರಿಯರು, ಕುಟುಂಬದ ಮೌಲ್ಯಗಳು.', 'माता-पिता, भाई-बहन, पारिवारिक मूल्य एवं मूल निवास।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr("Father's Name*", 'தந்தை பெயர்*', 'ತಂದೆಯ ಹೆಸರು*', 'पिता का नाम*')}
                        </label>
                        <input
                          type="text"
                          value={formData.fatherName}
                          onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr("Father's Occupation", 'தந்தை பணி', 'ತಂದೆಯ ಉದ್ಯೋಗ', 'पिता का व्यवसाय')}
                        </label>
                        <SelectOrOther
                          value={formData.fatherOccupation}
                          onChange={(val) => setFormData({ ...formData, fatherOccupation: val })}
                          options={PARENT_OCCUPATION_OPTIONS}
                          lang={lang}
                          placeholder={tr("Select Father's Occupation", 'தந்தை பணியைத் தேர்ந்தெடுக்கவும்')}
                          otherPlaceholder={tr('Specify occupation', 'பணியைக் குறிப்பிடுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr("Mother's Name*", 'தாய் பெயர்*', 'ತಾಯಿಯ ಹೆಸರು*', 'माता का नाम*')}
                        </label>
                        <input
                          type="text"
                          value={formData.motherName}
                          onChange={(e) => setFormData({ ...formData, motherName: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr("Mother's Occupation", 'தாய் பணி', 'ತಾಯಿಯ ಉದ್ಯೋಗ', 'माता का व्यवसाय')}
                        </label>
                        <SelectOrOther
                          value={formData.motherOccupation}
                          onChange={(val) => setFormData({ ...formData, motherOccupation: val })}
                          options={PARENT_OCCUPATION_OPTIONS}
                          lang={lang}
                          placeholder={tr("Select Mother's Occupation", 'தாய் பணியைத் தேர்ந்தெடுக்கவும்')}
                          otherPlaceholder={tr('Specify occupation', 'பணியைக் குறிப்பிடுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Brothers (Total / Married)', 'சகோதரர்கள் (மொத்தம் / திருமணமானவர்)', 'ಸಹೋದರರು (ಒಟ್ಟು / ವಿವಾಹಿತ)', 'भाई (कुल / विवाहित)')}
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={formData.brothersCount}
                            onChange={(e) => {
                              const tot = parseInt(e.target.value, 10) || 0;
                              setFormData({
                                ...formData,
                                brothersCount: tot,
                                brothersMarried: Math.min(formData.brothersMarried || 0, tot),
                              });
                            }}
                            className="w-1/2 px-2.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                          >
                            {SIBLING_COUNT_OPTIONS.map((n) => (
                              <option key={`bt-${n}`} value={n}>
                                {n === 0 ? tr('0 Total', '0 மொத்தம்') : `${n}${n === 6 ? '+' : ''} ${tr('Total', 'மொத்தம்')}`}
                              </option>
                            ))}
                          </select>
                          <select
                            value={Math.min(formData.brothersMarried || 0, formData.brothersCount || 0)}
                            onChange={(e) => setFormData({ ...formData, brothersMarried: parseInt(e.target.value, 10) || 0 })}
                            disabled={(formData.brothersCount || 0) === 0}
                            className="w-1/2 px-2.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400 disabled:opacity-50"
                          >
                            {SIBLING_COUNT_OPTIONS.filter((n) => n <= (formData.brothersCount || 0)).map((n) => (
                              <option key={`bm-${n}`} value={n}>
                                {`${n} ${tr('Married', 'திருமணம்')}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Sisters (Total / Married)', 'சகோதரிகள் (மொத்தம் / திருமணமானவர்)', 'ಸಹೋದರಿಯರು (ಒಟ್ಟು / ವಿವಾಹಿತ)', 'बहनें (कुल / विवाहित)')}
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={formData.sistersCount}
                            onChange={(e) => {
                              const tot = parseInt(e.target.value, 10) || 0;
                              setFormData({
                                ...formData,
                                sistersCount: tot,
                                sistersMarried: Math.min(formData.sistersMarried || 0, tot),
                              });
                            }}
                            className="w-1/2 px-2.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                          >
                            {SIBLING_COUNT_OPTIONS.map((n) => (
                              <option key={`st-${n}`} value={n}>
                                {n === 0 ? tr('0 Total', '0 மொத்தம்') : `${n}${n === 6 ? '+' : ''} ${tr('Total', 'மொத்தம்')}`}
                              </option>
                            ))}
                          </select>
                          <select
                            value={Math.min(formData.sistersMarried || 0, formData.sistersCount || 0)}
                            onChange={(e) => setFormData({ ...formData, sistersMarried: parseInt(e.target.value, 10) || 0 })}
                            disabled={(formData.sistersCount || 0) === 0}
                            className="w-1/2 px-2.5 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400 disabled:opacity-50"
                          >
                            {SIBLING_COUNT_OPTIONS.filter((n) => n <= (formData.sistersCount || 0)).map((n) => (
                              <option key={`sm-${n}`} value={n}>
                                {`${n} ${tr('Married', 'திருமணம்')}`}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Family Status', 'குடும்ப நிலை', 'ಕುಟುಂಬದ ಸ್ಥಿತಿ', 'पारिवारिक स्थिति')}
                        </label>
                        <select
                          value={formData.familyStatus}
                          onChange={(e) => setFormData({ ...formData, familyStatus: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Middle Class">{tr('Middle Class', 'நடுத்தர குடும்பம்', 'ಮಧ್ಯಮ ವರ್ಗ', 'मध्यम वर्ग')}</option>
                          <option value="Upper Middle Class">{tr('Upper Middle Class', 'உயர் நடுத்தர குடும்பம்', 'ಉನ್ನತ ಮಧ್ಯಮ ವರ್ಗ', 'उच्च मध्यम वर्ग')}</option>
                          <option value="Affluent / Rich">{tr('Affluent / Well-Settled', 'வசதியான குடும்பம்', 'ಶ್ರೀಮಂತ ಕುಟುಂಬ', 'संपन्न परिवार')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Family Type', 'குடும்ப வகை', 'ಕುಟುಂಬದ ವಿಧ', 'परिवार का प्रकार')}
                        </label>
                        <select
                          value={formData.familyType}
                          onChange={(e) => setFormData({ ...formData, familyType: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Nuclear">{tr('Nuclear Family', 'தனிக்குடும்பம்', 'ವಿಭಕ್ತ ಕುಟುಂಬ', 'एकल परिवार')}</option>
                          <option value="Joint">{tr('Joint Family', 'கூட்டுக் குடும்பம்', 'ಅವಿಭಕ್ತ ಕುಟುಂಬ', 'संयुक्त परिवार')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Family Values', 'குடும்ப பண்பாடு', 'ಕುಟುಂಬದ ಮೌಲ್ಯಗಳು', 'पारिवारिक मूल्य')}
                        </label>
                        <select
                          value={formData.familyValues}
                          onChange={(e) => setFormData({ ...formData, familyValues: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Traditional">{tr('Traditional', 'பாரம்பரியம்', 'ಸಾಂಪ್ರದಾಯಿಕ', 'पारंपरिक')}</option>
                          <option value="Moderate">{tr('Moderate', 'நடுத்தர பண்பு', 'ಮಧ್ಯಮ', 'मध्यम')}</option>
                          <option value="Liberal">{tr('Liberal', 'முற்போக்கு', 'ಮುಕ್ತ', 'उदार')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Native Place*', 'சொந்த ஊர்*', 'ಮೂಲ ಸ್ಥಳ*', 'मूल स्थान*')}
                        </label>
                        <GlobalCitySearchInput
                          value={formData.nativePlace}
                          showCoordBadge={false}
                          lang={lang}
                          accent="amber"
                          required
                          placeholder={tr('Search native town / city...', 'சொந்த ஊரைத் தேடு...')}
                          onChangeText={(val) => setFormData({ ...formData, nativePlace: val })}
                          onSelectCity={(c) => setFormData({ ...formData, nativePlace: c.name })}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Maternal Uncle (Thaimaman)', 'தாய்மாமன் விபரம்', 'ಸೋದರ ಮಾವ', 'मामा का विवरण')}
                        </label>
                        <input
                          type="text"
                          placeholder={tr('e.g. Name & Occupation / Native', 'உதா: பெயர் & தொழில் / ஊர்', 'ಉದಾ: ಹೆಸರು ಮತ್ತು ಉದ್ಯೋಗ', 'उदा: नाम एवं व्यवसाय')}
                          value={formData.maternalUncle}
                          onChange={(e) => setFormData({ ...formData, maternalUncle: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Ancestral / Family Property (Select from list — Optional)', 'குடும்ப சொத்து விபரம் (பட்டியலில் தேர்ந்தெடுக்கவும்)', 'ಕುಟುಂಬದ ಆಸ್ತಿ ವಿವರ', 'पैतृक / पारिवारिक संपत्ति')}
                        </label>
                        <MultiSelectChips
                          value={formData.familyAssets}
                          onChange={(val) => setFormData({ ...formData, familyAssets: val })}
                          options={FAMILY_ASSETS_OPTIONS}
                          lang={lang}
                          accent="emerald"
                          customPlaceholder={tr('Add other property detail...', 'மற்ற சொத்து விவரம் சேர்...')}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 7: Location & Physical Appearance */}
                {wizardStep === 7 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <MapPin className="w-5 h-5 text-rose-600" />
                        {tr('Step 7: Location, Physical Appearance & Photos', 'நிலை 7: இருப்பிடம் & புகைப்படம்', 'ಹಂತ 7: ಸ್ಥಳ ಮತ್ತು ಛಾಯಾಚಿತ್ರ', 'चरण 7: स्थान एवं फोटो विवरण')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr('Current residence, physical attributes, and profile photograph.', 'வசிக்கும் ஊர், உடல் அமைப்பு மற்றும் புகைப்பட விவரங்கள்.', 'ಪ್ರಸ್ತುತ ನಿವಾಸ, ದೈಹಿಕ ಲಕ್ಷಣಗಳು ಹಾಗೂ ಛಾಯಾಚಿತ್ರ.', 'वर्तमान निवास, शारीरिक विवरण एवं फोटो।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="sm:col-span-2 md:col-span-3">
                        <LocationHierarchyInput
                          labelCountry={tr('Country*', 'நாடு*', 'ದೇಶ*', 'देश*')}
                          labelState={tr('State / Province*', 'மாநிலம்*', 'ರಾಜ್ಯ*', 'राज्य*')}
                          labelCity={tr('Current City / Town*', 'வசிக்கும் நகரம்*', 'ಪ್ರಸ್ತುತ ನಗರ*', 'वर्तमान शहर*')}
                          cityPlaceholder={tr('Select or search current city...', 'வசிக்கும் நகரத்தைத் தேர்ந்தெடுக்கவும்...')}
                          country={formData.country || 'India'}
                          setCountry={(val) => setFormData((prev) => ({ ...prev, country: val }))}
                          state={formData.state || 'Tamil Nadu'}
                          setState={(val) => setFormData((prev) => ({ ...prev, state: val }))}
                          city={formData.city || ''}
                          setCity={(val) => setFormData((prev) => ({ ...prev, city: val }))}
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
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Body Type', 'உடல் வாகு', 'ದೇಹದ ಪ್ರಕಾರ', 'शारीरिक गठन')}
                        </label>
                        <select
                          value={formData.bodyType}
                          onChange={(e) => setFormData({ ...formData, bodyType: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Average">{tr('Average', 'சராசரி', 'ಸಾಮಾನ್ಯ', 'औसत')}</option>
                          <option value="Slim">{tr('Slim', 'ஒல்லியான', 'ತೆಳ್ಳಗೆ', 'पतला')}</option>
                          <option value="Athletic">{tr('Athletic', 'உறுதியான', 'ಉತ್ತಮ ಮೈಕಟ್ಟು', 'एथलेटिक')}</option>
                          <option value="Heavy">{tr('Heavy', 'பருமனான', 'ದಪ್ಪ', 'भारी')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Complexion', 'நிறம்', 'ಮೈಬಣ್ಣ', 'रंग-रूप')}
                        </label>
                        <select
                          value={formData.complexion}
                          onChange={(e) => setFormData({ ...formData, complexion: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Wheatish">{tr('Wheatish', 'மாநிறம்', 'ಗೋಧಿ ಬಣ್ಣ', 'गेहुंआ')}</option>
                          <option value="Fair">{tr('Fair', 'வெள்ளை', 'ಬಿಳಿ ಬಣ್ಣ', 'गोरा')}</option>
                          <option value="Very Fair">{tr('Very Fair', 'மிக வெள்ளை', 'ತುಂಬಾ ಬಿಳಿ', 'अत्यंत गोरा')}</option>
                          <option value="Dark">{tr('Dark', 'கருமை', 'ಕಪ್ಪು', 'सांवला')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Citizenship', 'குடியுரிமை', 'ಪೌರತ್ವ', 'नागरिकता')}
                        </label>
                        <SelectOrOther
                          value={formData.citizenship}
                          onChange={(val) => setFormData({ ...formData, citizenship: val })}
                          options={CITIZENSHIP_OPTIONS}
                          lang={lang}
                          placeholder={tr('Select Citizenship', 'குடியுரிமையைத் தேர்ந்தெடுக்கவும்')}
                          otherPlaceholder={tr('Specify citizenship', 'குடியுரிமையைக் குறிப்பிடுக')}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Visa / Residency Status', 'விசா / குடியிருப்பு நிலை', 'ವೀಸಾ / ನಿವಾಸ ಸ್ಥಿತಿ', 'वीजा / निवास स्थिति')}
                        </label>
                        <select
                          value={formData.residentialStatus}
                          onChange={(e) => setFormData({ ...formData, residentialStatus: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Citizen">{tr('Indian Citizen / Resident', 'இந்திய குடிமகன்', 'ಭಾರತೀಯ ನಾಗರಿಕ', 'भारतीय नागरिक')}</option>
                          <option value="Work Permit / H1B">{tr('Work Permit / H1B / Work Visa', 'பணி விசா / H1B', 'ವರ್ಕ್ ವೀಸಾ / H1B', 'वर्क वीजा / H1B')}</option>
                          <option value="Permanent Resident / PR">{tr('Permanent Resident (PR / Green Card)', 'நிரந்தர குடியுரிமை (PR / Green Card)', 'ಶಾಶ್ವತ ನಿವಾಸಿ (PR)', 'स्थायी निवासी (PR)')}</option>
                          <option value="Student Visa">{tr('Student Visa', 'மாணவர் விசா', 'ವಿದ್ಯಾರ್ಥಿ ವೀಸಾ', 'छात्र वीजा')}</option>
                          <option value="OCI / Foreign Citizen">{tr('OCI / Foreign Citizen', 'வெளிநாட்டு குடிமகன் / OCI', 'OCI / ವಿದೇಶಿ ನಾಗರಿಕ', 'OCI / विदेशी नागरिक')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Willing to Relocate?', 'இடமாற்றத்திற்குத் தயாரா?', 'ಸ್ಥಳಾಂತರಕ್ಕೆ ಸಿದ್ಧರಿದ್ದೀರಾ?', 'स्थानांतरण के लिए तैयार?')}
                        </label>
                        <select
                          value={formData.willingToRelocate}
                          onChange={(e) => setFormData({ ...formData, willingToRelocate: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Yes">{tr('Yes (Within India)', 'ஆம் (இந்தியாவிற்குள்)', 'ಹೌದು', 'हाँ')}</option>
                          <option value="Open to Abroad">{tr('Open to Abroad / Anywhere', 'வெளிநாடு செல்லத் தயார்', 'ವಿದೇಶಕ್ಕೂ ಸಿದ್ಧ', 'विदेश के लिए भी तैयार')}</option>
                          <option value="No">{tr('Prefer Same City', 'இதே நகரத்தில் மட்டும்', 'ಅದೇ ನಗರದಲ್ಲಿ', 'उसी शहर में')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Photo Privacy Control', 'புகைப்படப் பாதுகாப்பு', 'ಫೋಟೋ ಗೌಪ್ಯತೆ', 'फोटो गोपनीयता')}
                        </label>
                        <select
                          value={formData.photoPrivacy}
                          onChange={(e) => setFormData({ ...formData, photoPrivacy: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-bold text-rose-700 dark:text-rose-400 focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Public">{tr('📷 Public (Visible to All)', '📷 பொது (அனைவருக்கும் தெரியும்)', 'ಎಲ್ಲರಿಗೂ ಗೋಚರ', 'सभी को दिखाई दे')}</option>
                          <option value="Private">{tr('🔒 Private (Blur Until Accepted)', '🔒 தனிப்பட்ட (ஏற்பு வரை மங்கலாக)', 'ಒಪ್ಪಿಕೊಳ್ಳುವವರೆಗೆ ಮಸುಕು', 'स्वीकृति तक धुंधला')}</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1.5">
                          {tr('Profile Photograph*', 'சுயவிவரப் புகைப்படம்*', 'ಪ್ರೊಫೈಲ್ ಫೋಟೋ*', 'प्रोफ़ाइल फोटो*')}
                        </label>
                        <div className="p-3.5 rounded-2xl border-2 border-dashed border-rose-200 dark:border-stone-700 bg-rose-50/40 dark:bg-stone-900/40 flex flex-wrap items-center gap-4">
                          {formData.primaryPhotoUrl ? (
                            <img
                              src={formData.primaryPhotoUrl}
                              alt="Profile Preview"
                              className="w-20 h-20 rounded-xl object-cover border-2 border-rose-300 dark:border-rose-700 shadow-xs shrink-0"
                            />
                          ) : (
                            <div className="w-20 h-20 rounded-xl bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 flex flex-col items-center justify-center text-slate-400 shrink-0">
                              <Camera className="w-6 h-6 text-rose-400 mb-0.5" />
                              <span className="text-[9px] font-bold">{tr('No Photo', 'புகைப்படம் இல்லை', 'ಫೋಟೋ ಇಲ್ಲ', 'फोटो नहीं')}</span>
                            </div>
                          )}

                          <div className="flex-1 min-w-[200px] space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-700 hover:to-amber-700 text-white text-xs font-bold cursor-pointer shadow-xs transition">
                                <Camera className="w-3.5 h-3.5" />
                                <span>
                                  {formData.primaryPhotoUrl
                                    ? tr('Change / Browse Photo', 'புகைப்படம் மாற்று', 'ಫೋಟೋ ಬದಲಿಸಿ', 'फोटो बदलें')
                                    : tr('Browse / Upload Photo', 'புகைப்படம் பதிவேற்று', 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ', 'फोटो अपलोड करें')}
                                </span>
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
                                        const compressed = canvas.toDataURL('image/jpeg', 0.82);
                                        setFormData((prev) => ({ ...prev, primaryPhotoUrl: compressed }));
                                      };
                                      img.src = reader.result;
                                    };
                                    reader.readAsDataURL(file);
                                    e.target.value = '';
                                  }}
                                />
                              </label>

                              {formData.primaryPhotoUrl && (
                                <button
                                  type="button"
                                  onClick={() => setFormData((prev) => ({ ...prev, primaryPhotoUrl: '' }))}
                                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 hover:bg-rose-50 text-slate-600 dark:text-stone-300 text-xs font-bold cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>{tr('Remove', 'நீக்கு', 'ತೆಗೆದುಹಾಕಿ', 'हटाएं')}</span>
                                </button>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-stone-400">
                              {tr(
                                'Upload JPG, PNG, or WebP from your device (auto-optimized). Clear, traditional, recent portrait photo recommended for faster responses.',
                                'உங்கள் சாதனத்திலிருந்து JPG/PNG புகைப்படத்தைத் தேர்ந்தெடுக்கவும். தெளிவான, அண்மையில் எடுக்கப்பட்ட புகைப்படம் பரிந்துரைக்கப்படுகிறது.',
                                'ನಿಮ್ಮ ಸಾಧನದಿಂದ JPG/PNG ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. ಸ್ಪಷ್ಟ ಮತ್ತು ಇತ್ತೀಚಿನ ಭಾವಚಿತ್ರವನ್ನು ಬಳಸಿ.',
                                'अपने डिवाइस से JPG/PNG फोटो अपलोड करें। स्पष्ट एवं नवीनतम चित्र अपलोड करने की सलाह दी जाती है।'
                              )}
                            </p>
                          </div>
                        </div>

                        {/* Additional Multi-Photo Gallery Upload (Up to 4 extra photos) */}
                        <div className="mt-3 p-3 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-900/40 space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-slate-700 dark:text-stone-300">
                              {tr('Additional Photo Gallery (Full-Length / Family Photos — up to 4)', 'கூடுதல் புகைப்படங்கள் (முழுப் படம் / குடும்பப் படம் — 4 வரை)', 'ಹೆಚ್ಚುವರಿ ಫೋಟೋ ಗ್ಯಾಲರಿ (4 ವರೆಗೆ)', 'अतिरिक्त फोटो गैलरी (4 तक)')}
                            </span>
                            {(formData.photoGallery || []).length < 4 && (
                              <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold cursor-pointer">
                                <Plus className="w-3 h-3" />
                                <span>{tr('Add More Photos', 'மேலும் சேர்', 'ಇನ್ನಷ್ಟು ಸೇರಿಸಿ', 'और जोड़ें')}</span>
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  multiple
                                  className="hidden"
                                  onChange={(e) => {
                                    const files = Array.from(e.target.files || []).slice(0, 4 - (formData.photoGallery || []).length);
                                    files.forEach((file) => {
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
                                          canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                                          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
                                          setFormData((prev) => ({
                                            ...prev,
                                            photoGallery: [...(prev.photoGallery || []), dataUrl].slice(0, 4),
                                          }));
                                        };
                                        img.src = reader.result;
                                      };
                                      reader.readAsDataURL(file);
                                    });
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            )}
                          </div>
                          {(formData.photoGallery || []).length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {(formData.photoGallery || []).map((url, idx) => (
                                <div key={idx} className="relative group">
                                  <img src={url} alt={`Gallery ${idx + 1}`} className="w-16 h-16 rounded-lg object-cover border border-slate-300 dark:border-stone-700" />
                                  <button
                                    type="button"
                                    onClick={() => setFormData((prev) => ({
                                      ...prev,
                                      photoGallery: (prev.photoGallery || []).filter((_, i) => i !== idx),
                                    }))}
                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-xs cursor-pointer"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 8: Partner Preferences (Full 5-Category Vedic & Lifestyle Preferences) */}
                {wizardStep === 8 && (
                  <div className="space-y-5">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <Heart className="w-5 h-5 text-rose-500" />
                        {tr('Step 8: Partner Preferences', 'நிலை 8: வாழ்க்கைத்துணை எதிர்பார்ப்புகள்', 'ಹಂತ 8: ಸಂಗಾತಿಯ ನಿರೀಕ್ಷೆಗಳು', 'चरण 8: जीवनसाथी की प्राथमिकताएं')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr(
                          'Specify detailed preferences across Basic, Community, Career, Location, Lifestyle, Family, and Vedic Horoscope.',
                          'வயது, உயரம், சமூகம், கல்வி, தொழில், வருமானம், இருப்பிடம், பழக்கவழக்கங்கள், குடும்பம் மற்றும் ஜாதகப் பொருத்த எதிர்பார்ப்புகளைக் குறிப்பிடவும்.',
                          'ವಯಸ್ಸು, ಎತ್ತರ, ಸಮುದಾಯ, ಶಿಕ್ಷಣ, ವೃತ್ತಿ, ಸ್ಥಳ, ಜೀವನಶೈಲಿ ಮತ್ತು ಜಾತಕ ಆದ್ಯತೆಗಳನ್ನು ನಮೂದಿಸಿ.',
                          'आयु, ऊंचाई, समुदाय, शिक्षा, करियर, स्थान, जीवनशैली, परिवार और कुंडली प्राथमिकताएं दर्ज करें।'
                        )}
                      </p>
                    </div>

                    {/* 8A. Basic & Physical Preferences */}
                    <div className="p-3.5 rounded-2xl bg-rose-50/40 dark:bg-stone-900/50 border border-rose-200/70 dark:border-stone-800 space-y-3">
                      <div className="text-[11px] font-black uppercase tracking-wide text-rose-800 dark:text-rose-300">
                        {tr('1. Basic & Physical Preferences', '1. அடிப்படை & தோற்ற விருப்பங்கள்', '1. ಮೂಲ ಮತ್ತು ದೈಹಿಕ ಆದ್ಯತೆಗಳು', '1. मूल एवं शारीरिक प्राथमिकताएं')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Age Range*', 'வயது வரம்பு*', 'ವಯಸ್ಸಿನ ಮಿತಿ*', 'आयु सीमा*')}
                          </label>
                          <div className="flex items-center gap-2">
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
                              className="w-1/2 px-2 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-bold bg-white dark:bg-[#1E1815]"
                            >
                              <option value="">{tr('Min', 'குறைந்தது')}</option>
                              {AGE_OPTIONS.map((a) => (
                                <option key={`amin-${a}`} value={a}>{a} {tr('Yrs', 'வயது')}</option>
                              ))}
                            </select>
                            <span className="text-xs text-slate-400">{tr('to', 'முதல்', 'ಇಂದ', 'से')}</span>
                            <select
                              value={formData.partnerAgeMax || ''}
                              onChange={(e) => setFormData({ ...formData, partnerAgeMax: parseInt(e.target.value, 10) || '' })}
                              className="w-1/2 px-2 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-bold bg-white dark:bg-[#1E1815]"
                            >
                              <option value="">{tr('Max', 'அதிகம்')}</option>
                              {AGE_OPTIONS.filter((a) => !formData.partnerAgeMin || a >= Number(formData.partnerAgeMin)).map((a) => (
                                <option key={`amax-${a}`} value={a}>{a} {tr('Yrs', 'வயது')}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Height Range', 'உயர வரம்பு (Height)', 'ಎತ್ತರದ ಮಿತಿ', 'ऊंचाई सीमा')}
                          </label>
                          <div className="flex items-center gap-1.5">
                            <select
                              value={formData.partnerHeightMin}
                              onChange={(e) => setFormData({ ...formData, partnerHeightMin: e.target.value })}
                              className="w-1/2 px-2 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                            >
                              <option value="">{tr('Min', 'குறைந்தது')}</option>
                              {HEIGHT_OPTIONS.map((h) => <option key={`hmin-${h}`} value={h}>{h}</option>)}
                            </select>
                            <span className="text-xs text-slate-400">–</span>
                            <select
                              value={formData.partnerHeightMax}
                              onChange={(e) => setFormData({ ...formData, partnerHeightMax: e.target.value })}
                              className="w-1/2 px-2 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                            >
                              <option value="">{tr('Max', 'அதிகம்')}</option>
                              {HEIGHT_OPTIONS.map((h) => <option key={`hmax-${h}`} value={h}>{h}</option>)}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Marital Status', 'திருமண நிலை விருப்பம்', 'ವೈವಾಹಿಕ ಸ್ಥಿತಿ ಆದ್ಯತೆ', 'वैवाहिक स्थिति प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerMaritalStatus}
                            onChange={(e) => setFormData({ ...formData, partnerMaritalStatus: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                          >
                            <option value="Never Married">{tr('Never Married', 'முதல் மணம்', 'ಅವಿವಾಹಿತ', 'अविवाहित')}</option>
                            <option value="Divorced">{tr('Divorced', 'விவாகரத்து', 'ವಿಚ್ಛೇದಿತ', 'तलाकशुदा')}</option>
                            <option value="Widowed">{tr('Widowed', 'துணை இழந்தவர்', 'ವಿಧವೆ/ವಿಧುರ', 'विधवा/विधुर')}</option>
                            <option value="Divorced / Widowed">{tr('Divorced / Widowed', 'விவாகரத்து / துணை இழந்தவர்', 'ವಿಚ್ಛೇದಿತ / ವಿಧವೆ', 'तलाकशुदा / विधवा')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல', 'ಅಡ್ಡಿಯಿಲ್ಲ', 'कोई भी')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Physical Status', 'உடல் நிலை', 'ದೈಹಿಕ ಸ್ಥಿತಿ', 'शारीरिक स्थिति')}
                          </label>
                          <select
                            value={formData.partnerPhysicalStatus}
                            onChange={(e) => setFormData({ ...formData, partnerPhysicalStatus: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Normal">{tr('Normal', 'சாதாரணம்', 'ಸಾಮಾನ್ಯ', 'सामान्य')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல', 'ಅಡ್ಡಿಯಿಲ್ಲ', 'कोई भी')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Body Type / Build', 'உடல் அமைப்பு', 'ದೇಹದ ಪ್ರಕಾರ', 'शारीरिक बनावट')}
                          </label>
                          <select
                            value={formData.partnerBodyType}
                            onChange={(e) => setFormData({ ...formData, partnerBodyType: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                            <option value="Slim">{tr('Slim', 'மெலிந்த')}</option>
                            <option value="Athletic / Fit">{tr('Athletic / Fit', 'ஆரோக்கியமான')}</option>
                            <option value="Average">{tr('Average', 'சராசரி')}</option>
                            <option value="Slim / Average">{tr('Slim / Average', 'மெலிந்த / சராசரி')}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 8B. Religion, Community & Mother Tongue */}
                    <div className="p-3.5 rounded-2xl bg-amber-50/40 dark:bg-stone-900/50 border border-amber-200/70 dark:border-stone-800 space-y-3">
                      <div className="text-[11px] font-black uppercase tracking-wide text-amber-900 dark:text-amber-300">
                        {tr('2. Religion, Community & Mother Tongue', '2. மதம், சமூகம் & தாய்மொழி', '2. ಧರ್ಮ, ಸಮುದಾಯ ಮತ್ತು ಮಾತೃಭಾಷೆ', '2. धर्म, समुदाय एवं मातृभाषा')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Religion', 'மதம் விருப்பம்', 'ಧರ್ಮ ಆದ್ಯತೆ', 'धर्म प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerReligion}
                            onChange={(e) => setFormData({ ...formData, partnerReligion: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Hindu">{tr('Hindu', 'இந்து')}</option>
                            <option value="Jain">{tr('Jain', 'ஜைனம்')}</option>
                            <option value="Sikh">{tr('Sikh', 'சீக்கியம்')}</option>
                            <option value="Christian">{tr('Christian', 'கிறிஸ்தவம்')}</option>
                            <option value="Muslim">{tr('Muslim', 'இஸ்லாம்')}</option>
                            <option value="Any / No Bar">{tr('Any / Religion No Bar', 'எந்த மதமும் சம்மதம்')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Caste / Community', 'சாதி / சமூகம் விருப்பம்', 'ಜಾತಿ / ಸಮುದಾಯ ಆದ್ಯತೆ', 'जाति / समुदाय प्राथमिकता')}
                          </label>
                          <SelectOrOther
                            value={formData.partnerCaste}
                            onChange={(val) => setFormData({ ...formData, partnerCaste: val })}
                            options={PARTNER_CASTE_PREF_OPTIONS}
                            lang={lang}
                            placeholder={tr('Select Preferred Caste', 'விரும்பும் சாதியைத் தேர்ந்தெடுக்கவும்')}
                            otherPlaceholder={tr('Specify caste preference', 'சாதி விருப்பத்தை எழுதுக')}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Sub-Caste / Sect Preference', 'உட்பிரிவு விருப்பம்', 'ಉಪಜಾತಿ ಆದ್ಯತೆ', 'उपजाति प्राथमिकता')}
                          </label>
                          <SelectOrOther
                            value={formData.partnerSubCaste}
                            onChange={(val) => setFormData({ ...formData, partnerSubCaste: val })}
                            options={PARTNER_SUBCASTE_PREF_OPTIONS}
                            lang={lang}
                            placeholder={tr('Select Sub-Caste Preference', 'உட்பிரிவு விருப்பத்தைத் தேர்ந்தெடுக்கவும்')}
                            otherPlaceholder={tr('Specify sub-caste', 'உட்பிரிவைக் குறிப்பிடுக')}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Gothram / Kulam Preference', 'கோத்திரம் / குலம் விதிமுறை', 'ಗೋತ್ರ / ಕುಲ ಆದ್ಯತೆ', 'गोत्र / कुल प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerGothramPreference}
                            onChange={(e) => setFormData({ ...formData, partnerGothramPreference: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Exclude Same Gothram">{tr('Exclude Same Gothram / Kulam (Standard)', 'அதே கோத்திரம் / குலம் தவிர்க்க')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Mother Tongue', 'தாய்மொழி விருப்பம்', 'ಮಾತೃಭಾಷೆ ಆದ್ಯತೆ', 'मातृभाषा प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerMotherTongue}
                            onChange={(e) => setFormData({ ...formData, partnerMotherTongue: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="">{tr("Any / Doesn't Matter", 'எதுவும் / பொருட்டல்ல')}</option>
                            <option value="Tamil">{tr('Tamil', 'தமிழ்')}</option>
                            <option value="Telugu">{tr('Telugu', 'தெலுங்கு')}</option>
                            <option value="Kannada">{tr('Kannada', 'கன்னடம்')}</option>
                            <option value="Malayalam">{tr('Malayalam', 'மலையாளம்')}</option>
                            <option value="Hindi">{tr('Hindi', 'இந்தி')}</option>
                            <option value="English">{tr('English', 'ஆங்கிலம்')}</option>
                            <option value="Marathi">{tr('Marathi', 'மராத்தி')}</option>
                            <option value="Bengali">{tr('Bengali', 'வங்காளம்')}</option>
                            <option value="Gujarati">{tr('Gujarati', 'குஜராத்தி')}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 8C. Education, Career & Annual Income */}
                    <div className="p-3.5 rounded-2xl bg-indigo-50/40 dark:bg-stone-900/50 border border-indigo-200/70 dark:border-stone-800 space-y-3">
                      <div className="text-[11px] font-black uppercase tracking-wide text-indigo-900 dark:text-indigo-300">
                        {tr('3. Education, Career & Income', '3. கல்வி, தொழில் & வருமானம்', '3. ಶಿಕ್ಷಣ, ವೃತ್ತಿ ಮತ್ತು ಆದಾಯ', '3. शिक्षा, करियर एवं आय')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Education', 'கல்வித் தகுதி விருப்பம்', 'ಶಿಕ್ಷಣ ಆದ್ಯತೆ', 'शिक्षा प्राथमिकता')}
                          </label>
                          <SelectOrOther
                            value={formData.partnerEducation}
                            onChange={(val) => setFormData({ ...formData, partnerEducation: val })}
                            options={PARTNER_EDUCATION_PREF_OPTIONS}
                            lang={lang}
                            placeholder={tr('Select Preferred Education', 'கல்வி விருப்பத்தைத் தேர்ந்தெடுக்கவும்')}
                            otherPlaceholder={tr('Specify education preference', 'கல்வி விருப்பத்தை எழுதுக')}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Employment Sector', 'பணித் துறை', 'ಉದ್ಯೋಗ ಕ್ಷೇತ್ರ', 'रोजगार क्षेत्र')}
                          </label>
                          <select
                            value={formData.partnerEmploymentType}
                            onChange={(e) => setFormData({ ...formData, partnerEmploymentType: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                            <option value="Private / IT / MNC">{tr('Private / IT / MNC', 'தனியார் / IT / MNC')}</option>
                            <option value="Government / PSU">{tr('Government / PSU', 'அரசுப் பணி / PSU')}</option>
                            <option value="Business / Entrepreneur">{tr('Business / Entrepreneur', 'தொழில் / வியாபாரம்')}</option>
                            <option value="Doctor / CA / Self-Employed">{tr('Doctor / CA / Self-Employed', 'மருத்துவர் / CA / சுயதொழில்')}</option>
                            <option value="Homemaker / Working Both OK">{tr('Working or Homemaker OK', 'வேலை / இல்லத்தரசி இருவரும் சம்மதம்')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Occupation', 'தொழில் விருப்பம்', 'ಉದ್ಯೋಗ ಆದ್ಯತೆ', 'व्यवसाय प्राथमिकता')}
                          </label>
                          <SelectOrOther
                            value={formData.partnerOccupation}
                            onChange={(val) => setFormData({ ...formData, partnerOccupation: val })}
                            options={PARTNER_OCCUPATION_PREF_OPTIONS}
                            lang={lang}
                            placeholder={tr('Select Preferred Occupation', 'தொழில் விருப்பத்தைத் தேர்ந்தெடுக்கவும்')}
                            otherPlaceholder={tr('Specify occupation preference', 'தொழில் விருப்பத்தை எழுதுக')}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Annual Income', 'ஆண்டு வருமான விருப்பம்', 'ವಾರ್ಷಿಕ ಆದಾಯ ಆದ್ಯತೆ', 'वार्षिक आय प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerIncome}
                            onChange={(e) => setFormData({ ...formData, partnerIncome: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Any / Open">{tr('Any / Open', 'எதுவும் / தடையில்லை')}</option>
                            <option value="₹3 LPA & Above">₹3 LPA &amp; Above</option>
                            <option value="₹6 LPA & Above">₹6 LPA &amp; Above</option>
                            <option value="₹10 LPA & Above">₹10 LPA &amp; Above</option>
                            <option value="₹15 LPA & Above">₹15 LPA &amp; Above</option>
                            <option value="₹25 LPA & Above">₹25 LPA &amp; Above</option>
                            <option value="₹50 LPA & Above">₹50 LPA &amp; Above</option>
                            <option value="Abroad Salary (USD / AED / GBP / SGD)">Abroad (USD / AED / GBP / SGD)</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 8D. Location, Lifestyle & Family Preferences */}
                    <div className="p-3.5 rounded-2xl bg-emerald-50/40 dark:bg-stone-900/50 border border-emerald-200/70 dark:border-stone-800 space-y-3">
                      <div className="text-[11px] font-black uppercase tracking-wide text-emerald-900 dark:text-emerald-300">
                        {tr('4. Location, Lifestyle & Family Values', '4. இருப்பிடம், பழக்கவழக்கம் & குடும்பம்', '4. ಸ್ಥಳ, ಜೀವನಶೈಲಿ ಮತ್ತು ಕುಟುಂಬ', '4. स्थान, जीवनशैली एवं परिवार')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Country', 'விரும்பும் நாடு', 'ದೇಶ ಆದ್ಯತೆ', 'पसंदीदा देश')}
                          </label>
                          <select
                            value={formData.partnerLocationCountry}
                            onChange={(e) => setFormData({ ...formData, partnerLocationCountry: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="India">{tr('India Only', 'இந்தியா மட்டும்')}</option>
                            <option value="India or Abroad (NRI)">{tr('India or Abroad (NRI)', 'இந்தியா / வெளிநாடு (NRI)')}</option>
                            <option value="USA / Canada">{tr('USA / Canada', 'அமெரிக்கா / கனடா')}</option>
                            <option value="UK / Europe">{tr('UK / Europe', 'இங்கிலாந்து / ஐரோப்பா')}</option>
                            <option value="UAE / Gulf / Middle East">{tr('UAE / Gulf / Middle East', 'துபாய் / வளைகுடா')}</option>
                            <option value="Singapore / Malaysia">{tr('Singapore / Malaysia', 'சிங்கப்பூர் / மலேசியா')}</option>
                            <option value="Australia / New Zealand">{tr('Australia / New Zealand', 'ஆஸ்திரேலியா / நியூசிலாந்து')}</option>
                            <option value="Any Worldwide">{tr('Any Worldwide', 'உலகில் எங்கும்')}</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2 md:col-span-3">
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred State / Cities (Select from list)', 'விரும்பும் மாநிலம் / நகரங்கள் (பட்டியலில் தேர்ந்தெடுக்கவும்)', 'ರಾಜ್ಯ / ನಗರಗಳು', 'पसंदीदा राज्य / शहर')}
                          </label>
                          <MultiSelectChips
                            value={formData.partnerLocationStateCity}
                            onChange={(val) => setFormData({ ...formData, partnerLocationStateCity: val })}
                            options={PARTNER_STATE_CITY_OPTIONS}
                            lang={lang}
                            accent="emerald"
                            compact
                            customPlaceholder={tr('Add another city / state...', 'மற்ற ஊர் / மாநிலம் சேர்...')}
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Relocation / Settlement', 'இடமாற்ற விருப்பம்', 'ಸ್ಥಳಾಂತರ ಆದ್ಯತೆ', 'स्थानांतरण प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerRelocationPreference}
                            onChange={(e) => setFormData({ ...formData, partnerRelocationPreference: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Open to Relocate">{tr('Open to Relocate', 'இடம் மாறத் தயார்')}</option>
                            <option value="Same City / State Preferred">{tr('Same City / State Preferred', 'அதே நகரம் / மாநிலம்')}</option>
                            <option value="Abroad / NRI Preferred">{tr('Abroad / NRI Settled', 'வெளிநாடு / NRI')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Diet Preference', 'உணவு விருப்பம்', 'ಆಹಾರ ಆದ್ಯತೆ', 'खान-पान प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerDiet}
                            onChange={(e) => setFormData({ ...formData, partnerDiet: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                            <option value="Vegetarian">{tr('Vegetarian Only', 'சைவம் மட்டும்')}</option>
                            <option value="Vegetarian / Eggetarian">{tr('Veg / Eggetarian', 'சைவம் / முட்டை')}</option>
                            <option value="Non-Vegetarian">{tr('Non-Vegetarian OK', 'அசைவம் சம்மதம்')}</option>
                            <option value="Pure Veg / Sattvic / Jain">{tr('Pure Veg / Sattvic / Jain', 'சுத்த சைவம் / ஜைன உணவு')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Smoking Preference', 'புகைபிடித்தல்', 'ಧೂಮಪಾನ', 'धूम्रपान')}
                          </label>
                          <select
                            value={formData.partnerSmoking}
                            onChange={(e) => setFormData({ ...formData, partnerSmoking: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Strictly Non-Smoker">{tr('Strictly Non-Smoker', 'புகைபிடிக்காதவர் மட்டும்')}</option>
                            <option value="Occasionally OK">{tr('Occasionally OK', 'எப்போதாவது சம்மதம்')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Drinking Preference', 'மதுபானம்', 'ಮದ್ಯಪಾನ', 'मद्यपान')}
                          </label>
                          <select
                            value={formData.partnerDrinking}
                            onChange={(e) => setFormData({ ...formData, partnerDrinking: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Strictly Non-Drinker">{tr('Strictly Non-Drinker', 'மது அருந்தாதவர் மட்டும்')}</option>
                            <option value="Social / Occasionally OK">{tr('Social / Occasionally OK', 'எப்போதாவது சம்மதம்')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Family Type', 'குடும்ப அமைப்பு', 'ಕುಟುಂಬ ಪ್ರಕಾರ', 'परिवार प्रकार')}
                          </label>
                          <select
                            value={formData.partnerFamilyType}
                            onChange={(e) => setFormData({ ...formData, partnerFamilyType: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                            <option value="Nuclear Family">{tr('Nuclear Family', 'தனிக்குடும்பம்')}</option>
                            <option value="Joint Family">{tr('Joint Family', 'கூட்டுக்குடும்பம்')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Family Values', 'குடும்ப பண்பாடு', 'ಕುಟುಂಬ ಮೌಲ್ಯಗಳು', 'पारिवारिक मूल्य')}
                          </label>
                          <select
                            value={formData.partnerFamilyValues}
                            onChange={(e) => setFormData({ ...formData, partnerFamilyValues: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                            <option value="Traditional">{tr('Traditional', 'பாரம்பரியம்')}</option>
                            <option value="Moderate">{tr('Moderate', 'நடுத்தரமான')}</option>
                            <option value="Traditional / Moderate">{tr('Traditional / Moderate', 'பாரம்பரியம் / நடுத்தர')}</option>
                            <option value="Liberal / Modern">{tr('Liberal / Modern', 'நவீன சிந்தனை')}</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* 8E. Vedic Horoscope, Porutham & Dosha Preferences */}
                    <div className="p-3.5 rounded-2xl bg-violet-50/40 dark:bg-stone-900/50 border border-violet-200/70 dark:border-stone-800 space-y-3">
                      <div className="text-[11px] font-black uppercase tracking-wide text-violet-900 dark:text-violet-300">
                        {tr('5. Vedic Horoscope, Porutham & Dosha Preferences', '5. ஜாதகப் பொருத்தம் & தோஷ விருப்பங்கள்', '5. ಜಾತಕ ಹೊಂದಾಣಿಕೆ ಮತ್ತು ದೋಷ ಆದ್ಯತೆಗಳು', '5. वैदिक कुंडली, पोरुथम एवं दोष प्राथमिकताएं')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Horoscope Matching', 'ஜாதகப் பொருத்தம்', 'ಜಾತಕ ಹೊಂದಾಣಿಕೆ', 'कुंडली मिलान')}
                          </label>
                          <select
                            value={formData.partnerHoroscopeMatch}
                            onChange={(e) => setFormData({ ...formData, partnerHoroscopeMatch: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Must Match">{tr('Must Match (Mandatory)', 'பொருத்தம் அவசியம்')}</option>
                            <option value="Flexible / Moderate">{tr('Flexible / Moderate', 'நெகிழ்வான பொருத்தம்')}</option>
                            <option value="Not Mandatory">{tr('Not Mandatory', 'கட்டாயமில்லை')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Min Porutham / Guna Score', 'குறைந்தபட்ச பொருத்தம் / குணம்', 'ಕನಿಷ್ಠ ಹೊಂದಾಣಿಕೆ', 'न्यूनतम गुण / पोरुथम')}
                          </label>
                          <select
                            value={formData.partnerMinPorutham}
                            onChange={(e) => setFormData({ ...formData, partnerMinPorutham: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="Any">{tr('Any Score', 'எந்த மதிப்பெண்ணும்')}</option>
                            <option value="Min 6/10 Poruthams">{tr('Min 6/10 Tamil Poruthams', 'குறைந்தது 6/10 பொருத்தம்')}</option>
                            <option value="Min 7/10 Poruthams">{tr('Min 7/10 Tamil Poruthams', 'குறைந்தது 7/10 பொருத்தம்')}</option>
                            <option value="Min 8/10 Poruthams">{tr('Min 8/10 Tamil Poruthams', 'குறைந்தது 8/10 பொருத்தம்')}</option>
                            <option value="Min 18/36 Gunas">{tr('Min 18/36 Ashtakoota Gunas', 'குறைந்தது 18/36 குணங்கள்')}</option>
                            <option value="Min 24/36 Gunas">{tr('Min 24/36 Ashtakoota Gunas', 'குறைந்தது 24/36 குணங்கள்')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Chevvai / Manglik Dosha', 'செவ்வாய் தோஷ விருப்பம்', 'ಕುಜ ದೋಷ ಆದ್ಯತೆ', 'मंगल दोष प्राथमिकता')}
                          </label>
                          <select
                            value={formData.partnerDoshaPreference}
                            onChange={(e) => setFormData({ ...formData, partnerDoshaPreference: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="No Dosha / Matching Dosha">{tr('No Dosha / Matching Dosha', 'தோஷமில்லை / சம தோஷம்', 'ದೋಷವಿಲ್ಲ / ಸಮ ದೋಷ', 'दोष मुक्त / सम दोष')}</option>
                            <option value="No Chevvai Dosha Only">{tr('Shuddha Jathagam (No Dosha)', 'சுத்த ஜாதகம் மட்டும்')}</option>
                            <option value="Must have Chevvai Dosha">{tr('Must have Chevvai Dosha', 'செவ்வாய் தோஷம் அவசியம்', 'ಕುಜ ದೋಷ ಇರಬೇಕು', 'मंगल दोष आवश्यक')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல', 'ಅಡ್ಡಿಯಿಲ್ಲ', 'कोई भी')}</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Rahu-Ketu / Naga Dosha', 'ராகு-கேது / நாக தோஷம்', 'ರಾಹು-ಕೇತು ದೋಷ', 'राहु-केतु / नाग दोष')}
                          </label>
                          <select
                            value={formData.partnerRahuKetuPreference}
                            onChange={(e) => setFormData({ ...formData, partnerRahuKetuPreference: e.target.value })}
                            className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium"
                          >
                            <option value="No Dosha / Matching Dosha">{tr('No Dosha / Matching Dosha', 'தோஷமில்லை / சம தோஷம்')}</option>
                            <option value="No Rahu-Ketu Dosha">{tr('No Rahu-Ketu Dosha Only', 'ராகு-கேது தோஷமற்றது')}</option>
                            <option value="Doesn't Matter">{tr("Doesn't Matter", 'பொருட்டல்ல')}</option>
                          </select>
                        </div>

                        <div className="sm:col-span-2 md:col-span-3">
                          <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                            {tr('Preferred Nakshatras / Stars (Select from list — Optional)', 'விரும்பும் நட்சத்திரங்கள் (பட்டியலில் தேர்ந்தெடுக்கவும் — விருப்பம்)', 'ಆದ್ಯತೆಯ ನಕ್ಷತ್ರಗಳು', 'पसंदीदा नक्षत्र (वैकल्पिक)')}
                          </label>
                          <MultiSelectChips
                            value={formData.partnerPreferredStars}
                            onChange={(val) => setFormData({ ...formData, partnerPreferredStars: val })}
                            options={NAKSHATRA_OPTIONS}
                            formatLabel={(n) => formatNakshatra(n, lang)}
                            lang={lang}
                            accent="violet"
                            compact
                            allowCustom={false}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Special Notes */}
                    <div>
                      <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Other Expectations / Special Notes', 'கூடுதல் எதிர்பார்ப்புகள்', 'ಇತರ ನಿರೀಕ್ಷೆಗಳು', 'अन्य विशेष अपेक्षाएं')}
                      </label>
                      <textarea
                        rows={3}
                        value={formData.partnerExpectations}
                        onChange={(e) => setFormData({ ...formData, partnerExpectations: e.target.value })}
                        placeholder={tr('Looking for a well-educated, caring, respectful partner with strong family values...', 'நல்ல குணமும் பண்பும் உள்ள, குடும்ப மதிப்புள்ள துணையை எதிர்பார்க்கிறோம்...', 'ಉತ್ತಮ ಸಂಸ್ಕಾರಯುತ ಜೀವನ ಸಂಗಾತಿಗಾಗಿ ಹುಡುಕಾಟ...', 'सुसंस्कृत और समझदार जीवनसाथी की तलाश...')}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] focus:ring-2 focus:ring-rose-400"
                      />
                    </div>
                  </div>
                )}

                {/* STEP 9: Contact Information & Privacy */}
                {wizardStep === 9 && (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                      <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <Phone className="w-5 h-5 text-indigo-600" />
                        {tr('Step 9: Contact Information & Privacy Settings', 'நிலை 9: தொடர்பு & பாதுகாப்பு அமைப்புகள்', 'ಹಂತ 9: ಸಂಪರ್ಕ ಮತ್ತು ಗೌಪ್ಯತೆ', 'चरण 9: संपर्क एवं गोपनीयता सेटिंग्स')}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-stone-400">
                        {tr('Designated contact person and privacy restrictions for phone and WhatsApp.', 'தொடர்பு கொள்ள வேண்டிய நபர் மற்றும் அலைபேசி எண் பாதுகாப்பு அமைப்புகள்.', 'ಸಂಪರ್ಕಿಸಬೇಕಾದ ವ್ಯಕ್ತಿ ಮತ್ತು ಫೋನ್ ಸಂಖ್ಯೆಯ ಗೌಪ್ಯತೆ ವಿವರ.', 'संपर्क व्यक्ति एवं मोबाइल गोपनीयता सेटिंग्स।')}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Contact Person Name*', 'தொடர்பு கொள்ள வேண்டியவர்*', 'ಸಂಪರ್ಕಿಸಬೇಕಾದ ವ್ಯಕ್ತಿ*', 'संपर्क सूत्र व्यक्ति*')}
                        </label>
                        <input
                          type="text"
                          value={formData.contactPerson}
                          onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-semibold focus:ring-2 focus:ring-rose-400"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Relationship to Candidate*', 'உறவுமுறை*', 'ಸಂಬಂಧ*', 'संबंध*')}
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Father, Self, Mother, Brother"
                          value={formData.contactPersonRelation}
                          onChange={(e) => setFormData({ ...formData, contactPersonRelation: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Alternate Mobile Number', 'மாற்று அலைபேசி எண்', 'ಪರ್ಯಾಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', 'वैकल्पिक मोबाइल नंबर')}
                        </label>
                        <input
                          type="tel"
                          value={formData.altMobile}
                          onChange={(e) => setFormData({ ...formData, altMobile: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs font-medium focus:ring-2 focus:ring-rose-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Preferred Contact Method', 'விருப்பமான தொடர்பு முறை', 'ಆದ್ಯತೆಯ ಸಂಪರ್ಕ ವಿಧಾನ', 'पसंदीदा संपर्क माध्यम')}
                        </label>
                        <select
                          value={formData.preferredContactMethod}
                          onChange={(e) => setFormData({ ...formData, preferredContactMethod: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="WhatsApp & Direct Call">{tr('WhatsApp & Direct Call', 'வாட்ஸ்அப் & நேரடி அழைப்பு', 'ವಾಟ್ಸಾಪ್ & ನೇರ ಕರೆ', 'व्हाट्सएप एवं कॉल')}</option>
                          <option value="WhatsApp Only">{tr('WhatsApp Only', 'வாட்ஸ்அப் மட்டும்', 'ವಾಟ್ಸಾಪ್ ಮಾತ್ರ', 'केवल व्हाट्सएप')}</option>
                          <option value="Call Only">{tr('Direct Call Only', 'அழைப்பு மட்டும்', 'ಕರೆ ಮಾತ್ರ', 'केवल कॉल')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Best Time to Call', 'தொடர்பு கொள்ள ஏற்ற நேரம்', 'ಕರೆ ಮಾಡಲು ಸೂಕ್ತ ಸಮಯ', 'कॉल करने का उपयुक्त समय')}
                        </label>
                        <select
                          value={formData.bestTimeToCall}
                          onChange={(e) => setFormData({ ...formData, bestTimeToCall: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-medium focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Anytime (9 AM – 9 PM)">{tr('Anytime (9 AM – 9 PM)', 'எப்போதும் (காலை 9 – இரவு 9)', 'ಯಾವಾಗ ಬೇಕಾದರೂ', 'कभी भी (9 AM – 9 PM)')}</option>
                          <option value="Morning (9 AM – 12 PM)">{tr('Morning (9 AM – 12 PM)', 'காலை (9 – 12)', 'ಬೆಳಿಗ್ಗೆ (9 – 12)', 'सुबह (9 AM – 12 PM)')}</option>
                          <option value="Afternoon (2 PM – 5 PM)">{tr('Afternoon (2 PM – 5 PM)', 'மதியம் (2 – 5)', 'ಮಧ್ಯಾಹ್ನ (2 – 5)', 'दोपहर (2 PM – 5 PM)')}</option>
                          <option value="Evening (6 PM – 9 PM)">{tr('Evening (6 PM – 9 PM)', 'மாலை (6 – 9)', 'ಸಂಜೆ (6 – 9)', 'शाम (6 PM – 9 PM)')}</option>
                          <option value="Weekends Only">{tr('Weekends Only', 'வார இறுதி நாட்கள் மட்டும்', 'ವಾರಾಂತ್ಯದಲ್ಲಿ ಮಾತ್ರ', 'केवल सप्ताहांत')}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 dark:text-stone-300 mb-1">
                          {tr('Contact Details Visibility', 'தொடர்பு எண் பார்வை நிலை', 'ದೂರವಾಣಿ ಸಂಖ್ಯೆ ಗೋಚರತೆ', 'फोन नंबर दृश्यता')}
                        </label>
                        <select
                          value={formData.contactVisibility}
                          onChange={(e) => setFormData({ ...formData, contactVisibility: e.target.value })}
                          className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl text-xs bg-white dark:bg-[#1E1815] font-bold text-rose-700 dark:text-rose-400 focus:ring-2 focus:ring-rose-400"
                        >
                          <option value="Public">{tr('📞 Public (Visible to Members)', '📞 பொது (தொடர்பு எண் தெரியும்)', 'ಸಾರ್ವಜನಿಕ', 'सार्वजनिक')}</option>
                          <option value="Private">{tr('🔐 Private (Accepted / Unlocked Only)', '🔐 தனிப்பட்ட (ஏற்பிற்குப் பின்)', 'ಖಾಸಗಿ', 'निजी (स्वीकृति के बाद)')}</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* STEP 10: Preview & Publish */}
                {wizardStep === 10 && (
                  <div className="space-y-5">
                    <div className="border-b border-slate-100 dark:border-stone-800 pb-3 flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                          {tr('Step 10: Profile Preview & Final Activation', 'நிலை 10: முன்னோட்டம் & உறுதிப்படுத்தல்', 'ಹಂತ 10: ಪೂರ್ವವೀಕ್ಷಣೆ ಮತ್ತು ಸಕ್ರಿಯಗೊಳಿಸುವಿಕೆ', 'चरण 10: पूर्वावलोकन एवं अंतिम सत्यापन')}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-stone-400">
                          {tr('Review all details before publishing to the Vedic Matrimony directory.', 'வரன் விவரங்களைச் சரிபார்த்து பதிவைச் செயல்படுத்தவும்.', 'ಪ್ರಕಟಿಸುವ ಮುನ್ನ ಎಲ್ಲಾ ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.', 'प्रकाशित करने से पूर्व सभी विवरणों की समीक्षा करें।')}
                        </p>
                      </div>
                      <div className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 rounded-full text-xs font-bold">
                        {tr('Completeness', 'முழுமை நிலை', 'ಪೂರ್ಣತೆ', 'पूर्णता')}: {computeCurrentCompleteness()}%
                      </div>
                    </div>

                    {/* Preview Bio Card */}
                    <div className="bg-gradient-to-r from-rose-50/50 via-pink-50/30 to-amber-50/50 border border-rose-200 dark:border-rose-800/50 rounded-3xl p-5 shadow-xs flex flex-col md:flex-row gap-5">
                      <div className="w-full md:w-44 shrink-0 space-y-2">
                        <div className="w-full h-56 rounded-2xl overflow-hidden shadow-md bg-white dark:bg-stone-900 flex items-center justify-center border border-rose-200 dark:border-stone-700 relative">
                          {formData.primaryPhotoUrl ? (
                            <img
                              src={formData.primaryPhotoUrl}
                              alt="Preview"
                              className={`w-full h-full object-cover ${formData.photoPrivacy === 'BlurUntilApproved' ? 'blur-[2px]' : ''}`}
                            />
                          ) : (
                            <Camera className="w-10 h-10 text-rose-300" />
                          )}
                          {formData.photoPrivacy && formData.photoPrivacy !== 'Public' && (
                            <span className="absolute bottom-2 left-2 right-2 text-center text-[9px] font-bold bg-slate-900/80 text-amber-200 px-2 py-0.5 rounded-full">
                              🔒 {formData.photoPrivacy}
                            </span>
                          )}
                        </div>
                        {(formData.photoGallery || []).length > 0 && (
                          <div className="flex gap-1.5 overflow-x-auto">
                            {formData.photoGallery.map((gUrl, gi) => (
                              <img key={gi} src={gUrl} alt={`G${gi + 1}`} className="w-10 h-10 rounded-lg object-cover border border-rose-200" />
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="space-y-2.5 flex-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-600 text-white">
                            {formData.profileType === 'Bride' ? tr('Bride', 'மணமகள்', 'ವಧು', 'वधू') : tr('Groom', 'மணமகன்', 'ವರ', 'वर')}
                          </span>
                          <span className="text-slate-400 font-bold">•</span>
                          <span className="text-slate-600 dark:text-stone-400 font-semibold">{tr('Created by', 'பதிவு செய்தவர்', 'ರಚಿಸಿದವರು', 'निर्माता')} {formData.profileCreatedBy}</span>
                        </div>
                        <h3 className="text-xl font-black text-slate-900 dark:text-stone-100">{formData.name}</h3>
                        <p className="text-slate-600 dark:text-stone-400 font-medium">
                          {formData.age} {tr('Years', 'வயது', 'ವರ್ಷಗಳು', 'वर्ष')} • {formData.height} • {formatMaritalStatus(formData.maritalStatus, lang)} • {formData.city}, {formData.state}
                        </p>

                        <div className="p-2.5 bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-xl space-y-1">
                          <p className="font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                            {formatNakshatra(formData.starNakshatra, lang)} ({formData.padam} {tr('Padam', 'பாதம்', 'ಪಾದ', 'चरण')}) • {formatRasi(formData.rasiMoonSign, lang)}
                          </p>
                          <p className="text-[11px] text-amber-800 dark:text-amber-300">
                            {tr('Lagna', 'லக்னம்', 'ಲಗ್ன', 'लग्न')}: {formatRasi(formData.lagnamAscendant, lang)} • {formatDosha(formData.manglikDosha, lang)}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-700 dark:text-stone-300">
                          <p><strong>{tr('Education', 'கல்வி', 'ಶಿಕ್ಷಣ', 'शिक्षा')}:</strong> {formData.highestEducation}</p>
                          <p><strong>{tr('Profession', 'தொழில்', 'ವೃತ್ತಿ', 'व्यवसाय')}:</strong> {formData.occupation} ({formData.annualIncome})</p>
                          <p><strong>{tr('Caste / Gotra / Kulam', 'சாதி / கோத்திரம் / குலம்', 'ಜಾತಿ / ಗೋತ್ರ / ಕುಲ', 'जाति / गोत्र / कुल')}:</strong> {[formData.caste, formData.gotra, formData.kulam].filter(Boolean).join(', ') || '—'}</p>
                          <p><strong>{tr('Father', 'தந்தை', 'ತಂದೆ', 'पिता')}:</strong> {formData.fatherName} ({formData.fatherOccupation})</p>
                        </div>
                      </div>
                    </div>

                    {/* Terms Agreement */}
                    <div className="space-y-2 text-xs text-slate-600 dark:text-stone-400 border-t border-slate-100 dark:border-stone-800 pt-4">
                      <label className="flex items-center gap-2 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.termsAccepted}
                          onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
                          className="rounded text-rose-600 focus:ring-rose-500"
                        />
                        <span>{tr('I confirm all information provided is accurate and adheres to Astrojit Matrimony Guidelines.', 'வழங்கப்பட்டுள்ள அனைத்து விவரங்களும் உண்மையானவை என உறுதிப்படுத்துகிறேன்.', 'ನೀಡಿರುವ ಎಲ್ಲಾ ಮಾಹಿತಿಯು ನಿಖರವಾಗಿದೆ ಎಂದು ದೃಢೀಕರಿಸುತ್ತೇನೆ.', 'मैं पुष्टि करता/करती हूँ कि दी गई सभी जानकारी सत्य एवं सटीक है।')}</span>
                      </label>
                      <label className="flex items-center gap-2 font-medium cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formData.privacyAccepted}
                          onChange={(e) => setFormData({ ...formData, privacyAccepted: e.target.checked })}
                          className="rounded text-rose-600 focus:ring-rose-500"
                        />
                        <span>{tr('I agree to the Terms of Service & Privacy Policy for Vedic Matchmaking.', 'வைதீக திருமண சேவையின் விதிமுறைகள் மற்றும் தனியுரிமைக் கொள்கைகளை ஏற்கிறேன்.', 'ವೈದಿಕ ವಿವಾಹ ನಿಯಮಗಳು ಮತ್ತು ಗೌಪ್ಯತಾ ನೀತಿಯನ್ನು ಒಪ್ಪುತ್ತೇನೆ.', 'मैं सेवा की शर्तों एवं गोपनीयता नीति से सहमत हूँ।')}</span>
                      </label>
                    </div>
                  </div>
                )}

                {/* Validation Error Banner */}
                {wizardError && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-300 dark:border-rose-700/60 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{wizardError}</span>
                  </div>
                )}

                {/* Wizard Bottom Navigation Buttons */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={() => { setWizardError(''); setWizardStep(prev => Math.max(1, prev - 1)); }}
                    disabled={wizardStep === 1}
                    className="px-4 py-2 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 hover:bg-slate-50 dark:hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" /> {tr('Previous', 'முந்தைய நிலை', 'ಹಿಂದಿನ ಹಂತ', 'पिछला चरण')}
                  </button>

                  <div className="flex items-center gap-2">
                    {wizardStep < 10 ? (
                      <button
                        type="button"
                        onClick={handleNextWizardStep}
                        className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        {tr('Next Step', 'அடுத்த நிலை', 'ಮುಂದಿನ ಹಂತ', 'अगला चरण')} <ChevronRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={formSubmitting}
                        className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black shadow-lg flex items-center gap-2 transition-all cursor-pointer"
                      >
                        {formSubmitting ? (
                          <>
                            <Sparkles className="w-4 h-4 animate-spin" /> {tr('Activating Profile...', 'பதிவு செய்யப்படுகிறது...', 'ಪ್ರೊಫೈಲ್ ಸಕ್ರಿಯಗೊಳಿಸಲಾಗುತ್ತಿದೆ...', 'प्रोफाइल सक्रिय हो रही है...')}
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-4 h-4" /> {tr('Publish & Activate Matrimony Profile', 'வரன் பதிவைச் செயல்படுத்துக', 'ಪ್ರೊಫೈಲ್ ಪ್ರಕಟಿಸಿ ಮತ್ತು ಸಕ್ರಿಯಗೊಳಿಸಿ', 'प्रोफाइल प्रकाशित करें')}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: FAMILY MEMBERS & AUTOFILL MANAGER */}
      {/* ========================================================================= */}
      {activeTab === 'family' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 px-2.5 py-0.5 rounded-full">
                  {tr('FAMILY HOROSCOPE VAULT', 'குடும்ப ஜாதகப் பெட்டகம்', 'ಕುಟುಂಬ ಜಾತಕ ಕೋಶ', 'पारिवारिक कुंडली संग्रह')}
                </span>
              </div>
              <h2 className="text-xl font-black text-slate-900 dark:text-stone-100 mt-1">
                {tr('Astrojit Family Members & Astrological Profiles', 'குடும்ப உறுப்பினர்கள் & ஜாதகத் தகவல்', 'ಕುಟುಂಬ ಸದಸ್ಯರು ಮತ್ತು ಜಾತಕ ಮಾಹಿತಿ', 'परिवार के सदस्य एवं कुंडली विवरण')}
              </h2>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                {tr(
                  'Manage family members. Once their DOB and place are entered, Thirukanitha astrology is automatically computed for rapid matrimony matchmaking.',
                  'குடும்பத்தில் உள்ள மகன், மகள், சகோதரி அல்லது சகோதரரின் விவரங்களைச் சேமித்து வைத்து, உடனுக்குடன் வரன் பதிவு மற்றும் பொருத்த ஆய்வு செய்யுங்கள்.',
                  'ಕುಟುಂಬ ಸದಸ್ಯರ ವಿವರಗಳನ್ನು ನಿರ್ವಹಿಸಿ. ಜನ್ಮ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿದ ತಕ್ಷಣ ತಿರುಕಣಿತ ಜಾತಕವನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.',
                  'परिवार के सदस्यों का प्रबंधन करें। जन्म विवरण दर्ज करते ही थिरुकणिता गणना स्वतः उपलब्ध होगी।'
                )}
              </p>
            </div>

            <button
              onClick={() => setFamilyModalOpen(true)}
              className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-black rounded-xl shadow-md flex items-center gap-2 transition-all cursor-pointer self-start md:self-auto"
            >
              <Plus className="w-4 h-4" />
              {tr('+ Add New Family Member', '+ குடும்ப உறுப்பினர் சேர்க்க', '+ ಹೊಸ ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ', '+ नया पारिवारिक सदस्य जोड़ें')}
            </button>
          </div>

          {/* Family Members Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Primary Client Self Card */}
            <div className="bg-gradient-to-br from-amber-500/10 via-amber-100/30 to-yellow-500/10 border-2 border-amber-300 dark:border-amber-700/60 rounded-3xl p-5 space-y-3 relative shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase bg-amber-500 text-white px-2.5 py-0.5 rounded-full">
                  {tr('Primary Client (Self)', 'முதன்மைப் பயனர் (சுய விவரம்)', 'ಮುಖ್ಯ ಕ್ಲೈಂಟ್ (ಸ್ವತಃ)', 'मुख्य सदस्य (स्वयं)')}
                </span>
                <span className="text-xs font-bold text-amber-900 dark:text-amber-300">{user?.name || tr('Self Account', 'சுய கணக்கு')}</span>
              </div>

              <div className="space-y-1 text-xs text-slate-700 dark:text-stone-300">
                <p><strong>{tr('DOB', 'பிறந்த தேதி', 'ಹುಟ್ಟಿದ ದಿನಾಂಕ', 'जन्म तिथि')}:</strong> {formatDobDDMMYYYY(user?.dob, '-')}</p>
                <p><strong>{tr('Birth Place', 'பிறந்த இடம்', 'ಜನನ ಸ್ಥಳ', 'जन्म स्थान')}:</strong> {user?.dobPlace || '-'} {user?.dobTime ? `(${user?.dobTime})` : ''}</p>
                <p><strong>{tr('Mobile', 'மொபைல்', 'ಮೊಬೈಲ್', 'मोबाइल')}:</strong> {user?.mobile || '-'}</p>
              </div>

              <button
                onClick={() => {
                  handleAutofillPerson('client-self');
                  setActiveTab('register');
                  setWizardStep(1);
                }}
                className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {tr('Register Matrimony Profile', 'வரன் பதிவு செய்க', 'ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ', 'प्रोफाइल बनाएं')}
              </button>
            </div>

            {/* Other Saved Family Members */}
            {(autofillSources?.familyMembers || []).map((fm) => (
              <div
                key={fm.id}
                className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl p-5 space-y-3 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase bg-pink-100 dark:bg-pink-900/40 text-pink-900 px-2.5 py-0.5 rounded-full">
                      {tr(fm.relation, fm.relation === 'Sister' ? 'சகோதரி' : fm.relation === 'Brother' ? 'சகோதரன்' : fm.relation === 'Son' ? 'மகன்' : fm.relation === 'Daughter' ? 'மகள்' : 'உறவினர்')} ({(fm.gender === 'Bride' || fm.gender === 'female' || (fm.relation || '').toLowerCase().includes('sister') || (fm.relation || '').toLowerCase().includes('daughter')) ? tr('Bride', 'மணமகள்', 'ವಧು', 'वधू') : tr('Groom', 'மணமகன்', 'ವರ', 'वर')})
                    </span>
                    <span className="text-xs text-slate-400 font-mono">{tr('ID', 'எண்', 'ಐಡಿ', 'आईडी')}: {fm.id}</span>
                  </div>

                  <h3 className="text-base font-black text-slate-900 dark:text-stone-100">{fm.name}</h3>

                  <div className="space-y-1 mt-2 text-xs text-slate-600 dark:text-stone-400">
                    <p><strong>{tr('DOB', 'பிறந்த தேதி', 'ಹುಟ್ಟಿದ ದಿನಾಂಕ', 'जन्म तिथि')}:</strong> {formatDobDDMMYYYY(fm.dob, '-')} ({fm.age} {tr('Yrs', 'வயது', 'ವರ್ಷ', 'वर्ष')})</p>
                    <p><strong>{tr('Place', 'இடம்', 'ಸ್ಥಳ', 'स्थान')}:</strong> {fm.dobPlace}</p>
                    {fm.horoscope && (
                      <div className="p-2 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 rounded-xl my-2 text-[11px] text-amber-950 dark:text-amber-200 font-medium">
                        ✨ <strong>{fm.horoscope.nakshatra}</strong> • {fm.horoscope.rasi} • {fm.horoscope.chevvaiDosha}
                      </div>
                    )}
                    <p><strong>{tr('Father', 'தந்தை', 'ತಂದೆ', 'पिता')}:</strong> {fm.fatherName}</p>
                    <p><strong>{tr('Occupation', 'தொழில்', 'ವೃತ್ತಿ', 'व्यवसाय')}:</strong> {fm.occupation || tr('Professional', 'தொழில்முறை பணியாளர்', 'ವೃತ್ತಿಪರ', 'पेशेवर')}</p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    handleAutofillPerson(fm.id);
                    setActiveTab('register');
                    setWizardStep(1);
                  }}
                  className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer mt-3"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {tr(`Register Profile for ${fm.name}`, `${fm.name} அவர்களுக்கு வரன் பதிவு`, `${fm.name} ಅವರಿಗೆ ಪ್ರೊಫೈಲ್ ನೋಂದಾಯಿಸಿ`, `${fm.name} के लिए प्रोफाइल बनाएं`)}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* TAB 4: INTERESTS (RECEIVED & SENT) & SHORTLISTS WITH ACCEPT / REJECT      */}
      {/* ========================================================================= */}
      {activeTab === 'interests' && (() => {
        const ownIds = new Set([myOwnProfile?.id, myOwnProfile?.matrimonyId].filter(Boolean));
        const receivedInterests = interests.filter((int) =>
          int.direction === 'received' || int.isRecipient || (ownIds.size > 0 && ownIds.has(int.toProfileId) && !ownIds.has(int.fromProfileId))
        );
        const sentInterests = interests.filter((int) => !receivedInterests.some((r) => r.id === int.id));

        const resolveProfileById = (pid, fallbackObj = null) =>
          fallbackObj || profiles.find((p) => p.matrimonyId === pid || p.id === pid) || null;

        const statusBadgeClass = (st) => {
          if (st === 'accepted') return 'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300';
          if (st === 'rejected' || st === 'declined') return 'bg-rose-100 text-rose-900 border border-rose-300 dark:bg-rose-950/50 dark:text-rose-300';
          if (st === 'withdrawn') return 'bg-slate-200 text-slate-700 border border-slate-300 dark:bg-stone-800 dark:text-stone-300';
          return 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/50 dark:text-amber-300';
        };

        const statusLabel = (st) => {
          if (st === 'accepted') return tr('Accepted ✓', 'ஏற்கப்பட்டது ✓');
          if (st === 'rejected' || st === 'declined') return tr('Rejected', 'நிராகரிக்கப்பட்டது');
          if (st === 'withdrawn') return tr('Withdrawn', 'ரத்து செய்யப்பட்டது');
          return tr('Pending', 'நிலுவையில்');
        };

        return (
          <div className="space-y-5">
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl p-5 sm:p-6 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-black text-slate-900 dark:text-stone-100">
                  {tr('My Matrimony Interests & Shortlists', 'விருப்பங்கள் & சேமிக்கப்பட்ட வரன்கள்', 'ನನ್ನ ಆಸಕ್ತಿಗಳು ಮತ್ತು ಉಳಿಸಿದ ಪ್ರೊಫೈಲ್‌ಗಳು', 'मेरी रुचियां एवं पसंदीदा प्रोफाइलें')}
                </h2>
                <p className="text-xs text-slate-500 dark:text-stone-400">
                  {tr('Accept or reject received interest requests, track sent requests, and manage your shortlisted profiles.', 'வந்த விருப்பக் கோரிக்கைகளை ஏற்கவோ நிராகரிக்கவோ, அனுப்பிய கோரிக்கைகளையும் சேமித்த வரன்களையும் நிர்வகியுங்கள்.')}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                  📥 {tr('Received', 'வந்தவை')}: {receivedInterests.length}
                </span>
                <span className="px-3 py-1 rounded-full bg-pink-100 text-pink-900 border border-pink-300">
                  📤 {tr('Sent', 'அனுப்பியவை')}: {sentInterests.length}
                </span>
                <span className="px-3 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300">
                  🔖 {tr('Shortlisted', 'சேமித்தவை')}: {shortlists.length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* PANEL 1: RECEIVED INTEREST REQUESTS (WITH ACCEPT & REJECT BUTTONS) */}
              <div className="bg-white dark:bg-[#1E1815] border border-amber-200/90 dark:border-stone-700 rounded-3xl p-5 shadow-xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-emerald-600 fill-emerald-600" />
                  {tr('Received Interest Requests', 'வந்த விருப்பக் கோரிக்கைகள்')} ({receivedInterests.length})
                </h3>

                {receivedInterests.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-stone-900/70 rounded-2xl text-slate-500 dark:text-stone-400 text-xs">
                    {tr('No received interest requests yet.', 'இதுவரை விருப்பக் கோரிக்கைகள் எதுவும் வரவில்லை.')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {receivedInterests.map((int) => {
                      const senderProf = resolveProfileById(int.fromProfileId, int.fromProfile);
                      const isBusy = interestBusyId === int.id;
                      const st = int.status === 'declined' ? 'rejected' : (int.status || 'pending');
                      const contactVisible = senderProf ? isContactDirectlyVisible(senderProf) : false;

                      return (
                        <div key={int.id} className="p-3.5 bg-amber-50/40 dark:bg-stone-900/70 border border-amber-200/80 dark:border-stone-700 rounded-2xl space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              {senderProf && (
                                <img
                                  src={getMatrimonyPhoto(senderProf)}
                                  onError={handleMatrimonyPhotoError(senderProf)}
                                  alt={senderProf.name}
                                  className={`w-12 h-12 rounded-xl object-cover object-top shrink-0 ${senderProf.photoProtected && st !== 'accepted' ? 'blur-xs' : ''}`}
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs truncate">
                                    {senderProf?.name || int.fromProfileId}
                                  </h4>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${statusBadgeClass(st)}`}>
                                    {statusLabel(st)}
                                  </span>
                                </div>
                                {senderProf && (
                                  <p className="text-[10.5px] text-slate-500 dark:text-stone-400">
                                    {senderProf.age} {tr('Yrs', 'வயது')} • {senderProf.starNakshatra || senderProf.nakshatra || '—'} • {senderProf.city || '—'}
                                  </p>
                                )}
                                <p className="text-[10.5px] text-slate-600 dark:text-stone-400 mt-0.5 italic">"{int.message}"</p>
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(int.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-amber-200/50 dark:border-stone-800">
                            {st !== 'accepted' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUpdateInterestStatus(int.id, 'accepted')}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-black cursor-pointer disabled:opacity-50"
                              >
                                ✓ {tr('Accept', 'ஏற்கவும்')}
                              </button>
                            )}
                            {st !== 'rejected' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUpdateInterestStatus(int.id, 'rejected')}
                                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[11px] font-black cursor-pointer disabled:opacity-50"
                              >
                                ✕ {tr('Reject', 'நிராகரி')}
                              </button>
                            )}
                            {senderProf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleCheckCompatibility(senderProf)}
                                  className="px-2.5 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-xl text-[10.5px] font-bold cursor-pointer"
                                >
                                  {tr('Match', 'பொருத்தம்')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setBiodataModalProfile(senderProf)}
                                  className="px-2.5 py-1.5 bg-white dark:bg-stone-800 border border-slate-300 dark:border-stone-700 text-slate-800 dark:text-stone-200 rounded-xl text-[10.5px] font-bold cursor-pointer"
                                >
                                  {tr('Bio-Data', 'ஜாதகம்')}
                                </button>
                                {(st === 'accepted' || contactVisible) && (
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockContact(senderProf)}
                                    className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Phone className="w-3 h-3" /> {tr('Contact', 'தொடர்பு')}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* PANEL 2: SENT INTEREST REQUESTS */}
              <div className="bg-white dark:bg-[#1E1815] border border-pink-200/80 dark:border-stone-700 rounded-3xl p-5 shadow-xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
                  <Heart className="w-4 h-4 text-pink-600 fill-pink-600" />
                  {tr('Sent Interests', 'அனுப்பிய விருப்பங்கள்')} ({sentInterests.length})
                </h3>

                {sentInterests.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 dark:bg-stone-900/70 rounded-2xl text-slate-500 dark:text-stone-400 text-xs">
                    {tr('You have not sent any interest requests yet.', 'நீங்கள் இன்னும் விருப்பக் கோரிக்கை எதுவும் அனுப்பவில்லை.')}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {sentInterests.map((int) => {
                      const targetProf = resolveProfileById(int.toProfileId, int.toProfile);
                      const isBusy = interestBusyId === int.id;
                      const st = int.status === 'declined' ? 'rejected' : (int.status || 'pending');
                      const contactVisible = targetProf ? isContactDirectlyVisible(targetProf) : false;

                      return (
                        <div key={int.id} className="p-3.5 bg-pink-50/50 dark:bg-pink-950/25 border border-pink-200/80 dark:border-stone-700 rounded-2xl space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              {targetProf && (
                                <img
                                  src={getMatrimonyPhoto(targetProf)}
                                  onError={handleMatrimonyPhotoError(targetProf)}
                                  alt={targetProf.name}
                                  className={`w-12 h-12 rounded-xl object-cover object-top shrink-0 ${targetProf.photoProtected && st !== 'accepted' ? 'blur-xs' : ''}`}
                                />
                              )}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <h4 className="font-black text-slate-900 dark:text-stone-100 text-xs truncate">
                                    {user?.role === 'company'
                                      ? `${resolveProfileById(int.fromProfileId, int.fromProfile)?.name || int.fromProfileId} → ${targetProf?.name || int.toProfileId}`
                                      : (targetProf?.name || int.toProfileId)}
                                  </h4>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${statusBadgeClass(st)}`}>
                                    {statusLabel(st)}
                                  </span>
                                </div>
                                {targetProf && (
                                  <p className="text-[10.5px] text-slate-500 dark:text-stone-400">
                                    {targetProf.age} {tr('Yrs', 'வயது')} • {targetProf.starNakshatra || targetProf.nakshatra || '—'} • {targetProf.city || '—'}
                                  </p>
                                )}
                                <p className="text-[10.5px] text-slate-600 dark:text-stone-400 mt-0.5 italic">"{int.message}"</p>
                              </div>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(int.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-pink-200/50 dark:border-stone-800">
                            {user?.role === 'company' && st !== 'accepted' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUpdateInterestStatus(int.id, 'accepted')}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10.5px] font-black cursor-pointer disabled:opacity-50"
                              >
                                ✓ {tr('Accept', 'ஏற்க')}
                              </button>
                            )}
                            {user?.role === 'company' && st !== 'rejected' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUpdateInterestStatus(int.id, 'rejected')}
                                className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-[10.5px] font-black cursor-pointer disabled:opacity-50"
                              >
                                ✕ {tr('Reject', 'நிராகரி')}
                              </button>
                            )}
                            {st === 'pending' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleUpdateInterestStatus(int.id, 'withdrawn')}
                                className="px-2.5 py-1.5 bg-slate-200 hover:bg-rose-100 text-slate-800 hover:text-rose-800 rounded-xl text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                ✕ {tr('Cancel / Reject', 'ரத்து செய்க')}
                              </button>
                            )}
                            {(st === 'rejected' || st === 'withdrawn') && targetProf && (
                              <button
                                type="button"
                                disabled={interestBusyId === (targetProf.matrimonyId || targetProf.id)}
                                onClick={() => handleSendInterest(targetProf.matrimonyId || targetProf.id)}
                                className="px-2.5 py-1.5 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                              >
                                💗 {tr('Re-send Interest', 'மீண்டும் அனுப்பு')}
                              </button>
                            )}
                            {targetProf && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleCheckCompatibility(targetProf)}
                                  className="px-2.5 py-1.5 bg-rose-100 hover:bg-rose-200 text-rose-900 rounded-xl text-[10.5px] font-bold cursor-pointer"
                                >
                                  {tr('Match', 'பொருத்தம்')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setBiodataModalProfile(targetProf)}
                                  className="px-2.5 py-1.5 bg-white dark:bg-stone-800 border border-slate-300 dark:border-stone-700 text-slate-800 dark:text-stone-200 rounded-xl text-[10.5px] font-bold cursor-pointer"
                                >
                                  {tr('Bio-Data', 'ஜாதகம்')}
                                </button>
                                {(st === 'accepted' || contactVisible) && (
                                  <button
                                    type="button"
                                    onClick={() => handleUnlockContact(targetProf)}
                                    className="px-2.5 py-1.5 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Phone className="w-3 h-3" /> {tr('Contact', 'தொடர்பு')}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* PANEL 3: SHORTLISTED PROFILES (WITH ACCEPT / REJECT / SEND INTEREST / REMOVE) */}
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl p-5 shadow-xs space-y-4">
              <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-rose-600 fill-rose-600" />
                {tr('Shortlisted Profiles', 'சேமிக்கப்பட்ட வரன்கள்', 'ಉಳಿಸಿದ ಪ್ರೊಫೈಲ್‌ಗಳು', 'पसंदीदा प्रोफाइलें')} ({shortlists.length})
              </h3>

              {shortlists.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 dark:bg-stone-900/70 rounded-2xl text-slate-500 dark:text-stone-400 text-xs">
                  {tr('No shortlisted profiles yet. Bookmark profiles while browsing!', 'சேமிக்கப்பட்ட வரன்கள் எதுவும் இல்லை. வரன்களைப் பார்வையிடும்போது புக்மார்க் செய்யலாம்!', 'ಯಾವುದೇ ಪ್ರೊಫೈಲ್ ಉಳಿಸಿಲ್ಲ!', 'अभी कोई पसंदीदा प्रोफाइल नहीं है।')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {shortlists.map((s) => {
                    const prof = resolveProfileById(s.profileId, s.profile);
                    if (!prof) return null;
                    const pid = prof.matrimonyId || prof.id;
                    const pIds = new Set([prof.id, prof.matrimonyId].filter(Boolean));
                    const matchedInt =
                      s.interest ||
                      interests.find((i) => pIds.has(i.fromProfileId) || pIds.has(i.toProfileId)) ||
                      null;
                    const isReceivedPending =
                      matchedInt &&
                      (matchedInt.direction === 'received' || matchedInt.isRecipient) &&
                      matchedInt.status === 'pending';
                    const isAccepted = matchedInt?.status === 'accepted';
                    const isSentPending =
                      matchedInt &&
                      !(matchedInt.direction === 'received' || matchedInt.isRecipient) &&
                      matchedInt.status === 'pending';
                    const contactVisible = isContactDirectlyVisible(prof);

                    return (
                      <div key={s.id} className="p-3.5 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-2xl space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={getMatrimonyPhoto(prof)}
                              onError={handleMatrimonyPhotoError(prof)}
                              alt={prof.name}
                              className={`w-12 h-12 rounded-xl object-cover object-top shrink-0 ${prof.photoProtected && !contactVisible ? 'blur-xs' : ''}`}
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="font-bold text-slate-900 dark:text-stone-100 text-xs truncate">{prof.name}</h4>
                                {matchedInt && (
                                  <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full uppercase ${statusBadgeClass(matchedInt.status)}`}>
                                    {statusLabel(matchedInt.status)}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500 dark:text-stone-400">
                                {prof.age} {tr('Yrs', 'வயது', 'ವರ್ಷ', 'वर्ष')} • {prof.starNakshatra || prof.nakshatra || '—'} • {prof.city || '—'}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-1.5 pt-1 border-t border-slate-200/70 dark:border-stone-800">
                          {isReceivedPending ? (
                            <>
                              <button
                                type="button"
                                disabled={interestBusyId === matchedInt.id}
                                onClick={() => handleUpdateInterestStatus(matchedInt.id, 'accepted')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10.5px] font-black cursor-pointer disabled:opacity-50"
                              >
                                ✓ {tr('Accept', 'ஏற்க')}
                              </button>
                              <button
                                type="button"
                                disabled={interestBusyId === matchedInt.id}
                                onClick={() => handleUpdateInterestStatus(matchedInt.id, 'rejected')}
                                className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10.5px] font-black cursor-pointer disabled:opacity-50"
                              >
                                ✕ {tr('Reject', 'நிராகரி')}
                              </button>
                            </>
                          ) : isAccepted ? (
                            <button
                              type="button"
                              onClick={() => handleUnlockContact(prof)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3" /> {tr('Contact', 'தொடர்பு')}
                            </button>
                          ) : isSentPending ? (
                            <button
                              type="button"
                              disabled={interestBusyId === matchedInt.id}
                              onClick={() => handleUpdateInterestStatus(matchedInt.id, 'withdrawn')}
                              className="px-2.5 py-1 bg-amber-100 hover:bg-rose-100 text-amber-900 hover:text-rose-800 rounded-lg text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              ✕ {tr('Cancel Interest', 'விருப்பம் ரத்து')}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={interestBusyId === pid}
                              onClick={() => handleSendInterest(pid)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10.5px] font-bold cursor-pointer disabled:opacity-50"
                            >
                              ✓ {tr('Accept / Send Interest', 'விருப்பம் அனுப்பு')}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCheckCompatibility(prof)}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[10.5px] font-bold cursor-pointer"
                          >
                            {tr('Match', 'பொருத்தம்', 'ಹೊಂದಾಣಿಕೆ', 'मिलान')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setBiodataModalProfile(prof)}
                            className="px-2.5 py-1 bg-white dark:bg-stone-800 border border-slate-300 dark:border-stone-700 text-slate-800 dark:text-stone-200 rounded-lg text-[10.5px] font-bold cursor-pointer"
                          >
                            {tr('Bio-Data', 'ஜாதகம்')}
                          </button>
                          {!isAccepted && contactVisible && (
                            <button
                              type="button"
                              onClick={() => handleUnlockContact(prof)}
                              className="px-2.5 py-1 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-lg text-[10.5px] font-bold cursor-pointer inline-flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3" /> {tr('Contact', 'தொடர்பு')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleShortlist(pid)}
                            className="px-2.5 py-1 bg-slate-200 hover:bg-rose-600 text-slate-700 hover:text-white rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors"
                            title={tr('Remove / Reject from Shortlist', 'சேமிப்பிலிருந்து நீக்கு')}
                          >
                            ✕ {tr('Remove', 'நீக்கு')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL: LIVE VEDIC COMPATIBILITY MODAL (36 GUNAS & 10 PORUTHAMS) */}
      {/* ========================================================================= */}
      {compatibilityModal.isOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-3xl max-w-2xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-rose-600 via-pink-600 to-amber-600 text-white p-5 relative">
              <button
                onClick={() => setCompatibilityModal(prev => ({ ...prev, isOpen: false }))}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                  {tr('AUTHENTIC THIRUKANITHA HOROSCOPE MATCH', 'திருக்கணித முறைப்படி துல்லிய ஜாதகப் பொருத்தம்', 'ತಿರುಕಣಿತ ನಿಖರ ಜಾತಕ ಹೊಂದಾಣಿಕೆ', 'थिरुकणिता सटीक कुंडली मिलान')}
                </span>
              </div>
              <h3 className="text-xl font-black mt-1">
                {tr('Vedic Kundli & 10 Poruthams Compatibility', 'அஷ்டகூட 36 குணங்கள் & 10 பொருத்தங்கள் ஆய்வு', 'ವೈದಿಕ ಜಾತಕ ಮತ್ತು 10 ಹೊಂದಾಣಿಕೆಗಳ ವಿಶ್ಲೇಷಣೆ', 'वैदिक कुंडली एवं 10 पोरुथम मिलान')}
              </h3>
              <p className="text-xs text-rose-50 mt-1">
                {tr(
                  'Deep astrological mutual alignment based on Thirukanitha ephemeris and Maharishi Parashara rules.',
                  'திருக்கணிதப் பஞ்சாங்கம் மற்றும் பராசர முனிவர் விதிகளின்படி கணிக்கப்பட்ட பொருத்தம்.',
                  'ತಿರುಕಣಿತ ಪದ್ಧತಿಯಂತೆ ಗ್ರಹಗಳ ಹೊಂದಾಣಿಕೆ ವಿಶ್ಲೇಷಣೆ.',
                  'थिरुकणिता पंचांग एवं पराशर सिद्धांत पर आधारित प्रामाणिक विश्लेषण।'
                )}
              </p>
            </div>

            {/* Modal Content */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs text-slate-700 dark:text-stone-300">
              {compatibilityModal.loading ? (
                <div className="py-12 text-center space-y-3">
                  <Sparkles className="w-10 h-10 text-rose-600 animate-spin mx-auto" />
                  <p className="text-sm font-bold text-slate-800 dark:text-stone-200">
                    {tr('Computing 36 Gunas Ashtakoota, 10 Tamil Poruthams & Chevvai Dosha...', '10 பொருத்தங்கள் மற்றும் 36 குணங்கள் கணக்கிடப்படுகின்றன...', '10 ಹೊಂದಾಣಿಕೆಗಳು ಮತ್ತು 36 ಗುಣಗಳನ್ನು ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತಿದೆ...', '10 पोरुथम एवं 36 गुणों की गणना जारी है...')}
                  </p>
                </div>
              ) : compatibilityModal.result ? (
                <div className="space-y-4">
                  {/* Candidates Comparison Ribbon */}
                  <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-2xl">
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase text-indigo-700 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/45 px-2 py-0.5 rounded-full">
                        {tr('Groom', 'மணமகன்', 'ವರ', 'वर')}
                      </span>
                      <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm mt-1">{compatibilityModal.result.boy.name}</h4>
                      <p className="text-[11px] text-slate-600 dark:text-stone-400">
                        {formatNakshatra(compatibilityModal.result.boy.nakshatra, lang)} • {formatRasi(compatibilityModal.result.boy.rasi, lang)}
                      </p>
                    </div>

                    <div className="space-y-1 text-right">
                      <span className="text-[10px] font-black uppercase text-pink-700 bg-pink-100 dark:bg-pink-900/40 px-2 py-0.5 rounded-full">
                        {tr('Bride', 'மணமகள்', 'ವಧು', 'वधू')}
                      </span>
                      <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm mt-1">{compatibilityModal.result.girl.name}</h4>
                      <p className="text-[11px] text-slate-600 dark:text-stone-400">
                        {formatNakshatra(compatibilityModal.result.girl.nakshatra, lang)} • {formatRasi(compatibilityModal.result.girl.rasi, lang)}
                      </p>
                    </div>
                  </div>

                  {/* Overall Verdict Badge */}
                  <div className={`p-4 rounded-2xl border text-center space-y-1 ${compatibilityModal.result.overallColor}`}>
                    <span className="text-[10px] font-black uppercase tracking-widest">
                      {tr('OVERALL ASTROLOGICAL VERDICT', 'ஒட்டுமொத்த ஜோதிடப் பொருத்த முடிவு', 'ಒಟ್ಟಾರೆ ಜ್ಯೋತಿಷ್ಯ ತೀರ್ಪು', 'समग्र ज्योतिषीय मिलान निर्णय')}
                    </span>
                    <h4 className="text-lg font-black">
                      {lang === 'ta' && compatibilityModal.result.tamilPoruthams?.verdictTamil
                        ? compatibilityModal.result.tamilPoruthams.verdictTamil
                        : compatibilityModal.result.overallVerdict}
                    </h4>
                  </div>

                  {/* Dual Score Badges */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3.5 bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/50 rounded-2xl text-center space-y-1">
                      <span className="text-[10px] font-bold uppercase text-indigo-900 dark:text-indigo-300">
                        {tr('36 Gunas Ashtakoota', '36 குணங்கள் அஷ்டகூடம்', '36 ಗುಣಗಳ ಅಷ್ಟಕೂಟ', '36 गुण अष्टकूट')}
                      </span>
                      <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400">
                        {compatibilityModal.result.ashtakoota?.totalScore} / 36
                      </div>
                      <p className="text-[10px] text-indigo-800 dark:text-indigo-300 font-semibold">
                        {compatibilityModal.result.ashtakoota?.percentage}% {tr('Compatibility', 'பொருத்தம்', 'ಹೊಂದಾಣಿಕೆ', 'समानता')}
                      </p>
                    </div>

                    <div className="p-3.5 bg-pink-50 dark:bg-pink-950/30 border border-pink-200 rounded-2xl text-center space-y-1">
                      <span className="text-[10px] font-bold uppercase text-pink-900">
                        {tr('10 Vedic Poruthams', '10 வைதீகப் பொருத்தங்கள்', '10 ವೈದಿಕ ಹೊಂದಾಣಿಕೆಗಳು', '10 वैदिक पोरुथम')}
                      </span>
                      <div className="text-2xl font-black text-pink-700">
                        {compatibilityModal.result.tamilPoruthams?.totalPoints} / {compatibilityModal.result.tamilPoruthams?.maxPossible}
                      </div>
                      <p className="text-[10px] text-pink-800 font-semibold">
                        {lang === 'ta' ? compatibilityModal.result.tamilPoruthams?.verdictTamil : compatibilityModal.result.tamilPoruthams?.verdict}
                      </p>
                    </div>
                  </div>

                  {/* Comprehensive Dosha Analysis Section (Chevvai + Rahu-Ketu + Dasa Sandhi + Rajju/Vedhai) */}
                  <div className="space-y-2.5">
                    <h4 className="font-bold text-slate-900 dark:text-stone-100 text-xs flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      {tr('Complete Dosha Analysis (Chevvai, Rahu-Ketu & Dasa Sandhi):', 'முழு தோஷ ஆய்வு (செவ்வாய், ராகு-கேது & தசா சந்தி):', 'ಸಂಪೂರ್ಣ ದೋಷ ವಿಶ್ಲೇಷಣೆ:', 'संपूर्ण दोष विश्लेषण:')}
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      {/* 1. Chevvai (Manglik) Dosha Card */}
                      <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-amber-900 dark:text-amber-300">
                            🔥 {tr('Chevvai (Mars) Dosha', 'செவ்வாய் தோஷம்')}
                          </span>
                          <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            compatibilityModal.result.chevvaiDoshaMatch?.isCompatible !== false
                              ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                              : 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300'
                          }`}>
                            {compatibilityModal.result.chevvaiDoshaMatch?.isCompatible !== false ? tr('Compatible', 'பொருத்தம்') : tr('Caution', 'கவனம்')}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-800 dark:text-stone-200 font-bold leading-snug">
                          {lang === 'ta'
                            ? compatibilityModal.result.chevvaiDoshaMatch?.verdictTamil
                            : compatibilityModal.result.chevvaiDoshaMatch?.verdict}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5 pt-1 text-[10px] text-slate-600 dark:text-stone-400">
                          <div className="bg-white/70 dark:bg-stone-900/60 px-2 py-1 rounded-lg">
                            <span className="font-bold block text-indigo-700 dark:text-indigo-300">{tr('Groom', 'மணமகன்')}:</span>
                            <span>{lang === 'ta' ? (compatibilityModal.result.chevvaiDoshaMatch?.boyDosha?.verdictTamil || compatibilityModal.result.chevvaiDoshaMatch?.boyDosha?.doshaLevel) : (compatibilityModal.result.chevvaiDoshaMatch?.boyDosha?.verdict || compatibilityModal.result.chevvaiDoshaMatch?.boyDosha?.doshaLevel || 'Checked')}</span>
                          </div>
                          <div className="bg-white/70 dark:bg-stone-900/60 px-2 py-1 rounded-lg">
                            <span className="font-bold block text-pink-700 dark:text-pink-300">{tr('Bride', 'மணமகள்')}:</span>
                            <span>{lang === 'ta' ? (compatibilityModal.result.chevvaiDoshaMatch?.girlDosha?.verdictTamil || compatibilityModal.result.chevvaiDoshaMatch?.girlDosha?.doshaLevel) : (compatibilityModal.result.chevvaiDoshaMatch?.girlDosha?.verdict || compatibilityModal.result.chevvaiDoshaMatch?.girlDosha?.doshaLevel || 'Checked')}</span>
                          </div>
                        </div>
                      </div>

                      {/* 2. Rahu-Ketu Sarpa Dosha Card */}
                      {compatibilityModal.result.rahuKetuAnalysis && (
                        <div className="p-3 bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/50 rounded-2xl space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-purple-900 dark:text-purple-300">
                              🐍 {tr('Rahu–Ketu Sarpa Dosha', 'ராகு-கேது சர்ப்ப தோஷம்')}
                            </span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                              compatibilityModal.result.rahuKetuAnalysis.doshaSamyam?.isCompatible
                                ? 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                            }`}>
                              {compatibilityModal.result.rahuKetuAnalysis.doshaSamyam?.isCompatible ? tr('Balanced', 'சமநிலை') : tr('Remedy Advised', 'பரிகாரம்')}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-800 dark:text-stone-200 font-bold leading-snug">
                            {lang === 'ta'
                              ? (compatibilityModal.result.rahuKetuAnalysis.doshaSamyam?.verdictTamil || compatibilityModal.result.rahuKetuAnalysis.doshaSamyam?.verdict)
                              : compatibilityModal.result.rahuKetuAnalysis.doshaSamyam?.verdict}
                          </p>
                          {compatibilityModal.result.rahuKetuAnalysis.doshaSamyam?.summary && (
                            <p className="text-[10px] text-slate-600 dark:text-stone-400 leading-snug">
                              {compatibilityModal.result.rahuKetuAnalysis.doshaSamyam.summary}
                            </p>
                          )}
                        </div>
                      )}

                      {/* 3. Dasa Sandhi Analysis Card */}
                      {compatibilityModal.result.dasaSandhiAnalysis && (
                        <div className="p-3 bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/50 rounded-2xl space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-extrabold text-sky-900 dark:text-sky-300">
                              ⏳ {tr('Dasa Sandhi Check', 'தசா சந்தி ஆய்வு')}
                            </span>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-white/80 dark:bg-stone-900/70 text-sky-800 dark:text-sky-300">
                              {lang === 'ta'
                                ? (compatibilityModal.result.dasaSandhiAnalysis.statusLabelTa || compatibilityModal.result.dasaSandhiAnalysis.overallStatus)
                                : (compatibilityModal.result.dasaSandhiAnalysis.statusLabelEn || compatibilityModal.result.dasaSandhiAnalysis.overallStatus)}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-700 dark:text-stone-300 leading-snug">
                            {lang === 'ta'
                              ? (compatibilityModal.result.dasaSandhiAnalysis.verdictTa || compatibilityModal.result.dasaSandhiAnalysis.verdictEn)
                              : compatibilityModal.result.dasaSandhiAnalysis.verdictEn}
                          </p>
                        </div>
                      )}

                      {/* 4. Rajju & Vedhai Critical Check Card */}
                      {(compatibilityModal.result.tamilPoruthams?.rajjuAnalysis || compatibilityModal.result.tamilPoruthams?.vedhaAnalysis) && (
                        <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 rounded-2xl space-y-1">
                          <span className="font-extrabold text-rose-900 dark:text-rose-300 block">
                            🛡️ {tr('Rajju & Vedhai Critical Check', 'ரஜ்ஜு & வேதை முக்கிய ஆய்வு')}
                          </span>
                          {compatibilityModal.result.tamilPoruthams?.rajjuAnalysis && (
                            <p className="text-[10px] text-slate-700 dark:text-stone-300">
                              <strong>{tr('Rajju:', 'ரஜ்ஜு:')}</strong>{' '}
                              {typeof compatibilityModal.result.tamilPoruthams.rajjuAnalysis === 'string'
                                ? compatibilityModal.result.tamilPoruthams.rajjuAnalysis
                                : (compatibilityModal.result.tamilPoruthams.rajjuAnalysis.verdict || compatibilityModal.result.tamilPoruthams.rajjuAnalysis.status || 'Checked')}
                            </p>
                          )}
                          {compatibilityModal.result.tamilPoruthams?.vedhaAnalysis && (
                            <p className="text-[10px] text-slate-700 dark:text-stone-300">
                              <strong>{tr('Vedhai:', 'வேதை:')}</strong>{' '}
                              {typeof compatibilityModal.result.tamilPoruthams.vedhaAnalysis === 'string'
                                ? compatibilityModal.result.tamilPoruthams.vedhaAnalysis
                                : (compatibilityModal.result.tamilPoruthams.vedhaAnalysis.verdict || compatibilityModal.result.tamilPoruthams.vedhaAnalysis.status || 'Checked')}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 10 Poruthams Breakdown Table */}
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900 dark:text-stone-100 text-xs">
                      {tr('Primary 10 Poruthams Breakdown:', '10 முக்கியப் பொருத்தங்கள் விவரம்:', 'ಪ್ರಮುಖ 10 ಹೊಂದಾಣಿಕೆಗಳ ವಿವರ:', 'मुख्य 10 पोरुथम विवरण:')}
                    </h4>
                    <div className="border border-slate-200 dark:border-stone-700 rounded-2xl overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[340px] text-left text-[11px]">
                        <thead className="bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 font-bold border-b border-slate-200 dark:border-stone-700">
                          <tr>
                            <th className="p-2">{tr('Porutham', 'பொருத்தம்', 'ಹೊಂದಾಣಿಕೆ', 'पोरुथम')}</th>
                            <th className="p-2">{tr('Significance', 'முக்கியத்துவம்', 'ಮಹತ್ವ', 'महत्व')}</th>
                            <th className="p-2 text-right">{tr('Status', 'நிலை', 'ಸ್ಥಿತಿ', 'स्थिति')}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                          {(compatibilityModal.result.tamilPoruthams?.poruthams || []).slice(0, 10).map((pt, idx) => {
                            const statusStyle =
                              pt.status === 'Uttamam'
                                ? 'bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300'
                                : pt.status === 'Madhyamam'
                                ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300'
                                : 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300';
                            const sigText = lang === 'ta'
                              ? (pt.significanceTamil || pt.rule || pt.significance || '—')
                              : (pt.significance || '—');
                            return (
                              <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-stone-800">
                                <td className="p-2 font-bold text-slate-800 dark:text-stone-200 whitespace-nowrap">
                                  {lang === 'ta' ? (pt.nameTamil || pt.tamilName || pt.name) : pt.name}
                                </td>
                                <td className="p-2 text-slate-600 dark:text-stone-400 text-[10px]">
                                  {sigText}
                                </td>
                                <td className="p-2 text-right whitespace-nowrap">
                                  <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${statusStyle}`}>
                                    {lang === 'ta' ? (pt.statusTamil || pt.status) : pt.status}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        </table>
                      </div>
                    </div>
                  </div>

                  {/* Ashtakoota 8-Koota (36 Gunas) Breakdown Table */}
                  {(compatibilityModal.result.ashtakoota?.kootas || compatibilityModal.result.ashtakoota?.categories || []).length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-bold text-slate-900 dark:text-stone-100 text-xs">
                        {tr('Ashtakoota 36-Guna Breakdown:', 'அஷ்டகூடம் 36 குணங்கள் விவரம்:', 'ಅಷ್ಟಕೂಟ 36 ಗುಣಗಳ ವಿವರ:', 'अष्टकूट 36 गुण विवरण:')}
                      </h4>
                      <div className="border border-slate-200 dark:border-stone-700 rounded-2xl overflow-hidden">
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[340px] text-left text-[11px]">
                            <thead className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 font-bold border-b border-indigo-200/70 dark:border-indigo-800/50">
                              <tr>
                                <th className="p-2">{tr('Koota', 'கூடம்')}</th>
                                <th className="p-2">{tr('Area', 'பிரிவு')}</th>
                                <th className="p-2 text-right">{tr('Points', 'மதிப்பெண்')}</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                              {(compatibilityModal.result.ashtakoota?.kootas || compatibilityModal.result.ashtakoota?.categories || []).map((k, idx) => (
                                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-stone-800">
                                  <td className="p-2 font-bold text-slate-800 dark:text-stone-200">{k.name || k.koota}</td>
                                  <td className="p-2 text-slate-600 dark:text-stone-400 text-[10px]">{k.desc || k.description || k.area || k.significance || '—'}</td>
                                  <td className="p-2 text-right font-black text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                                    {k.obtained ?? k.score ?? k.points ?? 0} / {k.total ?? k.maxScore ?? k.max ?? 0}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 dark:bg-stone-900/70 border-t border-slate-200 dark:border-stone-700 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-2">
              <button
                onClick={() => {
                  setConsultationModal({
                    isOpen: true,
                    candidate: compatibilityModal.candidate,
                    result: compatibilityModal.result,
                  });
                }}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-700 via-indigo-800 to-amber-700 hover:from-indigo-800 hover:to-amber-800 text-white font-black rounded-xl text-xs cursor-pointer flex items-center justify-center gap-2 shadow-md shadow-indigo-600/20 transition-all"
              >
                <span>🌟</span>
                <span>{tr('Request Astrologer Review on this Alliance', 'ஜோதிடர் விரிவான ஆய்வு கோரல்', 'ಜ್ಯೋತಿಷಿ ವಿಮರ್ಶೆ ಕೋರಿ', 'ज्योतिषी समीक्षा का अनुरोध करें')}</span>
              </button>

              <button
                onClick={() => setCompatibilityModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2 bg-slate-800 text-white font-bold rounded-xl text-xs cursor-pointer"
              >
                {tr('Close Report', 'அறிக்கையை மூடுக', 'ವರದಿ ಮುಚ್ಚಿ', 'रिपोर्ट बंद करें')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD NEW FAMILY MEMBER MODAL */}
      {/* ========================================================================= */}
      {familyModalOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-3xl max-w-lg w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="bg-gradient-to-r from-rose-600 to-amber-600 text-white p-5 relative">
              <button
                onClick={() => setFamilyModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="text-lg font-black">
                {tr('+ Add New Family Member to Astrojit', '+ புதிய குடும்ப உறுப்பினர் சேர்க்க', '+ ಹೊಸ ಕುಟುಂಬ ಸದಸ್ಯರ ವಿವರ', '+ नया परिवार सदस्य जोड़ें')}
              </h3>
              <p className="text-xs text-rose-50 mt-1">
                {tr(
                  'Enter your family member details. Astrojit will compute their Thirukanitha horoscope for rapid matrimony autofill.',
                  'குடும்ப உறுப்பினர் விவரங்களைப் பதிவு செய்யவும். திருக்கணித ஜாதகக் கணிப்பு தானாகவே கணக்கிடப்படும்.',
                  'ಕುಟುಂಬ ಸದಸ್ಯರ ವಿವರ ನಮೂದಿಸಿ, ತಿರುಕಣಿತ ಜಾತಕ ತಕ್ಷಣ ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.',
                  'पारिवारिक सदस्य विवरण भरें, थिरुकणिता कुंडली स्वतः निकलेगी।'
                )}
              </p>
            </div>

            <form onSubmit={handleCreateFamilyMember} className="p-5 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Full Name*', 'முழுப் பெயர்*', 'ಪೂರ್ಣ ಹೆಸರು*', 'पूरा नाम*')}
                </label>
                <input
                  type="text"
                  required
                  value={newFamilyMember.name}
                  onChange={(e) => setNewFamilyMember({ ...newFamilyMember, name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl font-bold"
                  placeholder={tr('Enter Full Name', 'முழுப் பெயரை உள்ளிடவும்', 'ಪೂರ್ಣ ಹೆಸರನ್ನು ನಮೂದಿಸಿ', 'पूरा नाम दर्ज करें')}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Relationship*', 'உறவுமுறை*', 'ಸಂಬಂಧ*', 'संबंध*')}
                  </label>
                  <select
                    value={newFamilyMember.relation}
                    onChange={(e) => setNewFamilyMember({ ...newFamilyMember, relation: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-medium"
                  >
                    <option value="Sister">{tr('Sister', 'சகோதரி', 'ಸಹೋದರಿ', 'बहन')}</option>
                    <option value="Brother">{tr('Brother', 'சகோதரன்', 'ಸಹೋದರ', 'भाई')}</option>
                    <option value="Son">{tr('Son', 'மகன்', 'ಮಗ', 'बेटा')}</option>
                    <option value="Daughter">{tr('Daughter', 'மகள்', 'ಮಗಳು', 'बेटी')}</option>
                    <option value="Relative">{tr('Relative', 'உறவினர்', 'ಸಂಬಂಧಿ', 'रिश्तेदार')}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Gender*', 'பாலினம்*', 'ಲಿಂಗ*', 'लिंग*')}
                  </label>
                  <select
                    value={newFamilyMember.gender}
                    onChange={(e) => setNewFamilyMember({ ...newFamilyMember, gender: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl bg-white dark:bg-[#1E1815] font-medium"
                  >
                    <option value="Bride">{tr('Bride', 'மணமகள்', 'ವಧು', 'वधू')}</option>
                    <option value="Groom">{tr('Groom', 'மணமகன்', 'ವರ', 'वर')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Date of Birth*', 'பிறந்த தேதி*', 'ಹುಟ್ಟಿದ ದಿನಾಂಕ*', 'जन्म तिथि*')}
                  </label>
                  <input
                    type="date"
                    max={getTodayIsoLocal()}
                    required
                    value={newFamilyMember.dob}
                    onChange={(e) => {
                      if (isFutureDob(e.target.value)) return;
                      setNewFamilyMember({ ...newFamilyMember, dob: e.target.value });
                    }}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Birth Time', 'பிறந்த நேரம்', 'ಜನನ ಸಮಯ', 'जन्म समय')}
                  </label>
                  <input
                    type="time"
                    value={newFamilyMember.dobTime}
                    onChange={(e) => setNewFamilyMember({ ...newFamilyMember, dobTime: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                  {tr('Birth Place*', 'பிறந்த இடம்*', 'ಜನನ ಸ್ಥಳ*', 'जन्म स्थान*')}
                </label>
                <GlobalCitySearchInput
                  value={newFamilyMember.dobPlace}
                  lat={newFamilyMember.lat}
                  lon={newFamilyMember.lon}
                  required
                  onChangeText={(txt) => setNewFamilyMember({ ...newFamilyMember, dobPlace: txt })}
                  onSelectCity={(c) =>
                    setNewFamilyMember({
                      ...newFamilyMember,
                      dobPlace: c.name,
                      lat: c.lat,
                      lon: c.lon,
                    })
                  }
                  placeholder={tr('Select or search birth city...', 'பிறந்த நகரத்தைத் தேர்ந்தெடுக்கவும்...', 'ಜನನ ನಗರವನ್ನು ಆಯ್ಕೆಮಾಡಿ...', 'जन्म शहर चुनें या खोजें...')}
                  accent="rose"
                  lang={lang}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr("Father's Name", 'தந்தை பெயர்', 'ತಂದೆಯ ಹೆಸರು', 'पिता का नाम')}
                  </label>
                  <input
                    type="text"
                    value={newFamilyMember.fatherName}
                    onChange={(e) => setNewFamilyMember({ ...newFamilyMember, fatherName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {tr('Mobile Number', 'அலைபேசி எண்', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ', 'मोबाइल नंबर')}
                  </label>
                  <input
                    type="tel"
                    value={newFamilyMember.mobile}
                    onChange={(e) => setNewFamilyMember({ ...newFamilyMember, mobile: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 dark:border-stone-700 rounded-xl font-medium"
                  />
                </div>
              </div>

              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800/50 text-amber-900 dark:text-amber-300 text-[11px]">
                ⚡ {tr('On saving, Astrojit will immediately compute their Nakshatra, Rasi, Lagna, and Chevvai Dosha status.', 'சேமித்தவுடன், நட்சத்திரம், ராசி, லக்னம் மற்றும் செவ்வாய் தோஷ நிலை உடனே கணக்கிடப்படும்.', 'ಉಳಿಸಿದ ತಕ್ಷಣ ನಕ್ಷತ್ರ, ರಾಶಿ, ಲಗ್ನ ಮತ್ತು ಕುಜ ದೋಷವನ್ನು ಲೆಕ್ಕಹಾಕಲಾಗುತ್ತದೆ.', 'सहेजते ही नक्षत्र, राशि, लग्न एवं मंगल दोष स्वतः निकल जाएगा।')}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setFamilyModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-stone-700 text-slate-700 dark:text-stone-300 rounded-xl font-bold cursor-pointer"
                >
                  {tr('Cancel', 'ரத்து செய்க', 'ರದ್ದುಮಾಡಿ', 'रद्द करें')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold cursor-pointer shadow-md"
                >
                  {tr('Save & Compute Horoscope', 'சேமி & ஜாதகம் கணக்கிடுக', 'ಉಳಿಸಿ & ಜಾತಕ ಲೆಕ್ಕಹಾಕಿ', 'सहेजें व कुंडली निकालें')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CONTACT CANDIDATE MODAL */}
      {/* ========================================================================= */}
      {contactModal.isOpen && contactModal.profile && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <Phone className="w-5 h-5 text-rose-600" />
                {tr('Contact Details', 'தொடர்புத் தகவல்', 'ಸಂಪರ್ಕ ಮಾಹಿತಿ', 'संपर्क विवरण')}
              </h3>
              <button
                onClick={() => setContactModal({ isOpen: false, profile: null })}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 rounded-2xl flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={getMatrimonyPhoto(contactModal.profile)}
                    onError={handleMatrimonyPhotoError(contactModal.profile)}
                    alt={contactModal.profile.name}
                    className="w-12 h-12 rounded-xl object-cover object-top shrink-0"
                  />
                  <div className="min-w-0">
                    <h4 className="font-black text-slate-900 dark:text-stone-100 text-sm truncate">{contactModal.profile.name}</h4>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400">{tr('ID', 'எண்', 'ಐಡಿ', 'आईडी')}: {contactModal.profile.matrimonyId || contactModal.profile.id}</p>
                  </div>
                </div>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                  String(contactModal.profile.contactPrivacy || contactModal.profile.contactVisibility || '').toLowerCase() === 'public'
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                }`}>
                  {String(contactModal.profile.contactPrivacy || contactModal.profile.contactVisibility || '').toLowerCase() === 'public'
                    ? `🌐 ${tr('Public', 'பொது')}`
                    : `🔓 ${tr('Private • Unlocked', 'தனிப்பட்ட • திறக்கப்பட்டது')}`}
                </span>
              </div>

              <div className="space-y-2 text-slate-700 dark:text-stone-300">
                <p><strong>{tr('Contact Person:', 'தொடர்பு கொள்ள வேண்டியவர்:', 'ಸಂಪರ್ಕ ವ್ಯಕ್ತಿ:', 'संपर्क सूत्र:')}</strong> {contactModal.profile.contactPerson || contactModal.profile.name}</p>
                <p><strong>{tr('Mobile Number:', 'அலைபேசி எண்:', 'ಮೊಬೈಲ್ ಸಂಖ್ಯೆ:', 'मोबाइल नंबर:')}</strong> <span className="font-mono font-bold text-rose-700 dark:text-rose-400">{contactModal.profile.mobile || contactModal.profile.contact?.mobile || '—'}</span></p>
                {(contactModal.profile.whatsappNumber || contactModal.profile.contact?.whatsapp) && (
                  <p><strong>{tr('WhatsApp:', 'வாட்ஸ்அப்:', 'ವಾಟ್ಸಾಪ್:', 'व्हाट्सएप:')}</strong> <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{contactModal.profile.whatsappNumber || contactModal.profile.contact?.whatsapp}</span></p>
                )}
                {(contactModal.profile.email || contactModal.profile.contact?.email) && (
                  <p><strong>{tr('Email:', 'மின்னஞ்சல்:', 'ಇಮೇಲ್:', 'ईमेल:')}</strong> {contactModal.profile.email || contactModal.profile.contact?.email}</p>
                )}
                <p><strong>{tr('City / Residence:', 'வசிக்கும் ஊர்:', 'ನಗರ / ನಿವಾಸ:', 'शहर / निवास:')}</strong> {[contactModal.profile.city, contactModal.profile.state].filter(Boolean).join(', ') || '—'}</p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-xl text-[11px] text-slate-500 dark:text-stone-400">
                🔒 {tr('Please mention you found their profile on Astrojit Vedic Matrimony when connecting.', 'தொடர்பு கொள்ளும்போது அஸ்ட்ரோஜித் மேட்ரிமோனி தளத்தில் விவரம் பார்த்ததாகக் குறிப்பிடவும்.', 'ಸಂಪರ್ಕಿಸುವಾಗ ಆಸ್ಟ್ರೋಜಿತ್ ಮ್ಯಾಟ್ರಿಮೋನಿಯಲ್ಲಿ ವಿವರ ನೋಡಿದ್ದಾಗಿ ತಿಳಿಸಿ.', 'संपर्क करते समय कृपया बताएं कि आपने प्रोफाइल एस्ट्रोजित मैट्रिमोनी पर देखी।')}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
              <button
                onClick={() => setContactModal({ isOpen: false, profile: null })}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                {tr('Close', 'மூடுக', 'ಮುಚ್ಚಿ', 'बंद करें')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING 2-PROFILE MATCHMAKING BAR (Poruthams & Dosha Analysis) */}
      {selectedForMatch.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-3xl bg-white/95 dark:bg-[#1A1311]/95 backdrop-blur-md border-2 border-rose-400 dark:border-rose-700 rounded-2xl shadow-2xl p-3 sm:p-4 animate-in slide-in-from-bottom-4 duration-200">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-wrap justify-center sm:justify-start">
              {selectedForMatch.map((sp, idx) => {
                const spId = sp.matrimonyId || sp.id;
                const spBride = (sp.profileType || sp.gender || '').toLowerCase().includes('bride') || (sp.gender || '').toLowerCase().includes('female');
                return (
                  <React.Fragment key={spId}>
                    <div className="flex items-center gap-2 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-xl px-2.5 py-1.5">
                      <span className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full text-white ${spBride ? 'bg-pink-600' : 'bg-indigo-600'}`}>
                        {spBride ? tr('Bride', 'மணமகள்') : tr('Groom', 'மணமகன்')}
                      </span>
                      <div className="text-left">
                        <p className="text-xs font-black text-slate-900 dark:text-stone-100 leading-tight max-w-[120px] truncate">{sp.name}</p>
                        <p className="text-[10px] text-slate-500 dark:text-stone-400 leading-tight truncate max-w-[120px]">
                          {formatNakshatra(sp.starNakshatra || sp.nakshatra || '—', lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSelectForMatch(sp)}
                        className="p-0.5 rounded-full text-slate-400 hover:text-rose-600 cursor-pointer"
                        title={tr('Remove', 'நீக்கு')}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {idx === 0 && (
                      <span className="text-rose-500 font-black text-xs">♥</span>
                    )}
                  </React.Fragment>
                );
              })}

              {selectedForMatch.length === 1 && (
                <div className="px-3 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-stone-700 text-[11px] font-semibold text-slate-500 dark:text-stone-400">
                  {tr('Select 1 more profile to match...', 'பொருத்தம் காண மேலும் 1 வரனைத் தேர்ந்தெடுக்கவும்...')}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={selectedForMatch.length < 2}
                onClick={() => handleMatchTwoProfiles(selectedForMatch[0], selectedForMatch[1])}
                className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all ${
                  selectedForMatch.length === 2
                    ? 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white shadow-md cursor-pointer'
                    : 'bg-slate-200 dark:bg-stone-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <HeartHandshake className="w-4 h-4" />
                <span>{tr('Match Poruthams & Dosha', 'பொருத்தம் & தோஷ ஆய்வு')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedForMatch([])}
                className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-300 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold cursor-pointer"
              >
                {tr('Clear', 'அழி')}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdBannerSlot placement="matrimony" className="mt-4" />

      {/* MODAL: TRADITIONAL VEDIC MARRIAGE BIO-DATA */}
      {biodataModalProfile && (
        <MarriageBiodataModal
          profile={biodataModalProfile}
          isOpen={Boolean(biodataModalProfile)}
          onClose={() => setBiodataModalProfile(null)}
        />
      )}

      {/* MODAL: 1-ON-1 ASTROLOGER MATCH CONSULTATION */}
      {consultationModal.isOpen && (
        <AstrologerConsultationModal
          candidate={consultationModal.candidate}
          userProfile={user}
          compatibilityResult={consultationModal.result}
          isOpen={consultationModal.isOpen}
          onClose={() => setConsultationModal({ isOpen: false, candidate: null, result: null })}
          onSuccess={() => {
            setCompatibilityModal(prev => ({ ...prev, isOpen: false }));
          }}
        />
      )}
    </div>
  );
}
