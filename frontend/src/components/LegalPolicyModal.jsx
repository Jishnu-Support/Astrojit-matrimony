import React, { useState, useEffect } from 'react';
import { ShieldCheck, FileText, X, Store, Compass, User, Receipt, Building2, Mail, Phone, Globe } from 'lucide-react';
import { useLang } from '../i18n';

export default function LegalPolicyModal({ initialTab = 'terms', roleScope = 'all', onClose }) {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const [tab, setTab] = useState(initialTab); // 'terms' | 'privacy' | 'refund'

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const isClient = roleScope === 'client';
  const isAstrologer = roleScope === 'astrologer';
  const isVendor = roleScope === 'vendor';
  const showAll = !isClient && !isAstrologer && !isVendor;

  const roleLabel = isClient
    ? (isTa ? 'வாடிக்கையாளர்' : 'Client')
    : isAstrologer
      ? (isTa ? 'ஜோதிடர்' : 'Astrologer')
      : isVendor
        ? (isTa ? 'விற்பனையாளர்' : 'Vendor')
        : (isTa ? 'அனைத்துப் பயனர்கள்' : 'All Users');

  const headerTitle =
    tab === 'terms'
      ? (isTa ? `விதிமுறைகள் & நிபந்தனைகள் — ${roleLabel}` : `Terms & Conditions — ${roleLabel}`)
      : tab === 'privacy'
        ? (isTa ? `தனியுரிமைக் கொள்கை — ${roleLabel}` : `Privacy Policy — ${roleLabel}`)
        : (isTa ? `பணம் திரும்ப & ரத்து கொள்கை — ${roleLabel}` : `Refund & Cancellation Policy — ${roleLabel}`);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-[#1A1512] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#7A1A22] to-[#5E1218] text-amber-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            {tab === 'terms' ? (
              <FileText className="w-5 h-5 shrink-0" />
            ) : tab === 'privacy' ? (
              <ShieldCheck className="w-5 h-5 shrink-0" />
            ) : (
              <Receipt className="w-5 h-5 shrink-0" />
            )}
            <div>
              <h2 className="text-sm sm:text-base font-black">{headerTitle}</h2>
              <p className="text-[11px] text-amber-200/85">
                {isTa
                  ? 'ஆஸ்ட்ரோஜித் • ஜிஷ்ணு இன்போடெக் பிரைவேட் லிமிடெட் • நடைமுறை தேதி: டிசம்பர் 2026'
                  : 'Astrojit • Operated by Jishnu Infotech Private Limited • Effective: December 2026'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-amber-100 cursor-pointer"
            aria-label={isTa ? 'மூடு' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200 dark:border-stone-800 flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTab('terms')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
              tab === 'terms'
                ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700'
            }`}
          >
            {isTa ? 'விதிமுறைகள் & நிபந்தனைகள்' : 'Terms & Conditions'}
          </button>
          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
              tab === 'privacy'
                ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700'
            }`}
          >
            {isTa ? 'தனியுரிமைக் கொள்கை' : 'Privacy Policy'}
          </button>
          <button
            type="button"
            onClick={() => setTab('refund')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-all ${
              tab === 'refund'
                ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22]'
                : 'bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700'
            }`}
          >
            {isTa ? 'பணம் திரும்ப & ரத்து கொள்கை' : 'Refund & Cancellation'}
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-[13px] text-stone-700 dark:text-stone-300 leading-relaxed">
          {tab === 'terms' && (
            <>
              <div className="space-y-1">
                <h3 className="font-black text-stone-900 dark:text-stone-100">
                  {isTa ? '1. தளத்தின் அறிமுகம் & ஒப்புதல்' : '1. Acceptance of Terms & Platform Operator'}
                </h3>
                <p>
                  {isTa
                    ? 'ஆஸ்ட்ரோஜித் (https://astrojit.co.in) என்பது ஜிஷ்ணு இன்போடெக் பிரைவேட் லிமிடெட் நிறுவனத்தால் இயக்கப்படும் வேத ஜோதிடம், திருமணப் பொருத்தம், எண் கணிதம் மற்றும் பஞ்சாங்க மென்பொருள் தளமாகும். இத்தளத்தில் பதிவு செய்வதன் மூலமோ அல்லது பயன்படுத்துவதன் மூலமோ கீழ்க்கண்ட அனைத்து விதிமுறைகளுக்கும் நீங்கள் உடன்படுகிறீர்கள்.'
                    : 'Astrojit (https://astrojit.co.in) is a Vedic astrology, matchmaking, numerology, and panchangam platform operated by Jishnu Infotech Private Limited. By registering, subscribing, or using Astrojit, you agree to be legally bound by these Terms & Conditions.'}
                </p>
              </div>

              {(isClient || showAll) && (
                <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                  <div className="font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                    <User className="w-4 h-4 shrink-0" />
                    <span>
                      {isTa
                        ? 'வாடிக்கையாளர் விதிமுறைகள் — கணிதக் கணக்கீட்டுப் பலன்கள்'
                        : 'Client Terms — Astronomical & Calculation-Based Outputs'}
                    </span>
                  </div>
                  <p>
                    {isTa
                      ? 'ஆஸ்ட்ரோஜித் தளத்தில் உருவாக்கப்படும் ஜாதகம், பஞ்சாங்கம், திருமணப் பொருத்தம், முகூர்த்தம், எண் கணிதம் மற்றும் அனைத்து ஜோதிட அறிக்கைகளும் நீங்கள் வழங்கும் பிறப்பு விவரங்களின் அடிப்படையில் திருக்கணித வானியல் மற்றும் கணிதச் சூத்திரங்களால் உருவாக்கப்படுகின்றன. இவை தகவல் மற்றும் ஆன்மீக வழிகாட்டுதலுக்காக மட்டுமே. இந்த முடிவுகளின் அடிப்படையில் எடுக்கப்படும் தனிப்பட்ட, நிதி, மருத்துவ, சட்ட அல்லது திருமண முடிவுகளுக்கு ஆஸ்ட்ரோஜித் மற்றும் ஜிஷ்ணு இன்போடெக் பிரைவேட் லிமிடெட் எந்த வகையிலும் பொறுப்பேற்காது.'
                      : 'All horoscopes, panchangam sheets, marriage matchmaking reports, muhurtham dates, and numerology charts generated on Astrojit are computed using Thirukanitha astronomical and mathematical formulas based on the birth details you provide. They are provided strictly for informational and spiritual guidance. Astrojit and Jishnu Infotech Private Limited do not guarantee outcomes and are not liable for any personal, financial, medical, legal, or marriage decisions taken based on these outputs.'}
                  </p>
                </div>
              )}

              {(isAstrologer || showAll) && (
                <div className="p-3.5 rounded-xl border border-indigo-300 dark:border-indigo-700/60 bg-indigo-50/70 dark:bg-indigo-950/25 space-y-1.5">
                  <div className="font-black text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>
                      {isTa
                        ? 'ஜோதிடர் விதிமுறைகள் — கணக்கீட்டுக் கருவி, ஆலோசனை & ரெஃபரல் பொறுப்பு'
                        : 'Astrologer Terms — Software Tool, Consultations & Referrals'}
                    </span>
                  </div>
                  <p>
                    {isTa
                      ? 'ஆஸ்ட்ரோஜித் வழங்கும் ஜாதகம், பிரசன்னம், பொருத்தம் மற்றும் எண் கணித முடிவுகள் வானியல் & கணிதக் கணக்கீடுகளின் அடிப்படையில் மட்டுமே உருவாக்கப்படுகின்றன. வாடிக்கையாளர்களுக்கு வழங்கும் ஆலோசனை, பரிகாரப் பரிந்துரைகள், கட்டண விவரங்கள் மற்றும் நேர ஒழுங்குக்கு சம்பந்தப்பட்ட ஜோதிடரே முழுப் பொறுப்பாவார். சந்தா திட்டங்கள் மற்றும் ரெஃபரல் கமிஷன் விதிகள் நிறுவன நிர்வாகத்தின் கொள்கைகளுக்கு உட்பட்டவை.'
                      : 'Astrojit provides computational astrology software for professional use. Astrologers are independently responsible for their interpretations, consultation advice, remedies, fees, and appointment commitments with clients. Subscription feature limits, promotional coupons, and astrologer referral commissions are governed by active platform plan rules configured by Astrojit administration.'}
                  </p>
                </div>
              )}

              {(isVendor || showAll) && (
                <div className="p-3.5 rounded-xl border border-rose-300 dark:border-rose-800/60 bg-rose-50/70 dark:bg-rose-950/25 space-y-1.5">
                  <div className="font-black text-rose-900 dark:text-rose-300 flex items-center gap-1.5">
                    <Store className="w-4 h-4 shrink-0" />
                    <span>
                      {isTa
                        ? 'விற்பனையாளர் விதிமுறைகள் — பொருட்கள் & சேவைகளுக்கான முழுப் பொறுப்பு'
                        : 'Vendor Terms — 100% Responsibility for Products & Services'}
                    </span>
                  </div>
                  <p>
                    {isTa
                      ? 'ஆஸ்ட்ரோஜித் சந்தையில் விற்பனையாளர்கள் பட்டியலிடும் அனைத்துப் பொருட்கள், பூஜை சாமான்கள், ரத்தினங்கள், யந்திரங்கள் மற்றும் சேவைகளின் தரம், உண்மைத்தன்மை, விலை, டெலிவரி, உத்தரவாதம், திரும்பப் பெறுதல் மற்றும் வாடிக்கையாளர் புகார்கள் அனைத்திற்கும் சம்பந்தப்பட்ட விற்பனையாளரே 100% பொறுப்பாவார். விற்பனையாளர் பொருட்கள் அல்லது சேவைகள் தொடர்பான எதற்கும் ஆஸ்ட்ரோஜித் பொறுப்பேற்காது.'
                      : 'All products, puja items, gemstones, yantras, and services listed or sold by Vendors on Astrojit are solely and fully the responsibility of the respective Vendor. Vendors are 100% responsible for product quality, authenticity, pricing, packaging, delivery, warranties, returns, refunds, and customer disputes. Astrojit is not liable for Vendor products or services.'}
                  </p>
                </div>
              )}

              <div className="space-y-1">
                <h3 className="font-black text-stone-900 dark:text-stone-100">
                  {isTa ? '2. சந்தா திட்டங்கள், கட்டணங்கள் & குறியீடுகள்' : '2. Subscriptions, Payments & Promo Codes'}
                </h3>
                <p>
                  {isTa
                    ? 'கட்டண சந்தா திட்டங்கள் (வாடிக்கையாளர் மற்றும் ஜோதிடர் திட்டங்கள்) அங்கீகரிக்கப்பட்ட பாதுகாப்பான கட்டண நுழைவாயில் வழியாகச் செயலாக்கப்படுகின்றன. திட்டத்தின் அம்சங்கள் மற்றும் காலாவதி காலம் தேர்ந்தெடுக்கப்பட்ட திட்டத்திற்கு ஏற்ப தானாகவே செயல்படுத்தப்படும். தவறான பயன்பாடு அல்லது விதிமீறல் கண்டறியப்பட்டால் கணக்கை இடைநிறுத்தும் உரிமை ஆஸ்ட்ரோஜித் நிறுவனத்திற்கு உண்டு.'
                    : 'Paid subscription plans for Clients and Astrologers are processed securely via authorized payment gateways. Feature access is automatically governed by your active plan and validity period. Astrojit reserves the right to modify pricing, coupon eligibility, or suspend accounts engaged in misuse, scraping, or policy violations.'}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-stone-900 dark:text-stone-100">
                  {isTa ? '3. கணக்குப் பாதுகாப்பு, நகல் தடுப்பு & சட்ட வரம்பு' : '3. Account Security, Fair Use & Governing Law'}
                </h3>
                <p>
                  {isTa
                    ? 'உங்கள் கடவுச்சொல் மற்றும் ஒருமுறைக் கடவுச்சொல் (OTP) விவரங்களைப் பாதுகாப்பாக வைத்திருப்பதும், துல்லியமான தகவல்களை உள்ளிடுவதும் பயனரின் பொறுப்பாகும். அனைத்து சட்ட விவகாரங்களும் இந்தியச் சட்டங்களுக்கும் தமிழ்நாடு நீதிமன்ற அதிகார வரம்பிற்கும் உட்பட்டவை.'
                    : 'You are responsible for safeguarding your login credentials and OTP codes, and ensuring all submitted birth, profile, and business details are accurate and lawful. These Terms are governed by the laws of India, with exclusive jurisdiction in the courts of Tamil Nadu, India.'}
                </p>
              </div>
            </>
          )}

          {tab === 'privacy' && (
            <>
              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '1. நாங்கள் சேகரிக்கும் தகவல்கள்' : '1. Information We Collect'}
                </h3>
                <p>
                  {isVendor
                    ? (isTa
                        ? 'விற்பனையாளர் பெயர், கடை/நிறுவனப் பெயர், மொபைல் எண், முகவரி, மின்னஞ்சல் மற்றும் பட்டியலிடப்படும் பொருட்களின் விவரங்கள் சந்தைச் சேவையை வழங்குவதற்காக மட்டுமே சேகரிக்கப்படுகின்றன.'
                        : 'We collect your vendor name, store/business name, mobile number, email, address, and product catalog details strictly to operate your storefront and manage customer orders.')
                    : isAstrologer
                      ? (isTa
                          ? 'ஜோதிடர் பெயர், மொபைல் எண், மின்னஞ்சல், முகவரி, அனுபவம், ரெஃபரல் குறியீடு, சந்தா விவரங்கள் மற்றும் வாடிக்கையாளர் ஜாதகக் குறிப்புகள் ஆலோசனைச் சேவைக்காக சேகரிக்கப்படுகின்றன.'
                          : 'We collect your astrologer profile, mobile number, email, location, consultation availability, subscription records, and referral details to manage client horoscopes, bookings, and commissions.')
                      : (isTa
                          ? 'உங்கள் பெயர், மொபைல் எண், பாலினம், பிறந்த தேதி, பிறந்த நேரம், பிறந்த இடம், பெற்றோர் பெயர் (விருப்பம்) மற்றும் சந்தா விவரங்கள் ஆகியவை ஜாதகம், திருமணப் பொருத்தம், எண் கணிதம் மற்றும் ஆலோசனைப் பதிவுகளுக்காக மட்டுமே சேகரிக்கப்படுகின்றன.'
                          : 'We collect your name, mobile number, gender, date of birth, birth time, place of birth, optional family details, and subscription records solely to compute horoscopes, matchmaking, numerology, and manage consultations.')}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '2. வாட்ஸ்அப் OTP & தினசரி பஞ்சாங்க அறிவிப்புகள்' : '2. WhatsApp OTP & Daily Panchangam Alerts'}
                </h3>
                <p>
                  {isTa
                    ? 'பாதுகாப்பான உள்நுழைவு மற்றும் கடவுச்சொல் மீட்புக்காக உங்கள் பதிவு செய்யப்பட்ட மொபைல் எண்ணிற்கு அதிகாரப்பூர்வ வாட்ஸ்அப் வழியாக ஒருமுறைக் கடவுச்சொல் (OTP) அனுப்பப்படலாம். தினசரி பஞ்சாங்க வாட்ஸ்அப் அறிவிப்புகள் முழுமையாக உங்கள் விருப்பத் தேர்விற்கு உட்பட்டவை; எப்போது வேண்டுமானாலும் அவற்றை நிறுத்திக் கொள்ளலாம்.'
                    : 'Your registered mobile number may be used to deliver one-time verification codes (OTP) via official WhatsApp Business API for Login and Password Recovery. Daily Panchangam WhatsApp alerts are strictly opt-in and can be paused or unsubscribed at any time.'}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '3. வாடிக்கையாளர் குறியீடு & தரவுப் பாதுகாப்பு' : '3. Client ID Records & Data Security'}
                </h3>
                <p>
                  {isTa
                    ? 'நகல் பதிவுகளைத் தவிர்க்கவும் துல்லியமான ஜாதக சேவை வழங்கவும் ஒவ்வொரு வாடிக்கையாளருக்கும் தனித்துவமான வாடிக்கையாளர் குறியீடு (Client ID) வழங்கப்படுகிறது. உங்கள் தனிப்பட்ட தகவல்கள் ஒருபோதும் மூன்றாம் தரப்பினருக்கு விற்கப்படாது. கடவுச்சொற்கள் பாதுகாப்பான மறையாக்க முறையில் சேமிக்கப்படுகின்றன, மேலும் அணுகல் பங்கு-அடிப்படையில் (Role-Based Access) கட்டுப்படுத்தப்படுகிறது.'
                    : 'Each registered client receives a unique Client ID to prevent duplicate records and enable authorized lookup across consultations. Your personal and birth information is never sold to third parties. Passwords are stored using one-way cryptographic hashing, payments are handled via encrypted PCI-compliant gateways, and data access is strictly role-protected.'}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '4. உங்கள் தரவு உரிமைகள் & குறைதீர்ப்புத் தொடர்பு' : '4. Your Data Rights & Grievance Contact'}
                </h3>
                <p>
                  {isTa
                    ? 'இந்திய டிஜிட்டல் தனிப்பட்ட தரவுப் பாதுகாப்புச் சட்டம் (DPDP Act) மற்றும் தகவல் தொழில்நுட்ப விதிகளின்படி, உங்கள் தகவல்களைப் பார்வையிட, திருத்த அல்லது கணக்கை நீக்க எப்போது வேண்டுமானாலும் கீழ்க்கண்ட தொடர்பு விவரங்கள் வழியாக விண்ணப்பிக்கலாம்.'
                    : 'In accordance with India’s Digital Personal Data Protection (DPDP) Act and IT Rules, you may request access, correction, or deletion of your account and personal data at any time through our Feedback & Support desk or the Grievance Officer contact below.'}
                </p>
              </div>
            </>
          )}

          {tab === 'refund' && (
            <>
              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '1. டிஜிட்டல் சந்தா திட்டங்கள் & ரத்து விதி' : '1. Digital Subscription Plans & Cancellation'}
                </h3>
                <p>
                  {isTa
                    ? 'ஆஸ்ட்ரோஜித் சந்தா திட்டங்கள் (வாடிக்கையாளர் & ஜோதிடர் திட்டங்கள்) கட்டணம் செலுத்தியவுடன் உடனடியாகச் செயல்படுத்தப்படும் டிஜிட்டல் சேவைகளாகும். திட்டம் செயல்படுத்தப்பட்ட பிறகு பணம் திரும்ப வழங்கப்படாது; இருப்பினும் அடுத்த புதுப்பித்தலை எப்போது வேண்டுமானாலும் நிறுத்திக் கொள்ளலாம்.'
                    : 'Astrojit subscription plans (Client and Astrologer tiers) are instant-activation digital software services. Once a subscription is activated and digital features are unlocked, fees are generally non-refundable; however, you may cancel renewal before your next billing cycle.'}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '2. இரட்டைக் கட்டணம் அல்லது தொழில்நுட்பக் கோளாறு' : '2. Duplicate Charges & Failed Transactions'}
                </h3>
                <p>
                  {isTa
                    ? 'வங்கி அல்லது கட்டண நுழைவாயில் கோளாறால் இரட்டைக் கட்டணம் வசூலிக்கப்பட்டாலோ அல்லது பணம் பிடிக்கப்பட்டு சந்தா செயல்படுத்தப்படாமல் போனாலோ, பரிவர்த்தனை விவரத்துடன் 7 நாட்களுக்குள் எங்களைத் தொடர்பு கொள்ளவும். சரிபார்ப்பிற்குப் பிறகு 5–7 வேலை நாட்களுக்குள் அசல் கட்டண முறையிலேயே முழுத் தொகையும் திருப்பி அனுப்பப்படும்.'
                    : 'If you are charged twice for the same plan or your payment was debited without plan activation due to a gateway/network error, please contact support within 7 days with your Transaction ID. Upon verification, a full refund will be processed to your original payment method within 5–7 business days.'}
                </p>
              </div>

              <div className="space-y-1">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '3. ஆலோசனைப் பதிவுகள் & விற்பனையாளர் ஆர்டர்கள்' : '3. Consultation Bookings & Vendor Orders'}
                </h3>
                <p>
                  {isTa
                    ? 'ஜோதிடர் ஆலோசனைகளை நேரம் தொடங்குவதற்கு முன்பு மாற்றியமைக்கலாம் அல்லது ரத்து செய்யலாம். சந்தை விற்பனையாளர்களிடம் வாங்கப்படும் பொருட்களின் திரும்பப் பெறுதல் மற்றும் பணம் திரும்பப் பெறுதல் ஆகியவை சம்பந்தப்பட்ட விற்பனையாளரின் விதிகளுக்கு உட்பட்டவை.'
                    : 'Astrologer consultation slots may be rescheduled or cancelled prior to the scheduled time as per the astrologer’s policy. Refunds and returns for marketplace products are handled directly by the respective Vendor.'}
                </p>
              </div>
            </>
          )}

          {/* Operator & Grievance Contact Card */}
          <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 space-y-1.5 text-[11.5px]">
            <div className="font-black text-stone-900 dark:text-amber-200 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#7A1A22] dark:text-amber-400 shrink-0" />
              <span>
                {isTa
                  ? 'நிறுவன & குறைதீர்ப்புத் தொடர்பு விவரங்கள்'
                  : 'Company & Grievance Officer Contact'}
              </span>
            </div>
            <div className="text-stone-700 dark:text-stone-300 font-semibold">
              {isTa
                ? 'ஆஸ்ட்ரோஜித் — ஜிஷ்ணு இன்போடெக் பிரைவேட் லிமிடெட், தமிழ்நாடு, இந்தியா'
                : 'Astrojit — Operated by Jishnu Infotech Private Limited, Tamil Nadu, India'}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-stone-600 dark:text-stone-400">
              <span className="inline-flex items-center gap-1">
                <Globe className="w-3 h-3" />
                <a href="https://astrojit.co.in" target="_blank" rel="noreferrer" className="underline hover:text-[#7A1A22]">
                  https://astrojit.co.in
                </a>
                <span>•</span>
                <a href="https://www.jishnuinfotech.com" target="_blank" rel="noreferrer" className="underline hover:text-[#7A1A22]">
                  www.jishnuinfotech.com
                </a>
              </span>
              <span className="inline-flex items-center gap-1">
                <Mail className="w-3 h-3" />
                astrojit.co.in@gmail.com
              </span>
              <span className="inline-flex items-center gap-1">
                <Phone className="w-3 h-3" />
                +91 95668 23219
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-stone-50 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-stone-500 dark:text-stone-400">
            {isTa
              ? '© 2026 ஆஸ்ட்ரோஜித் • ஜிஷ்ணு இன்போடெக் பிரைவேட் லிமிடெட்'
              : '© 2026 Astrojit • Powered by Jishnu Infotech Private Limited'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1218] text-amber-100 text-xs font-bold cursor-pointer"
          >
            {isTa ? 'மூடு' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
