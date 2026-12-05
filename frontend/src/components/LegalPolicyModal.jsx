import React, { useState } from 'react';
import { ShieldCheck, FileText, X, Store, Compass, User } from 'lucide-react';
import { useLang } from '../i18n';

export default function LegalPolicyModal({ initialTab = 'terms', roleScope = 'all', onClose }) {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const [tab, setTab] = useState(initialTab); // 'terms' | 'privacy'

  const isClient = roleScope === 'client';
  const isAstrologer = roleScope === 'astrologer';
  const isVendor = roleScope === 'vendor';
  const showAll = !isClient && !isAstrologer && !isVendor;

  const roleLabel = isClient
    ? (isTa ? 'வாடிக்கையாளர் (Client)' : 'Client')
    : isAstrologer
      ? (isTa ? 'ஜோதிடர் (Astrologer)' : 'Astrologer')
      : isVendor
        ? (isTa ? 'விற்பனையாளர் (Vendor)' : 'Vendor')
        : (isTa ? 'ஜோதிடர்கள், வாடிக்கையாளர்கள் & வணிகர்கள்' : 'Astrologers, Clients & Vendors');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-5">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-[#1A1512] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#7A1A22] to-[#5E1218] text-amber-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            {tab === 'terms' ? <FileText className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            <div>
              <h2 className="text-sm sm:text-base font-black">
                {tab === 'terms'
                  ? (isTa ? `விதிமுறைகள் & நிபந்தனைகள் — ${roleLabel}` : `Terms & Conditions — ${roleLabel}`)
                  : (isTa ? `தனியுரிமைக் கொள்கை — ${roleLabel}` : `Privacy Policy — ${roleLabel}`)}
              </h2>
              <p className="text-[11px] text-amber-200/80">
                {isTa ? 'பதிவு மற்றும் பயன்பாட்டுக்கான விதிமுறைகள்' : 'Registration & Platform Usage Agreement'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-amber-100 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200 dark:border-stone-800 flex gap-2 shrink-0">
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
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs sm:text-[13px] text-stone-700 dark:text-stone-300 leading-relaxed">
          {tab === 'terms' ? (
            <>
              {(isClient || showAll) && (
                <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                  <div className="font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5">
                    <User className="w-4 h-4 shrink-0" />
                    <span>
                      {isTa
                        ? 'வாடிக்கையாளர் விதிமுறைகள் — கணிதக் கணக்கீட்டுப் பலன்கள்'
                        : 'Client Terms — Purely Calculation-Based Results'}
                    </span>
                  </div>
                  <p>
                    {isTa
                      ? 'AstroJit தளத்தில் உருவாக்கப்படும் ஜாதகம், பஞ்சாங்கம், திருமணப் பொருத்தம், எண் கணிதம் மற்றும் அனைத்து ஜோதிடப் பலன்களும் முழுமையாக வானியல் & கணிதக் கணக்கீடுகளின் அடிப்படையில் மட்டுமே வழங்கப்படுகின்றன. இந்த முடிவுகளின் அடிப்படையில் எடுக்கப்படும் தனிப்பட்ட, நிதி, மருத்துவ அல்லது திருமண முடிவுகளுக்கு AstroJit எந்த வகையிலும் பொறுப்பேற்காது.'
                      : 'All horoscopes, panchangam, matchmaking reports, numerology charts, and astrological outputs generated for Clients on AstroJit are purely based on astronomical and mathematical calculations from the birth details provided. AstroJit does not guarantee any outcome and is not responsible for any personal, financial, medical, or marriage decisions taken based on the generated results.'}
                  </p>
                </div>
              )}

              {(isAstrologer || showAll) && (
                <div className="p-3.5 rounded-xl border border-indigo-300 dark:border-indigo-700/60 bg-indigo-50/70 dark:bg-indigo-950/25 space-y-1.5">
                  <div className="font-black text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <Compass className="w-4 h-4 shrink-0" />
                    <span>
                      {isTa
                        ? 'ஜோதிடர் விதிமுறைகள் — கணக்கீட்டுப் பலன்கள் & ஆலோசனைப் பொறுப்பு'
                        : 'Astrologer Terms — Calculation Engine & Consultation Responsibility'}
                    </span>
                  </div>
                  <p>
                    {isTa
                      ? 'AstroJit வழங்கும் ஜாதகம், பிரசன்னம், பொருத்தம் மற்றும் எண் கணித முடிவுகள் வானியல் & கணிதக் கணக்கீடுகளின் அடிப்படையில் மட்டுமே உருவாக்கப்படுகின்றன; அவற்றிற்கு AstroJit பொறுப்பேற்காது. வாடிக்கையாளர்களுக்கு வழங்கும் ஆலோசனை, கணிப்பு மற்றும் நேர ஒழுங்குக்கு சம்பந்தப்பட்ட ஜோதிடரே முழுப் பொறுப்பாவார்.'
                      : 'All horoscope, prasannam, matchmaking, and numerology outputs generated by AstroJit are purely based on mathematical and astronomical calculations, and AstroJit is not responsible for the generated results or predictions. Astrologers are independently responsible for their interpretations, consultation advice, and appointment commitments with clients.'}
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
                      ? 'AstroJit சந்தையில் விற்பனையாளர்கள் (Vendors) பட்டியலிடும் அனைத்துப் பொருட்கள், பூஜை சாமான்கள், ரத்தினங்கள் மற்றும் சேவைகளின் தரம், உண்மைத்தன்மை, விலை, டெலிவரி, உத்தரவாதம், திரும்பப் பெறுதல் (Returns/Refunds) மற்றும் சேவை தொடர்பான அனைத்துப் பிரச்சினைகளுக்கும் விற்பனையாளரே (Vendor) முழுப் பொறுப்பாவார். விற்பனையாளர் பொருட்கள் அல்லது சேவைகள் தொடர்பான எதற்கும் AstroJit மற்றும் அதன் சேவைகள் பொறுப்பேற்காது.'
                      : 'All products, puja items, gemstones, yantras, and services listed or sold by Vendors on AstroJit are solely and fully the responsibility of the respective Vendor. As a Vendor, you are 100% responsible for product quality, authenticity, pricing, packaging, delivery, warranties, returns, refunds, and any service-related issues or customer disputes. AstroJit and its platform services are not responsible or liable for anything related to Vendor products or services.'}
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <h3 className="font-black text-stone-900 dark:text-stone-100">
                  {isTa ? 'கணக்கு & பாதுகாப்பு விதிகள்' : 'Account Security & Compliance'}
                </h3>
                <p>
                  {isTa
                    ? 'உங்கள் உள்நுழைவு விவரங்களைப் பாதுகாப்பாக வைத்திருப்பதும், சரியான தகவல்களை உள்ளிடுவதும் பயனரின் பொறுப்பாகும்.'
                    : 'You are responsible for safeguarding your login credentials and ensuring all submitted profile, birth, or business details are accurate and lawful.'}
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '1. சேகரிக்கப்படும் தகவல்கள்' : '1. Information Collected'}
                </h3>
                <p>
                  {isVendor
                    ? (isTa
                        ? 'விற்பனையாளர் பெயர், கடை/நிறுவனப் பெயர், மொபைல் எண், முகவரி மற்றும் பட்டியலிடப்படும் பொருட்களின் விவரங்கள் சந்தை சேவைக்காக சேகரிக்கப்படுகின்றன.'
                        : 'We collect your vendor name, store/business name, mobile number, address, and product catalog details to manage your storefront and customer orders.')
                    : isAstrologer
                      ? (isTa
                          ? 'ஜோதிடர் பெயர், மொபைல் எண், முகவரி, அனுபவம், ரெஃபரல் குறியீடு மற்றும் வாடிக்கையாளர் ஜாதகக் குறிப்புகள் ஆலோசனைச் சேவைக்காக சேகரிக்கப்படுகின்றன.'
                          : 'We collect your astrologer profile, mobile number, location, consultation availability, and referral details to manage client horoscopes and appointments.')
                      : (isTa
                          ? 'உங்கள் பெயர், மொபைல் எண், பாலினம், பிறந்த தேதி, நேரம் மற்றும் பிறந்த இடம் ஆகியவை ஜாதகம், பொருத்தம் மற்றும் எண் கணிதக் கணக்கீடுகளுக்காக மட்டுமே சேகரிக்கப்படுகின்றன.'
                          : 'We collect your name, mobile number, gender, birth date, birth time, and birth place solely to compute horoscopes, matchmaking, numerology, and manage bookings.')}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '2. தரவுப் பாதுகாப்பு' : '2. Data Usage & Protection'}
                </h3>
                <p>
                  {isTa
                    ? 'உங்கள் தகவல்கள் மூன்றாம் தரப்பினருக்கு விற்கப்படாது. கடவுச்சொற்கள் பாதுகாப்பான முறையில் (bcrypt hashing) சேமிக்கப்படுகின்றன.'
                    : 'Your personal and business information is never sold to third parties. Passwords are stored using secure encryption, and access is strictly role-protected.'}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-black text-[#7A1A22] dark:text-amber-300">
                  {isTa ? '3. தொடர்பு & உரிமைகள்' : '3. Support & Data Rights'}
                </h3>
                <p>
                  {isTa
                    ? 'தரவு திருத்தம் அல்லது கணக்கு நீக்கத்திற்கு Feedback & Support அல்லது support@astrojit.co.in மூலம் தொடர்பு கொள்ளலாம்.'
                    : 'You may request profile updates or account deletion at any time via the Feedback & Support desk or support@astrojit.co.in.'}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 bg-stone-50 dark:bg-stone-900 border-t border-stone-200 dark:border-stone-800 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1218] text-amber-100 text-xs font-bold cursor-pointer"
          >
            {isTa ? 'மூடு (Close)' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
