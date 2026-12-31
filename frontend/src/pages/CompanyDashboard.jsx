import React, { useState, useEffect } from 'react';
import {
  Shield, Users, Compass, Store, ShoppingBag, FileText, Search, Sparkles,
  Building2, UserCheck, CheckCircle2, Heart, ShieldCheck, Trash2, Eye, X,
  Filter, Phone, MapPin, Briefcase, GraduationCap, Calendar, Award, Download,
  UserPlus, Key, Lock, Unlock, Crown, Edit3, Copy, Check, Share2, RefreshCw, AlertTriangle, Wallet, ArrowLeftRight, Sliders
} from 'lucide-react';
import { API } from '../api';
import { formatDobDDMMYYYY, formatTime12Hour } from '../utils/dateUtils';
import { toEnglishName } from '../utils/transliterateToEnglish';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { getMatrimonyPhoto, handleMatrimonyPhotoError } from '../utils/matrimonyPhoto';
import {
  RevenuePayoutsPanel,
  CompanyAppointmentsPanel,
  CompanyOrdersPanel,
  BroadcastAlertsPanel,
  DataBackupExportPanel
} from '../components/AdminOperationsPanels';
import { useClientBirth } from '../context/ClientBirthContext';
import { MultiSelectChips, SelectOrOther } from '../components/MatrimonySelectControls';
import {
  ASTROLOGER_SPECIALIZATION_OPTIONS,
  ASTROLOGER_LANGUAGE_OPTIONS,
  ASTROLOGER_EXPERIENCE_OPTIONS,
} from '../utils/matrimonyOptions';
import HoroscopeHub from '../components/HoroscopeHub';
import FeedbackDesk from '../components/FeedbackDesk';
import ActivityLogsPanel from '../components/ActivityLogsPanel';
import AdManagerPanel from '../components/AdManagerPanel';
import NumerologyView from '../components/NumerologyView';
import SubscriptionPlansPanel from '../components/SubscriptionPlansPanel';
import SubscriberCustomLimitsModal from '../components/SubscriberCustomLimitsModal';
import AstrologerFeedbackManagerPanel from '../components/AstrologerFeedbackManagerPanel';
import DailyPanchangam from '../components/DailyPanchangam';
import DailyRasiPalanView from '../components/DailyRasiPalanView';
import KundliMatchmaking from '../components/KundliMatchmaking';
import PanchangamMuhurthamSheet from '../components/PanchangamMuhurthamSheet';
import PrasannamView from '../components/PrasannamView';
import MedicalAstrologyView from '../components/MedicalAstrologyView';
import CareerGuidanceView from '../components/CareerGuidanceView';
import BusinessGuidanceView from '../components/BusinessGuidanceView';
import FinanceGuidanceView from '../components/FinanceGuidanceView';
import EducationGuidanceView from '../components/EducationGuidanceView';
import MarriageGuidanceView from '../components/MarriageGuidanceView';
import VastuShastramView from '../components/VastuShastramView';
import ManaiyadiShastramView from '../components/ManaiyadiShastramView';
import MatrimonySuperAdminSuite from '../components/MatrimonySuperAdminSuite';
import AdminPlanAssignModal from '../components/AdminPlanAssignModal';
import BirthDetailsIntakeCard from '../components/BirthDetailsIntakeCard';
import AstrologyLibrary from '../components/AstrologyLibrary';
import WhatsappFormatPanel from '../components/WhatsappFormatPanel';
import CouponsReferralsPanel from '../components/CouponsReferralsPanel';
import FestivalGreetingsManagerPanel from '../components/FestivalGreetingsManagerPanel';
import LocationHierarchyInput from '../components/LocationHierarchyInput';

export default function CompanyDashboard({ activeTab: propTab, onTabChange }) {
  const { user } = useAuth();
  const isSuperAdmin = user?.adminLevel !== 'admin';
  const { lang, t } = useLang();
  const { activeBirthData, calculatedHoroscope, refreshCalculations } = useClientBirth();
  const [internalTab, setInternalTab] = useState('overview');
  const activeTab = propTab || internalTab;
  const setActiveTab = (tab) => {
    setInternalTab(tab);
    if (onTabChange) onTabChange(tab);
  };
  const [overview, setOverview] = useState(null);
  const [clients, setClients] = useState([]);
  const [clientCategoryFilter, setClientCategoryFilter] = useState('all'); // 'all' | 'horoscope' | 'matchmaking'
  const [clientSearchQuery, setClientSearchQuery] = useState('');
  const [clientGenderFilter, setClientGenderFilter] = useState('all'); // 'all' | 'male' | 'female'
  const [clientReferralFilter, setClientReferralFilter] = useState('all'); // 'all' | 'direct' | 'referred' | <referralCode>
  const [clientPlanFilter, setClientPlanFilter] = useState('all'); // 'all' | 'active' | 'expired' | 'none' | plan:<name>
  const [clientPlaceFilter, setClientPlaceFilter] = useState('all');
  const [clientAgeFilter, setClientAgeFilter] = useState('all'); // 'all' | 'u18' | '18-25' | '26-35' | '36-50' | '50+'
  const [clientJoinedFilter, setClientJoinedFilter] = useState('all'); // 'all' | 'today' | '7d' | '30d' | 'year'
  const [clientMobileFilter, setClientMobileFilter] = useState('all'); // 'all' | 'with' | 'without'
  const [clientSortBy, setClientSortBy] = useState('newest'); // 'newest' | 'oldest' | 'name_asc' | 'age_asc' | 'age_desc'
  const [astrologers, setAstrologers] = useState([]);
  const [astroSearchQuery, setAstroSearchQuery] = useState('');
  const [astroTypeFilter, setAstroTypeFilter] = useState('all'); // 'all' | 'individual' | 'company'
  const [astroPlanFilter, setAstroPlanFilter] = useState('all'); // 'all' | 'active' | 'expired' | 'none' | plan:<name>
  const [astroStatusFilter, setAstroStatusFilter] = useState('all'); // 'all' | 'online' | 'offline' | 'verified' | 'unverified'
  const [astroSpecFilter, setAstroSpecFilter] = useState('all');
  const [astroLocationFilter, setAstroLocationFilter] = useState('all');
  const [astroLangFilter, setAstroLangFilter] = useState('all');
  const [astroReferralFilter, setAstroReferralFilter] = useState('all'); // 'all' | 'has' | 'top5' | 'none'
  const [astroSortBy, setAstroSortBy] = useState('newest'); // 'newest' | 'referrals_desc' | 'name_asc' | 'rating_desc'
  const [vendors, setVendors] = useState([]);
  const [products, setProducts] = useState([]);
  const [matrimonyProfiles, setMatrimonyProfiles] = useState([]);
  const [companyAdmins, setCompanyAdmins] = useState([]);
  const [adminForm, setAdminForm] = useState({
    name: '',
    username: '',
    mobile: '',
    email: '',
    password: '',
    adminLevel: 'admin',
  });
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminErrorMsg, setAdminErrorMsg] = useState('');
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [editAdminForm, setEditAdminForm] = useState({
    name: '',
    mobile: '',
    email: '',
    adminLevel: 'admin',
    status: 'active',
    password: '',
  });
  const [matrimonySearch, setMatrimonySearch] = useState('');
  const [matrimonyFilter, setMatrimonyFilter] = useState('all');
  const [selectedMatrimonyProfile, setSelectedMatrimonyProfile] = useState(null);
  const [planAssignTarget, setPlanAssignTarget] = useState(null);
  const [customLimitsTarget, setCustomLimitsTarget] = useState(null);
  const [selectedAstrologer, setSelectedAstrologer] = useState(null);
  const [selectedVendor, setSelectedVendor] = useState(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [waWallet, setWaWallet] = useState(null);
  const [editingWaWallet, setEditingWaWallet] = useState(false);
  const [waWalletBalanceInput, setWaWalletBalanceInput] = useState('49.32');
  const [waWalletThresholdInput, setWaWalletThresholdInput] = useState('10');
  const [savingWaWallet, setSavingWaWallet] = useState(false);

  // Super Admin Direct Registration (Astrologer / Client) + Credential Sharing
  const [registerModalRole, setRegisterModalRole] = useState(null); // null | 'astrologer' | 'client'
  const [registerForm, setRegisterForm] = useState({
    type: 'individual',
    name: '',
    contactPerson: '',
    gender: 'male',
    mobile: '',
    password: '',
    email: '',
    address: '',
    city: '',
    state: 'Tamil Nadu',
    country: 'India',
    lat: null,
    lon: null,
    specializations: 'Vedic Astrology, Marriage Match Making',
    experience: '5+ Years',
    languages: 'English, Tamil',
    bio: '',
    gstNumber: '',
    dob: '',
    dobTime: '',
    dobPlace: '',
    fatherName: '',
    motherName: '',
    astrologerReferralCode: '',
  });
  const [registeringUser, setRegisteringUser] = useState(false);
  const [registerError, setRegisterError] = useState('');
  const [createdCredentials, setCreatedCredentials] = useState(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  const DEFAULT_CREDENTIAL_TEMPLATE = [
    '🙏 Welcome to Astrojit!',
    '',
    'Your {{role}} account has been registered.',
    '',
    '👤 Name: {{name}}',
    '🆔 {{idLabel}}: {{idValue}}',
    '📱 Login Mobile / Username: {{username}}',
    '🔑 Password: {{password}}',
    '🌐 Login Portal: {{loginUrl}}',
    '',
    'Please log in using the {{role}} portal at {{loginUrl}}.',
  ].join('\n');

  const [credentialTemplate, setCredentialTemplate] = useState(() => {
    try {
      return localStorage.getItem('astrojit_superadmin_credential_template') || DEFAULT_CREDENTIAL_TEMPLATE;
    } catch {
      return DEFAULT_CREDENTIAL_TEMPLATE;
    }
  });
  const [editingTemplateMode, setEditingTemplateMode] = useState(false);
  const [templateDraft, setTemplateDraft] = useState('');
  const [editableShareMessage, setEditableShareMessage] = useState('');
  const [templateSavedBadge, setTemplateSavedBadge] = useState(false);

  const [selectedClientMobile, setSelectedClientMobile] = useState(null);
  const [clientProfile, setClientProfile] = useState(null);
  const [clientNotes, setClientNotes] = useState([]);
  const [loadingClient, setLoadingClient] = useState(false);

  // Client-to-Astrologer Mapping (Single Assign/Reassign & Bulk Selection — Admin & Super Admin)
  const [selectedClientIds, setSelectedClientIds] = useState([]);
  const [selectedAstroIds, setSelectedAstroIds] = useState([]);
  const [astroPlanFeedback, setAstroPlanFeedback] = useState(null); // { type: 'success' | 'error', text: string }
  const [assignModalState, setAssignModalState] = useState(null); // null | { mode: 'single', client } | { mode: 'bulk', clients: [...] }
  const [assignTargetAstroId, setAssignTargetAstroId] = useState('');
  const [assignAstroSearch, setAssignAstroSearch] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [assignModalError, setAssignModalError] = useState('');
  const [assignFeedback, setAssignFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const resolveClientMappedAstroId = (cl) => {
    if (!cl) return '';
    if (cl.assignedAstrologerId) return cl.assignedAstrologerId;
    const idCand = cl.referredByAstrologerId || cl.registeredByAstrologerId || cl.defaultAstrologerId || cl.astrologerId;
    if (idCand && idCand !== 'admin-jit') {
      const matched = astrologers.find((a) => a.id === idCand);
      if (matched) return matched.id;
    }
    const code = String(cl.astrologerReferralCode || '').trim().toUpperCase();
    if (code) {
      const matchedByCode = astrologers.find((a) => String(a.referralCode || '').trim().toUpperCase() === code);
      if (matchedByCode) return matchedByCode.id;
    }
    return '';
  };

  const toggleSelectClientId = (cid) => {
    if (!cid) return;
    setSelectedClientIds((prev) => (prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]));
  };

  const toggleSelectAstroId = (aid) => {
    if (!aid) return;
    setSelectedAstroIds((prev) => (prev.includes(aid) ? prev.filter((id) => id !== aid) : [...prev, aid]));
  };

  const openSingleAssignModal = (clientObj) => {
    if (!clientObj) return;
    const currentId = resolveClientMappedAstroId(clientObj);
    setAssignModalState({ mode: 'single', client: clientObj });
    setAssignTargetAstroId(currentId || 'direct');
    setAssignAstroSearch('');
    setAssignNote('');
    setAssignModalError('');
  };

  const openBulkAssignModal = (clientList) => {
    if (!Array.isArray(clientList) || clientList.length === 0) return;
    setAssignModalState({ mode: 'bulk', clients: clientList });
    setAssignTargetAstroId('');
    setAssignAstroSearch('');
    setAssignNote('');
    setAssignModalError('');
  };

  const handleSubmitClientAssignment = async () => {
    if (!assignModalState) return;
    if (!assignTargetAstroId) {
      setAssignModalError(tr('Please select a target astrologer or Direct from the list.', 'பட்டியலிலிருந்து ஒரு ஜோதிடர் அல்லது நேரடி என்பதைத் தேர்ந்தெடுக்கவும்.'));
      return;
    }
    setAssignSubmitting(true);
    setAssignModalError('');
    try {
      const targetPayload = assignTargetAstroId === 'direct' ? 'direct' : assignTargetAstroId;
      let resMsg = '';
      if (assignModalState.mode === 'single') {
        const targetClient = assignModalState.client;
        const cid = targetClient.id || targetClient.clientCode || targetClient.mobile;
        const res = await API.assignCompanyClientAstrologer(cid, {
          astrologerId: targetPayload,
          note: assignNote.trim(),
        });
        resMsg = res?.message || tr('Client mapped successfully.', 'வாடிக்கையாளர் வெற்றிகரமாக இணைக்கப்பட்டார்.');
      } else {
        const ids = assignModalState.clients.map((c) => c.id || c.clientCode || c.mobile).filter(Boolean);
        const res = await API.bulkAssignCompanyClientsAstrologer({
          clientIds: ids,
          astrologerId: targetPayload,
          note: assignNote.trim(),
        });
        resMsg = res?.message || tr(`Mapped ${ids.length} clients successfully.`, `${ids.length} வாடிக்கையாளர்கள் வெற்றிகரமாக இணைக்கப்பட்டனர்.`);
        setSelectedClientIds([]);
      }

      const [freshClients, freshAstros] = await Promise.all([
        API.getCompanyClients(),
        API.getCompanyAstrologers(),
      ]);
      setClients(freshClients);
      setAstrologers(freshAstros);

      if (assignModalState.mode === 'single' && clientProfile && (clientProfile.id === assignModalState.client.id || clientProfile.mobile === assignModalState.client.mobile)) {
        const updatedMatch = (freshClients || []).find((x) => x.id === assignModalState.client.id || x.mobile === assignModalState.client.mobile);
        if (updatedMatch) setClientProfile((prev) => ({ ...(prev || {}), ...updatedMatch }));
      }

      setAssignModalState(null);
      setAssignFeedback({ type: 'success', text: resMsg });
    } catch (err) {
      setAssignModalError(err?.message || tr('Failed to update client assignment.', 'வாடிக்கையாளர் இணைப்பை மாற்ற முடியவில்லை.'));
    } finally {
      setAssignSubmitting(false);
    }
  };

  const [brandingForm, setBrandingForm] = useState({
    companyName: 'AstroJit',
    tagline: 'Authentic Vedic Astrology, Matchmaking & Panchangam Platform',
    poweredBy: 'Jishnu Infotech Private Limited',
    website: 'https://astrojit.co.in',
    email: 'support@astrojit.co.in',
    phone: '+91 95668 23219',
    address: 'Tamil Nadu, India',
    methodology: 'Thirukanitha Ephemeris (Lahiri Ayanamsa)',
    footerNote: 'Computer-generated Vedic Horoscope Dossier powered by AstroJit'
  });
  const [savingBranding, setSavingBranding] = useState(false);

  // Pure Unilingual helper
  const tr = (en, ta, kn, hi, te, bn) => {
    if (lang === 'ta') return ta || en;
    if (lang === 'kn') return kn || en;
    if (lang === 'hi') return hi || en;
    if (lang === 'te') return te || en;
    if (lang === 'bn') return bn || en;
    return en;
  };

  useEffect(() => {
    loadAllCompanyData();
  }, [isSuperAdmin]);

  const loadAllCompanyData = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const requests = [
        API.getCompanyOverview(),
        API.getCompanyClients(),
        API.getCompanyAstrologers(),
        API.getCompanyVendors(),
        API.getCompanyProducts(),
        API.getCompanyMatrimonyProfiles(),
        isSuperAdmin ? API.getCompanyAdmins() : Promise.resolve([]),
        API.getCompanyBranding().catch(() => null),
        API.getWhatsappOtpWallet().catch(() => null),
      ];
      const [ovData, clData, astData, venData, prodData, matData, adminsData, brandingRes, waWalletRes] = await Promise.all(requests);

      setOverview(ovData);
      setClients(clData);
      setAstrologers(astData);
      setVendors(venData);
      setProducts(prodData);
      setMatrimonyProfiles(matData || []);
      setCompanyAdmins(Array.isArray(adminsData) ? adminsData : []);
      if (brandingRes?.branding) {
        setBrandingForm((prev) => ({ ...prev, ...brandingRes.branding }));
      }
      if (waWalletRes) {
        setWaWallet(waWalletRes);
        setWaWalletBalanceInput(String(waWalletRes.balanceInr ?? 49.32));
        setWaWalletThresholdInput(String(waWalletRes.alertThresholdInr ?? 10));
      }
    } catch (err) {
      console.error('Error loading company data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveWhatsappWallet = async (payload) => {
    setSavingWaWallet(true);
    try {
      const updated = await API.updateWhatsappOtpWallet(payload);
      if (updated) {
        setWaWallet(updated);
        setWaWalletBalanceInput(String(updated.balanceInr));
        setWaWalletThresholdInput(String(updated.alertThresholdInr));
        setEditingWaWallet(false);
        setActionSuccessMsg(
          tr(
            `WhatsApp OTP balance updated to ₹${updated.balanceInr.toFixed(2)} (~${updated.estimatedRemainingOtps} OTPs left).`,
            `WhatsApp OTP இருப்பு ₹${updated.balanceInr.toFixed(2)} ஆகப் புதுப்பிக்கப்பட்டது (~${updated.estimatedRemainingOtps} OTPகள்).`
          )
        );
        setTimeout(() => setActionSuccessMsg(''), 3500);
      }
    } catch (err) {
      alert(err.message || 'Failed to update WhatsApp OTP balance');
    } finally {
      setSavingWaWallet(false);
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    setAdminErrorMsg('');
    setSavingAdmin(true);
    try {
      const res = await API.createCompanyAdmin(adminForm);
      if (res?.admin) {
        setCompanyAdmins((prev) => [...prev, res.admin]);
      }
      setAdminForm({ name: '', username: '', mobile: '', email: '', password: '', adminLevel: 'admin' });
      setActionSuccessMsg(res?.message || tr('Admin account created successfully.', 'நிர்வாகி கணக்கு உருவாக்கப்பட்டது.'));
      setTimeout(() => setActionSuccessMsg(''), 3500);
    } catch (err) {
      setAdminErrorMsg(err.message || 'Failed to create admin');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleQuickUpdateAdmin = async (adminId, updates, successText) => {
    setAdminErrorMsg('');
    try {
      const res = await API.updateCompanyAdmin(adminId, updates);
      if (res?.admin) {
        setCompanyAdmins((prev) => prev.map((a) => (a.id === adminId ? res.admin : a)));
      }
      setActionSuccessMsg(successText || res?.message || tr('Admin updated.', 'நிர்வாகி புதுப்பிக்கப்பட்டார்.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      setAdminErrorMsg(err.message || 'Update failed');
    }
  };

  const handleSaveEditedAdmin = async (e) => {
    e.preventDefault();
    if (!editingAdmin) return;
    setSavingAdmin(true);
    setAdminErrorMsg('');
    try {
      const payload = {
        name: editAdminForm.name,
        email: editAdminForm.email,
        mobile: editAdminForm.mobile,
        adminLevel: editAdminForm.adminLevel,
        status: editAdminForm.status,
      };
      if (editAdminForm.password.trim()) {
        payload.password = editAdminForm.password.trim();
      }
      const res = await API.updateCompanyAdmin(editingAdmin.id, payload);
      if (res?.admin) {
        setCompanyAdmins((prev) => prev.map((a) => (a.id === editingAdmin.id ? res.admin : a)));
      }
      setEditingAdmin(null);
      setActionSuccessMsg(res?.message || tr('Admin details updated.', 'நிர்வாகி விவரம் புதுப்பிக்கப்பட்டது.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      setAdminErrorMsg(err.message || 'Failed to update admin');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleDeleteAdmin = async (admin) => {
    const ok = window.confirm(
      tr(
        `Remove ${admin.name} (${admin.username}) from Company access?`,
        `${admin.name} (${admin.username}) கணக்கை நீக்க விரும்புகிறீர்களா?`
      )
    );
    if (!ok) return;
    setAdminErrorMsg('');
    try {
      await API.deleteCompanyAdmin(admin.id);
      setCompanyAdmins((prev) => prev.filter((a) => a.id !== admin.id));
      setActionSuccessMsg(tr('Admin account removed.', 'நிர்வாகி கணக்கு நீக்கப்பட்டது.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      setAdminErrorMsg(err.message || 'Failed to remove admin');
    }
  };

  const handleToggleVerify = async (profileId, currentStatus) => {
    try {
      await API.verifyCompanyMatrimonyProfile(profileId, !currentStatus);
      setMatrimonyProfiles((prev) =>
        prev.map((p) =>
          p.id === profileId
            ? { ...p, isVerified: !currentStatus, account: { ...p.account, isVerified: !currentStatus } }
            : p
        )
      );
      if (selectedMatrimonyProfile && selectedMatrimonyProfile.id === profileId) {
        setSelectedMatrimonyProfile((prev) => ({
          ...prev,
          isVerified: !currentStatus,
          account: { ...prev.account, isVerified: !currentStatus },
        }));
      }
      setActionSuccessMsg(
        !currentStatus
          ? tr('Profile verified with Official Badge!', 'சுயவிவரம் அதிகாரப்பூர்வமாக சரிபார்க்கப்பட்டது!')
          : tr('Verification badge revoked.', 'சரிபார்ப்பு பேட்ஜ் ரத்து செய்யப்பட்டது.')
      );
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      alert('Verification update failed: ' + err.message);
    }
  };

  const handleDeleteMatrimony = async (profileId, name) => {
    const confirmPrompt = tr(
      `Are you sure you want to remove profile ${name || profileId}?`,
      `சுயவிவரம் ${name || profileId} ஐ நீக்க விரும்புகிறீர்களா?`
    );
    if (!window.confirm(confirmPrompt)) return;
    try {
      await API.deleteCompanyMatrimonyProfile(profileId);
      setMatrimonyProfiles((prev) => prev.filter((p) => p.id !== profileId));
      if (selectedMatrimonyProfile && selectedMatrimonyProfile.id === profileId) {
        setSelectedMatrimonyProfile(null);
      }
      setActionSuccessMsg(tr('Profile deleted successfully.', 'சுயவிவரம் வெற்றிகரமாக நீக்கப்பட்டது.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const handleToggleFeatureMatrimony = async (profileId, currentFeatured) => {
    try {
      const res = await API.toggleCompanyMatrimonyFeature(profileId, !currentFeatured);
      if (res?.profile) {
        setMatrimonyProfiles((prev) => prev.map((p) => (p.id === profileId ? { ...p, isFeatured: res.profile.isFeatured } : p)));
        setActionSuccessMsg(res.profile.isFeatured ? 'Profile boosted as Featured!' : 'Featured boost removed.');
        setTimeout(() => setActionSuccessMsg(''), 3000);
      }
    } catch (err) {
      alert('Featured update failed: ' + err.message);
    }
  };

  const handleUpdateMatrimonyStatus = async (profileId, nextStatus) => {
    try {
      const res = await API.updateCompanyMatrimonyStatus(profileId, nextStatus);
      if (res?.profile) {
        setMatrimonyProfiles((prev) => prev.map((p) => (p.id === profileId ? { ...p, status: res.profile.status } : p)));
        setActionSuccessMsg(`Profile status updated to ${nextStatus.toUpperCase()}.`);
        setTimeout(() => setActionSuccessMsg(''), 3000);
      }
    } catch (err) {
      alert('Status update failed: ' + err.message);
    }
  };


  const handleDeleteClient = async (clientId, clientName) => {
    const confirmPrompt = tr(
      `Are you sure you want to delete client "${clientName || clientId}"?`,
      `வாடிக்கையாளர் "${clientName || clientId}" ஐ நீக்க விரும்புகிறீர்களா?`
    );
    if (!window.confirm(confirmPrompt)) return;
    try {
      await API.deleteCompanyClient(clientId);
      setClients((prev) => prev.filter((c) => c.id !== clientId && c.mobile !== clientId));
      setActionSuccessMsg(tr('Client deleted successfully.', 'வாடிக்கையாளர் நீக்கப்பட்டார்.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      alert('Delete failed: ' + (err.message || 'Error'));
    }
  };

  const handleDeleteAstrologer = async (astro) => {
    const confirmPrompt = tr(
      `Are you sure you want to permanently delete astrologer "${astro.name}" (${astro.mobile || astro.id})?`,
      `ஜோதிடர் "${astro.name}" (${astro.mobile || astro.id}) கணக்கை நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`
    );
    if (!window.confirm(confirmPrompt)) return;
    try {
      await API.deleteCompanyAstrologer(astro.id);
      setAstrologers((prev) => prev.filter((a) => a.id !== astro.id));
      if (selectedAstrologer?.id === astro.id) setSelectedAstrologer(null);
      setActionSuccessMsg(tr('Astrologer deleted successfully.', 'ஜோதிடர் கணக்கு நீக்கப்பட்டது.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      alert('Delete failed: ' + (err.message || 'Error'));
    }
  };

  const generateStrongPassword = () => {
    const digits = Math.floor(1000 + Math.random() * 9000);
    return `Astro@${digits}`;
  };

  const openRegisterModal = (role) => {
    setRegisterModalRole(role);
    setRegisterError('');
    setCreatedCredentials(null);
    setCopiedCreds(false);
    setRegisterForm({
      type: 'individual',
      name: '',
      contactPerson: '',
      gender: 'male',
      mobile: '',
      password: generateStrongPassword(),
      email: '',
      address: '',
      city: '',
      state: 'Tamil Nadu',
      country: 'India',
      lat: null,
      lon: null,
      specializations: 'Vedic Astrology, Marriage Match Making',
      experience: '5+ Years',
      languages: 'English, Tamil',
      bio: '',
      gstNumber: '',
      dob: '',
      dobTime: '',
      dobPlace: '',
      fatherName: '',
      motherName: '',
      astrologerReferralCode: '',
    });
  };

  const handleRegisterUser = async (e) => {
    e.preventDefault();
    if (!registerModalRole) return;
    setRegisterError('');
    setRegisteringUser(true);
    try {
      if (registerModalRole === 'astrologer') {
        const res = await API.createCompanyAstrologer({
          type: registerForm.type,
          name: registerForm.name,
          contactPerson: registerForm.contactPerson,
          mobile: registerForm.mobile,
          password: registerForm.password,
          email: registerForm.email,
          address: registerForm.address || registerForm.city,
          city: registerForm.city,
          state: registerForm.state,
          country: registerForm.country,
          specializations: registerForm.specializations,
          experience: registerForm.experience,
          languages: registerForm.languages,
          bio: registerForm.bio,
          gstNumber: registerForm.type === 'company' ? registerForm.gstNumber : '',
        });
        if (res?.astrologer) {
          setAstrologers((prev) => [res.astrologer, ...prev]);
        }
        const creds = res?.credentials || null;
        setCreatedCredentials(creds);
        setEditableShareMessage(buildCredentialsMessage(creds, credentialTemplate));
        setEditingTemplateMode(false);
        setActionSuccessMsg(tr('Astrologer registered! Share credentials below.', 'ஜோதிடர் பதிவு செய்யப்பட்டார்! உள்நுழைவு விவரங்களை பகிரவும்.'));
        setTimeout(() => setActionSuccessMsg(''), 4000);
      } else {
        const res = await API.createCompanyClient({
          name: registerForm.name,
          gender: registerForm.gender,
          mobile: registerForm.mobile,
          password: registerForm.password,
          email: registerForm.email,
          dob: registerForm.dob,
          dobTime: registerForm.dobTime,
          dobPlace: registerForm.dobPlace || registerForm.city,
          city: registerForm.city || registerForm.dobPlace,
          state: registerForm.state,
          country: registerForm.country,
          lat: registerForm.lat,
          lon: registerForm.lon,
          fatherName: registerForm.fatherName,
          motherName: registerForm.motherName,
          astrologerReferralCode: registerForm.astrologerReferralCode,
        });
        if (res?.client) {
          setClients((prev) => [res.client, ...prev]);
        }
        const creds = res?.credentials || null;
        setCreatedCredentials(creds);
        setEditableShareMessage(buildCredentialsMessage(creds, credentialTemplate));
        setEditingTemplateMode(false);
        setActionSuccessMsg(tr('Client registered! Share credentials below.', 'வாடிக்கையாளர் பதிவு செய்யப்பட்டார்! உள்நுழைவு விவரங்களை பகிரவும்.'));
        setTimeout(() => setActionSuccessMsg(''), 4000);
      }
    } catch (err) {
      setRegisterError(err.message || 'Registration failed');
    } finally {
      setRegisteringUser(false);
    }
  };

  const buildCredentialsMessage = (creds, tplOverride = null) => {
    if (!creds) return '';
    const roleLabel = creds.role === 'astrologer' ? 'Astrologer' : 'Client';
    const idLabel = creds.role === 'astrologer' ? 'Referral Code' : 'Global Client ID';
    const idValue = creds.role === 'astrologer' ? (creds.referralCode || '') : (creds.clientCode || '');
    const loginUrl = creds.loginUrl || 'https://astrojit.co.in/';
    const tpl = tplOverride !== null ? tplOverride : credentialTemplate;
    return String(tpl || DEFAULT_CREDENTIAL_TEMPLATE)
      .replace(/\{\{role\}\}/g, roleLabel)
      .replace(/\{\{name\}\}/g, creds.name || '')
      .replace(/\{\{idLabel\}\}/g, idLabel)
      .replace(/\{\{idValue\}\}/g, idValue)
      .replace(/\{\{username\}\}/g, creds.username || '')
      .replace(/\{\{password\}\}/g, creds.password || '')
      .replace(/\{\{loginUrl\}\}/g, loginUrl);
  };

  const handleSaveCredentialTemplate = () => {
    const cleaned = templateDraft.trim() || DEFAULT_CREDENTIAL_TEMPLATE;
    setCredentialTemplate(cleaned);
    try {
      localStorage.setItem('astrojit_superadmin_credential_template', cleaned);
    } catch {
      // ignore storage errors
    }
    if (createdCredentials) {
      setEditableShareMessage(buildCredentialsMessage(createdCredentials, cleaned));
    }
    setEditingTemplateMode(false);
    setTemplateSavedBadge(true);
    setTimeout(() => setTemplateSavedBadge(false), 2500);
  };

  const handleResetCredentialTemplate = () => {
    setTemplateDraft(DEFAULT_CREDENTIAL_TEMPLATE);
    setCredentialTemplate(DEFAULT_CREDENTIAL_TEMPLATE);
    try {
      localStorage.removeItem('astrojit_superadmin_credential_template');
    } catch {
      // ignore
    }
    if (createdCredentials) {
      setEditableShareMessage(buildCredentialsMessage(createdCredentials, DEFAULT_CREDENTIAL_TEMPLATE));
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdCredentials) return;
    const text = editableShareMessage || buildCredentialsMessage(createdCredentials);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2500);
    } catch {
      window.prompt('Copy credentials below:', text);
    }
  };

  const handleShareCredentialsWhatsApp = () => {
    if (!createdCredentials) return;
    const text = editableShareMessage || buildCredentialsMessage(createdCredentials);
    const digits = String(createdCredentials.mobile || createdCredentials.username || '').replace(/\D/g, '').slice(-10);
    const waUrl = digits.length === 10
      ? `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleToggleVendorStatus = async (vendor) => {
    const isCurrentlyInactive = vendor.status === 'inactive';
    const nextStatus = isCurrentlyInactive ? 'active' : 'inactive';
    const confirmPrompt = isCurrentlyInactive
      ? tr(`Activate vendor "${vendor.shopName}"?`, `"${vendor.shopName}" விற்பனையாளரை மீண்டும் செயல்படுத்தவா?`)
      : tr(`Mark vendor "${vendor.shopName}" as Inactive?`, `"${vendor.shopName}" விற்பனையாளரை செயலற்றதாக (Inactive) மாற்றவா?`);
    if (!window.confirm(confirmPrompt)) return;
    try {
      await API.updateCompanyVendorStatus(vendor.id, nextStatus);
      setVendors((prev) => prev.map((v) => (v.id === vendor.id ? { ...v, status: nextStatus } : v)));
      if (selectedVendor?.id === vendor.id) {
        setSelectedVendor((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      }
      setActionSuccessMsg(
        nextStatus === 'inactive'
          ? tr('Vendor marked as Inactive.', 'விற்பனையாளர் செயலற்றதாக மாற்றப்பட்டார்.')
          : tr('Vendor activated successfully.', 'விற்பனையாளர் செயல்படுத்தப்பட்டார்.')
      );
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      alert('Status update failed: ' + (err.message || 'Error'));
    }
  };

  const handleDeleteVendor = async (vendor) => {
    const confirmPrompt = tr(
      `Are you sure you want to permanently delete vendor "${vendor.shopName}" (${vendor.mobile || vendor.id}) and their listed items?`,
      `"${vendor.shopName}" (${vendor.mobile || vendor.id}) விற்பனையாளரையும் அவரின் பொருட்களையும் நிரந்தரமாக நீக்க விரும்புகிறீர்களா?`
    );
    if (!window.confirm(confirmPrompt)) return;
    try {
      await API.deleteCompanyVendor(vendor.id);
      setVendors((prev) => prev.filter((v) => v.id !== vendor.id));
      setProducts((prev) => prev.filter((p) => p.vendorId !== vendor.id));
      if (selectedVendor?.id === vendor.id) setSelectedVendor(null);
      setActionSuccessMsg(tr('Vendor deleted successfully.', 'விற்பனையாளர் நீக்கப்பட்டார்.'));
      setTimeout(() => setActionSuccessMsg(''), 3000);
    } catch (err) {
      alert('Delete failed: ' + (err.message || 'Error'));
    }
  };

  const handleInspectClient = async (lookupKey, fallbackClient = null) => {
    const key = String(lookupKey || '').trim();
    if (!key) {
      if (fallbackClient) {
        setSelectedClientMobile(fallbackClient.id || fallbackClient.name || 'client');
        setClientProfile(fallbackClient);
        setClientNotes([]);
      }
      return;
    }
    setSelectedClientMobile(key);
    setLoadingClient(true);
    try {
      const data = await API.getClientProfileByMobile(key);
      setClientProfile(data.client || data);
      setClientNotes(data.consultationHistory || []);
    } catch (err) {
      if (fallbackClient) {
        setClientProfile(fallbackClient);
        setClientNotes([]);
      } else {
        alert('Failed to load client details: ' + err.message);
      }
    } finally {
      setLoadingClient(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Company Header */}
      <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/50 rounded-2xl p-4 sm:p-6 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className={`text-[10px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${
                isSuperAdmin
                  ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800/50'
                  : 'bg-indigo-50 dark:bg-indigo-950/35 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/50'
              }`}>
                {isSuperAdmin ? <Crown className="w-3.5 h-3.5 text-amber-500" /> : <Shield className="w-3.5 h-3.5 text-indigo-500" />}
                {isSuperAdmin ? t('superAdminPortal') : tr('Company Admin Portal', 'நிறுவன நிர்வாகி தளம்')}
              </span>
              <span className="text-[10px] sm:text-xs text-slate-600 dark:text-stone-400 bg-slate-100 dark:bg-stone-800/80 px-2.5 py-0.5 rounded-full">
                {user?.name || t('centralizedGovernance')}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-stone-100">
              {t('companyHqTitle')}
            </h1>
            <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
              {t('companyHqDesc')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => loadAllCompanyData()}
              className="bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-800 dark:text-stone-200 text-xs px-3.5 py-2 rounded-xl border border-slate-200 dark:border-stone-700 font-semibold transition-colors cursor-pointer"
            >
              {t('refreshRecords')}
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 mt-4 pt-3 border-t border-slate-100 dark:border-stone-800 overflow-x-auto no-scrollbar whitespace-nowrap">
          <button
            onClick={() => { setActiveTab('overview'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {t('tabOverview')}
          </button>
          {isSuperAdmin && (
            <button
              onClick={() => { setActiveTab('admins'); setSelectedClientMobile(null); }}
              className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'admins'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 text-amber-500" />
              <span>{tr('Admins & Super Admins', 'நிர்வாகிகள்')} ({companyAdmins.length})</span>
            </button>
          )}
          <button
            onClick={() => { setActiveTab('clients'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'clients'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {t('tabClients')} ({clients.length})
          </button>
          <button
            onClick={() => { setActiveTab('astrologers'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'astrologers'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {t('tabAstrologers')} ({astrologers.length})
          </button>
          <button
            onClick={() => { setActiveTab('horoscope'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'horoscope' || activeTab === 'thirukanitha' || activeTab === 'horoscope_pagers'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {tr('Horoscope', 'ஜாதகம்')}
          </button>
          <button
            onClick={() => { setActiveTab('vendors'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'vendors'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {t('tabVendors')} ({vendors.length})
          </button>
          <button
            onClick={() => { setActiveTab('products'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'products'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            {t('tabProducts')} ({products.length})
          </button>
          <button
            onClick={() => { setActiveTab('matrimony'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'matrimony'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <Heart className="w-3.5 h-3.5 text-rose-500" />
            <span>{tr('Matrimony Profiles', 'திருமண சுயவிவரங்கள்', 'ಮ್ಯಾಟ್ರಿಮೋನಿ ಪ್ರೊಫೈಲ್‌ಗಳು', 'वैवाहिक प्रोफाइल')} ({matrimonyProfiles.length})</span>
          </button>
          <button
            onClick={() => { setActiveTab('astrologer_feedback'); setSelectedClientMobile(null); }}
            className={`shrink-0 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'astrologer_feedback'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-stone-800/80 text-slate-700 dark:text-stone-300 hover:bg-slate-200 dark:hover:bg-stone-700'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{tr('Astrologer Feedback', 'ஜோதிடர் கருத்துக்கள்')}</span>
          </button>
        </div>
      </div>

      {actionSuccessMsg && (
        <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700/60 text-emerald-800 dark:text-emerald-300 text-xs px-4 py-3 rounded-xl flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span className="font-semibold">{actionSuccessMsg}</span>
          </div>
          <button onClick={() => setActionSuccessMsg('')} className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-950 cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-10 text-center bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700">
          <Sparkles className="w-8 h-8 text-rose-500 mx-auto animate-spin mb-3" />
          <p className="text-slate-500 dark:text-stone-400 text-xs">Aggregating platform data...</p>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && overview && (
            <div className="space-y-4 sm:space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl p-3.5 shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 uppercase font-bold block">Total Clients</span>
                  <div className="text-2xl font-black text-amber-700 dark:text-amber-400 mt-0.5">{overview.metrics.totalClients}</div>
                  <span className="text-[11px] text-slate-400">Registered users</span>
                </div>

                <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-xl p-3.5 shadow-2xs">
                  <span className="text-[10px] text-rose-600 uppercase font-bold block flex items-center gap-1">
                    <Heart className="w-3 h-3 text-rose-500" /> Matrimony Hub
                  </span>
                  <div className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-0.5">{matrimonyProfiles.length}</div>
                  <span className="text-[11px] text-slate-400">
                    {matrimonyProfiles.filter((p) => p.isVerified || p.account?.isVerified).length} verified profiles
                  </span>
                </div>

                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl p-3.5 shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 uppercase font-bold block">Astrologers</span>
                  <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 mt-0.5">{overview.metrics.totalAstrologers}</div>
                  <span className="text-[11px] text-slate-400">
                    {overview.metrics.individualAstrologers} Indiv / {overview.metrics.companyAstrologers} Firms
                  </span>
                </div>

                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl p-3.5 shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 uppercase font-bold block">Vendors</span>
                  <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">{overview.metrics.totalVendors}</div>
                  <span className="text-[11px] text-slate-400">Puja & Gems shops</span>
                </div>

                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl p-3.5 shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 uppercase font-bold block">Marketplace</span>
                  <div className="text-2xl font-black text-purple-700 dark:text-purple-400 mt-0.5">{products.length}</div>
                  <span className="text-[11px] text-slate-400">
                    {overview.metrics.totalProductsListed} items / {overview.metrics.totalServicesListed} poojas
                  </span>
                </div>

                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-xl p-3.5 shadow-2xs">
                  <span className="text-[10px] text-slate-500 dark:text-stone-400 uppercase font-bold block">Consultations</span>
                  <div className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-0.5">{overview.metrics.totalConsultations}</div>
                  <span className="text-[11px] text-slate-400">Remedial records</span>
                </div>
              </div>

              {/* Company Governance Team Summary Card */}
              <div className="bg-white dark:bg-[#1E1815] border border-indigo-200/80 dark:border-indigo-800/40 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-rose-600 dark:text-amber-400" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
                      {tr('Company Governance Hierarchy', 'நிறுவன நிர்வாகக் குழு')}
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400">
                      <strong className="text-amber-700 dark:text-amber-300">{overview.metrics.totalSuperAdmins || 1}</strong> {tr('Super Admins', 'சூப்பர் அட்மின்கள்')} •{' '}
                      <strong className="text-indigo-700 dark:text-indigo-300">{overview.metrics.totalAdmins || 0}</strong> {tr('Company Admins', 'நிறுவன நிர்வாகிகள்')}
                    </p>
                  </div>
                </div>
                {isSuperAdmin && (
                  <button
                    onClick={() => setActiveTab('admins')}
                    className="bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 self-start sm:self-auto"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{tr('Manage Super Admins & Admins', 'நிர்வாகிகளை நிர்வகி')}</span>
                  </button>
                )}
              </div>

              {/* Recent Consultations Log */}
              <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-stone-100 uppercase tracking-wider flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-2.5">
                  <span>Recent Astrological Consultations & Prescriptions</span>
                  <span className="text-[11px] text-slate-400 font-normal">Real-time audit log</span>
                </h3>

                {overview.recentConsultations.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">No consultations logged yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {overview.recentConsultations.map((c) => (
                      <div key={c.id} className="bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 p-3.5 rounded-xl flex flex-col md:flex-row justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{c.clientName}</span>
                            <span className="text-xs text-amber-800 dark:text-amber-300 font-mono">({c.clientMobile})</span>
                            <span className="text-[11px] text-slate-400">by</span>
                            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400">{c.astrologerName}</span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-stone-300 leading-relaxed">{c.notes}</p>
                          {c.remediesSuggested && (
                            <p className="text-xs text-amber-900 dark:text-amber-300 mt-1 bg-amber-50 dark:bg-amber-950/30 p-2 rounded border border-amber-200 dark:border-amber-800/50">
                              <strong>Remedies:</strong> {c.remediesSuggested}
                            </p>
                          )}
                        </div>
                        <div className="text-right text-[11px] text-slate-400 shrink-0">
                          {new Date(c.date).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Editable Astrojit Print & Booklet Details (Displayed on Horoscope Print Page 3) */}
              <div className="bg-white dark:bg-[#1E1815] border border-amber-200 dark:border-amber-800/50 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-3">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
                      {tr('Astrojit Company Print Details (Horoscope Page 3)', 'ஆஸ்ட்ரோஜித் நிறுவன அச்சு விவரங்கள் (பக்கம் 3)')}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-stone-400">
                      {tr('Displayed alongside the Astrologer details on Page 3 of the Multi-Page Horoscope Print.', 'பல-பக்க ஜாதக அச்சின் 3-வது பக்கத்தில் ஜோதிடர் விவரங்களுடன் காண்பிக்கப்படும்.')}
                    </p>
                  </div>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSavingBranding(true);
                    try {
                      const res = await API.updateCompanyBranding(brandingForm);
                      if (res?.branding) setBrandingForm((prev) => ({ ...prev, ...res.branding }));
                      window.dispatchEvent(new Event('astrojit-company-branding-updated'));
                      setActionSuccessMsg(tr('Astrojit print details saved successfully!', 'ஆஸ்ட்ரோஜித் அச்சு விவரங்கள் சேமிக்கப்பட்டன!'));
                    } catch (err) {
                      alert(err.message || 'Failed to save company branding');
                    } finally {
                      setSavingBranding(false);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs"
                >
                  {[
                    ['companyName', tr('Company / Brand Name', 'நிறுவனப் பெயர்')],
                    ['poweredBy', tr('Powered By / Legal Entity', 'நிறுவனப் பதிவு பெயர்')],
                    ['tagline', tr('Tagline / Subtitle', 'நிறுவனக் குறிப்பு')],
                    ['website', tr('Website', 'இணையதளம்')],
                    ['email', tr('Support Email', 'மின்னஞ்சல்')],
                    ['phone', tr('Phone / Helpline', 'தொலைபேசி எண்')],
                    ['address', tr('Office Address', 'அலுவலக முகவரி')],
                    ['methodology', tr('Astrology Methodology', 'கணித முறை')],
                    ['footerNote', tr('Booklet Footer Note', 'அடிக்குறிப்பு')],
                  ].map(([field, label]) => (
                    <div key={field}>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-stone-400 mb-1">{label}</label>
                      <input
                        type="text"
                        value={brandingForm[field] || ''}
                        onChange={(e) => setBrandingForm((prev) => ({ ...prev, [field]: e.target.value }))}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                      />
                    </div>
                  ))}
                  <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={savingBranding}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs disabled:opacity-60 cursor-pointer"
                    >
                      {savingBranding ? tr('Saving...', 'சேமிக்கப்படுகிறது...') : tr('Save Astrojit Print Details', 'ஆஸ்ட்ரோஜித் விவரங்களைச் சேமி')}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* TAB: DAILY PANCHANGAM */}
          {activeTab === 'panchangam' && <DailyPanchangam />}

          {/* TAB: DAILY RASI PALAN (12 RASIS) */}
          {activeTab === 'rasi-palan' && <DailyRasiPalanView />}

          {/* TAB: HOROSCOPE HUB */}
          {(activeTab === 'horoscope' || activeTab === 'thirukanitha' || activeTab === 'horoscope_pagers' || activeTab === 'pager') && (
            <HoroscopeHub
              initialSubView={activeTab === 'horoscope_pagers' || activeTab === 'pager' ? 'print' : 'screen'}
            />
          )}

          {/* TAB: MARRIAGE MATCH MAKING */}
          {activeTab === 'matchmaking' && <KundliMatchmaking savedClients={clients} />}

          {/* TAB: PANCHANGAM - MUHURTHAM */}
          {activeTab === 'muhurtham' && <PanchangamMuhurthamSheet />}

          {/* TAB: PRASANNAM (HORARY) */}
          {activeTab === 'prasannam' && <PrasannamView />}

          {/* TAB: NUMEROLOGY (includes combined Baby Naming) */}
          {activeTab === 'numerology' && <NumerologyView />}

          {/* TAB: Legacy baby-naming fallback */}
          {activeTab === 'baby-naming' && <NumerologyView initialTab="child" />}

          {/* TAB: MEDICAL ASTROLOGY */}
          {activeTab === 'medical' && (
            <div className="space-y-4 sm:space-y-6">
              <BirthDetailsIntakeCard
                module="medical"
                onCalculate={() => refreshCalculations()}
              />
              <MedicalAstrologyView
                horoscope={calculatedHoroscope}
                birthData={activeBirthData}
                lang={lang}
              />
            </div>
          )}

          {/* TAB: CAREER GUIDANCE (D10 DASAMSA) */}
          {activeTab === 'career' && (
            <div className="space-y-4 sm:space-y-6">
              <BirthDetailsIntakeCard
                module="career"
                onCalculate={() => refreshCalculations()}
              />
              <CareerGuidanceView
                horoscope={calculatedHoroscope}
                birthData={activeBirthData}
                lang={lang}
              />
            </div>
          )}

          {/* TAB: BUSINESS GUIDANCE (7H/11H/D10) */}
          {activeTab === 'business' && (
            <div className="space-y-4 sm:space-y-6">
              <BirthDetailsIntakeCard
                module="business"
                onCalculate={() => refreshCalculations()}
              />
              <BusinessGuidanceView
                horoscope={calculatedHoroscope}
                birthData={activeBirthData}
                lang={lang}
              />
            </div>
          )}

          {/* TAB: FINANCE & INVESTMENT GUIDANCE (D2 HORA & TIMING) */}
          {activeTab === 'finance' && (
            <div className="space-y-4 sm:space-y-6">
              <BirthDetailsIntakeCard
                module="finance"
                onCalculate={() => refreshCalculations()}
              />
              <FinanceGuidanceView
                horoscope={calculatedHoroscope}
                birthData={activeBirthData}
                lang={lang}
              />
            </div>
          )}

          {/* TAB: EDUCATION GUIDANCE (D24 SIDDHAMSA) */}
          {activeTab === 'education' && (
            <div className="space-y-4 sm:space-y-6">
              <BirthDetailsIntakeCard
                module="education"
                onCalculate={() => refreshCalculations()}
              />
              <EducationGuidanceView
                horoscope={calculatedHoroscope}
                birthData={activeBirthData}
                lang={lang}
              />
            </div>
          )}

          {/* TAB: MARRIAGE GUIDANCE (VIVAHA & D9 NAVAMSA) */}
          {activeTab === 'marriage-guidance' && (
            <div className="space-y-4 sm:space-y-6">
              <BirthDetailsIntakeCard
                module="marriage-guidance"
                onCalculate={() => refreshCalculations()}
              />
              <MarriageGuidanceView
                horoscope={calculatedHoroscope}
                birthData={activeBirthData}
                lang={lang}
              />
            </div>
          )}

          {/* TAB: VASTU SHASTRAM */}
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

          {/* TAB: MANA ADI SHASTRAM (MANAIYADI & AAYADI) */}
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

          {/* TAB: ASTROJIT LIBRARY */}
          {activeTab === 'library' && <AstrologyLibrary onNavigate={setActiveTab} />}

          {/* TAB: USER FEEDBACK INBOX */}
          {activeTab === 'feedback' && <FeedbackDesk />}

          {/* TAB: ASTROLOGER FEEDBACK ABOUT ASTROJIT PLATFORM (ADMIN & SUPER ADMIN) */}
          {activeTab === 'astrologer_feedback' && <AstrologerFeedbackManagerPanel />}

          {/* TAB: PORTAL ACTIVITY LOGS */}
          {activeTab === 'activity_logs' && <ActivityLogsPanel />}

          {/* TAB: SUPER ADMIN EDITABLE SUBSCRIPTION PLANS */}
          {activeTab === 'subscriptions' && isSuperAdmin && <SubscriptionPlansPanel />}

          {activeTab === 'coupons' && isSuperAdmin && <CouponsReferralsPanel />}

          {/* TAB: SPONSORED AD MANAGER */}
          {activeTab === 'ads' && <AdManagerPanel />}

          {/* TAB: #2 REVENUE & PAYOUT LEDGER */}
          {activeTab === 'revenue' && (
            <RevenuePayoutsPanel isSuperAdmin={isSuperAdmin} astrologers={astrologers} vendors={vendors} />
          )}

          {/* TAB: #3 PLATFORM-WIDE APPOINTMENTS MONITOR */}
          {activeTab === 'appointments' && (
            <CompanyAppointmentsPanel astrologers={astrologers} />
          )}

          {/* TAB: #4 MARKETPLACE ORDERS & REFUNDS */}
          {activeTab === 'orders' && <CompanyOrdersPanel />}

          {/* TAB: #5 BROADCAST NOTIFICATIONS & FESTIVAL ALERTS */}
          {activeTab === 'broadcasts' && <BroadcastAlertsPanel isSuperAdmin={isSuperAdmin} />}

          {/* TAB: #5B FESTIVAL GREETINGS & AUTO-CALENDAR */}
          {activeTab === 'festival_greetings' && <FestivalGreetingsManagerPanel />}

          {activeTab === 'whatsapp_format' && isSuperAdmin && <WhatsappFormatPanel />}

          {/* TAB: #6 DATA EXPORT & BACKUP (SUPER ADMIN ONLY) */}
          {activeTab === 'backup' && isSuperAdmin && (
            <DataBackupExportPanel clients={clients} astrologers={astrologers} vendors={vendors} />
          )}

          {/* TAB 2: CLIENTS */}
          {activeTab === 'clients' && (
            <div className="space-y-4">
              {selectedClientMobile ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap justify-between items-center gap-2 bg-white dark:bg-[#1E1815] p-3 rounded-xl border border-slate-200 dark:border-stone-700 shadow-2xs">
                    <span className="text-xs text-slate-700 dark:text-stone-300">
                      Company Inspection: <strong className="text-amber-800 dark:text-amber-300">{clientProfile?.name} ({selectedClientMobile})</strong>
                      {clientProfile && (
                        <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60">
                          {clientProfile.assignedAstrologerName || clientProfile.astrologerReferralCode
                            ? `${clientProfile.assignedAstrologerName ? `${toEnglishName(clientProfile.assignedAstrologerName)} • ` : ''}${clientProfile.astrologerReferralCode || ''}`
                            : tr('Direct Client', 'நேரடி வாடிக்கையாளர்')}
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-2.5">
                      {clientProfile && (
                        <button
                          type="button"
                          onClick={() => openSingleAssignModal(clientProfile)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700/60 transition-colors cursor-pointer"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>
                            {resolveClientMappedAstroId(clientProfile)
                              ? tr('Reassign Astrologer', 'ஜோதிடர் மாற்று')
                              : tr('Assign Astrologer', 'ஜோதிடர் இணை')}
                          </span>
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setSelectedClientMobile(null);
                          setClientProfile(null);
                        }}
                        className="text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        ← Back to clients list
                      </button>
                    </div>
                  </div>

                  {loadingClient ? (
                    <div className="p-8 text-center text-slate-400 text-xs">Loading client details...</div>
                  ) : (
                    <div className="space-y-4">
                      {/* Client Details Summary */}
                      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-5 shadow-xs">
                        <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm mb-3 border-b border-slate-100 dark:border-stone-800 pb-2">
                          Client Profile Summary
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                          <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                            <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Full Name</span>
                            <span className="font-bold text-slate-900 dark:text-stone-100 text-sm">{clientProfile?.name || '—'}</span>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                            <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Mobile</span>
                            <span className="font-bold text-slate-900 dark:text-stone-100 font-mono">{clientProfile?.mobile || selectedClientMobile}</span>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                            <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Gender</span>
                            <span className="font-bold text-slate-900 dark:text-stone-100 capitalize">{clientProfile?.gender || '—'}</span>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                            <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Birth Date & Time</span>
                            <span className="font-bold text-slate-900 dark:text-stone-100">{formatDobDDMMYYYY(clientProfile?.dob)} ({formatTime12Hour(clientProfile?.dobTime)})</span>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                            <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Birth Place</span>
                            <span className="font-bold text-slate-900 dark:text-stone-100">{clientProfile?.dobPlace || '—'}</span>
                          </div>
                          <div className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-100 dark:border-stone-800">
                            <span className="text-slate-500 dark:text-stone-400 block text-[10px] uppercase font-bold">Nakshatra / Rasi</span>
                            <span className="font-bold text-slate-900 dark:text-stone-100">{clientProfile?.nakshatra || '—'} / {clientProfile?.rasi || '—'}</span>
                          </div>
                        </div>
                      </div>

                      {/* Consultation History */}
                      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-5 shadow-xs space-y-3">
                        <h4 className="font-bold text-slate-900 dark:text-stone-100 text-sm border-b border-slate-100 dark:border-stone-800 pb-2">
                          Consultation History ({clientNotes.length})
                        </h4>
                        {clientNotes.length === 0 ? (
                          <p className="text-slate-400 text-xs italic">No consultation notes recorded for this client.</p>
                        ) : (
                          <div className="space-y-3">
                            {clientNotes.map((note, idx) => (
                              <div key={idx} className="p-3 bg-slate-50 dark:bg-stone-900/70 rounded-xl border border-slate-200 dark:border-stone-700 text-xs space-y-1">
                                <div className="flex justify-between items-center text-slate-500 dark:text-stone-400 text-[10px]">
                                  <span>Astrologer: <strong>{note.astrologerName || 'Astrologer'}</strong></span>
                                  <span>{note.date || 'Recent'}</span>
                                </div>
                                <p className="text-slate-800 dark:text-stone-200 font-medium whitespace-pre-line">{note.notes}</p>
                                {note.remediesSuggested && (
                                  <p className="text-amber-900 dark:text-amber-300 pt-1 border-t border-slate-200 dark:border-stone-700">
                                    <strong>Remedies:</strong> {note.remediesSuggested}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100">
                        {tr('Registered Clients Database', 'பதிவு செய்யப்பட்ட வாடிக்கையாளர்கள்')}
                      </h3>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => openRegisterModal('client')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{tr('Register Client', 'வாடிக்கையாளர் பதிவு')}</span>
                        </button>
                      )}
                    </div>
                    {(() => {
                      const getCats = (cl) => (Array.isArray(cl.categories) && cl.categories.length ? cl.categories : [cl.clientCategory || 'horoscope']);
                      const hCount = clients.filter((cl) => getCats(cl).includes('horoscope')).length;
                      const mCount = clients.filter((cl) => getCats(cl).includes('matchmaking')).length;
                      return (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {[
                            { id: 'all', label: tr(`All Clients (${clients.length})`, `அனைத்தும் (${clients.length})`) },
                            { id: 'horoscope', label: tr(`Horoscope Clients (${hCount})`, `ஜாதக வாடிக்கையாளர்கள் (${hCount})`) },
                            { id: 'matchmaking', label: tr(`Marriage Match Making Clients (${mCount})`, `திருமணப் பொருத்த வாடிக்கையாளர்கள் (${mCount})`) },
                          ].map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setClientCategoryFilter(tab.id)}
                              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                                clientCategoryFilter === tab.id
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
                      );
                    })()}
                  </div>

                  {/* Super Admin Unified Search, Multi-Filters, Sort & CSV Export */}
                  {(() => {
                    const getCats = (cl) => (Array.isArray(cl.categories) && cl.categories.length ? cl.categories : [cl.clientCategory || 'horoscope']);
                    const parseAgeYears = (dobStr) => {
                      if (!dobStr) return null;
                      const s = String(dobStr).trim();
                      let y, m, d;
                      const iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
                      const dmy = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
                      if (iso) { y = +iso[1]; m = +iso[2]; d = +iso[3]; }
                      else if (dmy) { d = +dmy[1]; m = +dmy[2]; y = +dmy[3]; }
                      else return null;
                      if (!y || !m || !d) return null;
                      const now = new Date();
                      let age = now.getFullYear() - y;
                      if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age -= 1;
                      return age >= 0 && age <= 125 ? age : null;
                    };
                    const getPlaceToken = (cl) => {
                      const raw = String(cl.city || cl.dobPlace || '').trim();
                      if (!raw) return '';
                      return raw.split(',')[0].trim();
                    };
                    const getPlanState = (cl) => {
                      if (!cl.subscriptionPlanName) return 'none';
                      const expired = Boolean(cl.subscriptionExpiresAt && new Date(cl.subscriptionExpiresAt).getTime() < Date.now());
                      return expired ? 'expired' : 'active';
                    };
                    const astroNameByRef = new Map(
                      astrologers
                        .filter((a) => a.referralCode)
                        .map((a) => [String(a.referralCode).toUpperCase(), toEnglishName(a.name)])
                    );
                    const uniqueRefs = Array.from(new Set(clients.map((cl) => cl.astrologerReferralCode).filter(Boolean))).sort();
                    const uniquePlaces = Array.from(new Set(clients.map(getPlaceToken).filter(Boolean))).sort((a, b) => a.localeCompare(b));
                    const uniqueClientPlans = Array.from(new Set(clients.map((cl) => cl.subscriptionPlanName).filter(Boolean))).sort();
                    const q = clientSearchQuery.trim().toLowerCase();
                    const qCompact = q.replace(/[\s-]+/g, '');
                    const nowMs = Date.now();
                    const startOfToday = new Date();
                    startOfToday.setHours(0, 0, 0, 0);
                    const startOfYear = new Date(new Date().getFullYear(), 0, 1).getTime();

                    const matchedClients = clients.filter((cl) => {
                      if (clientCategoryFilter !== 'all' && !getCats(cl).includes(clientCategoryFilter)) return false;
                      if (clientGenderFilter !== 'all' && (cl.gender || '').toLowerCase() !== clientGenderFilter) return false;
                      const mappedAstroId = resolveClientMappedAstroId(cl);
                      const isMappedClient = Boolean(mappedAstroId || cl.astrologerReferralCode);
                      if (clientReferralFilter === 'direct' && isMappedClient) return false;
                      if (clientReferralFilter === 'referred' && !isMappedClient) return false;
                      if (
                        clientReferralFilter !== 'all' &&
                        clientReferralFilter !== 'direct' &&
                        clientReferralFilter !== 'referred' &&
                        cl.astrologerReferralCode !== clientReferralFilter &&
                        mappedAstroId !== clientReferralFilter
                      ) return false;

                      if (clientPlanFilter !== 'all') {
                        const pState = getPlanState(cl);
                        if (clientPlanFilter === 'active' && pState !== 'active') return false;
                        if (clientPlanFilter === 'expired' && pState !== 'expired') return false;
                        if (clientPlanFilter === 'none' && pState !== 'none') return false;
                        if (clientPlanFilter.startsWith('plan:') && cl.subscriptionPlanName !== clientPlanFilter.slice(5)) return false;
                      }

                      if (clientPlaceFilter !== 'all') {
                        const tok = getPlaceToken(cl).toLowerCase();
                        const fullPlace = `${cl.city || ''} ${cl.state || ''} ${cl.dobPlace || ''}`.toLowerCase();
                        if (tok !== clientPlaceFilter.toLowerCase() && !fullPlace.includes(clientPlaceFilter.toLowerCase())) return false;
                      }

                      if (clientAgeFilter !== 'all') {
                        const age = parseAgeYears(cl.dob);
                        if (age === null) return false;
                        if (clientAgeFilter === 'u18' && age >= 18) return false;
                        if (clientAgeFilter === '18-25' && (age < 18 || age > 25)) return false;
                        if (clientAgeFilter === '26-35' && (age < 26 || age > 35)) return false;
                        if (clientAgeFilter === '36-50' && (age < 36 || age > 50)) return false;
                        if (clientAgeFilter === '50+' && age <= 50) return false;
                      }

                      if (clientJoinedFilter !== 'all') {
                        const createdMs = cl.createdAt ? new Date(cl.createdAt).getTime() : NaN;
                        if (Number.isNaN(createdMs)) return false;
                        if (clientJoinedFilter === 'today' && createdMs < startOfToday.getTime()) return false;
                        if (clientJoinedFilter === '7d' && nowMs - createdMs > 7 * 86400000) return false;
                        if (clientJoinedFilter === '30d' && nowMs - createdMs > 30 * 86400000) return false;
                        if (clientJoinedFilter === 'year' && createdMs < startOfYear) return false;
                      }

                      if (clientMobileFilter === 'with' && !String(cl.mobile || '').trim()) return false;
                      if (clientMobileFilter === 'without' && String(cl.mobile || '').trim()) return false;

                      if (q) {
                        const ccCompact = (cl.clientCode || '').replace(/[\s-]+/g, '').toLowerCase();
                        const hay = `${cl.name || ''} ${toEnglishName(cl.name)} ${cl.mobile || ''} ${cl.email || ''} ${cl.clientCode || ''} ${cl.id || ''} ${cl.subscriptionPlanName || ''} ${cl.dobPlace || ''} ${cl.city || ''} ${cl.state || ''} ${cl.fatherName || ''} ${cl.motherName || ''} ${cl.astrologerReferralCode || ''} ${cl.rasi || ''} ${cl.nakshatra || ''}`.toLowerCase();
                        if (!hay.includes(q) && !(ccCompact && ccCompact.includes(qCompact))) return false;
                      }
                      return true;
                    });

                    const filteredClients = matchedClients.slice();
                    if (clientSortBy === 'newest') {
                      filteredClients.reverse();
                    } else if (clientSortBy === 'name_asc') {
                      filteredClients.sort((a, b) => toEnglishName(a.name).localeCompare(toEnglishName(b.name)));
                    } else if (clientSortBy === 'age_asc') {
                      filteredClients.sort((a, b) => (parseAgeYears(a.dob) ?? 999) - (parseAgeYears(b.dob) ?? 999));
                    } else if (clientSortBy === 'age_desc') {
                      filteredClients.sort((a, b) => (parseAgeYears(b.dob) ?? -1) - (parseAgeYears(a.dob) ?? -1));
                    }

                    const resetClientFilters = () => {
                      setClientSearchQuery('');
                      setClientGenderFilter('all');
                      setClientReferralFilter('all');
                      setClientCategoryFilter('all');
                      setClientPlanFilter('all');
                      setClientPlaceFilter('all');
                      setClientAgeFilter('all');
                      setClientJoinedFilter('all');
                      setClientMobileFilter('all');
                      setClientSortBy('newest');
                    };

                    const activeFilterCount = [
                      Boolean(q),
                      clientGenderFilter !== 'all',
                      clientReferralFilter !== 'all',
                      clientCategoryFilter !== 'all',
                      clientPlanFilter !== 'all',
                      clientPlaceFilter !== 'all',
                      clientAgeFilter !== 'all',
                      clientJoinedFilter !== 'all',
                      clientMobileFilter !== 'all',
                      clientSortBy !== 'newest',
                    ].filter(Boolean).length;

                    const handleExportFilteredCsv = () => {
                      const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
                      const headers = ['ClientID', 'Name', 'Gender', 'Category', 'Mobile', 'DOB', 'Time', 'Place', 'Referral', 'Plan Activated', 'Plan Expiry'];
                      const rows = filteredClients.map((cl) => [
                        cl.clientCode || cl.id, toEnglishName(cl.name), cl.gender || '', getCats(cl).join('+'),
                        cl.mobile || '', cl.dob || '', formatTime12Hour(cl.dobTime, ''), cl.dobPlace || '', cl.astrologerReferralCode || 'Direct',
                        cl.subscriptionPlanName || 'No Active Plan',
                        cl.subscriptionExpiresAt ? formatDobDDMMYYYY(cl.subscriptionExpiresAt) : ''
                      ].map(esc).join(','));
                      const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `astrojit_clients_${clientCategoryFilter}_${new Date().toISOString().slice(0, 10)}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    };

                    const filterSelectCls = 'px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-800 dark:text-stone-200 font-semibold text-xs';

                    return (
                      <>
                        <div className="space-y-2 text-xs">
                          {/* Row 1: Search + Result Count + Reset + CSV Export */}
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="relative flex-1 min-w-[220px]">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={clientSearchQuery}
                                onChange={(e) => setClientSearchQuery(e.target.value)}
                                placeholder={tr('Search by name, mobile, Client ID, place, parents, plan, or referral...', 'பெயர், மொபைல், ஊர், திட்டம் அல்லது பரிந்துரை குறியீட்டால் தேடு...')}
                                className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
                              />
                              {clientSearchQuery && (
                                <button type="button" onClick={() => setClientSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>

                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 text-[11px] font-bold whitespace-nowrap">
                              {tr(`Showing ${filteredClients.length} of ${clients.length}`, `${clients.length}-இல் ${filteredClients.length} காட்டப்படுகிறது`)}
                            </span>

                            {activeFilterCount > 0 && (
                              <button
                                type="button"
                                onClick={resetClientFilters}
                                className="px-2.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-bold cursor-pointer whitespace-nowrap"
                              >
                                {tr(`Reset (${activeFilterCount})`, `மீட்டமை (${activeFilterCount})`)}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={handleExportFilteredCsv}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>{tr(`Export CSV (${filteredClients.length})`, `CSV ஏற்றுமதி (${filteredClients.length})`)}</span>
                            </button>
                          </div>

                          {/* Row 2: Multi-Facet Client Filters & Sort */}
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-stone-400">
                              <Filter className="w-3.5 h-3.5" />
                              <span>{tr('Filters:', 'வடிகட்டிகள்:')}</span>
                            </span>

                            <select
                              aria-label="Filter clients by gender"
                              value={clientGenderFilter}
                              onChange={(e) => setClientGenderFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('All Genders', 'அனைத்து பாலினம்')}</option>
                              <option value="male">{tr('Male', 'ஆண்')}</option>
                              <option value="female">{tr('Female', 'பெண்')}</option>
                            </select>

                            <select
                              aria-label="Filter clients by referral source"
                              value={clientReferralFilter}
                              onChange={(e) => setClientReferralFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('All Sources', 'அனைத்து ஆதாரங்கள்')}</option>
                              <option value="direct">{tr('Direct Only', 'நேரடி மட்டும்')}</option>
                              <option value="referred">{tr('Referred Only (Any Astrologer)', 'ஜோதிடர் பரிந்துரை மட்டும்')}</option>
                              {uniqueRefs.map((code) => {
                                const aName = astroNameByRef.get(String(code).toUpperCase());
                                return (
                                  <option key={code} value={code}>
                                    {aName ? `${code} (${aName})` : code}
                                  </option>
                                );
                              })}
                            </select>

                            <select
                              aria-label="Filter clients by subscription plan"
                              value={clientPlanFilter}
                              onChange={(e) => setClientPlanFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('All Plan Status', 'அனைத்து திட்ட நிலை')}</option>
                              <option value="active">{tr('Active Plan Only', 'செயலில் திட்டம்')}</option>
                              <option value="expired">{tr('Expired Plan', 'காலாவதியான திட்டம்')}</option>
                              <option value="none">{tr('No Active Plan', 'திட்டம் இல்லை')}</option>
                              {uniqueClientPlans.map((pName) => (
                                <option key={pName} value={`plan:${pName}`}>👑 {pName}</option>
                              ))}
                            </select>

                            <select
                              aria-label="Filter clients by birth place or city"
                              value={clientPlaceFilter}
                              onChange={(e) => setClientPlaceFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('All Locations', 'அனைத்து இடங்கள்')}</option>
                              {uniquePlaces.map((pl) => (
                                <option key={pl} value={pl}>{pl}</option>
                              ))}
                            </select>

                            <select
                              aria-label="Filter clients by age group"
                              value={clientAgeFilter}
                              onChange={(e) => setClientAgeFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('All Ages', 'அனைத்து வயது')}</option>
                              <option value="u18">{tr('Under 18 yrs', '18 வயதுக்கு கீழ்')}</option>
                              <option value="18-25">{tr('18 – 25 yrs', '18 – 25 வயது')}</option>
                              <option value="26-35">{tr('26 – 35 yrs', '26 – 35 வயது')}</option>
                              <option value="36-50">{tr('36 – 50 yrs', '36 – 50 வயது')}</option>
                              <option value="50+">{tr('50+ yrs', '50+ வயது')}</option>
                            </select>

                            <select
                              aria-label="Filter clients by registration period"
                              value={clientJoinedFilter}
                              onChange={(e) => setClientJoinedFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('Registered: Any Time', 'பதிவு: எப்போதும்')}</option>
                              <option value="today">{tr('Joined Today', 'இன்று பதிவு')}</option>
                              <option value="7d">{tr('Last 7 Days', 'கடந்த 7 நாட்கள்')}</option>
                              <option value="30d">{tr('Last 30 Days', 'கடந்த 30 நாட்கள்')}</option>
                              <option value="year">{tr('This Year', 'இந்த ஆண்டு')}</option>
                            </select>

                            <select
                              aria-label="Filter clients by mobile availability"
                              value={clientMobileFilter}
                              onChange={(e) => setClientMobileFilter(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="all">{tr('All Contacts', 'அனைத்து தொடர்பு')}</option>
                              <option value="with">{tr('With Mobile', 'மொபைல் உள்ளவை')}</option>
                              <option value="without">{tr('No Mobile', 'மொபைல் இல்லாதவை')}</option>
                            </select>

                            <select
                              aria-label="Sort clients"
                              value={clientSortBy}
                              onChange={(e) => setClientSortBy(e.target.value)}
                              className={filterSelectCls}
                            >
                              <option value="newest">{tr('Sort: Newest First', 'வரிசை: புதியவை முதலில்')}</option>
                              <option value="oldest">{tr('Sort: Oldest First', 'வரிசை: பழையவை முதலில்')}</option>
                              <option value="name_asc">{tr('Sort: Name (A–Z)', 'வரிசை: பெயர் (A–Z)')}</option>
                              <option value="age_asc">{tr('Sort: Age (Youngest)', 'வரிசை: வயது (குறைவு)')}</option>
                              <option value="age_desc">{tr('Sort: Age (Oldest)', 'வரிசை: வயது (அதிகம்)')}</option>
                            </select>
                          </div>
                        </div>

                        {/* Live Assignment Feedback Banner */}
                        {assignFeedback && (
                          <div className={`mb-3 px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                            assignFeedback.type === 'error'
                              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                          }`}>
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>{assignFeedback.text}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setAssignFeedback(null)}
                              className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                              aria-label="Dismiss notification"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {/* Bulk Selection Action Bar (Admin & Super Admin) */}
                        {(() => {
                          const clientByIdMap = new Map(clients.map((cl) => [cl.id, cl]));
                          const validSelectedClients = selectedClientIds.map((id) => clientByIdMap.get(id)).filter(Boolean);
                          const filteredIds = filteredClients.map((cl) => cl.id).filter(Boolean);
                          const selectedFilteredCount = filteredIds.filter((id) => selectedClientIds.includes(id)).length;
                          const allFilteredSelected = filteredIds.length > 0 && selectedFilteredCount === filteredIds.length;
                          const directSelectedCount = validSelectedClients.filter((cl) => !resolveClientMappedAstroId(cl) && !cl.astrologerReferralCode).length;
                          const mappedSelectedCount = validSelectedClients.length - directSelectedCount;

                          return (
                            <>
                              {validSelectedClients.length > 0 && (
                                <div className="mb-3 p-3 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/45 border border-indigo-200 dark:border-indigo-800/70 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
                                  <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-bold">
                                      <Users className="w-3.5 h-3.5" />
                                      <span>{validSelectedClients.length} {tr('Selected', 'தேர்வு')}</span>
                                    </span>
                                    <span className="text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
                                      {directSelectedCount > 0 && `${directSelectedCount} ${tr('Direct', 'நேரடி')}`}
                                      {directSelectedCount > 0 && mappedSelectedCount > 0 && ' • '}
                                      {mappedSelectedCount > 0 && `${mappedSelectedCount} ${tr('Assigned', 'இணைக்கப்பட்டவை')}`}
                                    </span>
                                    {!allFilteredSelected && filteredIds.length > validSelectedClients.length && (
                                      <button
                                        type="button"
                                        onClick={() => setSelectedClientIds(Array.from(new Set([...selectedClientIds, ...filteredIds])))}
                                        className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline cursor-pointer"
                                      >
                                        {tr(`Select all ${filteredIds.length} filtered`, `வடிகட்டிய ${filteredIds.length} அனைத்தையும் தேர்வு செய்`)}
                                      </button>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => openBulkAssignModal(validSelectedClients)}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                    >
                                      <ArrowLeftRight className="w-3.5 h-3.5" />
                                      <span>{tr('Assign / Reassign Selected', 'தேர்வு செய்தவர்களை ஜோதிடருக்கு இணை / மாற்று')}</span>
                                    </button>
                                    {isSuperAdmin && (
                                      <button
                                        type="button"
                                        onClick={() => setPlanAssignTarget({ users: validSelectedClients, role: 'client' })}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                        title={tr('Bulk allot or revoke subscription plan for selected clients', 'தேர்வு செய்த வாடிக்கையாளர்களுக்கு மொத்தமாக திட்டம் ஒதுக்கு / நீக்கு')}
                                      >
                                        <Crown className="w-3.5 h-3.5" />
                                        <span>{tr(`Allot Plan (${validSelectedClients.length})`, `திட்டம் ஒதுக்கு (${validSelectedClients.length})`)}</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setSelectedClientIds([])}
                                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-stone-900 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-200 border border-slate-300 dark:border-stone-700 text-xs font-bold cursor-pointer"
                                    >
                                      {tr('Clear', 'அழி')}
                                    </button>
                                  </div>
                                </div>
                              )}

                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500 dark:text-stone-400 font-semibold">
                                      <th className="py-2 pl-2.5 pr-1.5 w-8">
                                        <input
                                          type="checkbox"
                                          aria-label={tr('Select all filtered clients', 'அனைத்து வாடிக்கையாளர்களையும் தேர்வு செய்')}
                                          checked={allFilteredSelected}
                                          ref={(el) => {
                                            if (el) el.indeterminate = selectedFilteredCount > 0 && !allFilteredSelected;
                                          }}
                                          onChange={(e) => {
                                            if (e.target.checked) {
                                              setSelectedClientIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
                                            } else {
                                              const filteredSet = new Set(filteredIds);
                                              setSelectedClientIds((prev) => prev.filter((id) => !filteredSet.has(id)));
                                            }
                                          }}
                                          className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer align-middle"
                                        />
                                      </th>
                                      <th className="py-2 px-2.5 whitespace-nowrap">{tr('Client ID', 'வாடிக்கையாளர் எண்')}</th>
                                      <th className="py-2 px-2.5">{tr('Name', 'பெயர்')}</th>
                                      <th className="py-2 px-2.5">{tr('Category', 'வகை')}</th>
                                      <th className="py-2 px-2.5">{tr('Mobile', 'மொபைல்')}</th>
                                      <th className="py-2 px-2.5">{tr('Parents', 'பெற்றோர்')}</th>
                                      <th className="py-2 px-2.5 whitespace-nowrap">{tr('Birth Date & Time', 'பிறந்த தேதி & நேரம்')}</th>
                                      <th className="py-2 px-2.5">{tr('Birth Place', 'பிறந்த இடம்')}</th>
                                      <th className="py-2 px-2.5">{tr('Astrologer / Referral', 'ஜோதிடர் / பரிந்துரை')}</th>
                                      <th className="py-2 px-2.5 whitespace-nowrap">{tr('Plan Activated', 'செயலில் உள்ள திட்டம்')}</th>
                                      <th className="py-2 px-2.5 text-right">{tr('Action', 'செயல்')}</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                                    {filteredClients.length === 0 ? (
                                      <tr>
                                        <td colSpan="11" className="py-8 text-center text-slate-400 font-medium">
                                          <div>{tr('No registered clients match the active search/filters.', 'தேர்வு செய்த வடிகட்டிகளுக்கு பொருந்தும் வாடிக்கையாளர்கள் இல்லை.')}</div>
                                          {activeFilterCount > 0 && (
                                            <button
                                              type="button"
                                              onClick={resetClientFilters}
                                              className="mt-2 px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:underline cursor-pointer"
                                            >
                                              {tr('Clear all filters', 'வடிகட்டிகளை நீக்கு')}
                                            </button>
                                          )}
                                        </td>
                                      </tr>
                                    ) : filteredClients.map((c) => {
                                      const cats = getCats(c);
                                      const engName = toEnglishName(c.name);
                                      const engFather = c.fatherName ? toEnglishName(c.fatherName) : '-';
                                      const engMother = c.motherName ? toEnglishName(c.motherName) : '-';
                                      const displayClientId = c.clientCode || c.id || '—';
                                      const planName = c.subscriptionPlanName || '';
                                      const isPlanExpired = Boolean(c.subscriptionExpiresAt && new Date(c.subscriptionExpiresAt).getTime() < Date.now());
                                      const isChecked = selectedClientIds.includes(c.id);
                                      const mappedAstroId = resolveClientMappedAstroId(c);
                                      const mappedAstroObj = mappedAstroId ? astrologers.find((a) => a.id === mappedAstroId) : null;
                                      const mappedAstroName = mappedAstroObj
                                        ? toEnglishName(mappedAstroObj.name)
                                        : c.assignedAstrologerName
                                          ? toEnglishName(c.assignedAstrologerName)
                                          : (c.astrologerReferralCode ? astroNameByRef.get(String(c.astrologerReferralCode).toUpperCase()) || '' : '');
                                      const isAssigned = Boolean(mappedAstroId || c.astrologerReferralCode);

                                      return (
                                        <tr
                                          key={c.id}
                                          className={isChecked
                                            ? 'bg-indigo-50/70 dark:bg-indigo-950/30 hover:bg-indigo-50 dark:hover:bg-indigo-950/45'
                                            : 'hover:bg-amber-50/40 dark:hover:bg-stone-800/70'}
                                        >
                                          <td className="py-2.5 pl-2.5 pr-1.5">
                                            <input
                                              type="checkbox"
                                              aria-label={`Select ${engName}`}
                                              checked={isChecked}
                                              onChange={() => toggleSelectClientId(c.id)}
                                              className="w-3.5 h-3.5 rounded accent-indigo-600 cursor-pointer align-middle"
                                            />
                                          </td>
                                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 border border-slate-200 dark:border-stone-700">
                                              {displayClientId}
                                            </span>
                                          </td>
                                          <td
                                            className="py-2.5 px-2.5 font-bold text-slate-900 dark:text-stone-100 notranslate"
                                            data-no-translate="true"
                                            translate="no"
                                            title={c.name !== engName ? `${engName} (${c.name})` : engName}
                                          >
                                            {engName}
                                          </td>
                                          <td className="py-2.5 px-2.5">
                                            <div className="flex flex-wrap gap-1">
                                              {cats.includes('horoscope') && (
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50">
                                                  {tr('Horoscope', 'ஜாதகம்')}
                                                </span>
                                              )}
                                              {cats.includes('matchmaking') && (
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50">
                                                  {tr('Match Making', 'திருமணப் பொருத்தம்')}
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-2.5 font-mono text-amber-800 dark:text-amber-300 font-bold">
                                            {c.mobile || <span className="text-slate-400 font-sans font-normal">—</span>}
                                          </td>
                                          <td className="py-2.5 px-2.5 text-slate-600 dark:text-stone-400 notranslate" data-no-translate="true" translate="no">
                                            {engFather} / {engMother}
                                          </td>
                                          <td className="py-2.5 px-2.5 text-slate-700 dark:text-stone-300 whitespace-nowrap">{formatDobDDMMYYYY(c.dob)} @ {formatTime12Hour(c.dobTime)}</td>
                                          <td className="py-2.5 px-2.5 text-slate-700 dark:text-stone-300">{c.dobPlace}</td>
                                          <td className="py-2.5 px-2.5">
                                            {isAssigned ? (
                                              <div className="flex flex-col gap-0.5">
                                                <span className="w-fit text-indigo-700 dark:text-indigo-300 font-bold bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800/50 text-[10px] whitespace-nowrap">
                                                  {c.astrologerReferralCode || mappedAstroObj?.referralCode || tr('Mapped', 'இணைப்பு')}
                                                </span>
                                                {mappedAstroName && (
                                                  <span className="text-[10px] font-semibold text-slate-700 dark:text-stone-300 truncate max-w-[140px]" title={mappedAstroName}>
                                                    {mappedAstroName}
                                                  </span>
                                                )}
                                              </div>
                                            ) : (
                                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-stone-800 text-slate-500 dark:text-stone-400 border border-slate-200 dark:border-stone-700">
                                                {tr('Direct', 'நேரடி')}
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-2.5 whitespace-nowrap">
                                            {planName ? (
                                              <div className="flex flex-col gap-0.5">
                                                <span className={`inline-flex items-center gap-1 w-fit text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                                  isPlanExpired
                                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                                                    : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                                }`}>
                                                  👑 {planName}{isPlanExpired ? ` (${tr('Expired', 'காலாவதி')})` : ''}
                                                </span>
                                                {c.hasCustomLimitOverrides && !isPlanExpired && (
                                                  <span className="inline-flex items-center gap-1 w-fit text-[9.5px] font-black px-1.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                                    <Sliders className="w-2.5 h-2.5" />
                                                    {tr('Custom', 'தனிப்பயன்')} ({c.customLimitOverridesCount || 1})
                                                  </span>
                                                )}
                                                {c.subscriptionExpiresAt && (
                                                  <span className="text-[9px] text-slate-500 dark:text-stone-400 font-medium pl-1">
                                                    {tr('Exp', 'முடிவு')}: {formatDobDDMMYYYY(c.subscriptionExpiresAt)}
                                                  </span>
                                                )}
                                              </div>
                                            ) : (
                                              <span className="text-[10px] text-slate-400 dark:text-stone-500 font-medium">
                                                {tr('No Active Plan', 'திட்டம் இல்லை')}
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-2.5 text-right">
                                            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                              <button
                                                type="button"
                                                onClick={() => openSingleAssignModal(c)}
                                                className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer whitespace-nowrap ${
                                                  isAssigned
                                                    ? 'bg-violet-50 dark:bg-violet-950/35 hover:bg-violet-600 hover:text-white text-violet-700 dark:text-violet-300 border-violet-300 dark:border-violet-700/60'
                                                    : 'bg-indigo-50 dark:bg-indigo-950/35 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700/60'
                                                }`}
                                                title={isAssigned
                                                  ? tr('Reassign client to another astrologer or Direct', 'வேறு ஜோதிடருக்கு மாற்று அல்லது நேரடி ஆக்கு')
                                                  : tr('Assign direct client to an astrologer', 'நேரடி வாடிக்கையாளரை ஜோதிடருக்கு இணை')}
                                              >
                                                <ArrowLeftRight className="w-3 h-3" />
                                                <span>{isAssigned ? tr('Reassign', 'மாற்று') : tr('Assign', 'இணை')}</span>
                                              </button>
                                              <button
                                                onClick={() => handleInspectClient(c.id || c.clientCode || c.mobile, c)}
                                                className="bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-500 hover:text-slate-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap"
                                              >
                                                {tr('Inspect Profile', 'விவரம் பார்')}
                                              </button>
                                              {isSuperAdmin && (
                                                <button
                                                  type="button"
                                                  onClick={() => setPlanAssignTarget({ user: c, role: 'client' })}
                                                  className="bg-emerald-50 dark:bg-emerald-950/35 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700/60 text-xs px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap"
                                                  title={tr('Activate Subscription Plan', 'சந்தா திட்டம் இயக்கு')}
                                                >
                                                  👑 {tr('Plan', 'திட்டம்')}
                                                </button>
                                              )}
                                              {isSuperAdmin && (
                                                <button
                                                  type="button"
                                                  onClick={() => setCustomLimitsTarget({ user: c, role: 'client' })}
                                                  className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg font-bold border transition-all cursor-pointer whitespace-nowrap ${
                                                    c.hasCustomLimitOverrides
                                                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-600'
                                                      : 'bg-indigo-50 dark:bg-indigo-950/35 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700/60'
                                                  }`}
                                                  title={tr('Edit custom feature limits & module access for this client', 'இந்த வாடிக்கையாளருக்கு மட்டும் தனிப்பயன் வரம்புகளைத் திருத்து')}
                                                >
                                                  <Sliders className="w-3 h-3" />
                                                  <span>{tr('Limits', 'வரம்பு')}</span>
                                                </button>
                                              )}
                                              {isSuperAdmin && (
                                                <button
                                                  onClick={() => handleDeleteClient(c.id || c.mobile, engName)}
                                                  className="bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-600 hover:text-white text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-700/60 text-xs px-2 py-1 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap"
                                                  title={tr('Delete Client', 'வாடிக்கையாளரை நீக்கு')}
                                                >
                                                  {tr('Delete', 'நீக்கு')}
                                                </button>
                                              )}
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </>
                          );
                        })()}
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ASTROLOGERS */}
          {activeTab === 'astrologers' && (
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
              {(() => {
                const tokenizeField = (val) => {
                  if (Array.isArray(val)) return val.map((x) => String(x || '').trim()).filter(Boolean);
                  return String(val || '')
                    .split(/[,|•/]/)
                    .map((x) => x.trim())
                    .filter(Boolean);
                };
                const getAstroLocation = (a) => {
                  const raw = String(a.city || a.state || a.address || '').trim();
                  if (!raw) return '';
                  return raw.split(',')[0].trim();
                };
                const getAstroPlanState = (a) => {
                  if (!a.subscriptionPlanName) return 'none';
                  const expired = Boolean(a.subscriptionExpiresAt && new Date(a.subscriptionExpiresAt).getTime() < Date.now());
                  return expired ? 'expired' : 'active';
                };

                const uniqueSpecs = Array.from(new Set(astrologers.flatMap((a) => tokenizeField(a.specializations)))).sort((a, b) => a.localeCompare(b));
                const uniqueLocations = Array.from(new Set(astrologers.map(getAstroLocation).filter(Boolean))).sort((a, b) => a.localeCompare(b));
                const uniqueLangs = Array.from(new Set(astrologers.flatMap((a) => tokenizeField(a.languages)))).sort((a, b) => a.localeCompare(b));
                const uniqueAstroPlans = Array.from(new Set(astrologers.map((a) => a.subscriptionPlanName).filter(Boolean))).sort();

                const indCount = astrologers.filter((a) => a.type !== 'company').length;
                const firmCount = astrologers.filter((a) => a.type === 'company').length;
                const q = astroSearchQuery.trim().toLowerCase();
                const qCompact = q.replace(/[\s-]+/g, '');

                const matchedAstros = astrologers.filter((a) => {
                  if (astroTypeFilter === 'individual' && a.type === 'company') return false;
                  if (astroTypeFilter === 'company' && a.type !== 'company') return false;

                  if (astroPlanFilter !== 'all') {
                    const pState = getAstroPlanState(a);
                    if (astroPlanFilter === 'active' && pState !== 'active') return false;
                    if (astroPlanFilter === 'expired' && pState !== 'expired') return false;
                    if (astroPlanFilter === 'none' && pState !== 'none') return false;
                    if (astroPlanFilter.startsWith('plan:') && a.subscriptionPlanName !== astroPlanFilter.slice(5)) return false;
                  }

                  if (astroStatusFilter === 'online' && !a.isOnline) return false;
                  if (astroStatusFilter === 'offline' && a.isOnline) return false;
                  if (astroStatusFilter === 'verified' && a.verified === false) return false;
                  if (astroStatusFilter === 'unverified' && a.verified !== false) return false;

                  if (astroSpecFilter !== 'all') {
                    const specs = tokenizeField(a.specializations).map((s) => s.toLowerCase());
                    if (!specs.includes(astroSpecFilter.toLowerCase())) return false;
                  }

                  if (astroLocationFilter !== 'all') {
                    const locHay = `${a.city || ''} ${a.state || ''} ${a.country || ''} ${a.address || ''}`.toLowerCase();
                    if (!locHay.includes(astroLocationFilter.toLowerCase())) return false;
                  }

                  if (astroLangFilter !== 'all') {
                    const langs = tokenizeField(a.languages).map((l) => l.toLowerCase());
                    if (!langs.includes(astroLangFilter.toLowerCase())) return false;
                  }

                  const refCount = Number(a.referredClientsCount || 0);
                  if (astroReferralFilter === 'has' && refCount < 1) return false;
                  if (astroReferralFilter === 'top5' && refCount < 5) return false;
                  if (astroReferralFilter === 'none' && refCount > 0) return false;

                  if (q) {
                    const refCompact = String(a.referralCode || '').replace(/[\s-]+/g, '').toLowerCase();
                    const specStr = Array.isArray(a.specializations) ? a.specializations.join(' ') : (a.specializations || '');
                    const langStr = Array.isArray(a.languages) ? a.languages.join(' ') : (a.languages || '');
                    const hay = `${a.name || ''} ${toEnglishName(a.name)} ${a.contactPerson || ''} ${a.mobile || ''} ${a.email || ''} ${a.username || ''} ${a.referralCode || ''} ${a.address || ''} ${a.city || ''} ${a.state || ''} ${a.country || ''} ${specStr} ${langStr} ${a.subscriptionPlanName || ''} ${a.gstNumber || ''}`.toLowerCase();
                    if (!hay.includes(q) && !(refCompact && refCompact.includes(qCompact))) return false;
                  }

                  return true;
                });

                const filteredAstros = matchedAstros.slice();
                if (astroSortBy === 'newest') {
                  filteredAstros.reverse();
                } else if (astroSortBy === 'referrals_desc') {
                  filteredAstros.sort((a, b) => Number(b.referredClientsCount || 0) - Number(a.referredClientsCount || 0));
                } else if (astroSortBy === 'name_asc') {
                  filteredAstros.sort((a, b) => toEnglishName(a.name).localeCompare(toEnglishName(b.name)));
                } else if (astroSortBy === 'rating_desc') {
                  filteredAstros.sort((a, b) => Number(b.rating ?? 5) - Number(a.rating ?? 5));
                }

                const resetAstroFilters = () => {
                  setAstroSearchQuery('');
                  setAstroTypeFilter('all');
                  setAstroPlanFilter('all');
                  setAstroStatusFilter('all');
                  setAstroSpecFilter('all');
                  setAstroLocationFilter('all');
                  setAstroLangFilter('all');
                  setAstroReferralFilter('all');
                  setAstroSortBy('newest');
                };

                const activeAstroFilterCount = [
                  Boolean(q),
                  astroTypeFilter !== 'all',
                  astroPlanFilter !== 'all',
                  astroStatusFilter !== 'all',
                  astroSpecFilter !== 'all',
                  astroLocationFilter !== 'all',
                  astroLangFilter !== 'all',
                  astroReferralFilter !== 'all',
                  astroSortBy !== 'newest',
                ].filter(Boolean).length;

                const handleExportAstroCsv = () => {
                  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
                  const headers = ['Name / Firm', 'Type', 'Mobile', 'Email', 'Address', 'City', 'State', 'Specializations', 'Languages', 'Referral Code', 'Referred Clients', 'Plan Activated', 'Status'];
                  const rows = filteredAstros.map((a) => [
                    toEnglishName(a.name),
                    a.type === 'company' ? 'Firm' : 'Individual',
                    a.mobile || '',
                    a.email || '',
                    a.address || '',
                    a.city || '',
                    a.state || '',
                    Array.isArray(a.specializations) ? a.specializations.join(', ') : (a.specializations || ''),
                    Array.isArray(a.languages) ? a.languages.join(', ') : (a.languages || ''),
                    a.referralCode || '',
                    a.referredClientsCount || 0,
                    a.subscriptionPlanName || 'No Active Plan',
                    a.isOnline ? 'Online' : 'Offline',
                  ].map(esc).join(','));
                  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = `astrojit_astrologers_${astroTypeFilter}_${new Date().toISOString().slice(0, 10)}.csv`;
                  link.click();
                  URL.revokeObjectURL(url);
                };

                const filterSelectCls = 'px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-800 dark:text-stone-200 font-semibold text-xs';

                return (
                  <>
                    {/* Header + Type Quick Tabs + Register Button */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-2.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100">
                          {tr('Practicing Astrologers & Firms Directory', 'ஜோதிடர்கள் & நிறுவனங்கள் பட்டியல்')}
                        </h3>
                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => openRegisterModal('astrologer')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>{tr('Register Astrologer', 'ஜோதிடர் பதிவு')}</span>
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          { id: 'all', label: tr(`All (${astrologers.length})`, `அனைத்தும் (${astrologers.length})`) },
                          { id: 'individual', label: tr(`Individual (${indCount})`, `தனிப்பட்ட (${indCount})`) },
                          { id: 'company', label: tr(`Firms / Centres (${firmCount})`, `நிறுவனங்கள் (${firmCount})`) },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setAstroTypeFilter(tab.id)}
                            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer ${
                              astroTypeFilter === tab.id
                                ? (tab.id === 'company'
                                    ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                    : 'bg-indigo-600 text-white border-indigo-600 shadow-xs')
                                : 'bg-slate-50 dark:bg-stone-900 text-slate-700 dark:text-stone-300 border-slate-200 dark:border-stone-700 hover:bg-slate-100'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Search, Multi-Filters, Sort & CSV Export Toolbar */}
                    <div className="space-y-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative flex-1 min-w-[220px]">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={astroSearchQuery}
                            onChange={(e) => setAstroSearchQuery(e.target.value)}
                            placeholder={tr('Search by name, firm, mobile, referral code, city, specialization, or plan...', 'பெயர், மொபைல், பரிந்துரை குறியீடு, ஊர் அல்லது சிறப்புத் துறையால் தேடு...')}
                            className="w-full pl-8 pr-7 py-1.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-slate-900 dark:text-stone-100 focus:outline-none focus:border-indigo-500"
                          />
                          {astroSearchQuery && (
                            <button type="button" onClick={() => setAstroSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 text-[11px] font-bold whitespace-nowrap">
                          {tr(`Showing ${filteredAstros.length} of ${astrologers.length}`, `${astrologers.length}-இல் ${filteredAstros.length} காட்டப்படுகிறது`)}
                        </span>

                        {activeAstroFilterCount > 0 && (
                          <button
                            type="button"
                            onClick={resetAstroFilters}
                            className="px-2.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 font-bold cursor-pointer whitespace-nowrap"
                          >
                            {tr(`Reset (${activeAstroFilterCount})`, `மீட்டமை (${activeAstroFilterCount})`)}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={handleExportAstroCsv}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>{tr(`Export CSV (${filteredAstros.length})`, `CSV ஏற்றுமதி (${filteredAstros.length})`)}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-stone-400">
                          <Filter className="w-3.5 h-3.5" />
                          <span>{tr('Filters:', 'வடிகட்டிகள்:')}</span>
                        </span>

                        <select
                          aria-label="Filter astrologers by plan status"
                          value={astroPlanFilter}
                          onChange={(e) => setAstroPlanFilter(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="all">{tr('All Plan Status', 'அனைத்து திட்ட நிலை')}</option>
                          <option value="active">{tr('Active Plan Only', 'செயலில் திட்டம்')}</option>
                          <option value="expired">{tr('Expired Plan', 'காலாவதியான திட்டம்')}</option>
                          <option value="none">{tr('No Active Plan', 'திட்டம் இல்லை')}</option>
                          {uniqueAstroPlans.map((pName) => (
                            <option key={pName} value={`plan:${pName}`}>👑 {pName}</option>
                          ))}
                        </select>

                        <select
                          aria-label="Filter astrologers by status"
                          value={astroStatusFilter}
                          onChange={(e) => setAstroStatusFilter(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="all">{tr('All Status', 'அனைத்து நிலை')}</option>
                          <option value="online">{tr('Online Now', 'ஆன்லைன்')}</option>
                          <option value="offline">{tr('Offline', 'ஆஃப்லைன்')}</option>
                          <option value="verified">{tr('Verified', 'சரிபார்க்கப்பட்டது')}</option>
                          <option value="unverified">{tr('Unverified', 'சரிபார்க்கப்படாதவை')}</option>
                        </select>

                        <select
                          aria-label="Filter astrologers by specialization"
                          value={astroSpecFilter}
                          onChange={(e) => setAstroSpecFilter(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="all">{tr('All Specializations', 'அனைத்து சிறப்புத் துறைகள்')}</option>
                          {uniqueSpecs.map((sp) => (
                            <option key={sp} value={sp}>{sp}</option>
                          ))}
                        </select>

                        <select
                          aria-label="Filter astrologers by location"
                          value={astroLocationFilter}
                          onChange={(e) => setAstroLocationFilter(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="all">{tr('All Locations', 'அனைத்து இடங்கள்')}</option>
                          {uniqueLocations.map((loc) => (
                            <option key={loc} value={loc}>{loc}</option>
                          ))}
                        </select>

                        <select
                          aria-label="Filter astrologers by language"
                          value={astroLangFilter}
                          onChange={(e) => setAstroLangFilter(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="all">{tr('All Languages', 'அனைத்து மொழிகள்')}</option>
                          {uniqueLangs.map((lg) => (
                            <option key={lg} value={lg}>{lg}</option>
                          ))}
                        </select>

                        <select
                          aria-label="Filter astrologers by referral activity"
                          value={astroReferralFilter}
                          onChange={(e) => setAstroReferralFilter(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="all">{tr('All Referrals', 'அனைத்து பரிந்துரைகள்')}</option>
                          <option value="has">{tr('Has Referred Clients (1+)', 'பரிந்துரை உள்ளவர்கள் (1+)')}</option>
                          <option value="top5">{tr('Top Referrers (5+)', 'சிறந்த பரிந்துரையாளர்கள் (5+)')}</option>
                          <option value="none">{tr('No Referrals (0)', 'பரிந்துரை இல்லை (0)')}</option>
                        </select>

                        <select
                          aria-label="Sort astrologers"
                          value={astroSortBy}
                          onChange={(e) => setAstroSortBy(e.target.value)}
                          className={filterSelectCls}
                        >
                          <option value="newest">{tr('Sort: Newest First', 'வரிசை: புதியவை முதலில்')}</option>
                          <option value="referrals_desc">{tr('Sort: Most Referred', 'வரிசை: அதிக பரிந்துரை')}</option>
                          <option value="name_asc">{tr('Sort: Name (A–Z)', 'வரிசை: பெயர் (A–Z)')}</option>
                          <option value="rating_desc">{tr('Sort: Highest Rating', 'வரிசை: அதிக மதிப்பீடு')}</option>
                        </select>
                      </div>
                    </div>

                    {/* Astrologer Bulk Plan Feedback Banner */}
                    {astroPlanFeedback && (
                      <div className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                        astroPlanFeedback.type === 'error'
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                      }`}>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{astroPlanFeedback.text}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAstroPlanFeedback(null)}
                          className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                          aria-label="Dismiss notification"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Bulk Selection & Plan Allotment Bar for Astrologer Network (Super Admin) */}
                    {(() => {
                      const astroByIdMap = new Map(astrologers.map((a) => [a.id, a]));
                      const validSelectedAstros = selectedAstroIds.map((id) => astroByIdMap.get(id)).filter(Boolean);
                      const filteredAstroIds = filteredAstros.map((a) => a.id).filter(Boolean);
                      const selectedFilteredAstroCount = filteredAstroIds.filter((id) => selectedAstroIds.includes(id)).length;
                      const allFilteredAstrosSelected = filteredAstroIds.length > 0 && selectedFilteredAstroCount === filteredAstroIds.length;
                      const nowMsAstro = Date.now();
                      const activePlanAstroCount = validSelectedAstros.filter(
                        (a) => Boolean(a.activePlanId || a.subscriptionPlanName) && (!a.subscriptionExpiresAt || new Date(a.subscriptionExpiresAt).getTime() > nowMsAstro)
                      ).length;
                      const noOrExpPlanAstroCount = validSelectedAstros.length - activePlanAstroCount;

                      return (
                        <>
                          {isSuperAdmin && validSelectedAstros.length > 0 && (
                            <div className="p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2.5 shadow-2xs">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold">
                                  <Compass className="w-3.5 h-3.5" />
                                  <span>{validSelectedAstros.length} {tr('Astrologers Selected', 'ஜோதிடர்கள் தேர்வு')}</span>
                                </span>
                                <span className="text-[11px] font-semibold text-emerald-900 dark:text-emerald-200">
                                  {noOrExpPlanAstroCount > 0 && `${noOrExpPlanAstroCount} ${tr('No / Expired Plan', 'திட்டம் இல்லை / காலாவதி')}`}
                                  {noOrExpPlanAstroCount > 0 && activePlanAstroCount > 0 && ' • '}
                                  {activePlanAstroCount > 0 && `${activePlanAstroCount} ${tr('Active Plan', 'செயலில் திட்டம்')}`}
                                </span>
                                {!allFilteredAstrosSelected && filteredAstroIds.length > validSelectedAstros.length && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAstroIds(Array.from(new Set([...selectedAstroIds, ...filteredAstroIds])))}
                                    className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline cursor-pointer"
                                  >
                                    {tr(`Select all ${filteredAstroIds.length} filtered`, `வடிகட்டிய ${filteredAstroIds.length} அனைத்தையும் தேர்வு செய்`)}
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPlanAssignTarget({ users: validSelectedAstros, role: 'astrologer' })}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                                >
                                  <Crown className="w-3.5 h-3.5" />
                                  <span>{tr(`Allot Plan (${validSelectedAstros.length})`, `திட்டம் ஒதுக்கு (${validSelectedAstros.length})`)}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedAstroIds([])}
                                  className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-stone-900 hover:bg-slate-100 dark:hover:bg-stone-800 text-slate-700 dark:text-stone-200 border border-slate-300 dark:border-stone-700 text-xs font-bold cursor-pointer"
                                >
                                  {tr('Clear', 'அழி')}
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500 dark:text-stone-400 font-semibold">
                                  {isSuperAdmin && (
                                    <th className="py-2 pl-2.5 pr-1.5 w-8">
                                      <input
                                        type="checkbox"
                                        aria-label={tr('Select all filtered astrologers', 'அனைத்து ஜோதிடர்களையும் தேர்வு செய்')}
                                        checked={allFilteredAstrosSelected}
                                        ref={(el) => {
                                          if (el) el.indeterminate = selectedFilteredAstroCount > 0 && !allFilteredAstrosSelected;
                                        }}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedAstroIds((prev) => Array.from(new Set([...prev, ...filteredAstroIds])));
                                          } else {
                                            const fSet = new Set(filteredAstroIds);
                                            setSelectedAstroIds((prev) => prev.filter((id) => !fSet.has(id)));
                                          }
                                        }}
                                        className="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer align-middle"
                                      />
                                    </th>
                                  )}
                                  <th className="py-2 px-2.5">Name / Firm</th>
                                  <th className="py-2 px-2.5">Type</th>
                                  <th className="py-2 px-2.5">Mobile</th>
                                  <th className="py-2 px-2.5">Address</th>
                                  <th className="py-2 px-2.5">Specializations</th>
                                  <th className="py-2 px-2.5">Referral Code</th>
                                  <th className="py-2 px-2.5 text-right">Referred Clients</th>
                                  <th className="py-2 px-2.5 text-right">{tr('Actions', 'செயல்கள்')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                                {filteredAstros.length === 0 ? (
                                  <tr>
                                    <td colSpan={isSuperAdmin ? '9' : '8'} className="py-8 text-center text-slate-400 font-medium">
                                      <div>
                                        {astrologers.length === 0
                                          ? tr('No registered astrologers found.', 'பதிவு செய்யப்பட்ட ஜோதிடர்கள் இல்லை.')
                                          : tr('No astrologers match the active search/filters.', 'தேர்வு செய்த வடிகட்டிகளுக்கு பொருந்தும் ஜோதிடர்கள் இல்லை.')}
                                      </div>
                                      {activeAstroFilterCount > 0 && (
                                        <button
                                          type="button"
                                          onClick={resetAstroFilters}
                                          className="mt-2 px-3 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold hover:underline cursor-pointer"
                                        >
                                          {tr('Clear all filters', 'வடிகட்டிகளை நீக்கு')}
                                        </button>
                                      )}
                                    </td>
                                  </tr>
                                ) : filteredAstros.map((a) => {
                                  const isAstroPlanExpired = Boolean(a.subscriptionExpiresAt && new Date(a.subscriptionExpiresAt).getTime() < Date.now());
                                  const isAstroChecked = selectedAstroIds.includes(a.id);
                                  return (
                                    <tr
                                      key={a.id}
                                      className={isAstroChecked
                                        ? 'bg-emerald-50/70 dark:bg-emerald-950/25 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                                        : 'hover:bg-amber-50/40 dark:hover:bg-stone-800/70'}
                                    >
                                      {isSuperAdmin && (
                                        <td className="py-2.5 pl-2.5 pr-1.5">
                                          <input
                                            type="checkbox"
                                            aria-label={`Select ${toEnglishName(a.name)}`}
                                            checked={isAstroChecked}
                                            onChange={() => toggleSelectAstroId(a.id)}
                                            className="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer align-middle"
                                          />
                                        </td>
                                      )}
                                      <td className="py-2.5 px-2.5">
                                        <div
                                          className="font-bold text-slate-900 dark:text-stone-100 notranslate"
                                          data-no-translate="true"
                                          translate="no"
                                          title={a.name !== toEnglishName(a.name) ? `${toEnglishName(a.name)} (${a.name})` : a.name}
                                        >
                                          {toEnglishName(a.name)}
                                        </div>
                                        {a.subscriptionPlanName ? (
                                          <span className={`inline-block mt-0.5 px-1.5 py-0.5 rounded border text-[9.5px] font-bold ${
                                            isAstroPlanExpired
                                              ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/50'
                                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/50'
                                          }`}>
                                            👑 {a.subscriptionPlanName}{isAstroPlanExpired ? ` (${tr('Expired', 'காலாவதி')})` : ''}
                                          </span>
                                        ) : (
                                          <span className="inline-block mt-0.5 text-[9.5px] text-slate-400">No Active Plan</span>
                                        )}
                                        {a.hasCustomLimitOverrides && !isAstroPlanExpired && (
                                          <span className="inline-flex items-center gap-0.5 ml-1 mt-0.5 px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/50 text-[9.5px] font-black">
                                            <Sliders className="w-2.5 h-2.5" />
                                            {tr('Custom', 'தனிப்பயன்')} ({a.customLimitOverridesCount || 1})
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-2.5">
                                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                          a.type === 'company'
                                            ? 'bg-purple-50 dark:bg-purple-950/35 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800/50'
                                            : 'bg-indigo-50 dark:bg-indigo-950/35 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/50'
                                        }`}>
                                          {a.type === 'company' ? 'Firm' : 'Individual'}
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-2.5 font-mono text-amber-800 dark:text-amber-300 font-bold">{a.mobile}</td>
                                      <td className="py-2.5 px-2.5 text-slate-600 dark:text-stone-400 max-w-[180px] truncate">{a.address}</td>
                                      <td className="py-2.5 px-2.5 text-slate-600 dark:text-stone-400">
                                        {Array.isArray(a.specializations) ? a.specializations.join(', ') : a.specializations}
                                      </td>
                                      <td className="py-2.5 px-2.5 font-mono text-amber-900 dark:text-amber-300 font-bold">{a.referralCode}</td>
                                      <td className="py-2.5 px-2.5 text-right font-black text-indigo-800 dark:text-indigo-300">
                                        {a.referredClientsCount || 0}
                                      </td>
                                      <td className="py-2.5 px-2.5 text-right">
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => setSelectedAstrologer(a)}
                                            title={tr('View Astrologer Details', 'ஜோதிடர் விவரம் பார்க்க')}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] cursor-pointer transition-colors"
                                          >
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>{tr('View', 'பார்க்க')}</span>
                                          </button>
                                          {isSuperAdmin && (
                                            <button
                                              type="button"
                                              onClick={() => setPlanAssignTarget({ user: a, role: 'astrologer' })}
                                              title={tr('Activate Subscription Plan', 'சந்தா திட்டம் இயக்கு')}
                                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-bold text-[11px] cursor-pointer transition-colors"
                                            >
                                              <span>👑 {tr('Activate Plan', 'திட்டம் இயக்கு')}</span>
                                            </button>
                                          )}
                                          {isSuperAdmin && (
                                            <button
                                              type="button"
                                              onClick={() => setCustomLimitsTarget({ user: a, role: 'astrologer' })}
                                              title={tr('Edit custom feature limits & module access for this astrologer', 'இந்த ஜோதிடருக்கு மட்டும் தனிப்பயன் வரம்புகளைத் திருத்து')}
                                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition-colors ${
                                                a.hasCustomLimitOverrides
                                                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                                                  : 'bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300'
                                              }`}
                                            >
                                              <Sliders className="w-3 h-3" />
                                              <span>{tr('Limits', 'வரம்பு')}</span>
                                            </button>
                                          )}
                                          {isSuperAdmin && (
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteAstrologer(a)}
                                              title={tr('Delete Astrologer', 'ஜோதிடரை நீக்கு')}
                                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-bold text-[11px] cursor-pointer transition-colors"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                              <span>{tr('Delete', 'நீக்கு')}</span>
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </>
                      );
                    })()}
                  </>
                );
              })()}
            </div>
          )}

          {/* Astrologer Detail View Modal */}
          {selectedAstrologer && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
                <div className="sticky top-0 bg-gradient-to-r from-[#5C1219] to-[#7A1A22] text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
                  <div className="flex items-center gap-3 min-w-0">
                    {selectedAstrologer.logoUrl ? (
                      <img src={selectedAstrologer.logoUrl} alt="" className="w-10 h-10 rounded-xl object-cover bg-white/90 p-0.5 shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-amber-200" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-black truncate">{selectedAstrologer.name}</h3>
                      <p className="text-[11px] text-amber-200/90">
                        {selectedAstrologer.type === 'company' ? tr('Astrology Firm / Centre', 'ஜோதிட மையம் / நிறுவனம்') : tr('Individual Astrologer', 'தனிப்பட்ட ஜோதிடர்')}
                        {selectedAstrologer.referralCode ? ` • ${selectedAstrologer.referralCode}` : ''}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedAstrologer(null)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <UserCheck className="w-3 h-3" /> {tr('Account & Login Info', 'கணக்கு & உள்நுழைவு')}
                      </div>
                      <div className="mt-1 space-y-0.5 text-slate-700 dark:text-stone-300">
                        <div>
                          <span className="text-slate-400">Type:</span>{' '}
                          <strong className="text-slate-900 dark:text-stone-100">
                            {selectedAstrologer.type === 'company' ? 'Astrology Firm / Centre' : 'Individual Astrologer'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-400">Username:</span>{' '}
                          <span className="font-mono font-bold text-slate-900 dark:text-stone-100">{selectedAstrologer.username || selectedAstrologer.mobile || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Referral Code:</span>{' '}
                          <span className="font-mono font-bold text-amber-800 dark:text-amber-300">{selectedAstrologer.referralCode || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400">Account ID:</span>{' '}
                          <span className="font-mono text-[11px] text-slate-500">{selectedAstrologer.id || '—'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Phone className="w-3 h-3" /> {tr('Contact Details', 'தொடர்பு விவரங்கள்')}
                      </div>
                      <div className="font-mono font-bold text-amber-800 dark:text-amber-300 mt-1">{selectedAstrologer.mobile || '—'}</div>
                      <div className="text-slate-600 dark:text-stone-400 mt-0.5 break-all">
                        <span className="text-slate-400">Email:</span> {selectedAstrologer.email || '—'}
                      </div>
                      {selectedAstrologer.contactPerson && (
                        <div className="text-slate-700 dark:text-stone-300 mt-0.5">
                          <span className="text-slate-400">Contact Person:</span> <strong>{selectedAstrologer.contactPerson}</strong>
                        </div>
                      )}
                      {selectedAstrologer.gstNumber && (
                        <div className="text-slate-700 dark:text-stone-300 mt-0.5 font-mono">
                          <span className="text-slate-400 font-sans">GSTIN:</span> <strong>{selectedAstrologer.gstNumber}</strong>
                        </div>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Award className="w-3 h-3" /> {tr('Subscription & Referrals', 'சந்தா & பரிந்துரைகள்')}
                      </div>
                      <div className="font-bold text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1.5 flex-wrap">
                        <span>{selectedAstrologer.subscriptionPlanName || tr('No Active Plan', 'செயலில் திட்டம் இல்லை')}</span>
                        {selectedAstrologer.hasCustomLimitOverrides && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-black">
                            {tr('Custom Limits', 'தனிப்பயன் வரம்பு')} ({selectedAstrologer.customLimitOverridesCount || 1})
                          </span>
                        )}
                      </div>
                      <div className="text-slate-600 dark:text-stone-400 mt-0.5">
                        {tr('Referred Clients', 'பரிந்துரைத்த வாடிக்கையாளர்கள்')}: <strong>{selectedAstrologer.referredClientsCount || 0}</strong>
                        {selectedAstrologer.subscriptionExpiresAt ? ` • Exp: ${formatDobDDMMYYYY(selectedAstrologer.subscriptionExpiresAt)}` : ''}
                      </div>
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => setCustomLimitsTarget({ user: selectedAstrologer, role: 'astrologer' })}
                          className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Sliders className="w-3 h-3" />
                          <span>{tr('Edit Custom Limits & Modules', 'தனிப்பயன் வரம்புகள் திருத்து')}</span>
                        </button>
                      )}
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3" /> {tr('Platform Status & Rates', 'நிலை & கட்டணம்')}
                      </div>
                      <div className="mt-1 space-y-0.5 text-slate-700 dark:text-stone-300">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedAstrologer.verified !== false ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-slate-200 text-slate-600'}`}>
                            {selectedAstrologer.verified !== false ? 'Verified' : 'Unverified'}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${selectedAstrologer.isOnline ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300' : 'bg-slate-200 text-slate-600'}`}>
                            {selectedAstrologer.isOnline ? 'Online' : 'Offline'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-stone-400 pt-0.5">
                          Rating: <strong>{selectedAstrologer.rating ?? 5.0} ★</strong> • Consultations: <strong>{selectedAstrologer.consultationsCount ?? 0}</strong>
                          {selectedAstrologer.consultationFee
                            ? ` • Fee: ₹${selectedAstrologer.consultationFee}`
                            : (selectedAstrologer.ratePerMinute ? ` • ₹${selectedAstrologer.ratePerMinute}/min` : '')}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800 sm:col-span-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {tr('Address & Location', 'முகவரி & இடம்')}
                      </div>
                      <div className="text-slate-800 dark:text-stone-200 font-medium mt-1">{selectedAstrologer.address || '—'}</div>
                      <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-slate-200/70 dark:border-stone-800 text-[11px]">
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">City</span>
                          <span className="font-semibold text-slate-800 dark:text-stone-200">{selectedAstrologer.city || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">State</span>
                          <span className="font-semibold text-slate-800 dark:text-stone-200">{selectedAstrologer.state || '—'}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px] uppercase font-bold">Country</span>
                          <span className="font-semibold text-slate-800 dark:text-stone-200">{selectedAstrologer.country || '—'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <Briefcase className="w-3 h-3" /> {tr('Specializations', 'சிறப்புத் துறைகள்')}
                      </div>
                      <div className="text-slate-800 dark:text-stone-200 mt-1">
                        {Array.isArray(selectedAstrologer.specializations)
                          ? selectedAstrologer.specializations.join(', ')
                          : (selectedAstrologer.specializations || '—')}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400 flex items-center gap-1">
                        <GraduationCap className="w-3 h-3" /> {tr('Experience & Languages', 'அனுபவம் & மொழிகள்')}
                      </div>
                      <div className="text-slate-800 dark:text-stone-200 mt-1">
                        <span className="text-slate-400">Experience:</span>{' '}
                        <strong>
                          {selectedAstrologer.experience
                            ? (/yr|year/i.test(String(selectedAstrologer.experience))
                              ? selectedAstrologer.experience
                              : `${selectedAstrologer.experience} yrs`)
                            : '—'}
                        </strong>
                        {selectedAstrologer.qualification ? ` • ${selectedAstrologer.qualification}` : ''}
                      </div>
                      <div className="text-slate-700 dark:text-stone-300 mt-0.5">
                        <span className="text-slate-400">Languages:</span>{' '}
                        <strong>
                          {Array.isArray(selectedAstrologer.languages)
                            ? selectedAstrologer.languages.join(', ')
                            : (selectedAstrologer.languages || '—')}
                        </strong>
                      </div>
                    </div>

                    {selectedAstrologer.googleMeetLink && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800 sm:col-span-2">
                        <div className="text-[10px] font-bold uppercase text-slate-400">Google Meet Link</div>
                        <a
                          href={selectedAstrologer.googleMeetLink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 dark:text-indigo-400 underline break-all mt-1 inline-block"
                        >
                          {selectedAstrologer.googleMeetLink}
                        </a>
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800 sm:col-span-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{tr('Bio / About', 'விவரம்')}</div>
                      <p className="text-slate-700 dark:text-stone-300 mt-1 whitespace-pre-wrap">{selectedAstrologer.bio || '—'}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-stone-800">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {tr('Registered', 'பதிவு தேதி')}: {selectedAstrologer.createdAt ? formatDobDDMMYYYY(selectedAstrologer.createdAt) : '—'}
                    </span>
                    <div className="flex items-center gap-2">
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => handleDeleteAstrologer(selectedAstrologer)}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{tr('Delete Astrologer', 'நீக்கு')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedAstrologer(null)}
                        className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold cursor-pointer"
                      >
                        {tr('Close', 'மூடு')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: VENDORS */}
          {activeTab === 'vendors' && (
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100 border-b border-slate-100 dark:border-stone-800 pb-2.5">
                Verified Vendors & Merchant Partners
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500 dark:text-stone-400 font-semibold">
                      <th className="py-2 px-2.5">Shop Name</th>
                      <th className="py-2 px-2.5">Contact Person</th>
                      <th className="py-2 px-2.5">Mobile</th>
                      <th className="py-2 px-2.5">City</th>
                      <th className="py-2 px-2.5">GST / MSME</th>
                      <th className="py-2 px-2.5">UPI ID</th>
                      <th className="py-2 px-2.5">Status</th>
                      <th className="py-2.5 px-2.5 text-right">Items Listed</th>
                      <th className="py-2.5 px-2.5 text-right">{tr('Actions', 'செயல்கள்')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                    {vendors.length === 0 ? (
                      <tr>
                        <td colSpan="9" className="py-8 text-center text-slate-400 font-medium">
                          {tr('No verified vendors found.', 'விற்பனையாளர்கள் இல்லை.')}
                        </td>
                      </tr>
                    ) : vendors.map((v) => {
                      const isInactive = v.status === 'inactive';
                      return (
                      <tr key={v.id} className={`hover:bg-amber-50/40 dark:hover:bg-stone-800/70 ${isInactive ? 'opacity-65' : ''}`}>
                        <td className="py-2.5 px-2.5 font-bold text-slate-900 dark:text-stone-100">{v.shopName}</td>
                        <td className="py-2.5 px-2.5 text-slate-700 dark:text-stone-300">{v.contactPerson}</td>
                        <td className="py-2.5 px-2.5 font-mono text-amber-800 dark:text-amber-300 font-bold">{v.mobile}</td>
                        <td className="py-2.5 px-2.5 text-slate-700 dark:text-stone-300">{v.city}</td>
                        <td className="py-2.5 px-2.5 font-mono text-slate-500 dark:text-stone-400">{v.gstNumber}</td>
                        <td className="py-2.5 px-2.5 text-emerald-700 dark:text-emerald-400 font-medium">{v.upiId}</td>
                        <td className="py-2.5 px-2.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isInactive
                              ? 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-400 border-stone-300 dark:border-stone-700'
                              : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                          }`}>
                            {isInactive ? tr('Inactive', 'செயலற்றது') : tr('Active', 'செயலில்')}
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5 text-right font-black text-amber-800 dark:text-amber-300">
                          {v.productsCount || 0}
                        </td>
                        <td className="py-2.5 px-2.5 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedVendor(v)}
                              title={tr('View Vendor Details', 'விற்பனையாளர் விவரம் பார்க்க')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-bold text-[11px] cursor-pointer transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{tr('View', 'பார்க்க')}</span>
                            </button>
                            {isSuperAdmin && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleVendorStatus(v)}
                                  title={isInactive ? tr('Activate Vendor', 'செயல்படுத்து') : tr('Mark Inactive', 'செயலற்றதாக்கு')}
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition-colors ${
                                    isInactive
                                      ? 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300'
                                  }`}
                                >
                                  {isInactive ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                                  <span>{isInactive ? tr('Activate', 'செயல்படுத்து') : tr('Inactive', 'செயலற்றது')}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteVendor(v)}
                                  title={tr('Delete Vendor', 'விற்பனையாளரை நீக்கு')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-bold text-[11px] cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>{tr('Delete', 'நீக்கு')}</span>
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Vendor Detail View Modal */}
          {selectedVendor && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-xl w-full max-h-[88vh] overflow-y-auto shadow-2xl">
                <div className="sticky top-0 bg-gradient-to-r from-[#5C1219] to-[#7A1A22] text-white px-5 py-4 flex items-center justify-between rounded-t-2xl">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                      <Store className="w-5 h-5 text-amber-200" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-black truncate">{selectedVendor.shopName}</h3>
                      <p className="text-[11px] text-amber-200/90">
                        {selectedVendor.category || tr('Merchant Partner', 'விற்பனையாளர்')} •{' '}
                        {selectedVendor.status === 'inactive' ? tr('Inactive', 'செயலற்றது') : tr('Active', 'செயலில்')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedVendor(null)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{tr('Contact Person & Mobile', 'தொடர்பு நபர் & மொபைல்')}</div>
                      <div className="font-bold text-slate-900 dark:text-stone-100 mt-1">{selectedVendor.contactPerson || '—'}</div>
                      <div className="font-mono font-bold text-amber-800 dark:text-amber-300 mt-0.5">{selectedVendor.mobile || '—'}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{tr('GST / MSME & UPI ID', 'GST / MSME & UPI')}</div>
                      <div className="font-mono text-slate-800 dark:text-stone-200 mt-1">{selectedVendor.gstNumber || '—'}</div>
                      <div className="font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">{selectedVendor.upiId || '—'}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800 sm:col-span-2">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{tr('Store Address & Location', 'கடை முகவரி')}</div>
                      <div className="text-slate-800 dark:text-stone-200 mt-1">
                        {[selectedVendor.address, selectedVendor.city, selectedVendor.state, selectedVendor.country, selectedVendor.pincode]
                          .filter(Boolean)
                          .join(', ') || '—'}
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{tr('Items Listed', 'பட்டியலிடப்பட்ட பொருட்கள்')}</div>
                      <div className="text-lg font-black text-amber-800 dark:text-amber-300 mt-0.5">{selectedVendor.productsCount || 0}</div>
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{tr('Registered Date', 'பதிவு தேதி')}</div>
                      <div className="font-semibold text-slate-700 dark:text-stone-300 mt-1">
                        {selectedVendor.createdAt ? formatDobDDMMYYYY(selectedVendor.createdAt) : '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
                    {isSuperAdmin && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleVendorStatus(selectedVendor)}
                          className={`px-3.5 py-1.5 rounded-xl font-bold cursor-pointer inline-flex items-center gap-1.5 ${
                            selectedVendor.status === 'inactive'
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-amber-600 hover:bg-amber-700 text-white'
                          }`}
                        >
                          {selectedVendor.status === 'inactive' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          <span>{selectedVendor.status === 'inactive' ? tr('Activate Vendor', 'செயல்படுத்து') : tr('Mark Inactive', 'செயலற்றதாக்கு')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVendor(selectedVendor)}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{tr('Delete', 'நீக்கு')}</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedVendor(null)}
                      className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold cursor-pointer"
                    >
                      {tr('Close', 'மூடு')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100 border-b border-slate-100 dark:border-stone-800 pb-2.5">
                Platform-Wide Marketplace Master Catalog
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {products.length === 0 ? (
                  <div className="col-span-full py-8 text-center text-slate-400 font-medium">
                    {tr('No products listed in catalog.', 'பொருட்கள் எதுவும் இல்லை.')}
                  </div>
                ) : products.map((item) => (
                  <div key={item.id} className="bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-xl overflow-hidden p-3 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.2 rounded-full ${
                          item.type === 'Service' ? 'bg-indigo-600 text-white' : 'bg-emerald-600 text-white'
                        }`}>
                          {item.type}
                        </span>
                        <span className="font-bold text-slate-900 dark:text-stone-100 text-xs">₹{item.price.toLocaleString('en-IN')}</span>
                      </div>
                      <h4 className="font-bold text-slate-900 dark:text-stone-100 text-xs mt-1">{item.title}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-1 line-clamp-2">{item.description}</p>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-stone-700 text-[10px] text-slate-500 dark:text-stone-400 flex justify-between">
                      <span>Vendor: {item.vendorName}</span>
                      <span>Stock: {item.stockCount}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 6: MATRIMONY GOVERNANCE & MODERATION */}
          {activeTab === 'matrimony' && (
            <div className="bg-white dark:bg-[#1E1815] border border-rose-200/80 dark:border-rose-800/50 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-100 dark:border-stone-800 pb-3">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-stone-100 flex items-center gap-2">
                    <Heart className="w-4 h-4 text-rose-600" />
                    <span>{tr('Vedic Matrimony Profiles Governance', 'வேத திருமண சுயவிவரங்கள் நிர்வாகம்')}</span>
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
                    {tr(
                      'Verify identities, review horoscope submissions, manage verification badges (Blue Tick), and moderate candidate profiles',
                      'சுயவிவரங்களை சரிபார்க்கவும், ஜாதக பதிவுகளை மதிப்பாய்வு செய்யவும், சரிபார்ப்பு பேட்ஜ்களை வழங்கவும்'
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50">
                    {matrimonyProfiles.length} {tr('Registered Profiles', 'பதிவு செய்யப்பட்ட சுயவிவரங்கள்')}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    {matrimonyProfiles.filter((p) => p.isVerified || p.account?.isVerified).length} {tr('Verified', 'சரிபார்க்கப்பட்டது')}
                  </span>
                </div>
              </div>

              {/* Admin & Super Admin Matrimony Command Suite: Rollout Gate, Analytics, Direct Register & Moderation Queue */}
              <MatrimonySuperAdminSuite
                isTa={lang === 'ta'}
                isSuperAdmin={isSuperAdmin}
                onProfileCreated={(created) => setMatrimonyProfiles((prev) => [created, ...prev])}
                onOpenMatrimonyPortal={() => { window.location.hash = '#/matrimony'; }}
              />

              {/* Filters & Search */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 max-w-md">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={matrimonySearch}
                    onChange={(e) => setMatrimonySearch(e.target.value)}
                    placeholder={tr('Search by name, ID, phone, gotra, kulam, star or city...', 'பெயர், எண், கோத்திரம், குலம், நட்சத்திரம் மூலம் தேடவும்...')}
                    className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-stone-200 placeholder-slate-400 focus:outline-none focus:border-rose-400"
                  />
                  {matrimonySearch && (
                    <button onClick={() => setMatrimonySearch('')} className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar whitespace-nowrap text-xs">
                  {[
                    { id: 'all', label: tr('All', 'அனைத்தும்') },
                    { id: 'groom', label: tr('Grooms', 'மணமகன்கள்') },
                    { id: 'bride', label: tr('Brides', 'மணமகள்கள்') },
                    { id: 'verified', label: tr('Verified (Blue Tick)', 'சரிபார்க்கப்பட்டது') },
                    { id: 'pending', label: tr('Pending Review', 'நிலுவையில் உள்ளவை') },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setMatrimonyFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                        matrimonyFilter === f.id
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'bg-slate-100 dark:bg-stone-800/80 text-slate-600 dark:text-stone-400 hover:bg-slate-200 dark:hover:bg-stone-700'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Matrimony Profiles Table */}
              {(() => {
                const filtered = matrimonyProfiles.filter((p) => {
                  const isVerified = Boolean(p.isVerified || p.account?.isVerified);
                  const isGroom = (p.profileType || p.gender || '').toLowerCase().includes('groom') || p.gender === 'male';
                  const isBride = (p.profileType || p.gender || '').toLowerCase().includes('bride') || p.gender === 'female';

                  if (matrimonyFilter === 'groom' && !isGroom) return false;
                  if (matrimonyFilter === 'bride' && !isBride) return false;
                  if (matrimonyFilter === 'verified' && !isVerified) return false;
                  if (matrimonyFilter === 'pending' && isVerified) return false;

                  if (matrimonySearch.trim()) {
                    const q = matrimonySearch.toLowerCase();
                    const name = (p.fullName || p.name || '').toLowerCase();
                    const id = (p.id || '').toLowerCase();
                    const mobile = (p.mobile || p.contact?.mobile || '').toLowerCase();
                    const star = (p.nakshatra || p.starNakshatra || '').toLowerCase();
                    const caste = (p.caste || '').toLowerCase();
                    const kulam = (p.kulam || '').toLowerCase();
                    const gotra = (p.gotra || '').toLowerCase();
                    const city = (p.city || p.workLocation || '').toLowerCase();
                    return name.includes(q) || id.includes(q) || mobile.includes(q) || star.includes(q) || caste.includes(q) || kulam.includes(q) || gotra.includes(q) || city.includes(q);
                  }
                  return true;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-12 bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 rounded-xl text-slate-500 dark:text-stone-400 text-xs">
                      <Heart className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="font-semibold">{tr('No matrimony profiles found matching your search.', 'உங்கள் தேடலுக்குரிய சுயவிவரங்கள் எதுவும் கிடைக்கவில்லை.')}</p>
                    </div>
                  );
                }

                return (
                  <div className="overflow-x-auto border border-slate-200 dark:border-stone-700 rounded-xl">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-900/70 text-slate-600 dark:text-stone-400 font-bold">
                          <th className="py-2.5 px-3">{tr('Candidate', 'வேட்பாளர்')}</th>
                          <th className="py-2.5 px-3">{tr('Horoscope Coordinates', 'ஜாதகக் குறிப்புகள்')}</th>
                          <th className="py-2.5 px-3">{tr('Community & Caste', 'சமூகம் / சாதி')}</th>
                          <th className="py-2.5 px-3">{tr('Education & Profession', 'கல்வி & தொழில்')}</th>
                          <th className="py-2.5 px-3">{tr('Location', 'இருப்பிடம்')}</th>
                          <th className="py-2.5 px-3">{tr('Contact', 'தொடர்பு')}</th>
                          <th className="py-2.5 px-3">{tr('Verification', 'சரிபார்ப்பு')}</th>
                          <th className="py-2.5 px-3 text-right">{tr('Actions', 'செயல்கள்')}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                        {filtered.map((p) => {
                          const isVerified = Boolean(p.isVerified || p.account?.isVerified);
                          const isGroom = (p.profileType || p.gender || '').toLowerCase().includes('groom') || p.gender === 'male';
                          const displayName = p.fullName || p.name || 'Candidate';
                          const photo = getMatrimonyPhoto(p);

                          return (
                            <tr key={p.id} className="hover:bg-rose-50/30 transition-colors">
                              <td className="py-3 px-3">
                                <div className="flex items-center gap-2.5">
                                  <img
                                    src={photo}
                                    onError={handleMatrimonyPhotoError(p)}
                                    alt={displayName}
                                    className="w-10 h-10 rounded-full object-cover object-top border border-rose-200 dark:border-rose-800/50 shrink-0"
                                  />
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <strong className="text-slate-900 dark:text-stone-100 text-xs">{displayName}</strong>
                                      {isVerified && (
                                        <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" title="Verified Profile" />
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                      <span className="font-mono text-[10px] text-slate-500 dark:text-stone-400 font-semibold">{p.id}</span>
                                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                                        isGroom ? 'bg-indigo-50 dark:bg-indigo-950/35 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800/50' : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50'
                                      }`}>
                                        {isGroom ? tr('Groom', 'மணமகன்') : tr('Bride', 'மணமகள்')}
                                      </span>
                                    </div>
                                    <span className="text-[10px] text-slate-400">
                                      {p.age ? `${p.age} yrs` : ''} {p.height ? `• ${p.height}` : ''}
                                    </span>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                <div className="text-slate-800 dark:text-stone-200 font-semibold">
                                  {p.nakshatra || p.starNakshatra || '—'}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-stone-400">
                                  {p.rasi || p.rasiMoonSign || '—'}
                                </div>
                                {p.doshaDetails && (
                                  <span className="text-[10px] text-amber-700 dark:text-amber-400 block truncate max-w-[150px]">
                                    {p.doshaDetails}
                                  </span>
                                )}
                              </td>

                              <td className="py-3 px-3">
                                <div className="text-slate-800 dark:text-stone-200 font-medium">
                                  {p.religion || 'Hindu'} • {p.caste || 'Brahmin'}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-stone-400">
                                  {p.subCaste || p.sect || '—'} {p.gotra ? `(Gotra: ${p.gotra})` : ''}{p.kulam ? ` • Kulam: ${p.kulam}` : ''}
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                <div className="font-bold text-slate-900 dark:text-stone-100 truncate max-w-[150px]">
                                  {p.occupation || p.jobTitle || 'Professional'}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-stone-400 truncate max-w-[150px]">
                                  {p.highestEducation || p.degree || 'Graduate'}
                                </div>
                                {p.annualIncome && (
                                  <div className="text-[10px] text-emerald-700 dark:text-emerald-400 font-semibold">
                                    {p.annualIncome}
                                  </div>
                                )}
                              </td>

                              <td className="py-3 px-3">
                                <div className="text-slate-800 dark:text-stone-200 font-medium">
                                  {p.city || p.workLocation || 'India'}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  {p.state || 'Tamil Nadu'}
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                <div className="font-mono text-amber-900 dark:text-amber-300 font-bold">
                                  {p.mobile || p.contact?.mobile || '—'}
                                </div>
                                <div className="text-[10px] text-slate-400 truncate max-w-[120px]">
                                  {p.email || p.contact?.email || ''}
                                </div>
                              </td>

                              <td className="py-3 px-3">
                                {isVerified ? (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-400 border border-blue-200">
                                      <ShieldCheck className="w-3 h-3 text-blue-600" />
                                      {tr('Verified Blue Tick', 'சரிபார்க்கப்பட்டது')}
                                    </span>
                                    <button
                                      onClick={() => handleToggleVerify(p.id, true)}
                                      className="block text-[10px] text-slate-500 dark:text-stone-400 hover:text-rose-600 underline cursor-pointer"
                                    >
                                      {tr('Revoke', 'ரத்து செய்')}
                                    </button>
                                  </div>
                                ) : (
                                  <div className="space-y-1">
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/50">
                                      {tr('Pending Review', 'நிலுவையில்')}
                                    </span>
                                    <button
                                      onClick={() => handleToggleVerify(p.id, false)}
                                      className="block text-[10px] font-bold text-blue-700 dark:text-blue-400 hover:text-blue-900 underline cursor-pointer"
                                    >
                                      ✓ {tr('Grant Blue Tick', 'சரிபார்ப்பு வழங்கு')}
                                    </button>
                                  </div>
                                )}
                              </td>

                              <td className="py-3 px-3 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <select
                                    value={p.status || 'active'}
                                    onChange={(e) => handleUpdateMatrimonyStatus(p.id, e.target.value)}
                                    className="text-[10px] font-bold px-1.5 py-1 rounded-lg border border-slate-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-200 cursor-pointer"
                                    title="Profile Status"
                                  >
                                    <option value="active">Active</option>
                                    <option value="paused">Paused</option>
                                    <option value="married">Married</option>
                                    <option value="suspended">Suspended</option>
                                  </select>
                                  <button
                                    onClick={() => handleToggleFeatureMatrimony(p.id, Boolean(p.isFeatured))}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-black transition-colors cursor-pointer ${
                                      p.isFeatured
                                        ? 'bg-amber-500 text-white'
                                        : 'bg-slate-100 dark:bg-stone-800 text-slate-500 hover:bg-amber-100 hover:text-amber-800'
                                    }`}
                                    title={p.isFeatured ? 'Remove Featured Boost' : 'Feature / Boost Profile'}
                                  >
                                    ★ {p.isFeatured ? 'Featured' : 'Boost'}
                                  </button>
                                  <button
                                    onClick={() => setSelectedMatrimonyProfile(p)}
                                    className="p-1.5 text-slate-600 dark:text-stone-400 hover:text-indigo-700 hover:bg-slate-100 dark:hover:bg-stone-800 rounded-lg transition-colors cursor-pointer"
                                    title={tr('View Full Profile', 'முழு சுயவிவரம் பார்க்க')}
                                  >
                                    <Eye className="w-4 h-4" />
                                  </button>
                                  {isSuperAdmin && (
                                    <button
                                      onClick={() => handleDeleteMatrimony(p.id, displayName)}
                                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                      title={tr('Delete Profile', 'சுயவிவரத்தை நீக்கு')}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}

              {/* Matrimony Profile Detail Modal */}
              {selectedMatrimonyProfile && (() => {
                const mp = selectedMatrimonyProfile;
                const mpIsGroom = (mp.profileType || mp.gender || '').toLowerCase().includes('groom') || String(mp.gender || '').toLowerCase() === 'male';
                const mpWeight = mp.weight
                  ? (/^\d+(\.\d+)?$/.test(String(mp.weight).trim()) ? `${String(mp.weight).trim()} kg` : String(mp.weight).trim())
                  : '—';
                const mpBirthTime = mp.dobTime || mp.birthTime || mp.tob || '';
                const mpBirthPlace = [mp.dobPlace || mp.birthPlace || mp.pob, mp.birthState, mp.birthCountry]
                  .filter(Boolean)
                  .filter((v, i, arr) => arr.indexOf(v) === i)
                  .join(', ');
                const mpPrefs = mp.partnerPreferences || {};
                const mpMinAge = mpPrefs.minAge || mp.partnerAgeMin;
                const mpMaxAge = mpPrefs.maxAge || mp.partnerAgeMax;
                const mpMinH = mpPrefs.minHeight || mp.partnerHeightMin;
                const mpMaxH = mpPrefs.maxHeight || mp.partnerHeightMax;
                const hasPrefs = Boolean(
                  mpMinAge || mpMaxAge || mpPrefs.caste || mpPrefs.education || mpPrefs.occupation ||
                  mpPrefs.income || mpPrefs.location || mpPrefs.stateCity || mpPrefs.specialExpectations || mp.partnerExpectations
                );

                return (
                <div
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setSelectedMatrimonyProfile(null);
                  }}
                  className="fixed inset-0 z-[70] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                >
                  <div className="bg-white dark:bg-[#1E1815] rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col border border-rose-200 dark:border-rose-800/50 shadow-2xl overflow-hidden">
                    {/* Header */}
                    <div className="shrink-0 bg-gradient-to-r from-rose-600 to-rose-700 text-white p-4 sm:p-5 flex justify-between items-start gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={getMatrimonyPhoto(mp)}
                          onError={handleMatrimonyPhotoError(mp)}
                          alt={mp.fullName || mp.name}
                          className="w-16 h-16 rounded-full object-cover object-top border-2 border-white shadow-md shrink-0"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base sm:text-lg font-black text-white">
                              {mp.fullName || mp.name}
                            </h3>
                            <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border border-white/30">
                              {mpIsGroom ? tr('Groom', 'மணமகன்') : tr('Bride', 'மணமகள்')}
                            </span>
                            {(mp.isVerified || mp.account?.isVerified) && (
                              <span className="bg-white dark:bg-[#1E1815] text-blue-700 dark:text-blue-400 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                                <ShieldCheck className="w-3 h-3 text-blue-600" /> Verified
                              </span>
                            )}
                            {mp.status && (
                              <span className="bg-black/20 text-rose-100 text-[10px] font-bold px-2 py-0.5 rounded-full capitalize">
                                {mp.status}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-rose-100 mt-0.5">
                            ID: <span className="font-mono font-bold text-white">{mp.id || mp.matrimonyId}</span>
                            {mp.age ? ` • ${mp.age} yrs` : ''}
                            {mp.height ? ` • ${mp.height}` : ''}
                            {mp.maritalStatus ? ` • ${mp.maritalStatus}` : ''}
                          </p>
                          {mp.dob && (
                            <p className="text-[11px] text-rose-100/90 mt-0.5">
                              {tr('D.O.B', 'பிறந்த தேதி')}: <strong className="text-white">{formatDobDDMMYYYY(mp.dob)}</strong>
                              {mp.bloodGroup ? <> • {tr('Blood Group', 'இரத்த வகை')}: <strong className="text-white">{mp.bloodGroup}</strong></> : null}
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => setSelectedMatrimonyProfile(null)}
                        className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    {/* Body */}
                    <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto text-xs">
                      {/* 1. Personal, Community & Lifestyle Details */}
                      <div className="bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 p-3.5 rounded-xl space-y-2.5">
                        <h4 className="font-bold text-slate-900 dark:text-stone-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-rose-600" />
                          {tr('Personal, Community & Lifestyle Details', 'தனிப்பட்ட, சமூகம் & வாழ்க்கை முறை விவரங்கள்')}
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-slate-700 dark:text-stone-300">
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Date of Birth', 'பிறந்த தேதி')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.dob ? formatDobDDMMYYYY(mp.dob) : '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Birth Time', 'பிறந்த நேரம்')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mpBirthTime ? formatTime12Hour(mpBirthTime) : '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Birth Place', 'பிறந்த இடம்')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mpBirthPlace || '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Blood Group', 'இரத்த வகை')}</span>
                            <strong className="text-rose-700 dark:text-rose-400">{mp.bloodGroup || '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Height & Weight', 'உயரம் & எடை')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.height || '—'} • {mpWeight}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Marital Status', 'திருமண நிலை')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.maritalStatus || 'Never Married'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Physical Status', 'உடல் நிலை')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.physicalStatus || 'Normal'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Mother Tongue', 'தாய்மொழி')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.motherTongue || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Religion & Caste', 'மதம் & சாதி')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{[mp.religion || 'Hindu', mp.caste].filter(Boolean).join(' • ')}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Sub-Caste', 'உட்பிரிவு')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.subCaste || mp.sect || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Gotra', 'கோத்திரம்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.gotra || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Kulam / Kootam', 'குலம் / கூட்டம்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.kulam || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Kuladeivam', 'குலதெய்வம்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.kuladeivam || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Eating Habits', 'உணவுப் பழக்கம்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.eatingHabits || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Drinking / Smoking', 'மது / புகை')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">
                              {[mp.drinkingHabits, mp.smokingHabits && mp.smokingHabits !== mp.drinkingHabits ? mp.smokingHabits : null].filter(Boolean).join(' / ') || 'No'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Profile Created By', 'பதிவு செய்தவர்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.profileCreatedBy || 'Self'}</span>
                          </div>
                          {mp.languagesKnown && (
                            <div className="col-span-2">
                              <span className="text-[10px] text-slate-400 block">{tr('Languages Known', 'தெரிந்த மொழிகள்')}</span>
                              <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.languagesKnown}</span>
                            </div>
                          )}
                          {mp.hobbies && (
                            <div className="col-span-2">
                              <span className="text-[10px] text-slate-400 block">{tr('Hobbies & Interests', 'விருப்பங்கள் & பொழுதுபோக்கு')}</span>
                              <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.hobbies}</span>
                            </div>
                          )}
                        </div>
                        {mp.aboutMe && (
                          <div className="pt-2 border-t border-slate-200/80 dark:border-stone-800">
                            <span className="text-[10px] text-slate-400 block uppercase font-bold">{tr('About Candidate', 'சுய அறிமுகம்')}</span>
                            <p className="text-slate-700 dark:text-stone-300 italic mt-0.5 leading-relaxed">{mp.aboutMe}</p>
                          </div>
                        )}
                      </div>

                      {/* 2. Astrological Coordinates */}
                      <div className="bg-rose-50/50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 p-3.5 rounded-xl space-y-2">
                        <h4 className="font-bold text-rose-950 dark:text-rose-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <Compass className="w-3.5 h-3.5 text-rose-600" />
                          {tr('Vedic Astrology & Horoscope Data', 'வேத ஜோதிடக் குறிப்புகள்')}
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-slate-700 dark:text-stone-300">
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Star / Nakshatra', 'நட்சத்திரம்')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">
                              {mp.nakshatra || mp.starNakshatra || '—'}{(mp.padam || mp.pada) ? ` (Pada ${mp.padam || mp.pada})` : ''}
                            </strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Rasi / Moon Sign', 'ராசி')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.rasi || mp.rasiMoonSign || '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Lagnam', 'லக்னம்')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.lagna || mp.lagnamAscendant || '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Chevvai / Manglik', 'செவ்வாய் தோஷம்')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.manglikStatus || mp.manglikDosha || mp.chevvaiDosham || 'No'}</strong>
                          </div>
                          {mp.rahuKetuDosham && (
                            <div>
                              <span className="text-[10px] text-slate-400 block">{tr('Rahu-Ketu Dosham', 'ராகு-கேது தோஷம்')}</span>
                              <strong className="text-slate-900 dark:text-stone-100">{mp.rahuKetuDosham}</strong>
                            </div>
                          )}
                          {mp.dashaBalanceAtBirth && (
                            <div className="col-span-2">
                              <span className="text-[10px] text-slate-400 block">{tr('Dasha Balance at Birth', 'பிறப்பு தசா இருப்பு')}</span>
                              <strong className="text-slate-900 dark:text-stone-100">{mp.dashaBalanceAtBirth}</strong>
                            </div>
                          )}
                          {mp.doshamDetails && mp.doshamDetails !== (mp.manglikStatus || mp.manglikDosha) && (
                            <div className="col-span-2">
                              <span className="text-[10px] text-slate-400 block">{tr('Additional Dosham Notes', 'கூடுதல் தோஷ விவரம்')}</span>
                              <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.doshamDetails}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 3. Education & Career */}
                      <div className="bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 p-3.5 rounded-xl space-y-2">
                        <h4 className="font-bold text-slate-900 dark:text-stone-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-slate-600 dark:text-stone-400" />
                          {tr('Education & Profession', 'கல்வி மற்றும் பணி விவரங்கள்')}
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-slate-700 dark:text-stone-300">
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Education', 'கல்வி')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">
                              {mp.highestEducation || mp.education || mp.degree || '—'}
                              {mp.specialization ? ` (${mp.specialization})` : ''}
                            </strong>
                            {mp.college && <span className="text-[10px] text-slate-400 block">{mp.college}</span>}
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Occupation', 'பணி')}</span>
                            <strong className="text-slate-900 dark:text-stone-100">{mp.occupation || mp.jobTitle || '—'}</strong>
                            {mp.employmentType && <span className="text-[10px] text-slate-400 block">{mp.employmentType}</span>}
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Annual Income', 'ஆண்டு வருமானம்')}</span>
                            <strong className="text-emerald-700 dark:text-emerald-400 font-bold">{mp.annualIncome || '—'}</strong>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Company', 'நிறுவனம்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.company || mp.companyName || '—'}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Work Location', 'பணிபுரியும் இடம்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">
                              {[mp.city || mp.workLocation, mp.state, mp.country].filter(Boolean).join(', ') || '—'}
                            </span>
                          </div>
                          {(mp.residentialStatus || mp.willingToRelocate) && (
                            <div>
                              <span className="text-[10px] text-slate-400 block">{tr('Visa & Relocation', 'விசா & இடமாற்றம்')}</span>
                              <span className="text-slate-800 dark:text-stone-200 font-semibold">
                                {[mp.residentialStatus, mp.willingToRelocate].filter(Boolean).join(' • ')}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 4. Family Background */}
                      <div className="bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 p-3.5 rounded-xl space-y-2">
                        <h4 className="font-bold text-slate-900 dark:text-stone-100 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-slate-600 dark:text-stone-400" />
                          {tr('Family Background & Ancestry', 'குடும்பப் பின்னணி & பூர்வீகம்')}
                        </h4>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-slate-700 dark:text-stone-300">
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr("Father's Name", 'தந்தை பெயர்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.fatherName || '—'}</span>
                            <span className="text-[10px] text-slate-400 block">{mp.fatherOccupation}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr("Mother's Name", 'தாய் பெயர்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.motherName || '—'}</span>
                            <span className="text-[10px] text-slate-400 block">{mp.motherOccupation}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Siblings', 'உடன்பிறப்புகள்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">
                              {mp.brothersCount || 0} {tr('Bro', 'சகோ')}{mp.brothersMarried ? ` (${mp.brothersMarried} M)` : ''}, {mp.sistersCount || 0} {tr('Sis', 'சகோதரி')}{mp.sistersMarried ? ` (${mp.sistersMarried} M)` : ''}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Family Type & Values', 'குடும்ப வகை')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">
                              {[mp.familyType || 'Nuclear', mp.familyStatus, mp.familyValues || 'Moderate'].filter(Boolean).join(' • ')}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">{tr('Native Place', 'பூர்வீகம் / சொந்த ஊர்')}</span>
                            <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.nativePlace || mp.familyOrigin || '—'}</span>
                          </div>
                          {mp.maternalUncle && (
                            <div>
                              <span className="text-[10px] text-slate-400 block">{tr('Maternal Uncle (Thaimaman)', 'தாய்மாமன்')}</span>
                              <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.maternalUncle}</span>
                            </div>
                          )}
                          {mp.familyAssets && (
                            <div className="col-span-2 sm:col-span-3">
                              <span className="text-[10px] text-slate-400 block">{tr('Family Property / Assets', 'குடும்ப சொத்து விவரம்')}</span>
                              <span className="text-slate-800 dark:text-stone-200 font-semibold">{mp.familyAssets}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 5. Partner Preferences */}
                      {hasPrefs && (
                        <div className="bg-indigo-50/40 dark:bg-indigo-950/20 border border-indigo-200/80 dark:border-indigo-900/50 p-3.5 rounded-xl space-y-2">
                          <h4 className="font-bold text-indigo-950 dark:text-indigo-200 uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                            <Heart className="w-3.5 h-3.5 text-rose-500" />
                            {tr('Partner Preferences', 'வாழ்க்கைத் துணை எதிர்பார்ப்புகள்')}
                          </h4>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-slate-700 dark:text-stone-300">
                            {(mpMinAge || mpMaxAge) && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Age Range', 'வயது')}</span>
                                <strong className="text-slate-900 dark:text-stone-100">{mpMinAge || '—'} – {mpMaxAge || '—'} yrs</strong>
                              </div>
                            )}
                            {(mpMinH || mpMaxH) && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Height Range', 'உயரம்')}</span>
                                <strong className="text-slate-900 dark:text-stone-100">{mpMinH || '—'} – {mpMaxH || '—'}</strong>
                              </div>
                            )}
                            {mpPrefs.maritalStatus && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Marital Status', 'திருமண நிலை')}</span>
                                <span className="font-semibold text-slate-800 dark:text-stone-200">{mpPrefs.maritalStatus}</span>
                              </div>
                            )}
                            {(mpPrefs.caste || mpPrefs.religion) && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Community / Caste', 'சமூகம் / சாதி')}</span>
                                <span className="font-semibold text-slate-800 dark:text-stone-200">{[mpPrefs.religion, mpPrefs.caste].filter(Boolean).join(' • ')}</span>
                              </div>
                            )}
                            {mpPrefs.education && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Education', 'கல்வி')}</span>
                                <span className="font-semibold text-slate-800 dark:text-stone-200">{mpPrefs.education}</span>
                              </div>
                            )}
                            {(mpPrefs.occupation || mpPrefs.employmentType) && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Profession', 'பணி')}</span>
                                <span className="font-semibold text-slate-800 dark:text-stone-200">{[mpPrefs.employmentType, mpPrefs.occupation].filter(Boolean).join(' • ')}</span>
                              </div>
                            )}
                            {mpPrefs.income && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Min Income', 'வருமானம்')}</span>
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">{mpPrefs.income}</span>
                              </div>
                            )}
                            {(mpPrefs.stateCity || mpPrefs.location || mpPrefs.country) && (
                              <div>
                                <span className="text-[10px] text-slate-400 block">{tr('Preferred Location', 'விருப்ப இடம்')}</span>
                                <span className="font-semibold text-slate-800 dark:text-stone-200">{mpPrefs.stateCity || mpPrefs.location || mpPrefs.country}</span>
                              </div>
                            )}
                            {(mpPrefs.diet || mpPrefs.horoscopeMatch) && (
                              <div className="col-span-2">
                                <span className="text-[10px] text-slate-400 block">{tr('Diet & Horoscope Pref', 'உணவு & ஜாதக பொருத்தம்')}</span>
                                <span className="font-semibold text-slate-800 dark:text-stone-200">
                                  {[mpPrefs.diet, mpPrefs.horoscopeMatch, mpPrefs.minPorutham].filter(Boolean).join(' • ')}
                                </span>
                              </div>
                            )}
                          </div>
                          {(mpPrefs.specialExpectations || mp.partnerExpectations) && (
                            <p className="text-[11px] text-slate-700 dark:text-stone-300 pt-1.5 border-t border-indigo-100 dark:border-indigo-900/40">
                              <strong className="text-indigo-900 dark:text-indigo-300">{tr('Expectations', 'எதிர்பார்ப்பு')}:</strong> {mpPrefs.specialExpectations || mp.partnerExpectations}
                            </p>
                          )}
                        </div>
                      )}

                      {/* 6. Uploaded Photo Gallery (if multiple photos) */}
                      {Array.isArray(mp.photoGallery) && mp.photoGallery.length > 0 && (
                        <div className="bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-700 p-3.5 rounded-xl space-y-2">
                          <h4 className="font-bold text-slate-900 dark:text-stone-100 uppercase tracking-wider text-[11px]">
                            {tr('Uploaded Photo Gallery', 'பதிவேற்றிய புகைப்படங்கள்')} ({mp.photoGallery.length})
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {mp.photoGallery.map((gUrl, idx) => (
                              <img
                                key={idx}
                                src={gUrl}
                                alt={`Gallery ${idx + 1}`}
                                className="w-16 h-16 rounded-xl object-cover object-top border border-rose-200 dark:border-stone-700"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 7. Contact & Governance Actions */}
                      <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-3.5 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="space-y-0.5">
                          <span className="text-[10px] text-amber-800 dark:text-amber-300 uppercase font-bold block">{tr('Registered Contact Info', 'பதிவு செய்யப்பட்ட தொடர்பு')}</span>
                          <span className="font-mono text-sm font-bold text-slate-900 dark:text-stone-100">
                            {mp.mobile || mp.contact?.mobile || '—'}
                            {(mp.whatsappNumber || mp.contact?.whatsapp) && (mp.whatsappNumber || mp.contact?.whatsapp) !== (mp.mobile || mp.contact?.mobile)
                              ? ` • WA: ${mp.whatsappNumber || mp.contact?.whatsapp}`
                              : ''}
                          </span>
                          <span className="text-xs text-slate-600 dark:text-stone-300 block">
                            {mp.email || mp.contact?.email || '—'}
                            {mp.contactPerson ? ` • ${tr('Contact', 'தொடர்பு')}: ${mp.contactPerson}${mp.contactPersonRelation ? ` (${mp.contactPersonRelation})` : ''}` : ''}
                          </span>
                          {(mp.currentResidence || mp.altMobile) && (
                            <span className="text-[11px] text-slate-500 dark:text-stone-400 block">
                              {[mp.currentResidence, mp.altMobile ? `Alt: ${mp.altMobile}` : null].filter(Boolean).join(' • ')}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            onClick={() => handleToggleVerify(mp.id, Boolean(mp.isVerified || mp.account?.isVerified))}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-xl transition-colors cursor-pointer text-xs flex items-center gap-1.5 shadow-xs"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {Boolean(mp.isVerified || mp.account?.isVerified)
                              ? tr('Revoke Blue Tick', 'சரிபார்ப்பை ரத்து செய்')
                              : tr('Grant Blue Tick Verification', 'அதிகாரப்பூர்வ சரிபார்ப்பு வழங்கு')}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                );
              })()}
            </div>
          )}
          {/* TAB 1B: SUPER ADMINS & COMPANY ADMINS MANAGEMENT (SUPER ADMIN ONLY) */}
          {activeTab === 'admins' && (
            isSuperAdmin ? (
              <div className="space-y-4 sm:space-y-6">
                {/* Summary Tiles */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-xl p-4 shadow-2xs">
                    <span className="text-[10px] text-rose-700 dark:text-amber-300 uppercase font-black tracking-wider flex items-center gap-1.5">
                      <Crown className="w-3.5 h-3.5 text-amber-500" />
                      {tr('Super Admins', 'சூப்பர் அட்மின்கள்')}
                    </span>
                    <div className="text-2xl font-black text-slate-900 dark:text-stone-100 mt-1">
                      {companyAdmins.filter((a) => a.adminLevel === 'super_admin').length}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-stone-400">
                      {tr('Full governance, RBAC & delete authority', 'முழு அதிகாரம் & நிர்வாகிகள் மேலாண்மை')}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-indigo-800/50 rounded-xl p-4 shadow-2xs">
                    <span className="text-[10px] text-indigo-700 dark:text-indigo-300 uppercase font-black tracking-wider flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-indigo-500" />
                      {tr('Company Admins', 'நிறுவன நிர்வாகிகள்')}
                    </span>
                    <div className="text-2xl font-black text-slate-900 dark:text-stone-100 mt-1">
                      {companyAdmins.filter((a) => a.adminLevel === 'admin').length}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-stone-400">
                      {tr('Supervise clients, astrologers, vendors & matrimony', 'செயல்பாட்டு மேற்பார்வை & சரிபார்ப்பு')}
                    </span>
                  </div>

                  <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/50 rounded-xl p-4 shadow-2xs">
                    <span className="text-[10px] text-emerald-700 dark:text-emerald-300 uppercase font-black tracking-wider flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                      {tr('Active Accounts', 'செயலில் உள்ள கணக்குகள்')}
                    </span>
                    <div className="text-2xl font-black text-slate-900 dark:text-stone-100 mt-1">
                      {companyAdmins.filter((a) => a.status !== 'disabled').length} / {companyAdmins.length}
                    </div>
                    <span className="text-[11px] text-slate-500 dark:text-stone-400">
                      {tr('Currently enabled for Company Portal login', 'உள்நுழைவுக்கு அனுமதிக்கப்பட்டவர்கள்')}
                    </span>
                  </div>
                </div>

                {/* Add New Super Admin / Admin Form */}
                <form
                  onSubmit={handleCreateAdmin}
                  className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-stone-800 pb-3">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-rose-600 dark:text-amber-400" />
                        <span>{tr('Add Super Admin or Company Admin', 'புதிய சூப்பர் அட்மின் அல்லது அட்மின் சேர்க்கவும்')}</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                        {tr(
                          'All created accounts sign in through the Company (JIT) tab using their username, mobile number, or email.',
                          'உருவாக்கப்படும் கணக்குகள் அனைத்தும் Company (JIT) பிரிவில் பயனர்பெயர் அல்லது மொபைல் எண் மூலம் உள்நுழையலாம்.'
                        )}
                      </p>
                    </div>
                  </div>

                  {adminErrorMsg && (
                    <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs px-3 py-2 rounded-xl font-semibold">
                      {adminErrorMsg}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Full Name *', 'முழுப் பெயர் *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={adminForm.name}
                        onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                        placeholder="e.g. Priya Sharma"
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Login Username *', 'பயனர்பெயர் *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={adminForm.username}
                        onChange={(e) => setAdminForm({ ...adminForm, username: e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, '') })}
                        placeholder="e.g. priya_super or ops_admin"
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Access Tier (Role) *', 'அதிகார நிலை *')}
                      </label>
                      <select
                        value={adminForm.adminLevel}
                        onChange={(e) => setAdminForm({ ...adminForm, adminLevel: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-semibold focus:outline-none focus:ring-2 focus:ring-rose-500"
                      >
                        <option value="admin">{tr('Company Admin (Operations & Verification)', 'Company Admin (செயல்பாடுகள்)')}</option>
                        <option value="super_admin">{tr('Super Admin (Full Governance & Team Control)', 'Super Admin (முழு அதிகாரம்)')}</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Mobile Number (Optional)', 'மொபைல் எண் (விருப்பம்)')}
                      </label>
                      <input
                        type="text"
                        value={adminForm.mobile}
                        onChange={(e) => setAdminForm({ ...adminForm, mobile: e.target.value })}
                        placeholder="10-digit mobile"
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Email Address (Optional)', 'மின்னஞ்சல் (விருப்பம்)')}
                      </label>
                      <input
                        type="email"
                        value={adminForm.email}
                        onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                        placeholder="admin@astrojit.com"
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Initial Password *', 'கடவுச்சொல் *')}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={adminForm.password}
                        onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                        placeholder="Min 6 characters"
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingAdmin}
                      className="bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white text-xs font-bold px-5 py-2 rounded-xl shadow-xs transition-all cursor-pointer flex items-center gap-1.5 disabled:opacity-60"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>{savingAdmin ? tr('Creating...', 'உருவாக்குகிறது...') : tr('Create Company Account', 'நிர்வாகி கணக்கை உருவாக்கு')}</span>
                    </button>
                  </div>
                </form>

                {/* Company Admins & Super Admins Table */}
                <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-6 shadow-xs space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-2.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-stone-100">
                      {tr('Company Super Admins & Admins Directory', 'நிறுவன சூப்பர் அட்மின் & அட்மின் பட்டியல்')} ({companyAdmins.length})
                    </h3>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[720px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500 dark:text-stone-400 font-semibold">
                          <th className="py-2 px-2.5">Name</th>
                          <th className="py-2 px-2.5">Username</th>
                          <th className="py-2 px-2.5">Mobile / Email</th>
                          <th className="py-2 px-2.5">Role Tier</th>
                          <th className="py-2 px-2.5">Status</th>
                          <th className="py-2 px-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                        {companyAdmins.map((adm) => {
                          const isSelf = adm.id === user?.id;
                          const isRoot = Boolean(adm.isPrimaryRoot || adm.id === 'company-jit');
                          const isAdmSuper = adm.adminLevel === 'super_admin';
                          const isDisabled = adm.status === 'disabled';

                          return (
                            <tr key={adm.id} className="hover:bg-slate-50/70 dark:hover:bg-stone-800/40">
                              <td className="py-2.5 px-2.5">
                                <div className="font-bold text-slate-900 dark:text-stone-100 flex items-center gap-1.5 flex-wrap">
                                  <span>{adm.name}</span>
                                  {isRoot && (
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 font-bold">
                                      Root
                                    </span>
                                  )}
                                  {isSelf && (
                                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold">
                                      You
                                    </span>
                                  )}
                                </div>
                                {adm.createdBy && (
                                  <span className="text-[10px] text-slate-400">Added by {adm.createdBy}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-2.5 font-mono font-bold text-indigo-700 dark:text-indigo-300">
                                {adm.username}
                              </td>
                              <td className="py-2.5 px-2.5 text-slate-600 dark:text-stone-300">
                                <div className="font-mono">{adm.mobile || '—'}</div>
                                {adm.email && <div className="text-[10px] text-slate-400">{adm.email}</div>}
                              </td>
                              <td className="py-2.5 px-2.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                  isAdmSuper
                                    ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-700/60'
                                    : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border-indigo-200 dark:border-indigo-700/60'
                                }`}>
                                  {isAdmSuper ? <Crown className="w-3 h-3 text-amber-500" /> : <Shield className="w-3 h-3 text-indigo-500" />}
                                  <span>{isAdmSuper ? 'Super Admin' : 'Admin'}</span>
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5">
                                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                  isDisabled
                                    ? 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                                    : 'bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                }`}>
                                  {isDisabled ? 'Disabled' : 'Active'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 text-right">
                                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                                  {!isRoot && !isSelf && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleQuickUpdateAdmin(
                                          adm.id,
                                          { adminLevel: isAdmSuper ? 'admin' : 'super_admin' },
                                          `${adm.name} switched to ${isAdmSuper ? 'Admin' : 'Super Admin'}.`
                                        )
                                      }
                                      className="px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700/60 font-bold text-[11px] cursor-pointer"
                                      title={isAdmSuper ? 'Demote to Admin' : 'Promote to Super Admin'}
                                    >
                                      {isAdmSuper ? 'Make Admin' : 'Make Super Admin'}
                                    </button>
                                  )}

                                  {!isRoot && !isSelf && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleQuickUpdateAdmin(
                                          adm.id,
                                          { status: isDisabled ? 'active' : 'disabled' },
                                          `${adm.name} is now ${isDisabled ? 'Active' : 'Disabled'}.`
                                        )
                                      }
                                      className={`px-2 py-1 rounded-lg border font-bold text-[11px] cursor-pointer flex items-center gap-1 ${
                                        isDisabled
                                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700/60'
                                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-700/60'
                                      }`}
                                      title={isDisabled ? 'Enable login' : 'Disable login'}
                                    >
                                      {isDisabled ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                                      <span>{isDisabled ? 'Enable' : 'Disable'}</span>
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAdmin(adm);
                                      setEditAdminForm({
                                        name: adm.name || '',
                                        mobile: adm.mobile || '',
                                        email: adm.email || '',
                                        adminLevel: adm.adminLevel || 'admin',
                                        status: adm.status || 'active',
                                        password: '',
                                      });
                                    }}
                                    className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 text-slate-700 dark:text-stone-200 border border-slate-200 dark:border-stone-700 font-bold text-[11px] cursor-pointer flex items-center gap-1"
                                    title="Edit details or reset password"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>

                                  {!isRoot && !isSelf && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAdmin(adm)}
                                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/35 hover:bg-rose-600 hover:text-white text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-700/60 cursor-pointer"
                                      title="Delete Admin"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-6 text-center text-xs text-rose-700 dark:text-rose-300 font-semibold">
                {tr('Super Admin privileges required to manage Company Admins & Super Admins.', 'நிர்வாகிகளை நிர்வகிக்க சூப்பர் அட்மின் அனுமதி தேவை.')}
              </div>
            )
          )}

          {editingAdmin && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
              <form
                onSubmit={handleSaveEditedAdmin}
                className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-3 text-xs"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-2.5">
                  <h3 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
                    <Key className="w-4 h-4 text-rose-600 dark:text-amber-400" />
                    <span>Edit Admin: {editingAdmin.username}</span>
                  </h3>
                  <button type="button" onClick={() => setEditingAdmin(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Full Name</label>
                    <input
                      type="text"
                      required
                      value={editAdminForm.name}
                      onChange={(e) => setEditAdminForm({ ...editAdminForm, name: e.target.value })}
                      className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Mobile</label>
                      <input
                        type="text"
                        disabled={Boolean(editingAdmin.isPrimaryRoot || editingAdmin.id === 'company-jit')}
                        value={editAdminForm.mobile}
                        onChange={(e) => setEditAdminForm({ ...editAdminForm, mobile: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 disabled:opacity-60"
                      />
                    </div>
                    <div>
                      <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Email</label>
                      <input
                        type="email"
                        value={editAdminForm.email}
                        onChange={(e) => setEditAdminForm({ ...editAdminForm, email: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Role Tier</label>
                      <select
                        disabled={Boolean(editingAdmin.isPrimaryRoot || editingAdmin.id === 'company-jit' || editingAdmin.id === user?.id)}
                        value={editAdminForm.adminLevel}
                        onChange={(e) => setEditAdminForm({ ...editAdminForm, adminLevel: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 disabled:opacity-60"
                      >
                        <option value="admin">Company Admin</option>
                        <option value="super_admin">Super Admin</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Status</label>
                      <select
                        disabled={Boolean(editingAdmin.isPrimaryRoot || editingAdmin.id === 'company-jit' || editingAdmin.id === user?.id)}
                        value={editAdminForm.status}
                        onChange={(e) => setEditAdminForm({ ...editAdminForm, status: e.target.value })}
                        className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 disabled:opacity-60"
                      >
                        <option value="active">Active</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">New Password (Optional)</label>
                    <input
                      type="password"
                      minLength={6}
                      value={editAdminForm.password}
                      onChange={(e) => setEditAdminForm({ ...editAdminForm, password: e.target.value })}
                      placeholder="Leave blank to keep existing password"
                      className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingAdmin(null)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-stone-700 font-bold text-slate-700 dark:text-stone-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingAdmin}
                    className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {savingAdmin ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* SUPER ADMIN DIRECT REGISTRATION MODAL (ASTROLOGER / CLIENT) + CREDENTIALS SHARE */}
          {registerModalRole && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 shadow-2xl space-y-4 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-stone-800 pb-2.5">
                  <h3 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>
                      {registerModalRole === 'astrologer'
                        ? tr('Register New Astrologer / Firm', 'புதிய ஜோதிடர் / நிறுவனம் பதிவு')
                        : tr('Register New Client', 'புதிய வாடிக்கையாளர் பதிவு')}
                    </span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setRegisterModalRole(null);
                      setCreatedCredentials(null);
                    }}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {createdCredentials ? (
                  <div className="space-y-4">
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-black text-emerald-900 dark:text-emerald-200 text-xs">
                          {createdCredentials.role === 'astrologer'
                            ? tr('Astrologer Account Created Successfully!', 'ஜோதிடர் கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது!')
                            : tr('Client Account Created Successfully!', 'வாடிக்கையாளர் கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது!')}
                        </p>
                        <p className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80 mt-0.5">
                          {tr('Share these login credentials directly with the user via WhatsApp or Copy.', 'இந்த உள்நுழைவு விவரங்களை WhatsApp அல்லது Copy மூலம் பயனருக்குப் பகிரவும்.')}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/60 dark:bg-stone-900/80 p-4 space-y-2">
                      <div className="flex justify-between gap-2 border-b border-amber-200/60 dark:border-stone-800 pb-1.5">
                        <span className="text-slate-500 dark:text-stone-400 font-semibold">Name</span>
                        <span className="font-bold text-slate-900 dark:text-stone-100">{createdCredentials.name}</span>
                      </div>
                      <div className="flex justify-between gap-2 border-b border-amber-200/60 dark:border-stone-800 pb-1.5">
                        <span className="text-slate-500 dark:text-stone-400 font-semibold">
                          {createdCredentials.role === 'astrologer' ? 'Referral Code' : 'Global Client ID'}
                        </span>
                        <span className="font-mono font-black text-amber-800 dark:text-amber-300">
                          {createdCredentials.referralCode || createdCredentials.clientCode}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2 border-b border-amber-200/60 dark:border-stone-800 pb-1.5">
                        <span className="text-slate-500 dark:text-stone-400 font-semibold">Login Mobile / Username</span>
                        <span className="font-mono font-black text-slate-900 dark:text-stone-100">{createdCredentials.username}</span>
                      </div>
                      <div className="flex justify-between gap-2 border-b border-amber-200/60 dark:border-stone-800 pb-1.5">
                        <span className="text-slate-500 dark:text-stone-400 font-semibold">Password</span>
                        <span className="font-mono font-black text-rose-700 dark:text-rose-400">{createdCredentials.password}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500 dark:text-stone-400 font-semibold">Login URL</span>
                        <span className="font-mono font-bold text-indigo-700 dark:text-indigo-400">{createdCredentials.loginUrl}</span>
                      </div>
                    </div>

                    {/* Editable Share Message & Configurable Default Template */}
                    <div className="rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50/70 dark:bg-stone-900/60 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-slate-800 dark:text-stone-200 text-[11px]">
                          {editingTemplateMode
                            ? tr('Configure Default Message Template', 'இயல்புநிலை செய்தி வடிவத்தைத் திருத்து')
                            : tr('Share Message (Editable before sending)', 'பகிரும் செய்தி (அனுப்பும் முன் திருத்தலாம்)')}
                        </span>
                        <div className="flex items-center gap-2">
                          {templateSavedBadge && (
                            <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                              ✓ {tr('Template Saved', 'சேமிக்கப்பட்டது')}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!editingTemplateMode) {
                                setTemplateDraft(credentialTemplate);
                                setEditingTemplateMode(true);
                              } else {
                                setEditingTemplateMode(false);
                              }
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{editingTemplateMode ? tr('Back to Message', 'செய்திக்குத் திரும்பு') : tr('Edit Default Template', 'வடிவத்தை மாற்று')}</span>
                          </button>
                        </div>
                      </div>

                      {editingTemplateMode ? (
                        <div className="space-y-2">
                          <p className="text-[10px] text-slate-500 dark:text-stone-400">
                            Placeholders: <code className="font-mono text-amber-800 dark:text-amber-300">{'{{name}}'}</code>,{' '}
                            <code className="font-mono text-amber-800 dark:text-amber-300">{'{{role}}'}</code>,{' '}
                            <code className="font-mono text-amber-800 dark:text-amber-300">{'{{idLabel}}'}</code>,{' '}
                            <code className="font-mono text-amber-800 dark:text-amber-300">{'{{idValue}}'}</code>,{' '}
                            <code className="font-mono text-amber-800 dark:text-amber-300">{'{{username}}'}</code>,{' '}
                            <code className="font-mono text-amber-800 dark:text-amber-300">{'{{password}}'}</code>,{' '}
                            <code className="font-mono text-amber-800 dark:text-amber-300">{'{{loginUrl}}'}</code>
                          </p>
                          <textarea
                            rows={7}
                            value={templateDraft}
                            onChange={(e) => setTemplateDraft(e.target.value)}
                            className="w-full bg-white dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-[11px] font-mono text-slate-900 dark:text-stone-100 leading-relaxed"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={handleResetCredentialTemplate}
                              className="text-[11px] font-bold text-slate-500 hover:text-slate-700 dark:text-stone-400 cursor-pointer"
                            >
                              {tr('Reset to Default', 'இயல்புநிலைக்கு மீட்டமை')}
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveCredentialTemplate}
                              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              {tr('Save Default Template', 'வடிவத்தைச் சேமி')}
                            </button>
                          </div>
                        </div>
                      ) : (
                        <textarea
                          rows={7}
                          value={editableShareMessage}
                          onChange={(e) => setEditableShareMessage(e.target.value)}
                          className="w-full bg-white dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl p-2.5 text-[11px] text-slate-900 dark:text-stone-100 leading-relaxed"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleCopyCredentials}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-stone-800 dark:hover:bg-stone-700 text-white font-bold cursor-pointer transition-colors"
                      >
                        {copiedCreds ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                        <span>{copiedCreds ? tr('Copied!', 'நகலெடுக்கப்பட்டது!') : tr('Copy Credentials', 'விவரங்களை நகலெடு')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleShareCredentialsWhatsApp}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer transition-colors"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>{tr('Share via WhatsApp', 'WhatsApp-இல் பகிர்')}</span>
                      </button>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-stone-800">
                      <button
                        type="button"
                        onClick={() => openRegisterModal(registerModalRole)}
                        className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                      >
                        + {registerModalRole === 'astrologer' ? tr('Register Another Astrologer', 'மற்றொரு ஜோதிடரை பதிவு செய்') : tr('Register Another Client', 'மற்றொரு வாடிக்கையாளரை பதிவு செய்')}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRegisterModalRole(null);
                          setCreatedCredentials(null);
                        }}
                        className="px-4 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-800 dark:text-stone-200 font-bold cursor-pointer"
                      >
                        {tr('Done', 'முடிந்தது')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleRegisterUser} className="space-y-3">
                    {registerError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold">
                        {registerError}
                      </div>
                    )}

                    {registerModalRole === 'astrologer' ? (
                      <>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Account Type</label>
                            <select
                              value={registerForm.type}
                              onChange={(e) => setRegisterForm({ ...registerForm, type: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            >
                              <option value="individual">Individual Astrologer</option>
                              <option value="company">Astrology Firm / Centre</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">10-Digit Mobile *</label>
                            <input
                              type="tel"
                              required
                              maxLength={10}
                              placeholder="e.g. 9876543210"
                              value={registerForm.mobile}
                              onChange={(e) => setRegisterForm({ ...registerForm, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">
                              {registerForm.type === 'company' ? 'Firm / Centre Name *' : 'Astrologer Full Name *'}
                            </label>
                            <input
                              type="text"
                              required
                              placeholder={registerForm.type === 'company' ? 'e.g. Sri Balaji Jothidalayam' : 'e.g. Murugan S'}
                              value={registerForm.name}
                              onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Email Address (Optional)</label>
                            <input
                              type="email"
                              placeholder="e.g. astrologer@example.com"
                              value={registerForm.email}
                              onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            />
                          </div>
                        </div>

                        {registerForm.type === 'company' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Contact Person / Lead Astrologer</label>
                              <input
                                type="text"
                                placeholder="Primary contact name"
                                value={registerForm.contactPerson}
                                onChange={(e) => setRegisterForm({ ...registerForm, contactPerson: e.target.value })}
                                className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                              />
                            </div>
                            <div>
                              <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">GSTIN / Registration No. (Optional)</label>
                              <input
                                type="text"
                                placeholder="e.g. 33ABCDE1234F1Z5"
                                value={registerForm.gstNumber}
                                onChange={(e) => setRegisterForm({ ...registerForm, gstNumber: e.target.value.toUpperCase() })}
                                className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono"
                              />
                            </div>
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Experience</label>
                            <SelectOrOther
                              value={registerForm.experience}
                              onChange={(val) => setRegisterForm({ ...registerForm, experience: val })}
                              options={ASTROLOGER_EXPERIENCE_OPTIONS}
                              lang={lang}
                              placeholder={tr('Select Experience...', 'அனுபவம் தேர்ந்தெடுக்க...')}
                              otherPlaceholder={tr('e.g. 12 Years', 'எ.கா: 12 ஆண்டுகள்')}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Login Password *</label>
                            <div className="flex gap-2">
                              <input
                                type="text"
                                required
                                minLength={4}
                                value={registerForm.password}
                                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                                className="flex-1 min-w-0 bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => setRegisterForm({ ...registerForm, password: generateStrongPassword() })}
                                title="Generate Password"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold cursor-pointer shrink-0"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                <span>Auto</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Address *</label>
                          <input
                            type="text"
                            required
                            placeholder="Street, Area, Landmark"
                            value={registerForm.address}
                            onChange={(e) => setRegisterForm({ ...registerForm, address: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                          />
                        </div>

                        <LocationHierarchyInput
                          labelCountry={tr('Country', 'நாடு')}
                          labelState={tr('State / Province', 'மாநிலம்')}
                          labelCity={tr('City / Town', 'நகரம் / ஊர்')}
                          cityPlaceholder={tr('Select or search city (e.g. Hosur, Chennai)...', 'நகரத்தைத் தேர்ந்தெடுக்கவும்...')}
                          country={registerForm.country}
                          setCountry={(v) => setRegisterForm((prev) => ({ ...prev, country: v }))}
                          state={registerForm.state}
                          setState={(v) => setRegisterForm((prev) => ({ ...prev, state: v }))}
                          city={registerForm.city}
                          setCity={(v) => setRegisterForm((prev) => ({ ...prev, city: v }))}
                          onLocationChange={(loc) => {
                            setRegisterForm((prev) => ({
                              ...prev,
                              country: loc.country ?? prev.country,
                              state: loc.state ?? prev.state,
                              city: loc.city ?? prev.city,
                              lat: loc.lat ?? prev.lat,
                              lon: loc.lon ?? prev.lon,
                            }));
                          }}
                          required={false}
                          showCoordBadge={false}
                          theme="amber"
                        />

                        <div>
                          <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">
                            {tr('Specializations (Select multiple from list)', 'சிறப்புத் துறைகள் (பலவற்றைத் தேர்ந்தெடுக்கலாம்)')}
                            {registerForm.specializations && (
                              <span className="ml-1.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                                ({String(registerForm.specializations).split(',').map((s) => s.trim()).filter(Boolean).length} {tr('selected', 'தேர்வு')})
                              </span>
                            )}
                          </label>
                          <MultiSelectChips
                            value={registerForm.specializations}
                            onChange={(val) => setRegisterForm((prev) => ({ ...prev, specializations: val }))}
                            options={ASTROLOGER_SPECIALIZATION_OPTIONS}
                            lang={lang}
                            accent="amber"
                            compact
                            customPlaceholder={tr('Add another specialization...', 'மற்ற சிறப்புத் துறை சேர்...')}
                          />
                        </div>

                        <div>
                          <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">
                            {tr('Languages Spoken (Select multiple from list)', 'பேசும் மொழிகள் (பலவற்றைத் தேர்ந்தெடுக்கலாம்)')}
                            {registerForm.languages && (
                              <span className="ml-1.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-400">
                                ({String(registerForm.languages).split(',').map((s) => s.trim()).filter(Boolean).length} {tr('selected', 'தேர்வு')})
                              </span>
                            )}
                          </label>
                          <MultiSelectChips
                            value={registerForm.languages}
                            onChange={(val) => setRegisterForm((prev) => ({ ...prev, languages: val }))}
                            options={ASTROLOGER_LANGUAGE_OPTIONS}
                            lang={lang}
                            accent="indigo"
                            compact
                            customPlaceholder={tr('Add another language...', 'மற்ற மொழி சேர்...')}
                          />
                        </div>

                        <div>
                          <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Professional Bio (Optional)</label>
                          <textarea
                            rows={2}
                            placeholder="Lineage, astrological certifications, practice background..."
                            value={registerForm.bio}
                            onChange={(e) => setRegisterForm({ ...registerForm, bio: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                          />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Client Full Name *</label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. Ramesh Kumar"
                              value={registerForm.name}
                              onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Gender</label>
                            <select
                              value={registerForm.gender}
                              onChange={(e) => setRegisterForm({ ...registerForm, gender: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            >
                              <option value="male">Male</option>
                              <option value="female">Female</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">10-Digit Mobile *</label>
                            <input
                              type="tel"
                              required
                              maxLength={10}
                              placeholder="e.g. 9876543210"
                              value={registerForm.mobile}
                              onChange={(e) => setRegisterForm({ ...registerForm, mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100 font-mono"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Login Password *</label>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                required
                                minLength={4}
                                value={registerForm.password}
                                onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                                className="flex-1 min-w-0 bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-2.5 py-2 text-slate-900 dark:text-stone-100 font-mono"
                              />
                              <button
                                type="button"
                                onClick={() => setRegisterForm({ ...registerForm, password: generateStrongPassword() })}
                                title="Generate Password"
                                className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-200 font-bold cursor-pointer"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Date of Birth</label>
                            <input
                              type="date"
                              value={registerForm.dob}
                              onChange={(e) => setRegisterForm({ ...registerForm, dob: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            />
                          </div>
                          <div>
                            <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Birth Time</label>
                            <input
                              type="time"
                              value={registerForm.dobTime}
                              onChange={(e) => setRegisterForm({ ...registerForm, dobTime: e.target.value })}
                              className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                            />
                          </div>
                        </div>

                        <LocationHierarchyInput
                          labelCountry={tr('Birth Country', 'பிறந்த நாடு')}
                          labelState={tr('State / Province', 'மாநிலம்')}
                          labelCity={tr('Birth Place / City', 'பிறந்த இடம் / நகரம்')}
                          cityPlaceholder={tr('Select or search birth city (e.g. Salem, Hosur)...', 'பிறந்த நகரத்தைத் தேர்ந்தெடுக்கவும்...')}
                          country={registerForm.country}
                          setCountry={(v) => setRegisterForm((prev) => ({ ...prev, country: v }))}
                          state={registerForm.state}
                          setState={(v) => setRegisterForm((prev) => ({ ...prev, state: v }))}
                          city={registerForm.dobPlace || registerForm.city}
                          setCity={(v) => setRegisterForm((prev) => ({ ...prev, dobPlace: v, city: v }))}
                          onLocationChange={(loc) => {
                            setRegisterForm((prev) => ({
                              ...prev,
                              country: loc.country ?? prev.country,
                              state: loc.state ?? prev.state,
                              city: loc.city ?? prev.city,
                              dobPlace: loc.city ?? prev.dobPlace,
                              lat: loc.lat ?? prev.lat,
                              lon: loc.lon ?? prev.lon,
                            }));
                          }}
                          required={false}
                          theme="amber"
                        />

                        <div>
                          <label className="block font-bold mb-1 text-slate-700 dark:text-stone-300">Astrologer Referral (Optional)</label>
                          <select
                            value={registerForm.astrologerReferralCode}
                            onChange={(e) => setRegisterForm({ ...registerForm, astrologerReferralCode: e.target.value })}
                            className="w-full bg-slate-50 dark:bg-[#1A1513] border border-slate-300 dark:border-stone-700 rounded-xl px-3 py-2 text-slate-900 dark:text-stone-100"
                          >
                            <option value="">Direct (No Referral)</option>
                            {astrologers.map((a) => (
                              <option key={a.id} value={a.referralCode}>
                                {a.name} ({a.referralCode})
                              </option>
                            ))}
                          </select>
                        </div>
                      </>
                    )}

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-stone-800">
                      <button
                        type="button"
                        onClick={() => setRegisterModalRole(null)}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-stone-700 font-bold text-slate-700 dark:text-stone-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={registeringUser}
                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-60"
                      >
                        {registeringUser
                          ? tr('Registering...', 'பதிவு செய்யப்படுகிறது...')
                          : registerModalRole === 'astrologer'
                            ? tr('Register & Generate Credentials', 'பதிவு செய்து விவரம் உருவாக்கு')
                            : tr('Register & Generate Credentials', 'பதிவு செய்து விவரம் உருவாக்கு')}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          {planAssignTarget && (
            <AdminPlanAssignModal
              targetUser={planAssignTarget.user || null}
              targetUsers={planAssignTarget.users || null}
              targetRole={planAssignTarget.role}
              onClose={() => setPlanAssignTarget(null)}
              onAssigned={(res) => {
                if (res?.isBulk) {
                  if (planAssignTarget.role === 'client') {
                    setSelectedClientIds([]);
                    if (res.message) setAssignFeedback({ type: 'success', text: res.message });
                  } else if (planAssignTarget.role === 'astrologer') {
                    setSelectedAstroIds([]);
                    if (res.message) setAstroPlanFeedback({ type: 'success', text: res.message });
                  }
                }
                loadAllCompanyData({ silent: true });
              }}
            />
          )}

          {customLimitsTarget && (
            <SubscriberCustomLimitsModal
              target={customLimitsTarget}
              onClose={() => setCustomLimitsTarget(null)}
              onOpenAssignPlan={(t) => setPlanAssignTarget({ user: t.user, role: t.role })}
              onSaved={(res, savedRole, savedId) => {
                if (res?.message) setActionSuccessMsg(res.message);
                if (savedRole === 'astrologer' && selectedAstrologer?.id === savedId) {
                  setSelectedAstrologer((prev) =>
                    prev
                      ? {
                          ...prev,
                          hasCustomLimitOverrides: Boolean(res?.hasCustomLimitOverrides),
                          customLimitOverridesCount: Number(res?.customLimitOverridesCount || 0),
                        }
                      : prev
                  );
                }
                loadAllCompanyData({ silent: true });
              }}
            />
          )}

          {/* MODAL: ASSIGN / REASSIGN CLIENT(S) TO ASTROLOGER (Admin & Super Admin) */}
          {assignModalState && (() => {
            const isBulk = assignModalState.mode === 'bulk';
            const singleClient = !isBulk ? assignModalState.client : null;
            const currentSingleAstroId = singleClient ? (resolveClientMappedAstroId(singleClient) || 'direct') : null;
            const currentSingleAstroObj = currentSingleAstroId && currentSingleAstroId !== 'direct'
              ? astrologers.find((a) => a.id === currentSingleAstroId)
              : null;
            const searchQ = assignAstroSearch.trim().toLowerCase();
            const sortedFilteredAstros = astrologers
              .slice()
              .sort((a, b) => toEnglishName(a.name).localeCompare(toEnglishName(b.name)))
              .filter((a) => {
                if (!searchQ) return true;
                const hay = `${a.name || ''} ${toEnglishName(a.name)} ${a.referralCode || ''} ${a.mobile || ''} ${a.city || ''} ${a.state || ''} ${a.contactPerson || ''}`.toLowerCase();
                return hay.includes(searchQ);
              });

            const bulkDirectCount = isBulk
              ? assignModalState.clients.filter((cl) => !resolveClientMappedAstroId(cl) && !cl.astrologerReferralCode).length
              : 0;
            const bulkAssignedCount = isBulk ? assignModalState.clients.length - bulkDirectCount : 0;
            const isUnchangedSingle = !isBulk && assignTargetAstroId === currentSingleAstroId;
            const targetAstroPreview = assignTargetAstroId && assignTargetAstroId !== 'direct'
              ? astrologers.find((a) => a.id === assignTargetAstroId)
              : null;

            return (
              <div
                className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
                onClick={() => { if (!assignSubmitting) setAssignModalState(null); }}
              >
                <div
                  className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Modal Header */}
                  <div className="px-5 py-3.5 border-b border-slate-200 dark:border-stone-800 bg-gradient-to-r from-indigo-50 via-violet-50 to-amber-50/70 dark:from-indigo-950/50 dark:via-violet-950/40 dark:to-stone-900 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <ArrowLeftRight className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-black text-slate-900 dark:text-stone-100 text-sm truncate">
                          {isBulk
                            ? tr(`Bulk Assign / Reassign (${assignModalState.clients.length} Clients)`, `மொத்த ஜோதிடர் இணைப்பு (${assignModalState.clients.length} வாடிக்கையாளர்கள்)`)
                            : currentSingleAstroId === 'direct'
                              ? tr('Assign Client to Astrologer', 'வாடிக்கையாளரை ஜோதிடருக்கு இணை')
                              : tr('Reassign Client Astrologer', 'வாடிக்கையாளரின் ஜோதிடரை மாற்று')}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-stone-400">
                          {tr('Select an astrologer from the list below or move back to Direct.', 'கீழே உள்ள பட்டியலிலிருந்து ஜோதிடரைத் தேர்ந்தெடுக்கவும் அல்லது நேரடி ஆக்கவும்.')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={assignSubmitting}
                      onClick={() => setAssignModalState(null)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-stone-400 dark:hover:text-stone-100 hover:bg-white/70 dark:hover:bg-stone-800 cursor-pointer"
                      aria-label="Close modal"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Modal Body */}
                  <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
                    {assignModalError && (
                      <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{assignModalError}</span>
                      </div>
                    )}

                    {/* Target Client(s) Summary */}
                    {isBulk ? (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 dark:text-stone-200">
                            {tr('Selected Clients:', 'தேர்வு செய்த வாடிக்கையாளர்கள்:')} {assignModalState.clients.length}
                          </span>
                          <div className="flex items-center gap-1.5 text-[10.5px] font-bold">
                            {bulkDirectCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-stone-800 text-slate-700 dark:text-stone-300">
                                {bulkDirectCount} {tr('Direct', 'நேரடி')}
                              </span>
                            )}
                            {bulkAssignedCount > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                                {bulkAssignedCount} {tr('Already Mapped', 'இணைக்கப்பட்டவை')}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                          {assignModalState.clients.slice(0, 12).map((cl) => (
                            <span
                              key={cl.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 text-[10.5px] font-semibold text-slate-700 dark:text-stone-200"
                            >
                              <span>{toEnglishName(cl.name)}</span>
                              <span className="text-[9.5px] font-mono text-slate-400">
                                ({cl.astrologerReferralCode || 'Direct'})
                              </span>
                            </span>
                          ))}
                          {assignModalState.clients.length > 12 && (
                            <span className="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-[10.5px] font-bold">
                              +{assignModalState.clients.length - 12} {tr('more', 'மேலும்')}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900/70 border border-slate-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-black text-slate-900 dark:text-stone-100 text-sm">
                            {toEnglishName(singleClient.name)}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-stone-400 font-mono">
                            {singleClient.clientCode || singleClient.id} {singleClient.mobile ? `• ${singleClient.mobile}` : ''}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="block text-[9.5px] font-bold uppercase text-slate-400">
                            {tr('Currently Mapped To', 'தற்போதைய ஜோதிடர்')}
                          </span>
                          {currentSingleAstroObj ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 font-bold text-[11px]">
                              <span>{toEnglishName(currentSingleAstroObj.name)}</span>
                              {currentSingleAstroObj.referralCode && (
                                <span className="font-mono text-[10px]">({currentSingleAstroObj.referralCode})</span>
                              )}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-stone-800 text-slate-700 dark:text-stone-300 font-bold text-[11px]">
                              {tr('Direct (No Astrologer)', 'நேரடி (ஜோதிடர் இல்லை)')}
                            </span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Searchable Select-from-List Astrologer Picker */}
                    <div className="space-y-2">
                      <label className="block font-bold text-slate-700 dark:text-stone-200">
                        {tr('Select Target Astrologer (Select from List)', 'இலக்கு ஜோதிடரைப் பட்டியலிலிருந்து தேர்ந்தெடுக்கவும்')} *
                      </label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={assignAstroSearch}
                          onChange={(e) => setAssignAstroSearch(e.target.value)}
                          placeholder={tr('Search astrologer by name, referral code, city, mobile...', 'ஜோதிடர் பெயர், குறியீடு, நகரம், மொபைல் தேடவும்...')}
                          className="w-full pl-8 pr-8 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-slate-50 dark:bg-[#1A1513] text-slate-900 dark:text-stone-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                        />
                        {assignAstroSearch && (
                          <button
                            type="button"
                            onClick={() => setAssignAstroSearch('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="border border-slate-200 dark:border-stone-700 rounded-xl overflow-hidden bg-white dark:bg-[#181311]">
                        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-stone-800">
                          {/* Option 0: Unassign -> Direct */}
                          {(!searchQ || 'direct unassign no astrologer'.includes(searchQ)) && (
                            <button
                              type="button"
                              onClick={() => setAssignTargetAstroId('direct')}
                              className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                assignTargetAstroId === 'direct'
                                  ? 'bg-amber-50 dark:bg-amber-950/40'
                                  : 'hover:bg-slate-50 dark:hover:bg-stone-900/70'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                  assignTargetAstroId === 'direct'
                                    ? 'border-amber-600 bg-amber-600 text-white'
                                    : 'border-slate-300 dark:border-stone-600'
                                }`}>
                                  {assignTargetAstroId === 'direct' && <Check className="w-2.5 h-2.5" />}
                                </span>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 dark:text-stone-100">
                                    {tr('Direct — Unassign (No Astrologer)', 'நேரடி — ஜோதிடர் நீக்கு')}
                                  </div>
                                  <div className="text-[10px] text-slate-500 dark:text-stone-400">
                                    {tr('Removes astrologer mapping & uses official Astrojit default letterhead', 'ஜோதிடர் இணைப்பை நீக்கி Astrojit இயல்புநிலை லெட்டர்ஹெட்டைப் பயன்படுத்தும்')}
                                  </div>
                                </div>
                              </div>
                              {!isBulk && currentSingleAstroId === 'direct' && (
                                <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-slate-200 dark:bg-stone-800 text-slate-600 dark:text-stone-300 shrink-0">
                                  {tr('Current', 'தற்போதைய')}
                                </span>
                              )}
                            </button>
                          )}

                          {/* Registered Astrologers List */}
                          {sortedFilteredAstros.length === 0 ? (
                            <div className="py-6 px-3 text-center text-slate-400">
                              {tr('No astrologers match your search.', 'தேடலுக்கு பொருந்தும் ஜோதிடர்கள் இல்லை.')}
                            </div>
                          ) : sortedFilteredAstros.map((astro) => {
                            const isPicked = assignTargetAstroId === astro.id;
                            const isCurrent = !isBulk && currentSingleAstroId === astro.id;
                            return (
                              <button
                                key={astro.id}
                                type="button"
                                onClick={() => setAssignTargetAstroId(astro.id)}
                                className={`w-full px-3 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  isPicked
                                    ? 'bg-indigo-50 dark:bg-indigo-950/45'
                                    : 'hover:bg-slate-50 dark:hover:bg-stone-900/70'
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                    isPicked
                                      ? 'border-indigo-600 bg-indigo-600 text-white'
                                      : 'border-slate-300 dark:border-stone-600'
                                  }`}>
                                    {isPicked && <Check className="w-2.5 h-2.5" />}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="font-bold text-slate-900 dark:text-stone-100 truncate">
                                        {toEnglishName(astro.name)}
                                      </span>
                                      {astro.referralCode && (
                                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">
                                          {astro.referralCode}
                                        </span>
                                      )}
                                      {isCurrent && (
                                        <span className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                                          {tr('Current', 'தற்போதைய')}
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[10px] text-slate-500 dark:text-stone-400 truncate">
                                      {[astro.city, astro.state, astro.mobile].filter(Boolean).join(' • ') || tr('Registered Astrologer', 'பதிவு பெற்ற ஜோதிடர்')}
                                    </div>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-stone-800 text-slate-700 dark:text-stone-300 text-[10px] font-bold shrink-0">
                                  {astro.referredClientsCount ?? 0} {tr('clients', 'வாடிக்கையாளர்')}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Optional Assignment Reason / Audit Note */}
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-stone-300 mb-1">
                        {tr('Assignment Note / Reason (Optional — Saved to Activity Logs)', 'காரணம் / குறிப்பு (விருப்பம் — செயல்பாட்டு பதிவில் சேமிக்கப்படும்)')}
                      </label>
                      <input
                        type="text"
                        maxLength={250}
                        value={assignNote}
                        onChange={(e) => setAssignNote(e.target.value)}
                        placeholder={tr('e.g. Regional reassignment / Client consultation transfer', 'எ.கா: பகுதி வாரியான மாற்றம் / ஆலோசனை மாற்றம்')}
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-slate-50 dark:bg-[#1A1513] text-slate-900 dark:text-stone-100 text-xs"
                      />
                    </div>

                    {/* Preview Impact Banner */}
                    {assignTargetAstroId && !isUnchangedSingle && (
                      <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-[11px] text-emerald-900 dark:text-emerald-200 font-medium">
                        {assignTargetAstroId === 'direct'
                          ? tr(
                              `Will unassign ${isBulk ? `${assignModalState.clients.length} client(s)` : toEnglishName(singleClient.name)} back to Direct (Astrojit default letterhead).`,
                              `${isBulk ? `${assignModalState.clients.length} வாடிக்கையாளர்கள்` : toEnglishName(singleClient.name)} நேரடி வாடிக்கையாளராக மாற்றப்படுவார்.`
                            )
                          : tr(
                              `Will map ${isBulk ? `${assignModalState.clients.length} client(s)` : toEnglishName(singleClient.name)} → ${toEnglishName(targetAstroPreview?.name || '')}${targetAstroPreview?.referralCode ? ` (${targetAstroPreview.referralCode})` : ''}. Their portal list, search & print letterhead will sync immediately.`,
                              `${isBulk ? `${assignModalState.clients.length} வாடிக்கையாளர்கள்` : toEnglishName(singleClient.name)} → ${toEnglishName(targetAstroPreview?.name || '')} உடன் உடனடியாக இணைக்கப்படுவார்.`
                            )}
                      </div>
                    )}
                  </div>

                  {/* Modal Footer */}
                  <div className="px-5 py-3.5 border-t border-slate-200 dark:border-stone-800 bg-slate-50/80 dark:bg-stone-900/60 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={assignSubmitting}
                      onClick={() => setAssignModalState(null)}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-slate-700 dark:text-stone-200 font-bold cursor-pointer"
                    >
                      {tr('Cancel', 'ரத்து')}
                    </button>
                    <button
                      type="button"
                      disabled={assignSubmitting || !assignTargetAstroId || isUnchangedSingle}
                      onClick={handleSubmitClientAssignment}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>
                        {assignSubmitting
                          ? tr('Saving...', 'சேமிக்கிறது...')
                          : isBulk
                            ? tr(`Apply to ${assignModalState.clients.length} Clients`, `${assignModalState.clients.length} வாடிக்கையாளர்களுக்குப் பயன்படுத்து`)
                            : assignTargetAstroId === 'direct'
                              ? tr('Move to Direct', 'நேரடி ஆக்கு')
                              : currentSingleAstroId === 'direct'
                                ? tr('Confirm Assign', 'இணைப்பை உறுதிசெய்')
                                : tr('Confirm Reassign', 'மாற்றத்தை உறுதிசெய்')}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

        </>
      )}
    </div>
  );
}
