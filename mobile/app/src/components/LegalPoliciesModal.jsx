import React, { useState, useEffect, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X, ShieldCheck, FileText, Receipt } from 'lucide-react';
import { useLang } from '@shared/i18n';

const LegalPolicyModal = lazy(() => import('@shared/components/LegalPolicyModal'));

/**
 * Full-screen portal wrapper for Astrojit Legal Policies (Terms, Privacy, Refund & Vedic Disclaimer).
 * Renders into document.body at z-[130] so it always sits cleanly above top & bottom navigation bars.
 */
export default function LegalPoliciesModal({ initialTab = 'terms', roleScope = 'all', onClose }) {
  const { lang, tr } = useLang();
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  if (!initialTab || typeof document === 'undefined') return null;

  if (tab === 'disclaimer') {
    return createPortal(
      <div
        className="fixed inset-0 z-[130] flex items-center justify-center bg-black/65 backdrop-blur-xs p-3 sm:p-5"
        onClick={onClose}
      >
        <div
          className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl border border-amber-300 dark:border-stone-700 bg-white dark:bg-[#1A1512] shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-[#7A1A22] to-[#5E1218] text-amber-100 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 shrink-0 text-amber-300" />
              <div>
                <h2 className="text-sm font-black">
                  {tr('Astrological & Platform Disclaimer', 'ஜோதிட & தளப் பொறுப்புத் துறப்பு')}
                </h2>
                <p className="text-[10.5px] text-amber-200/85">
                  Astrojit • Jishnu Infotech Private Limited
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-amber-100"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick switcher to Terms / Privacy / Refund */}
          <div className="px-4 py-2.5 bg-[#FAF3E0] dark:bg-[#241B17] border-b border-amber-200 dark:border-stone-800 flex flex-wrap gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setTab('terms')}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 flex items-center gap-1"
            >
              <FileText className="w-3 h-3" /> {tr('Terms & Conditions', 'விதிமுறைகள்')}
            </button>
            <button
              type="button"
              onClick={() => setTab('privacy')}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 flex items-center gap-1"
            >
              <ShieldCheck className="w-3 h-3" /> {tr('Privacy Policy', 'தனியுரிமை')}
            </button>
            <button
              type="button"
              onClick={() => setTab('refund')}
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-white dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-300 dark:border-stone-700 flex items-center gap-1"
            >
              <Receipt className="w-3 h-3" /> {tr('Refund Policy', 'பணம் திரும்ப')}
            </button>
            <button
              type="button"
              className="px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-[#7A1A22] text-amber-100 border-[#7A1A22] flex items-center gap-1"
            >
              <AlertTriangle className="w-3 h-3" /> {tr('Disclaimer', 'பொறுப்புத் துறப்பு')}
            </button>
          </div>

          {/* Body */}
          <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-950 dark:text-amber-200 font-semibold">
              {tr(
                'Astrojit provides Vedic astrology calculations (Thirukanitha Panchangam, Horoscope, Match Making, Numerology, Muhurtham, Prasannam, and Guidance) strictly for informational, cultural, and spiritual guidance purposes.',
                'Astrojit வழங்கும் திருக்கணித பஞ்சாங்கம், ஜாதகம், திருமணப் பொருத்தம், எண் கணிதம், முகூர்த்தம், பிரசன்னம் மற்றும் வழிகாட்டல் சேவைகள் தகவல், கலாச்சார மற்றும் ஆன்மீக வழிகாட்டலுக்காக மட்டுமே.'
              )}
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-[#7A1A22] dark:text-amber-400">
                1. {tr('Not a Substitute for Professional Advice', 'தொழில்முறை ஆலோசனைக்கு மாற்று அல்ல')}
              </h3>
              <p>
                {tr(
                  'Astrological interpretations, Medical Astrology insights, Career/Business/Education guidance, and Pariharam suggestions are based on traditional Vedic texts and mathematical ephemeris. They do NOT constitute medical, legal, financial, or psychiatric advice. Always consult qualified doctors, lawyers, or licensed advisors for critical health, legal, or financial decisions.',
                  'ஜோதிடப் பலன்கள், மருத்துவ ஜோதிடம், தொழில்/கல்வி வழிகாட்டல் மற்றும் பரிகாரங்கள் பாரம்பரிய வேத நூல்களின் அடிப்படையில் வழங்கப்படுகின்றன. இவை மருத்துவ, சட்ட அல்லது நிதி ஆலோசனைக்கு மாற்று அல்ல.'
                )}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-[#7A1A22] dark:text-amber-400">
                2. {tr('Accuracy of Birth Details', 'பிறந்த விவரங்களின் துல்லியம்')}
              </h3>
              <p>
                {tr(
                  'All planetary positions, D1–D60 divisional charts, Dasha timelines, and Ashtakavarga bindus depend entirely on the accuracy of the Date, Time, and Place of Birth entered by the user or astrologer.',
                  'அனைத்து கிரக நிலைகளும், வர்க்கச் சக்கரங்களும், தசா புக்திகளும் பயனர் வழங்கும் பிறந்த தேதி, நேரம் மற்றும் இடத்தின் துல்லியத்தைப் பொறுத்தது.'
                )}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-[#7A1A22] dark:text-amber-400">
                3. {tr('Independent Astrologers & Vendors', 'சுயாதீன ஜோதிடர்கள் & விற்பனையாளர்கள்')}
              </h3>
              <p>
                {tr(
                  'Consultations booked through Astrojit are conducted by independent verified astrologers. Jishnu Infotech Private Limited provides the technology platform and does not guarantee specific life outcomes or predictions.',
                  'Astrojit வழியாக முன்பதிவு செய்யப்படும் ஆலோசனைகள் சுயாதீன ஜோதிடர்களால் வழங்கப்படுகின்றன. ஜிஷ்ணு இன்போடெக் பிரைவேட் லிமிடெட் தொழில்நுட்பத் தளத்தை மட்டுமே வழங்குகிறது.'
                )}
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-black text-[#7A1A22] dark:text-amber-400">
                4. {tr('Contact & Grievance Support', 'தொடர்பு & உதவி')}
              </h3>
              <p>
                Email: <strong>support@astrojit.co.in</strong> • Website: <strong>https://astrojit.co.in</strong>
              </p>
            </div>
          </div>

          <div className="px-4 py-3 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-[#14100E] flex justify-end shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#7A1A22] text-amber-100 text-xs font-extrabold"
            >
              {tr('I Understand & Close', 'புரிந்தது, மூடு')}
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  }

  return createPortal(
    <div className="relative z-[130]">
      <Suspense fallback={null}>
        <LegalPolicyModal initialTab={tab} roleScope={roleScope} onClose={onClose} />
      </Suspense>
    </div>,
    document.body
  );
}
