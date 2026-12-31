import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import FestivalGreetingBanner from '../components/FestivalGreetingBanner';
import PublicAstrologerFeedbackSection from '../components/PublicAstrologerFeedbackSection';
import {
  User,
  Compass,
  Store,
  Shield,
  Lock,
  Phone,
  Sparkles,
  ArrowRight,
  KeyRound,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  ArrowLeft,
  RefreshCw,
  Check,
  Calendar,
  Heart,
  Clock,
  BookOpen,
  Video,
  Activity,
  Hash,
  Baby,
  Users,
  Sun,
  Printer,
  Globe,
  Award,
  ChevronDown,
  ArrowUp,
  HelpCircle,
  ShieldCheck,
  FileText,
  Layers,
  Car,
  Briefcase,
  TrendingUp,
  Star,
  CreditCard,
  Crown,
  Building2,
  GraduationCap,
  Home,
  Ruler,
  HeartHandshake,
  Landmark
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../i18n';
import { API } from '../api';
import Logo from '../components/Logo';
import { clean10DigitMobile } from '../utils/phoneUtils';
import LegalPolicyModal from '../components/LegalPolicyModal';
import { isConstrainedMobileBrowser } from '../utils/mobilePerf';

export default function Login({ onSwitchToRegister, onOpenMatrimony }) {
  const { login } = useAuth();
  const { lang, tr: globalTr } = useLang();
  const [legalTab, setLegalTab] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);
  const [activeModuleCat, setActiveModuleCat] = useState('all');
  const pageRef = useRef(null);
  const lenisRef = useRef(null);
  const isMobileLite = isConstrainedMobileBrowser();

  // Lenis Smooth Scroll + GSAP ScrollTrigger Choreography
  useEffect(() => {
    // Ensure Login page always starts cleanly at top (prevents landing at footer after auto-logout)
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    } catch {
      window.scrollTo(0, 0);
    }
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;

    // On mobile / iOS Safari, use native momentum scrolling and skip downloading/running Lenis + GSAP
    // to prevent WebKit compositor memory pressure and scroll-hijacking freezes.
    if (isConstrainedMobileBrowser()) {
      return undefined;
    }

    let cancelled = false;
    let cleanupFn = null;

    Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('lenis'),
    ]).then(([gsapMod, stMod, lenisMod]) => {
      if (cancelled) return;
      const gsap = gsapMod.default || gsapMod;
      const ScrollTrigger = stMod.ScrollTrigger || stMod.default;
      const Lenis = lenisMod.default || lenisMod;
      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        touchMultiplier: 1.5,
      });
      lenisRef.current = lenis;
      lenis.scrollTo(0, { immediate: true });
      lenis.on('scroll', ScrollTrigger.update);
      ScrollTrigger.refresh();

      const tick = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      const ctx = gsap.context(() => {
        gsap.fromTo(
          '.gsap-module-card',
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.055,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '#astrojit-all-features',
              start: 'top 84%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          '.gsap-role-card',
          { y: 32, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '.gsap-roles-section',
              start: 'top 84%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          '.gsap-trust-pillar',
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.6,
            stagger: 0.09,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: '.gsap-trust-section',
              start: 'top 86%',
              once: true,
            },
          }
        );
      }, pageRef);

      cleanupFn = () => {
        ctx.revert();
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    }).catch(() => {});

    return () => {
      cancelled = true;
      if (cleanupFn) cleanupFn();
    };
  }, []);

  // Mode: 'login' | 'forgot'
  const [viewMode, setViewMode] = useState('login');

  // Login form state
  const [selectedRole, setSelectedRole] = useState('astrologer');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [wrongRoleTarget, setWrongRoleTarget] = useState(null);

  // Forgot password workflow state
  const [forgotStep, setForgotStep] = useState(1); // 1: Verify Mobile, 2: OTP & New Password, 3: Success
  const [forgotRole, setForgotRole] = useState('astrologer');
  const [forgotMobile, setForgotMobile] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [verifiedUserInfo, setVerifiedUserInfo] = useState(null);
  const [forgotDemoOtp, setForgotDemoOtp] = useState('');

  // Public Subscription Plans state (exclude matrimony)
  const [publicPlans, setPublicPlans] = useState([]);
  const [plansRoleFilter, setPlansRoleFilter] = useState('all'); // 'all' | 'astrologer' | 'client'

  useEffect(() => {
    let mounted = true;
    API.getSubscriptionPlans(false, true)
      .then((res) => {
        if (!mounted) return;
        const list = (res?.plans || []).filter(
          (p) => p.active !== false && !p.disabled && p.showOnWebsite !== false && p.targetRole !== 'matrimony'
        );
        setPublicPlans(list);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const tr = (en, ta, hi, kn, te, bn) => {
    if (lang === 'ta') return ta || globalTr(en, ta);
    if (lang === 'hi') return hi || globalTr(en, ta, kn, hi, te, bn);
    if (lang === 'kn') return kn || globalTr(en, ta, kn, hi, te, bn);
    if (lang === 'te') return te || globalTr(en, ta, kn, hi, te, bn);
    if (lang === 'bn') return bn || globalTr(en, ta, kn, hi, te, bn);
    return en;
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setWrongRoleTarget(null);

    const finalMobile = selectedRole === 'company' ? mobile.trim() : clean10DigitMobile(mobile);
    try {
      await login(selectedRole, finalMobile, password);
    } catch (err) {
      if (err?.data?.wrongRole) {
        setError(err.message);
        setWrongRoleTarget(err.data.actualRole || null);
      } else {
        const rawMsg = (err.message || '').toLowerCase();
        if (
          rawMsg.includes('invalid') ||
          rawMsg.includes('not found') ||
          rawMsg.includes('password') ||
          rawMsg.includes('credentials') ||
          rawMsg.includes('failed') ||
          rawMsg.includes('401') ||
          rawMsg.includes('404')
        ) {
          setError(tr('Invalid username and password.', 'தவறான பயனர்பெயர் மற்றும் கடவுச்சொல்.'));
        } else {
          setError(err.message || tr('Invalid username and password.', 'தவறான பயனர்பெயர் மற்றும் கடவுச்சொல்.'));
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyMobile = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotError('');
    setForgotSuccess('');

    const cleanMobile = forgotRole === 'company' ? forgotMobile.trim() : clean10DigitMobile(forgotMobile);
    try {
      const res = await API.forgotPasswordVerify({
        role: forgotRole,
        mobile: cleanMobile
      });

      setVerifiedUserInfo(res);
      setForgotDemoOtp(res.demoOtp || '');
      setForgotStep(2);
      setForgotOtp('');
      setForgotSuccess(res.message || tr('Account verified. Please enter the verification OTP.', 'கணக்கு சரிபார்க்கப்பட்டது. ஓடிபி குறியீட்டை உள்ளிடவும்.'));
    } catch (err) {
      setForgotError(err.message || tr('Account verification failed.', 'கணக்கு சரிபார்ப்பு தோல்வியடைந்தது.'));
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotLoading(true);
    setForgotError('');
    setForgotSuccess('');

    if (newPassword.length < 6) {
      setForgotError(tr('New password must be at least 6 characters long.', 'புதிய கடவுச்சொல் குறைந்தது 6 எழுத்துகள் கொண்டிருக்க வேண்டும்.'));
      setForgotLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setForgotError(tr('Passwords do not match. Please re-enter.', 'கடவுச்சொற்கள் பொருந்தவில்லை. மீண்டும் உள்ளிடவும்.'));
      setForgotLoading(false);
      return;
    }

    const cleanMobile = forgotRole === 'company' ? forgotMobile.trim() : clean10DigitMobile(forgotMobile);
    try {
      const res = await API.forgotPasswordReset({
        role: forgotRole,
        mobile: cleanMobile,
        otp: forgotOtp,
        newPassword
      });

      setForgotStep(3);
      setForgotSuccess(res.message || tr('Password reset successfully!', 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது!'));
    } catch (err) {
      setForgotError(err.message || tr('Failed to reset password.', 'கடவுச்சொல் மாற்றுதல் தோல்வியடைந்தது.'));
    } finally {
      setForgotLoading(false);
    }
  };

  const handleOpenForgot = () => {
    setViewMode('forgot');
    setForgotStep(1);
    setForgotRole(selectedRole);
    setForgotMobile(mobile || '');
    setForgotError('');
    setForgotSuccess('');
    setNewPassword('');
    setConfirmPassword('');
    setVerifiedUserInfo(null);
  };

  const handleBackToLogin = () => {
    setViewMode('login');
    if (forgotMobile) {
      setMobile(forgotMobile);
      setSelectedRole(forgotRole);
    }
    setError('');
  };

  const scrollToLogin = (roleId) => {
    if (roleId) {
      setSelectedRole(roleId);
      setViewMode('login');
      setError('');
    }
    const el = document.getElementById('astrojit-login-panel');
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el || 0, { offset: -40, duration: 1.0 });
    } else if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToFeatures = () => {
    const el = document.getElementById('astrojit-all-features');
    if (lenisRef.current && el) {
      lenisRef.current.scrollTo(el, { offset: -20, duration: 1.1 });
    } else if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const roles = [
    { id: 'client', label: tr('Client / User', 'வாடிக்கையாளர் / பயனர்'), icon: User, color: 'text-amber-700 dark:text-amber-400' },
    { id: 'astrologer', label: tr('Astrologer', 'ஜோதிடர்'), icon: Compass, color: 'text-indigo-700 dark:text-indigo-400' },
    { id: 'vendor', label: tr('Vendor Partner', 'வணிகக் கூட்டாளர்'), icon: Store, color: 'text-emerald-700 dark:text-emerald-400' },
    { id: 'company', label: tr('Company (JIT)', 'நிறுவனம் (JIT)'), icon: Shield, color: 'text-rose-700 dark:text-rose-400' },
  ];

  const roleContext = {
    astrologer: {
      badge: tr('Astrologer Workspace', 'ஜோதிடர் பணித்தளம்'),
      summary: tr(
        'Generate custom-branded D1–D60 horoscopes, 14-section matchmaking, 5 Life Guidances (Career, Business, Finance, Education, Marriage), 2D/3D Vastu & House Construction Yogam, Sarvamuhurtha, client CRM & Google Meet.',
        'உங்கள் பெயருடன் D1–D60 ஜாதக அச்சு, 14-பிரிவு திருமணப் பொருத்தம், 5 வாழ்க்கை வழிகாட்டுதல்கள், 2D/3D வாஸ்து & வீடு கட்டும் யோகம், சர்வமுகூர்த்தம் & Google Meet ஆலோசனைகள்.'
      ),
    },
    client: {
      badge: tr('Client & Family Portal', 'வாடிக்கையாளர் தளம்'),
      summary: tr(
        'Access Thirukanitha horoscopes (D1–D60), 14-section matchmaking, 5 Life Guidances, Vastu & House Construction Yogam, Mana Adi, Daily Panchangam & Rasi Palan, Astro-Numerology & live astrologer consultations.',
        'திருக்கணித D1–D60 ஜாதகம், 14-பிரிவு திருமணப் பொருத்தம், 5 வழிகாட்டுதல்கள், வாஸ்து & வீடு கட்டும் யோகம், மனையடி, தினசரி பஞ்சாங்கம், ராசி பலன் & எண் கணிதம்.'
      ),
    },
    vendor: {
      badge: tr('Spiritual Marketplace Partner', 'ஆன்மீக வணிகக் கூட்டாளர்'),
      summary: tr(
        'Showcase authentic Puja Samagri, Rudraksha, gemstones, yantras & temple services directly to verified devotees across Astrojit.',
        'பூஜை பொருட்கள், ருத்ராட்சம், ரத்தினங்கள், யந்திரங்கள் & கோயில் சேவைகளை அஸ்ட்ரோஜித் பயனர்களுக்கு நேரடியாக வழங்குங்கள்.'
      ),
    },
    company: {
      badge: tr('Astrojit HQ', 'அஸ்ட்ரோஜித் தலைமையகம்'),
      summary: tr(
        'Unified administrative command center for Astrologer networks, client database, subscriptions, analytics, matrimony & 6-month activity logs.',
        'ஜோதிடர்கள், வாடிக்கையாளர்கள், சந்தாக்கள், பகுப்பாய்வு மற்றும் 6 மாத செயல்பாட்டுப் பதிவுகளுக்கான முழுமையான நிர்வாகத் தளம்.'
      ),
    },
  };

  const heroHighlights = [
    {
      icon: Sun,
      title: tr('Daily Panchangam & Rasi Palan', 'தினசரி பஞ்சாங்கம் & ராசி பலன்'),
      desc: tr('Sankalpam, 12-Rasi Palan, Gocharam, Hora & Nalla Neram', 'சங்கல்பம், 12 ராசி பலன், கோச்சாரம், ஹோரை & நல்ல நேரம்'),
      accent: 'text-amber-700 dark:text-amber-400 bg-amber-100/80 dark:bg-amber-900/40',
    },
    {
      icon: Compass,
      title: tr('Thirukanitha Horoscope (D1–D60)', 'திருக்கணித ஜாதகம் (D1–D60)'),
      desc: tr('16 Shodashavarga, South/North Charts, Yogas & A4 Print', '16 வர்க்கம், தென்/வட இந்திய கட்டம், யோகம் & A4 அச்சு'),
      accent: 'text-orange-700 dark:text-orange-400 bg-orange-100/80 dark:bg-orange-900/40',
    },
    {
      icon: Heart,
      title: tr('Marriage Matchmaking (14 Sections)', 'திருமணப் பொருத்தம் (14 பிரிவுகள்)'),
      desc: tr('10 Porutham, 36 Gunas, Paavasamyam, Puthrasthanam & Doshas', '10 பொருத்தம், 36 குணம், பாவசாம்யம் & தோஷ ஆய்வு'),
      accent: 'text-rose-700 dark:text-rose-400 bg-rose-100/80 dark:bg-rose-900/40',
    },
    {
      icon: Landmark,
      title: tr('5 Life Guidances', '5 வாழ்க்கை வழிகாட்டுதல்கள்'),
      desc: tr('Career, Business, Finance/Shares, Education & Marriage', 'தொழில், வியாபாரம், நிதி/முதலீடு, கல்வி & திருமணம்'),
      accent: 'text-indigo-700 dark:text-indigo-400 bg-indigo-100/80 dark:bg-indigo-900/40',
    },
    {
      icon: Home,
      title: tr('Vastu 2D/3D & Mana Adi', 'வாஸ்து 2D/3D & மனையடி'),
      desc: tr('Interactive CAD, 3D View, Construction Yogam & Aayadi', '2D/3D வரைபடம், வீடு கட்டும் யோகம் & மனையடி கணிதம்'),
      accent: 'text-emerald-700 dark:text-emerald-400 bg-emerald-100/80 dark:bg-emerald-900/40',
    },
    {
      icon: Activity,
      title: tr('Medical, Prasannam & Numerology', 'மருத்துவம், பிரசன்னம் & எண் கணிதம்'),
      desc: tr('Health Prakriti, Jamakol, Astro-Numerology & Baby Naming', 'மருத்துவ ஜோதிடம், ஜாமக்கோள், எண் கணிதம் & குழந்தை பெயர்'),
      accent: 'text-sky-700 dark:text-sky-400 bg-sky-100/80 dark:bg-sky-900/40',
    },
  ];

  const moduleCategories = [
    { id: 'all', label: tr('All Platform Features', 'அனைத்து தள அம்சங்கள்') },
    { id: 'astrology', label: tr('Astrology & Matchmaking', 'ஜாதகம் & பொருத்தம்') },
    { id: 'guidances', label: tr('5 Life Guidances', '5 வாழ்க்கை வழிகாட்டுதல்கள்') },
    { id: 'vastu', label: tr('Vastu & Mana Adi', 'வாஸ்து & மனையடி') },
    { id: 'panchangam', label: tr('Panchangam & Muhurtham', 'பஞ்சாங்கம் & முகூர்த்தம்') },
    { id: 'numerology', label: tr('Numerology & Naming', 'எண் கணிதம் & பெயர்') },
    { id: 'platform', label: tr('Consultations, Print & CRM', 'ஆலோசனை & அச்சு') },
  ];

  const allModules = [
    {
      icon: Sun,
      category: 'panchangam',
      tag: tr('Panchangam', 'பஞ்சாங்கம்'),
      title: tr('Daily Panchangam & Gocharam', 'தினசரி பஞ்சாங்கம் & கோச்சாரம்'),
      desc: tr('Complete 9-card Tamil Sankalpam, Rahu Kalam, Yamagandam, Gulikai, Gowri Panchangam, Hora, Moon Phase & live planetary transits.', '9-அம்ச தமிழ் சங்கல்பம், ராகு காலம், எமகண்டம், குளிகை, கௌரி பஞ்சாங்கம், ஹோரை, சந்திர நிலை & கோச்சாரம்.'),
      color: 'from-amber-500 to-orange-600',
    },
    {
      icon: Star,
      category: 'panchangam',
      tag: tr('Rasi Palan', 'ராசி பலன்'),
      title: tr('Daily Rasi Palan (12 Rasis)', 'தினசரி ராசி பலன் (12 ராசிகள்)'),
      desc: tr('Live Chandra Bala daily predictions for all 12 Rasis with lucky color, number, direction, WhatsApp broadcast & A4 printable sheet.', '12 ராசிகளுக்குமான தினசரி சந்திர பலம், அதிர்ஷ்ட நிறம்-எண்-திசை, WhatsApp பகிர்வு & A4 அச்சு அட்டை.'),
      color: 'from-yellow-500 to-orange-600',
    },
    {
      icon: Compass,
      category: 'astrology',
      tag: tr('Horoscope', 'ஜாதகம்'),
      title: tr('Complete Vedic Horoscope (D1–D60)', 'முழுமையான வேத ஜாதகம் (D1–D60)'),
      desc: tr('All 16 Shodashavarga charts (D1–D60) in South & North Indian styles, Vimshottari Dasha–Bhukti, Shadbala, Sripati Bhava, Ashtakavarga, 16 Jathaga Yogas, Varsha Palan (Tajika Annual), Horoscope Numerology (Sec 18), Pariharam & Temple Guide with 1-Page & Booklet A4 print.', 'தென் & வட இந்திய முறைகளில் 16 ஷோடசவர்க்க கட்டங்கள் (D1–D60), தசா-புக்தி, ஷட்பலம், ஸ்ரீபதி பாவம், அஷ்டகவர்க்கம், 16 யோகங்கள், வருஷ பலன், பிரிவு-18 எண் கணிதம், பரிகாரம் & 1-பக்க/புத்தக A4 அச்சு.'),
      color: 'from-orange-500 to-amber-700',
    },
    {
      icon: Heart,
      category: 'astrology',
      tag: tr('Matchmaking', 'பொருத்தம்'),
      title: tr('Marriage Matchmaking (14 Sections)', 'திருமணப் பொருத்தம் (14 பிரிவுகள்)'),
      desc: tr('14-section compatibility audit: Tamil 10 Porutham, 36-Guna Ashtakoota, Chevvai & Rahu–Ketu Dosha, Puthrasthanam (5H), Paksha, Mars–Venus, Shashtashtagam (6/8), Chandran, Guru Balam, Dasa Sandhi, Paavasamyam, Vainasigam (88th Pada) & 14-Section A4 Print.', 'தமிழ் 10 பொருத்தம், 36 குண அஷ்டகூடம், செவ்வாய் & ராகு–கேது தோஷம், புத்திரஸ்தானம் (5H), பக்ஷம், செவ்வாய்–சுக்கிரன், ஷஷ்டாஷ்டகம் (6/8), சந்திரன், குரு பலம், தசா சந்தி, பாவசாம்யம், வைநாசிகம் & 14-பிரிவு A4 அச்சு.'),
      color: 'from-rose-500 to-pink-600',
    },
    {
      icon: Briefcase,
      category: 'guidances',
      tag: tr('Career • D10', 'தொழில் • D10'),
      title: tr('Career Guidance (D10 Dasamsa)', 'தொழில் வழிகாட்டுதல் (D10 தசாம்சம்)'),
      desc: tr('Government vs. Private vs. Foreign career suitability, D10 Dasamsa planetary strength, competitive exam readiness, role ranking & Dasha–Bhukti timing with A4 print.', 'அரசு, தனியார் & வெளிநாட்டு வேலை பொருத்தம், D10 தசாம்ச பலம், போட்டித் தேர்வு வாய்ப்பு & தசா-புக்தி கால கணிப்பு.'),
      color: 'from-indigo-600 to-blue-700',
    },
    {
      icon: Building2,
      category: 'guidances',
      tag: tr('Business', 'வியாபாரம்'),
      title: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'),
      desc: tr('Solo vs. Partnership vs. Corporate structure suitability, top business sectors, credit/debt & staff risk guardrails, D10 analysis & auspicious launch windows.', 'தனி உரிமை, கூட்டுத் தொழில் & நிறுவனப் பொருத்தம், சிறந்த துறைகள், கடன்/பணியாளர் எச்சரிக்கை & தொழில் தொடக்க காலம்.'),
      color: 'from-amber-600 to-orange-700',
    },
    {
      icon: Landmark,
      category: 'guidances',
      tag: tr('Finance • D2/D4', 'நிதி • D2/D4'),
      title: tr('Finance & Investment Guidance (D2 & D4)', 'நிதி & முதலீட்டு வழிகாட்டுதல் (D2 & D4)'),
      desc: tr('Share Market, Mutual Funds/SIP, Gold & Real Estate suitability using D2 Hora & D4 Chaturthamsa, balanced positive & risk analysis, 3-layer Dasha–Transit timing & IST market hours.', 'பங்குச் சந்தை, மியூச்சுவல் ஃபண்ட்/SIP, தங்கம் & ரியல் எஸ்டேட் பொருத்தம் (D2 ஹோரை & D4), சாதக-பாதக ஆய்வு, 3-அடுக்கு காலம் & A4 அச்சு.'),
      color: 'from-emerald-600 to-teal-700',
    },
    {
      icon: GraduationCap,
      category: 'guidances',
      tag: tr('Education • D24', 'கல்வி • D24'),
      title: tr('Education Guidance (D24 Chaturvimsamsa)', 'கல்வி வழிகாட்டுதல் (D24 சதுர்விம்சாம்சம்)'),
      desc: tr('Academic stream ranking (Medicine, Engineering, Law, Commerce, Arts & Abroad Higher Studies), D24 strength, concentration markers & exam peak periods.', 'மருத்துவம், பொறியியல், சட்டம், வணிகம் & வெளிநாட்டு உயர்கல்விப் பிரிவுத் தேர்வு, D24 பலம் & தேர்வு கால கணிப்பு.'),
      color: 'from-sky-600 to-indigo-700',
    },
    {
      icon: HeartHandshake,
      category: 'guidances',
      tag: tr('Marriage • D9', 'திருமணம் • D9'),
      title: tr('Marriage Guidance (D9 & Biodata)', 'திருமண வழிகாட்டுதல் (D9 & பயோடேட்டா)'),
      desc: tr('Marriage readiness & timing windows, Love vs. Arranged analysis, spouse nature & direction insights, dosha remedies & 1-click printable Marriage Biodata sheet.', 'திருமண காலம், காதல் vs ஏற்பாட்டுத் திருமணம், வாழ்க்கைத் துணை இயல்பு, தோஷ பரிகாரம் & 1-கிளிக் A4 திருமண பயோடேட்டா.'),
      color: 'from-pink-600 to-rose-700',
    },
    {
      icon: Home,
      category: 'vastu',
      tag: tr('Vastu 2D/3D', 'வாஸ்து 2D/3D'),
      title: tr('Vastu Shastram (2D CAD, 3D & House Construction Yogam)', 'வாஸ்து சாஸ்திரம் (2D/3D & வீடு கட்டும் யோகம்)'),
      desc: tr('Interactive multi-floor 2D CAD floor-plan designer, 3D walkthrough viewer, 16-zone audit, MEP BOQ, Horoscope House Construction Yogam (4H/D4), 12 Tamil Construction Months & real astronomical Bhoomi Puja / Griha Pravesam dates.', 'பல-தள 2D CAD வரைபடம், 3D பார்வை, 16-மண்டல வாஸ்து ஆய்வு, ஜாதக வீடு கட்டும் யோகம் (4H/D4), 12 தமிழ் கட்டுமான மாதங்கள் & பூமி பூஜை/கிரகப்பிரவேச முகூர்த்தம்.'),
      color: 'from-amber-600 to-rose-700',
    },
    {
      icon: Ruler,
      category: 'vastu',
      tag: tr('Mana Adi', 'மனையடி'),
      title: tr('Mana Adi Shastram (Aayadi Calculator)', 'மனையடி சாஸ்திரம் (ஆயாதி கணிதம்)'),
      desc: tr('Classical Tamil Manaiyadi auspicious feet reference table (6–100+ ft), 6-fold Aayadi Porutham (Aayam, Vyayam, Yoni, Nakshatra, Varam, Amsa) & printable A4 sheet.', 'பாரம்பரிய தமிழ் மனையடி சுப அடி அட்டவணை, 6-வகை ஆயாதி பொருத்தக் கணிப்பு (ஆயம், வ்யயம், யோனி, நட்சத்திரம்) & A4 அச்சு.'),
      color: 'from-teal-600 to-emerald-700',
    },
    {
      icon: Calendar,
      category: 'panchangam',
      tag: tr('Muhurtham', 'முகூர்த்தம்'),
      title: tr('Sarvamuhurtha & Pushkara', 'சர்வமுகூர்த்தம் & புஷ்கர நவாம்சம்'),
      desc: tr('Authentic Suddha Thirukanitha rules for Marriage, Shanthi, Grihapravesam, Kumbabhishekam, Kaathu Kuthu, Vehicle, Debt Clearing & C-Section.', 'திருமணம், சாந்தி, கிருகப்பிரவேசம், கும்பாபிஷேகம், காது குத்து, வாகனம், கடன் தீர்க்க & சுப பிரசவ முகூர்த்தம்.'),
      color: 'from-indigo-500 to-violet-600',
    },
    {
      icon: Clock,
      category: 'astrology',
      tag: tr('Horary', 'பிரசன்னம்'),
      title: tr('Prasannam (Horary / Jamakol)', 'பிரசன்னம் (ஜாமக்கோள்)'),
      desc: tr('Instant Horary & Jamakol Aarudam chart engine with Udayam, Kavippu & live planetary strengths for rapid consultation answers.', 'உதயம், ஆருடம், கவிப்பு ஆகியவற்றுடன் உடனடி ஜாமக்கோள் பிரசன்ன கட்ட கணிப்பு.'),
      color: 'from-purple-500 to-indigo-600',
    },
    {
      icon: Activity,
      category: 'astrology',
      tag: tr('Health', 'மருத்துவம்'),
      title: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'),
      desc: tr('Vata-Pitta-Kapha prakriti, 6th/8th/12th house health markers, vulnerable organ mapping, Dasha health alerts & traditional Vedic remedies.', 'வாத-பித்த-கப நிலை, 6-8-12 பாவ ஆரோக்கிய பகுப்பாய்வு, தசா கால எச்சரிக்கை & பாரம்பரிய பரிகாரங்கள்.'),
      color: 'from-emerald-500 to-teal-600',
    },
    {
      icon: Hash,
      category: 'numerology',
      tag: tr('Astro-Numerology', 'எண் கணிதம்'),
      title: tr('Astro-Numerology & Name Correction', 'ஜாதக எண் கணிதம் & பெயர் திருத்தம்'),
      desc: tr('Chaldean & Pythagorean name vibration linked with DOB & Horoscope (D1), Mobile & House Number analysis, Partner Match, 9-Year Personal Forecast & unified Baby Naming.', 'பிறந்த தேதி & ஜாதகத்துடன் இணைந்த சால்டியன்/பிதாகரஸ் பெயர் திருத்தம், மொபைல் & வீட்டு எண், கூட்டாளர் பொருத்தம் & 9-ஆண்டு பலன்.'),
      color: 'from-cyan-500 to-blue-600',
    },
    {
      icon: Baby,
      category: 'numerology',
      tag: tr('Naming', 'பெயர் சூட்டல்'),
      title: tr('Baby Naming (Nakshatra & Horoscope)', 'குழந்தை பெயர் சூட்டல் (நட்சத்திரம் & ஜாதகம்)'),
      desc: tr('Unified inside Numerology with strict DOB, birth time & Horoscope alignment — curated Tamil & Sanskrit names matched to Janma Nakshatra Pada & auspicious totals.', 'எண் கணிதத்துடன் இணைந்த குழந்தை பெயர் சூட்டல் — பிறந்த தேதி, நேரம், ஜாதகம் & நட்சத்திர பாத எழுத்துகளுக்கு ஏற்ற பெயர் பரிந்துரைகள்.'),
      color: 'from-pink-500 to-rose-500',
    },
    {
      icon: TrendingUp,
      category: 'panchangam',
      tag: tr('Transits', 'கோச்சாரம்'),
      title: tr('Gocharam (Planetary Transits)', 'கோச்சாரம் (கிரகப் பெயர்ச்சி)'),
      desc: tr('Live & monthly Suryodaya-to-Suryodaya planetary transits for Sun, Mars, Mercury, Jupiter, Venus & Saturn across all 12 Rasis.', 'சூரியன், செவ்வாய், புதன், குரு, சுக்கிரன் & சனி ஆகிய கிரகங்களின் தினசரி மற்றும் மாதாந்திர ராசிப் பெயர்ச்சி பலன்கள்.'),
      color: 'from-violet-500 to-purple-700',
    },
    {
      icon: Car,
      category: 'numerology',
      tag: tr('Vehicle', 'வாகனம்'),
      title: tr('Vehicle Number Numerology', 'வாகன எண் கணிதம்'),
      desc: tr('Analyze registration numbers using Chaldean & Pythagorean vibrations, compound totals, owner compatibility & lucky delivery dates.', 'வாகன பதிவு எண் அதிர்வு, கூட்டு எண், உரிமையாளர் பொருத்தம் மற்றும் புது வாகனம் வாங்க சுப நாள் கணிப்பு.'),
      color: 'from-teal-500 to-emerald-700',
    },
    {
      icon: Briefcase,
      category: 'numerology',
      tag: tr('Business', 'வணிகம்'),
      title: tr('Business Title Numerology', 'வணிகப் பெயர் எண் கணிதம்'),
      desc: tr('Optimize company, brand & shop names for prosperity, planetary ruler alignment, lucky starting Muhurthams & partner synergy.', 'நிறுவனம், கடை மற்றும் பிராண்ட் பெயர்களுக்கான அதிர்ஷ்ட எண் திருத்தம் மற்றும் தொழில் தொடக்க சுப முகூர்த்தம்.'),
      color: 'from-amber-500 to-red-600',
    },
    {
      icon: Star,
      category: 'panchangam',
      tag: tr('Suitability', 'பொருத்தம்'),
      title: tr('Tara Balam & Chandrabalam', 'தாரா பலம் & சந்திரபலம்'),
      desc: tr('Instant personal, Bride & Groom (Marriage), and Husband & Wife (Housewarming) Nakshatra & Rasi suitability checks on every date.', 'திருமணம் (ஆண்-பெண்), கிரகப்பிரவேசம் (கணவர்-மனைவி) மற்றும் அனைத்து முகூர்த்தங்களுக்கும் உடனடி தாரா-சந்திர பலம் சோதனை.'),
      color: 'from-yellow-500 to-amber-600',
    },
    {
      icon: Sparkles,
      category: 'panchangam',
      tag: tr('Sankalpam', 'சங்கல்பம்'),
      title: tr('Daily Puja Sankalpam', 'தினசரி பூஜை சங்கல்பம்'),
      desc: tr('Authentic Samvatsara, Ayana, Ritu, Masa, Paksha, Tithi, Vara, Nakshatra & Om Sri Ganeshaya Namah Ganesha Sloka in Tamil & English.', 'ஆண்டு, அயனம், ருது, மாதம், பக்ஷம், திதி, வாரம், நட்சத்திரம் மற்றும் விநாயகர் சுலோகத்துடன் தினசரி பூஜை சங்கல்பம்.'),
      color: 'from-orange-400 to-amber-600',
    },
    {
      icon: Layers,
      category: 'astrology',
      tag: tr('Strength', 'பலன்'),
      title: tr('Ashtakavarga & Bhava Analysis', 'அஷ்டகவர்க்கம் & பாவ பலன்கள்'),
      desc: tr('Sarvashtakavarga & Bhinnashtakavarga bindu charts, 12-house Bhava strengths, Shadbala insights & transit impact scoring.', 'சர்வாஷ்டகவர்க்கம், பின்னாஷ்டகவர்க்கம், 12 பாவ பலன்கள் மற்றும் கிரக பல கணிப்புகள்.'),
      color: 'from-amber-600 to-orange-800',
    },
    {
      icon: Award,
      category: 'panchangam',
      tag: tr('Timings', 'நேரம்'),
      title: tr('Panchapakshi & Hora Timings', 'பஞ்சபட்சி & ஹோரை நேரம்'),
      desc: tr('Hourly planetary Hora, Gowri Panchangam, Nalla Neram, Subha/Ashubha windows, Soolam, Nokku Naal & Amirtha/Marana Yoga alerts.', 'மணிநேர ஹோரை, கௌரி பஞ்சாங்கம், நல்ல நேரம், சூலம், நோக்கு நாள் மற்றும் அமிர்த/மரண யோக எச்சரிக்கை.'),
      color: 'from-indigo-400 to-blue-600',
    },
    {
      icon: Printer,
      category: 'platform',
      tag: tr('PDF Print', 'அச்சு'),
      title: tr('1-Page & Booklet A4 Print', '1-பக்க & புத்தக A4 அச்சு'),
      desc: tr('Custom astrologer studio letterhead, crisp 5mm equal-border 1-page horoscope, and left binding-margin multi-page booklet PDF export.', 'ஜோதிட நிலைய முகவரியுடன் 5mm சம விளிம்பு 1-பக்க ஜாதகம் & பைண்டிங் இடைவெளியுடன் புத்தக PDF அச்சு.'),
      color: 'from-slate-600 to-slate-800',
    },
    {
      icon: Video,
      category: 'platform',
      tag: tr('Video', 'வீடியோ'),
      title: tr('Consultations & Google Meet', 'ஆலோசனைகள் & Google Meet'),
      desc: tr('Appointment scheduling, astrologer availability management & direct in-portal Google Meet video consultations.', 'நேர முன்பதிவு மற்றும் தளத்திற்குள்ளேயே Google Meet வீடியோ ஆலோசனை வசதி.'),
      color: 'from-sky-500 to-blue-700',
    },
    {
      icon: Users,
      category: 'platform',
      tag: tr('CRM', 'வாடிக்கையாளர்'),
      title: tr('Client CRM & Referrals', 'வாடிக்கையாளர் வரலாறு & பரிந்துரை'),
      desc: tr('Separate Horoscope & Matchmaking client tabs, instant search, WhatsApp report sharing, payment receipts & referral code tracking.', 'ஜாதக & திருமண வாடிக்கையாளர்கள் தனித்தனி பிரிவு, WhatsApp பகிர்வு, ரசீது & பரிந்துரை கண்காணிப்பு.'),
      color: 'from-amber-600 to-yellow-600',
    },
    {
      icon: BookOpen,
      category: 'platform',
      tag: tr('Library', 'நூலகம்'),
      title: tr('AstroJit Library', 'அஸ்ட்ரோஜித் நூலகம்'),
      desc: tr('Sacred daily slokas, Navagraha stotrams, Vedic astrology reference manuals & spiritual wisdom curated in Tamil & English.', 'தினசரி சுலோகங்கள், நவக்கிரக தோத்திரங்கள் மற்றும் வேத ஜோதிட ஆதார நூல்கள்.'),
      color: 'from-stone-600 to-amber-800',
    },
    {
      icon: Sparkles,
      category: 'panchangam',
      tag: tr('Vastu & Agni', 'வாஸ்து'),
      title: tr('Agni Nakshatram & Vastu Naal', 'அக்னி நட்சத்திரம் & வாஸ்து நாள்'),
      desc: tr('Exact yearly Kathiri (Agni Nakshatram) dates, Kari Naal exclusions, and monthly Vastu Pooja auspicious dates & timings.', 'ஆண்டுதோறும் வரும் கத்திரி (அக்னி நட்சத்திர) நாட்கள், கரிநாள் எச்சரிக்கை மற்றும் மாதாந்திர வாஸ்து பூஜை நேரம்.'),
      color: 'from-red-500 to-orange-600',
    },
    {
      icon: BookOpen,
      category: 'panchangam',
      tag: tr('Slokas', 'சுலோகம்'),
      title: tr('Daily Slokas & Navagraha Stotrams', 'தினசரி சுலோகங்கள் & நவக்கிரக தோத்திரம்'),
      desc: tr('Sacred Ganesha, Shiva, Vishnu & Navagraha stotrams with Tamil & English meanings for daily prayer and spiritual harmony.', 'தினசரி வழிபாட்டிற்கான விநாயகர், சிவன், விஷ்ணு & நவக்கிரக தோத்திரங்கள் தமிழ் & ஆங்கில விளக்கத்துடன்.'),
      color: 'from-amber-500 to-yellow-600',
    },
    {
      icon: ShieldCheck,
      category: 'platform',
      tag: tr('Branding', 'முத்திரை'),
      title: tr('Astrologer Custom Studio Branding', 'ஜோதிட நிலைய தனிப்பயன் முத்திரை'),
      desc: tr('Personalize every horoscope printout with your studio name, address, phone, specialization & integrated Google Meet ID.', 'உங்கள் ஜோதிட நிலையத்தின் பெயர், முகவரி, தொலைபேசி எண் & Google Meet இணைப்பை அனைத்து அச்சுகளிலும் அமைக்கலாம்.'),
      color: 'from-indigo-500 to-blue-700',
    },
    {
      icon: HelpCircle,
      category: 'platform',
      tag: tr('Support', 'உதவி'),
      title: tr('Feedback & Priority Support Desk', 'கருத்து & உடனடி உதவி மையம்'),
      desc: tr('Dedicated in-portal support & feedback desk connecting astrologers, families, and vendor partners directly with Astrojit HQ.', 'ஜோதிடர்கள், வாடிக்கையாளர்கள் மற்றும் வணிகர்களுக்கான நேரடி உதவி மற்றும் கருத்துப் பதிவு மையம்.'),
      color: 'from-emerald-500 to-cyan-600',
    },
  ];

  const filteredModules = activeModuleCat === 'all'
    ? allModules
    : allModules.filter((m) => m.category === activeModuleCat);

  const roleCards = [
    {
      id: 'astrologer',
      icon: Compass,
      title: tr('For Professional Astrologers', 'ஜோதிட நிபுணர்களுக்கு'),
      accent: 'border-indigo-200/80 dark:border-indigo-400/30 bg-indigo-50/40 dark:bg-[#0B1534]/85',
      iconBg: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300',
      points: [
        tr('Custom Studio Letterhead & Logo on all A4 & Booklet reports', 'அனைத்து A4 & புத்தக அறிக்கைகளிலும் உங்கள் ஜோதிட நிலைய முத்திரை & லோகோ'),
        tr('D1–D60 Horoscopes, 14-Section Matchmaking & 5 Life Guidances', 'D1–D60 ஜாதகம், 14-பிரிவு திருமணப் பொருத்தம் & 5 வாழ்க்கை வழிகாட்டுதல்கள்'),
        tr('Interactive 2D/3D Vastu CAD, House Construction Yogam & Mana Adi', '2D/3D வாஸ்து வரைபடம், வீடு கட்டும் யோகம் & மனையடி சாஸ்திரம்'),
        tr('Client CRM, Referral Code growth & in-portal Google Meet sessions', 'வாடிக்கையாளர் CRM, பரிந்துரை குறியீடு & நேரடி Google Meet ஆலோசனை'),
      ],
      cta: tr('Sign In as Astrologer', 'ஜோதிடராக உள்நுழைக'),
    },
    {
      id: 'client',
      icon: User,
      title: tr('For Clients & Families', 'வாடிக்கையாளர்கள் & குடும்பங்களுக்கு'),
      accent: 'border-amber-200/80 dark:border-amber-500/30 bg-amber-50/40 dark:bg-[#0B1534]/85',
      iconBg: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300',
      points: [
        tr('Thirukanitha & Vakya Horoscopes (D1–D60) in 6 Indian Languages', '6 இந்திய மொழிகளில் திருக்கணித & வாக்கிய D1–D60 ஜாதகம்'),
        tr('14-Section Marriage Matchmaking, 5 Life Guidances & Medical Astrology', '14-பிரிவு திருமணப் பொருத்தம், 5 வழிகாட்டுதல்கள் & மருத்துவ ஜோதிடம்'),
        tr('Vastu 2D/3D Audit, House Construction Yogam, Mana Adi & Muhurtham', 'வாஸ்து 2D/3D ஆய்வு, வீடு கட்டும் யோகம், மனையடி & முகூர்த்தம்'),
        tr('Daily Panchangam, 12-Rasi Palan, Astro-Numerology & Baby Naming', 'தினசரி பஞ்சாங்கம், ராசி பலன், ஜாதக எண் கணிதம் & குழந்தை பெயர்'),
      ],
      cta: tr('Sign In as Client', 'வாடிக்கையாளராக உள்நுழைக'),
    },
    {
      id: 'vendor',
      icon: Store,
      title: tr('For Spiritual Vendor Partners', 'ஆன்மீக வணிகக் கூட்டாளர்களுக்கு'),
      accent: 'border-emerald-200/80 dark:border-emerald-500/30 bg-emerald-50/40 dark:bg-[#0B1534]/85',
      iconBg: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300',
      points: [
        tr('List Puja Samagri, Rudraksha, Yantras & certified gemstones', 'பூஜை பொருட்கள், ருத்ராட்சம், யந்திரம் & ரத்தினங்கள் விற்பனை'),
        tr('Direct visibility to astrologer-referred clients & families', 'ஜோதிடர் பரிந்துரைத்த வாடிக்கையாளர்களை நேரடியாக அடையுங்கள்'),
        tr('Dedicated inventory, order & fulfillment partner dashboard', 'சரக்கு, ஆர்டர் மற்றும் விநியோக மேலாண்மை டாஷ்போர்டு'),
        tr('Verified partner badge across the Astrojit ecosystem', 'அஸ்ட்ரோஜித் தளம் முழுவதும் அங்கீகரிக்கப்பட்ட வணிக முத்திரை'),
      ],
      cta: tr('Sign In as Vendor', 'வணிகராக உள்நுழைக'),
    },
  ];

  const trustPillars = [
    {
      icon: Award,
      title: tr('Thirukanitha & Vakya', 'திருக்கணிதம் & வாக்கியம்'),
      desc: tr('Dual sidereal ephemeris engines with Lahiri Ayanamsa precision', 'லஹிரி அயனாம்ச துல்லியத்துடன் இரு கணித முறைகள்'),
    },
    {
      icon: Clock,
      title: tr('Pushkara Navamsam', 'புஷ்கர நவாம்சம்'),
      desc: tr('Minute-level auspicious micro-windows clipped against Rahu/Yama', 'ராகு-எமகண்டம் விலக்கிய நுட்பமான சுப முகூர்த்த நேரங்கள்'),
    },
    {
      icon: Globe,
      title: tr('6 Indian Languages', '6 இந்திய மொழிகள்'),
      desc: tr('English, Tamil, Hindi, Kannada, Telugu & Bengali interface with bilingual TA/EN reports', 'ஆங்கிலம், தமிழ், இந்தி, கன்னடம், தெலுங்கு & வங்காளம் — முழு தமிழ் & ஆங்கில அறிக்கைகள்'),
    },
    {
      icon: Printer,
      title: tr('Print-Ready A4 Reports', 'அச்சுக்கு தயாரான A4 PDF'),
      desc: tr('5mm equal-border 1-Page & left binding-margin booklet layouts', '5mm சம விளிம்பு 1-பக்க & பைண்டிங் இடைவெளி புத்தக அச்சு'),
    },
  ];

  const keyMetrics = [
    { value: 'All-in-One', label: tr('Complete Vedic Suite', 'முழுமையான வேத தொகுப்பு') },
    { value: '27 × 9', label: tr('Nakshatra & Navamsa Precision', 'நட்சத்திரம் & நவாம்ச துல்லியம்') },
    { value: '2', label: tr('Engines: Thirukanitha & Vakya', 'திருக்கணிதம் & வாக்கியம்') },
    { value: '100%', label: tr('Bilingual Tamil & English', 'முழு தமிழ் & ஆங்கிலம்') },
  ];

  const howItWorks = [
    {
      step: '01',
      icon: ShieldCheck,
      title: tr('Select Your Role & Sign In', 'உங்கள் பிரிவைத் தேர்ந்தெடுத்து உள்நுழைக'),
      desc: tr(
        'Choose Client, Astrologer, Vendor Partner, or Company (JIT) on the right panel. New users can register in under a minute with their mobile number.',
        'வலதுபுறத்தில் வாடிக்கையாளர், ஜோதிடர், வணிகர் அல்லது நிறுவனம் என்பதைத் தேர்ந்தெடுத்து உள்நுழையுங்கள். புதிய பயனர்கள் மொபைல் எண்ணுடன் உடனே பதிவு செய்யலாம்.'
      ),
    },
    {
      step: '02',
      icon: Layers,
      title: tr('Enter Birth Details or Pick a Module', 'பிறப்பு விவரம் அல்லது சேவையைத் தேர்வு செய்க'),
      desc: tr(
        'Access Daily Panchangam, 12-Rasi Palan, D1–D60 Horoscope, 14-Section Matchmaking, 5 Life Guidances (Career, Business, Finance, Education, Marriage), Vastu 2D/3D & Construction Yogam, Mana Adi, Medical Astrology, Prasannam & Astro-Numerology instantly.',
        'தினசரி பஞ்சாங்கம், ராசி பலன், D1–D60 ஜாதகம், 14-பிரிவு திருமணப் பொருத்தம், 5 வாழ்க்கை வழிகாட்டுதல்கள், வாஸ்து 2D/3D & வீடு கட்டும் யோகம், மனையடி, மருத்துவ ஜோதிடம், பிரசன்னம் & எண் கணிதம் ஆகியவற்றை உடனே பயன்படுத்துங்கள்.'
      ),
    },
    {
      step: '03',
      icon: FileText,
      title: tr('Print A4 Reports or Consult Live', 'A4 அறிக்கை அச்சிடுக அல்லது நேரடி ஆலோசனை'),
      desc: tr(
        'Download clean 1-Page or Booklet PDFs with custom astrologer branding, share via WhatsApp, or join an in-portal Google Meet video consultation.',
        'உங்கள் பெயருடன் 1-பக்க அல்லது புத்தக PDF அச்சிடுங்கள், WhatsApp-ல் பகிருங்கள் அல்லது Google Meet வீடியோ ஆலோசனையில் இணையுங்கள்.'
      ),
    },
  ];

  const faqs = [
    {
      q: tr('Does Astrojit support both Thirukanitha and Vakya Panchangam?', 'அஸ்ட்ரோஜித் திருக்கணிதம் மற்றும் வாக்கியம் இரண்டையும் ஆதரிக்குமா?'),
      a: tr(
        'Yes. Astrojit uses a high-precision sidereal ephemeris engine with Lahiri (Chitrapaksha) Ayanamsa for Suddha Thirukanitha, alongside Vakya reckoning support across Daily Panchangam, Horoscope, and Muhurtham sheets.',
        'ஆம். சுத்த திருக்கணிதத்திற்கான லஹிரி அயனாம்சம் மற்றும் வாக்கிய கணித முறை ஆகிய இரண்டையும் தினசரி பஞ்சாங்கம், ஜாதகம் மற்றும் முகூர்த்த அட்டவணைகளில் பயன்படுத்தலாம்.'
      ),
    },
    {
      q: tr('Can astrologers print horoscopes with their own studio name and letterhead?', 'ஜோதிடர்கள் தங்கள் ஜோதிட நிலைய பெயருடன் ஜாதகம் அச்சிட முடியுமா?'),
      a: tr(
        'Yes. Astrologers can configure their custom 1-Page & Booklet Header details (studio name, address, phone, specialization) inside their Profile, and print A4 reports with equal 5mm borders or left binding margins.',
        'ஆம். ஜோதிடர்கள் தங்கள் சுயவிவரத்தில் நிலையப் பெயர், முகவரி, தொலைபேசி எண் ஆகியவற்றை அமைத்து, 5mm சம விளிம்பு 1-பக்க அல்லது பைண்டிங் இடைவெளி புத்தக ஜாதகங்களை அச்சிடலாம்.'
      ),
    },
    {
      q: tr('How is Marriage Matchmaking calculated?', 'திருமணப் பொருத்தம் எவ்வாறு கணக்கிடப்படுகிறது?'),
      a: tr(
        'Astrojit runs a comprehensive 14-section compatibility audit covering classical Tamil 10 Porutham (Rajju Aroha/Avaroha, Mahendra, Stree Deergha, Vedhai), 36-Guna Ashtakoota, Chevvai & Rahu–Ketu Dosha, Puthrasthanam (5H), Paksha, Mars–Venus, Shashtashtagam (6/8), Chandran, Guru Balam, Dasa Sandhi, Paavasamyam, and Vainasigam (88th Pada) with a printable 14-section A4 report.',
        'தமிழ் 10 பொருத்தம், 36 குண அஷ்டகூடம், செவ்வாய் & ராகு–கேது தோஷம், புத்திரஸ்தானம் (5H), பக்ஷம், செவ்வாய்–சுக்கிரன், ஷஷ்டாஷ்டகம் (6/8), சந்திரன், குரு பலம், தசா சந்தி, பாவசாம்யம் மற்றும் வைநாசிகம் (88-ம் பாதம்) ஆகிய 14 பிரிவுகளும் துல்லியமாக கணக்கிடப்பட்டு A4 அச்சில் வழங்கப்படுகின்றன.'
      ),
    },
    {
      q: tr('How do Google Meet video consultations work inside Astrojit?', 'Google Meet வீடியோ ஆலோசனை எவ்வாறு செயல்படுகிறது?'),
      a: tr(
        'Astrologers save their Google Meet Link or Meeting ID once in their Profile. Clients and astrologers can then launch and manage scheduled video consultations seamlessly directly from the Consultation & Appointments module.',
        'ஜோதிடர்கள் தங்கள் Google Meet இணைப்பு அல்லது ID-ஐ சுயவிவரத்தில் ஒருமுறை சேமித்தால் போதும்; ஆலோசனைப் பிரிவிலிருந்து நேரடியாக வீடியோ ஆலோசனையை நடத்தலாம்.'
      ),
    },
    {
      q: tr('Which languages does Astrojit support?', 'அஸ்ட்ரோஜித் எந்தெந்த மொழிகளில் கிடைக்கும்?'),
      a: tr(
        'Astrojit supports 6 Indian languages — English, Tamil, Hindi, Kannada, Telugu, and Bengali — right from the top language switcher, with full bilingual Tamil & English support across charts, Panchangam Sankalpam, 5 Life Guidances, Vastu, and A4 PDF printouts.',
        'அஸ்ட்ரோஜித் ஆங்கிலம், தமிழ், இந்தி, கன்னடம், தெலுங்கு & வங்காளம் ஆகிய 6 மொழிகளை ஆதரிக்கிறது. அனைத்து கட்டங்கள், பஞ்சாங்கம், 5 வழிகாட்டுதல்கள், வாஸ்து & A4 PDF அச்சுகள் தமிழ் & ஆங்கிலத்தில் முழுமையாகக் கிடைக்கும்.'
      ),
    },
  ];

  const activeRoleCtx = roleContext[selectedRole] || roleContext.astrologer;

  return (
    <MotionConfig reducedMotion={isMobileLite ? 'always' : 'user'}>
    <div ref={pageRef} className="w-full relative z-10">
      {/* Festival Greeting Banner on Login / Home Screen */}
      <div className="mb-3 sm:mb-4">
        <FestivalGreetingBanner audience="login" compact={true} />
      </div>

      {/* ===================================================================== */}
      {/* 1. FULL-SCREEN SPLIT HERO: LEFT = ASTROJIT WEBSITE | RIGHT = LOGIN    */}
      {/* ===================================================================== */}
      <section className="min-h-[calc(100vh-88px)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center py-2 sm:py-4 lg:py-6">
        {/* LEFT COLUMN: Astrojit Brand Story, Role Highlights & Core Features (order-2 on mobile so Login is immediate) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 order-2 lg:order-1 space-y-5 sm:space-y-6"
        >
          {/* Sacred Heritage Pill */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-amber-950/55 border border-amber-400/50 dark:border-amber-700/50 text-amber-900 dark:text-amber-300 text-[11px] sm:text-xs font-bold shadow-xs backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              {tr(
                'Suddha Thirukanitha & Vakya Vedic Engine • 6 Indian Languages',
                'சுத்த திருக்கணித & வாக்கிய வேத ஜோதிட தளம் • 6 இந்திய மொழிகள்'
              )}
            </span>
          </div>

          {/* Hero Headline & Subtitle */}
          <div className="space-y-2.5">
            <h1 className="text-2xl sm:text-4xl xl:text-[2.65rem] font-black tracking-tight text-slate-900 dark:text-stone-50 leading-[1.14]">
              {tr('Ancient Vedic Wisdom,', 'பழமையான வேத ஜோதிட ஞானம்,')}{' '}
              <span className="bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 dark:from-amber-400 dark:via-orange-400 dark:to-yellow-300 bg-clip-text text-transparent">
                {tr('Engineered for Precision.', 'நவீன துல்லியத்துடன்.')}
              </span>
            </h1>
            <p className="text-xs sm:text-sm md:text-[15px] text-slate-600 dark:text-stone-300 leading-relaxed max-w-2xl">
              {tr(
                'Astrojit is an all-in-one Vedic Astrology, Panchangam, Marriage Matchmaking & Spiritual Consultation platform built for traditional astrologers, families, and devotees.',
                'அஸ்ட்ரோஜித் என்பது ஜோதிடர்கள், குடும்பங்கள் மற்றும் பக்தர்களுக்கான முழுமையான வேத ஜோதிடம், பஞ்சாங்கம், திருமணப் பொருத்தம் மற்றும் ஆன்மீக ஆலோசனைத் தளமாகும்.'
              )}
            </p>
          </div>

          {/* Dynamic Role-Aware Highlight Banner with Framer Motion Cross-Fade */}
          <div className="bg-white/82 dark:bg-[#0B1534]/85 backdrop-blur-xl border border-amber-900/12 dark:border-amber-500/25 rounded-2xl p-3.5 sm:p-4 shadow-sm overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedRole}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="flex items-start gap-3"
              >
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shrink-0 shadow-xs mt-0.5">
                  {selectedRole === 'client' && <User className="w-4 h-4" />}
                  {selectedRole === 'astrologer' && <Compass className="w-4 h-4" />}
                  {selectedRole === 'vendor' && <Store className="w-4 h-4" />}
                  {selectedRole === 'company' && <Shield className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-300">
                      {activeRoleCtx.badge}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-stone-300 mt-1 leading-relaxed">
                    {activeRoleCtx.summary}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* 6 Core Feature Cards (Compact 2x3 Grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
            {heroHighlights.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={idx}
                  whileHover={{ y: -3, scale: 1.01 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  className="bg-white/80 dark:bg-[#0B1534]/80 backdrop-blur-xl border border-amber-900/10 dark:border-slate-700/50 rounded-xl p-3 hover:border-amber-400/70 dark:hover:border-amber-600/50 hover:shadow-md transition-colors group"
                >
                  <div className="flex items-start gap-2.5">
                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${item.accent}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-extrabold text-slate-900 dark:text-stone-100 leading-snug group-hover:text-amber-800 dark:group-hover:text-amber-300 transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Action Row & Trust Strip */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={scrollToFeatures}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-600 hover:bg-slate-800 dark:hover:bg-amber-500 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
            >
              <span>{tr('Explore All Features', 'அனைத்து அம்சங்களையும் காண்க')}</span>
              <ChevronDown className="w-4 h-4" />
            </motion.button>

            {onOpenMatrimony && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={onOpenMatrimony}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50/90 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 text-xs font-bold transition-colors cursor-pointer backdrop-blur-sm"
              >
                <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                <span>{tr('AstroJit Matrimony', 'அஸ்ட்ரோஜித் திருமண மையம்')}</span>
              </motion.button>
            )}

            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 dark:text-stone-400 ml-auto hidden sm:flex">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {tr('Instant PDF Print', 'உடனடி PDF அச்சு')}
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                {tr('Verified Astrologers', 'அங்கீகரிக்கப்பட்ட ஜோதிடர்கள்')}
              </span>
            </div>
          </div>
        </motion.div>

        {/* RIGHT COLUMN: Elevated Login / Password Recovery Card (order-1 on mobile, right-side on desktop) */}
        <motion.div
          id="astrojit-login-panel"
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5 order-1 lg:order-2 flex justify-center lg:justify-end"
        >
          <div className="max-w-md w-full space-y-2.5 sm:space-y-3">
            {/* Brand Header with 3D Celestial Aura */}
            <div className="text-center space-y-1 flex flex-col items-center">
              <div className="relative group transition-all duration-300 hover:scale-[1.02]">
                {!isMobileLite && (
                  <div className="absolute -inset-3 bg-gradient-to-r from-amber-500/15 via-yellow-500/20 to-amber-600/15 rounded-full blur-xl opacity-80 group-hover:opacity-100 transition duration-700 pointer-events-none" />
                )}
                <Logo size="sm" showTagline={false} className="relative z-10 drop-shadow-md" />
              </div>
              <h2 className="text-xs sm:text-sm font-bold tracking-tight text-slate-800 dark:text-stone-100 drop-shadow-xs">
                {tr('Vedic Astrology & Spiritual Platform', 'வேத ஜோதிடம் & ஆன்மீக தளம்', 'वैदिक ज्योतिष एवं आध्यात्मिक मंच')}
              </h2>
            </div>

            {/* VIEW MODE 1: STANDARD LOGIN */}
            {viewMode === 'login' && (
              <>
                {/* Role Selection Tabs */}
                <div className="grid grid-cols-2 gap-1.5 bg-slate-100/90 dark:bg-[#0B1534]/90 backdrop-blur-sm p-1 rounded-xl border border-slate-200/80 dark:border-indigo-400/20 shadow-xs">
                  {roles.map((r) => {
                    const Icon = r.icon;
                    const isSelected = selectedRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => {
                          setSelectedRole(r.id);
                          setError('');
                          setWrongRoleTarget(null);
                        }}
                        className={`flex items-center justify-center gap-1.5 p-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-white dark:bg-[#16244F] text-slate-900 dark:text-stone-100 shadow-xs border border-slate-300/80 dark:border-indigo-400/30'
                            : 'text-slate-600 dark:text-stone-400 hover:text-slate-900 dark:hover:text-stone-100 hover:bg-white/60 dark:hover:bg-[#16244F]/60'
                        }`}
                      >
                        <Icon className={`w-3.5 h-3.5 ${isSelected ? r.color : 'text-slate-400'}`} />
                        <span className="truncate">{r.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Login Box with Glassmorphism & Depth */}
                <div className="bg-white/95 dark:bg-[#0B1534]/95 backdrop-blur-md border border-amber-900/15 dark:border-indigo-400/25 rounded-2xl p-4 sm:p-5 shadow-xl relative overflow-hidden transition-all">
                  <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100 dark:border-stone-800">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-stone-100 flex items-center gap-1.5">
                      <span>{tr('Sign in as', 'உள்நுழைக:')}</span>
                      <span className="text-amber-700 dark:text-amber-400 font-extrabold">
                        {(roles.find((r) => r.id === selectedRole)?.label) || selectedRole}
                      </span>
                    </h3>
                  </div>

                  {error && (
                    <div className={`mb-3 border text-xs p-2.5 rounded-xl font-medium flex flex-col gap-2 ${
                      wrongRoleTarget
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200'
                        : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                    }`}>
                      <div className="flex items-start gap-2">
                        <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${wrongRoleTarget ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`} />
                        <span className="text-[11px] leading-relaxed">{error}</span>
                      </div>
                      {wrongRoleTarget && roles.some((r) => r.id === wrongRoleTarget) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedRole(wrongRoleTarget);
                            setError('');
                            setWrongRoleTarget(null);
                          }}
                          className="self-start ml-6 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold transition-colors cursor-pointer shadow-2xs"
                        >
                          <span>
                            {tr('Switch to', 'மாறுக:')} {roles.find((r) => r.id === wrongRoleTarget)?.label} {tr('Login', 'உள்நுழைவு')}
                          </span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-3 text-xs">
                    <div>
                      <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1 text-[11px]">
                        {selectedRole === 'company'
                          ? tr('Admin Username / Mobile *', 'அட்மின் பயனர்பெயர் / மொபைல் *')
                          : tr('Mobile Number (Username) *', 'மொபைல் எண் (பயனர்பெயர்) *')}
                      </label>
                      {selectedRole === 'company' ? (
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                          <input
                            type="text"
                            required
                            value={mobile}
                            onChange={(e) => setMobile(e.target.value)}
                            placeholder={tr('Enter admin username or mobile', 'அட்மின் பயனர்பெயர் அல்லது மொபைல்')}
                            className="w-full bg-slate-50 dark:bg-[#071029] border border-slate-300 dark:border-indigo-400/25 rounded-xl pl-9 pr-3 py-2 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium text-xs"
                          />
                        </div>
                      ) : (
                        <div className="flex rounded-xl overflow-hidden border border-slate-300 dark:border-indigo-400/25 focus-within:ring-2 focus-within:ring-amber-500 focus-within:border-amber-500 bg-slate-50 dark:bg-[#071029] transition-all">
                          <span className="inline-flex items-center px-2.5 bg-amber-500/10 text-amber-900 dark:text-amber-300 font-bold border-r border-slate-300 dark:border-indigo-400/25 select-none text-[11px] tracking-wider">
                            +91
                          </span>
                          <input
                            type="tel"
                            required
                            maxLength={14}
                            value={mobile}
                            onChange={(e) => setMobile(clean10DigitMobile(e.target.value))}
                            onPaste={(e) => {
                              e.preventDefault();
                              setMobile(clean10DigitMobile(e.clipboardData.getData('text')));
                            }}
                            placeholder="----------"
                            className="w-full bg-transparent px-3 py-2 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden font-mono text-xs tracking-wider font-bold"
                          />
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-slate-700 dark:text-stone-300 font-bold text-[11px]">
                          {tr('Password *', 'கடவுச்சொல் *')}
                        </label>
                        <button
                          type="button"
                          onClick={handleOpenForgot}
                          className="text-[10px] font-bold text-amber-700 dark:text-amber-400 hover:text-amber-900 dark:hover:text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <KeyRound className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400" />
                          <span>{tr('Forgot Password?', 'கடவுச்சொல் மறந்துவிட்டதா?', 'पासवर्ड भूल गए?')}</span>
                        </button>
                      </div>

                      <div className="relative">
                        <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={tr('Enter password', 'கடவுச்சொல்லை உள்ளிடவும்')}
                          className="w-full bg-slate-50 dark:bg-[#071029] border border-slate-300 dark:border-indigo-400/25 rounded-xl pl-9 pr-10 py-2 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-stone-200 cursor-pointer"
                          title={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full bg-gradient-to-r from-amber-600 via-amber-500 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black py-2.5 rounded-xl transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer text-xs sm:text-sm mt-1"
                    >
                      {isLoading ? <Sparkles className="w-3.5 h-3.5 animate-spin" /> : null}
                      <span>{tr('Sign In to Astrojit', 'அஸ்ட்ரோஜித்தில் உள்நுழைக')}</span>
                    </button>
                  </form>

                  {selectedRole !== 'company' && (
                    <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-stone-800 text-center text-[11px] text-slate-500 dark:text-slate-300">
                      {tr("Don't have an account yet?", 'இன்னும் கணக்கு இல்லையா?')}{' '}
                      <button
                        type="button"
                        onClick={() => onSwitchToRegister(selectedRole)}
                        className="text-amber-700 dark:text-amber-400 hover:underline font-bold cursor-pointer inline-flex items-center gap-0.5"
                      >
                        <span>
                          {tr('Register as', 'பதிவு செய்க:')} {(roles.find((r) => r.id === selectedRole)?.label) || selectedRole}
                        </span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* VIEW MODE 2: FORGOT PASSWORD RECOVERY WORKFLOW */}
            {viewMode === 'forgot' && (
              <div className="bg-white dark:bg-[#0B1534] border-2 border-amber-500/30 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-stone-800">
                  <div className="flex items-center gap-2">
                    <span className="p-2 bg-amber-100 dark:bg-amber-900/40 text-amber-800 dark:text-amber-300 rounded-xl">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-stone-100">
                        {tr('Password Recovery', 'கடவுச்சொல் மீட்டெடுப்பு', 'पासवर्ड पुनर्प्राप्ति')}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-300">
                        {tr('Reset your account password securely', 'உங்கள் கணக்கின் கடவுச்சொல்லை பாதுகாப்பாக மீட்டமைக்கவும்')}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleBackToLogin}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 text-xs font-bold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{tr('Back', 'பின்செல்')}</span>
                  </button>
                </div>

                {forgotError && (
                  <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-400 text-xs p-3 rounded-xl font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{forgotError}</span>
                  </div>
                )}

                {forgotSuccess && forgotStep !== 3 && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/50 text-emerald-800 dark:text-emerald-300 text-xs p-3 rounded-xl font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{forgotSuccess}</span>
                  </div>
                )}

                {forgotStep === 1 && (
                  <form onSubmit={handleVerifyMobile} className="space-y-4 text-xs">
                    <div>
                      <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                        {tr('Select Account Role', 'கணக்கு வகையைத் தேர்வு செய்க')}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {roles.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setForgotRole(r.id)}
                            className={`p-2 rounded-xl font-bold text-xs border transition-all cursor-pointer flex items-center gap-1.5 justify-center ${
                              forgotRole === r.id
                                ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-400 shadow-2xs'
                                : 'bg-slate-50 dark:bg-stone-900/70 text-slate-600 dark:text-stone-400 border-slate-200 dark:border-stone-700 hover:bg-slate-100 dark:hover:bg-stone-800'
                            }`}
                          >
                            <r.icon className="w-3.5 h-3.5" />
                            <span className="truncate">{r.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                        {forgotRole === 'company'
                          ? tr('Company Username *', 'நிறுவன பயனர்பெயர் *')
                          : tr('Registered Mobile Number *', 'பதிவு செய்யப்பட்ட மொபைல் எண் *')}
                      </label>
                      {forgotRole === 'company' ? (
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                          <input
                            type="text"
                            required
                            value={forgotMobile}
                            onChange={(e) => setForgotMobile(e.target.value)}
                            placeholder={tr('Enter admin username or mobile', 'அட்மின் பயனர்பெயர் அல்லது மொபைல்')}
                            className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl pl-9 pr-3 py-2.5 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium"
                          />
                        </div>
                      ) : (
                        <div className="flex rounded-xl overflow-hidden border border-slate-300 dark:border-stone-600 focus-within:ring-2 focus-within:ring-amber-500 focus-within:border-amber-500 bg-slate-50 dark:bg-stone-900/70 transition-all">
                          <span className="inline-flex items-center px-3 bg-amber-500/10 text-amber-900 font-bold border-r border-slate-300 dark:border-stone-600 select-none text-xs tracking-wider">
                            +91
                          </span>
                          <input
                            type="tel"
                            required
                            maxLength={14}
                            value={forgotMobile}
                            onChange={(e) => setForgotMobile(clean10DigitMobile(e.target.value))}
                            onPaste={(e) => {
                              e.preventDefault();
                              setForgotMobile(clean10DigitMobile(e.clipboardData.getData('text')));
                            }}
                            placeholder="----------"
                            className="w-full bg-transparent px-3 py-2.5 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden font-mono text-sm tracking-wider font-bold"
                          />
                        </div>
                      )}
                      <p className="text-[11px] text-slate-400 mt-1">
                        {tr('We will send a 4-digit verification code to verify your identity.', 'உங்கள் அடையாளத்தை சரிபார்க்க 4 இலக்க ஓடிபி குறியீடு உருவாக்கப்படும்.')}
                      </p>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={forgotLoading}
                        className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black py-2.5 rounded-xl transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer text-xs"
                      >
                        {forgotLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                        <span>{tr('Verify Account & Generate OTP', 'கணக்கை சரிபார்த்து ஓடிபி பெறுக')}</span>
                      </button>
                    </div>
                  </form>
                )}

                {forgotStep === 2 && (
                  <form onSubmit={handleResetPassword} className="space-y-3.5 text-xs">
                    {verifiedUserInfo && (
                      <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 p-2.5 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <span className="text-[10px] text-amber-800 dark:text-amber-300 font-bold uppercase tracking-wider block">
                            {tr('Verified Account', 'சரிபார்க்கப்பட்ட கணக்கு')}
                          </span>
                          <strong className="text-slate-900 dark:text-stone-100 text-sm">{verifiedUserInfo.name}</strong>
                          <span className="text-slate-500 dark:text-stone-400 ml-1.5 font-mono">({verifiedUserInfo.maskedMobile})</span>
                        </div>
                        <span className="text-xs bg-amber-200/80 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 font-black px-2 py-0.5 rounded-full">
                          {forgotRole}
                        </span>
                      </div>
                    )}

                    {forgotDemoOtp && (
                      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                        <span className="text-amber-700 dark:text-amber-400 font-bold text-xs">Your OTP:</span>
                        <span className="font-mono font-black text-lg text-amber-900 dark:text-amber-300 tracking-widest">{forgotDemoOtp}</span>
                        <span className="text-[10px] text-amber-600 ml-auto">(valid 10 min)</span>
                      </div>
                    )}

                    <div>
                      <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                        {tr('Verification Code (OTP) *', 'சரிபார்ப்புக் குறியீடு (OTP) *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value)}
                        placeholder="Enter 4-digit verification code"
                        className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-mono font-bold tracking-widest text-center text-sm"
                      />
                    </div>

                    <div>
                      <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                        {tr('New Password (min 6 characters) *', 'புதிய கடவுச்சொல் (குறைந்தது 6 எழுத்துகள்) *')}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Enter new strong password"
                          className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl pl-9 pr-10 py-2.5 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                        >
                          {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-slate-700 dark:text-stone-300 font-bold block mb-1">
                        {tr('Confirm New Password *', 'புதிய கடவுச்சொல்லை உறுதிப்படுத்தவும் *')}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter new password"
                          className="w-full bg-slate-50 dark:bg-stone-900/70 border border-slate-300 dark:border-stone-600 rounded-xl pl-9 pr-3 py-2.5 text-slate-900 dark:text-stone-100 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-amber-500 font-medium"
                        />
                      </div>
                    </div>

                    <div className="pt-2 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setForgotStep(1)}
                        className="px-4 py-2.5 bg-slate-100 dark:bg-stone-800/80 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-stone-300 rounded-xl font-bold transition-all cursor-pointer text-xs"
                      >
                        {tr('Back', 'பின்செல்')}
                      </button>
                      <button
                        type="submit"
                        disabled={forgotLoading}
                        className="flex-1 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white font-black py-2.5 rounded-xl transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 cursor-pointer text-xs"
                      >
                        {forgotLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                        <span>{tr('Confirm & Reset Password', 'கடவுச்சொல்லை மாற்று')}</span>
                      </button>
                    </div>
                  </form>
                )}

                {forgotStep === 3 && (
                  <div className="text-center py-4 space-y-3.5">
                    <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-900/45 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
                      <CheckCircle2 className="w-7 h-7" />
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-slate-900 dark:text-stone-100">
                        {tr('Password Successfully Reset!', 'கடவுச்சொல் வெற்றிகரமாக மாற்றப்பட்டது!', 'पासवर्ड सफलतापूर्वक बदल गया!')}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-stone-400 mt-1 max-w-xs mx-auto">
                        {tr('Your new password is now active. You can immediately sign in with your updated credentials.', 'உங்கள் புதிய கடவுச்சொல் செயல்படுத்தப்பட்டுள்ளது. இப்போது நீங்கள் உள்நுழையலாம்.')}
                      </p>
                    </div>

                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={handleBackToLogin}
                        className="w-full bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black py-2.5 rounded-xl transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer text-xs"
                      >
                        <span>{tr('Sign In with New Password', 'புதிய கடவுச்சொல்லுடன் உள்நுழைக')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Terms & Privacy Policy Links */}
            <div className="pt-1 text-center text-[11px] text-slate-500 dark:text-stone-400 flex items-center justify-center gap-2">
              <button type="button" onClick={() => setLegalTab('terms')} className="hover:underline font-semibold text-amber-800 dark:text-amber-400 cursor-pointer">
                {tr('Terms & Conditions', 'விதிமுறைகள் & நிபந்தனைகள்')}
              </button>
              <span>•</span>
              <button type="button" onClick={() => setLegalTab('privacy')} className="hover:underline font-semibold text-amber-800 dark:text-amber-400 cursor-pointer">
                {tr('Privacy Policy', 'தனியுரிமைக் கொள்கை')}
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ===================================================================== */}
      {/* 2. BELOW THE FOLD: FULL-WIDTH ASTROJIT WEBSITE SECTIONS               */}
      {/* ===================================================================== */}
      <div id="astrojit-all-features" className="space-y-14 sm:space-y-16 pt-10 sm:pt-14 pb-12 border-t border-slate-200 dark:border-stone-800">
        {/* SECTION 0: ABOUT ASTROJIT & PLATFORM METRICS */}
        <section className="bg-white dark:bg-[#0B1534]/85 border border-slate-200/90 dark:border-stone-800 rounded-3xl p-6 sm:p-8 lg:p-10 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 px-3 py-1 rounded-full">
                {tr('About Astrojit (JIT)', 'அஸ்ட்ரோஜித் (JIT) பற்றி')}
              </span>
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50 tracking-tight">
                {tr('Traditional Vedic Astrology, Built for Today’s Astrologers & Families', 'பாரம்பரிய வேத ஜோதிடம் — இன்றைய ஜோதிடர்கள் மற்றும் குடும்பங்களுக்காக')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-400 leading-relaxed">
                {tr(
                  'Astrojit brings together authentic Suddha Thirukanitha and Vakya calculations, D1–D60 Shodashavarga charts, 14-section Marriage Matchmaking, 5 Life Guidances (Career, Business, Finance & Investment, Education, Marriage), interactive 2D/3D Vastu & House Construction Yogam, Mana Adi Shastram, and Sarvamuhurtha Panchangam under one clean roof across 6 Indian languages.',
                  'சுத்த திருக்கணிதம் & வாக்கிய கணிதங்கள், D1–D60 ஷோடசவர்க்கம், 14-பிரிவு திருமணப் பொருத்தம், 5 வாழ்க்கை வழிகாட்டுதல்கள் (தொழில், வியாபாரம், நிதி, கல்வி, திருமணம்), 2D/3D வாஸ்து & வீடு கட்டும் யோகம், மனையடி மற்றும் சர்வமுகூர்த்தம் அனைத்தையும் 6 மொழிகளில் ஒரே தளத்தில் வழங்குகிறது.'
                )}
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              {keyMetrics.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#FAF9F6] dark:bg-[#0F1D45] border border-slate-200/80 dark:border-stone-800 p-4 text-center"
                >
                  <div className="text-2xl sm:text-3xl font-black text-amber-700 dark:text-amber-400 tracking-tight">
                    {m.value}
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 dark:text-stone-400 mt-1">
                    {m.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SECTION 0B: HOW ASTROJIT WORKS (3 SIMPLE STEPS) */}
        <section className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 px-3 py-1 rounded-full">
              {tr('Simple Workflow', 'எளிய செயல்முறை')}
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
              {tr('How Astrojit Works in 3 Easy Steps', '3 எளிய படிகளில் அஸ்ட்ரோஜித்')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {howItWorks.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white dark:bg-[#0B1534]/85 border border-slate-200/90 dark:border-stone-800 rounded-2xl p-5 sm:p-6 shadow-xs relative"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/50 text-amber-700 dark:text-amber-400 flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </span>
                    <span className="text-2xl font-black text-slate-200 dark:text-indigo-300/40 select-none">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-stone-100 mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-stone-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION A: ALL 12 PLATFORM MODULES */}
        <section className="space-y-6">
          <div className="text-center max-w-3xl mx-auto space-y-2">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-100/70 dark:bg-amber-950/50 px-3 py-1 rounded-full">
              {tr('Complete Vedic Suite', 'முழுமையான வேத ஜோதிட தொகுப்பு')}
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
              {tr('Every Sacred Tool in One Unified Platform', 'அனைத்து ஜோதிட சேவைகளும் ஒரே தளத்தில்')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-400">
              {tr(
                'From Daily Panchangam, 12-Rasi Palan & D1–D60 Horoscopes to 5 Life Guidances, Interactive 2D/3D Vastu & House Construction Yogam, Mana Adi, Medical Astrology, and Astro-Numerology — crafted with classical rigor.',
                'தினசரி பஞ்சாங்கம், 12 ராசி பலன் & D1–D60 ஜாதகம் முதல் 5 வாழ்க்கை வழிகாட்டுதல்கள், 2D/3D வாஸ்து & வீடு கட்டும் யோகம், மனையடி, மருத்துவ ஜோதிடம் & ஜாதக எண் கணிதம் வரை அனைத்தும் துல்லியமாக வடிவமைக்கப்பட்டுள்ளன.'
              )}
            </p>
          </div>

          {/* Interactive Feature Category Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {moduleCategories.map((cat) => {
              const isActive = activeModuleCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveModuleCat(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-amber-600 text-white border-amber-600 shadow-sm shadow-amber-500/20'
                      : 'bg-white/85 dark:bg-[#0B1534]/85 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-indigo-400/25 hover:border-amber-400 dark:hover:border-amber-500/60'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredModules.map((mod, i) => {
              const Icon = mod.icon;
              return (
                <motion.div
                  key={mod.title}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: Math.min(i * 0.025, 0.25) }}
                  whileHover={{ y: -4 }}
                  className="gsap-module-card group relative overflow-hidden bg-white/90 dark:bg-[#0B1534]/90 backdrop-blur-xl border border-amber-900/10 dark:border-indigo-400/20 rounded-2xl p-4 sm:p-5 shadow-xs hover:shadow-xl hover:border-amber-400/70 dark:hover:border-amber-400/50 transition-all flex flex-col justify-between"
                >
                  <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${mod.color} opacity-75 group-hover:opacity-100 transition-opacity`} />
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3 pt-0.5">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${mod.color} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-50 dark:bg-indigo-950/70 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-indigo-400/25">
                        {mod.tag}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-stone-100 mb-1.5 group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-stone-400 leading-relaxed">
                      {mod.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* SECTION B: BUILT FOR EVERY ROLE */}
        <section className="gsap-roles-section space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-100/70 dark:bg-amber-950/50 px-3 py-1 rounded-full">
              {tr('Dedicated Portals', 'தனித்தனி தளங்கள்')}
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
              {tr('Tailored for Astrologers, Families & Partners', 'ஜோதிடர்கள், குடும்பங்கள் மற்றும் வணிகர்களுக்காக')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {roleCards.map((rc) => {
              const Icon = rc.icon;
              return (
                <div
                  key={rc.id}
                  className={`gsap-role-card rounded-2xl border p-5 sm:p-6 backdrop-blur-xl shadow-xs hover:shadow-lg hover:-translate-y-1 transition-all flex flex-col justify-between ${rc.accent}`}
                >
                  <div>
                    <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 ${rc.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-stone-100 mb-3">
                      {rc.title}
                    </h3>
                    <ul className="space-y-2 text-xs text-slate-700 dark:text-stone-300">
                      {rc.points.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToLogin(rc.id)}
                    className="mt-5 w-full py-2.5 px-4 rounded-xl bg-white dark:bg-stone-900 hover:bg-amber-600 hover:text-white dark:hover:bg-amber-600 text-slate-900 dark:text-stone-100 border border-slate-200 dark:border-stone-700 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <span>{rc.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION C: PRECISION & HERITAGE PILLARS */}
        <section className="gsap-trust-section bg-gradient-to-br from-white/85 via-amber-50/75 to-orange-50/65 dark:from-[#0B1534]/90 dark:via-[#0A1430]/90 dark:to-[#0E1A3F]/90 backdrop-blur-xl border border-amber-300/60 dark:border-amber-800/40 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {trustPillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div key={idx} className="gsap-trust-pillar flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white dark:bg-stone-900 border border-amber-200 dark:border-amber-800/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-2xs">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-stone-100">
                      {pillar.title}
                    </h4>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-stone-400 mt-0.5 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION C2: SUBSCRIPTION PLANS SHOWCASE */}
        {publicPlans.length > 0 && (
          <section id="plans-section" className="space-y-6">
            <div className="text-center space-y-2.5 max-w-2xl mx-auto">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 px-3 py-1 rounded-full">
                <CreditCard className="w-3.5 h-3.5" />
                <span>{tr('Subscription Plans', 'சந்தாத் திட்டங்கள்')}</span>
              </span>
              <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
                {tr('Flexible Plans for Astrologers & Clients', 'ஜோதிடர்கள் மற்றும் வாடிக்கையாளர்களுக்கான சந்தாத் திட்டங்கள்')}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-stone-400">
                {tr(
                  'Choose a plan tailored to your practice or personal horoscope needs. Upgrade anytime inside your portal.',
                  'உங்கள் ஜோதிட சேவை அல்லது தனிப்பட்ட ஜாதக தேவைகளுக்கு ஏற்ப சரியான திட்டத்தைத் தேர்வு செய்யுங்கள்.'
                )}
              </p>

              {/* Role Filter Tabs */}
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/80 dark:bg-[#0B1534]/85 border border-amber-200/70 dark:border-slate-700 shadow-2xs">
                {[
                  { id: 'all', en: 'All Plans', ta: 'அனைத்து திட்டங்கள்' },
                  { id: 'astrologer', en: 'Astrologer Plans', ta: 'ஜோதிடர் திட்டங்கள்' },
                  { id: 'client', en: 'Client Plans', ta: 'வாடிக்கையாளர் திட்டங்கள்' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setPlansRoleFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                      plansRoleFilter === tab.id
                        ? 'bg-gradient-to-r from-amber-600 to-amber-700 text-white shadow-xs'
                        : 'text-slate-600 dark:text-stone-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tr(tab.en, tab.ta)}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const filteredPublicPlans = publicPlans.filter(
                (p) => plansRoleFilter === 'all' || p.targetRole === plansRoleFilter
              );
              const gridClass =
                filteredPublicPlans.length === 1
                  ? 'grid grid-cols-1 max-w-md mx-auto gap-4 sm:gap-5'
                  : filteredPublicPlans.length === 2
                  ? 'grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-4 sm:gap-5'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5';
              return (
            <div className={gridClass}>
              {filteredPublicPlans.map((plan) => {
                  const isPromoOnlyPlan = Boolean(plan.promoCodeOnly || plan.billingCycle === 'promo_code');
                  const isPromoApplicable = Boolean(isPromoOnlyPlan || plan.promoCodeApplicable);
                  const hasDiscount = !isPromoOnlyPlan && Number(plan.originalPriceInr) > Number(plan.priceInr);
                  const savePct = hasDiscount
                    ? Math.round(((plan.originalPriceInr - plan.priceInr) / plan.originalPriceInr) * 100)
                    : 0;
                  const formatUntilDate = (iso) => {
                    if (!iso) return tr('until 31st Dec', 'டிசம்பர் 31 வரை');
                    const d = new Date(`${String(iso).slice(0, 10)}T00:00:00`);
                    if (Number.isNaN(d.getTime())) return tr('until 31st Dec', 'டிசம்பர் 31 வரை');
                    const day = d.getDate();
                    const ord = (day % 10 === 1 && day !== 11) ? 'st' : (day % 10 === 2 && day !== 12) ? 'nd' : (day % 10 === 3 && day !== 13) ? 'rd' : 'th';
                    const mon = d.toLocaleDateString('en-IN', { month: 'short' });
                    return lang === 'ta' ? `${mon} ${day} வரை` : `until ${day}${ord} ${mon}`;
                  };
                  const isFixedOrOneTime = (plan.validityMode === 'fixed_date' && plan.fixedExpiryDate) || plan.billingCycle === 'one_time';
                  const cycleText = isFixedOrOneTime
                    ? formatUntilDate(plan.fixedExpiryDate || '2026-12-31')
                    : isPromoOnlyPlan
                    ? tr('Promo Code Unlock', 'சலுகைக் குறியீடு')
                    : plan.billingCycle === 'yearly'
                    ? `/ ${tr('year', 'ஆண்டு')}`
                    : plan.billingCycle === 'quarterly'
                    ? `/ ${tr('quarter', 'காலாண்டு')}`
                    : `/ ${tr('month', 'மாதம்')}`;
                  const ent = plan.entitlements || {};
                  const scrLimit = Number(ent.horoscopeFeatureLimits?.screen || 0);
                  const maxH = Number(ent.maxHoroscopesPerMonth || 0);
                  const horoscopeLimit =
                    (scrLimit > 0 && maxH > 0 ? Math.min(scrLimit, maxH) : (scrLimit || maxH)) ||
                    Number(ent.printLimits?.horoscopeOnePage || 0) ||
                    Number(ent.printLimits?.horoscopeMultiPage || 0);
                  const matchLimit =
                    Number(ent.maxMatchesPerMonth || 0) ||
                    Number(ent.printLimits?.matchmaking || 0);

                  return (
                    <div
                      key={plan.id}
                      className="rounded-3xl bg-white/88 dark:bg-[#0B1534]/88 backdrop-blur-xl border border-amber-200/75 dark:border-slate-700/80 p-5 sm:p-6 flex flex-col justify-between shadow-sm hover:shadow-md hover:border-amber-400 dark:hover:border-amber-500/70 transition-all"
                    >
                      <div className="space-y-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 mb-1.5">
                              {plan.targetRole === 'astrologer'
                                ? tr('Astrologer', 'ஜோதிடர்')
                                : tr('Client', 'வாடிக்கையாளர்')}
                            </span>
                            <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-stone-50 flex items-center gap-1.5">
                              <Crown className="w-4 h-4 text-amber-600 shrink-0" />
                              <span>{lang === 'ta' && plan.nameTa ? plan.nameTa : plan.name}</span>
                            </h3>
                          </div>
                          {plan.badge && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700 shrink-0">
                              {plan.badge}
                            </span>
                          )}
                        </div>

                        <div className="flex items-baseline gap-2 pt-1 flex-wrap">
                          {isPromoOnlyPlan ? (
                            <span className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-300">
                              🎟️ {tr('Promo Code', 'சலுகைக் குறியீடு')}
                            </span>
                          ) : (
                            <span className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
                              {Number(plan.priceInr || 0) === 0
                                ? tr('FREE', 'இலவசம்')
                                : `₹${Number(plan.priceInr || 0).toLocaleString('en-IN')}`}
                            </span>
                          )}
                          <span className="text-xs text-slate-500 dark:text-stone-400 font-semibold">
                            {cycleText}
                          </span>
                          {hasDiscount && (
                            <>
                              <span className="text-xs text-slate-400 line-through">
                                ₹{Number(plan.originalPriceInr).toLocaleString('en-IN')}
                              </span>
                              <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
                                -{savePct}%
                              </span>
                            </>
                          )}
                        </div>

                        {isPromoOnlyPlan ? (
                          <div className="rounded-xl bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-300/80 dark:border-emerald-700/60 px-3 py-2 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                            🎟️ {tr('No payment required — Unlock this pack with a valid Promo Code!', 'கட்டணம் தேவையில்லை — சரியான சலுகைக் குறியீட்டைப் பயன்படுத்தி இத்திட்டத்தைத் திறக்கலாம்!')}
                          </div>
                        ) : isPromoApplicable ? (
                          <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80 dark:border-amber-700/60 px-3 py-2 text-[11px] font-bold text-amber-900 dark:text-amber-300">
                            🎟️ {tr('Promo Code Applicable on this pack', 'இத்திட்டத்தில் சலுகைக் குறியீடு (Promo Code) பொருந்தும்')}
                          </div>
                        ) : null}

                        <ul className="space-y-1.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-stone-300">
                          {(plan.features || []).slice(0, 6).map((feat, fIdx) => (
                            <li key={fIdx} className="flex items-start gap-2">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(() => {
                            const unitTag = plan.quotaPeriodMode === 'per_month' ? tr('/mo', '/மாதம்') : tr('/pack', '/தொகுப்பு');
                            return (
                              <>
                                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10.5px] font-bold text-slate-700 dark:text-stone-300">
                                  {horoscopeLimit > 0
                                    ? `${horoscopeLimit} ${tr('Horoscopes', 'ஜாதகங்கள்')}${unitTag}`
                                    : tr('Unlimited Horoscopes', 'வரம்பற்ற ஜாதகம்')}
                                </span>
                                <span className="px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10.5px] font-bold text-slate-700 dark:text-stone-300">
                                  {matchLimit > 0
                                    ? `${matchLimit} ${tr('Matches', 'பொருத்தங்கள்')}${unitTag}`
                                    : tr('Unlimited Matches', 'வரம்பற்ற பொருத்தம்')}
                                </span>
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => scrollToLogin(plan.targetRole === 'client' ? 'client' : 'astrologer')}
                        className="mt-5 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-black text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <span>{tr('Get Started / Sign In', 'தொடங்குங்கள் / உள்நுழையவும்')}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
            </div>
              );
            })()}
          </section>
        )}

        {/* SECTION C3: ASTROLOGER FEEDBACK ABOUT THE ASTROJIT PLATFORM (COMMENTS / VIDEO / AUDIO) */}
        <PublicAstrologerFeedbackSection />

        {/* SECTION D: FREQUENTLY ASKED QUESTIONS */}
        <section className="max-w-4xl mx-auto space-y-5">
          <div className="text-center space-y-2">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-widest text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-500/30 px-3 py-1 rounded-full">
              {tr('Frequently Asked Questions', 'அடிக்கடி கேட்கப்படும் கேள்விகள்')}
            </span>
            <h2 className="text-xl sm:text-3xl font-black text-slate-900 dark:text-stone-50">
              {tr('Everything You Need to Know', 'நீங்கள் அறிய வேண்டிய விவரங்கள்')}
            </h2>
          </div>

          <div className="space-y-2.5">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={idx}
                  className="bg-white dark:bg-[#0B1534]/85 border border-slate-200/90 dark:border-stone-800 rounded-2xl overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <span className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-stone-100">
                      <HelpCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{item.q}</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-amber-600' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 pt-0.5 text-xs text-slate-600 dark:text-stone-400 leading-relaxed border-t border-slate-100 dark:border-slate-700/40">
                          {item.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION E: STRUCTURED PROFESSIONAL 4-COLUMN FOOTER */}
        <footer className="bg-white/90 dark:bg-[#0B1534]/90 backdrop-blur-xl border border-slate-200/90 dark:border-indigo-400/25 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-7 text-xs">
            {/* Brand & Heritage */}
            <div className="lg:col-span-4 space-y-3">
              <Logo size="sm" showTagline={false} />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm">
                {tr(
                  'Astrojit — Authentic Vedic Astrology, Suddha Thirukanitha & Vakya Panchangam, Marriage Matchmaking, and Spiritual Consultation Platform.',
                  'அஸ்ட்ரோஜித் — சுத்த திருக்கணித & வாக்கிய பஞ்சாங்கம், வேத ஜோதிடம், திருமணப் பொருத்தம் மற்றும் ஆன்மீக ஆலோசனைத் தளம்.'
                )}
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/25 text-[10.5px] font-bold text-amber-800 dark:text-amber-300">
                  <Award className="w-3 h-3" />
                  {tr('Thirukanitha & Vakya', 'திருக்கணிதம் & வாக்கியம்')}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-indigo-950/60 border border-slate-200 dark:border-indigo-400/25 text-[10.5px] font-bold text-slate-700 dark:text-slate-300">
                  <Globe className="w-3 h-3" />
                  {tr('6 Indian Languages', '6 இந்திய மொழிகள்')}
                </span>
              </div>
            </div>

            {/* Platform Portals */}
            <div className="lg:col-span-2 space-y-2.5">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-stone-100">
                {tr('Portals', 'தளப் பிரிவுகள்')}
              </h4>
              <ul className="space-y-2 text-slate-600 dark:text-slate-300">
                <li><button type="button" onClick={() => scrollToLogin('astrologer')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Astrologer Portal', 'ஜோதிடர் தளம்')}</button></li>
                <li><button type="button" onClick={() => scrollToLogin('client')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Client / Family Portal', 'வாடிக்கையாளர் தளம்')}</button></li>
                <li><button type="button" onClick={() => scrollToLogin('vendor')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Vendor Partner Portal', 'வணிகக் கூட்டாளர் தளம்')}</button></li>
                <li><button type="button" onClick={() => scrollToLogin('company')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Company (JIT) Portal', 'நிறுவன நிர்வாக தளம்')}</button></li>
                {onOpenMatrimony && (
                  <li><button type="button" onClick={onOpenMatrimony} className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer font-bold text-rose-700 dark:text-rose-300 transition-colors">{tr('AstroJit Matrimony', 'அஸ்ட்ரோஜித் திருமண மையம்')}</button></li>
                )}
              </ul>
            </div>

            {/* Core Services */}
            <div className="lg:col-span-3 space-y-2.5">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-stone-100">
                {tr('Core Services', 'முக்கிய சேவைகள்')}
              </h4>
              <ul className="space-y-1.5 text-slate-600 dark:text-slate-300">
                <li><button type="button" onClick={() => { setActiveModuleCat('panchangam'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Daily Panchangam, Rasi Palan & Muhurtham', 'தினசரி பஞ்சாங்கம், ராசி பலன் & முகூர்த்தம்')}</button></li>
                <li><button type="button" onClick={() => { setActiveModuleCat('astrology'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Complete Vedic Horoscope (D1–D60)', 'முழுமையான வேத ஜாதகம் (D1–D60)')}</button></li>
                <li><button type="button" onClick={() => { setActiveModuleCat('astrology'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Marriage Matchmaking (14 Sections)', 'திருமணப் பொருத்தம் (14 பிரிவுகள்)')}</button></li>
                <li><button type="button" onClick={() => { setActiveModuleCat('guidances'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('5 Life Guidances (Career, Business, Finance, Edu, Marriage)', '5 வழிகாட்டுதல்கள் (தொழில், வியாபாரம், நிதி, கல்வி, திருமணம்)')}</button></li>
                <li><button type="button" onClick={() => { setActiveModuleCat('astrology'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Medical Astrology & Jamakol Prasannam', 'மருத்துவ ஜோதிடம் & ஜாமக்கோள் பிரசன்னம்')}</button></li>
                <li><button type="button" onClick={() => { setActiveModuleCat('vastu'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Vastu 2D/3D, Construction Yogam & Mana Adi', 'வாஸ்து 2D/3D, வீடு கட்டும் யோகம் & மனையடி')}</button></li>
                <li><button type="button" onClick={() => { setActiveModuleCat('numerology'); scrollToFeatures(); }} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer transition-colors">{tr('Astro-Numerology, Vehicle & Baby Naming', 'ஜாதக எண் கணிதம் & குழந்தை பெயர்')}</button></li>
              </ul>
            </div>

            {/* Support, Legal & Quick Access */}
            <div className="lg:col-span-3 space-y-3">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-stone-100">
                {tr('Support & Legal', 'ஆதரவு & விதிமுறைகள்')}
              </h4>
              <div className="space-y-1.5 text-[11.5px] text-slate-600 dark:text-slate-300">
                <p className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{tr('24×7 Digital Portal • India (IST)', '24×7 ஆன்லைன் தளம் • இந்தியா (IST)')}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Printer className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>{tr('Instant A4 Print & Google Meet Ready', 'உடனடி A4 அச்சு & Google Meet வசதி')}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <a href="https://astrojit.co.in" target="_blank" rel="noopener noreferrer" className="hover:text-amber-700 dark:hover:text-amber-400 font-semibold hover:underline">
                    astrojit.co.in ({tr('Customer Support', 'வாடிக்கையாளர் உதவி')})
                  </a>
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <a href="tel:+919566823219" className="hover:text-amber-700 dark:hover:text-amber-400 font-semibold hover:underline">
                    +91 95668 23219
                  </a>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-slate-600 dark:text-slate-300 pt-0.5">
                <button type="button" onClick={() => setLegalTab('terms')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer font-semibold underline-offset-2 hover:underline">
                  {tr('Terms & Conditions', 'விதிமுறைகள் & நிபந்தனைகள்')}
                </button>
                <span>•</span>
                <button type="button" onClick={() => setLegalTab('privacy')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer font-semibold underline-offset-2 hover:underline">
                  {tr('Privacy Policy', 'தனியுரிமைக் கொள்கை')}
                </button>
                <span>•</span>
                <button type="button" onClick={() => setLegalTab('refund')} className="hover:text-amber-700 dark:hover:text-amber-400 cursor-pointer font-semibold underline-offset-2 hover:underline">
                  {tr('Refund & Cancellation', 'பணம் திரும்ப & ரத்து கொள்கை')}
                </button>
              </div>
              <div className="pt-1 flex flex-wrap items-center gap-3">
                <a
                  href="https://www.jishnuinfotech.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 bg-white px-2.5 py-1.5 rounded-xl border border-slate-200 shadow-2xs hover:shadow-sm transition-shadow"
                  title="Jishnu Infotech — www.jishnuinfotech.com"
                >
                  <img
                    src="/images/jishnu-infotech-logo.webp"
                    alt="Jishnu Infotech"
                    className="h-7 w-auto object-contain"
                  />
                </a>
                <button
                  type="button"
                  onClick={() => scrollToLogin()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white font-bold text-xs shadow-sm transition-all cursor-pointer"
                >
                  <span>{tr('Back to Sign In', 'உள்நுழைவுக்குச் செல்')}</span>
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80 dark:border-indigo-400/20 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-300">
            <span>© {new Date().getFullYear()} Astrojit. {tr('All rights reserved.', 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.')}</span>
            <span className="inline-flex flex-wrap items-center justify-center gap-1.5 font-semibold text-slate-600 dark:text-slate-200">
              <span>{tr('Powered by', 'வழங்குபவர்')}</span>
              <a href="https://www.jishnuinfotech.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center bg-white px-2 py-0.5 rounded-md border border-slate-200/80 hover:shadow-2xs">
                <img src="/images/jishnu-infotech-logo.webp" alt="Jishnu Infotech" className="h-4 w-auto object-contain" />
              </a>
              <span>•</span>
              <a href="https://www.jishnuinfotech.com" target="_blank" rel="noopener noreferrer" className="text-amber-700 dark:text-amber-400 hover:underline font-bold">
                www.jishnuinfotech.com
              </a>
              <span>•</span>
              <a href="tel:+919566823219" className="hover:text-amber-700 dark:hover:text-amber-400 hover:underline">
                +91 95668 23219
              </a>
            </span>
            <span>{tr('Suddha Thirukanitha & Vakya • 6 Indian Languages', 'சுத்த திருக்கணிதம் & வாக்கியம் • 6 இந்திய மொழிகள்')}</span>
          </div>
        </footer>
      </div>

      {legalTab && <LegalPolicyModal initialTab={legalTab} roleScope={selectedRole} onClose={() => setLegalTab(null)} />}
    </div>
    </MotionConfig>
  );
}
