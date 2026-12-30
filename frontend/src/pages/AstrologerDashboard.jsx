import React, { useState, useEffect, useRef, useCallback } from 'react';
import { formatDobDDMMYYYY, getTodayIsoLocal, isFutureDob } from '../utils/dateUtils';
import {
  User,
  Calendar,
  MapPin,
  Sparkles,
  Copy,
  Check,
  CheckCircle2,
  FileText,
  ShieldCheck,
  Building2,
  UserCheck,
  Heart,
  Radio,
  Clock,
  Send,
  AlertTriangle,
  Star,
  CheckSquare,
  Video,
  MessageSquare,
  Users,
  Printer,
  Lock,
  RefreshCw,
  Key,
  Edit3,
  RotateCcw,
  PlusCircle,
  Flame,
  Zap,
  Baby,
  Moon,
  HeartHandshake,
  GitCompare,
  Trash2,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { API } from '../api';
import RoleSubscriptionPlans, { SubscriptionGateCard, SubscriptionStatusBanner } from '../components/RoleSubscriptionPlans';
import FestivalGreetingBanner from '../components/FestivalGreetingBanner';
import { printElementById } from '../utils/printHelper';
import { MATCH_I18N, ASHTAKOOTA_I18N } from '../matchmakingI18n';
import { useClientBirth, to24HourTime, parse12HourTime } from '../context/ClientBirthContext';
import { DEFAULT_LETTERHEAD_TA, DEFAULT_LETTERHEAD_EN, EMPTY_LETTERHEAD, getInitialLetterhead, hasLetterheadDetails } from '../components/LetterheadBrandingModal';
import { calculateThirukanithaHoroscope, NAKSHATRAS, RASHIS } from '../utils/thirukanithaEngine';
import { clean10DigitMobile } from '../utils/phoneUtils';
import { isMaritalStatusEligible, normalizeMaritalStatus } from '../utils/maritalStatusRules';
import { MultiSelectChips, SelectOrOther } from '../components/MatrimonySelectControls';
import {
  ASTROLOGER_SPECIALIZATION_OPTIONS,
  ASTROLOGER_LANGUAGE_OPTIONS,
  ASTROLOGER_EXPERIENCE_OPTIONS,
} from '../utils/matrimonyOptions';
import ClientRegistrationReceiptModal from '../components/ClientRegistrationReceiptModal';
import TamilPoruthamCard from '../components/TamilPoruthamCard';
import GujaDashaChart from '../components/GujaDashaChart';
import RahuKetuChart from '../components/RahuKetuChart';
import PuthrasthanamChart from '../components/PuthrasthanamChart';
import PakshaMatchCard from '../components/PakshaMatchCard';
import MarsVenusMatchCard from '../components/MarsVenusMatchCard';
import ShashtashtagamMatchCard from '../components/ShashtashtagamMatchCard';
import ChandranMatchCard from '../components/ChandranMatchCard';
import PaavasamyamMatchCard from '../components/PaavasamyamMatchCard';
import VainasigamMatchCard from '../components/VainasigamMatchCard';
import PanchangamMuhurthamSheet from '../components/PanchangamMuhurthamSheet';
import DailyPanchangam from '../components/DailyPanchangam';
import DailyRasiPalanView from '../components/DailyRasiPalanView';
import AstrologyLibrary from '../components/AstrologyLibrary';
import FeedbackDesk from '../components/FeedbackDesk';
import PrasannamView from '../components/PrasannamView';
import NumerologyView from '../components/NumerologyView';
import MatchmakingRequestA4Print from '../components/MatchmakingRequestA4Print';
import ConsultationRoomModal from '../components/ConsultationRoomModal';
import GuruMatchCard from '../components/GuruMatchCard';
import DasaSandhiMatchCard from '../components/DasaSandhiMatchCard';
import MatchingNakshatrasCard from '../components/MatchingNakshatrasCard';
import HoroscopeHub from '../components/HoroscopeHub';
import MedicalAstrologyView from '../components/MedicalAstrologyView';
import CareerGuidanceView from '../components/CareerGuidanceView';
import BusinessGuidanceView from '../components/BusinessGuidanceView';
import FinanceGuidanceView from '../components/FinanceGuidanceView';
import EducationGuidanceView from '../components/EducationGuidanceView';
import MarriageGuidanceView from '../components/MarriageGuidanceView';
import VastuShastramView from '../components/VastuShastramView';
import ManaiyadiShastramView from '../components/ManaiyadiShastramView';
import PujaShopPanel from '../components/PujaShopPanel';
import HoroscopePagerView from '../components/HoroscopePagerView';
import BirthDetailsIntakeCard from '../components/BirthDetailsIntakeCard';
import GlobalCitySearchInput from '../components/GlobalCitySearchInput';

const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
const MINUTES_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const SECONDS_60 = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

export default function AstrologerDashboard({ activeTab: propTab, onTabChange }) {
  const { user, setUser, hasModuleAccess, upgradeTarget } = useAuth();
  const { lang, t } = useLang();
  const {
    clientData,
    activeBirthData,
    calculatedHoroscope,
    selectClient,
    refreshCalculations,
    calcKey
  } = useClientBirth();

  const [internalTab, setInternalTab] = useState('panchangam');
  const activeTab = propTab || internalTab;
  const setActiveTab = (tab) => {
    setInternalTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  // Redirect to Subscription Plans whenever a locked feature requests an upgrade
  useEffect(() => {
    if (upgradeTarget) {
      setInternalTab('subscriptions');
      if (onTabChange) onTabChange('subscriptions');
    }
  }, [upgradeTarget, onTabChange]);

  // Live Matchmaking with Partner State (Support both existing client lookup & adding new couple manually)
  const [person1Mode, setPerson1Mode] = useState('client'); // 'client' | 'manual'
  const [manualPerson1Details, setManualPerson1Details] = useState({
    name: '',
    gender: 'female',
    dob: '',
    dobTime: '',
    dobPlace: '',
    state: '',
    country: '',
    lat: 11.6643,
    lon: 78.1460,
    utcOffset: 5.5,
    coordLocked: false,
  });

  // Automatically use searched/selected active client in Matchmaking when loaded
  useEffect(() => {
    if (activeBirthData?.name && activeBirthData?.dob) {
      setPerson1Mode('client');
    }
  }, [activeBirthData?.name, activeBirthData?.dob, activeBirthData?.gender]);

  // Calculate live Thirukanitha Horoscope for Person 1 only after all details are entered
  const manualPerson1Horoscope = React.useMemo(() => {
    if (!manualPerson1Details.name?.trim() || !manualPerson1Details.dob || !manualPerson1Details.dobPlace?.trim()) return null;
    try {
      const parts = String(manualPerson1Details.dob).split(/[-/.]/);
      if (parts.length !== 3) return null;
      return calculateThirukanithaHoroscope({
        name: manualPerson1Details.name || 'Person 1',
        dob: manualPerson1Details.dob,
        dobTime: manualPerson1Details.dobTime || '12:00',
        city: manualPerson1Details.dobPlace || 'Salem',
        placeName: manualPerson1Details.dobPlace || 'Salem',
        lat: Number.isFinite(Number(manualPerson1Details.lat)) ? Number(manualPerson1Details.lat) : 11.6643,
        lon: Number.isFinite(Number(manualPerson1Details.lon)) ? Number(manualPerson1Details.lon) : 78.1460,
        utcOffset: Number.isFinite(Number(manualPerson1Details.utcOffset)) ? Number(manualPerson1Details.utcOffset) : 5.5,
      });
    } catch {
      return null;
    }
  }, [
    manualPerson1Details.dob,
    manualPerson1Details.dobTime,
    manualPerson1Details.dobPlace,
    manualPerson1Details.name,
    manualPerson1Details.lat,
    manualPerson1Details.lon,
    manualPerson1Details.utcOffset,
  ]);

  const [partnerDetails, setPartnerDetails] = useState({
    name: '',
    gender: 'male',
    dob: '',
    dobTime: '',
    dobPlace: '',
    state: '',
    country: '',
    lat: 13.0827,
    lon: 80.2707,
    utcOffset: 5.5,
    coordLocked: false,
  });

  // Calculate live Thirukanitha Horoscope for partner only after all details are entered
  const partnerHoroscope = React.useMemo(() => {
    if (!partnerDetails.name?.trim() || !partnerDetails.dob || !partnerDetails.dobPlace?.trim()) return null;
    try {
      const parts = String(partnerDetails.dob).split(/[-/.]/);
      if (parts.length !== 3) return null;
      return calculateThirukanithaHoroscope({
        name: partnerDetails.name || 'Partner',
        dob: partnerDetails.dob,
        dobTime: partnerDetails.dobTime || '12:00',
        city: partnerDetails.dobPlace || 'Chennai',
        placeName: partnerDetails.dobPlace || 'Chennai',
        lat: Number.isFinite(Number(partnerDetails.lat)) ? Number(partnerDetails.lat) : 13.0827,
        lon: Number.isFinite(Number(partnerDetails.lon)) ? Number(partnerDetails.lon) : 80.2707,
        utcOffset: Number.isFinite(Number(partnerDetails.utcOffset)) ? Number(partnerDetails.utcOffset) : 5.5,
      });
    } catch {
      return null;
    }
  }, [
    partnerDetails.dob,
    partnerDetails.dobTime,
    partnerDetails.dobPlace,
    partnerDetails.name,
    partnerDetails.lat,
    partnerDetails.lon,
    partnerDetails.utcOffset,
  ]);

  // 12-Hour Time States for Matchmaking (same as in Horoscope)
  const [p1TimeState, setP1TimeState] = useState({ hour: '10', minute: '30', second: '00', period: 'AM' });
  const [p2TimeState, setP2TimeState] = useState({ hour: '09', minute: '15', second: '00', period: 'AM' });

  // Worldwide Birth City / Place inputs for Matchmaking
  const [p1CityInput, setP1CityInput] = useState('');
  const [p2CityInput, setP2CityInput] = useState('');

  const updateP1TimePart = (field, val) => {
    const next = { ...p1TimeState, [field]: val };
    setP1TimeState(next);
    const t24 = to24HourTime(next.hour, next.minute, next.second, next.period);
    setManualPerson1Details(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const toggleP1Period = () => {
    const nextPeriod = p1TimeState.period === 'AM' ? 'PM' : 'AM';
    const next = { ...p1TimeState, period: nextPeriod };
    setP1TimeState(next);
    const t24 = to24HourTime(next.hour, next.minute, next.second, next.period);
    setManualPerson1Details(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const updateP2TimePart = (field, val) => {
    const next = { ...p2TimeState, [field]: val };
    setP2TimeState(next);
    const t24 = to24HourTime(next.hour, next.minute, next.second, next.period);
    setPartnerDetails(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const toggleP2Period = () => {
    const nextPeriod = p2TimeState.period === 'AM' ? 'PM' : 'AM';
    const next = { ...p2TimeState, period: nextPeriod };
    setP2TimeState(next);
    const t24 = to24HourTime(next.hour, next.minute, next.second, next.period);
    setPartnerDetails(prev => ({
      ...prev,
      dobTime: t24,
      dobTime12: `${next.hour}:${next.minute}:${next.second} ${next.period}`
    }));
  };

  const [p1ClientQuery, setP1ClientQuery] = useState('');
  const [showP1ClientDropdown, setShowP1ClientDropdown] = useState(false);
  const [p2ClientQuery, setP2ClientQuery] = useState('');
  const [showP2ClientDropdown, setShowP2ClientDropdown] = useState(false);
  const p1ClientBoxRef = useRef(null);
  const p2ClientBoxRef = useRef(null);

  const getFilteredClientsForSide = (query, requiredGender) => {
    const all = referredData?.clients || [];
    const targetGender = (requiredGender || '').toLowerCase();
    const byGender = targetGender
      ? all.filter((c) => (c.gender || '').toLowerCase() === targetGender)
      : all;
    const q = (query || '').trim().toLowerCase();
    const matched = q
      ? byGender.filter((c) =>
          (c.name || '').toLowerCase().includes(q)
          || String(c.mobile || c.phone || '').toLowerCase().includes(q)
        )
      : byGender;
    return matched.slice(0, 12);
  };

  const applySavedClientToSide = (cl, side, expectedGender) => {
    if (!cl) return;
    const clGender = (cl.gender || '').toLowerCase();
    if (expectedGender && clGender && clGender !== expectedGender.toLowerCase()) {
      return;
    }
    const rawDob = cl.dob ? String(cl.dob).slice(0, 10) : '';
    const parsedTime = parse12HourTime(cl.dobTime12 || cl.dobTime || '09:15:00 AM');
    const t24 = to24HourTime(parsedTime.hour, parsedTime.minute, parsedTime.second, parsedTime.period);
    const t12 = `${parsedTime.hour}:${parsedTime.minute}:${parsedTime.second} ${parsedTime.period}`;
    const place = cl.placeName || cl.dobPlace || cl.city || 'Chennai';
    const latVal = Number.isFinite(Number(cl.lat ?? cl.latitude)) ? Number(cl.lat ?? cl.latitude) : 13.0827;
    const lonVal = Number.isFinite(Number(cl.lon ?? cl.longitude)) ? Number(cl.lon ?? cl.longitude) : 80.2707;
    const tzVal = Number.isFinite(Number(cl.utcOffset)) ? Number(cl.utcOffset) : 5.5;
    const hasSavedCoords = Number.isFinite(Number(cl.lat ?? cl.latitude)) && Number.isFinite(Number(cl.lon ?? cl.longitude));

    if (side === 'p1') {
      setPerson1Mode('manual');
      setP1TimeState(parsedTime);
      setP1CityInput(place);
      setManualPerson1Details((prev) => ({
        ...prev,
        name: cl.name || '',
        gender: cl.gender || prev.gender || 'female',
        dob: rawDob,
        dobTime: t24,
        dobTime12: t12,
        dobPlace: place,
        state: cl.state || '',
        country: cl.country || '',
        lat: latVal,
        lon: lonVal,
        utcOffset: tzVal,
        coordLocked: hasSavedCoords,
      }));
      setP1ClientQuery(cl.name || '');
      setShowP1ClientDropdown(false);
    } else {
      setP2TimeState(parsedTime);
      setP2CityInput(place);
      setPartnerDetails((prev) => ({
        ...prev,
        name: cl.name || '',
        dob: rawDob,
        dobTime: t24,
        dobTime12: t12,
        dobPlace: place,
        state: cl.state || '',
        country: cl.country || '',
        lat: latVal,
        lon: lonVal,
        utcOffset: tzVal,
        coordLocked: hasSavedCoords,
      }));
      setP2ClientQuery(cl.name || '');
      setShowP2ClientDropdown(false);
    }
  };

  // Close client autocomplete dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (p1ClientBoxRef.current && !p1ClientBoxRef.current.contains(e.target)) {
        setShowP1ClientDropdown(false);
      }
      if (p2ClientBoxRef.current && !p2ClientBoxRef.current.contains(e.target)) {
        setShowP2ClientDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const [activeClientMatchReport, setActiveClientMatchReport] = useState(null);
  const [calculatingActiveMatch, setCalculatingActiveMatch] = useState(false);
  const [standaloneStarMatch, setStandaloneStarMatch] = useState(null);
  const [findingStarsLoading, setFindingStarsLoading] = useState(false);
  const [activeMatchTab, setActiveMatchTab] = useState('tamil');
  const ALL_MATCH_SECTIONS_OPEN = { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true, 9: true, 10: true, 11: true, 12: true, 13: true, 14: true };
  const [openMatchSections, setOpenMatchSections] = useState(ALL_MATCH_SECTIONS_OPEN);

  const toggleMatchSection = (num) => {
    setOpenMatchSections(prev => ({ ...prev, [num]: !prev[num] }));
  };
  const expandAllMatchSections = () => setOpenMatchSections(ALL_MATCH_SECTIONS_OPEN);
  const collapseAllMatchSections = () => setOpenMatchSections({ 1: false, 2: false, 3: false, 4: false, 5: false, 6: false, 7: false, 8: false, 9: false, 10: false, 11: false, 12: false, 13: false, 14: false });
  const jumpToMatchSection = (num) => {
    setOpenMatchSections(prev => ({ ...prev, [num]: true }));
    setTimeout(() => {
      const el = document.getElementById(`match-section-${num}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleResetMatchmaking = () => {
    setPartnerDetails({
      name: '',
      gender: 'male',
      dob: '',
      dobTime: '',
      dobPlace: '',
      state: '',
      country: '',
      lat: 13.0827,
      lon: 80.2707,
      utcOffset: 5.5,
      coordLocked: false,
    });
    setManualPerson1Details({
      name: '',
      gender: 'female',
      dob: '',
      dobTime: '',
      dobPlace: '',
      state: '',
      country: '',
      lat: 11.6643,
      lon: 78.1460,
      utcOffset: 5.5,
      coordLocked: false,
    });
    setP1CityInput('');
    setP2CityInput('');
    setP1TimeState({ hour: '10', minute: '30', second: '00', period: 'AM' });
    setP2TimeState({ hour: '09', minute: '15', second: '00', period: 'AM' });
    setActiveClientMatchReport(null);
  };

  // Astrologer Profile & 1-Pager Header Form State
  const loadSavedAstroPrefs = () => {
    try {
      return JSON.parse(localStorage.getItem('astrojit_astro_prefs') || '{}');
    } catch {
      return {};
    }
  };
  const [profileForm, setProfileForm] = useState(() => {
    const prefs = loadSavedAstroPrefs();
    return {
      name: user?.name || '',
      email: user?.email || '',
      mobile: user?.mobile || '',
      experience: user?.experience || '',
      languages: user?.languages || '',
      bio: user?.bio || '',
      address: user?.address || '',
      consultationFee: user?.consultationFee || prefs.consultationFee || '500',
      consultationDuration: user?.consultationDuration || prefs.consultationDuration || '30 mins',
      workingHours: user?.workingHours || prefs.workingHours || '09:00 AM - 08:00 PM (Mon - Sat)',
      googleMeetLink: user?.googleMeetLink || prefs.googleMeetLink || '',
      specializations: Array.isArray(user?.specializations)
        ? user.specializations
        : (Array.isArray(prefs.specializations) ? prefs.specializations : ['Thirukanitha Horoscope', 'Marriage Match Making', 'Prasannam']),
      pagerHeader: {
        invocation: user?.pagerHeader?.invocation || '',
        line1: user?.pagerHeader?.line1 || user?.brandLine1 || '',
        line2: user?.pagerHeader?.line2 || user?.brandLine2 || '',
        address1: user?.pagerHeader?.address1 || user?.address1 || '',
        address2: user?.pagerHeader?.address2 || user?.address2 || '',
        phoneEmail: user?.pagerHeader?.phoneEmail || user?.phoneEmail || '',
        astrologerLogo: user?.pagerHeader?.astrologerLogo || ''
      }
    };
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSuccessMsg, setProfileSuccessMsg] = useState('');
  const [letterheadSuccessMsg, setLetterheadSuccessMsg] = useState('');
  const [dismissedFirstLoginPrompt, setDismissedFirstLoginPrompt] = useState(() => {
    try {
      return localStorage.getItem(`astrojit_dismiss_profile_prompt_${user?.id || 'astro'}`) === '1';
    } catch {
      return false;
    }
  });
  const needsFirstLoginSetup = Boolean(user && !hasLetterheadDetails(user) && !dismissedFirstLoginPrompt && activeTab !== 'profile');

  // Keep profileForm synced with logged in astrologer profile
  useEffect(() => {
    if (user) {
      const initLh = getInitialLetterhead(user, lang === 'ta');
      const prefs = loadSavedAstroPrefs();
      setProfileForm({
        name: user.name || '',
        email: user.email || '',
        mobile: user.mobile || '',
        experience: user.experience || '',
        languages: user.languages || '',
        bio: user.bio || '',
        address: user.address || '',
        consultationFee: user.consultationFee || prefs.consultationFee || '500',
        consultationDuration: user.consultationDuration || prefs.consultationDuration || '30 mins',
        workingHours: user.workingHours || prefs.workingHours || '09:00 AM - 08:00 PM (Mon - Sat)',
        googleMeetLink: user.googleMeetLink || prefs.googleMeetLink || '',
        specializations: Array.isArray(user.specializations)
          ? user.specializations
          : (Array.isArray(prefs.specializations) ? prefs.specializations : ['Thirukanitha Horoscope', 'Marriage Match Making', 'Prasannam']),
        pagerHeader: {
          invocation: initLh.invocation || '',
          line1: initLh.line1 || '',
          line2: initLh.line2 || '',
          address1: initLh.address1 || '',
          address2: initLh.address2 || '',
          phoneEmail: initLh.phoneEmail || '',
          astrologerLogo: initLh.astrologerLogo || ''
        }
      });
    }
  }, [user, lang]);

  const handleResetLetterheadDefaults = () => {
    const def = lang === 'ta' ? DEFAULT_LETTERHEAD_TA : DEFAULT_LETTERHEAD_EN;
    setProfileForm(prev => ({
      ...prev,
      pagerHeader: { ...def }
    }));
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    setSavingProfile(true);
    setLetterheadSuccessMsg('');
    try {
      const res = await API.updateUserProfile({
        name: profileForm.name,
        email: profileForm.email,
        address: profileForm.address,
        experience: profileForm.experience,
        languages: profileForm.languages,
        bio: profileForm.bio,
        consultationFee: profileForm.consultationFee,
        consultationDuration: profileForm.consultationDuration,
        workingHours: profileForm.workingHours,
        googleMeetLink: profileForm.googleMeetLink,
        specializations: profileForm.specializations,
        pagerHeader: profileForm.pagerHeader,
        invocation: profileForm.pagerHeader.invocation,
        brandLine1: profileForm.pagerHeader.line1,
        brandLine2: profileForm.pagerHeader.line2,
        address1: profileForm.pagerHeader.address1,
        address2: profileForm.pagerHeader.address2,
        phoneEmail: profileForm.pagerHeader.phoneEmail,
        astrologerLogo: profileForm.pagerHeader.astrologerLogo
      });
      if (res?.user && setUser) {
        setUser(res.user);
      }
      try {
        localStorage.setItem('astrojit_letterhead', JSON.stringify(profileForm.pagerHeader));
        const existing = JSON.parse(localStorage.getItem('astrojit_letterhead_v1') || '{}');
        localStorage.setItem('astrojit_letterhead_v1', JSON.stringify({
          ...existing,
          ...profileForm.pagerHeader
        }));
        localStorage.setItem('astrojit_astro_prefs', JSON.stringify({
          consultationFee: profileForm.consultationFee,
          consultationDuration: profileForm.consultationDuration,
          workingHours: profileForm.workingHours,
          googleMeetLink: profileForm.googleMeetLink,
          specializations: profileForm.specializations
        }));
        window.dispatchEvent(new Event('astrojit-letterhead-updated'));
      } catch {
        // ignore storage errors
      }
      setProfileSuccessMsg(lang === 'ta' ? 'சுயவிவரம் மற்றும் 1-பேஜர் முகப்பு வெற்றிகரமாக சேமிக்கப்பட்டது!' : 'Profile & 1-Pager Header saved successfully!');
      setLetterheadSuccessMsg(
        lang === 'ta'
          ? 'லெட்டர்ஹெட் விவரங்கள் அச்சிடலுக்கு வெற்றிகரமாக செயல்படுத்தப்பட்டது!'
          : 'Letterhead branding details applied to printout!'
      );
      setTimeout(() => {
        setProfileSuccessMsg('');
        setLetterheadSuccessMsg('');
      }, 4000);
    } catch (err) {
      alert((lang === 'ta' ? 'சுயவிவரம் சேமிக்க முடியவில்லை: ' : 'Failed to save profile: ') + err.message);
    } finally {
      setSavingProfile(false);
    }
  };
  const [selectedClientMobile, setSelectedClientMobile] = useState(null);
  const [clientProfile, setClientProfile] = useState(null);
  const [clientNotes, setClientNotes] = useState([]);
  const [loadingClient, setLoadingClient] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [referredData, setReferredData] = useState({ totalReferred: 0, clients: [] });
  const [referredCategoryFilter, setReferredCategoryFilter] = useState('all'); // 'all' | 'horoscope' | 'matchmaking'
  const [referredSearchQuery, setReferredSearchQuery] = useState('');
  const [referredGlobalMatches, setReferredGlobalMatches] = useState([]);
  const [loadingReferred, setLoadingReferred] = useState(true);
  const [referredLoaded, setReferredLoaded] = useState(false);
  const [referredError, setReferredError] = useState('');
  const [referredVisibleCount, setReferredVisibleCount] = useState(50);

  // Global Client ID (CLI-...) lookup inside My Clients / Referrals search bar
  useEffect(() => {
    const raw = referredSearchQuery.trim();
    const compact = raw.replace(/[\s-]+/g, '').toLowerCase();
    if (!/^cli\d{2,}$/i.test(compact)) {
      setReferredGlobalMatches([]);
      return;
    }
    let cancelled = false;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await API.searchClients(raw, controller.signal);
        if (!cancelled) {
          setReferredGlobalMatches(Array.isArray(res?.clients) ? res.clients : []);
        }
      } catch {
        if (!cancelled) setReferredGlobalMatches([]);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [referredSearchQuery]);

  // Instantly load/refresh referred clients list
  const loadReferredClients = useCallback(async () => {
    try {
      setLoadingReferred(true);
      setReferredError('');
      const data = await API.getReferredClients();
      if (data && Array.isArray(data.clients)) {
        const ownLogo = user?.pagerHeader?.astrologerLogo || '';
        if (ownLogo && data.astrologer?.pagerHeader && !data.astrologer.pagerHeader.astrologerLogo) {
          data.astrologer.pagerHeader.astrologerLogo = ownLogo;
        }
        setReferredData({
          referralCode: data.referralCode || user?.referralCode || '',
          totalReferred: typeof data.totalReferred === 'number' ? data.totalReferred : data.clients.length,
          astrologer: data.astrologer || null,
          clients: data.clients,
        });
        setReferredLoaded(true);
      }
    } catch (err) {
      console.error('Error loading astrologer referred data:', err);
      setReferredError(err?.message || 'Unable to load your clients right now. Please tap Refresh to try again.');
    } finally {
      setLoadingReferred(false);
    }
  }, [user?.pagerHeader?.astrologerLogo, user?.referralCode]);

  // Edit Client Modal State for Referred Page
  const [editingClient, setEditingClient] = useState(null);
  const [editClientForm, setEditClientForm] = useState({
    name: '',
    mobile: '',
    password: '',
    fatherName: '',
    motherName: '',
    nativePlace: '',
    gender: 'male',
    maritalStatus: '',
    dob: '',
    dobTime: '',
    dobPlace: '',
  });
  const [savingEditClient, setSavingEditClient] = useState(false);
  const [editClientSuccessMsg, setEditClientSuccessMsg] = useState('');

  const [isOnline, setIsOnline] = useState(true);
  const [ratePerMinute, setRatePerMinute] = useState(25);
  const [availableSlots, setAvailableSlots] = useState(() => (Array.isArray(user?.availableSlots) ? user.availableSlots : []));
  const [slotsByDate, setSlotsByDate] = useState(() => (user?.slotsByDate && typeof user.slotsByDate === 'object' ? user.slotsByDate : {}));
  const [slotManageDate, setSlotManageDate] = useState(() => getTodayIsoLocal());
  const [newSlotTime, setNewSlotTime] = useState('10:00');
  const [savingSlots, setSavingSlots] = useState(false);

  // Appointments View & Workflow State
  const [aptViewMode, setAptViewMode] = useState('list'); // 'list' | 'calendar'
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [selectedCalDate, setSelectedCalDate] = useState(() => getTodayIsoLocal());
  const [rescheduleTargetId, setRescheduleTargetId] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: getTodayIsoLocal(), slotTime: '', note: '' });

  // Astrologer Self-Booking (Search Client & Schedule)
  const [showSelfBookForm, setShowSelfBookForm] = useState(false);
  const [selfBookClientQuery, setSelfBookClientQuery] = useState('');
  const [selfBookClientResults, setSelfBookClientResults] = useState([]);
  const [selfBookSelectedClient, setSelfBookSelectedClient] = useState(null);
  const [selfBookForm, setSelfBookForm] = useState({
    date: getTodayIsoLocal(),
    slotTime: '',
    appointmentType: 'online',
    queryArea: 'Horoscope',
    clientQuery: '',
  });
  const [submittingSelfBook, setSubmittingSelfBook] = useState(false);

  const [activeConsultationRoom, setActiveConsultationRoom] = useState(null);
  const [selectedReceiptForModal, setSelectedReceiptForModal] = useState(null);
  const [deletingClientId, setDeletingClientId] = useState(null);

  // Matchmaking Requests State for Astrologer
  const [matchRequests, setMatchRequests] = useState([]);
  const [pendingMatchCount, setPendingMatchCount] = useState(0);
  const [loadingMatchReqs, setLoadingMatchReqs] = useState(false);
  const [selectedMatchReq, setSelectedMatchReq] = useState(null);
  const [modalMatchTab, setModalMatchTab] = useState('tamil');
  const [reviewForm, setReviewForm] = useState({
    verdict: 'Highly Recommended (Shubha Vivaha)',
    suggestions: '',
    remedies: '',
  });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState('');
  const [printMatchData, setPrintMatchData] = useState(null);
  const [printingMatchId, setPrintingMatchId] = useState(null);

  const handlePrintMatchRequest = async (req, draftReview = null) => {
    setPrintingMatchId(req.id);
    try {
      let report = req.matchReport;
      if (req.boy && req.girl) {
        try {
          const freshReport = await API.calculateMatch(req.boy, req.girl);
          if (freshReport) report = freshReport;
          try { window.dispatchEvent(new Event('astrojit-subscription-updated')); } catch {}
        } catch (e) {
          const msg = String(e?.message || '');
          if (/limit|quota|expired|subscription|plan|403/i.test(msg)) {
            alert(msg || (lang === 'ta' ? 'பொருத்தக் கணக்கீட்டு வரம்பு முடிந்துவிட்டது.' : 'Matchmaking quota limit reached on your plan.'));
            return;
          }
          console.error('Could not compute match report for print:', e);
        }
      }
      const enriched = { ...req, matchReport: report };
      setPrintMatchData({ req: enriched, reviewDraft: draftReview });
      setTimeout(() => {
        const gName = (req.girl?.name || 'Bride').replace(/\s+/g, '_');
        const bName = (req.boy?.name || 'Groom').replace(/\s+/g, '_');
        printElementById('astrojit-matchmaking-req-a4', `${gName}_${bName}_Matchmaking_A4`, {
          pageSize: 'A4 portrait',
          pageMargin: '10mm'
        });
      }, 150);
    } finally {
      setPrintingMatchId(null);
    }
  };

  // Appointments & Consultations State for Astrologer
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(false);
  const [pendingAptCount, setPendingAptCount] = useState(0);
  const [selectedAptForResolution, setSelectedAptForResolution] = useState(null);
  const [resolutionForm, setResolutionForm] = useState({
    astrologerAnswer: '',
    prescribedRemedies: '',
    privateNotes: '',
  });
  const [submittingResolution, setSubmittingResolution] = useState(false);
  const [resolutionSuccessMsg, setResolutionSuccessMsg] = useState('');

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (!active) return;
      Promise.allSettled([
        loadReferredClients(),
        loadMatchRequests(),
        loadAppointments(),
      ]).catch((err) => {
        console.error('Error loading astrologer initial data:', err);
      });
    }, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadReferredClients]);

  // Real-time listener: Whenever any client is registered or saved across Horoscope/Search/Matchmaking, update immediately!
  useEffect(() => {
    const handleClientRefresh = () => {
      loadReferredClients();
    };
    window.addEventListener('astrojit:client-registered', handleClientRefresh);
    window.addEventListener('astrojit:refresh-referred-clients', handleClientRefresh);
    return () => {
      window.removeEventListener('astrojit:client-registered', handleClientRefresh);
      window.removeEventListener('astrojit:refresh-referred-clients', handleClientRefresh);
    };
  }, [loadReferredClients]);

  // When switching to the Referred Clients tab, always refresh data
  useEffect(() => {
    if (activeTab === 'referred') {
      loadReferredClients();
    }
  }, [activeTab, loadReferredClients]);

  const loadAppointments = async () => {
    try {
      setLoadingAppointments(true);
      const data = await API.getMyAppointments();
      setAppointments(data || []);
      const pending = (data || []).filter((a) => a.status !== 'Completed').length;
      setPendingAptCount(pending);
    } catch (err) {
      console.error('Error loading appointments:', err);
    } finally {
      setLoadingAppointments(false);
    }
  };

  const handleOpenResolutionModal = (apt) => {
    setSelectedAptForResolution(apt);
    setResolutionForm({
      astrologerAnswer: apt.astrologerAnswer || '',
      prescribedRemedies: apt.prescribedRemedies || '',
      privateNotes: apt.privateNotes || '',
    });
  };

  const handleSubmitResolution = async (e) => {
    e.preventDefault();
    if (!selectedAptForResolution || !resolutionForm.astrologerAnswer.trim()) {
      alert('Please provide the resolution answer for the client query.');
      return;
    }

    setSubmittingResolution(true);
    try {
      await API.completeAppointment({
        appointmentId: selectedAptForResolution.id,
        astrologerAnswer: resolutionForm.astrologerAnswer.trim(),
        prescribedRemedies: resolutionForm.prescribedRemedies.trim(),
        privateNotes: resolutionForm.privateNotes.trim(),
      });
      setResolutionSuccessMsg(`Consultation for ${selectedAptForResolution.clientName} completed & resolution delivered!`);
      setTimeout(() => setResolutionSuccessMsg(''), 6000);
      setSelectedAptForResolution(null);
      await loadAppointments();
    } catch (err) {
      alert('Failed to save resolution: ' + err.message);
    } finally {
      setSubmittingResolution(false);
    }
  };

  const loadMatchRequests = async () => {
    try {
      setLoadingMatchReqs(true);
      const data = await API.getAstrologerMatchmakingRequests();
      setMatchRequests(data.requests || []);
      setPendingMatchCount(data.pendingCount || 0);
    } catch (err) {
      console.error('Error loading astrologer match requests:', err);
    } finally {
      setLoadingMatchReqs(false);
    }
  };

  const handleOpenReview = async (req) => {
    let report = req.matchReport;
    if (req.boy && req.girl) {
      try {
        const freshReport = await API.calculateMatch(req.boy, req.girl);
        if (freshReport) report = freshReport;
        try { window.dispatchEvent(new Event('astrojit-subscription-updated')); } catch {}
      } catch (e) {
        const msg = String(e?.message || '');
        if (/limit|quota|expired|subscription|plan|403/i.test(msg)) {
          alert(msg || (lang === 'ta' ? 'பொருத்தக் கணக்கீட்டு வரம்பு முடிந்துவிட்டது.' : 'Matchmaking quota limit reached on your plan.'));
          return;
        }
        console.error('Could not precompute match report:', e);
      }
    }

    setSelectedMatchReq({ ...req, matchReport: report });
    setReviewForm({
      verdict: req.astrologerReview?.verdict || 'Highly Recommended (Shubha Vivaha)',
      suggestions:
        req.astrologerReview?.suggestions ||
        `The horoscopes of ${req.boy?.name} and ${req.girl?.name} show auspicious mental and spiritual alignment. Favorable planetary aspects support domestic harmony and shared prosperity.`,
      remedies:
        req.astrologerReview?.remedies ||
        'Perform joint archana to Lord Shiva & Goddess Parvati on a favorable Nakshatra day. Chant Gayatri Mantra daily.',
    });
    setReviewSuccessMsg('');
  };

  const handleSubmitReview = async (e) => {
    if (e) e.preventDefault();
    if (!selectedMatchReq) return;

    setSubmittingReview(true);
    try {
      const res = await API.submitMatchmakingReview({
        requestId: selectedMatchReq.id,
        verdict: reviewForm.verdict,
        suggestions: reviewForm.suggestions,
        remedies: reviewForm.remedies,
      });

      setReviewSuccessMsg(`Review for ${selectedMatchReq.boy?.name} & ${selectedMatchReq.girl?.name} sent to client successfully!`);
      setSelectedMatchReq(null);
      await loadMatchRequests();
    } catch (err) {
      alert('Failed to send review: ' + err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleOnlineStatus = async () => {
    const nextStatus = !isOnline;
    setIsOnline(nextStatus);
    try {
      await API.updateAstrologerStatus({ isOnline: nextStatus, ratePerMinute, availableSlots, slotsByDate });
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  useEffect(() => {
    let active = true;
    API.getAvailableAstrologers?.()
      .then((list) => {
        if (!active || !Array.isArray(list)) return;
        const me = list.find((a) => a.id === user?.id || a.mobile === user?.mobile);
        if (me) {
          setAvailableSlots(Array.isArray(me.availableSlots) ? me.availableSlots : []);
          setSlotsByDate(me.slotsByDate && typeof me.slotsByDate === 'object' ? me.slotsByDate : {});
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user?.id, user?.mobile]);

  const formatTime24To12 = (t24) => {
    if (!t24) return '';
    if (/AM|PM/i.test(t24)) return t24.trim();
    const [hStr, mStr = '00'] = t24.split(':');
    let h = parseInt(hStr, 10);
    if (isNaN(h)) return t24;
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${String(h).padStart(2, '0')}:${String(parseInt(mStr, 10) || 0).padStart(2, '0')} ${ap}`;
  };

  const handleAddSlotForDate = async () => {
    const formatted = formatTime24To12(newSlotTime);
    if (!formatted) return;
    const currentDaySlots = Array.isArray(slotsByDate[slotManageDate]) ? slotsByDate[slotManageDate] : [];
    if (currentDaySlots.includes(formatted)) return;
    const nextDaySlots = [...currentDaySlots, formatted];
    const nextSlotsByDate = { ...slotsByDate, [slotManageDate]: nextDaySlots };
    const nextGeneral = Array.from(new Set([...availableSlots, formatted]));
    setSlotsByDate(nextSlotsByDate);
    setAvailableSlots(nextGeneral);
    setSavingSlots(true);
    try {
      await API.updateAstrologerStatus({ isOnline, ratePerMinute, availableSlots: nextGeneral, slotsByDate: nextSlotsByDate });
    } catch (err) {
      alert('Failed to save slot: ' + err.message);
    } finally {
      setSavingSlots(false);
    }
  };

  const handleRemoveSlotForDate = async (slotToRemove) => {
    const currentDaySlots = Array.isArray(slotsByDate[slotManageDate]) ? slotsByDate[slotManageDate] : [];
    const nextDaySlots = currentDaySlots.filter((s) => s !== slotToRemove);
    const nextSlotsByDate = { ...slotsByDate, [slotManageDate]: nextDaySlots };
    const allRemaining = Array.from(new Set(Object.values(nextSlotsByDate).flat()));
    setSlotsByDate(nextSlotsByDate);
    setAvailableSlots(allRemaining);
    setSavingSlots(true);
    try {
      await API.updateAstrologerStatus({ isOnline, ratePerMinute, availableSlots: allRemaining, slotsByDate: nextSlotsByDate });
    } catch (err) {
      alert('Failed to remove slot: ' + err.message);
    } finally {
      setSavingSlots(false);
    }
  };

  const handleAstroRespondAppointment = async (appointmentId, action, extra = {}) => {
    try {
      await API.respondAppointment({ appointmentId, action, ...extra });
      if (action === 'propose_time') {
        setRescheduleTargetId(null);
      }
      await loadAppointments();
    } catch (err) {
      alert(err.message || 'Failed to update appointment.');
    }
  };

  const handleSelfBookClientSearch = async (q) => {
    setSelfBookClientQuery(q);
    if (!q.trim()) {
      setSelfBookClientResults([]);
      return;
    }
    try {
      const res = await API.searchClients(q.trim());
      setSelfBookClientResults(res?.clients || []);
    } catch {
      setSelfBookClientResults([]);
    }
  };

  const handleSelfBookSubmit = async (e) => {
    e.preventDefault();
    if (!selfBookSelectedClient) {
      alert(lang === 'ta' ? 'தயவுசெய்து வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும்.' : 'Please select a client first.');
      return;
    }
    if (!selfBookForm.slotTime.trim()) {
      alert(lang === 'ta' ? 'தயவுசெய்து நேரத்தை உள்ளிடவும்.' : 'Please enter or select a time slot.');
      return;
    }
    setSubmittingSelfBook(true);
    try {
      await API.bookAppointment({
        clientId: selfBookSelectedClient.id,
        clientName: selfBookSelectedClient.name,
        clientMobile: selfBookSelectedClient.mobile,
        date: selfBookForm.date,
        slotTime: formatTime24To12(selfBookForm.slotTime),
        appointmentType: selfBookForm.appointmentType,
        queryArea: selfBookForm.queryArea,
        consultationTopic: selfBookForm.queryArea,
        clientQuery: selfBookForm.clientQuery,
      });
      setShowSelfBookForm(false);
      setSelfBookSelectedClient(null);
      setSelfBookClientQuery('');
      setSelfBookForm({
        date: getTodayIsoLocal(),
        slotTime: '',
        appointmentType: 'online',
        queryArea: 'Horoscope',
        clientQuery: '',
      });
      await loadAppointments();
      setResolutionSuccessMsg(lang === 'ta' ? 'வாடிக்கையாளருக்கான ஆலோசனை உறுதிப்படுத்தப்பட்டது!' : 'Appointment scheduled and confirmed for client!');
      setTimeout(() => setResolutionSuccessMsg(''), 4000);
    } catch (err) {
      alert('Failed to schedule appointment: ' + err.message);
    } finally {
      setSubmittingSelfBook(false);
    }
  };

  const handleSelectClient = async (mobile) => {
    setSelectedClientMobile(mobile);
    setLoadingClient(true);
    try {
      const data = await API.getClientProfileByMobile(mobile);
      const cl = data.client || data;
      setClientProfile(cl);
      setClientNotes(Array.isArray(data.consultationHistory) ? data.consultationHistory : []);
      // Keep shared ClientBirthContext updated across Horoscope, Search, and Matchmaking
      selectClient(cl);
      refreshCalculations();
    } catch (err) {
      alert('Failed to load client details: ' + err.message);
    } finally {
      setLoadingClient(false);
    }
  };

  // Strictly sync & isolate consultation notes to ONLY the currently active/searched client
  useEffect(() => {
    const lookup =
      activeBirthData?.id ||
      activeBirthData?.clientCode ||
      activeBirthData?.mobile ||
      selectedClientMobile ||
      '';

    if (!lookup) {
      setClientNotes([]);
      return;
    }

    // Immediately clear previous client's notes before fetching the newly searched client's notes
    setClientNotes([]);
    if (activeTab !== 'search') return;

    let cancelled = false;
    API.getClientProfileByMobile(lookup)
      .then((data) => {
        if (!cancelled) {
          if (data?.client) setClientProfile(data.client);
          setClientNotes(Array.isArray(data?.consultationHistory) ? data.consultationHistory : []);
        }
      })
      .catch(() => {
        if (!cancelled) setClientNotes([]);
      });
    return () => { cancelled = true; };
  }, [activeTab, activeBirthData?.id, activeBirthData?.clientCode, activeBirthData?.mobile, activeBirthData?.name, selectedClientMobile]);

  const handleCalculateActiveMatch = async () => {
    const isP1Manual = person1Mode === 'manual' || !(activeBirthData?.name && activeBirthData?.dob);

    if (isP1Manual) {
      if (!manualPerson1Details.name?.trim() || !manualPerson1Details.dob?.trim() || !manualPerson1Details.dobPlace?.trim()) {
        alert(
          lang === 'ta'
            ? 'தயவுசெய்து பெயர், பிறந்த தேதி மற்றும் பிறந்த ஊர் அனைத்தையும் உள்ளிடவும்.'
            : 'Please enter Name, Birth Date, and Birth City / Place.'
        );
        return;
      }
    } else {
      if (!activeBirthData?.name || !activeBirthData?.dob) {
        alert(
          lang === 'ta'
            ? 'தயவுசெய்து மேலே உள்ள தேடலில் ஒரு வாடிக்கையாளரை தேர்ந்தெடுக்கவும் அல்லது "கைமுறையாக உள்ளிடு" தேர்வை சொடுக்கவும்.'
            : 'Please select an active client from search above or switch to "Enter Manually".'
        );
        return;
      }
    }

    if (!partnerDetails.name?.trim() || !partnerDetails.dob?.trim() || !partnerDetails.dobPlace?.trim()) {
      alert(
        lang === 'ta'
          ? 'தயவுசெய்து துணைவரின் பெயர், பிறந்த தேதி மற்றும் பிறந்த ஊர் அனைத்தையும் உள்ளிடவும்.'
          : 'Please enter Partner Name, Birth Date, and Birth City / Place.'
      );
      return;
    }

    setCalculatingActiveMatch(true);
    try {
      const activeP1Horoscope = isP1Manual ? manualPerson1Horoscope : calculatedHoroscope;
      const p1Gender = isP1Manual ? (manualPerson1Details.gender || 'female') : (activeBirthData?.gender || 'female');
      const isP1Male = (p1Gender || 'female').toLowerCase() === 'male';
      const p2Gender = isP1Male ? 'female' : 'male';

      // Auto-record manually entered Bride / Groom as Matchmaking clients if not already saved
      const saveManualMatchClientIfNeeded = async (details, genderVal) => {
        const cName = (details?.name || '').trim();
        const cDob = String(details?.dob || '').slice(0, 10);
        const cPlace = (details?.dobPlace || details?.city || '').trim();
        if (!cName || !cDob) return false;
        const alreadyInList = (referredData?.clients || []).some(
          (c) =>
            (c.name || '').trim().toLowerCase() === cName.toLowerCase() &&
            String(c.dob || '').slice(0, 10) === cDob
        );
        if (alreadyInList) return false;
        try {
          await API.registerAstrologerClient({
            name: cName,
            gender: genderVal,
            dob: cDob,
            dobTime: details.dobTime || '09:15:00',
            dobTime12: details.dobTime12 || '',
            dobPlace: cPlace || 'Salem',
            city: cPlace || 'Salem',
            state: details.state || '',
            country: details.country || '',
            latitude: Number.isFinite(Number(details.lat)) ? String(details.lat) : '',
            longitude: Number.isFinite(Number(details.lon)) ? String(details.lon) : '',
            utcOffset: Number.isFinite(Number(details.utcOffset)) ? Number(details.utcOffset) : 5.5,
            clientCategory: 'matchmaking',
          });
          return true;
        } catch {
          return false;
        }
      };

      let savedAnyManual = false;
      if (isP1Manual) {
        if (await saveManualMatchClientIfNeeded(manualPerson1Details, p1Gender)) savedAnyManual = true;
      }
      if (await saveManualMatchClientIfNeeded(partnerDetails, p2Gender)) savedAnyManual = true;
      if (savedAnyManual) {
        loadReferredClients();
      }

      const p1Nak = activeP1Horoscope?.summary?.nakshatraEn ||
        activeP1Horoscope?.summary?.nakshatra ||
        (typeof activeP1Horoscope?.summary?.moonNak === 'number' && NAKSHATRAS[activeP1Horoscope.summary.moonNak]?.en) ||
        (!isP1Manual ? clientProfile?.nakshatra : '');
      const p1Rasi = activeP1Horoscope?.summary?.moonSignEn ||
        activeP1Horoscope?.summary?.moonSign ||
        activeP1Horoscope?.summary?.rasiEn ||
        (typeof activeP1Horoscope?.summary?.moonRasi === 'number' && RASHIS[activeP1Horoscope.summary.moonRasi]?.en) ||
        (!isP1Manual ? clientProfile?.rasi : '');
      const p1Pada = activeP1Horoscope?.summary?.moonPada || 1;

      const partnerNak = partnerHoroscope?.summary?.nakshatraEn ||
        partnerHoroscope?.summary?.nakshatra ||
        (typeof partnerHoroscope?.summary?.moonNak === 'number' && NAKSHATRAS[partnerHoroscope.summary.moonNak]?.en);
      const partnerRasi = partnerHoroscope?.summary?.moonSignEn ||
        partnerHoroscope?.summary?.moonSign ||
        partnerHoroscope?.summary?.rasiEn ||
        (typeof partnerHoroscope?.summary?.moonRasi === 'number' && RASHIS[partnerHoroscope.summary.moonRasi]?.en);
      const partnerPada = partnerHoroscope?.summary?.moonPada || 1;

      const p1DataObj = isP1Manual
        ? {
            name: manualPerson1Details.name.trim(),
            dob: manualPerson1Details.dob,
            dobTime: manualPerson1Details.dobTime || '12:00',
            dobPlace: manualPerson1Details.dobPlace || 'Salem',
            lat: Number.isFinite(Number(manualPerson1Details.lat)) ? Number(manualPerson1Details.lat) : 11.6643,
            lon: Number.isFinite(Number(manualPerson1Details.lon)) ? Number(manualPerson1Details.lon) : 78.1460,
            utcOffset: Number.isFinite(Number(manualPerson1Details.utcOffset)) ? Number(manualPerson1Details.utcOffset) : 5.5,
            starNakshatra: p1Nak,
            nakshatra: p1Nak,
            moonSign: p1Rasi,
            rasi: p1Rasi,
            rasiMoonSign: p1Rasi,
            pada: p1Pada
          }
        : {
            name: activeBirthData.name || 'Client',
            dob: activeBirthData.dob,
            dobTime: activeBirthData.dobTime || '10:30',
            dobPlace: activeBirthData.city || activeBirthData.placeName || 'Salem',
            lat: Number.isFinite(Number(activeBirthData.lat)) ? Number(activeBirthData.lat) : 11.6643,
            lon: Number.isFinite(Number(activeBirthData.lon)) ? Number(activeBirthData.lon) : 78.1460,
            utcOffset: Number.isFinite(Number(activeBirthData.utcOffset)) ? Number(activeBirthData.utcOffset) : 5.5,
            starNakshatra: p1Nak,
            nakshatra: p1Nak,
            moonSign: p1Rasi,
            rasi: p1Rasi,
            rasiMoonSign: p1Rasi,
            pada: p1Pada
          };

      const partnerDataObj = {
        name: partnerDetails.name.trim(),
        dob: partnerDetails.dob,
        dobTime: partnerDetails.dobTime || '12:00',
        dobPlace: partnerDetails.dobPlace || 'Chennai',
        lat: Number.isFinite(Number(partnerDetails.lat)) ? Number(partnerDetails.lat) : 13.0827,
        lon: Number.isFinite(Number(partnerDetails.lon)) ? Number(partnerDetails.lon) : 80.2707,
        utcOffset: Number.isFinite(Number(partnerDetails.utcOffset)) ? Number(partnerDetails.utcOffset) : 5.5,
        starNakshatra: partnerNak,
        nakshatra: partnerNak,
        moonSign: partnerRasi,
        rasi: partnerRasi,
        rasiMoonSign: partnerRasi,
        pada: partnerPada
      };

      const boyData = isP1Male ? p1DataObj : partnerDataObj;
      const girlData = isP1Male ? partnerDataObj : p1DataObj;

      const report = await API.calculateMatch(boyData, girlData);
      setActiveClientMatchReport(report);
      try { window.dispatchEvent(new Event('astrojit-subscription-updated')); } catch {}
      expandAllMatchSections();
    } catch (err) {
      alert((lang === 'ta' ? 'பொருத்தம் கணக்கிட முடியவில்லை: ' : 'Failed to calculate matchmaking: ') + err.message);
    } finally {
      setCalculatingActiveMatch(false);
    }
  };

  const handleFindMatchingStarsForPerson1 = async () => {
    const isP1Manual = person1Mode === 'manual' || !(activeBirthData?.name && activeBirthData?.dob);
    if (isP1Manual && (!manualPerson1Details.name?.trim() || !manualPerson1Details.dob?.trim() || !manualPerson1Details.dobPlace?.trim())) {
      alert(lang === 'ta' ? 'பெயர், பிறந்த தேதி மற்றும் பிறந்த ஊரை உள்ளிடவும்.' : 'Please enter Person 1 Name, Birth Date, and Birth City / Place.');
      return;
    }
    if (!isP1Manual && (!activeBirthData?.name || !activeBirthData?.dob)) {
      alert(lang === 'ta' ? 'வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும் அல்லது கைமுறையாக உள்ளிடவும்.' : 'Please select a client or switch to Enter Manually.');
      return;
    }
    setFindingStarsLoading(true);
    try {
      const activeP1Horoscope = isP1Manual ? manualPerson1Horoscope : calculatedHoroscope;
      const p1Gender = isP1Manual ? (manualPerson1Details.gender || 'female') : (activeBirthData?.gender || 'female');
      const p1Nak = activeP1Horoscope?.summary?.nakshatraEn ||
        activeP1Horoscope?.summary?.nakshatra ||
        (typeof activeP1Horoscope?.summary?.moonNak === 'number' && NAKSHATRAS[activeP1Horoscope.summary.moonNak]?.en) ||
        (!isP1Manual ? clientProfile?.nakshatra : '');
      const p1Rasi = activeP1Horoscope?.summary?.moonSignEn ||
        activeP1Horoscope?.summary?.moonSign ||
        activeP1Horoscope?.summary?.rasiEn ||
        (typeof activeP1Horoscope?.summary?.moonRasi === 'number' && RASHIS[activeP1Horoscope.summary.moonRasi]?.en) ||
        (!isP1Manual ? clientProfile?.rasi : '');
      const p1Pada = activeP1Horoscope?.summary?.moonPada || 1;
      const p1DataObj = isP1Manual
        ? {
            name: manualPerson1Details.name.trim(),
            dob: manualPerson1Details.dob,
            dobTime: manualPerson1Details.dobTime || '12:00',
            lat: Number.isFinite(Number(manualPerson1Details.lat)) ? Number(manualPerson1Details.lat) : 11.6643,
            lon: Number.isFinite(Number(manualPerson1Details.lon)) ? Number(manualPerson1Details.lon) : 78.1460,
            utcOffset: Number.isFinite(Number(manualPerson1Details.utcOffset)) ? Number(manualPerson1Details.utcOffset) : 5.5,
            starNakshatra: p1Nak,
            moonSign: p1Rasi,
            pada: p1Pada
          }
        : {
            name: activeBirthData.name || 'Client',
            dob: activeBirthData.dob,
            dobTime: activeBirthData.dobTime || '10:30',
            lat: Number.isFinite(Number(activeBirthData.lat)) ? Number(activeBirthData.lat) : 11.6643,
            lon: Number.isFinite(Number(activeBirthData.lon)) ? Number(activeBirthData.lon) : 78.1460,
            utcOffset: Number.isFinite(Number(activeBirthData.utcOffset)) ? Number(activeBirthData.utcOffset) : 5.5,
            starNakshatra: p1Nak,
            moonSign: p1Rasi,
            pada: p1Pada
          };
      const res = await API.findMatchingNakshatras(p1DataObj, p1Gender);
      setStandaloneStarMatch(res);
    } catch (err) {
      alert((lang === 'ta' ? 'நட்சத்திரப் பட்டியல் பெற முடியவில்லை: ' : 'Failed to find matching stars: ') + err.message);
    } finally {
      setFindingStarsLoading(false);
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const consultationDate = formData.get('consultationDate');
    const query = formData.get('query');
    const notes = formData.get('notes');
    const remediesSuggested = formData.get('remediesSuggested');
    const targetMobile = (activeBirthData?.mobile || selectedClientMobile || '').trim();
    const targetClientId = (activeBirthData?.id || activeBirthData?.clientCode || clientProfile?.id || '').trim();

    if (!targetMobile && !targetClientId) {
      alert(lang === 'ta' ? 'வாடிக்கையாளர் கைபேசி எண் இல்லை. முதலில் வாடிக்கையாளரைத் தேர்ந்தெடுக்கவும்.' : 'Client mobile number is missing. Please select a client first.');
      return;
    }

    try {
      const res = await API.saveConsultationNote({
        clientId: targetClientId || undefined,
        clientMobile: targetMobile,
        consultationDate,
        query,
        notes,
        remediesSuggested,
      });

      setClientNotes([res.note, ...clientNotes]);
      e.target.reset();
      alert(lang === 'ta' ? 'ஆலோசனை குறிப்பு வெற்றிகரமாக சேமிக்கப்பட்டது!' : 'Consultation note saved successfully!');
    } catch (err) {
      alert((lang === 'ta' ? 'ஆலோசனை குறிப்பைச் சேமிக்க முடியவில்லை: ' : 'Failed to save consultation note: ') + err.message);
    }
  };

  const copyReferralCode = () => {
    if (user?.referralCode) {
      navigator.clipboard.writeText(user.referralCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleViewClientReceipt = async (clientIdOrMobile) => {
    try {
      const res = await API.getClientReceipt(clientIdOrMobile);
      if (res.receipt) {
        setSelectedReceiptForModal(res.receipt);
      } else {
        alert('Could not find registration receipt for this client.');
      }
    } catch (err) {
      alert('Failed to load client receipt: ' + err.message);
    }
  };

  const handleDeleteReferredClient = async (cl) => {
    const label = `${cl.name || 'Client'}${cl.clientCode ? ` (${cl.clientCode})` : ''}`;
    const confirmMsg = lang === 'ta'
      ? `வாடிக்கையாளர் ${label}-ஐ நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`
      : `Delete referred client ${label}? This cannot be undone.`;
    if (!window.confirm(confirmMsg)) return;

    const targetKey = cl.id || cl.clientCode || cl.mobile;
    setDeletingClientId(targetKey);
    try {
      await API.deleteClientByAstrologer(targetKey);
      setReferredData((prev) => {
        const nextClients = (prev.clients || []).filter(
          (item) => (item.id || item.clientCode || item.mobile) !== targetKey
        );
        return {
          ...prev,
          clients: nextClients,
          totalReferred: nextClients.length
        };
      });
      await loadReferredClients();
      window.dispatchEvent(new CustomEvent('astrojit:refresh-referred-clients'));
    } catch (err) {
      alert((lang === 'ta' ? 'வாடிக்கையாளரை நீக்க முடியவில்லை: ' : 'Failed to delete client: ') + err.message);
    } finally {
      setDeletingClientId(null);
    }
  };

  const handleOpenEditClientModal = (cl) => {
    setEditingClient(cl);
    setEditClientForm({
      name: cl.name || '',
      mobile: cl.mobile || '',
      password: cl.plainInitialPassword || 'Client@123',
      fatherName: cl.fatherName || cl.father || '',
      motherName: cl.motherName || cl.mother || '',
      nativePlace: cl.nativePlace || '',
      gender: cl.gender || 'male',
      maritalStatus: isMaritalStatusEligible(cl.dob, cl.gender || 'male')
        ? normalizeMaritalStatus(cl.maritalStatus)
        : '',
      dob: cl.dob || '',
      dobTime: cl.dobTime || '',
      dobPlace: cl.dobPlace || cl.city || '',
    });
    setEditClientSuccessMsg('');
  };

  const handleSaveEditClient = async (triggerWhatsApp = false) => {
    if (!editClientForm.name.trim()) {
      alert(lang === 'ta' ? 'தயவுசெய்து வாடிக்கையாளர் பெயரை உள்ளிடவும்.' : 'Please enter Client Name.');
      return;
    }
    const cleanMobile = clean10DigitMobile(editClientForm.mobile);
    if (triggerWhatsApp && (!cleanMobile || cleanMobile.length !== 10)) {
      alert(lang === 'ta' ? 'வாட்ஸ்அப் அனுப்ப சரியான 10-இலக்க மொபைல் எண் தேவை.' : 'Valid 10-digit mobile number required to send WhatsApp credentials.');
      return;
    }

    setSavingEditClient(true);
    try {
      const sanitizedMaritalStatus = isMaritalStatusEligible(editClientForm.dob, editClientForm.gender || 'male')
        ? normalizeMaritalStatus(editClientForm.maritalStatus)
        : '';
      const res = await API.updateClientByAstrologer(editingClient.id || editingClient.clientCode, {
        ...editClientForm,
        maritalStatus: sanitizedMaritalStatus,
        mobile: cleanMobile || '',
      });

      setEditClientSuccessMsg(lang === 'ta' ? 'விவரங்கள் வெற்றிகரமாக புதுப்பிக்கப்பட்டது!' : 'Client particulars updated successfully!');

      // If WhatsApp requested
      if (triggerWhatsApp && cleanMobile) {
        const cleanPhone = cleanMobile.replace(/[^0-9]/g, '');
        const phoneParam = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
        const loginUrl = `${window.location.origin}/login`;
        const waText = `🕉️ *ASTROJIT VEDIC ASTROLOGY - CLIENT LOGIN CREDENTIALS*

வணக்கம் / Greetings *${editClientForm.name}*,
உங்கள் வேத ஜாதக போர்ட்டல் கணக்கு விவரங்கள்:
Your Astrojit Client Portal login credentials:

----------------------------------------
🔐 *YOUR LOGIN DETAILS*
*Portal URL:* ${loginUrl}
*Client ID:* ${editingClient.clientCode || 'CLI-Client'}
*Username (Mobile):* ${cleanMobile}
*Password:* ${editClientForm.password}

----------------------------------------
👤 *NATIVE DETAILS*
*DOB:* ${formatDobDDMMYYYY(editClientForm.dob)} | ${editClientForm.dobTime}
*Place:* ${editClientForm.dobPlace}

*Astrologer:* ${user?.name || 'Astrojit Astrologer'}
*Contact:* ${user?.mobile || ''}

_You can log in anytime to view your complete Vedic Horoscope, Predictions, Daily Panchangam, and Matchmaking services._
Shubham Bhavatu! 🙏`;

        const waUrl = `https://api.whatsapp.com/send?phone=${phoneParam}&text=${encodeURIComponent(waText)}`;
        window.open(waUrl, '_blank');
      }

      // Reload referred clients
      await loadReferredClients();

      setTimeout(() => {
        setEditingClient(null);
      }, 1500);
    } catch (err) {
      alert((lang === 'ta' ? 'புதுப்பிக்க முடியவில்லை: ' : 'Failed to update client: ') + err.message);
    } finally {
      setSavingEditClient(false);
    }
  };

  const handleSendWhatsAppQuick = (cl) => {
    const cleanMobile = clean10DigitMobile(cl.mobile);
    if (!cleanMobile || cleanMobile.length !== 10) {
      alert(lang === 'ta' ? 'இந்த வாடிக்கையாளருக்கு மொபைல் எண் இல்லை. "Edit" சொடுக்கி மொபைல் எண்ணை சேர்க்கவும்.' : 'This client has no mobile number. Click "Edit" to add mobile number first.');
      return;
    }
    const cleanPhone = cleanMobile.replace(/[^0-9]/g, '');
    const phoneParam = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    const loginUrl = `${window.location.origin}/login`;
    const pwd = cl.plainInitialPassword || 'Client@123';
    const waText = `🕉️ *ASTROJIT VEDIC ASTROLOGY - CLIENT LOGIN CREDENTIALS*

வணக்கம் / Greetings *${cl.name}*,
உங்கள் வேத ஜாதக போர்ட்டல் கணக்கு விவரங்கள்:
Your Astrojit Client Portal login credentials:

----------------------------------------
🔐 *YOUR LOGIN DETAILS*
*Portal URL:* ${loginUrl}
*Client ID:* ${cl.clientCode || 'CLI-Client'}
*Username (Mobile):* ${cleanMobile}
*Password:* ${pwd}

----------------------------------------
👤 *NATIVE DETAILS*
*DOB:* ${formatDobDDMMYYYY(cl.dob)} | ${cl.dobTime}
*Place:* ${cl.dobPlace || cl.nativePlace || cl.city}

*Astrologer:* ${user?.name || 'Astrojit Astrologer'}
*Contact:* ${user?.mobile || ''}

_You can log in anytime to view your complete Vedic Horoscope, Predictions, Daily Panchangam, and Matchmaking services._
Shubham Bhavatu! 🙏`;

    const waUrl = `https://api.whatsapp.com/send?phone=${phoneParam}&text=${encodeURIComponent(waText)}`;
    window.open(waUrl, '_blank');
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Astrologer Profile & Referral Header */}
      <div className="bg-white dark:bg-[#1E1815] border border-indigo-200/80 dark:border-indigo-800/50 rounded-2xl p-4 sm:p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                user?.type === 'company'
                  ? 'bg-purple-50 dark:bg-purple-950/35 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800/50'
                  : 'bg-indigo-50 dark:bg-indigo-950/35 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800/50'
              }`}>
                {user?.type === 'company' ? t('astrologicalFirm') : t('individualAstrologer')}
              </span>

              <button
                onClick={toggleOnlineStatus}
                className={`text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer ${
                  isOnline
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700/60'
                    : 'bg-slate-100 dark:bg-stone-800/80 text-slate-500 dark:text-stone-400 border-slate-200 dark:border-stone-700'
                }`}
              >
                <Radio className={`w-3 h-3 ${isOnline ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
                {isOnline ? t('onlineAccepting') : t('offlineStatus')}
              </button>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              {user?.type === 'company' ? <Building2 className="w-5 h-5 text-purple-600" /> : <UserCheck className="w-5 h-5 text-indigo-600" />}
              <span data-no-translate="true">{user?.name}</span>
            </h1>

            {user?.contactPerson && (
              <p className="text-xs text-slate-600 dark:text-stone-400 mt-0.5">{t('contactLabel')}: {user.contactPerson}</p>
            )}

            <p className="text-xs text-slate-600 dark:text-stone-400 mt-1 flex flex-wrap items-center gap-2 sm:gap-3">
              <span>{t('mob')}: <strong className="text-slate-900 dark:text-stone-100">{user?.mobile}</strong></span>
              <span>•</span>
              <span>{t('expLabel')}: <strong className="text-slate-900 dark:text-stone-100">{user?.experience?.toString().includes('Year') ? user?.experience : `${user?.experience} ${t('yearsSuffix')}`}</strong></span>
              <span>•</span>
              <span>{t('languagesLabel')}: <strong className="text-slate-900 dark:text-stone-100">{user?.languages || 'English, Hindi'}</strong></span>
            </p>
          </div>

          {/* Referral Code & Stats Pill */}
          <div className="flex items-center gap-3 bg-amber-50/60 dark:bg-amber-950/30 p-2.5 sm:p-3 rounded-xl border border-amber-200 dark:border-amber-800/50 self-stretch sm:self-auto justify-between sm:justify-start">
            <div>
              <span className="text-[10px] text-amber-800 dark:text-amber-300 uppercase tracking-wider block font-bold">
                {t('yourReferralCode')}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <code className="text-xs sm:text-sm font-black text-amber-900 dark:text-amber-300 bg-white dark:bg-[#1E1815] px-2 py-0.5 rounded border border-amber-300 dark:border-amber-700/60">
                  {user?.referralCode || 'JIT-ASTRO'}
                </code>
                <button
                  onClick={copyReferralCode}
                  className="p-1 rounded bg-white dark:bg-[#1E1815] hover:bg-amber-100 dark:hover:bg-amber-900/50 text-slate-700 dark:text-stone-300 text-xs border border-amber-200 dark:border-amber-800/50 cursor-pointer"
                  title={t('copyCodeTitle')}
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="h-7 w-px bg-amber-200 dark:bg-amber-900/50"></div>

            <div className="text-center px-1">
              <span className="text-[10px] text-amber-800 dark:text-amber-300 uppercase tracking-wider block font-bold">
                {t('referredCountLabel')}
              </span>
              <span className="text-sm sm:text-base font-black text-indigo-800 dark:text-indigo-300 mt-0.5 block">
                {loadingReferred && !referredLoaded ? '…' : referredData.totalReferred}
              </span>
            </div>
          </div>
        </div>

        {/* Tab Switcher (Header Scroll Section) */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-stone-800 overflow-x-auto touch-pan-x no-scrollbar whitespace-nowrap">
          <button
            onClick={() => setActiveTab('panchangam')}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'panchangam'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {lang === 'ta' ? 'தினசரி பஞ்சாங்கம்' : 'Daily Panchangam'}
          </button>
          <button
            onClick={() => setActiveTab('horoscope')}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'horoscope' || activeTab === 'thirukanitha' || activeTab === 'horoscope_pagers' || activeTab === 'pager'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>{lang === 'ta' ? 'ஜாதகம்' : 'Horoscope'}</span>
          </button>
          <button
            onClick={() => setActiveTab('matchmaking')}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'matchmaking'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <span>{lang === 'ta' ? 'திருமணப் பொருத்தம்' : 'Marriage Match Making'}</span>
            {pendingMatchCount > 0 && (
              <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-1.5 py-0.2 rounded-full">
                {pendingMatchCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {lang === 'ta' ? 'வாடிக்கையாளர் ஜாதக வரலாறு' : 'Client Horoscope History'}
          </button>
          <button
            onClick={() => setActiveTab('appointments')}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'appointments'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>{lang === 'ta' ? 'ஆலோசனை & முன்பதிவுகள்' : 'Consultation & Appointments'}</span>
            {pendingAptCount > 0 && (
              <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-1.5 py-0.2 rounded-full">
                {pendingAptCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('referred')}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'referred'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட வாடிக்கையாளர்கள்' : 'Referred Clients'} ({referredData.totalReferred})
          </button>
        </div>
      </div>

      {/* First-Login Profile & Letterhead Onboarding Notification */}
      {needsFirstLoginSetup && (
        <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700/60 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs">
              <div className="font-extrabold text-amber-950 dark:text-amber-200">
                {lang === 'ta'
                  ? 'உங்கள் ஜோதிடர் சுயவிவரம் & 1-பேஜர் தலைப்பு விவரங்களை உள்ளிடவும்'
                  : 'Complete Your Astrologer Profile & 1-Pager Letterhead Details'}
              </div>
              <p className="text-amber-800 dark:text-amber-300/90 mt-0.5">
                {lang === 'ta'
                  ? 'நீங்கள் விவரங்களை உள்ளிடவில்லை என்றால், அச்சுத் தாளில் அந்தப் பகுதிகள் காலியாக (Blank) விடப்படும்.'
                  : 'Enter your center name, address, contact info, and fees for your printed reports. Any unfilled details will remain blank.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              {lang === 'ta' ? 'இப்போது உள்ளிடு' : 'Enter Details Now'}
            </button>
            <button
              type="button"
              onClick={() => {
                setDismissedFirstLoginPrompt(true);
                try {
                  localStorage.setItem(`astrojit_dismiss_profile_prompt_${user?.id || 'astro'}`, '1');
                } catch {}
              }}
              className="px-2.5 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 text-xs font-semibold hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer"
            >
              {lang === 'ta' ? 'பிறகு' : 'Later'}
            </button>
          </div>
        </div>
      )}

      {/* Festival Greeting Banner (Auto-Calendar + Super Admin Scheduled) */}
      <FestivalGreetingBanner audience="astrologer" />

      {activeTab !== 'subscriptions' && (
        <SubscriptionStatusBanner onOpenPlans={() => setActiveTab('subscriptions')} />
      )}

      {hasModuleAccess && !hasModuleAccess(activeTab) ? (
        <SubscriptionGateCard moduleName={activeTab} onOpenPlans={() => setActiveTab('subscriptions')} />
      ) : (
        <>
      {/* TAB 0: Consultations & Client Appointments */}
      {activeTab === 'appointments' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Header Strip */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                {t('consultationSessionsTitle')}
              </h3>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex rounded-lg bg-slate-100 dark:bg-stone-800 p-0.5 border border-slate-200 dark:border-stone-700">
                <button
                  type="button"
                  onClick={() => setAptViewMode('list')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                    aptViewMode === 'list' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-stone-300'
                  }`}
                >
                  {lang === 'ta' ? 'பட்டியல்' : 'List View'}
                </button>
                <button
                  type="button"
                  onClick={() => setAptViewMode('calendar')}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer transition-colors ${
                    aptViewMode === 'calendar' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-stone-300'
                  }`}
                >
                  {lang === 'ta' ? 'நாட்காட்டி' : 'Calendar View'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowSelfBookForm((v) => !v)}
                className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                {showSelfBookForm
                  ? (lang === 'ta' ? 'மூடு' : 'Close Form')
                  : (lang === 'ta' ? '+ வாடிக்கையாளருக்கு நேரம் ஒதுக்கு' : '+ Schedule for Client')}
              </button>
              <span className="bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 font-bold px-3 py-1 rounded-full text-xs border border-amber-300 dark:border-amber-700/60">
                {pendingAptCount} {t('pendingResolutionBadge')}
              </span>
              <button
                onClick={loadAppointments}
                disabled={loadingAppointments}
                className="bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
              >
                {loadingAppointments ? t('refreshing') : t('refreshBtn')}
              </button>
            </div>
          </div>

          {/* Astrologer Define Available Slots (Default: 0 slots) */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  <span>{lang === 'ta' ? 'ஆலோசனை நேர இடைவெளிகளை அமைக்கவும் (Slots)' : 'Define Available Appointment Slots'}</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-stone-400">
                  {lang === 'ta'
                    ? 'இயல்பாக 0 நேரங்கள் இருக்கும்; நீங்கள் இங்கே சேர்க்கும் நேரங்கள் மட்டுமே வாடிக்கையாளருக்குத் தெரியும்.'
                    : 'Default is 0 slots. Only slots you define here are shown to clients for booking.'}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <input
                  type="date"
                  min={getTodayIsoLocal()}
                  value={slotManageDate}
                  onChange={(e) => setSlotManageDate(e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                />
                <input
                  type="time"
                  value={newSlotTime}
                  onChange={(e) => setNewSlotTime(e.target.value)}
                  className="bg-slate-50 dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-lg px-2.5 py-1.5 text-xs font-bold"
                />
                <button
                  type="button"
                  disabled={savingSlots}
                  onClick={handleAddSlotForDate}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                >
                  {lang === 'ta' ? '+ நேரம் சேர்' : '+ Add Slot'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              {(slotsByDate[slotManageDate] || []).length === 0 ? (
                <span className="text-slate-400 italic">
                  {lang === 'ta'
                    ? `${formatDobDDMMYYYY(slotManageDate)} தேதிக்கு இன்னும் நேரங்கள் அமைக்கப்படவில்லை (0 slots).`
                    : `No slots defined for ${formatDobDDMMYYYY(slotManageDate)} yet (0 slots).`}
                </span>
              ) : (
                (slotsByDate[slotManageDate] || []).map((sl) => (
                  <span key={sl} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-950 dark:text-amber-200 font-bold border border-amber-300 dark:border-amber-700/60">
                    <span>⏰ {sl}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlotForDate(sl)}
                      className="text-rose-700 dark:text-rose-300 hover:text-rose-900 font-black cursor-pointer"
                      title="Remove slot"
                    >
                      ✕
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Astrologer Self-Booking Form (Search Client & Schedule) */}
          {showSelfBookForm && (
            <form onSubmit={handleSelfBookSubmit} className="bg-amber-50/50 dark:bg-[#1E1815] border border-amber-300 dark:border-amber-700/60 rounded-2xl p-4 sm:p-5 space-y-3 text-xs shadow-xs">
              <h4 className="font-bold text-amber-950 dark:text-amber-200 text-sm">
                {lang === 'ta' ? 'வாடிக்கையாளரைத் தேடி ஆலோசனை நேரம் அமைக்கவும்' : 'Schedule Appointment for a Client'}
              </h4>
              <div className="relative">
                <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1">
                  {lang === 'ta' ? 'வாடிக்கையாளர் பெயர் / மொபைல் / ID தேடுக *' : 'Search Client by Name, Mobile, or Client ID *'}
                </label>
                <input
                  type="text"
                  value={selfBookClientQuery}
                  onChange={(e) => handleSelfBookClientSearch(e.target.value)}
                  placeholder={lang === 'ta' ? 'Client ID (CLI-...), பெயர் அல்லது மொபைல் எண்...' : 'Type Client ID (CLI-...), name or mobile...'}
                  className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 font-medium"
                />
                {selfBookClientResults.length > 0 && !selfBookSelectedClient && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-48 overflow-y-auto bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-700 rounded-xl shadow-lg divide-y divide-slate-100 dark:divide-stone-800">
                    {selfBookClientResults.map((c) => (
                      <button
                        type="button"
                        key={c.id || c.clientCode}
                        onClick={() => {
                          setSelfBookSelectedClient(c);
                          setSelfBookClientQuery(`${c.name} (${c.mobile || c.clientCode || ''})`);
                          setSelfBookClientResults([]);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-amber-50 dark:hover:bg-stone-800 flex justify-between items-center cursor-pointer"
                      >
                        <span className="font-bold text-slate-900 dark:text-stone-100">{c.name}</span>
                        <span className="text-[11px] text-slate-500">{c.mobile || c.clientCode} • {formatDobDDMMYYYY(c.dob)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {selfBookSelectedClient && (
                <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-semibold">
                  <span>✓ {selfBookSelectedClient.name} ({selfBookSelectedClient.mobile || selfBookSelectedClient.clientCode})</span>
                  <button
                    type="button"
                    onClick={() => { setSelfBookSelectedClient(null); setSelfBookClientQuery(''); }}
                    className="text-rose-700 font-bold cursor-pointer"
                  >
                    {lang === 'ta' ? 'மாற்று' : 'Change'}
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1">{lang === 'ta' ? 'தேதி' : 'Date'}</label>
                  <input
                    type="date"
                    min={getTodayIsoLocal()}
                    required
                    value={selfBookForm.date}
                    onChange={(e) => setSelfBookForm({ ...selfBookForm, date: e.target.value })}
                    className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1">{lang === 'ta' ? 'நேரம்' : 'Time'}</label>
                  <input
                    type="time"
                    required
                    value={selfBookForm.slotTime}
                    onChange={(e) => setSelfBookForm({ ...selfBookForm, slotTime: e.target.value })}
                    className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1">{lang === 'ta' ? 'வகை' : 'Mode'}</label>
                  <select
                    value={selfBookForm.appointmentType}
                    onChange={(e) => setSelfBookForm({ ...selfBookForm, appointmentType: e.target.value })}
                    className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 font-bold"
                  >
                    <option value="online">{lang === 'ta' ? 'வீடியோ' : 'Online Video'}</option>
                    <option value="offline">{lang === 'ta' ? 'நேரடி' : 'Offline Chamber'}</option>
                    <option value="chat">{lang === 'ta' ? 'சாட்' : 'Live Chat'}</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1">{lang === 'ta' ? 'தலைப்பு' : 'Query Area'}</label>
                  <input
                    type="text"
                    value={selfBookForm.queryArea}
                    onChange={(e) => setSelfBookForm({ ...selfBookForm, queryArea: e.target.value })}
                    className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 font-medium"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1">{lang === 'ta' ? 'குறிப்பு / கேள்வி' : 'Consultation Topic / Notes'}</label>
                <input
                  type="text"
                  value={selfBookForm.clientQuery}
                  onChange={(e) => setSelfBookForm({ ...selfBookForm, clientQuery: e.target.value })}
                  placeholder={lang === 'ta' ? 'ஆலோசனை விவரம்...' : 'Topic or note for this appointment...'}
                  className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2"
                />
              </div>
              <button
                type="submit"
                disabled={submittingSelfBook}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {submittingSelfBook ? (lang === 'ta' ? 'சேமிக்கிறது...' : 'Scheduling...') : (lang === 'ta' ? 'நேரத்தை உறுதிப்படுத்து' : 'Confirm & Schedule Appointment')}
              </button>
            </form>
          )}

          {resolutionSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700/60 rounded-xl text-emerald-900 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{resolutionSuccessMsg}</span>
            </div>
          )}

          {/* Calendar View */}
          {aptViewMode === 'calendar' && (() => {
            const y = calendarMonth.getFullYear();
            const m = calendarMonth.getMonth();
            const firstDow = new Date(y, m, 1).getDay();
            const daysInMonth = new Date(y, m + 1, 0).getDate();
            const cells = [];
            for (let i = 0; i < firstDow; i++) cells.push(null);
            for (let d = 1; d <= daysInMonth; d++) {
              const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
              cells.push({ d, iso, items: appointments.filter((a) => a.date === iso) });
            }
            const monthLabel = calendarMonth.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', { month: 'long', year: 'numeric' });
            return (
              <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(y, m - 1, 1))}
                    className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 text-xs font-bold cursor-pointer"
                  >
                    ← {lang === 'ta' ? 'முந்தைய' : 'Prev'}
                  </button>
                  <h4 className="font-black text-sm text-slate-900 dark:text-stone-100">{monthLabel}</h4>
                  <button
                    type="button"
                    onClick={() => setCalendarMonth(new Date(y, m + 1, 1))}
                    className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'ta' ? 'அடுத்த' : 'Next'} →
                  </button>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => <div key={wd} className="py-1">{wd}</div>)}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {cells.map((cell, idx) =>
                    !cell ? (
                      <div key={`empty-${idx}`} className="h-14 rounded-lg bg-slate-50/40 dark:bg-stone-900/30" />
                    ) : (
                      <button
                        type="button"
                        key={cell.iso}
                        onClick={() => setSelectedCalDate(cell.iso)}
                        className={`h-14 rounded-lg border p-1 flex flex-col justify-between text-left cursor-pointer transition-all ${
                          selectedCalDate === cell.iso
                            ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40'
                            : 'border-slate-200 dark:border-stone-700 hover:bg-amber-50/60 dark:hover:bg-stone-800'
                        }`}
                      >
                        <span className="text-[11px] font-bold text-slate-800 dark:text-stone-200">{cell.d}</span>
                        {cell.items.length > 0 && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500 text-white self-end">
                            {cell.items.length}
                          </span>
                        )}
                      </button>
                    ),
                  )}
                </div>
              </div>
            );
          })()}

          {/* Section: Pending / Upcoming Consultations */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2.5">
              <Clock className="w-4 h-4 text-amber-600" />
              {aptViewMode === 'calendar'
                ? `${lang === 'ta' ? 'தேர்ந்தெடுக்கப்பட்ட தேதி:' : 'Appointments on'} ${formatDobDDMMYYYY(selectedCalDate)} (${appointments.filter((a) => a.status !== 'Completed' && a.date === selectedCalDate).length})`
                : `${t('scheduledUpcomingTitle')} (${appointments.filter((a) => a.status !== 'Completed').length})`}
            </h4>

            {appointments.filter((a) => a.status !== 'Completed' && (aptViewMode !== 'calendar' || a.date === selectedCalDate)).length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-dashed border-slate-200 dark:border-stone-700">
                {t('noPendingConsultations')}
              </div>
            ) : (
              <div className="space-y-4">
                {appointments
                  .filter((a) => a.status !== 'Completed' && (aptViewMode !== 'calendar' || a.date === selectedCalDate))
                  .map((apt) => (
                    <div
                      key={apt.id}
                      className="border border-amber-200 dark:border-amber-800/50 bg-amber-50/20 dark:bg-amber-950/30 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900 dark:text-stone-100">{apt.clientName}</span>
                            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">({apt.clientMobile})</span>
                            <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] border ${
                              apt.status === 'Confirmed'
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : apt.status === 'Declined'
                                ? 'bg-rose-100 text-rose-900 border-rose-300'
                                : apt.status === 'Client Accepted Reschedule'
                                ? 'bg-teal-100 text-teal-900 border-teal-300'
                                : 'bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700/60'
                            }`}>
                              ● {apt.status}
                            </span>
                            <span className="bg-indigo-50 dark:bg-indigo-950/35 text-indigo-700 dark:text-indigo-400 font-bold px-2 py-0.5 rounded-full text-[10px] border border-indigo-200 dark:border-indigo-800/50 uppercase">
                              {apt.appointmentType === 'offline'
                                ? `🏛️ ${t('offline')}`
                                : apt.appointmentType === 'chat'
                                ? `💬 Live Chat`
                                : `📹 ${t('online')}`}
                            </span>
                          </div>
                          <span className="text-[11px] font-semibold text-slate-600 dark:text-stone-400 mt-0.5 block">
                            {t('topicAreaLabel')} <strong className="text-slate-800 dark:text-stone-200">{apt.queryArea || apt.consultationTopic}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-stone-300 bg-white dark:bg-[#1E1815] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 shrink-0">
                          <span>📅 {formatDobDDMMYYYY(apt.date)}</span>
                          <span>•</span>
                          <span className="text-amber-700 dark:text-amber-400">⏰ {apt.slotTime}</span>
                        </div>
                      </div>

                      {apt.status === 'Reschedule Proposed' && (
                        <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/50 rounded-xl text-xs text-indigo-900 dark:text-indigo-200 font-semibold">
                          {lang === 'ta'
                            ? `நீங்கள் பரிந்துரைத்த புதிய நேரம்: ${formatDobDDMMYYYY(apt.proposedDate)} • ${apt.proposedSlotTime} (வாடிக்கையாளர் ஒப்புதலுக்காக காத்திருக்கிறது)`
                            : `Proposed New Time: ${formatDobDDMMYYYY(apt.proposedDate)} • ${apt.proposedSlotTime} (Waiting for client acceptance)`}
                        </div>
                      )}

                      {apt.status === 'Client Accepted Reschedule' && (
                        <div className="p-2.5 bg-teal-50 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-700/60 rounded-xl text-xs text-teal-900 dark:text-teal-200 font-bold">
                          {lang === 'ta'
                            ? 'வாடிக்கையாளர் புதிய நேரத்தை ஏற்றுக்கொண்டார்! உறுதிப்படுத்த "Confirm Slot" அழுத்தவும்.'
                            : 'Client accepted your proposed time! Click "Confirm Slot" to finalize.'}
                        </div>
                      )}

                      {/* Client's Query to Ask (Highlighted for Astrologer) */}
                      <div className="p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/90 dark:border-amber-800/50 rounded-xl text-xs space-y-1">
                        <span className="font-bold text-amber-950 dark:text-amber-200 text-[11px] flex items-center gap-1.5">
                          <User className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                          {t('clientSubmittedQueryLabel')}
                        </span>
                        <p className="text-slate-800 dark:text-stone-200 italic pl-5 leading-relaxed font-medium">
                          "{apt.clientQuery || apt.consultationTopic || 'General horoscope review.'}"
                        </p>
                      </div>

                      {/* Inline Propose New Time Form */}
                      {rescheduleTargetId === apt.id && (
                        <div className="p-3 bg-white dark:bg-stone-900 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-2 text-xs">
                          <div className="font-bold text-indigo-900 dark:text-indigo-200">
                            {lang === 'ta' ? 'புதிய தேதி & நேரத்தைப் பரிந்துரைக்கவும்' : 'Propose New Date & Time'}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="date"
                              min={getTodayIsoLocal()}
                              value={rescheduleForm.date}
                              onChange={(e) => setRescheduleForm({ ...rescheduleForm, date: e.target.value })}
                              className="bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-600 rounded-lg px-2.5 py-1.5 font-bold"
                            />
                            <input
                              type="time"
                              value={rescheduleForm.slotTime}
                              onChange={(e) => setRescheduleForm({ ...rescheduleForm, slotTime: e.target.value })}
                              className="bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-600 rounded-lg px-2.5 py-1.5 font-bold"
                            />
                            <input
                              type="text"
                              value={rescheduleForm.note}
                              onChange={(e) => setRescheduleForm({ ...rescheduleForm, note: e.target.value })}
                              placeholder={lang === 'ta' ? 'காரணம் (விருப்பம்)...' : 'Note (optional)...'}
                              className="bg-slate-50 dark:bg-stone-800 border border-slate-300 dark:border-stone-600 rounded-lg px-2.5 py-1.5"
                            />
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleAstroRespondAppointment(apt.id, 'propose_time', {
                                newDate: rescheduleForm.date,
                                newSlotTime: formatTime24To12(rescheduleForm.slotTime),
                                note: rescheduleForm.note,
                              })}
                              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                            >
                              {lang === 'ta' ? 'வாடிக்கையாளருக்கு அனுப்பு' : 'Send Proposed Time'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setRescheduleTargetId(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-stone-700 font-bold cursor-pointer"
                            >
                              {lang === 'ta' ? 'ரத்து' : 'Cancel'}
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Offline address if applicable */}
                      {apt.appointmentType === 'offline' && apt.officeAddress && (
                        <div className="p-2.5 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-xl flex items-start gap-2 text-xs text-slate-600 dark:text-stone-400">
                          <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>{t('officeVenueLabel')} <strong>{apt.officeAddress}</strong></span>
                        </div>
                      )}

                      {/* Action Bar */}
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-1 border-t border-amber-100 dark:border-amber-900/40">
                        <span className="text-[11px] text-slate-400 font-mono">
                          {t('idLabel')} {apt.id} • {t('bookedLabel')} {new Date(apt.createdAt).toLocaleDateString()}
                        </span>

                        <div className="flex items-center gap-2 flex-wrap">
                          {(apt.status === 'Pending' || apt.status === 'Client Accepted Reschedule') && (
                            <button
                              type="button"
                              onClick={() => handleAstroRespondAppointment(apt.id, 'accept')}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                            >
                              ✓ {apt.status === 'Client Accepted Reschedule'
                                ? (lang === 'ta' ? 'நேரத்தை உறுதிப்படுத்து' : 'Confirm Slot')
                                : (lang === 'ta' ? 'ஏற்று உறுதிப்படுத்து' : 'Accept & Confirm')}
                            </button>
                          )}
                          {apt.status !== 'Declined' && (
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTargetId(apt.id);
                                setRescheduleForm({ date: apt.date || getTodayIsoLocal(), slotTime: '10:00', note: '' });
                              }}
                              className="bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                            >
                              ⏰ {lang === 'ta' ? 'நேரம் மாற்று' : 'Change Time'}
                            </button>
                          )}
                          {apt.status !== 'Declined' && (
                            <button
                              type="button"
                              onClick={() => handleAstroRespondAppointment(apt.id, 'decline')}
                              className="bg-rose-100 hover:bg-rose-200 text-rose-900 font-bold px-3 py-1.5 rounded-xl text-xs cursor-pointer"
                            >
                              ✕ {lang === 'ta' ? 'நிராகரி' : 'Decline'}
                            </button>
                          )}
                          {apt.status === 'Confirmed' && (apt.appointmentType === 'online' || apt.appointmentType === 'chat') && (
                            <button
                              type="button"
                              onClick={() => setActiveConsultationRoom(apt)}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 cursor-pointer"
                            >
                              {apt.appointmentType === 'chat' ? (
                                <>
                                  <MessageSquare className="w-3.5 h-3.5" /> {lang === 'ta' ? 'உரையாடலைத் தொடங்கு' : 'Start Chat'}
                                </>
                              ) : (
                                <>
                                  <Video className="w-3.5 h-3.5" /> {t('startVideoBtn')}
                                </>
                              )}
                            </button>
                          )}
                          {apt.status === 'Confirmed' && (
                            <button
                              onClick={() => handleOpenResolutionModal(apt)}
                              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer flex items-center gap-1.5"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{t('enterResolutionBtn')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          {/* Section: Completed Consultation Records */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
            <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {t('completedConsultationsTitle')} ({appointments.filter((a) => a.status === 'Completed').length})
            </h4>

            {appointments.filter((a) => a.status === 'Completed').length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-dashed border-slate-200 dark:border-stone-700">
                {t('noCompletedConsultations')}
              </div>
            ) : (
              <div className="space-y-4">
                {appointments
                  .filter((a) => a.status === 'Completed')
                  .map((apt) => (
                    <div
                      key={apt.id}
                      className="border border-slate-200 dark:border-stone-700 bg-slate-50/50 dark:bg-stone-900/70 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm text-slate-900 dark:text-stone-100">{apt.clientName}</span>
                            <span className="font-mono text-xs font-bold text-amber-800 dark:text-amber-300">({apt.clientMobile})</span>
                            <span className="bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-300 dark:border-emerald-700/60 flex items-center gap-1">
                              <CheckCircle2 className="w-2.5 h-2.5" /> {t('completedBadge')}
                            </span>
                            <span className="bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 font-semibold px-2 py-0.5 rounded-full text-[10px] border border-slate-200 dark:border-stone-700 uppercase">
                              {apt.appointmentType}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5 block">
                            {t('conductedLabel')} <strong>{apt.date} ({apt.slotTime})</strong> • {t('topicAreaLabel')} <strong>{apt.queryArea || apt.consultationTopic}</strong>
                          </span>
                        </div>

                        <button
                          onClick={() => handleOpenResolutionModal(apt)}
                          className="bg-indigo-50 dark:bg-indigo-950/35 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/50 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer"
                        >
                          {t('viewEditResolutionBtn')}
                        </button>
                      </div>

                      {/* Client Query Asked */}
                      <div className="p-3 bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl text-xs space-y-0.5">
                        <span className="font-bold text-slate-800 dark:text-stone-200 text-[11px] block">{t('clientSubmittedQueryLabel')}</span>
                        <p className="text-slate-700 dark:text-stone-300 italic">"{apt.clientQuery || apt.consultationTopic}"</p>
                      </div>

                      {/* Astrologer's Answer */}
                      <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/50 rounded-xl text-xs space-y-1">
                        <span className="font-bold text-indigo-950 dark:text-indigo-200 text-[11px] block">{t('deliveredResolutionLabel')}</span>
                        <p className="text-slate-800 dark:text-stone-200 whitespace-pre-line leading-relaxed font-medium">{apt.astrologerAnswer}</p>
                      </div>

                      {/* Prescribed Remedies */}
                      {apt.prescribedRemedies && (
                        <div className="p-3 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-xl text-xs space-y-1">
                          <span className="font-bold text-amber-950 dark:text-amber-200 text-[11px] block">{t('prescribedRemediesLabel')}</span>
                          <p className="text-amber-950 dark:text-amber-200 whitespace-pre-line leading-relaxed">{apt.prescribedRemedies}</p>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RESOLUTION MODAL FOR ASTROLOGER */}
      {selectedAptForResolution && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl my-6 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-stone-800">
              <div>
                <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-400 uppercase tracking-wider block">
                  {t('consultationResolutionWorkspace')}
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100">
                  {selectedAptForResolution.clientName} ({selectedAptForResolution.clientMobile})
                </h3>
              </div>
              <button
                onClick={() => setSelectedAptForResolution(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 text-lg font-bold px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Client Query Highlight Box */}
            <div className="mt-3 p-3.5 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl text-xs space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                  {t('clientSubmittedQueryLabel')}
                </span>
                <span className="text-[10px] text-amber-800 dark:text-amber-300 font-bold">
                  {selectedAptForResolution.queryArea || selectedAptForResolution.consultationTopic}
                </span>
              </div>
              <p className="text-slate-800 dark:text-stone-200 italic pl-4 leading-relaxed font-medium">
                "{selectedAptForResolution.clientQuery || selectedAptForResolution.consultationTopic || 'General horoscope consultation.'}"
              </p>
            </div>

            {/* Resolution Form */}
            <form onSubmit={handleSubmitResolution} className="space-y-3.5 mt-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                  {t('astrologerAnswerHeading')}
                </label>
                <textarea
                  rows={4}
                  required
                  value={resolutionForm.astrologerAnswer}
                  onChange={(e) => setResolutionForm({ ...resolutionForm, astrologerAnswer: e.target.value })}
                  placeholder={t('astrologerAnswerPlaceholder')}
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 leading-relaxed font-medium"
                />
              </div>

              <div>
                <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                  {t('prescribedRemediesHeading')}
                </label>
                <textarea
                  rows={3}
                  required
                  value={resolutionForm.prescribedRemedies}
                  onChange={(e) => setResolutionForm({ ...resolutionForm, prescribedRemedies: e.target.value })}
                  placeholder={t('prescribedRemediesPlaceholder')}
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 dark:text-stone-300 block mb-1 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" />
                  {t('privateAstrologerNotesHeading')}
                </label>
                <textarea
                  rows={2}
                  value={resolutionForm.privateNotes}
                  onChange={(e) => setResolutionForm({ ...resolutionForm, privateNotes: e.target.value })}
                  placeholder={t('privateAstrologerNotesPlaceholder')}
                  className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>

              <div className="p-2.5 bg-slate-100 dark:bg-stone-800/80 rounded-xl text-[11px] text-slate-600 dark:text-stone-400 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  {t('resolutionConfidentialNotice')}{' '}
                  <strong className="text-slate-900 dark:text-stone-100">{selectedAptForResolution.clientName}</strong>.
                </span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
                <button
                  type="button"
                  onClick={() => setSelectedAptForResolution(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700 transition-colors font-semibold cursor-pointer"
                >
                  {t('cancelBtn')}
                </button>
                <button
                  type="submit"
                  disabled={submittingResolution || !resolutionForm.astrologerAnswer.trim()}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold transition-all shadow-md cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                >
                  {submittingResolution ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  {t('deliverResolutionBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB: Unified Horoscope Hub (Intake + Previous Clients Search + Full Horoscope View) */}
      {(activeTab === 'horoscope' || activeTab === 'thirukanitha') && (
        <HoroscopeHub
          hideClientLookup={false}
          onClientSaved={loadReferredClients}
        />
      )}

      {/* TAB: Medical Astrology (Ayur Jyotish) */}
      {activeTab === 'medical' && (
        <div className="space-y-4 sm:space-y-6">
          <BirthDetailsIntakeCard
            module="medical"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />
          <MedicalAstrologyView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
          />
        </div>
      )}

      {/* TAB: Career Guidance (D10 Dasamsa & Professional Dossier) */}
      {activeTab === 'career' && (
        <div className="space-y-4 sm:space-y-6">
          <BirthDetailsIntakeCard
            module="career"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />
          <CareerGuidanceView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
          />
        </div>
      )}

      {/* TAB: Business Guidance (7H/11H/D10 Entrepreneurship Dossier) */}
      {activeTab === 'business' && (
        <div className="space-y-4 sm:space-y-6">
          <BirthDetailsIntakeCard
            module="business"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />
          <BusinessGuidanceView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
          />
        </div>
      )}

      {/* TAB: Finance & Investment Guidance (D2 Hora, Share Market, Mutual Funds & Timing) */}
      {activeTab === 'finance' && (
        <div className="space-y-4 sm:space-y-6">
          <BirthDetailsIntakeCard
            module="finance"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />
          <FinanceGuidanceView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
          />
        </div>
      )}

      {/* TAB: Education Guidance (D24 Siddhamsa Vidya Dossier) */}
      {activeTab === 'education' && (
        <div className="space-y-4 sm:space-y-6">
          <BirthDetailsIntakeCard
            module="education"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />
          <EducationGuidanceView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
          />
        </div>
      )}

      {/* TAB: Marriage Guidance (Vivaha & D9 Navamsa Dossier) */}
      {activeTab === 'marriage-guidance' && (
        <div className="space-y-4 sm:space-y-6">
          <BirthDetailsIntakeCard
            module="marriage-guidance"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />
          <MarriageGuidanceView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
          />
        </div>
      )}

      {/* TAB: Vastu Shastram */}
      {activeTab === 'vastu' && (
        <div className="space-y-4 sm:space-y-6">
          <VastuShastramView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
            onNavigate={setActiveTab}
          />
        </div>
      )}

      {/* TAB: Mana Adi Shastram (Manaiyadi & Aayadi Ganitham) */}
      {activeTab === 'manaiyadi' && (
        <div className="space-y-4 sm:space-y-6">
          <ManaiyadiShastramView
            horoscope={calculatedHoroscope}
            birthData={activeBirthData}
            lang={lang}
            onNavigate={setActiveTab}
          />
        </div>
      )}

      {/* 1-Pager Letterhead Preview (Accessed from Profile & 1-Pager Tab) */}
      {(activeTab === 'horoscope_pagers' || activeTab === 'pager') && (
        <HoroscopePagerView
          initialBirthData={activeBirthData}
          onClose={() => setActiveTab('profile')}
        />
      )}

      {/* TAB 1: Client Horoscope History */}
      {activeTab === 'search' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Unified Birth Details Intake Form with Autocomplete Client Lookup */}
          <BirthDetailsIntakeCard
            module="search"
            onCalculate={() => refreshCalculations()}
            onClientSaved={loadReferredClients}
          />

          {/* Active Client Details & Kundli Snapshot */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-100 dark:border-stone-800">
              <div>
                <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm flex items-center gap-2">
                  <User className="w-4 h-4 text-indigo-600" />
                  <span>{lang === 'ta' ? 'வாடிக்கையாளர் ஜாதக வரலாறு & விபரங்கள்' : 'Client Horoscope History & Profile Summary'}</span>
                </h4>
              </div>
            </div>

            {/* Profile Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Full Name</span>
                <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{activeBirthData?.name || clientProfile?.name || '—'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Mobile</span>
                <span className="font-bold text-slate-900 dark:text-stone-100 font-mono">{activeBirthData?.mobile || clientProfile?.mobile || selectedClientMobile || '—'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Gender</span>
                <span className="font-bold text-slate-900 dark:text-stone-100 capitalize">{activeBirthData?.gender || clientProfile?.gender || 'male'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Date of Birth & Time</span>
                <span className="font-bold text-slate-900 dark:text-stone-100">{activeBirthData?.dob ? `${formatDobDDMMYYYY(activeBirthData.dob)} (${activeBirthData.dobTime12 || activeBirthData.dobTime})` : '—'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Place of Birth</span>
                <span className="font-bold text-slate-900 dark:text-stone-100">{activeBirthData?.placeName || activeBirthData?.city || clientProfile?.dobPlace || '—'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">{lang === 'ta' ? 'நட்சத்திரம் / ராசி' : 'Nakshatra / Moon Sign'}</span>
                <span className="font-bold text-slate-900 dark:text-stone-100">
                  {(() => {
                    const nak = lang === 'ta'
                      ? (calculatedHoroscope?.summary?.nakshatraTa || (typeof calculatedHoroscope?.summary?.moonNak === 'number' && NAKSHATRAS[calculatedHoroscope.summary.moonNak]?.ta) || clientProfile?.nakshatra)
                      : (calculatedHoroscope?.summary?.nakshatraEn || calculatedHoroscope?.summary?.nakshatra || (typeof calculatedHoroscope?.summary?.moonNak === 'number' && NAKSHATRAS[calculatedHoroscope.summary.moonNak]?.en) || clientProfile?.nakshatra);

                    const pada = calculatedHoroscope?.summary?.moonPada ? (lang === 'ta' ? ` (${calculatedHoroscope.summary.moonPada} பாதம்)` : ` (Pada ${calculatedHoroscope.summary.moonPada})`) : '';

                    const rasi = lang === 'ta'
                      ? (calculatedHoroscope?.summary?.moonSignTa || calculatedHoroscope?.summary?.rasiTa || (typeof calculatedHoroscope?.summary?.moonRasi === 'number' && RASHIS[calculatedHoroscope.summary.moonRasi]?.ta) || clientProfile?.rasi)
                      : (calculatedHoroscope?.summary?.moonSignEn || calculatedHoroscope?.summary?.moonSign || calculatedHoroscope?.summary?.rasiEn || (typeof calculatedHoroscope?.summary?.moonRasi === 'number' && RASHIS[calculatedHoroscope.summary.moonRasi]?.en) || clientProfile?.rasi);

                    return `${nak ? `${nak}${pada}` : '—'} / ${rasi || '—'}`;
                  })()}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">{lang === 'ta' ? 'லக்னம்' : 'Lagna (Ascendant)'}</span>
                <span className="font-bold text-indigo-700 dark:text-indigo-400">
                  {lang === 'ta'
                    ? (calculatedHoroscope?.summary?.lagnaTa || (typeof calculatedHoroscope?.summary?.lagnaRasi === 'number' && RASHIS[calculatedHoroscope.summary.lagnaRasi]?.ta) || '—')
                    : (calculatedHoroscope?.summary?.lagnaEn || calculatedHoroscope?.summary?.lagna || (typeof calculatedHoroscope?.summary?.lagnaRasi === 'number' && RASHIS[calculatedHoroscope.summary.lagnaRasi]?.en) || '—')}
                  {calculatedHoroscope?.summary?.lagnaDegInSign ? ` (${calculatedHoroscope.summary.lagnaDegInSign})` : ''}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Current Dasha Balance</span>
                <span className="font-bold text-amber-800 dark:text-amber-300">
                  {typeof calculatedHoroscope?.summary?.dashaBalance === 'object'
                    ? (calculatedHoroscope.summary.dashaBalance.textTa || calculatedHoroscope.summary.dashaBalance.textEn || `${calculatedHoroscope.summary.dashaBalance.lord} (${calculatedHoroscope.summary.dashaBalance.years}y)`)
                    : (calculatedHoroscope?.summary?.dashaBalance || '—')}
                </span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Parents</span>
                <span className="font-bold text-slate-900 dark:text-stone-100">
                  {activeBirthData?.father || '—'} / {activeBirthData?.mother || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* Client Scheduled Appointments & Consultation Note/Remedy Entry */}
          {(() => {
            const activeClientMob = clean10DigitMobile(activeBirthData?.mobile || clientProfile?.mobile || selectedClientMobile || '');
            const activeClientId = activeBirthData?.selectedClient?.id || clientProfile?.id || '';
            const clientApts = (appointments || []).filter(
              (a) =>
                (activeClientId && a.clientId === activeClientId) ||
                (activeClientMob && a.clientMobile && clean10DigitMobile(a.clientMobile) === activeClientMob),
            );
            if (!activeClientId && !activeClientMob) return null;
            return (
              <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-5 shadow-xs space-y-4">
                <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
                  <Calendar className="w-4 h-4 text-amber-600" />
                  <span>{lang === 'ta' ? 'இந்த வாடிக்கையாளரின் ஆலோசனை முன்பதிவுகள்' : 'Scheduled Appointments for this Client'}</span>
                  <span className="text-xs font-mono text-slate-500">({clientApts.length})</span>
                </h4>

                {clientApts.length === 0 ? (
                  <div className="text-center py-5 text-slate-400 text-xs bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-dashed border-slate-200 dark:border-stone-700">
                    {lang === 'ta' ? 'இந்த வாடிக்கையாளருக்கு ஆலோசனை முன்பதிவுகள் இல்லை.' : 'No scheduled appointments found for this client.'}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {clientApts.map((apt) => (
                      <div key={apt.id} className="p-4 rounded-xl border border-amber-200 dark:border-amber-800/50 bg-amber-50/25 dark:bg-amber-950/20 space-y-3 text-xs">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-stone-100">📅 {formatDobDDMMYYYY(apt.date)} • ⏰ {apt.slotTime}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              apt.status === 'Confirmed'
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : apt.status === 'Completed'
                                ? 'bg-indigo-100 text-indigo-900 border-indigo-300'
                                : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}>
                              ● {apt.status}
                            </span>
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                              {apt.appointmentType || 'online'}
                            </span>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400">ID: {apt.id}</span>
                        </div>

                        <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/40">
                          <strong className="text-amber-950 dark:text-amber-200">{lang === 'ta' ? 'வாடிக்கையாளர் கேள்வி:' : 'Client Query:'}</strong>{' '}
                          <span className="italic text-slate-800 dark:text-stone-200">"{apt.clientQuery || apt.queryArea || apt.consultationTopic || 'General Consultation'}"</span>
                        </div>

                        {(apt.astrologerAnswer || apt.prescribedRemedies) && (
                          <div className="p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-800/40 space-y-1">
                            {apt.astrologerAnswer && (
                              <div>
                                <strong className="text-emerald-900 dark:text-emerald-300">{lang === 'ta' ? 'ஆலோசனை குறிப்பு:' : 'Saved Consultation Note:'}</strong>{' '}
                                <span className="text-slate-800 dark:text-stone-200">{apt.astrologerAnswer}</span>
                              </div>
                            )}
                            {apt.prescribedRemedies && (
                              <div>
                                <strong className="text-amber-900 dark:text-amber-300">{lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட பரிகாரம்:' : 'Saved Remedies:'}</strong>{' '}
                                <span className="text-slate-800 dark:text-stone-200">{apt.prescribedRemedies}</span>
                              </div>
                            )}
                          </div>
                        )}

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const fd = new FormData(e.target);
                            const notes = String(fd.get('aptNotes') || '').trim();
                            const remediesSuggested = String(fd.get('aptRemedies') || '').trim();
                            if (!notes) return;
                            try {
                              const res = await API.saveConsultationNote({
                                appointmentId: apt.id,
                                clientId: activeClientId || apt.clientId,
                                clientMobile: apt.clientMobile || activeClientMob,
                                consultationDate: apt.date,
                                query: apt.clientQuery || apt.queryArea || apt.consultationTopic || '',
                                notes,
                                remediesSuggested,
                              });
                              setClientNotes((prev) => [res.note, ...prev]);
                              await loadAppointments();
                              alert(lang === 'ta' ? 'ஆலோசனை குறிப்பு & பரிகாரம் சேமிக்கப்பட்டது!' : 'Consultation note & remedies saved!');
                            } catch (err) {
                              alert((lang === 'ta' ? 'சேமிக்க முடியவில்லை: ' : 'Failed to save: ') + err.message);
                            }
                          }}
                          className="space-y-2 pt-2 border-t border-amber-200/70 dark:border-amber-800/40"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <textarea
                              name="aptNotes"
                              rows={2}
                              required
                              defaultValue={apt.astrologerAnswer || ''}
                              placeholder={lang === 'ta' ? 'ஆலோசனை குறிப்பை உள்ளிடவும்...' : 'Enter consultation note for this appointment...'}
                              className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl p-2 text-xs text-slate-900 dark:text-stone-100"
                            />
                            <textarea
                              name="aptRemedies"
                              rows={2}
                              defaultValue={apt.prescribedRemedies || ''}
                              placeholder={lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட பரிகாரங்கள்...' : 'Enter prescribed remedies / pariharam...'}
                              className="w-full bg-white dark:bg-stone-900 border border-slate-300 dark:border-stone-600 rounded-xl p-2 text-xs text-slate-900 dark:text-stone-100"
                            />
                          </div>
                          <button
                            type="submit"
                            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                          >
                            {lang === 'ta' ? 'குறிப்பு & பரிகாரத்தை சேமி' : 'Save Note & Remedies for Appointment'}
                          </button>
                        </form>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Consultation Notes Section */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-5 shadow-xs space-y-4">
            <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm flex items-center gap-2 flex-wrap border-b border-slate-100 dark:border-stone-800 pb-2">
              <FileText className="w-4 h-4 text-indigo-600" />
              <span>{lang === 'ta' ? 'ஆலோசனை குறிப்புகள் & பரிகாரங்கள்' : 'Consultation History & Astrologer Notes'}</span>
              {(activeBirthData?.mobile || selectedClientMobile) && (
                <span className="text-xs font-mono font-normal text-slate-500 dark:text-stone-400">({activeBirthData?.mobile || selectedClientMobile})</span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                {clientNotes.length} {lang === 'ta' ? 'குறிப்புகள்' : (clientNotes.length === 1 ? 'Note' : 'Notes')}
              </span>
            </h4>

            {/* Add note form */}
            <form onSubmit={handleAddNote} className="space-y-3 bg-slate-50 dark:bg-stone-900/70 p-4 rounded-xl border border-slate-200 dark:border-stone-700 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                    {lang === 'ta' ? 'ஆலோசனை தேதி' : 'Consultation Date'}
                  </label>
                  <input
                    type="date"
                    name="consultationDate"
                    required
                    defaultValue={new Date().toISOString().slice(0, 10)}
                    className="w-full bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                    {lang === 'ta' ? 'கேள்வி / ஆலோசனை தலைப்பு' : 'Client Query / Question'}
                  </label>
                  <input
                    type="text"
                    name="query"
                    placeholder={lang === 'ta' ? 'எ.கா. திருமணப் பொருத்தம், தொழில் மாற்றம், குடும்ப நலம்...' : 'e.g. Marriage matching, Career timing, Business, Health...'}
                    className="w-full bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 font-medium"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                  {lang === 'ta' ? 'ஆலோசனை குறிப்பு சேர்க்கவும்' : 'Add Consultation Note'}
                </label>
                <textarea
                  name="notes"
                  rows={3}
                  required
                  placeholder={lang === 'ta' ? 'வாடிக்கையாளர் கேள்விகள், கணிப்புகள், வாழ்க்கை நிகழ்வுகள், ஆலோசனைகளைப் பதிவு செய்யவும்...' : 'Record client questions, observations, life events, recommendations...'}
                  className="w-full bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 leading-relaxed font-medium"
                />
              </div>
              <div>
                <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                  {lang === 'ta' ? 'பரிந்துரைக்கப்பட்ட பரிகாரங்கள்' : 'Prescribed Remedies / Pariharam'}
                </label>
                <textarea
                  name="remediesSuggested"
                  rows={2}
                  placeholder={lang === 'ta' ? 'பூஜைகள், மந்திரங்கள், ரத்தினங்கள், கோவில் வழிபாடுகள்...' : 'Recommended pujas, mantras, gemstones, temple visits...'}
                  className="w-full bg-white dark:bg-[#1E1815] border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500 leading-relaxed"
                />
              </div>
              <button
                type="submit"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? 'ஆலோசனை குறிப்பை சேமி' : 'Save Consultation Note'}</span>
              </button>
            </form>

            {/* Notes List */}
            {clientNotes.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-xs bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-dashed border-slate-200 dark:border-stone-700">
                {lang === 'ta' ? 'இந்த வாடிக்கையாளருக்கு முந்தைய ஆலோசனை குறிப்புகள் எதுவும் இல்லை.' : 'No previous consultation notes recorded for this client.'}
              </div>
            ) : (
              <div className="space-y-3">
                {clientNotes.map((note, idx) => (
                  <div key={note.id || idx} className="p-3.5 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-200 dark:border-stone-700 text-xs space-y-1.5">
                    <div className="flex justify-between items-center text-slate-500 dark:text-stone-400 text-[10px]">
                      <span>{lang === 'ta' ? 'ஜோதிடர்:' : 'Astrologer:'} <strong>{note.astrologerName || 'Astrologer'}</strong></span>
                      <span className="font-semibold text-indigo-700 dark:text-amber-300">
                        {note.consultationDate || (note.date ? String(note.date).slice(0, 10) : 'Recent')}
                      </span>
                    </div>
                    {note.query && (
                      <div className="text-indigo-900 dark:text-indigo-300 font-semibold">
                        <strong>{lang === 'ta' ? 'கேள்வி:' : 'Query:'}</strong> {note.query}
                      </div>
                    )}
                    <p className="text-slate-800 dark:text-stone-200 leading-relaxed whitespace-pre-line font-medium">{note.notes}</p>
                    {note.remediesSuggested && (
                      <div className="pt-1.5 border-t border-slate-200 dark:border-stone-700 text-amber-900 dark:text-amber-300">
                        <strong>{lang === 'ta' ? 'பரிகாரம்:' : 'Remedies:'}</strong> {note.remediesSuggested}
                      </div>
                    )}

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Kundli Matchmaking Requests & Review Panel */}
      {activeTab === 'matchmaking' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Live Client Matchmaking (10 Poruthams & Compatibility) Analyzer */}
          {(() => {
            const hasActiveClient = Boolean(activeBirthData?.name && activeBirthData?.dob);
            const isP1Manual = person1Mode === 'manual' || !hasActiveClient;
            const p1Gender = isP1Manual ? (manualPerson1Details.gender || 'female') : (activeBirthData?.gender || 'female');
            const isP1Male = (p1Gender || 'female').toLowerCase() === 'male';

            return (
              <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/50 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-3 border-b border-rose-100 dark:border-rose-900/40">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                      <Heart className="w-5 h-5 text-rose-600 fill-rose-600/20" />
                      <span>{lang === 'ta' ? 'நேரலை திருமணப் பொருத்தம்' : 'Live Client Matchmaking'}</span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    {activeClientMatchReport && (
                      <button
                        type="button"
                        onClick={() => {
                          const p1 = isP1Manual ? manualPerson1Details : activeBirthData;
                          const p1TimeStr = isP1Manual
                            ? (manualPerson1Details?.dobTime12 || manualPerson1Details?.dobTime || `${p1TimeState.hour}:${p1TimeState.minute}:${p1TimeState.second} ${p1TimeState.period}`)
                            : (activeBirthData?.dobTime12 || activeBirthData?.dobTime || '');
                          const partnerTimeStr = partnerDetails?.dobTime12 || partnerDetails?.dobTime || `${p2TimeState.hour}:${p2TimeState.minute}:${p2TimeState.second} ${p2TimeState.period}`;
                          const girlObj = isP1Male ? partnerDetails : p1;
                          const boyObj = isP1Male ? p1 : partnerDetails;
                          const girlTime = isP1Male ? partnerTimeStr : p1TimeStr;
                          const boyTime = isP1Male ? p1TimeStr : partnerTimeStr;
                          handlePrintMatchRequest({
                            id: 'live-match',
                            clientName: activeBirthData?.name || p1?.name || 'Client',
                            clientMobile: activeBirthData?.mobile || activeBirthData?.phone || '---',
                            createdAt: new Date().toISOString(),
                            status: 'completed',
                            girl: {
                              name: girlObj?.name || 'Bride',
                              dob: girlObj?.dob || '',
                              dobTime: girlTime,
                              dobPlace: girlObj?.placeName || girlObj?.dobPlace || girlObj?.city || '',
                            },
                            boy: {
                              name: boyObj?.name || 'Groom',
                              dob: boyObj?.dob || '',
                              dobTime: boyTime,
                              dobPlace: boyObj?.placeName || boyObj?.dobPlace || boyObj?.city || '',
                            },
                            matchReport: activeClientMatchReport,
                          });
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'A4 அச்சு' : 'Print A4'}</span>
                      </button>
                    )}
                    {/* Reset Button */}
                    <button
                      type="button"
                      onClick={handleResetMatchmaking}
                      title={lang === 'ta' ? 'மீட்டமைக்கவும்' : 'Reset Form'}
                      className="p-2 border border-slate-200 dark:border-stone-700 hover:border-slate-300 text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200 bg-white dark:bg-[#1E1815] rounded-xl transition-all cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Comparison Input Grid: Bride / Female (Left / md:order-1) vs Groom / Male (Right / md:order-2) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Person 1 Card (Female/Bride on Left, Male/Groom on Right) */}
                  <div className={`p-4 rounded-xl border space-y-2.5 ${
                    !isP1Male
                      ? 'md:order-1 bg-rose-50/40 border-rose-200'
                      : 'md:order-2 bg-indigo-50/40 border-indigo-200'
                  }`}>
                    <div className={`flex flex-wrap justify-between items-center gap-2 pb-2 border-b ${
                      !isP1Male ? 'border-rose-100 dark:border-rose-900/40' : 'border-indigo-100 dark:border-indigo-900/40'
                    }`}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 ${
                          !isP1Male ? 'text-rose-900 dark:text-rose-300' : 'text-indigo-900 dark:text-indigo-300'
                        }`}>
                          <User className={`w-3.5 h-3.5 ${!isP1Male ? 'text-rose-600' : 'text-indigo-600'}`} />
                          {!isP1Male
                            ? (lang === 'ta' ? (!isP1Manual ? 'மணமகள் (வாடிக்கையாளர்)' : 'மணமகள்') : (!isP1Manual ? 'Bride (Active Client)' : 'Bride'))
                            : (lang === 'ta' ? (!isP1Manual ? 'மணமகன் (வாடிக்கையாளர்)' : 'மணமகன்') : (!isP1Manual ? 'Groom (Active Client)' : 'Groom'))}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          !isP1Male ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300' : 'bg-indigo-100 dark:bg-indigo-900/45 text-indigo-800 dark:text-indigo-300'
                        }`}>
                          {!isP1Male ? 'female' : 'male'}
                        </span>
                      </div>
                    </div>

                    {/* Quick Search Saved Client for Side 1 (Always visible in both Client & Manual modes) */}
                    {(referredData?.clients?.length || 0) > 0 && (
                      <div className="relative" ref={p1ClientBoxRef}>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={p1ClientQuery}
                            onChange={(e) => { setP1ClientQuery(e.target.value); setShowP1ClientDropdown(true); }}
                            onFocus={() => setShowP1ClientDropdown(true)}
                            placeholder={
                              !isP1Male
                                ? (lang === 'ta' ? '🔍 சேமித்த மணமகள் விவரத்தைத் தேடு (பெயர் / மொபைல்)...' : '🔍 Search saved Bride client (name / mobile)...')
                                : (lang === 'ta' ? '🔍 சேமித்த மணமகன் விவரத்தைத் தேடு (பெயர் / மொபைல்)...' : '🔍 Search saved Groom client (name / mobile)...')
                            }
                            className={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 text-[11px] font-medium focus:outline-none ${
                              !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                            }`}
                          />
                          {p1ClientQuery && (
                            <button
                              type="button"
                              onClick={() => { setP1ClientQuery(''); setShowP1ClientDropdown(false); }}
                              className="px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        {showP1ClientDropdown && (
                          <div className={`absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800 ${
                            !isP1Male ? 'border-rose-200 dark:border-rose-800/50' : 'border-indigo-200 dark:border-indigo-800/50'
                          }`}>
                            {(() => {
                              const expectedGender = isP1Male ? 'male' : 'female';
                              const list = getFilteredClientsForSide(p1ClientQuery, expectedGender);
                              if (list.length === 0) {
                                return (
                                  <div className="px-3 py-2 text-[11px] text-slate-400 text-center">
                                    {!isP1Male
                                      ? (lang === 'ta' ? 'மணமகள் (பெண்) வாடிக்கையாளர் இல்லை' : 'No saved Bride (female) client found')
                                      : (lang === 'ta' ? 'மணமகன் (ஆண்) வாடிக்கையாளர் இல்லை' : 'No saved Groom (male) client found')}
                                  </div>
                                );
                              }
                              return list.map((cl) => (
                                <button
                                  key={cl.id}
                                  type="button"
                                  onMouseDown={(e) => { e.preventDefault(); applySavedClientToSide(cl, 'p1', expectedGender); }}
                                  onClick={() => applySavedClientToSide(cl, 'p1', expectedGender)}
                                  className={`w-full text-left px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 cursor-pointer ${
                                    !isP1Male ? 'hover:bg-rose-50 dark:hover:bg-stone-800' : 'hover:bg-indigo-50 dark:hover:bg-stone-800'
                                  }`}
                                >
                                  <span className="font-bold text-slate-900 dark:text-stone-100 truncate">
                                    {cl.name} {cl.mobile ? `(${cl.mobile})` : ''}
                                  </span>
                                  <span className="text-[10px] text-slate-500 shrink-0">
                                    {cl.gender ? `${cl.gender} • ` : ''}{cl.dob ? formatDobDDMMYYYY(cl.dob) : ''}
                                  </span>
                                </button>
                              ));
                            })()}
                          </div>
                        )}
                      </div>
                    )}

                    {!isP1Manual ? (
                      // Existing client display
                      <div className="space-y-2">
                        {activeBirthData?.name ? (
                          <>
                            <p className="font-bold text-slate-900 dark:text-stone-100 text-sm">{activeBirthData.name}</p>
                            <p className="text-slate-600 dark:text-stone-400">
                              <strong>DOB:</strong> {activeBirthData?.dob ? `${formatDobDDMMYYYY(activeBirthData.dob)} (${activeBirthData.dobTime12 || activeBirthData.dobTime})` : '—'}
                            </p>
                            <p className="text-slate-600 dark:text-stone-400">
                              <strong>Place:</strong> {activeBirthData?.placeName || activeBirthData?.city || '—'}{activeBirthData?.state ? `, ${typeof activeBirthData.state === 'object' && activeBirthData.state !== null ? activeBirthData.state.name || '' : activeBirthData.state}` : ''}
                            </p>
                            <p className="text-slate-700 dark:text-stone-300 font-medium pt-1 border-t border-slate-200 dark:border-stone-700">
                              <strong>{lang === 'ta' ? 'நட்சத்திரம் / ராசி:' : 'Nakshatra / Moon Sign:'}</strong>{' '}
                              {(() => {
                                const nak = lang === 'ta'
                                  ? (calculatedHoroscope?.summary?.nakshatraTa || (typeof calculatedHoroscope?.summary?.moonNak === 'number' && NAKSHATRAS[calculatedHoroscope.summary.moonNak]?.ta) || clientProfile?.nakshatra)
                                  : (calculatedHoroscope?.summary?.nakshatraEn || calculatedHoroscope?.summary?.nakshatra || (typeof calculatedHoroscope?.summary?.moonNak === 'number' && NAKSHATRAS[calculatedHoroscope.summary.moonNak]?.en) || clientProfile?.nakshatra);

                                const pada = calculatedHoroscope?.summary?.moonPada ? (lang === 'ta' ? ` (${calculatedHoroscope.summary.moonPada} பாதம்)` : ` (Pada ${calculatedHoroscope.summary.moonPada})`) : '';

                                const rasi = lang === 'ta'
                                  ? (calculatedHoroscope?.summary?.moonSignTa || calculatedHoroscope?.summary?.rasiTa || (typeof calculatedHoroscope?.summary?.moonRasi === 'number' && RASHIS[calculatedHoroscope.summary.moonRasi]?.ta) || clientProfile?.rasi)
                                  : (calculatedHoroscope?.summary?.moonSignEn || calculatedHoroscope?.summary?.moonSign || calculatedHoroscope?.summary?.rasiEn || (typeof calculatedHoroscope?.summary?.moonRasi === 'number' && RASHIS[calculatedHoroscope.summary.moonRasi]?.en) || clientProfile?.rasi);

                                return `${nak ? `${nak}${pada}` : '—'} / ${rasi || '—'}`;
                              })()}
                            </p>
                          </>
                        ) : (
                          <div className="py-3 text-center space-y-2">
                            <p className="text-slate-400 italic text-xs">
                              {lang === 'ta' ? 'வாடிக்கையாளர் தேர்ந்தெடுக்கப்படவில்லை. மேலே தேடவும் அல்லது கைமுறையாக உள்ளிடவும்.' : 'No active client selected. Search client above, or enter manually.'}
                            </p>
                            <button
                              type="button"
                              onClick={() => setPerson1Mode('manual')}
                              className={`text-xs border font-bold px-3 py-1 rounded-lg cursor-pointer ${
                                !isP1Male
                                  ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400 hover:bg-rose-100'
                                  : 'bg-indigo-50 dark:bg-indigo-950/35 border-indigo-200 dark:border-indigo-800/50 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-100'
                              }`}
                            >
                              {!isP1Male
                                ? (lang === 'ta' ? '✏️ மணமகள் விபரங்களை உள்ளிடுக' : '✏️ Enter Bride Details Manually')
                                : (lang === 'ta' ? '✏️ மணமகன் விபரங்களை உள்ளிடுக' : '✏️ Enter Groom Details Manually')}
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      // Manual Input for Person 1
                      <div className="space-y-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                              {!isP1Male ? (lang === 'ta' ? 'மணமகள் பெயர்' : 'Bride Name') : (lang === 'ta' ? 'மணமகன் பெயர்' : 'Groom Name')}
                            </label>
                            <input
                              type="text"
                              value={manualPerson1Details.name}
                              onChange={(e) => setManualPerson1Details({ ...manualPerson1Details, name: e.target.value })}
                              placeholder={!isP1Male ? (lang === 'ta' ? 'மணமகள் பெயர் உள்ளிடவும்' : "Enter Bride's Name") : (lang === 'ta' ? 'மணமகன் பெயர் உள்ளிடவும்' : "Enter Groom's Name")}
                              className={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-stone-100 font-medium focus:outline-none placeholder:text-slate-400 ${
                                !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                              }`}
                            />
                          </div>
                          <div>
                            <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                              {lang === 'ta' ? 'பிறந்த தேதி' : 'Birth Date'}
                            </label>
                            <input
                              type="date"
                              max={getTodayIsoLocal()}
                              value={manualPerson1Details.dob}
                              onChange={(e) => {
                                if (isFutureDob(e.target.value)) return;
                                setManualPerson1Details({ ...manualPerson1Details, dob: e.target.value });
                              }}
                              className={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${
                                !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                              }`}
                            />
                          </div>
                          {/* Birth Time (12-Hour AM/PM format, same as in Horoscope) */}
                          <div>
                            <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                              <Clock className={`w-3 h-3 inline mr-1 ${!isP1Male ? 'text-rose-600' : 'text-indigo-600'}`} />
                              {lang === 'ta' ? 'பிறந்த நேரம் (12-மணி AM/PM)' : 'Birth Time (12-Hour AM/PM)'}
                            </label>
                            <div className="flex flex-wrap items-center gap-1">
                              <select
                                value={p1TimeState.hour}
                                onChange={e => updateP1TimePart('hour', e.target.value)}
                                className={`bg-white dark:bg-[#1E1815] border rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none ${
                                  !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                                }`}
                              >
                                {HOURS_12.map(h => (
                                  <option key={h} value={h}>{h}</option>
                                ))}
                              </select>
                              <span className="font-bold text-slate-400">:</span>
                              <select
                                value={p1TimeState.minute}
                                onChange={e => updateP1TimePart('minute', e.target.value)}
                                className={`bg-white dark:bg-[#1E1815] border rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none ${
                                  !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                                }`}
                              >
                                {MINUTES_60.map(m => (
                                  <option key={m} value={m}>{m}</option>
                                ))}
                              </select>
                              <span className="font-bold text-slate-400">:</span>
                              <select
                                value={p1TimeState.second}
                                onChange={e => updateP1TimePart('second', e.target.value)}
                                className={`bg-white dark:bg-[#1E1815] border rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none ${
                                  !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                                }`}
                              >
                                {SECONDS_60.map(s => (
                                  <option key={s} value={s}>{s}</option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={toggleP1Period}
                                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer shadow-2xs ${
                                  p1TimeState.period === 'PM'
                                    ? (!isP1Male ? 'bg-rose-700 text-white border border-rose-700' : 'bg-indigo-700 text-white border border-indigo-700')
                                    : 'bg-amber-600 text-white border border-amber-600'
                                }`}
                              >
                                {p1TimeState.period}
                              </button>
                            </div>
                          </div>

                          {/* Birth City / Place - Worldwide Global Search (250 countries, 148,000+ cities) */}
                          <div>
                            <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                              <MapPin className={`w-3 h-3 inline mr-1 ${!isP1Male ? 'text-rose-600' : 'text-indigo-600'}`} />
                              {lang === 'ta' ? 'பிறந்த இடம் (உலகளாவிய நகரம்)' : 'Birth City / Place (Worldwide)'}
                            </label>
                            <GlobalCitySearchInput
                              value={p1CityInput}
                              lat={manualPerson1Details.lat}
                              lon={manualPerson1Details.lon}
                              utcOffset={manualPerson1Details.utcOffset}
                              state={manualPerson1Details.state}
                              country={manualPerson1Details.country}
                              coordLocked={manualPerson1Details.coordLocked}
                              accent={!isP1Male ? 'rose' : 'indigo'}
                              lang={lang}
                              placeholder={lang === 'ta' ? 'உலகில் எந்த ஊரையும் தேடுங்கள் (எ.கா. Hosur, Dubai, London)...' : 'Search any city worldwide (Hosur, Dubai, London)...'}
                              inputClassName={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 pr-7 text-xs text-slate-900 dark:text-stone-100 font-medium focus:outline-none placeholder:text-slate-400 ${
                                !isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                              }`}
                              onChangeText={(val) => {
                                setP1CityInput(val);
                                setManualPerson1Details(prev => ({
                                  ...prev,
                                  dobPlace: val,
                                  coordLocked: false,
                                }));
                              }}
                              onSelectCity={(city) => {
                                setP1CityInput(city.name);
                                setManualPerson1Details(prev => ({
                                  ...prev,
                                  dobPlace: city.name,
                                  state: city.state || '',
                                  country: city.country || '',
                                  lat: city.lat,
                                  lon: city.lon,
                                  utcOffset: city.utcOffset,
                                  coordLocked: true,
                                }));
                              }}
                            />
                          </div>
                        </div>

                        {manualPerson1Horoscope?.summary && (
                          <p className={`font-medium pt-1 border-t text-xs ${!isP1Male ? 'text-rose-900 dark:text-rose-300 border-rose-200 dark:border-rose-800/50' : 'text-indigo-900 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50'}`}>
                            <strong>{lang === 'ta' ? 'நட்சத்திரம் / ராசி:' : 'Nakshatra / Moon Sign:'}</strong>{' '}
                            {(() => {
                              const nak = lang === 'ta'
                                ? (manualPerson1Horoscope.summary.nakshatraTa || (typeof manualPerson1Horoscope.summary.moonNak === 'number' && NAKSHATRAS[manualPerson1Horoscope.summary.moonNak]?.ta))
                                : (manualPerson1Horoscope.summary.nakshatraEn || manualPerson1Horoscope.summary.nakshatra || (typeof manualPerson1Horoscope.summary.moonNak === 'number' && NAKSHATRAS[manualPerson1Horoscope.summary.moonNak]?.en));

                              const pada = manualPerson1Horoscope.summary.moonPada ? (lang === 'ta' ? ` (${manualPerson1Horoscope.summary.moonPada} பாதம்)` : ` (Pada ${manualPerson1Horoscope.summary.moonPada})`) : '';

                              const rasi = lang === 'ta'
                                ? (manualPerson1Horoscope.summary.moonSignTa || manualPerson1Horoscope.summary.rasiTa || (typeof manualPerson1Horoscope.summary.moonRasi === 'number' && RASHIS[manualPerson1Horoscope.summary.moonRasi]?.ta))
                                : (manualPerson1Horoscope.summary.moonSignEn || manualPerson1Horoscope.summary.moonSign || manualPerson1Horoscope.summary.rasiEn || (typeof manualPerson1Horoscope.summary.moonRasi === 'number' && RASHIS[manualPerson1Horoscope.summary.moonRasi]?.en));

                              return `${nak ? `${nak}${pada}` : '—'} / ${rasi || '—'}`;
                            })()}
                          </p>
                        )}
                      </div>
                    )}

                  </div>

                  {/* Partner Details (Person 2 - Female/Bride on Left, Male/Groom on Right) */}
                  <div className={`p-4 rounded-xl border space-y-2.5 ${
                    isP1Male
                      ? 'md:order-1 bg-rose-50/40 border-rose-200'
                      : 'md:order-2 bg-indigo-50/40 border-indigo-200'
                  }`}>
                    <div className={`flex justify-between items-center pb-2 border-b ${
                      isP1Male ? 'border-rose-200 dark:border-rose-800/50' : 'border-indigo-200 dark:border-indigo-800/50'
                    }`}>
                      <span className={`font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5 ${
                        isP1Male ? 'text-rose-900 dark:text-rose-300' : 'text-indigo-900 dark:text-indigo-300'
                      }`}>
                        <User className={`w-3.5 h-3.5 ${isP1Male ? 'text-rose-600' : 'text-indigo-600'}`} />
                        {isP1Male
                          ? (lang === 'ta' ? 'மணமகள் (வரன்)' : 'Bride (Partner)')
                          : (lang === 'ta' ? 'மணமகன் (வரன்)' : 'Groom (Partner)')}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isP1Male ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-800 dark:text-rose-300' : 'bg-indigo-100 dark:bg-indigo-900/45 text-indigo-800 dark:text-indigo-300'
                      }`}>
                        {isP1Male ? 'female' : 'male'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {/* Search Saved Client to Auto-Fill Partner (Bride / Groom) */}
                      {(referredData?.clients?.length || 0) > 0 && (
                        <div className="sm:col-span-2 relative" ref={p2ClientBoxRef}>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={p2ClientQuery}
                              onChange={(e) => { setP2ClientQuery(e.target.value); setShowP2ClientDropdown(true); }}
                              onFocus={() => setShowP2ClientDropdown(true)}
                              placeholder={
                                isP1Male
                                  ? (lang === 'ta' ? '🔍 சேமித்த மணமகள் விவரத்தைத் தேடு (பெயர் / மொபைல்)...' : '🔍 Search saved Bride client (name / mobile)...')
                                  : (lang === 'ta' ? '🔍 சேமித்த மணமகன் விவரத்தைத் தேடு (பெயர் / மொபைல்)...' : '🔍 Search saved Groom client (name / mobile)...')
                              }
                              className={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 text-[11px] font-medium focus:outline-none ${
                                isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                              }`}
                            />
                            {p2ClientQuery && (
                              <button
                                type="button"
                                onClick={() => { setP2ClientQuery(''); setShowP2ClientDropdown(false); }}
                                className="px-2 py-1 text-[11px] font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
                              >
                                ✕
                              </button>
                            )}
                          </div>
                          {showP2ClientDropdown && (
                            <div className={`absolute left-0 right-0 top-full mt-1 bg-white dark:bg-[#1E1815] border rounded-xl shadow-xl z-30 max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800 ${
                              isP1Male ? 'border-rose-200 dark:border-rose-800/50' : 'border-indigo-200 dark:border-indigo-800/50'
                            }`}>
                              {(() => {
                                const expectedGender = isP1Male ? 'female' : 'male';
                                const list = getFilteredClientsForSide(p2ClientQuery, expectedGender);
                                if (list.length === 0) {
                                  return (
                                    <div className="px-3 py-2 text-[11px] text-slate-400 text-center">
                                      {isP1Male
                                        ? (lang === 'ta' ? 'மணமகள் (பெண்) வாடிக்கையாளர் இல்லை' : 'No saved Bride (female) client found')
                                        : (lang === 'ta' ? 'மணமகன் (ஆண்) வாடிக்கையாளர் இல்லை' : 'No saved Groom (male) client found')}
                                    </div>
                                  );
                                }
                                return list.map((cl) => (
                                  <button
                                    key={cl.id}
                                    type="button"
                                    onMouseDown={(e) => { e.preventDefault(); applySavedClientToSide(cl, 'p2', expectedGender); }}
                                    onClick={() => applySavedClientToSide(cl, 'p2', expectedGender)}
                                    className={`w-full text-left px-2.5 py-1.5 text-[11px] flex items-center justify-between gap-2 cursor-pointer ${
                                      isP1Male ? 'hover:bg-rose-50 dark:hover:bg-stone-800' : 'hover:bg-indigo-50 dark:hover:bg-stone-800'
                                    }`}
                                  >
                                    <span className="font-bold text-slate-900 dark:text-stone-100 truncate">
                                      {cl.name} {cl.mobile ? `(${cl.mobile})` : ''}
                                    </span>
                                    <span className="text-[10px] text-slate-500 shrink-0">
                                      {cl.gender ? `${cl.gender} • ` : ''}{cl.dob ? formatDobDDMMYYYY(cl.dob) : ''}
                                    </span>
                                  </button>
                                ));
                              })()}
                            </div>
                          )}
                        </div>
                      )}
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                          {isP1Male ? (lang === 'ta' ? 'மணமகள் பெயர்' : 'Bride Name') : (lang === 'ta' ? 'மணமகன் பெயர்' : 'Groom Name')}
                        </label>
                        <input
                          type="text"
                          value={partnerDetails.name}
                          onChange={(e) => setPartnerDetails({ ...partnerDetails, name: e.target.value })}
                          placeholder={isP1Male ? (lang === 'ta' ? 'மணமகள் பெயர் உள்ளிடவும்' : "Enter Bride's Name") : (lang === 'ta' ? 'மணமகன் பெயர் உள்ளிடவும்' : "Enter Groom's Name")}
                          className={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-stone-100 font-medium focus:outline-none placeholder:text-slate-400 ${
                            isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                          {lang === 'ta' ? 'பிறந்த தேதி' : 'Birth Date'}
                        </label>
                        <input
                          type="date"
                          max={getTodayIsoLocal()}
                          value={partnerDetails.dob}
                          onChange={(e) => {
                            if (isFutureDob(e.target.value)) return;
                            setPartnerDetails({ ...partnerDetails, dob: e.target.value });
                          }}
                          className={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 text-xs text-slate-900 dark:text-stone-100 font-medium focus:outline-none ${
                            isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                          }`}
                        />
                      </div>
                      {/* Birth Time (12-Hour AM/PM format, same as in Horoscope) */}
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                          <Clock className={`w-3 h-3 inline mr-1 ${isP1Male ? 'text-rose-600' : 'text-indigo-600'}`} />
                          {lang === 'ta' ? 'பிறந்த நேரம் (12-மணி AM/PM)' : 'Birth Time (12-Hour AM/PM)'}
                        </label>
                        <div className="flex flex-wrap items-center gap-1">
                          <select
                            value={p2TimeState.hour}
                            onChange={e => updateP2TimePart('hour', e.target.value)}
                            className={`bg-white dark:bg-[#1E1815] border rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none ${
                              isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                            }`}
                          >
                            {HOURS_12.map(h => (
                              <option key={h} value={h}>{h}</option>
                            ))}
                          </select>
                          <span className="font-bold text-slate-400">:</span>
                          <select
                            value={p2TimeState.minute}
                            onChange={e => updateP2TimePart('minute', e.target.value)}
                            className={`bg-white dark:bg-[#1E1815] border rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none ${
                              isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                            }`}
                          >
                            {MINUTES_60.map(m => (
                              <option key={m} value={m}>{m}</option>
                            ))}
                          </select>
                          <span className="font-bold text-slate-400">:</span>
                          <select
                            value={p2TimeState.second}
                            onChange={e => updateP2TimePart('second', e.target.value)}
                            className={`bg-white dark:bg-[#1E1815] border rounded-lg px-1.5 py-1 text-xs font-bold focus:outline-none ${
                              isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                            }`}
                          >
                            {SECONDS_60.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={toggleP2Period}
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition-all cursor-pointer shadow-2xs ${
                              p2TimeState.period === 'PM'
                                ? (isP1Male ? 'bg-rose-700 text-white border border-rose-700' : 'bg-indigo-700 text-white border border-indigo-700')
                                : 'bg-amber-600 text-white border border-amber-600'
                            }`}
                          >
                            {p2TimeState.period}
                          </button>
                        </div>
                      </div>

                      {/* Birth City / Place - Worldwide Global Search (250 countries, 148,000+ cities) */}
                      <div>
                        <label className="text-[10px] uppercase font-bold text-slate-600 dark:text-stone-400 block mb-0.5">
                          <MapPin className={`w-3 h-3 inline mr-1 ${isP1Male ? 'text-rose-600' : 'text-indigo-600'}`} />
                          {lang === 'ta' ? 'பிறந்த இடம் (உலகளாவிய நகரம்)' : 'Birth City / Place (Worldwide)'}
                        </label>
                        <GlobalCitySearchInput
                          value={p2CityInput}
                          lat={partnerDetails.lat}
                          lon={partnerDetails.lon}
                          utcOffset={partnerDetails.utcOffset}
                          state={partnerDetails.state}
                          country={partnerDetails.country}
                          coordLocked={partnerDetails.coordLocked}
                          accent={isP1Male ? 'rose' : 'indigo'}
                          lang={lang}
                          placeholder={lang === 'ta' ? 'உலகில் எந்த ஊரையும் தேடுங்கள் (எ.கா. Hosur, Dubai, London)...' : 'Search any city worldwide (Hosur, Dubai, London)...'}
                          inputClassName={`w-full bg-white dark:bg-[#1E1815] border rounded-lg px-2.5 py-1.5 pr-7 text-xs text-slate-900 dark:text-stone-100 font-medium focus:outline-none placeholder:text-slate-400 ${
                            isP1Male ? 'border-rose-200 dark:border-rose-800/50 focus:border-rose-400' : 'border-indigo-200 dark:border-indigo-800/50 focus:border-indigo-400'
                          }`}
                          onChangeText={(val) => {
                            setP2CityInput(val);
                            setPartnerDetails(prev => ({
                              ...prev,
                              dobPlace: val,
                              coordLocked: false,
                            }));
                          }}
                          onSelectCity={(city) => {
                            setP2CityInput(city.name);
                            setPartnerDetails(prev => ({
                              ...prev,
                              dobPlace: city.name,
                              state: city.state || '',
                              country: city.country || '',
                              lat: city.lat,
                              lon: city.lon,
                              utcOffset: city.utcOffset,
                              coordLocked: true,
                            }));
                          }}
                        />
                      </div>
                    </div>

                    {partnerHoroscope?.summary && (
                      <p className="text-rose-900 dark:text-rose-300 font-medium pt-1 border-t border-rose-200 dark:border-rose-800/50 text-xs">
                        <strong>{lang === 'ta' ? 'நட்சத்திரம் / ராசி:' : 'Nakshatra / Moon Sign:'}</strong>{' '}
                        {(() => {
                          const nak = lang === 'ta'
                            ? (partnerHoroscope.summary.nakshatraTa || (typeof partnerHoroscope.summary.moonNak === 'number' && NAKSHATRAS[partnerHoroscope.summary.moonNak]?.ta))
                            : (partnerHoroscope.summary.nakshatraEn || partnerHoroscope.summary.nakshatra || (typeof partnerHoroscope.summary.moonNak === 'number' && NAKSHATRAS[partnerHoroscope.summary.moonNak]?.en));

                          const pada = partnerHoroscope.summary.moonPada ? (lang === 'ta' ? ` (${partnerHoroscope.summary.moonPada} பாதம்)` : ` (Pada ${partnerHoroscope.summary.moonPada})`) : '';

                          const rasi = lang === 'ta'
                            ? (partnerHoroscope.summary.moonSignTa || partnerHoroscope.summary.rasiTa || (typeof partnerHoroscope.summary.moonRasi === 'number' && RASHIS[partnerHoroscope.summary.moonRasi]?.ta))
                            : (partnerHoroscope.summary.moonSignEn || partnerHoroscope.summary.moonSign || partnerHoroscope.summary.rasiEn || (typeof partnerHoroscope.summary.moonRasi === 'number' && RASHIS[partnerHoroscope.summary.moonRasi]?.en));

                          return `${nak ? `${nak}${pada}` : '—'} / ${rasi || '—'}`;
                        })()}
                      </p>
                    )}

                  </div>
                </div>

                {/* Calculate & Quick 27-Star Finder Buttons (Below Bride & Groom Details) */}
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handleCalculateActiveMatch}
                    disabled={calculatingActiveMatch}
                    className="bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 text-white font-bold px-8 py-2.5 rounded-xl text-xs sm:text-sm shadow-sm transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {calculatingActiveMatch ? <Sparkles className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    <span>{lang === 'ta' ? 'கணக்கிடுக' : 'Calculate'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFindMatchingStarsForPerson1}
                    disabled={findingStarsLoading}
                    className="bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-[#7A1A22] dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Star className={`w-4 h-4 ${findingStarsLoading ? 'animate-spin' : ''}`} />
                    <span>{lang === 'ta' ? 'பொருந்தும் நட்சத்திரங்கள் (27 நட்சத்திரம்)' : 'Find Matching Nakshatras (27 Stars)'}</span>
                  </button>
                </div>

                {/* Standalone 27-Star Matching Result (for Person 1 before Partner 2) */}
                {standaloneStarMatch && (
                  <div className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-300 dark:border-amber-700/60 shadow-xs p-3.5 sm:p-4 space-y-2">
                    <div className="flex items-center justify-between border-b border-amber-100 dark:border-amber-900/40 pb-2">
                      <span className="text-xs sm:text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                        <Star className="w-4 h-4 text-amber-600" />
                        <span>{MATCH_I18N.tabMatchingNakshatras[lang] || MATCH_I18N.tabMatchingNakshatras.en}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setStandaloneStarMatch(null)}
                        className="text-[11px] font-bold text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 cursor-pointer"
                      >
                        ✕ {lang === 'ta' ? 'மூடு' : 'Close'}
                      </button>
                    </div>
                    <MatchingNakshatrasCard standaloneData={standaloneStarMatch} />
                  </div>
                )}

                {/* Calculated Match Results View (Horoscope Screen View Style: Jump Bar + Collapsible Sections, No Scrolling Tabs) */}
                {activeClientMatchReport && (
                  <div className="pt-3 border-t border-rose-200 dark:border-rose-800/50 space-y-3">
                    {/* Navigation Bar: Sticky Jump-to-Section Dropdown + Expand All / Collapse All (Matches Horoscope View) */}
                    <div className="bg-white/95 dark:bg-[#251E1A] p-3 sm:p-4 rounded-2xl border border-amber-900/15 dark:border-amber-500/20 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3 sticky top-14 sm:top-16 z-20 backdrop-blur-md print:hidden">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="text-xs sm:text-sm font-bold text-[#7A1A22] dark:text-amber-300 whitespace-nowrap flex items-center gap-1.5">
                          <span>📑</span>
                          <span>{lang === 'ta' ? 'பிரிவுக்குச் செல்ல:' : 'Jump to Section:'}</span>
                        </span>
                        <select
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            if (val) jumpToMatchSection(val);
                          }}
                          defaultValue=""
                          className="bg-white dark:bg-[#1E1815] border border-stone-300 dark:border-stone-600 rounded-lg px-2.5 py-1.5 text-xs font-bold text-stone-800 dark:text-stone-200 focus:outline-none focus:border-[#7A1A22] w-full max-w-xs cursor-pointer"
                        >
                          <option value="">{lang === 'ta' ? '-- 14 பிரிவுகள் (தேர்வு செய்க) --' : '-- Select Section (1 to 14) --'}</option>
                          <option value="1">1. {MATCH_I18N.tabTamilPorutham[lang] || MATCH_I18N.tabTamilPorutham.en}</option>
                          <option value="2">2. {MATCH_I18N.tabAshtakoota[lang] || MATCH_I18N.tabAshtakoota.en}</option>
                          <option value="3">3. {MATCH_I18N.tabGujaDasha[lang] || MATCH_I18N.tabGujaDasha.en}</option>
                          <option value="4">4. {MATCH_I18N.tabRahuKetu[lang] || MATCH_I18N.tabRahuKetu.en}</option>
                          <option value="5">5. {MATCH_I18N.tabPuthrasthanam[lang] || MATCH_I18N.tabPuthrasthanam.en}</option>
                          <option value="6">6. {MATCH_I18N.tabPakshaMatch[lang] || MATCH_I18N.tabPakshaMatch.en}</option>
                          <option value="7">7. {MATCH_I18N.tabMarsVenus[lang] || MATCH_I18N.tabMarsVenus.en}</option>
                          <option value="8">8. {MATCH_I18N.tabShashtashtagam[lang] || MATCH_I18N.tabShashtashtagam.en}</option>
                          <option value="9">9. {MATCH_I18N.tabChandran[lang] || MATCH_I18N.tabChandran.en}</option>
                          <option value="10">10. {MATCH_I18N.tabGuru[lang] || MATCH_I18N.tabGuru.en}</option>
                          <option value="11">11. {MATCH_I18N.tabDasaSandhi[lang] || MATCH_I18N.tabDasaSandhi.en}</option>
                          <option value="12">12. {MATCH_I18N.tabMatchingNakshatras[lang] || MATCH_I18N.tabMatchingNakshatras.en}</option>
                          <option value="13">13. {lang === 'ta' ? 'பாவசாம்யம் (தோஷ சமநிலை)' : 'Paavasamyam (Malefic Balance)'}</option>
                          <option value="14">14. {lang === 'ta' ? 'வைநாசிகம் (88-ம் பாத தோஷம்)' : 'Vainasigam (88th Pada Dosham)'}</option>
                        </select>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            const p1 = isP1Manual ? manualPerson1Details : activeBirthData;
                            const p1TimeStr = isP1Manual
                              ? (manualPerson1Details?.dobTime12 || manualPerson1Details?.dobTime || `${p1TimeState.hour}:${p1TimeState.minute}:${p1TimeState.second} ${p1TimeState.period}`)
                              : (activeBirthData?.dobTime12 || activeBirthData?.dobTime || '');
                            const partnerTimeStr = partnerDetails?.dobTime12 || partnerDetails?.dobTime || `${p2TimeState.hour}:${p2TimeState.minute}:${p2TimeState.second} ${p2TimeState.period}`;
                            const girlObj = isP1Male ? partnerDetails : p1;
                            const boyObj = isP1Male ? p1 : partnerDetails;
                            const girlTime = isP1Male ? partnerTimeStr : p1TimeStr;
                            const boyTime = isP1Male ? p1TimeStr : partnerTimeStr;
                            handlePrintMatchRequest({
                              id: 'live-match',
                              clientName: activeBirthData?.name || p1?.name || 'Client',
                              clientMobile: activeBirthData?.mobile || activeBirthData?.phone || '---',
                              createdAt: new Date().toISOString(),
                              status: 'completed',
                              girl: {
                                name: girlObj?.name || 'Bride',
                                dob: girlObj?.dob || '',
                                dobTime: girlTime,
                                dobPlace: girlObj?.placeName || girlObj?.dobPlace || girlObj?.city || '',
                              },
                              boy: {
                                name: boyObj?.name || 'Groom',
                                dob: boyObj?.dob || '',
                                dobTime: boyTime,
                                dobPlace: boyObj?.placeName || boyObj?.dobPlace || boyObj?.city || '',
                              },
                              matchReport: activeClientMatchReport,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#7A1A22] hover:bg-[#5C1017] text-amber-100 text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" />
                          <span>{lang === 'ta' ? 'A4 அச்சு' : 'Print A4'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={expandAllMatchSections}
                          className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-[#7A1A22] dark:text-amber-300 text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          {lang === 'ta' ? '▼ அனைத்தும் விரி' : '▼ Expand All'}
                        </button>
                        <button
                          type="button"
                          onClick={collapseAllMatchSections}
                          className="px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800/80 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          {lang === 'ta' ? '▲ அனைத்தும் சுருக்கு' : '▲ Collapse All'}
                        </button>
                      </div>
                    </div>

                    {/* SECTION 1: 10 Classical Poruthams & Dosha Analysis */}
                    <div id="match-section-1" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(1)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">1</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-amber-600" />
                            <span>{MATCH_I18N.tabTamilPorutham[lang] || MATCH_I18N.tabTamilPorutham.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[1] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[1] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <TamilPoruthamCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 2: Ashtakoota 36 Gunas Matrix */}
                    <div id="match-section-2" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(2)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-indigo-900/10 text-indigo-800 dark:text-indigo-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">2</span>
                          <span className="text-sm font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                            <Heart className="w-4 h-4 text-indigo-600" />
                            <span>{MATCH_I18N.tabAshtakoota[lang] || MATCH_I18N.tabAshtakoota.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[2] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[2] && (
                        <div className="p-3.5 sm:p-4 border-t border-amber-900/10 space-y-3 bg-amber-50/40 dark:bg-amber-950/30 text-xs">
                          <div className="flex justify-between items-center pb-2 border-b border-amber-200 dark:border-amber-800/50">
                            <div>
                              <span className="text-[10px] font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider block">
                                {lang === 'ta' ? 'கணினி கணித்த பொருத்தம்' : 'Engine Computed Compatibility'}
                              </span>
                              <span className="font-bold text-slate-800 dark:text-stone-200">
                                {(() => {
                                  const raw = activeClientMatchReport.compatibility || '';
                                  const loc = lang === 'ta'
                                    ? (/excellent/i.test(raw) ? 'உத்தமப் பொருத்தம்' : /good/i.test(raw) ? 'நல்ல பொருத்தம்' : /remed/i.test(raw) ? 'பரிகாரம் தேவை' : raw)
                                    : raw;
                                  return `${loc} (${activeClientMatchReport.percentage}%)`;
                                })()}
                              </span>
                            </div>
                            <div className="text-right">
                              <span className="text-2xl font-black text-amber-700 dark:text-amber-400">
                                {activeClientMatchReport.totalScore} / 36
                              </span>
                              <span className="text-[10px] text-slate-500 dark:text-stone-400 block">
                                {lang === 'ta' ? 'மொத்த குணங்கள்' : 'Total Gunas'}
                              </span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                            {activeClientMatchReport.kootas?.map((k, i) => {
                              const rawName = k.koota || k.name || '';
                              const kKey = rawName.toLowerCase().replace(/\s+/g, '');
                              const mappedKey = kKey.includes('grahamaitri') ? 'maitri' : kKey;
                              const locName = ASHTAKOOTA_I18N[mappedKey]?.name?.[lang] || rawName;
                              return (
                                <div key={i} className="bg-white dark:bg-[#1E1815] p-1.5 rounded-lg border border-amber-100 dark:border-amber-900/40 flex justify-between gap-1">
                                  <span className="font-semibold text-slate-700 dark:text-stone-300">{locName}</span>
                                  <span className="font-bold text-amber-800 dark:text-amber-300 shrink-0">{k.obtained}/{k.max ?? k.total}</span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="text-[11px] text-slate-700 dark:text-stone-300 pt-1 border-t border-amber-200 dark:border-amber-800/50 flex flex-col sm:flex-row justify-between gap-1">
                            <span>
                              <strong>{(t('brideGirlLabel') || 'Bride').replace(/:$/, '')}:</strong>{' '}
                              {activeClientMatchReport.manglik?.girl?.details ||
                                (lang === 'ta'
                                  ? (activeClientMatchReport.chevvaiAnalysis?.girl?.doshaLevelTamil || activeClientMatchReport.chevvaiAnalysis?.girl?.verdictTamil)
                                  : (activeClientMatchReport.chevvaiAnalysis?.girl?.doshaLevel || activeClientMatchReport.chevvaiAnalysis?.girl?.verdict)) ||
                                '—'}
                            </span>
                            <span>
                              <strong>{(t('groomBoyLabel') || 'Groom').replace(/:$/, '')}:</strong>{' '}
                              {activeClientMatchReport.manglik?.boy?.details ||
                                (lang === 'ta'
                                  ? (activeClientMatchReport.chevvaiAnalysis?.boy?.doshaLevelTamil || activeClientMatchReport.chevvaiAnalysis?.boy?.verdictTamil)
                                  : (activeClientMatchReport.chevvaiAnalysis?.boy?.doshaLevel || activeClientMatchReport.chevvaiAnalysis?.boy?.verdict)) ||
                                '—'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* SECTION 3: Guja (Chevvai) Dasha & Chart */}
                    <div id="match-section-3" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(3)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-rose-900/10 text-rose-800 dark:text-rose-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">3</span>
                          <span className="text-sm font-bold text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
                            <Flame className="w-4 h-4 text-rose-600" />
                            <span>{MATCH_I18N.tabGujaDasha[lang] || MATCH_I18N.tabGujaDasha.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[3] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[3] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <GujaDashaChart matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 4: Rahu-Ketu (Sarpa) Dosha & Chart */}
                    <div id="match-section-4" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(4)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-teal-900/10 text-teal-800 dark:text-teal-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">4</span>
                          <span className="text-sm font-bold text-teal-900 dark:text-teal-300 flex items-center gap-1.5">
                            <Zap className="w-4 h-4 text-teal-600" />
                            <span>{MATCH_I18N.tabRahuKetu[lang] || MATCH_I18N.tabRahuKetu.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[4] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[4] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <RahuKetuChart matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 5: 5th House – Puthrasthanam (Childbirth / Progeny) */}
                    <div id="match-section-5" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(5)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">5</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <Baby className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                            <span>{MATCH_I18N.tabPuthrasthanam[lang] || MATCH_I18N.tabPuthrasthanam.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[5] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[5] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <PuthrasthanamChart matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 6: Valarpirai / Theipirai (Paksha & Chandra Bala) */}
                    <div id="match-section-6" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(6)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">6</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <Moon className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                            <span>{MATCH_I18N.tabPakshaMatch[lang] || MATCH_I18N.tabPakshaMatch.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[6] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[6] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <PakshaMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 7: Mars & Venus (Lagnam Analysis) */}
                    <div id="match-section-7" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(7)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">7</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <HeartHandshake className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                            <span>{MATCH_I18N.tabMarsVenus[lang] || MATCH_I18N.tabMarsVenus.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[7] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[7] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <MarsVenusMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 8: Shashtashtagam Analysis (6/8 Rasi & Lagnam) */}
                    <div id="match-section-8" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(8)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">8</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <GitCompare className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                            <span>{MATCH_I18N.tabShashtashtagam[lang] || MATCH_I18N.tabShashtashtagam.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[8] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[8] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <ShashtashtagamMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 9: Chandran (Moon) Compatibility & Mental Harmony */}
                    <div id="match-section-9" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(9)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-indigo-900/10 text-indigo-800 dark:text-indigo-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">9</span>
                          <span className="text-sm font-bold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                            <Moon className="w-4 h-4 text-indigo-600" />
                            <span>{MATCH_I18N.tabChandran[lang] || MATCH_I18N.tabChandran.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[9] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[9] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <ChandranMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 10: Guru (Jupiter) Bala & Paarvai Analysis */}
                    <div id="match-section-10" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(10)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-amber-800 dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">10</span>
                          <span className="text-sm font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-amber-600" />
                            <span>{MATCH_I18N.tabGuru[lang] || MATCH_I18N.tabGuru.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[10] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[10] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <GuruMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 11: Dasa Sandhi Porutham (தசா சந்திப் பொருத்தம்) */}
                    <div id="match-section-11" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(11)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">11</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-[#7A1A22] dark:text-amber-300" />
                            <span>{MATCH_I18N.tabDasaSandhi[lang] || MATCH_I18N.tabDasaSandhi.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[11] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[11] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <DasaSandhiMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 12: Matching Nakshatras (27-Star Finder) */}
                    <div id="match-section-12" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(12)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">12</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <Star className="w-4 h-4 text-amber-600" />
                            <span>{MATCH_I18N.tabMatchingNakshatras[lang] || MATCH_I18N.tabMatchingNakshatras.en}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[12] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[12] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <MatchingNakshatrasCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 13: Paavasamyam (Malefic Balance Check) */}
                    <div id="match-section-13" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(13)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">13</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-amber-600" />
                            <span>{lang === 'ta' ? 'பாவசாம்யம் (தோஷ சமநிலை)' : 'Paavasamyam (Malefic Balance)'}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[13] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[13] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <PaavasamyamMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>

                    {/* SECTION 14: Vainasigam (88th Pada Dosham) */}
                    <div id="match-section-14" className="bg-white dark:bg-[#1E1815] rounded-2xl border border-amber-900/15 shadow-xs overflow-hidden">
                      <button
                        type="button"
                        onClick={() => toggleMatchSection(14)}
                        className="w-full p-3.5 sm:p-4 flex items-center justify-between text-left hover:bg-amber-50/50 dark:hover:bg-stone-800/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-xl bg-amber-900/10 text-[#7A1A22] dark:text-amber-300 font-bold flex items-center justify-center text-xs font-mono shrink-0">14</span>
                          <span className="text-sm font-bold text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-rose-600" />
                            <span>{lang === 'ta' ? 'வைநாசிகம் (88-ம் பாத தோஷம்)' : 'Vainasigam (88th Pada Dosham)'}</span>
                          </span>
                        </div>
                        <span className="text-xs font-bold text-stone-500 dark:text-stone-400">{openMatchSections[14] ? '▲' : '▼'}</span>
                      </button>
                      {openMatchSections[14] && (
                        <div className="p-3.5 sm:p-4 pt-0 border-t border-amber-900/10">
                          <VainasigamMatchCard matchReport={activeClientMatchReport} />
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Header Strip */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <Heart className="w-5 h-5 text-rose-600 fill-rose-600/20" />
                {t('matrimonialRequestsTitle')}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-3 py-1 rounded-full border border-amber-300 dark:border-amber-700/60">
                {pendingMatchCount} {t('pendingReviewBadge')}
              </span>
              <button
                onClick={loadMatchRequests}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900/70 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-600 dark:text-stone-400 text-xs font-semibold cursor-pointer"
                title={t('refreshBtn')}
              >
                {t('refreshBtn')}
              </button>
            </div>
          </div>

          {/* Success message banner */}
          {reviewSuccessMsg && (
            <div className="p-3.5 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 text-emerald-900 dark:text-emerald-300 rounded-xl text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{reviewSuccessMsg}</span>
              </div>
              <button onClick={() => setReviewSuccessMsg('')} className="text-slate-400 hover:text-slate-600 font-bold ml-2">
                ✕
              </button>
            </div>
          )}

          {/* Requests List */}
          {loadingMatchReqs ? (
            <div className="p-10 text-center bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700">
              <Sparkles className="w-6 h-6 text-indigo-500 animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-500 dark:text-stone-400">Loading incoming matchmaking requests...</p>
            </div>
          ) : matchRequests.length === 0 ? (
            <div className="p-10 text-center bg-white dark:bg-[#1E1815] rounded-2xl border border-dashed border-slate-300 dark:border-stone-600 text-slate-500 dark:text-stone-400 text-xs space-y-2">
              <Heart className="w-8 h-8 text-rose-300 mx-auto" />
              <p className="font-semibold text-slate-700 dark:text-stone-300">{t('noMatchRequestsYet')}</p>
              <p className="text-[11px] text-slate-400">
                {t('noMatchRequestsSubtext')}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {matchRequests.map((req) => (
                <div
                  key={req.id}
                  className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs hover:border-indigo-300 transition-all space-y-3"
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-100 dark:border-stone-800 text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">
                          {req.girl?.name || 'Bride'} & {req.boy?.name || 'Groom'}
                        </span>
                        {req.status === 'completed' ? (
                          <span className="bg-emerald-100 dark:bg-emerald-900/45 text-emerald-800 dark:text-emerald-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-emerald-300 dark:border-emerald-700/60 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> {t('completedAndSentBadge')}
                          </span>
                        ) : (
                          <span className="bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-amber-300 dark:border-amber-700/60 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-600 animate-spin" /> {t('pendingYourReviewBadge')}
                          </span>
                        )}
                        {req.source === 'self_check_review' && (
                          <span className="bg-purple-100 text-purple-800 dark:text-purple-300 font-bold px-2 py-0.5 rounded-full text-[10px] border border-purple-200 dark:border-purple-800/50">
                            {t('subscriberRequestBadge')}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                        Client: <strong className="text-slate-800 dark:text-stone-200">{req.clientName}</strong> ({req.clientMobile}) • {t('clientSubmittedOn')} {new Date(req.createdAt).toLocaleDateString()}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handlePrintMatchRequest(req)}
                        disabled={printingMatchId === req.id}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>{printingMatchId === req.id ? (lang === 'ta' ? 'தயாராகிறது...' : 'Preparing...') : (lang === 'ta' ? 'A4 அச்சு' : 'Print A4')}</span>
                      </button>

                      <button
                        onClick={() => handleOpenReview(req)}
                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs flex items-center gap-1.5 ${
                          req.status === 'pending'
                            ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white shadow-indigo-500/20'
                            : 'bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 border border-slate-300 dark:border-stone-600'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{req.status === 'pending' ? t('reviewAndSendBtn') : t('viewEditReviewBtn')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Coordinates Grid (Female/Bride Left, Male/Groom Right) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 dark:bg-stone-900/70 p-3 rounded-xl">
                    <div>
                      <span className="font-bold text-rose-900 dark:text-rose-300 block mb-0.5">{t('brideGirlLabel')}</span>
                      <p className="text-slate-700 dark:text-stone-300">
                        <strong>{req.girl?.name}</strong> • {t('born')}: {formatDobDDMMYYYY(req.girl?.dob)} ({req.girl?.dobTime}) • {req.girl?.dobPlace}
                      </p>
                    </div>
                    <div>
                      <span className="font-bold text-indigo-900 dark:text-indigo-300 block mb-0.5">{t('groomBoyLabel')}</span>
                      <p className="text-slate-700 dark:text-stone-300">
                        <strong>{req.boy?.name}</strong> • {t('born')}: {formatDobDDMMYYYY(req.boy?.dob)} ({req.boy?.dobTime}) • {req.boy?.dobPlace}
                      </p>
                    </div>
                  </div>

                  {/* Client Query Note */}
                  {req.clientQuery && (
                    <div className="text-xs bg-amber-50/60 dark:bg-amber-950/30 p-2.5 rounded-xl border border-amber-200 dark:border-amber-800/50 text-slate-700 dark:text-stone-300">
                      <span className="font-bold text-amber-900 dark:text-amber-300 block mb-0.5">{t('clientNoteQueryLabel')}</span>
                      "{req.clientQuery}"
                    </div>
                  )}

                  {/* Existing Review snippet if already completed */}
                  {req.status === 'completed' && req.astrologerReview && (
                    <div className="text-xs bg-emerald-50/50 dark:bg-emerald-950/35 p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/50 text-slate-800 dark:text-stone-200 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-950 dark:text-emerald-200">{t('verdictDeliveredLabel')}</span>
                        <span className="font-black text-emerald-800 dark:text-emerald-300">{req.astrologerReview.verdict}</span>
                      </div>
                      <p className="text-slate-600 dark:text-stone-400 truncate">{req.astrologerReview.suggestions}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Interactive Astrologer Review Drawer / Modal */}
          {selectedMatchReq && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
              <div className="bg-white dark:bg-[#1E1815] rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-amber-200 dark:border-amber-800/50 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-start pb-3 border-b border-slate-200 dark:border-stone-700">
                  <div>
                    <span className="text-[10px] text-indigo-700 dark:text-indigo-400 uppercase font-bold tracking-wider">
                      {t('reviewPanelTitle')}
                    </span>
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-100 mt-0.5">
                      {selectedMatchReq.girl?.name || 'Bride'} & {selectedMatchReq.boy?.name || 'Groom'}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-stone-400">
                      Client: {selectedMatchReq.clientName} ({selectedMatchReq.clientMobile})
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedMatchReq(null)}
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Precomputed / Live Vedic Engine Match Analysis (Dual View: Tamil 10 Poruthams & Ashtakoota) */}
                {selectedMatchReq.matchReport ? (
                  <div className="space-y-3">
                    <div className="flex border-b border-slate-200 dark:border-stone-700 text-xs font-bold gap-2">
                      <button
                        type="button"
                        onClick={() => setModalMatchTab('tamil')}
                        className={`pb-2 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                          modalMatchTab === 'tamil'
                            ? 'border-amber-600 text-amber-900 dark:text-amber-300 font-bold'
                            : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                        <span>{MATCH_I18N.tabTamilPorutham[lang] || MATCH_I18N.tabTamilPorutham.en}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalMatchTab('ashtakoota')}
                        className={`pb-2 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                          modalMatchTab === 'ashtakoota'
                            ? 'border-indigo-600 text-indigo-900 dark:text-indigo-300 font-bold'
                            : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                        }`}
                      >
                        <Heart className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{MATCH_I18N.tabAshtakoota[lang] || MATCH_I18N.tabAshtakoota.en}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalMatchTab('guja_dasha')}
                        className={`pb-2 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                          modalMatchTab === 'guja_dasha'
                            ? 'border-rose-600 text-rose-900 dark:text-rose-300 font-bold'
                            : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5 text-rose-600" />
                        <span>{MATCH_I18N.tabGujaDasha[lang] || MATCH_I18N.tabGujaDasha.en}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalMatchTab('rahu_ketu')}
                        className={`pb-2 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                          modalMatchTab === 'rahu_ketu'
                            ? 'border-teal-600 text-teal-900 dark:text-teal-300 font-bold'
                            : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 text-teal-600" />
                        <span>{MATCH_I18N.tabRahuKetu[lang] || MATCH_I18N.tabRahuKetu.en}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalMatchTab('paavasamyam')}
                        className={`pb-2 px-3 border-b-2 transition-all cursor-pointer flex items-center gap-1.5 ${
                          modalMatchTab === 'paavasamyam'
                            ? 'border-amber-600 text-amber-900 dark:text-amber-300 font-bold'
                            : 'border-transparent text-slate-500 dark:text-stone-400 hover:text-slate-700 dark:hover:text-stone-200'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
                        <span>{lang === 'ta' ? 'பாவசாம்யம்' : 'Paavasamyam'}</span>
                      </button>
                    </div>

                    {modalMatchTab === 'tamil' ? (
                      <TamilPoruthamCard matchReport={selectedMatchReq.matchReport} />
                    ) : modalMatchTab === 'guja_dasha' ? (
                      <GujaDashaChart matchReport={selectedMatchReq.matchReport} />
                    ) : modalMatchTab === 'rahu_ketu' ? (
                      <RahuKetuChart matchReport={selectedMatchReq.matchReport} />
                    ) : modalMatchTab === 'paavasamyam' ? (
                      <PaavasamyamMatchCard matchReport={selectedMatchReq.matchReport} />
                    ) : (
                      <div className="space-y-3 bg-amber-50/50 dark:bg-amber-950/30 p-4 rounded-xl border border-amber-200 dark:border-amber-800/50 text-xs">
                        <div className="flex justify-between items-center pb-2 border-b border-amber-200 dark:border-amber-800/50">
                          <div>
                            <span className="text-[10px] font-bold text-amber-900 dark:text-amber-300 uppercase tracking-wider block">
                              {lang === 'ta' ? 'கணினி கணித்த பொருத்தம்' : 'Engine Computed Compatibility'}
                            </span>
                            <span className="font-bold text-slate-800 dark:text-stone-200">
                              {(() => {
                                const raw = selectedMatchReq.matchReport.compatibility || '';
                                const loc = lang === 'ta'
                                  ? (/excellent/i.test(raw) ? 'உத்தமப் பொருத்தம்' : /good/i.test(raw) ? 'நல்ல பொருத்தம்' : /remed/i.test(raw) ? 'பரிகாரம் தேவை' : raw)
                                  : raw;
                                return `${loc} (${selectedMatchReq.matchReport.percentage}%)`;
                              })()}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-black text-amber-700 dark:text-amber-400">
                              {selectedMatchReq.matchReport.totalScore} / 36
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-stone-400 block">
                              {lang === 'ta' ? 'மொத்த குணங்கள்' : 'Total Gunas'}
                            </span>
                          </div>
                        </div>

                        {/* Compact 8 Kootas */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                          {selectedMatchReq.matchReport.kootas?.map((k, i) => {
                            const rawName = k.koota || k.name || '';
                            const kKey = rawName.toLowerCase().replace(/\s+/g, '');
                            const mappedKey = kKey.includes('grahamaitri') ? 'maitri' : kKey;
                            const locName = ASHTAKOOTA_I18N[mappedKey]?.name?.[lang] || rawName;
                            return (
                              <div key={i} className="bg-white dark:bg-[#1E1815] p-1.5 rounded-lg border border-amber-100 dark:border-amber-900/40 flex justify-between gap-1">
                                <span className="font-semibold text-slate-700 dark:text-stone-300">{locName}</span>
                                <span className="font-bold text-amber-800 dark:text-amber-300 shrink-0">{k.obtained}/{k.max ?? k.total}</span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Manglik status (Female/Bride Left, Male/Groom Right) */}
                        <div className="text-[11px] text-slate-700 dark:text-stone-300 pt-1 border-t border-amber-200 dark:border-amber-800/50 flex flex-col sm:flex-row justify-between gap-1">
                          <span><strong>{t('brideGirlLabel') || 'Bride'}:</strong> {selectedMatchReq.matchReport.manglik?.girl?.details}</span>
                          <span><strong>{t('groomBoyLabel') || 'Groom'}:</strong> {selectedMatchReq.matchReport.manglik?.boy?.details}</span>
                        </div>
                      </div>
                    )}

                    {/* Separate Title Section: Paavasamyam */}
                    <div className="pt-3 border-t border-amber-200 dark:border-stone-800 space-y-2">
                      <h5 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-amber-600" />
                        <span>{lang === 'ta' ? 'பாவசாம்யம் (தோஷ சமநிலை)' : 'Paavasamyam (Malefic Balance)'}</span>
                      </h5>
                      <PaavasamyamMatchCard matchReport={selectedMatchReq.matchReport} />
                    </div>

                    {/* Separate Title Section: Vainasigam (88th Pada Dosham) */}
                    <div className="pt-3 border-t border-amber-200 dark:border-stone-800 space-y-2">
                      <h5 className="text-xs sm:text-sm font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-rose-600" />
                        <span>{lang === 'ta' ? 'வைநாசிகம் (88-ம் பாத தோஷம்)' : 'Vainasigam (88th Pada Dosham)'}</span>
                      </h5>
                      <VainasigamMatchCard matchReport={selectedMatchReq.matchReport} />
                    </div>
                  </div>
                ) : (
                  <div className="p-3 text-center text-xs text-slate-500 dark:text-stone-400">Calculating matching matrix...</div>
                )}

                {/* Review Form */}
                <form onSubmit={handleSubmitReview} className="space-y-3 text-xs">
                  <div>
                    <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                      {t('astrologerVerdictOfficial')}
                    </label>
                    <select
                      value={reviewForm.verdict}
                      onChange={(e) => setReviewForm({ ...reviewForm, verdict: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-bold focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      <option value="Highly Recommended (Shubha Vivaha)">{t('verdictHighlyRecommended')}</option>
                      <option value="Recommended with Vedic Remedies">{t('verdictRecommendedWithRemedies')}</option>
                      <option value="Neutral / Proceed with Caution">{t('verdictNeutral')}</option>
                      <option value="Not Recommended (Inauspicious Dosha)">{t('verdictNotRecommended')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                      {t('expertSuggestionsHeading')}
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reviewForm.suggestions}
                      onChange={(e) => setReviewForm({ ...reviewForm, suggestions: e.target.value })}
                      placeholder={t('expertSuggestionsPlaceholder')}
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-3 text-slate-900 dark:text-stone-100 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="font-bold text-slate-900 dark:text-stone-100 block mb-1">
                      {t('prescribedRemediesReviewHeading')}
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={reviewForm.remedies}
                      onChange={(e) => setReviewForm({ ...reviewForm, remedies: e.target.value })}
                      placeholder={t('prescribedRemediesReviewPlaceholder')}
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-3 text-slate-900 dark:text-stone-100 leading-relaxed focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-stone-800 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handlePrintMatchRequest(selectedMatchReq, reviewForm)}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'முழு A4 அறிக்கை அச்சு' : 'Print Full A4 Report'}</span>
                    </button>
                    <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedMatchReq(null)}
                      className="px-4 py-2 rounded-xl text-slate-600 dark:text-stone-400 hover:text-slate-800 text-xs font-semibold cursor-pointer"
                    >
                      {t('cancelBtn')}
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold px-6 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer inline-flex items-center gap-1.5"
                    >
                      {submittingReview ? <Sparkles className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>{t('sendOfficialReviewBtn')}</span>
                    </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Off-screen A4 Printable Matchmaking Request Container */}
          {printMatchData?.req && (
            <div className="fixed left-[-9999px] top-0 pointer-events-none" aria-hidden="true">
              <MatchmakingRequestA4Print
                req={printMatchData.req}
                reviewDraft={printMatchData.reviewDraft}
                user={user}
                lang={lang}
              />
            </div>
          )}


        </div>
      )}

      {/* TAB 3: Referred Clients List */}
      {activeTab === 'referred' && (
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-stone-800 pb-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <span>👥</span> {t('referredNetworkTitle')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-stone-400">
                {t('registeredUsingCode')} <strong>{user?.referralCode}</strong>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={loadReferredClients}
                disabled={loadingReferred}
                className="px-2.5 py-1 text-xs font-bold text-slate-600 dark:text-stone-400 hover:text-indigo-600 bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 rounded-lg flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                title={lang === 'ta' ? 'பட்டியலைப் புதுப்பிக்க' : 'Refresh Referred Clients'}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReferred ? 'animate-spin text-indigo-600' : ''}`} />
                <span>{lang === 'ta' ? 'புதுப்பி' : 'Refresh'}</span>
              </button>
              <span className="text-xs font-bold text-amber-900 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/40 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/50">
                {referredData.clients.length} {t('totalClientsBadge')}
              </span>
            </div>
          </div>

          {(() => {
            const getClientCats = (cl) => (Array.isArray(cl.categories) && cl.categories.length ? cl.categories : [cl.clientCategory || 'horoscope']);
            const horoscopeClientsCount = referredData.clients.filter((cl) => getClientCats(cl).includes('horoscope')).length;
            const matchmakingClientsCount = referredData.clients.filter((cl) => getClientCats(cl).includes('matchmaking')).length;
            const q = referredSearchQuery.trim().toLowerCase();
            const qCompact = q.replace(/[\s-]+/g, '');
            const isGlobalCliSearch = /^cli\d{2,}$/i.test(qCompact);

            const baseClients = isGlobalCliSearch
              ? (() => {
                  const merged = [...referredGlobalMatches];
                  const seen = new Set(merged.map((m) => m.id || m.clientCode));
                  for (const cl of referredData.clients) {
                    const ccCompact = (cl.clientCode || '').replace(/[\s-]+/g, '').toLowerCase();
                    if (ccCompact && ccCompact.includes(qCompact) && !seen.has(cl.id || cl.clientCode)) {
                      seen.add(cl.id || cl.clientCode);
                      merged.push(cl);
                    }
                  }
                  return merged;
                })()
              : referredData.clients;

            const filteredReferredClients = baseClients.filter((cl) => {
              if (!isGlobalCliSearch && referredCategoryFilter !== 'all' && !getClientCats(cl).includes(referredCategoryFilter)) {
                return false;
              }
              if (q && !isGlobalCliSearch) {
                const hay = `${cl.clientCode || ''} ${cl.name || ''} ${cl.mobile || ''} ${cl.dobPlace || ''} ${cl.dob || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            return (
              <div className="space-y-3">
                {/* Category Differentiation Tabs + Global Client ID Search Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { id: 'all', label: lang === 'ta' ? `அனைத்தும் (${referredData.clients.length})` : `All Clients (${referredData.clients.length})` },
                      { id: 'horoscope', label: lang === 'ta' ? `ஜாதக வாடிக்கையாளர்கள் (${horoscopeClientsCount})` : `Horoscope Clients (${horoscopeClientsCount})` },
                      { id: 'matchmaking', label: lang === 'ta' ? `திருமணப் பொருத்த வாடிக்கையாளர்கள் (${matchmakingClientsCount})` : `Marriage Match Making Clients (${matchmakingClientsCount})` }
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setReferredCategoryFilter(tab.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          referredCategoryFilter === tab.id
                            ? (tab.id === 'matchmaking'
                                ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                                : 'bg-indigo-600 text-white border-indigo-600 shadow-xs')
                            : 'bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:bg-slate-100'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-72">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={referredSearchQuery}
                      onChange={(e) => setReferredSearchQuery(e.target.value)}
                      placeholder={lang === 'ta' ? 'Client ID (CLI-...), பெயர், மொபைல்...' : 'Search Client ID (CLI-...), Name, Mobile...'}
                      className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-xs font-medium text-slate-800 dark:text-stone-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                    />
                    {referredSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setReferredSearchQuery('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {referredError && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs text-rose-800 dark:text-rose-200">
                    <span>⚠️ {referredError}</span>
                    <button
                      type="button"
                      onClick={loadReferredClients}
                      className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                    >
                      {lang === 'ta' ? 'மீண்டும் முயற்சிக்க' : 'Retry'}
                    </button>
                  </div>
                )}

                {loadingReferred && referredData.clients.length === 0 ? (
                  <div className="text-center py-10 text-indigo-700 dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-2">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>{lang === 'ta' ? 'வாடிக்கையாளர் பட்டியல் ஏற்றப்படுகிறது...' : 'Loading your clients...'}</span>
                  </div>
                ) : filteredReferredClients.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs">
                    {referredSearchQuery
                      ? (lang === 'ta' ? 'பொருந்தும் வாடிக்கையாளர் கிடைக்கவில்லை.' : 'No matching client found.')
                      : t('noReferredClientsYet')}
                  </div>
                ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500 dark:text-stone-400 font-semibold">
                        <th className="py-2 px-2.5">Client ID</th>
                        <th className="py-2 px-2.5">{t('thClientName')}</th>
                        <th className="py-2 px-2.5">{lang === 'ta' ? 'வகை' : 'Category'}</th>
                        <th className="py-2 px-2.5">{t('thMobile')}</th>
                        <th className="py-2 px-2.5">{t('thDobTime')}</th>
                        <th className="py-2 px-2.5">{t('thBirthPlace')}</th>
                        <th className="py-2 px-2.5 text-right">{t('thAction')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                      {filteredReferredClients.slice(0, referredVisibleCount).map((cl) => {
                        const cats = getClientCats(cl);
                        return (
                        <tr key={cl.id} className="hover:bg-amber-50/40 dark:hover:bg-stone-800/70">
                          <td className="py-2.5 px-2.5 font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
                            <span className="bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/50 px-2 py-0.5 rounded-md">
                              {cl.clientCode || 'CLI-Client'}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 font-bold text-slate-900 dark:text-stone-100">{cl.name}</td>
                          <td className="py-2.5 px-2.5">
                            <div className="flex flex-wrap gap-1">
                              {cats.includes('horoscope') && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50">
                                  {lang === 'ta' ? 'ஜாதகம்' : 'Horoscope'}
                                </span>
                              )}
                              {cats.includes('matchmaking') && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50">
                                  {lang === 'ta' ? 'திருமணப் பொருத்தம்' : 'Match Making'}
                                </span>
                              )}
                            </div>
                          </td>
                      <td className="py-2.5 px-2.5 font-mono font-bold">
                        {cl.mobile ? (
                          <span className="text-amber-800 dark:text-amber-300">{cl.mobile}</span>
                        ) : (
                          <span className="text-slate-400 bg-slate-100 dark:bg-stone-800/80 border border-slate-200 dark:border-stone-700 px-1.5 py-0.5 rounded text-[10px] font-normal">
                            {lang === 'ta' ? 'எண் இல்லை' : 'No Mobile'}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-700 dark:text-stone-300">{formatDobDDMMYYYY(cl.dob)} ({cl.dobTime})</td>
                      <td className="py-2.5 px-2.5 text-slate-700 dark:text-stone-300">{cl.dobPlace || cl.nativePlace || cl.city}</td>
                      <td className="py-2.5 px-2.5 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* Edit button */}
                          <button
                            onClick={() => handleOpenEditClientModal(cl)}
                            className="bg-amber-500 hover:bg-amber-600 text-white px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                            title={lang === 'ta' ? 'விவரங்களைத் திருத்து & மொபைல் எண் சேர்க்க' : 'Edit Client Details & Add Mobile'}
                          >
                            <span>✏️</span>
                            <span>{lang === 'ta' ? 'திருத்து' : 'Edit'}</span>
                          </button>

                          {/* WhatsApp Credentials trigger */}
                          {cl.mobile ? (
                            <button
                              onClick={() => handleSendWhatsAppQuick(cl)}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                              title={lang === 'ta' ? 'வாட்ஸ்அப்பில் உள்நுழைவு விவரங்களை அனுப்புக' : 'Send WhatsApp Login Credentials'}
                            >
                              <span>📲</span>
                              <span>WhatsApp</span>
                            </button>
                          ) : null}

                          {/* Receipt */}
                          <button
                            onClick={() => handleViewClientReceipt(cl.id)}
                            className="bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-500 hover:text-white text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
                            title="Print / Share Official Registration Receipt"
                          >
                            <span>🧾</span>
                            <span>Receipt</span>
                          </button>

                          {/* View in Horoscope */}
                          <button
                            onClick={() => {
                              selectClient(cl);
                              refreshCalculations();
                              setActiveTab('horoscope');
                              handleSelectClient(cl.mobile || cl.clientCode || cl.id);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="bg-indigo-50 dark:bg-indigo-950/35 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/50 px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer"
                            title={lang === 'ta' ? 'ஜாதகத்தில் திறக்க' : 'Open Client in Horoscope'}
                          >
                            {lang === 'ta' ? 'பார்க்க' : 'View'}
                          </button>

                          {/* Delete referred client */}
                          <button
                            onClick={() => handleDeleteReferredClient(cl)}
                            disabled={deletingClientId === (cl.id || cl.clientCode || cl.mobile)}
                            className="bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-600 hover:text-white text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 px-2 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 disabled:opacity-50"
                            title={lang === 'ta' ? 'வாடிக்கையாளரை நீக்கு' : 'Delete Client'}
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>{lang === 'ta' ? 'நீக்கு' : 'Delete'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                        );
                      })}
                </tbody>
              </table>
              {filteredReferredClients.length > referredVisibleCount && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t border-slate-100 dark:border-stone-800 text-xs">
                  <span className="text-slate-500 dark:text-stone-400 font-medium">
                    {lang === 'ta'
                      ? `${filteredReferredClients.length} பேரில் ${Math.min(referredVisibleCount, filteredReferredClients.length)} வாடிக்கையாளர்கள் காட்டப்படுகிறார்கள்`
                      : `Showing ${Math.min(referredVisibleCount, filteredReferredClients.length)} of ${filteredReferredClients.length} clients`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReferredVisibleCount((v) => v + 50)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer transition-colors"
                    >
                      {lang === 'ta' ? '+50 மேலும் காட்டு' : 'Load 50 More'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReferredVisibleCount(filteredReferredClients.length)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold cursor-pointer transition-colors"
                    >
                      {lang === 'ta' ? `அனைத்தையும் காட்டு (${filteredReferredClients.length})` : `Show All (${filteredReferredClients.length})`}
                    </button>
                  </div>
                </div>
              )}
            </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB: Daily Panchangam */}
      {activeTab === 'panchangam' && <DailyPanchangam />}

      {/* TAB: Daily Rasi Palan (12 Rasis) */}
      {activeTab === 'rasi-palan' && <DailyRasiPalanView />}

      {/* TAB: Panchangam - Muhurtham */}
      {activeTab === 'muhurtham' && (
        <PanchangamMuhurthamSheet
          lang={lang}
          defaultLocation={{
            country: 'India',
            state: 'Tamil Nadu',
            city: user?.city || 'Chennai',
          }}
        />
      )}

      {/* TAB: Astrology Library */}
      {activeTab === 'library' && <AstrologyLibrary onNavigate={setActiveTab} />}

      {/* TAB: Subscription Plans */}
      {activeTab === 'subscriptions' && <RoleSubscriptionPlans />}

      {/* TAB: Private Feedback & Support */}
      {activeTab === 'feedback' && <FeedbackDesk />}

      {/* TAB: Prasannam (Horary) */}
      {activeTab === 'prasannam' && <PrasannamView />}

      {/* TAB: Legacy baby-naming route forwards into Numerology → Baby Naming */}
      {activeTab === 'baby-naming' && <NumerologyView initialTab="child" />}

      {/* TAB: Numerology (Name Correction, Baby Naming, Vehicle, Business, Mobile/House, Partner) */}
      {activeTab === 'numerology' && <NumerologyView />}

      {/* TAB: Puja & Spiritual Shop */}
      {(activeTab === 'shop' || activeTab === 'marketplace') && <PujaShopPanel />}
        </>
      )}

      {/* TAB 4: Astrologer Profile & 1-Pager Letterhead Branding Settings */}
      {activeTab === 'profile' && (
        <div className="space-y-4 sm:space-y-6">
          {/* Header Banner */}
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-indigo-600" />
                <span>{lang === 'ta' ? 'ஜோதிடர் சுயவிவரம் & 1-பேஜர் லெட்டர்ஹெட் அமைப்புகள்' : 'Edit Profile & 1-Pager Header Branding'}</span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                {lang === 'ta'
                  ? 'உங்கள் ஆலோசனை விவரங்கள், கட்டணம், நேரம் மற்றும் 1-பேஜர் அச்சு தலைப்பை நிர்வகிக்கவும்.'
                  : 'Manage your astrologer identity, consultation fee, working hours, specializations, and 1-Pager print letterhead.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleOnlineStatus}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isOnline
                    ? 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                    : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 border-slate-200 dark:border-stone-700'
                }`}
              >
                <Radio className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-600 animate-pulse' : 'text-slate-400'}`} />
                <span>{isOnline ? (lang === 'ta' ? 'ஆன்லைன் (செயலில்)' : 'Online') : (lang === 'ta' ? 'ஆஃப்லைன்' : 'Offline')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('horoscope_pagers')}
                className="px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800/50 bg-indigo-50 dark:bg-indigo-950/35 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-400 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{lang === 'ta' ? '1-பேஜர் ஜாதகம் பார்க்க' : 'Open 1-Pager View'}</span>
              </button>
            </div>
          </div>

          {/* Practice Overview & Quick Share KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-3.5 shadow-2xs">
              <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400 uppercase">{lang === 'ta' ? 'வாடிக்கையாளர்கள்' : 'Referred Clients'}</div>
              <div className="text-xl font-black text-indigo-700 dark:text-indigo-300 mt-1">{referredData.totalReferred}</div>
            </div>
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-3.5 shadow-2xs">
              <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400 uppercase">{lang === 'ta' ? 'முன்பதிவுகள்' : 'Appointments'}</div>
              <div className="text-xl font-black text-amber-700 dark:text-amber-300 mt-1">{appointments.length}</div>
            </div>
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-3.5 shadow-2xs">
              <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400 uppercase">{lang === 'ta' ? 'ஆலோசனைக் கட்டணம்' : 'Consultation Fee'}</div>
              <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-1">₹{profileForm.consultationFee || '500'}</div>
            </div>
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-3.5 shadow-2xs flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-bold text-slate-500 dark:text-stone-400 uppercase">{lang === 'ta' ? 'பரிந்துரை குறியீடு' : 'Referral Code'}</div>
                <div className="text-sm font-black font-mono text-[#7A1A22] dark:text-amber-300 mt-1">{user?.referralCode || 'JIT-ASTRO'}</div>
              </div>
              <button
                type="button"
                onClick={copyReferralCode}
                className="px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 text-xs font-bold text-amber-900 dark:text-amber-300 cursor-pointer flex items-center gap-1"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? (lang === 'ta' ? 'நகல்' : 'Copied') : (lang === 'ta' ? 'நகலெடு' : 'Copy')}</span>
              </button>
            </div>
          </div>

          {/* Form Grid */}
          <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
            {/* LEFT COLUMN: 1-Pager Letterhead Details */}
            <div className="lg:col-span-7 bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-stone-800 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-stone-100 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-amber-600" />
                    <span>{lang === 'ta' ? '1-பேஜர் ஜாதக தலைப்பு & முகவரி (Letterhead)' : '1-Pager Letterhead Branding Details'}</span>
                  </h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60">
                  {lang === 'ta' ? '1-பேஜர் இணைப்பு' : '1-Pager Synced'}
                </span>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>{lang === 'ta' ? 'தெய்வீக மந்திரம் / சுலோகம் (Invocation)' : 'Auspicious Invocation Line'}</span>
                  </label>
                  <input
                    type="text"
                    value={profileForm.pagerHeader.invocation || ''}
                    onChange={(e) => setProfileForm(prev => ({
                      ...prev,
                      pagerHeader: { ...prev.pagerHeader, invocation: e.target.value }
                    }))}
                    placeholder="|| Om Sri Ganeshayah Namaha ||"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs font-medium text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'ஜோதிட நிலையம் / நிறுவனம் (Line 1 - Large Title)' : 'Organization / Center Name (Line 1 Large)'}
                  </label>
                  <input
                    type="text"
                    value={profileForm.pagerHeader.line1}
                    onChange={(e) => setProfileForm(prev => ({
                      ...prev,
                      pagerHeader: { ...prev.pagerHeader, line1: e.target.value }
                    }))}
                    placeholder="Organization / Center Name (Optional)"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs font-bold text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'ஜோதிடர் பெயர்' : 'Astrologer Name'}
                  </label>
                  <input
                    type="text"
                    value={profileForm.pagerHeader.line2}
                    onChange={(e) => setProfileForm(prev => ({
                      ...prev,
                      pagerHeader: { ...prev.pagerHeader, line2: e.target.value }
                    }))}
                    placeholder="Center Name / Subtitle (Optional)"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs font-semibold text-slate-800 dark:text-stone-200 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'முதன்மை முகவரி & அஞ்சல் குறியீடு (Address Line 1)' : 'Primary Address & City (Address Line 1)'}
                    </label>
                    <input
                      type="text"
                      value={profileForm.pagerHeader.address1}
                      onChange={(e) => setProfileForm(prev => ({
                        ...prev,
                        pagerHeader: { ...prev.pagerHeader, address1: e.target.value }
                      }))}
                      placeholder="Salem, தமிழ்நாடு - 636001"
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-800 dark:text-stone-200 focus:bg-white focus:border-indigo-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'கிளைகள் / கூடுதல் முகவரி (Address Line 2)' : 'Branches / Secondary Address (Address Line 2)'}
                    </label>
                    <input
                      type="text"
                      value={profileForm.pagerHeader.address2}
                      onChange={(e) => setProfileForm(prev => ({
                        ...prev,
                        pagerHeader: { ...prev.pagerHeader, address2: e.target.value }
                      }))}
                      placeholder="Branches / Secondary Address (Optional)"
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-800 dark:text-stone-200 focus:bg-white focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'தொடர்பு விவரங்கள் (தொலைபேசி & மின்னஞ்சல்)' : 'Contact Details (Phone & Email Line)'}
                  </label>
                  <input
                    type="text"
                    value={profileForm.pagerHeader.phoneEmail}
                    onChange={(e) => setProfileForm(prev => ({
                      ...prev,
                      pagerHeader: { ...prev.pagerHeader, phoneEmail: e.target.value }
                    }))}
                    placeholder="Phone & Email Line (Optional)"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-800 dark:text-stone-200 focus:bg-white focus:border-indigo-500 transition-colors font-mono"
                  />
                </div>

                {/* Astrologer Logo Upload (Right Side of 1-Page Title) */}
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'ஜோதிடர் / நிலைய லோகோ படம் (வலது பக்கம்)' : 'Astrologer / Centre Logo Image (Right Side of Title)'}
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    {profileForm.pagerHeader.astrologerLogo ? (
                      <img
                        src={profileForm.pagerHeader.astrologerLogo}
                        alt="Astrologer Logo"
                        className="w-12 h-12 object-contain rounded-lg border border-slate-300 dark:border-stone-600 bg-white dark:bg-[#1E1815] p-1"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg border border-dashed border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-stone-900/70 flex items-center justify-center text-[10px] text-slate-400">
                        {lang === 'ta' ? 'லோகோ' : 'Logo'}
                      </div>
                    )}
                    <label className="px-3 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-900/40 hover:bg-amber-200 dark:hover:bg-amber-900/60 text-amber-950 dark:text-amber-200 font-bold text-xs cursor-pointer border border-amber-300 dark:border-amber-700/60 transition-colors">
                      <span>{lang === 'ta' ? 'படம் பதிவேற்றுக' : 'Upload Logo Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            const rawDataUrl = ev.target?.result || '';
                            if (!rawDataUrl || typeof window === 'undefined') return;
                            // Auto-resize letterhead logo to max 360x360 so DB & API stay ultra-fast (<40KB)
                            const img = new window.Image();
                            img.onload = () => {
                              try {
                                const maxDim = 360;
                                const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
                                const w = Math.max(1, Math.round(img.width * scale));
                                const h = Math.max(1, Math.round(img.height * scale));
                                const canvas = document.createElement('canvas');
                                canvas.width = w;
                                canvas.height = h;
                                const ctx = canvas.getContext('2d');
                                ctx.drawImage(img, 0, 0, w, h);
                                const compressed = canvas.toDataURL('image/webp', 0.86);
                                const finalUrl = compressed && compressed.length < rawDataUrl.length ? compressed : rawDataUrl;
                                setProfileForm(prev => ({
                                  ...prev,
                                  pagerHeader: { ...prev.pagerHeader, astrologerLogo: finalUrl }
                                }));
                              } catch {
                                setProfileForm(prev => ({
                                  ...prev,
                                  pagerHeader: { ...prev.pagerHeader, astrologerLogo: rawDataUrl }
                                }));
                              }
                            };
                            img.onerror = () => {
                              setProfileForm(prev => ({
                                ...prev,
                                pagerHeader: { ...prev.pagerHeader, astrologerLogo: rawDataUrl }
                              }));
                            };
                            img.src = rawDataUrl;
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    {profileForm.pagerHeader.astrologerLogo && (
                      <button
                        type="button"
                        onClick={() => setProfileForm(prev => ({
                          ...prev,
                          pagerHeader: { ...prev.pagerHeader, astrologerLogo: '' }
                        }))}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs border border-rose-200 cursor-pointer"
                      >
                        {lang === 'ta' ? 'நீக்கு' : 'Remove'}
                      </button>
                    )}

                  </div>
                </div>

                {/* REAL-TIME LIVE 1-PAGER HEADER PREVIEW BOX */}
                <div className="pt-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1.5 flex items-center gap-1.5">
                    <span>👁️</span>
                    <span>{lang === 'ta' ? '1-பேஜர் தாளில் தோன்றும் நேரடி முன்தோற்றம் (Live Header Preview):' : 'Live Preview as Printed on 1-Pager Sheet:'}</span>
                  </span>
                  <div className="border border-black p-2.5 rounded-xs bg-white text-black shadow-2xs font-serif min-h-[54px] space-y-1">
                    {profileForm.pagerHeader.invocation && (
                      <div className="text-[10px] font-black text-[#7A1A22] text-center tracking-widest">
                        {profileForm.pagerHeader.invocation}
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <img src="/astrojit-logo.webp" alt="AstroJit" className="h-10 w-auto object-contain shrink-0" />
                      <div className="flex-1 text-center space-y-0.5 min-w-0">
                        {profileForm.pagerHeader.line1 && (
                          <div className="text-sm sm:text-base font-black tracking-tight">
                            {profileForm.pagerHeader.line1}
                          </div>
                        )}
                        {profileForm.pagerHeader.line2 && (
                          <div className="text-xs font-bold">
                            {profileForm.pagerHeader.line2}
                          </div>
                        )}
                        {(profileForm.pagerHeader.address1 || profileForm.pagerHeader.address2) && (
                          <div className="text-[10px] text-stone-700 leading-tight">
                            {profileForm.pagerHeader.address1}{profileForm.pagerHeader.address1 && profileForm.pagerHeader.address2 ? ' • ' : ''}{profileForm.pagerHeader.address2}
                          </div>
                        )}
                        {profileForm.pagerHeader.phoneEmail && (
                          <div className="text-[9.5px] font-mono font-semibold text-stone-800">
                            {profileForm.pagerHeader.phoneEmail}
                          </div>
                        )}
                        {!profileForm.pagerHeader.line1 && !profileForm.pagerHeader.line2 && !profileForm.pagerHeader.address1 && !profileForm.pagerHeader.address2 && !profileForm.pagerHeader.phoneEmail && (
                          <div className="text-xs text-stone-400 italic py-1">
                            {lang === 'ta' ? '(விவரங்கள் எதுவும் உள்ளிடப்படவில்லை - வெற்றுத் தாள்)' : '(No letterhead details entered - will be blank)'}
                          </div>
                        )}
                      </div>
                      {profileForm.pagerHeader.astrologerLogo ? (
                        <img src={profileForm.pagerHeader.astrologerLogo} alt="Astrologer Logo" className="w-10 h-10 object-contain rounded border border-black/30 p-0.5 shrink-0" />
                      ) : (
                        <div className="w-10 h-10 shrink-0" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Letterhead Feedback & Actions (Reset Defaults + Apply to Printout) */}
                {letterheadSuccessMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700/60 text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{letterheadSuccessMsg}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
                  <button
                    type="button"
                    onClick={handleResetLetterheadDefaults}
                    className="px-3 py-2 text-xs font-bold text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'இயல்புநிலைக்கு மீட்டமை' : 'Reset Defaults'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveProfile()}
                    disabled={savingProfile}
                    className="px-4 py-2 text-xs font-bold text-white bg-[#7A1A22] hover:bg-[#92202a] rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {savingProfile
                        ? (lang === 'ta' ? 'சேமிக்கிறது...' : 'Saving...')
                        : (lang === 'ta' ? 'சேமித்து அச்சுக்கு செயல்படுத்து' : 'Save & Apply to Printout')}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Personal & Professional Profile */}
            <div className="lg:col-span-5 bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="border-b border-slate-100 dark:border-stone-800 pb-3">
                <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-stone-100 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  <span>{lang === 'ta' ? 'ஜோதிடர் சுயவிவரம் & அலுவலகம்' : 'Astrologer Professional Details'}</span>
                </h3>
              </div>

              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'ஜோதிடர் / நிறுவனப் பெயர்' : 'Astrologer / Firm Name'}
                  </label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs font-bold text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'கைபேசி எண் (Mobile)' : 'Mobile (User ID)'}
                    </label>
                    <input
                      type="text"
                      disabled
                      value={profileForm.mobile}
                      className="w-full bg-slate-100 dark:bg-stone-800/80 border border-slate-200 dark:border-stone-700 rounded-xl p-2.5 text-xs font-mono text-slate-600 dark:text-stone-400 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'மின்னஞ்சல் (Email)' : 'Email'}
                    </label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, email: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'அனுபவம் (Experience)' : 'Experience'}
                    </label>
                    <SelectOrOther
                      value={profileForm.experience}
                      onChange={(val) => setProfileForm(prev => ({ ...prev, experience: val }))}
                      options={ASTROLOGER_EXPERIENCE_OPTIONS}
                      lang={lang}
                      placeholder={lang === 'ta' ? 'அனுபவம் தேர்ந்தெடுக்க...' : 'Select Experience...'}
                      otherPlaceholder={lang === 'ta' ? 'எ.கா: 22 ஆண்டுகள்' : 'e.g. 22 Years'}
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'பேசும் மொழிகள் (பலவற்றைத் தேர்ந்தெடுக்கலாம்)' : 'Languages Spoken (Select multiple from list)'}
                      {profileForm.languages && (
                        <span className="ml-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                          ({String(profileForm.languages).split(',').map((s) => s.trim()).filter(Boolean).length} {lang === 'ta' ? 'தேர்வு' : 'selected'})
                        </span>
                      )}
                    </label>
                    <MultiSelectChips
                      value={profileForm.languages}
                      onChange={(val) => setProfileForm(prev => ({ ...prev, languages: val }))}
                      options={ASTROLOGER_LANGUAGE_OPTIONS}
                      lang={lang}
                      accent="emerald"
                      compact
                      customPlaceholder={lang === 'ta' ? 'மற்ற மொழி சேர்...' : 'Add another language...'}
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'அலுவலக முகவரி (Office Address)' : 'Office / Chamber Address'}
                  </label>
                  <textarea
                    rows={2}
                    value={profileForm.address}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'சுயவிவரக் குறிப்பு (Bio)' : 'Professional Bio'}
                  </label>
                  <textarea
                    rows={2}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, bio: e.target.value }))}
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Practice Fee, Duration & Working Hours */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-stone-800">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'ஆலோசனைக் கட்டணம் (₹)' : 'Consultation Fee (₹)'}
                    </label>
                    <input
                      type="text"
                      value={profileForm.consultationFee}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, consultationFee: e.target.value }))}
                      placeholder="500"
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                      {lang === 'ta' ? 'ஆலோசனை நேரம்' : 'Session Duration'}
                    </label>
                    <select
                      value={profileForm.consultationDuration}
                      onChange={(e) => setProfileForm(prev => ({ ...prev, consultationDuration: e.target.value }))}
                      className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                    >
                      <option value="15 mins">15 mins</option>
                      <option value="30 mins">30 mins</option>
                      <option value="45 mins">45 mins</option>
                      <option value="60 mins">60 mins</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                    {lang === 'ta' ? 'அலுவலக வேலை நேரம்' : 'Working Hours & Days'}
                  </label>
                  <input
                    type="text"
                    value={profileForm.workingHours}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, workingHours: e.target.value }))}
                    placeholder="09:00 AM - 08:00 PM (Mon - Sat)"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-indigo-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1 flex items-center gap-1.5">
                    <Video className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{lang === 'ta' ? 'கூகுள் மீட் இணைப்பு / ID (வீடியோ ஆலோசனை)' : 'Google Meet Link / Meeting ID (Video Consultation)'}</span>
                  </label>
                  <input
                    type="text"
                    value={profileForm.googleMeetLink}
                    onChange={(e) => setProfileForm(prev => ({ ...prev, googleMeetLink: e.target.value }))}
                    placeholder="https://meet.google.com/abc-defg-hij or abc-defg-hij"
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl p-2.5 text-xs text-slate-900 dark:text-stone-100 focus:bg-white focus:border-emerald-500 transition-colors font-mono"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-stone-400 mt-1">
                    {lang === 'ta'
                      ? 'ஆன்லைன் வீடியோ ஆலோசனைகளின் போது உங்கள் மற்றும் வாடிக்கையாளரின் அறையில் இந்த Google Meet இணைப்பு திறக்கப்படும்.'
                      : 'Used in Consultations & Appointments for both you and your client to join Google Meet.'}
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1.5">
                    {lang === 'ta' ? 'சிறப்புப் பிரிவுகள் (பலவற்றைத் தேர்ந்தெடுக்கலாம்)' : 'Astrology Specializations (Select multiple from list)'}
                    {Array.isArray(profileForm.specializations) && profileForm.specializations.length > 0 && (
                      <span className="ml-1.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-400">
                        ({profileForm.specializations.length} {lang === 'ta' ? 'தேர்வு' : 'selected'})
                      </span>
                    )}
                  </label>
                  <MultiSelectChips
                    value={profileForm.specializations || []}
                    onChange={(val) =>
                      setProfileForm((prev) => ({
                        ...prev,
                        specializations: String(val || '')
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    options={ASTROLOGER_SPECIALIZATION_OPTIONS}
                    lang={lang}
                    accent="indigo"
                    compact
                    customPlaceholder={lang === 'ta' ? 'மற்ற சிறப்புத் துறை சேர்...' : 'Add another specialization...'}
                  />
                </div>
              </div>
            </div>

            {/* FULL WIDTH ACTION FOOTER */}
            <div className="lg:col-span-12 bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {profileSuccessMsg && (
                  <span className="text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 px-3 py-1.5 rounded-xl flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>{profileSuccessMsg}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2 shadow-xs disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {savingProfile
                      ? (lang === 'ta' ? 'சேமிக்கிறது...' : 'Saving...')
                      : (lang === 'ta' ? 'சுயவிவரம் & 1-பேஜர் சேமிக்க' : 'Save Profile & 1-Pager Header')}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Astrologer Edit Client Particulars & Trigger WhatsApp Modal */}
      {editingClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#1E1815] rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-stone-200 dark:border-stone-700">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-4 border-b border-stone-100 dark:border-stone-800 bg-[#FAF7F2] rounded-t-2xl">
              <div>
                <h3 className="text-base font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
                  <span>✏️</span>
                  <span>{lang === 'ta' ? 'வாடிக்கையாளர் விவரங்களைத் திருத்து' : 'Edit Client Profile & Login'}</span>
                </h3>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Client ID: <span className="font-mono font-bold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-200 dark:border-indigo-800/50 px-1.5 py-0.5 rounded">{editingClient.clientCode || 'CLI-Client'}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="text-stone-400 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-200 dark:hover:bg-stone-700 text-lg transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-5 space-y-3.5 text-xs">
              {editClientSuccessMsg && (
                <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 rounded-xl font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{editClientSuccessMsg}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Full Name */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'முழு பெயர் *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    value={editClientForm.name}
                    onChange={(e) => setEditClientForm({ ...editClientForm, name: e.target.value })}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none"
                    placeholder="Full Name"
                    required
                  />
                </div>

                {/* Mobile Number */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'வாடிக்கையாளர் மொபைல் (10 இலக்கம்)' : 'Client Mobile No. (10 Digits)'}
                  </label>
                  <div className="flex">
                    <span className="bg-stone-200 px-2.5 py-2 rounded-l-xl text-xs font-bold text-stone-600 dark:text-stone-400 border border-r-0 border-stone-300 dark:border-stone-600">
                      +91
                    </span>
                    <input
                      type="tel"
                      maxLength={10}
                      value={editClientForm.mobile}
                      onChange={(e) => setEditClientForm({ ...editClientForm, mobile: clean10DigitMobile(e.target.value) })}
                      className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-r-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-mono font-bold focus:outline-none"
                      placeholder="10-digit mobile"
                    />
                  </div>
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 block">
                    {lang === 'ta' ? 'உள்நுழைவு பயனர்பெயராகவும் வாட்ஸ்அப்பிற்கும் பயன்படும்.' : 'Used as login username & for WhatsApp.'}
                  </span>
                </div>

                {/* Password */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'போர்ட்டல் கடவுச்சொல்' : 'Client Portal Password'}
                  </label>
                  <input
                    type="text"
                    value={editClientForm.password}
                    onChange={(e) => setEditClientForm({ ...editClientForm, password: e.target.value })}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-mono font-bold focus:outline-none"
                    placeholder="Client@123"
                  />
                  <span className="text-[10px] text-stone-500 dark:text-stone-400 mt-0.5 block">
                    {lang === 'ta' ? 'வாடிக்கையாளரின் ஆரம்ப கடவுச்சொல்.' : 'Initial password for client login.'}
                  </span>
                </div>

                {/* Gender */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'பாலினம்' : 'Gender'}
                  </label>
                  <select
                    value={editClientForm.gender}
                    onChange={(e) => {
                      const nextGender = e.target.value;
                      setEditClientForm({
                        ...editClientForm,
                        gender: nextGender,
                        maritalStatus: isMaritalStatusEligible(editClientForm.dob, nextGender)
                          ? editClientForm.maritalStatus
                          : '',
                      });
                    }}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none cursor-pointer"
                  >
                    <option value="male">{lang === 'ta' ? 'ஆண் (Male)' : 'Male'}</option>
                    <option value="female">{lang === 'ta' ? 'பெண் (Female)' : 'Female'}</option>
                  </select>
                </div>

                {/* Optional Marital Status (Female 18–60 / Male 21–60 only) */}
                {isMaritalStatusEligible(editClientForm.dob, editClientForm.gender || 'male') && (
                  <div>
                    <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                      {lang === 'ta' ? 'திருமண நிலை (விருப்பம்)' : 'Marital Status (Optional)'}
                    </label>
                    <select
                      value={normalizeMaritalStatus(editClientForm.maritalStatus)}
                      onChange={(e) => setEditClientForm({ ...editClientForm, maritalStatus: e.target.value })}
                      className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none cursor-pointer"
                    >
                      <option value="">{lang === 'ta' ? '-- குறிப்பிடவில்லை --' : '-- Not Specified --'}</option>
                      <option value="unmarried">{lang === 'ta' ? 'திருமணமாகாதவர் (Unmarried)' : 'Unmarried'}</option>
                      <option value="married">{lang === 'ta' ? 'திருமணமானவர் (Married)' : 'Married'}</option>
                    </select>
                  </div>
                )}

                {/* Native Place */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'சொந்த ஊர்' : 'Native Place'}
                  </label>
                  <GlobalCitySearchInput
                    value={editClientForm.nativePlace}
                    onChangeText={(txt) => setEditClientForm({ ...editClientForm, nativePlace: txt })}
                    onSelectCity={(c) => setEditClientForm({ ...editClientForm, nativePlace: c.name })}
                    placeholder={lang === 'ta' ? 'சொந்த ஊரைத் தேர்ந்தெடுக்கவும்...' : 'Select or search native place...'}
                    accent="amber"
                    showCoordBadge={false}
                    lang={lang}
                  />
                </div>

                {/* DOB */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'பிறந்த தேதி' : 'Date of Birth'}
                  </label>
                  <input
                    type="date"
                    max={getTodayIsoLocal()}
                    value={editClientForm.dob}
                    onChange={(e) => {
                      if (isFutureDob(e.target.value)) return;
                      const nextDob = e.target.value;
                      setEditClientForm({
                        ...editClientForm,
                        dob: nextDob,
                        maritalStatus: isMaritalStatusEligible(nextDob, editClientForm.gender || 'male')
                          ? editClientForm.maritalStatus
                          : '',
                      });
                    }}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none"
                  />
                </div>

                {/* Birth Time */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'பிறந்த நேரம்' : 'Birth Time (HH:MM / AM/PM)'}
                  </label>
                  <input
                    type="text"
                    value={editClientForm.dobTime}
                    onChange={(e) => setEditClientForm({ ...editClientForm, dobTime: e.target.value })}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none"
                    placeholder="e.g. 05:15:00 AM"
                  />
                </div>

                {/* Birth Place */}
                <div className="sm:col-span-2">
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'பிறந்த இடம்' : 'Birth Place / City'}
                  </label>
                  <GlobalCitySearchInput
                    value={editClientForm.dobPlace}
                    lat={editClientForm.lat}
                    lon={editClientForm.lon}
                    onChangeText={(txt) => setEditClientForm({ ...editClientForm, dobPlace: txt })}
                    onSelectCity={(c) =>
                      setEditClientForm({
                        ...editClientForm,
                        dobPlace: c.name,
                        lat: c.lat,
                        lon: c.lon,
                      })
                    }
                    placeholder={lang === 'ta' ? 'பிறந்த நகரத்தைத் தேர்ந்தெடுக்கவும் (எ.கா. Hosur, Chennai)...' : 'Select or search birth city (e.g. Hosur, Chennai, London)...'}
                    accent="amber"
                    lang={lang}
                  />
                </div>

                {/* Father's Name */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'தந்தை பெயர்' : "Father's Name"}
                  </label>
                  <input
                    type="text"
                    value={editClientForm.fatherName}
                    onChange={(e) => setEditClientForm({ ...editClientForm, fatherName: e.target.value })}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none"
                    placeholder="Father's Name"
                  />
                </div>

                {/* Mother's Name */}
                <div>
                  <label className="block font-bold text-stone-800 dark:text-stone-200 mb-1">
                    {lang === 'ta' ? 'தாய் பெயர்' : "Mother's Name"}
                  </label>
                  <input
                    type="text"
                    value={editClientForm.motherName}
                    onChange={(e) => setEditClientForm({ ...editClientForm, motherName: e.target.value })}
                    className="w-full bg-[#FAF6EF] dark:bg-[#1A1513] border border-stone-300 dark:border-stone-600 rounded-xl px-3 py-2 text-stone-900 dark:text-stone-100 font-bold focus:outline-none"
                    placeholder="Mother's Name"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-900/70 rounded-b-2xl flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingClient(null)}
                className="px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-600 text-stone-700 dark:text-stone-300 font-bold text-xs hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
              >
                {lang === 'ta' ? 'ரத்து செய்' : 'Cancel'}
              </button>

              <button
                type="button"
                onClick={() => handleSaveEditClient(false)}
                disabled={savingEditClient}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                {savingEditClient ? (lang === 'ta' ? 'சேமிக்கிறது...' : 'Saving...') : (lang === 'ta' ? 'மாற்றங்களைச் சேமிக்க' : 'Save Changes')}
              </button>

              <button
                type="button"
                onClick={() => handleSaveEditClient(true)}
                disabled={savingEditClient}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                title="Save client details and open WhatsApp with login credentials"
              >
                <span>📲</span>
                <span>{lang === 'ta' ? 'சேமித்து வாட்ஸ்அப் அனுப்ப' : 'Save & Send WhatsApp'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official Client Registration Acknowledgement Receipt Modal */}
      {selectedReceiptForModal && (
        <ClientRegistrationReceiptModal
          receipt={selectedReceiptForModal}
          onClose={() => setSelectedReceiptForModal(null)}
        />
      )}
      {activeConsultationRoom && (
        <ConsultationRoomModal
          appointment={activeConsultationRoom}
          currentUser={user}
          lang={lang}
          onClose={() => setActiveConsultationRoom(null)}
        />
      )}
    </div>
  );
}
