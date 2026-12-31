import React, { useState } from 'react';
import {
  Calendar, FileText, Heart, ShoppingBag, Clock, Shield, Users,
  Store, Compass, Settings, User, LogOut, ChevronLeft, ChevronRight,
  Sparkles, CheckCircle2, HeartHandshake, Search, Layers, X, Globe,
  ShieldCheck, Moon, Sun, ArrowRight, BookOpen, MessageSquare, MessageCircle, Activity, Megaphone, Baby, Hash, CreditCard, Stethoscope, Briefcase, Building2, GraduationCap, IndianRupee, Database, Lock, Tag, Home, Ruler, TrendingUp
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useLang } from '../i18n';
import Logo from './Logo';
import LegalPolicyModal from './LegalPolicyModal';
import { prefetchModule } from '../utils/modulePrefetch';

export default function Sidebar({
  isMobileOpen,
  onCloseMobile,
  isCollapsed,
  onToggleCollapse,
  activeModule,
  onSelectModule,
  onOpenProfile,
  onOpenSettings,
  onOpenMatrimony,
  currentView
}) {
  const { user, role, logout, hasModuleAccess } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { lang, t, tr } = useLang();
  const [legalTab, setLegalTab] = useState(null);

  // Define modules according to user role
  const getModules = () => {
    switch (role) {
      case 'company': {
        const isSuperAdmin = user?.adminLevel !== 'admin';
        const companyModules = [
          // Important Admin, Revenue, User & Operations Modules (Top)
          { id: 'overview', label: tr('System Overview', 'கணினி கண்ணோட்டம்'), icon: Shield, badge: isSuperAdmin ? 'Super' : 'Admin' },
          { id: 'revenue', label: tr('Revenue & Payouts', 'வருவாய் & பட்டுவாடா'), icon: IndianRupee, badge: 'Ledger' },
          { id: 'subscriptions', label: tr('Subscription Plans', 'சந்தாத் திட்டங்கள்'), icon: CreditCard, badge: 'Plans' },
          ...(isSuperAdmin ? [{ id: 'coupons', label: tr('Coupons & Referrals', 'கூப்பன் & பரிந்துரை'), icon: Tag, badge: 'Promo' }] : []),
          { id: 'clients', label: tr('All Clients', 'வாடிக்கையாளர்கள்'), icon: Users },
          { id: 'astrologers', label: tr('Astrologer Network', 'ஜோதிடர்கள்'), icon: Compass },
          { id: 'appointments', label: tr('All Appointments', 'அனைத்து முன்பதிவுகள்'), icon: Clock },
          { id: 'vendors', label: tr('Certified Vendors', 'வணிகர்கள்'), icon: Store },
          { id: 'products', label: tr('Marketplace Inventory', 'சந்தை இருப்பு'), icon: ShoppingBag },
          { id: 'orders', label: tr('Orders & Refunds', 'ஆர்டர்கள் & பணம் திரும்ப'), icon: ShoppingBag, badge: 'New' },
          { id: 'matrimony', label: tr('Matrimony Hub', 'திருமண மையம்'), icon: HeartHandshake, isMatrimonyTab: true },
          { id: 'broadcasts', label: tr('Broadcast Alerts', 'அறிவிப்புகள்'), icon: Megaphone, badge: 'Alert' },
          { id: 'festival_greetings', label: tr('Festival Greetings', 'பண்டிகை வாழ்த்துக்கள்'), icon: Sparkles, badge: 'Fest' },
          { id: 'astrologer_feedback', label: tr('Astrologer Feedback', 'ஜோதிடர் கருத்துக்கள்'), icon: Globe, badge: 'Web' },
          ...(isSuperAdmin ? [{ id: 'whatsapp_format', label: tr('WhatsApp Format', 'வாட்ஸ்அப் வடிவம்'), icon: MessageCircle, badge: 'Edit' }] : []),
          { id: 'ads', label: tr('Ad Manager', 'விளம்பர மேலாண்மை'), icon: Megaphone, badge: 'Ads' },
          { id: 'activity_logs', label: tr('Activity Logs', 'செயல்பாட்டுப் பதிவுகள்'), icon: Activity, badge: 'Audit' },
          { id: 'feedback', label: tr('User Feedback', 'பயனர் கருத்துக்கள்'), icon: MessageSquare, badge: 'Admin' },
          // Regular Astrology & Portal Modules (Bottom)
          { id: 'panchangam', label: tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்'), icon: Calendar, badge: 'Live' },
          { id: 'rasi-palan', label: tr('Daily Rasi Palan', 'தினசரி ராசி பலன்'), icon: Sparkles, badge: 'NEW' },
          { id: 'horoscope', label: tr('Horoscope', 'ஜாதகம்'), icon: Compass, badge: 'Drik' },
          { id: 'matchmaking', label: tr('Marriage Match Making', 'திருமணப் பொருத்தம்'), icon: HeartHandshake },
          { id: 'muhurtham', label: tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்'), icon: Sparkles },
          { id: 'prasannam', label: tr('Prasannam (Horary)', 'பிரசன்ன ஜாதகம்'), icon: Sparkles, badge: 'NEW' },
          { id: 'numerology', label: tr('Numerology', 'எண் கணிதம்'), icon: Hash, badge: 'NEW' },
          { id: 'medical', label: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'), icon: Stethoscope, badge: 'NEW' },
          { id: 'career', label: tr('Career Guidance', 'தொழில் வழிகாட்டுதல்'), icon: Briefcase, badge: 'NEW' },
          { id: 'business', label: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'), icon: Building2, badge: 'NEW' },
          { id: 'finance', label: tr('Finance & Investment', 'நிதி & முதலீடு'), icon: TrendingUp, badge: 'NEW' },
          { id: 'education', label: tr('Education Guidance', 'கல்வி வழிகாட்டுதல்'), icon: GraduationCap, badge: 'NEW' },
          { id: 'marriage-guidance', label: tr('Marriage Guidance', 'திருமண வழிகாட்டுதல்', 'ವಿವಾಹ ಮಾರ್ಗದರ್ಶನ'), icon: Heart, badge: 'NEW' },
          { id: 'vastu', label: tr('Vastu Shastram', 'வாஸ்து சாஸ்திரம்', 'ವಾಸ್ತು ಶಾಸ್ತ್ರ'), icon: Home, badge: 'NEW' },
          { id: 'manaiyadi', label: tr('Mana Adi Shastram', 'மனையடி சாஸ்திரம்', 'ಮನೆಯಡಿ ಶಾಸ್ತ್ರ'), icon: Ruler, badge: 'NEW' },
          { id: 'library', label: tr('AstroJit Library', 'ஆஸ்ட்ரோஜித் நூலகம்'), icon: BookOpen, badge: 'NEW' },
        ];
        if (isSuperAdmin) {
          companyModules.splice(1, 0,
            {
              id: 'admins',
              label: tr('Admins & Super Admins', 'நிர்வாகிகள்'),
              icon: ShieldCheck,
              badge: 'RBAC'
            }
          );
          companyModules.splice(15, 0, {
            id: 'backup',
            label: tr('Data Export & Backup', 'தரவு காப்பு & ஏற்றுமதி'),
            icon: Database,
            badge: 'Backup'
          });
        }
        return companyModules;
      }
      case 'astrologer':
        return [
          { id: 'panchangam', label: tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்'), icon: Calendar, badge: 'Live' },
          { id: 'rasi-palan', label: tr('Daily Rasi Palan', 'தினசரி ராசி பலன்'), icon: Sparkles, badge: 'NEW' },
          { id: 'horoscope', label: tr('Horoscope', 'ஜாதகம்'), icon: Compass, badge: 'Drik' },
          { id: 'matchmaking', label: tr('Marriage Match Making', 'திருமணப் பொருத்தம்'), icon: HeartHandshake, badge: 'Active' },
          { id: 'search', label: tr('Client Horoscope History', 'வாடிக்கையாளர் ஜாதக வரலாறு'), icon: Search },
          { id: 'appointments', label: tr('Consultation & Appointments', 'ஆலோசனை & முன்பதிவுகள்'), icon: Clock },
          { id: 'muhurtham', label: tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்'), icon: Sparkles },
          { id: 'prasannam', label: tr('Prasannam (Horary)', 'பிரசன்ன ஜாதகம்'), icon: Sparkles, badge: 'NEW' },
          { id: 'numerology', label: tr('Numerology', 'எண் கணிதம்'), icon: Hash, badge: 'NEW' },
          { id: 'medical', label: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'), icon: Stethoscope, badge: 'NEW' },
          { id: 'career', label: tr('Career Guidance', 'தொழில் வழிகாட்டுதல்'), icon: Briefcase, badge: 'NEW' },
          { id: 'business', label: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'), icon: Building2, badge: 'NEW' },
          { id: 'finance', label: tr('Finance & Investment', 'நிதி & முதலீடு'), icon: TrendingUp, badge: 'NEW' },
          { id: 'education', label: tr('Education Guidance', 'கல்வி வழிகாட்டுதல்'), icon: GraduationCap, badge: 'NEW' },
          { id: 'marriage-guidance', label: tr('Marriage Guidance', 'திருமண வழிகாட்டுதல்', 'ವಿವಾಹ ಮಾರ್ಗದರ್ಶನ'), icon: Heart, badge: 'NEW' },
          { id: 'vastu', label: tr('Vastu Shastram', 'வாஸ்து சாஸ்திரம்', 'ವಾಸ್ತು ಶಾಸ್ತ್ರ'), icon: Home, badge: 'NEW' },
          { id: 'manaiyadi', label: tr('Mana Adi Shastram', 'மனையடி சாஸ்திரம்', 'ಮನೆಯಡಿ ಶಾಸ್ತ್ರ'), icon: Ruler, badge: 'NEW' },
          { id: 'shop', label: tr('Puja & Spiritual Shop', 'பூஜைப் பொருட்கள் அங்காடி'), icon: ShoppingBag },
          { id: 'library', label: tr('AstroJit Library', 'ஆஸ்ட்ரோஜித் நூலகம்'), icon: BookOpen, badge: 'NEW' },
          { id: 'referred', label: tr('Referred Clients', 'பரிந்துரைக்கப்பட்ட வாடிக்கையாளர்கள்'), icon: Users },
          { id: 'subscriptions', label: tr('Subscription Plans', 'சந்தாத் திட்டங்கள்'), icon: CreditCard, badge: 'Plans' },
          { id: 'feedback', label: tr('Feedback & Support', 'கருத்து & உதவி'), icon: MessageSquare },
        ];
      case 'vendor':
        return [
          { id: 'catalog', label: tr('Products & Inventory', 'பொருட்கள் & இருப்பு'), icon: Store },
          { id: 'orders', label: tr('Customer Orders', 'ஆர்டர்கள்'), icon: ShoppingBag },
          { id: 'feedback', label: tr('Feedback & Support', 'கருத்து & உதவி'), icon: MessageSquare },
        ];
      case 'client':
      default:
        return [
          { id: 'panchangam', label: tr('Daily Panchangam', 'தினசரி பஞ்சாங்கம்'), icon: Calendar, badge: 'Live' },
          { id: 'rasi-palan', label: tr('Daily Rasi Palan', 'தினசரி ராசி பலன்'), icon: Sparkles, badge: 'NEW' },
          { id: 'horoscope', label: tr('Horoscope', 'ஜாதகம்'), icon: Compass, badge: 'Drik' },
          { id: 'matchmaking', label: tr('Marriage Compatibility', 'திருமணப் பொருத்தம்'), icon: HeartHandshake },
          { id: 'muhurtham', label: tr('Panchangam - Muhurtham', 'பஞ்சாங்கம் - முகூர்த்தம்'), icon: Sparkles, badge: 'NEW' },
          { id: 'prasannam', label: tr('Prasannam (Horary)', 'பிரசன்ன ஜாதகம்'), icon: Sparkles, badge: 'NEW' },
          { id: 'numerology', label: tr('Numerology', 'எண் கணிதம்'), icon: Hash, badge: 'NEW' },
          { id: 'medical', label: tr('Medical Astrology', 'மருத்துவ ஜோதிடம்'), icon: Stethoscope, badge: 'NEW' },
          { id: 'career', label: tr('Career Guidance', 'தொழில் வழிகாட்டுதல்'), icon: Briefcase, badge: 'NEW' },
          { id: 'business', label: tr('Business Guidance', 'வியாபார வழிகாட்டுதல்'), icon: Building2, badge: 'NEW' },
          { id: 'finance', label: tr('Finance & Investment', 'நிதி & முதலீடு'), icon: TrendingUp, badge: 'NEW' },
          { id: 'education', label: tr('Education Guidance', 'கல்வி வழிகாட்டுதல்'), icon: GraduationCap, badge: 'NEW' },
          { id: 'marriage-guidance', label: tr('Marriage Guidance', 'திருமண வழிகாட்டுதல்', 'ವಿವಾಹ ಮಾರ್ಗದರ್ಶನ'), icon: Heart, badge: 'NEW' },
          { id: 'vastu', label: tr('Vastu Shastram', 'வாஸ்து சாஸ்திரம்', 'ವಾಸ್ತು ಶಾಸ್ತ್ರ'), icon: Home, badge: 'NEW' },
          { id: 'manaiyadi', label: tr('Mana Adi Shastram', 'மனையடி சாஸ்திரம்', 'ಮನೆಯಡಿ ಶಾಸ್ತ್ರ'), icon: Ruler, badge: 'NEW' },
          { id: 'shop', label: tr('Puja & Spiritual Shop', 'பூஜைப் பொருட்கள் அங்காடி'), icon: ShoppingBag },
          { id: 'appointments', label: tr('My Appointments', 'எனது முன்பதிவுகள்'), icon: Clock },
          { id: 'library', label: tr('Astrology Library', 'ஜோதிட நூலகம்'), icon: BookOpen, badge: 'NEW' },
          { id: 'subscriptions', label: tr('Subscription Plans', 'சந்தாத் திட்டங்கள்'), icon: CreditCard, badge: 'Plans' },
          { id: 'feedback', label: tr('Feedback & Support', 'கருத்து & உதவி'), icon: MessageSquare },
        ];
    }
  };

  const modules = getModules();

  const handleModuleClick = (mod) => {
    if (mod.isMatrimonyPage) {
      if (onOpenMatrimony) onOpenMatrimony();
    } else {
      if (onSelectModule) onSelectModule(mod.id);
    }
    if (onCloseMobile) onCloseMobile();
  };

  const displayName = user?.name || user?.shopName || user?.mobile || 'User';

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden animate-in fade-in duration-200"
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-40 bg-white dark:bg-[#060D21]/82 dark:backdrop-blur-md border-r border-slate-200/90 dark:border-indigo-400/20 shadow-lg lg:shadow-xs flex flex-col justify-between transition-all duration-300 ease-in-out ${
          isMobileOpen ? 'translate-x-0 w-72' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}`}
      >
        {/* Top: Brand Header */}
        <div className="p-3.5 sm:p-4 border-b border-slate-100 dark:border-stone-800 flex items-center justify-between shrink-0">
          <div className={`flex items-center overflow-hidden ${isCollapsed ? 'justify-center w-full' : ''}`}>
            <Logo
              size={isCollapsed ? 'xs' : 'sm'}
              iconOnly={isCollapsed}
              showTagline={!isCollapsed}
            />
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 transition-colors cursor-pointer"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-stone-200 hover:bg-slate-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Middle: Scrollable Navigation Sections */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6 text-xs scrollbar-thin">
          
          {/* SECTION 1: MODULES */}
          <div className="space-y-1">
            {!isCollapsed && (
              <div className="px-2.5 pb-1.5 flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400">
                <span>{tr('MODULES', 'தொகுதிகள்')}</span>
                <span className="bg-slate-100 dark:bg-stone-800/80 text-slate-600 dark:text-stone-400 px-1.5 py-0.2 rounded-full">{modules.length}</span>
              </div>
            )}

            <div className="space-y-1">
              {modules.map((mod) => {
                const Icon = mod.icon;
                const isSelected = (currentView === 'matrimony' && (mod.isMatrimonyPage || mod.isMatrimonyTab)) ||
                  (currentView !== 'matrimony' && activeModule === mod.id);

                return (
                  <button
                    key={mod.id}
                    onClick={() => handleModuleClick(mod)}
                    onMouseEnter={() => prefetchModule(mod.id)}
                    onFocus={() => prefetchModule(mod.id)}
                    onTouchStart={() => prefetchModule(mod.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold transition-all cursor-pointer relative group text-left ${
                      isSelected
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white shadow-md shadow-amber-500/20'
                        : 'text-slate-600 dark:text-stone-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-stone-800'
                    } ${isCollapsed ? 'justify-center px-2' : ''}`}
                    title={isCollapsed ? mod.label : undefined}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-slate-500 dark:text-stone-400 group-hover:text-amber-600 dark:group-hover:text-amber-400'}`} />
                    
                    {!isCollapsed && (
                      <span className="truncate flex-1">{mod.label}</span>
                    )}

                    {!isCollapsed && hasModuleAccess && !hasModuleAccess(mod.id) && (
                      <Lock className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white/90' : 'text-amber-600 dark:text-amber-400'}`} />
                    )}

                    {!isCollapsed && mod.badge && (!hasModuleAccess || hasModuleAccess(mod.id)) && (
                      <span className={`text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : mod.badge === 'NEW'
                          ? 'bg-rose-100 dark:bg-rose-900/40 text-rose-700 dark:text-rose-400 animate-pulse font-extrabold'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                      }`}>
                        {tr(mod.badge, mod.badge)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* SECTION 2: PROFILE */}
          <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-stone-800">
            {!isCollapsed && (
              <div className="px-2.5 pb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-stone-500">
                <span>{tr('PROFILE', 'சுயவிவரம்')}</span>
              </div>
            )}

            <button
              onClick={() => { if (onOpenProfile) onOpenProfile(); if (onCloseMobile) onCloseMobile(); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-slate-600 dark:text-stone-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-stone-800 transition-all cursor-pointer group text-left ${
                isCollapsed ? 'justify-center px-2' : ''
              }`}
              title={isCollapsed ? tr('Profile & Kundli', 'சுயவிவரம்') : undefined}
            >
              <User className="w-4 h-4 text-slate-500 dark:text-stone-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 shrink-0" />
              {!isCollapsed && (
                <div className="truncate flex-1">
                  <span className="truncate block">
                    {role === 'astrologer'
                      ? tr('Profile & 1-Pager Header', 'சுயவிவரம் & 1-பேஜர் முகப்பு')
                      : tr('Profile & Kundli', 'சுயவிவரம் & ஜாதகம்')}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-stone-500 font-normal truncate block">
                    {role === 'astrologer'
                      ? tr('Edit Profile, Letterhead & Fees', 'சுயவிவரம், லெட்டர்ஹெட் & கட்டணம்')
                      : tr('View coordinates & bio', 'ஜாதகக் குறிப்புகள்')}
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* SECTION 3: SETTINGS & THEME */}
          <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-stone-800">
            {!isCollapsed && (
              <div className="px-2.5 pb-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-stone-500">
                <span>{tr('SETTINGS & THEME', 'அமைப்புகள் & காட்சி')}</span>
              </div>
            )}

            {/* Global Theme Toggle */}
            <button
              onClick={toggleTheme}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-bold text-slate-600 dark:text-stone-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-stone-800 transition-all cursor-pointer group text-left ${
                isCollapsed ? 'justify-center px-2' : ''
              }`}
              title={isCollapsed ? (isDark ? tr('Light Mode', 'பகல் முறை') : tr('Dark Mode', 'இரவு முறை')) : undefined}
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-slate-500 dark:text-stone-400 group-hover:text-amber-600 shrink-0" />
              )}
              {!isCollapsed && (
                <div className="truncate flex-1">
                  <span className="truncate block text-xs">
                    {isDark ? tr('Light Theme', 'பகல் முறை') : tr('Dark Theme', 'இரவு முறை')}
                  </span>
                  <span className="text-[10px] text-slate-400 dark:text-stone-500 font-normal truncate block">
                    {isDark ? tr('Switch to light mode', 'பகல் வண்ண முறைக்கு மாறுக') : tr('Switch to dark mode', 'இரவு வண்ண முறைக்கு மாறுக')}
                  </span>
                </div>
              )}
            </button>

            <button
              onClick={() => { if (onOpenSettings) onOpenSettings(); if (onCloseMobile) onCloseMobile(); }}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl font-bold text-slate-600 dark:text-stone-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-stone-800 transition-all cursor-pointer group text-left ${
                isCollapsed ? 'justify-center px-2' : ''
              }`}
              title={isCollapsed ? tr('Settings & Preferences', 'அமைப்புகள்') : undefined}
            >
              <Settings className="w-4 h-4 text-slate-500 dark:text-stone-400 group-hover:text-amber-600 shrink-0" />
              {!isCollapsed && (
                <div className="truncate flex-1">
                  <span className="truncate block text-xs">{tr('Preferences', 'விருப்பங்கள்')}</span>
                  <span className="text-[10px] text-slate-400 dark:text-stone-500 font-normal truncate block">
                    {tr('Language, Alerts, Security', 'மொழி, அறிவிப்பு, பாதுகாப்பு')}
                  </span>
                </div>
              )}
            </button>
          </div>
        </div>

        {/* Bottom: User Card & Logout */}
        <div className="p-3 border-t border-slate-200/90 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-900/60 shrink-0">
          <div className={`flex items-center gap-2.5 ${isCollapsed ? 'justify-center' : ''}`}>
            {/* Avatar */}
            <div
              onClick={() => { if (onOpenProfile) onOpenProfile(); }}
              className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 to-rose-600 text-white font-black flex items-center justify-center shrink-0 cursor-pointer shadow-xs hover:scale-105 transition-transform"
              title="Click to view profile"
            >
              {displayName.charAt(0).toUpperCase()}
            </div>

            {!isCollapsed && (
              <div className="truncate flex-1">
                <span data-no-translate="true" className="font-bold text-slate-900 dark:text-stone-100 text-xs block truncate">
                  {displayName}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-stone-400 font-mono block truncate">
                  {user?.mobile && String(user.mobile).toLowerCase() !== 'jit_admin'
                    ? user.mobile
                    : role === 'company'
                      ? (user?.adminLevel === 'admin' ? tr('Company Admin', 'நிறுவன நிர்வாகி', 'ಕಂಪನಿ ಅಡ್ಮಿನ್') : tr('Super Admin', 'சூப்பர் அட்மின்', 'ಸೂಪರ್ ಅಡ್ಮಿನ್'))
                      : (user?.role || '')}
                </span>
              </div>
            )}

            {/* Logout Action */}
            <button
              onClick={logout}
              className={`p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer shrink-0 ${
                isCollapsed ? 'hidden' : ''
              }`}
              title={t('logout')}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          {!isCollapsed && (
            <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-stone-800 flex items-center justify-center gap-2 text-[10px] text-slate-500 dark:text-stone-400">
              <button type="button" onClick={() => setLegalTab('terms')} className="hover:underline font-semibold text-[#7A1A22] dark:text-amber-400 cursor-pointer">
                {tr('Terms & Conditions', 'விதிமுறைகள்')}
              </button>
              <span>•</span>
              <button type="button" onClick={() => setLegalTab('privacy')} className="hover:underline font-semibold text-[#7A1A22] dark:text-amber-400 cursor-pointer">
                {tr('Privacy Policy', 'தனியுரிமைக் கொள்கை')}
              </button>
            </div>
          )}
        </div>
      </aside>
      {legalTab && <LegalPolicyModal initialTab={legalTab} roleScope={role || 'all'} onClose={() => setLegalTab(null)} />}
    </>
  );
}
