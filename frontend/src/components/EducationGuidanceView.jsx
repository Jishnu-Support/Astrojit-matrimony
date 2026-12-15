import React, { useMemo, useState, useEffect } from 'react';
import {
  GraduationCap, BookOpen, Brain, Globe2, Award, Compass, Clock,
  ShieldAlert, Sparkles, Printer, CheckCircle2, BarChart3, Target,
  Layers, FlaskConical, Stethoscope, Calculator, Scale
} from 'lucide-react';
import { RASHIS } from '../utils/thirukanithaEngine';
import { printElementById } from '../utils/printHelper';
import { useAuth } from '../context/AuthContext';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import NorthIndianChartGrid from './NorthIndianChartGrid';
import GuidanceExtrasPanel from './GuidanceExtrasPanel';

const SIGN_LORDS = [
  'mars', 'venus', 'mercury', 'moon', 'sun', 'mercury',
  'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'
];

const SOUTH_CELLS = [
  { row: 0, col: 0, rasi: 11 },
  { row: 0, col: 1, rasi: 0 },
  { row: 0, col: 2, rasi: 1 },
  { row: 0, col: 3, rasi: 2 },
  { row: 1, col: 3, rasi: 3 },
  { row: 2, col: 3, rasi: 4 },
  { row: 3, col: 3, rasi: 5 },
  { row: 3, col: 2, rasi: 6 },
  { row: 3, col: 1, rasi: 7 },
  { row: 3, col: 0, rasi: 8 },
  { row: 2, col: 0, rasi: 9 },
  { row: 1, col: 0, rasi: 10 },
];

const SHORT_PLANET_TA = {
  lagna: 'லக்', sun: 'சூரி', moon: 'சந்', mars: 'செவ்', mercury: 'புத',
  jupiter: 'குரு', venus: 'சுக்', saturn: 'சனி', rahu: 'ராகு', ketu: 'கேது', mandi: 'மாந்',
};
const SHORT_PLANET_EN = {
  lagna: 'Asc', sun: 'Sun', moon: 'Moo', mars: 'Mar', mercury: 'Mer',
  jupiter: 'Jup', venus: 'Ven', saturn: 'Sat', rahu: 'Rah', ketu: 'Ket', mandi: 'Man',
};

const PLANET_EDU_PROFILES = {
  sun: {
    en: 'Sun', ta: 'சூரியன்',
    fieldEn: 'Medicine, Administration, Political Science & Physics',
    fieldTa: 'மருத்துவம், பொது நிர்வாகம், அரசியல் அறிவியல் & இயற்பியல்',
    degreesEn: ['MBBS / Medicine & Healthcare Admin', 'Public Administration / UPSC / Civil Services', 'Physics, Aerospace & Government Law', 'Executive Management (BBA / MBA)'],
    degreesTa: ['மருத்துவம் (MBBS) & சுகாதார நிர்வாகம்', 'பொது நிர்வாகம் / IAS / IPS / UPSC', 'இயற்பியல், விண்வெளி & அரசுச் சட்டம்', 'நிர்வாக மேலாண்மை (BBA / MBA)'],
    styleEn: 'Focused, ambitious learner who performs best with clear goals and leadership recognition.',
    styleTa: 'தெளிவான இலக்கும் தன்னம்பிக்கையும் இருந்தால் மிக உயர்ந்த மதிப்பெண் பெறுவார்.',
    remedyEn: 'Recite Gayatri Mantra or Aditya Hridayam in the morning and study facing East.',
    remedyTa: 'காலை காயத்ரி மந்திரம் / ஆதித்ய ஹ்ருதயம் பாராயணம் & கிழக்கு நோக்கிப் படித்தல்.',
    studyDirEn: 'East', studyDirTa: 'கிழக்கு',
    luckyDayEn: 'Sunday', luckyDayTa: 'ஞாயிறு',
  },
  moon: {
    en: 'Moon', ta: 'சந்திரன்',
    fieldEn: 'Psychology, Biology, Nursing, Hospitality & Humanities',
    fieldTa: 'உளவியல், உயிரியல், செவிலியர், விருந்தோம்பல் & கலைத் துறை',
    degreesEn: ['Psychology, Counselling & Social Sciences', 'Nursing, Nutrition, Pharmacy & Biology', 'Hotel Management, Tourism & Marine Studies', 'Literature, Journalism & Mass Communication'],
    degreesTa: ['உளவியல் & சமூக அறிவியல்', 'செவிலியர், ஊட்டச்சத்து & உயிரியல்', 'ஹோட்டல் மேலாண்மை & கடல்சார் கல்வி', 'இலக்கியம், இதழியல் & மக்கள் தொடர்பு'],
    styleEn: 'Imaginative, empathetic learner with strong visual & emotional memory; needs calm study space.',
    styleTa: 'கற்பனை வளமும் நினைவாற்றலும் அதிகம்; அமைதியான சூழலில் மிகச் சிறப்பாகப் படிப்பார்.',
    remedyEn: 'Practice 5 minutes of calm breathing before study and worship Goddess Saraswati / Parvati.',
    remedyTa: 'படிப்பதற்கு முன் 5 நிமிடம் தியானம் & சரஸ்வதி / அம்பிகை வழிபாடு.',
    studyDirEn: 'North-West / East', studyDirTa: 'வடமேற்கு / கிழக்கு',
    luckyDayEn: 'Monday', luckyDayTa: 'திங்கள்',
  },
  mars: {
    en: 'Mars', ta: 'செவ்வாய்',
    fieldEn: 'Engineering, Surgery, Robotics, Defence & Mathematics',
    fieldTa: 'பொறியியல், அறுவை சிகிச்சை, ரோபாட்டிக்ஸ், பாதுகாப்பு & கணிதம்',
    degreesEn: ['B.E / B.Tech (Mechanical, Civil, ECE, Robotics)', 'Surgery, Orthopedics & Sports Medicine', 'Architecture, Metallurgy & Industrial Design', 'NDA / Defence Academies & Police Services'],
    degreesTa: ['பொறியியல் (B.E/B.Tech — மெக்கானிக்கல், சிவில், ECE)', 'அறுவை சிகிச்சை & விளையாட்டு மருத்துவம்', 'கட்டிடக்கலை & தொழில்துறை வடிவமைப்பு', 'பாதுகாப்பு / NDA / ராணுவ கல்வி'],
    styleEn: 'Energetic, competitive problem-solver who excels in practical labs, math, and timed exams.',
    styleTa: 'போட்டி உணர்வும் வேகமும் கொண்டவர்; கணிதம் மற்றும் செய்முறைப் பாடங்களில் சிறந்து விளங்குவார்.',
    remedyEn: 'Worship Lord Murugan (Skanda) on Tuesdays and channel energy into structured daily timetables.',
    remedyTa: 'செவ்வாய்க்கிழமை முருகப்பெருமான் வழிபாடு & ஒழுங்கான தினசரி படிப்பு அட்டவணை.',
    studyDirEn: 'East / South', studyDirTa: 'கிழக்கு / தெற்கு',
    luckyDayEn: 'Tuesday', luckyDayTa: 'செவ்வாய்',
  },
  mercury: {
    en: 'Mercury', ta: 'புதன்',
    fieldEn: 'Computer Science, IT, Commerce, CA, Data Science & Communication',
    fieldTa: 'கணினி அறிவியல், ஐடி, வணிகவியல், CA, தரவு அறிவியல் & தகவல் தொடர்பு',
    degreesEn: ['Computer Science, AI, Data Science & IT', 'B.Com, Chartered Accountancy (CA), CFA & Finance', 'Mathematics, Statistics & Economics', 'Mass Media, Languages, Digital Marketing & Law'],
    degreesTa: ['கணினி அறிவியல், AI, தரவு அறிவியல் & ஐடி', 'B.Com, பட்டய கணக்காளர் (CA), CFA & நிதி', 'கணிதம், புள்ளியியல் & பொருளாதாரம்', 'மொழிகள், ஊடகம் & டிஜிட்டல் மார்க்கெட்டிங்'],
    styleEn: 'Sharp logical thinker with rapid grasping power, analytical agility, and strong exam technique.',
    styleTa: 'கூர்மையான புத்திசாலித்தனம், வேகமாகப் புரிந்துகொள்ளும் திறன் & கணித அறிவு.',
    remedyEn: 'Worship Lord Hayagriva / Vishnu on Wednesdays and maintain neat written study notes.',
    remedyTa: 'புதன்கிழமை ஸ்ரீ ஹயக்ரீவர் / விஷ்ணு வழிபாடு & எழுதிப் பழகும் படிப்பு முறை.',
    studyDirEn: 'North', studyDirTa: 'வடக்கு',
    luckyDayEn: 'Wednesday', luckyDayTa: 'புதன்',
  },
  jupiter: {
    en: 'Jupiter', ta: 'குரு',
    fieldEn: 'Law, Finance, Teaching, Research, Philosophy & Management',
    fieldTa: 'சட்டம், நிதி, கல்வி, ஆராய்ச்சி, தத்துவம் & மேலாண்மை',
    degreesEn: ['LLB / LLM (Law & Judicial Services)', 'MBA Finance, Economics & Banking', 'M.Ed, PhD, Academia & University Teaching', 'Life Sciences, Medicine & Vedic / Sanskrit Studies'],
    degreesTa: ['சட்டம் (LLB / LLM) & நீதித்துறை', 'MBA நிதி, பொருளாதாரம் & வங்கித் துறை', 'முனைவர் பட்டம் (PhD) & பேராசிரியர் கல்வி', 'உயிரியல், மருத்துவம் & வேத கல்வி'],
    styleEn: 'Deep conceptual thinker who grasps root principles and excels in higher degrees & research.',
    styleTa: 'ஆழமான புரிதல் திறன் கொண்டவர்; உயர்கல்வி மற்றும் ஆராய்ச்சிப் படிப்புகளில் மிகச் சிறந்து விளங்குவார்.',
    remedyEn: 'Worship Lord Dakshinamurthy on Thursdays and seek blessings from teachers and elders.',
    remedyTa: 'வியாழக்கிழமை தட்சிணாமூர்த்தி வழிபாடு & ஆசிரியர்கள் / பெரியோர்களின் ஆசி பெறுதல்.',
    studyDirEn: 'North-East', studyDirTa: 'வடகிழக்கு',
    luckyDayEn: 'Thursday', luckyDayTa: 'வியாழன்',
  },
  venus: {
    en: 'Venus', ta: 'சுக்கிரன்',
    fieldEn: 'Architecture, Design, Media, Biotech, Fashion & Diplomacy',
    fieldTa: 'கட்டிடக்கலை, வடிவமைப்பு, ஊடகம், பயோடெக், பேஷன் & கலைத்துறை',
    degreesEn: ['B.Arch (Architecture) & Interior / UI-UX Design', 'Fashion Design, Fine Arts, Music & Film Studies', 'Biotechnology, Dermatology & Cosmetic Science', 'Hotel Management, Luxury MBA & International Relations'],
    degreesTa: ['கட்டிடக்கலை (B.Arch) & UI/UX, உள்துறை வடிவமைப்பு', 'பேஷன் டிசைன், இசை, நுண்கலை & திரைப்படக் கல்வி', 'பயோடெக்னாலஜி & அழகுசாதன அறிவியல்', 'ஹோட்டல் மேலாண்மை & சர்வதேச உறவுகள்'],
    styleEn: 'Creative, aesthetic learner who thrives through diagrams, projects, design, and presentations.',
    styleTa: 'படைப்பாற்றலும் அழகியல் உணர்வும் கொண்டவர்; படங்கள் & செய்முறைத் திட்டங்கள் மூலம் சிறப்பாகக் கற்பார்.',
    remedyEn: 'Worship Goddess Saraswati / Mahalakshmi on Fridays and keep the study desk clean and inspiring.',
    remedyTa: 'வெள்ளிக்கிழமை சரஸ்வதி / மகாலட்சுமி வழிபாடு & படிக்கும் மேசையை சுத்தமாக வைத்தல்.',
    studyDirEn: 'South-East / North', studyDirTa: 'தென்கிழக்கு / வடக்கு',
    luckyDayEn: 'Friday', luckyDayTa: 'வெள்ளி',
  },
  saturn: {
    en: 'Saturn', ta: 'சனி',
    fieldEn: 'Mechanical / Civil Engineering, Law, Geology, History & Systems',
    fieldTa: 'இயந்திரவியல் / சிவில் பொறியியல், சட்டம், புவியியல், வரலாறு & அமைப்பு அறிவியல்',
    degreesEn: ['Mechanical, Civil, Mining & Industrial Engineering', 'Law, Public Policy, History & Archaeology', 'Systems Engineering, Cloud & Cybersecurity', 'Agriculture, Environmental Science & Supply Chain'],
    degreesTa: ['மெக்கானிக்கல், சிவில் & சுரங்கப் பொறியியல்', 'சட்டம், வரலாறு & தொல்லியல்', 'கணினி அமைப்பு & சைபர் பாதுகாப்பு', 'விவசாய அறிவியல் & சுற்றுச்சூழல் பொறியியல்'],
    styleEn: 'Methodical, persistent learner with strong long-term retention through consistent daily revision.',
    styleTa: 'விடாமுயற்சியும் பொறுமையும் கொண்டவர்; தினசரி தொடர் திருப்புதலால் ஆழமான அறிவு பெறுவார்.',
    remedyEn: 'Follow a disciplined daily revision schedule and pray to Lord Hanuman / Hayagriva on Saturdays.',
    remedyTa: 'சனிக்கிழமை ஆஞ்சநேயர் / ஹயக்ரீவர் வழிபாடு & தினசரி ஒழுங்கான திருப்புதல் பழக்கம்.',
    studyDirEn: 'West / North', studyDirTa: 'மேற்கு / வடக்கு',
    luckyDayEn: 'Saturday', luckyDayTa: 'சனி',
  },
  rahu: {
    en: 'Rahu', ta: 'ராகு',
    fieldEn: 'AI & Emerging Tech, Foreign Studies, Aviation, Pharma & Media',
    fieldTa: 'AI & நவீன தொழில்நுட்பம், வெளிநாட்டுக் கல்வி, விமானவியல், பார்மா & ஊடகம்',
    degreesEn: ['Artificial Intelligence, Robotics & Quantum Tech', 'Foreign University MS / MBA & Global Business', 'Aviation, Electronics & Telecommunications', 'Pharmacy, Chemical Engineering & Digital Media'],
    degreesTa: ['செயற்கை நுண்ணறிவு (AI) & ரோபாட்டிக்ஸ்', 'வெளிநாட்டுப் பல்கலைக்கழக MS / MBA', 'விமானவியல் & மின்னணுவியல்', 'மருந்தியல் (Pharmacy) & டிஜிட்டல் ஊடகம்'],
    styleEn: 'Curious, unconventional thinker who loves modern tech, research, and global exposure.',
    styleTa: 'நவீன தொழில்நுட்பம் & புதுமையான துறைகளில் ஆர்வமும் ஆராய்ச்சித் திறனும் கொண்டவர்.',
    remedyEn: 'Minimize digital/phone distractions during study hours and pray to Goddess Saraswati / Durga.',
    remedyTa: 'படிக்கும் நேரத்தில் மொபைல் கவனச்சிதறலைத் தவிர்த்தல் & சரஸ்வதி / துர்க்கை வழிபாடு.',
    studyDirEn: 'North / East', studyDirTa: 'வடக்கு / கிழக்கு',
    luckyDayEn: 'Wednesday / Saturday', luckyDayTa: 'புதன் / சனி',
  },
  ketu: {
    en: 'Ketu', ta: 'கேது',
    fieldEn: 'Pure Math, Coding, Research/PhD, Ayurveda & Deep Specialization',
    fieldTa: 'கணிதம், கணினி நிரலாக்கம், ஆராய்ச்சி / PhD, ஆயுர்வேதம் & நுண் கல்வி',
    degreesEn: ['Pure Mathematics, Theoretical Physics & Algorithms', 'Cybersecurity, Embedded Systems & Coding', 'Ayurveda, Siddha, Microsurgery & Research PhD', 'Philosophy, Vedic Astrology & Classical Languages'],
    degreesTa: ['உயர் கணிதம், இயற்பியல் & கணினி நிரலாக்கம்', 'சைபர் பாதுகாப்பு & நுண் மின்னணுவியல்', 'ஆயுர்வேதம், சித்தா & ஆராய்ச்சி PhD', 'தத்துவம், ஜோதிடம் & செம்மொழி ஆய்வு'],
    styleEn: 'Intensely intuitive, deep-focus specialist who excels in independent research and technical depth.',
    styleTa: 'ஆழ்ந்த கவனமும் நுண்ணறிவும் கொண்டவர்; ஆராய்ச்சி மற்றும் சிறப்புப் பாடங்களில் சிறந்து விளங்குவார்.',
    remedyEn: 'Recite Ganesha Stotram before exams to remove mental blocks and sharpen clarity.',
    remedyTa: 'தேர்வுக்கு முன் விநாயகர் துதி பாராயணம் மனத் தெளிவையும் நினைவாற்றலையும் அதிகரிக்கும்.',
    studyDirEn: 'North-East', studyDirTa: 'வடகிழக்கு',
    luckyDayEn: 'Tuesday / Thursday', luckyDayTa: 'செவ்வாய் / வியாழன்',
  },
};

function EducationSouthIndianChart({ title, subtitle, chartBoxes, lagnaRasi, house4Rasi, house5Rasi, house9Rasi, isTa }) {
  const byRasi = useMemo(() => {
    const map = {};
    (chartBoxes || []).forEach((b) => {
      map[b.rasi] = b.occupants || [];
    });
    return map;
  }, [chartBoxes]);

  return (
    <div className="w-full max-w-[330px] print:max-w-[270px] mx-auto border-2 border-indigo-900/30 dark:border-indigo-700/50 rounded-xl overflow-hidden bg-white dark:bg-[#1A1412] shadow-2xs">
      <div className="grid grid-cols-4 grid-rows-4 w-full aspect-square text-[11px] leading-tight">
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            if ((r === 1 || r === 2) && (c === 1 || c === 2)) {
              if (r === 1 && c === 1) {
                return (
                  <div
                    key="center"
                    className="col-span-2 row-span-2 flex flex-col items-center justify-center bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-900/20 dark:border-indigo-700/30 p-2 text-center"
                  >
                    <span className="font-black text-xs text-indigo-900 dark:text-amber-300">{title}</span>
                    {subtitle && (
                      <span className="text-[10px] font-semibold text-stone-600 dark:text-stone-400 mt-0.5">{subtitle}</span>
                    )}
                    <div className="mt-1.5 flex flex-wrap justify-center gap-1 text-[8.5px] font-bold">
                      <span className="px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">4H</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">5H</span>
                      <span className="px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300">9H</span>
                    </div>
                  </div>
                );
              }
              return null;
            }
            const cell = SOUTH_CELLS.find((x) => x.row === r && x.col === c);
            if (!cell) return null;
            const occ = byRasi[cell.rasi] || [];
            const isAsc = cell.rasi === lagnaRasi;
            const is4 = cell.rasi === house4Rasi;
            const is5 = cell.rasi === house5Rasi;
            const is9 = cell.rasi === house9Rasi;
            return (
              <div
                key={`${r}-${c}`}
                className={`border border-indigo-900/20 dark:border-indigo-700/30 p-1 flex flex-col justify-between overflow-hidden ${
                  is5
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                    : is9
                    ? 'bg-indigo-50/80 dark:bg-indigo-950/30'
                    : is4
                    ? 'bg-amber-50/80 dark:bg-amber-950/25'
                    : ''
                }`}
              >
                <div className="flex flex-wrap gap-0.5">
                  {occ.map((p, idx) => {
                    const pid = typeof p === 'string' ? p : p.id;
                    const label = isTa ? (SHORT_PLANET_TA[pid] || pid) : (SHORT_PLANET_EN[pid] || pid);
                    const isLagna = pid === 'lagna';
                    return (
                      <span
                        key={idx}
                        className={`px-1 rounded text-[9.5px] font-bold ${
                          isLagna ? 'bg-indigo-800 text-amber-100' : 'text-slate-900 dark:text-stone-100'
                        }`}
                      >
                        {label}
                      </span>
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-[8px] font-bold text-stone-500 dark:text-stone-400">
                  <span>{is5 ? '5H' : is9 ? '9H' : is4 ? '4H' : isAsc ? '1H' : ''}</span>
                  <span>{isTa ? RASHIS[cell.rasi]?.ta?.slice(0, 3) : RASHIS[cell.rasi]?.en?.slice(0, 3)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function EducationGuidanceView({ horoscope, birthData, lang = 'en' }) {
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const letterhead = useMemo(() => getInitialLetterhead(user, isTa), [user, isTa]);
  const [chartStyle, setChartStyle] = useState(() => birthData?.chartStyle || 'south');

  useEffect(() => {
    if (birthData?.chartStyle) setChartStyle(birthData.chartStyle);
  }, [birthData?.chartStyle]);

  const analysis = useMemo(() => {
    if (!horoscope) return null;
    const summary = horoscope.summary || {};
    const planets = horoscope.planets || [];
    const byId = {};
    planets.forEach((p) => {
      if (p?.id) byId[p.id] = p;
    });

    const lagnaRasi = summary.lagnaRasi ?? byId.lagna?.rasi ?? 0;
    const houseRasi = (h) => (lagnaRasi + h - 1) % 12;
    const houseLord = (h) => SIGN_LORDS[houseRasi(h)];
    const houseOfRasi = (r) => ((r - lagnaRasi + 12) % 12) + 1;

    const savArray = horoscope.ashtakavarga?.sav || horoscope.ashtakavarga?.sarvashtakavarga || [];
    const getSavBindus = (rasiIdx) => {
      const val = savArray[rasiIdx];
      return typeof val === 'number' ? val : 28;
    };

    const dignityScore = (p) => {
      if (!p) return 56;
      const k = String(p.dignityKey || '').toLowerCase();
      if (k === 'utcha' || k === 'exalted') return 95;
      if (k === 'moolatrikona' || k === 'aatchi' || k === 'own') return 86;
      if (k === 'natpu' || k === 'friend') return 74;
      if (k === 'samam' || k === 'neutral') return 58;
      if (k === 'pagai' || k === 'enemy') return 42;
      if (k === 'neecham' || k === 'debilitated') return 28;
      return 60;
    };

    // 6 Core Education Houses (4th, 5th, 9th, 2nd, 6th, 12th)
    const eduHouseDefs = [
      { h: 4, roleEn: 'Vidya Sthana — Schooling, Core Foundations & UG Degree', roleTa: 'வித்யா ஸ்தானம் — பள்ளி, அடிப்படை & இளங்கலை கல்வி' },
      { h: 5, roleEn: 'Buddhi Sthana — Intellect, Memory, Creativity & Aptitude', roleTa: 'புத்தி ஸ்தானம் — அறிவாற்றல், நினைவாற்றல் & திறமை' },
      { h: 9, roleEn: 'Uccha Vidya — Post-Graduation, PhD, Research & Mentors', roleTa: 'உயர்கல்வி ஸ்தானம் — முதுகலை, PhD & ஆராய்ச்சி' },
      { h: 2, roleEn: 'Vak Sthana — Speech, Languages, Retention & Early Learning', roleTa: 'வாக் ஸ்தானம் — பேச்சு, மொழி & நினைவுப் பதிவு' },
      { h: 6, roleEn: 'Spardha Sthana — Competitive Exams (NEET/JEE/UPSC/TNPSC)', roleTa: 'போட்டி ஸ்தானம் — போட்டித் தேர்வு வெற்றி (NEET/JEE/UPSC)' },
      { h: 12, roleEn: 'Videsha Vidya — Foreign Universities & Overseas MS/MBA', roleTa: 'வெளிநாட்டுக் கல்வி — வெளிநாட்டுப் பல்கலைக்கழகம் (MS/MBA)' },
    ];

    const houseAnalysis = eduHouseDefs.map((def) => {
      const rasiIdx = houseRasi(def.h);
      const lordId = SIGN_LORDS[rasiIdx];
      const lordPlanet = byId[lordId];
      const lordHouse = lordPlanet ? houseOfRasi(lordPlanet.rasi) : 1;
      const occupants = planets.filter((p) => p.id !== 'lagna' && p.id !== 'mandi' && p.rasi === rasiIdx);
      const bindus = getSavBindus(rasiIdx);
      const strength = Math.round(Math.min(100, Math.max(28, dignityScore(lordPlanet) * 0.6 + (bindus / 35) * 40)));
      return {
        ...def,
        rasiIdx,
        rasiEn: RASHIS[rasiIdx]?.en || '---',
        rasiTa: RASHIS[rasiIdx]?.ta || '---',
        lordId,
        lordEn: PLANET_EDU_PROFILES[lordId]?.en || lordId,
        lordTa: PLANET_EDU_PROFILES[lordId]?.ta || lordId,
        lordHouse,
        lordSignEn: RASHIS[lordPlanet?.rasi]?.en || '---',
        lordSignTa: RASHIS[lordPlanet?.rasi]?.ta || '---',
        dignityEn: lordPlanet?.dignityEn || 'Neutral',
        dignityTa: lordPlanet?.dignityTa || 'சமம்',
        occupants,
        bindus,
        strength,
      };
    });

    const h4 = houseAnalysis.find((x) => x.h === 4);
    const h5 = houseAnalysis.find((x) => x.h === 5);
    const h9 = houseAnalysis.find((x) => x.h === 9);
    const h2 = houseAnalysis.find((x) => x.h === 2);
    const h6 = houseAnalysis.find((x) => x.h === 6);
    const h12 = houseAnalysis.find((x) => x.h === 12);

    const mercScore = dignityScore(byId.mercury);
    const jupScore = dignityScore(byId.jupiter);
    const marsScore = dignityScore(byId.mars);
    const sunScore = dignityScore(byId.sun);
    const venusScore = dignityScore(byId.venus);
    const moonScore = dignityScore(byId.moon);
    const satScore = dignityScore(byId.saturn);
    const rahuHouse = byId.rahu ? houseOfRasi(byId.rahu.rasi) : 0;

    // Academic Strength Index
    const academicIndex = Math.min(98, Math.max(40, Math.round(
      h4.strength * 0.22 + h5.strength * 0.28 + h9.strength * 0.2 + mercScore * 0.15 + jupScore * 0.15
    )));

    // 4 Academic Stream Suitability Cards
    const engTechScore = Math.min(98, Math.max(35, Math.round(
      marsScore * 0.28 + mercScore * 0.28 + satScore * 0.16 + h5.strength * 0.28 + ([4, 5, 9].includes(rahuHouse) ? 8 : 0)
    )));
    const medicalScore = Math.min(98, Math.max(32, Math.round(
      sunScore * 0.3 + moonScore * 0.22 + marsScore * 0.2 + jupScore * 0.13 + h6.strength * 0.15
    )));
    const commerceScore = Math.min(98, Math.max(35, Math.round(
      mercScore * 0.38 + jupScore * 0.28 + h2.strength * 0.18 + h5.strength * 0.16
    )));
    const artsLawDesignScore = Math.min(98, Math.max(35, Math.round(
      venusScore * 0.32 + jupScore * 0.28 + moonScore * 0.18 + h9.strength * 0.22
    )));

    const streamCards = [
      {
        id: 'eng_tech',
        score: engTechScore,
        titleEn: 'Science, Engineering, IT & Data',
        titleTa: 'அறிவியல், பொறியியல், ஐடி & கணினி',
        icon: FlaskConical,
        reasonEn: `Mercury (${byId.mercury?.dignityEn || 'Neutral'}), Mars (${byId.mars?.dignityEn || 'Neutral'}) & 5th Intellect (${h5.strength}%) power logical & technical mastery.`,
        reasonTa: `புதன், செவ்வாய் & 5-ம் புத்தி வீடு (${h5.strength}%) பொறியியல், கணிதம் & தொழில்நுட்பத் திறனை வழங்குகிறது.`,
      },
      {
        id: 'commerce',
        score: commerceScore,
        titleEn: 'Commerce, CA, Finance & Management',
        titleTa: 'வணிகவியல், CA, நிதி & மேலாண்மை',
        icon: Calculator,
        reasonEn: `Mercury (${byId.mercury?.dignityEn || 'Neutral'}), Jupiter (${byId.jupiter?.dignityEn || 'Neutral'}) & 2nd House (${h2.bindus} Bindus) support numbers, economics & MBA.`,
        reasonTa: `புதன், குரு & 2-ம் தன வீடு (${h2.bindus} பரல்கள்) கணக்கியல், CA, வங்கி & MBA படிப்புகளுக்குச் சாதகம்.`,
      },
      {
        id: 'medical',
        score: medicalScore,
        titleEn: 'Medicine, Biotech & Healthcare',
        titleTa: 'மருத்துவம் (MBBS), பயோடெக் & சுகாதாரம்',
        icon: Stethoscope,
        reasonEn: `Sun (${byId.sun?.dignityEn || 'Neutral'}), Moon, Mars & 6th Healing House (${h6.strength}%) evaluate medical & life-science aptitude.`,
        reasonTa: `சூரியன், சந்திரன், செவ்வாய் & 6-ம் சேவை வீடு (${h6.strength}%) மருத்துவம் மற்றும் உயிரியல் படிப்புக்கான திறனைக் காட்டுகிறது.`,
      },
      {
        id: 'arts_law',
        score: artsLawDesignScore,
        titleEn: 'Law, Civil Services, Arts & Design',
        titleTa: 'சட்டம், IAS/UPSC, கலை & வடிவமைப்பு',
        icon: Scale,
        reasonEn: `Venus (${byId.venus?.dignityEn || 'Neutral'}), Jupiter & 9th Higher Wisdom (${h9.strength}%) favor Law, Architecture, Media & UPSC.`,
        reasonTa: `சுக்கிரன், குரு & 9-ம் உயர்கல்வி வீடு (${h9.strength}%) சட்டம், கட்டிடக்கலை, ஊடகம் & சிவில் சர்வீஸ் படிப்புக்கு ஏற்றது.`,
      },
    ].sort((a, b) => b.score - a.score);

    // D24 Chaturvimsamsa (Siddhamsa) Analysis
    const d24Boxes = horoscope.charts?.D24 || [];
    let d24LagnaRasi = lagnaRasi;
    d24Boxes.forEach((box) => {
      (box.occupants || []).forEach((occ) => {
        const pid = typeof occ === 'string' ? occ : occ.id;
        if (pid === 'lagna') d24LagnaRasi = box.rasi;
      });
    });
    const d24House4Rasi = (d24LagnaRasi + 3) % 12;
    const d24House5Rasi = (d24LagnaRasi + 4) % 12;
    const d24House9Rasi = (d24LagnaRasi + 8) % 12;
    const d24LagnaLord = SIGN_LORDS[d24LagnaRasi];
    const d24FifthLord = SIGN_LORDS[d24House5Rasi];

    // Primary Education-Driving Planets
    const eduDrivers = Array.from(
      new Set([
        h5.lordId,
        h4.lordId,
        h9.lordId,
        ...h5.occupants.map((p) => p.id),
        d24FifthLord,
        d24LagnaLord,
        'mercury',
      ].filter((id) => PLANET_EDU_PROFILES[id]))
    ).slice(0, 4);

    // Vidya & Saraswati Yogas
    const eduYogas = [];
    const kendraTrikona = [1, 2, 4, 5, 7, 9, 10];
    if (
      byId.mercury && byId.jupiter && byId.venus &&
      kendraTrikona.includes(houseOfRasi(byId.mercury.rasi)) &&
      kendraTrikona.includes(houseOfRasi(byId.jupiter.rasi)) &&
      kendraTrikona.includes(houseOfRasi(byId.venus.rasi))
    ) {
      eduYogas.push({
        nameEn: 'Saraswati Vidya Yoga',
        nameTa: 'சரஸ்வதி வித்யா யோகம்',
        descEn: 'Mercury, Jupiter, and Venus are well-placed in Kendras/Trikonas/2nd — classical blessing of eloquence, high intellect, and scholarly distinction.',
        descTa: 'புதன், குரு & சுக்கிரன் கேந்திர/திரிகோண/2-ம் இடங்களில் உள்ளதால் மிக உயர்ந்த கல்வி, அறிவாற்றல் & புலமை கிட்டும்.',
      });
    }
    if (byId.sun && byId.mercury && byId.sun.rasi === byId.mercury.rasi) {
      eduYogas.push({
        nameEn: 'Budhaditya Intellectual Yoga',
        nameTa: 'புதாதித்ய அறிவாற்றல் யோகம்',
        descEn: 'Sun–Mercury conjunction grants sharp analytical memory, quick comprehension, and strong exam performance.',
        descTa: 'சூரியன்–புதன் சேர்க்கை கூர்மையான நினைவாற்றல், வேகமான புரிதல் & சிறந்த தேர்வு மதிப்பெண்களைத் தரும்.',
      });
    }
    if (byId.jupiter && byId.moon) {
      const jFromM = ((byId.jupiter.rasi - byId.moon.rasi + 12) % 12) + 1;
      if ([1, 4, 7, 10].includes(jFromM)) {
        eduYogas.push({
          nameEn: 'Gaja Kesari Wisdom Yoga',
          nameTa: 'கஜகேசரி ஞான யோகம்',
          descEn: 'Jupiter in Kendra from Moon confers calm clarity, strong mentorship, and lasting academic reputation.',
          descTa: 'சந்திரனுக்கு கேந்திரத்தில் குரு இருப்பதால் மனத் தெளிவு, நல்ல ஆசிரியர்களின் வழிகாட்டுதல் & கல்விப் புகழ் கிட்டும்.',
        });
      }
    }
    if (h5.bindus >= 30 || h9.bindus >= 30) {
      eduYogas.push({
        nameEn: `Strong Vidya Ashtakavarga (5H: ${h5.bindus}, 9H: ${h9.bindus} Bindus)`,
        nameTa: `வலுவான கல்வி அஷ்டகவர்க்கம் (5H: ${h5.bindus}, 9H: ${h9.bindus} பரல்கள்)`,
        descEn: 'High Sarvashtakavarga strength in the 5th/9th houses supports top ranks, scholarships, and higher degrees.',
        descTa: '5-ம் / 9-ம் வீடுகளில் அதிக பரல்கள் இருப்பதால் சிறந்த மதிப்பெண், கல்வி உதவித்தொகை & உயர்கல்வி கிட்டும்.',
      });
    }

    // Competitive Exams & Study Abroad Verdict
    const examScore = Math.min(98, Math.max(35, Math.round(h6.strength * 0.35 + h5.strength * 0.25 + sunScore * 0.2 + mercScore * 0.2)));
    const abroadScore = Math.min(98, Math.max(30, Math.round(h9.strength * 0.35 + h12.strength * 0.35 + ([9, 12, 5].includes(rahuHouse) ? 24 : 12))));
    const researchScore = Math.min(98, Math.max(35, Math.round(h9.strength * 0.4 + h5.strength * 0.3 + jupScore * 0.3)));

    // Exact Upcoming Study & Exam Bhukti Windows
    const eduFavorableLords = new Set([h4.lordId, h5.lordId, h9.lordId, h2.lordId, 'mercury', 'jupiter', d24FifthLord]);
    const dashaTable = Array.isArray(horoscope.dashaTable) ? horoscope.dashaTable : [];
    const currentIdx = Math.max(0, dashaTable.findIndex((d) => d.isOngoingToday));
    const activeMdRow = dashaTable[currentIdx] || null;
    const rawBhuktis = Array.isArray(activeMdRow?.bhuktis) ? activeMdRow.bhuktis : [];
    const curBhIdx = Math.max(0, rawBhuktis.findIndex((b) => b.isOngoingToday || !b.isPastToday));
    const upcomingBhuktis = rawBhuktis.slice(curBhIdx, curBhIdx + 6).map((b) => {
      const bObj = b.bhuktiLord && typeof b.bhuktiLord === 'object' ? b.bhuktiLord : null;
      const bKey = String(bObj?.id || '').toLowerCase();
      const isPeak = eduFavorableLords.has(bKey);
      return {
        bKey,
        nameEn: bObj?.nameEn || PLANET_EDU_PROFILES[bKey]?.en || '---',
        nameTa: bObj?.nameTa || PLANET_EDU_PROFILES[bKey]?.ta || '---',
        startDate: b.startDate || '',
        endDate: b.endDate || '',
        isOngoingToday: Boolean(b.isOngoingToday),
        isPeak,
        noteEn: isPeak
          ? 'Peak Academic Window — excellent for board/entrance exams, college admissions, and scholarships.'
          : 'Requires steady daily timetable & avoiding distractions; consistent revision brings solid marks.',
        noteTa: isPeak
          ? 'சிறந்த கல்வி பொற்காலம் — பொதுத்தேர்வு, நுழைவுத்தேர்வு, கல்லூரி சேர்க்கை & உதவித்தொகைக்கு மிகவும் ஏற்றது.'
          : 'கவனச்சிதறலைத் தவிர்த்து தினசரி ஒழுங்கான திருப்புதல் செய்தால் நல்ல மதிப்பெண் பெறலாம்.',
      };
    });

    // Study Obstacles & Focus Alerts
    const obstacles = [];
    if ([4, 5].includes(rahuHouse)) {
      obstacles.push({
        en: `Rahu in ${rahuHouse}H can create digital/screen distraction or sudden stream switches — stick to a structured study schedule and distraction-free desk.`,
        ta: `${rahuHouse}-ம் வீட்டில் ராகு இருப்பதால் மொபைல்/திரை கவனச்சிதறல் ஏற்படலாம்; ஒழுங்கான நேர அட்டவணையுடன் படிக்கவும்.`,
      });
    }
    if (['neecham', 'debilitated', 'pagai', 'enemy'].includes(String(byId[h5.lordId]?.dignityKey || '').toLowerCase())) {
      obstacles.push({
        en: `5th Lord (${h5.lordEn}) needs extra support (${h5.dignityEn}) — practice written mock tests and active recall instead of passive reading.`,
        ta: `5-ம் அதிபதி (${h5.lordTa}) பலம் குறைவாக உள்ளதால் படித்ததை எழுதிப் பார்ப்பதும் மாதிரித் தேர்வுகளும் மிகுந்த பலன் தரும்.`,
      });
    }
    if (horoscope.gocharam?.sadeSati?.isActive) {
      obstacles.push({
        en: `Active Saturn Transit (${horoscope.gocharam.sadeSati.titleEn || 'Sade Sati'}) — avoid last-minute cramming; slow, consistent daily study guarantees strong exam results.`,
        ta: `தற்போதைய சனி பெயர்ச்சி (${horoscope.gocharam.sadeSati.titleTa || 'ஏழரைச் சனி'}) — கடைசி நேரப் படிப்பைத் தவிர்த்து தினசரி சிறிது சிறிதாகப் படித்தால் நிச்சய வெற்றி கிட்டும்.`,
      });
    }
    if (obstacles.length === 0) {
      obstacles.push({
        en: 'Clear, supportive educational foundation with no major Vidya affliction. Maintain consistent revision to unlock peak exam performance.',
        ta: 'கல்வி ஸ்தானம் தெளிவாகவும் வலுவாகவும் உள்ளது. சீரான திருப்புதலும் நல்ல வழிகாட்டுதலும் மிகச் சிறந்த மதிப்பெண்களைத் தரும்.',
      });
    }

    const primaryEduProfile = PLANET_EDU_PROFILES[h5.lordId] || PLANET_EDU_PROFILES.mercury;

    return {
      lagnaRasi,
      academicIndex,
      houseAnalysis,
      h4,
      h5,
      h9,
      h2,
      h6,
      h12,
      d24Boxes,
      d24LagnaRasi,
      d24House4Rasi,
      d24House5Rasi,
      d24House9Rasi,
      d24LagnaLord,
      d24FifthLord,
      streamCards,
      eduDrivers,
      eduYogas,
      examScore,
      abroadScore,
      researchScore,
      upcomingBhuktis,
      obstacles,
      primaryEduProfile,
      currentDasha: summary.currentDashaToday || {},
    };
  }, [horoscope]);

  if (!horoscope || !analysis) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-stone-700 rounded-2xl p-8 text-center space-y-2">
        <GraduationCap className="w-10 h-10 text-indigo-600 mx-auto" />
        <h3 className="text-sm font-black text-slate-900 dark:text-stone-100">
          {isTa ? 'கல்வி வழிகாட்டுதல் (D24 சதுர்விம்சாம்சம்)' : 'Vedic Education Guidance (Vidya Jyotish — D24 Siddhamsa)'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-stone-400">
          {isTa
            ? 'மேலே உள்ள படிவத்தில் மாணவர் பிறந்த விவரங்களை உள்ளிட்டு "ஜாதகம் கணிக்க & பார்க்க" என்பதைக் கிளிக் செய்யவும்.'
            : 'Enter student birth details above and click "Calculate & View Horoscope" to generate the complete D24 Education Guidance dossier.'}
        </p>
      </div>
    );
  }

  const nativeName = birthData?.name || horoscope?.summary?.name || 'Student';
  const handlePrint = () => {
    const safeName = String(nativeName).replace(/\s+/g, '_');
    printElementById('printable-education-guidance', `${safeName}_Education_Guidance_D24_A4`, {
      pageSize: 'A4 portrait',
      pageMargin: '6mm',
      printType: 'education',
    });
  };

  const topStream = analysis.streamCards[0];

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white dark:bg-[#1E1815] border border-indigo-200/80 dark:border-indigo-800/40 rounded-2xl p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-700 to-[#7A1A22] text-amber-100 flex items-center justify-center shadow-xs">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-stone-100">
              {isTa ? 'வேத ஜோதிட கல்வி வழிகாட்டுதல் (D24 சதுர்விம்சாம்சம்)' : 'Vedic Education Guidance & D24 Siddhamsa Dossier'}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              {nativeName} • {isTa ? 'படிப்புப் பிரிவு, உயர்கல்வி, போட்டித் தேர்வு & வெளிநாட்டுக் கல்வி ஆய்வு' : 'Stream Selection, Degrees, Exams, Study Abroad & Exam Timing'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-stone-100 dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-800">
            <button
              type="button"
              onClick={() => setChartStyle('south')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'south' ? 'bg-indigo-600 text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {isTa ? 'தென்னிந்தியா' : 'South Indian'}
            </button>
            <button
              type="button"
              onClick={() => setChartStyle('north')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                chartStyle === 'north' ? 'bg-indigo-600 text-white' : 'text-stone-600 dark:text-stone-400'
              }`}
            >
              {isTa ? 'வடஇந்தியா' : 'North Indian'}
            </button>
          </div>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-700 to-[#7A1A22] hover:from-indigo-800 hover:to-[#5C1017] text-amber-100 text-xs font-bold shadow-sm cursor-pointer inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{isTa ? 'A4 கல்வி அறிக்கை அச்சு / PDF' : 'Print / Save Education A4 PDF'}</span>
          </button>
        </div>
      </div>

      {/* Printable Education Guidance Dossier */}
      <div id="printable-education-guidance" className="space-y-4 text-xs">
        {/* Print-only Studio Letterhead */}
        <div className="hidden print:block border-b-2 border-indigo-900 pb-2 mb-2 text-center">
          <div className="text-[10px] font-bold tracking-widest uppercase text-indigo-800">
            {letterhead?.invocation || (isTa ? '|| ஓம் ஸ்ரீ ஹயக்ரீவாய நமஹ ||' : '|| OM SRI HAYAGRIVAYA NAMAHA ||')}
          </div>
          <div className="text-base font-black text-black mt-0.5">
            {letterhead?.line1 || user?.name || 'ASTROJIT VEDIC ASTROLOGY CENTRE'}
          </div>
          {letterhead?.line2 && <div className="text-[11px] font-semibold text-stone-700">{letterhead.line2}</div>}
          <div className="text-[10px] text-stone-600 mt-0.5">
            {isTa ? 'முழு கல்வி வழிகாட்டுதல் அறிக்கை (D24 சதுர்விம்சாம்சம்)' : 'COMPLETE VEDIC EDUCATION GUIDANCE & D24 SIDDHAMSA REPORT'} • {nativeName} ({birthData?.dob ? formatDobDDMMYYYY(birthData.dob) : ''})
          </div>
        </div>

        {/* EXECUTIVE ACADEMIC HERO BANNER */}
        <div className="bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#5C1219] text-white rounded-2xl p-5 shadow-md space-y-4 break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black uppercase tracking-wider">
                <Target className="w-3 h-3" /> {isTa ? 'சிறந்த கல்விப் பிரிவு' : 'Top Recommended Academic Stream'}
              </span>
              <h2 className="text-lg sm:text-xl font-black text-amber-100 mt-1">
                {isTa ? topStream.titleTa : topStream.titleEn} ({topStream.score}%)
              </h2>
              <p className="text-xs text-indigo-100/85 mt-0.5 max-w-2xl">
                {isTa ? analysis.primaryEduProfile.fieldTa : analysis.primaryEduProfile.fieldEn}
              </p>
            </div>
            <div className="bg-black/25 border border-amber-300/30 rounded-xl px-4 py-2.5 text-center shrink-0">
              <div className="text-[10px] uppercase tracking-wider text-amber-200/80 font-bold">
                {isTa ? 'கல்வி பலம்' : 'Vidya Strength'}
              </div>
              <div className="text-2xl font-black text-amber-300">{analysis.academicIndex}%</div>
              <div className="text-[10px] text-indigo-100/80">5H: {analysis.h5.bindus} {isTa ? 'பரல்கள்' : 'SAV Bindus'}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]">
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? '4-ம் அடிப்படை கல்வி' : '4th Foundation Lord'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.h4.lordTa : analysis.h4.lordEn}</div>
              <div className="text-indigo-100/80 text-[10px]">{analysis.h4.lordHouse}H • {isTa ? analysis.h4.dignityTa : analysis.h4.dignityEn}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? '5-ம் புத்தி அதிபதி' : '5th Intellect Lord'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? analysis.h5.lordTa : analysis.h5.lordEn}</div>
              <div className="text-indigo-100/80 text-[10px]">{analysis.h5.lordHouse}H • {analysis.h5.bindus} {isTa ? 'பரல்கள்' : 'SAV'}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? 'D24 சித்தாம்ச லக்னம்' : 'D24 Siddhamsa Lagna'}</div>
              <div className="font-black text-white mt-0.5">{isTa ? RASHIS[analysis.d24LagnaRasi]?.ta : RASHIS[analysis.d24LagnaRasi]?.en}</div>
              <div className="text-indigo-100/80 text-[10px]">{isTa ? 'D24 5-ம் அதிபதி:' : 'D24 5L:'} {isTa ? PLANET_EDU_PROFILES[analysis.d24FifthLord]?.ta : PLANET_EDU_PROFILES[analysis.d24FifthLord]?.en}</div>
            </div>
            <div className="bg-white/10 rounded-xl p-2.5 border border-white/15">
              <div className="text-amber-200/80 text-[10px] font-bold uppercase">{isTa ? 'நடப்பு தசை–புக்தி' : 'Active Dasha–Bhukti'}</div>
              <div className="font-black text-white mt-0.5 truncate">
                {isTa
                  ? `${analysis.currentDasha.mahadasha?.nameTa || '---'} / ${analysis.currentDasha.bhukti?.nameTa || '---'}`
                  : `${analysis.currentDasha.mahadasha?.nameEn || '---'} / ${analysis.currentDasha.bhukti?.nameEn || '---'}`}
              </div>
              <div className="text-indigo-100/80 text-[10px]">{analysis.currentDasha.endDate ? `Till ${analysis.currentDasha.endDate}` : 'Active'}</div>
            </div>
          </div>
        </div>

        {/* SECTION 1: STREAM & DEGREE SUITABILITY MATRIX */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <BarChart3 className="w-4 h-4 text-indigo-600" />
            <span>{isTa ? '1. கல்விப் பிரிவு பொருத்த அளவு (அறிவியல் / வணிகம் / மருத்துவம் / சட்டம் & கலை)' : '1. Academic Stream Suitability — Science vs. Commerce vs. Medicine vs. Law/Arts'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.streamCards.map((card, idx) => {
              const IconComp = card.icon;
              const barColor = card.score >= 75 ? 'bg-emerald-600' : card.score >= 58 ? 'bg-indigo-600' : 'bg-slate-400';
              return (
                <div
                  key={card.id}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    idx === 0
                      ? 'bg-indigo-50/60 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-700/60'
                      : 'bg-slate-50/70 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-black text-slate-900 dark:text-stone-100">
                      <IconComp className="w-4 h-4 text-indigo-700 dark:text-amber-400 shrink-0" />
                      <span>{isTa ? card.titleTa : card.titleEn}</span>
                      {idx === 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-black uppercase">
                          {isTa ? 'சிறந்தது' : 'TOP FIT'}
                        </span>
                      )}
                    </div>
                    <span className="font-mono font-black text-sm text-indigo-800 dark:text-amber-300">{card.score}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${card.score}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-stone-400 leading-relaxed">
                    {isTa ? card.reasonTa : card.reasonEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 2: SQUARE D1 & D24 SIDDHAMSA EDUCATION CHARTS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>{isTa ? '2. கல்வி கட்டங்கள் — ராசி (D1) & சதுர்விம்சாம்சம் (D24 Siddhamsa)' : '2. Education Charts — Birth Chart (D1) & Chaturvimsamsa (D24 Siddhamsa)'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {chartStyle === 'south' ? (
              <>
                <EducationSouthIndianChart
                  title={isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)'}
                  subtitle={`${isTa ? 'லக்னம்:' : 'Lagna:'} ${isTa ? RASHIS[analysis.lagnaRasi]?.ta : RASHIS[analysis.lagnaRasi]?.en}`}
                  chartBoxes={horoscope.charts?.D1}
                  lagnaRasi={analysis.lagnaRasi}
                  house4Rasi={analysis.h4.rasiIdx}
                  house5Rasi={analysis.h5.rasiIdx}
                  house9Rasi={analysis.h9.rasiIdx}
                  isTa={isTa}
                />
                <EducationSouthIndianChart
                  title={isTa ? 'சதுர்விம்சாம்சம் (D24)' : 'Siddhamsa Chart (D24)'}
                  subtitle={`${isTa ? 'D24 லக்னம்:' : 'D24 Lagna:'} ${isTa ? RASHIS[analysis.d24LagnaRasi]?.ta : RASHIS[analysis.d24LagnaRasi]?.en}`}
                  chartBoxes={analysis.d24Boxes}
                  lagnaRasi={analysis.d24LagnaRasi}
                  house4Rasi={analysis.d24House4Rasi}
                  house5Rasi={analysis.d24House5Rasi}
                  house9Rasi={analysis.d24House9Rasi}
                  isTa={isTa}
                />
              </>
            ) : (
              <>
                <div className="w-full max-w-[330px] print:max-w-[270px] mx-auto aspect-square border-2 border-indigo-900/30 dark:border-indigo-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'ராசி கட்டம் (D1)' : 'Rasi Chart (D1)'}
                    centerSub={isTa ? RASHIS[analysis.lagnaRasi]?.ta : RASHIS[analysis.lagnaRasi]?.en}
                    chartData={horoscope.charts?.D1}
                    lagnaRasi={analysis.lagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
                <div className="w-full max-w-[330px] print:max-w-[270px] mx-auto aspect-square border-2 border-indigo-900/30 dark:border-indigo-700/50 rounded-xl bg-white dark:bg-[#1A1412] p-1.5 flex items-center justify-center overflow-hidden">
                  <NorthIndianChartGrid
                    centerTitle={isTa ? 'சதுர்விம்சாம்சம் (D24)' : 'Siddhamsa Chart (D24)'}
                    centerSub={isTa ? RASHIS[analysis.d24LagnaRasi]?.ta : RASHIS[analysis.d24LagnaRasi]?.en}
                    chartData={analysis.d24Boxes}
                    lagnaRasi={analysis.d24LagnaRasi}
                    isTamil={isTa}
                    fitHeight={true}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {/* SECTION 3: RECOMMENDED DEGREES, SUBJECTS & LEARNING STYLE */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            <span>{isTa ? '3. பொருத்தமான பட்டப்படிப்புகள், பாடங்கள் & கற்றல் பாணி' : '3. Best-Suited Degrees, Subjects & Learning Style'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {analysis.eduDrivers.map((pid, idx) => {
              const prof = PLANET_EDU_PROFILES[pid];
              if (!prof) return null;
              const tag =
                idx === 0
                  ? (isTa ? '5-ம் புத்தி அதிபதி' : '5th Intellect Lord')
                  : pid === analysis.h4.lordId
                  ? (isTa ? '4-ம் வித்யா அதிபதி' : '4th Vidya Lord')
                  : pid === analysis.h9.lordId
                  ? (isTa ? '9-ம் உயர்கல்வி அதிபதி' : '9th Higher-Ed Lord')
                  : (isTa ? 'D24 / துணை கல்வி பலம்' : 'D24 / Supporting Vidya');
              return (
                <div key={pid} className="p-3.5 rounded-xl border border-slate-200 dark:border-stone-800 bg-slate-50/70 dark:bg-stone-900/60 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-900 dark:text-stone-100 text-xs">
                      {isTa ? prof.ta : prof.en} — {isTa ? prof.fieldTa : prof.fieldEn}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-300 text-[9.5px] font-bold shrink-0">
                      {tag}
                    </span>
                  </div>
                  <ul className="space-y-1 text-[11px] text-slate-700 dark:text-stone-300 list-disc list-inside">
                    {(isTa ? prof.degreesTa : prof.degreesEn).map((deg, i) => (
                      <li key={i}>{deg}</li>
                    ))}
                  </ul>
                  <div className="pt-1.5 border-t border-slate-200/80 dark:border-stone-800 text-[10.5px] text-slate-600 dark:text-stone-400">
                    <strong>{isTa ? 'கற்றல் பாணி:' : 'Learning Style:'}</strong> {isTa ? prof.styleTa : prof.styleEn}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Competitive Exams, Higher Studies & Abroad MS Quick Meters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-stone-800">
            {[
              { titleEn: 'Competitive Exams (NEET / JEE / UPSC)', titleTa: 'போட்டித் தேர்வுகள் (NEET / JEE / UPSC)', score: analysis.examScore },
              { titleEn: 'Higher Studies / PG / PhD Research', titleTa: 'முதுகலை / PhD ஆராய்ச்சிப் படிப்பு', score: analysis.researchScore },
              { titleEn: 'Study Abroad (Foreign MS / MBA)', titleTa: 'வெளிநாட்டுக் கல்வி (MS / MBA Abroad)', score: analysis.abroadScore },
            ].map((m, mi) => (
              <div key={mi} className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/50 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-black text-[11px] text-slate-900 dark:text-stone-100">{isTa ? m.titleTa : m.titleEn}</span>
                  <span className="font-mono font-black text-xs text-indigo-700 dark:text-amber-300">{m.score}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-stone-800 overflow-hidden">
                  <div className={`h-full rounded-full ${m.score >= 72 ? 'bg-emerald-600' : m.score >= 55 ? 'bg-indigo-600' : 'bg-amber-500'}`} style={{ width: `${m.score}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION 4: 6 EDUCATION HOUSES TABLE */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Compass className="w-4 h-4 text-indigo-600" />
            <span>{isTa ? '4. ஆறு கல்வி & அறிவு பாவங்கள் (2, 4, 5, 6, 9, 12)' : '4. Six Education & Intellect Houses Analysis (2nd, 4th, 5th, 6th, 9th, 12th)'}</span>
          </h4>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-stone-900 border-b border-slate-200 dark:border-stone-700 text-slate-600 dark:text-stone-400 font-bold">
                  <th className="py-2 px-2.5">{isTa ? 'பாவம்' : 'House'}</th>
                  <th className="py-2 px-2.5">{isTa ? 'ராசி' : 'Sign'}</th>
                  <th className="py-2 px-2.5">{isTa ? 'அதிபதி & நிலை' : 'Lord & Placement'}</th>
                  <th className="py-2 px-2.5">{isTa ? 'உள்ள கிரகங்கள்' : 'Occupants'}</th>
                  <th className="py-2 px-2.5 text-center">{isTa ? 'பரல்கள்' : 'SAV'}</th>
                  <th className="py-2 px-2.5 text-right">{isTa ? 'பலம்' : 'Strength'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                {analysis.houseAnalysis.map((row) => (
                  <tr key={row.h} className={row.h === 4 || row.h === 5 ? 'bg-indigo-50/50 dark:bg-indigo-950/20 font-semibold' : ''}>
                    <td className="py-2 px-2.5">
                      <div className="font-black text-slate-900 dark:text-stone-100">{row.h}H</div>
                      <div className="text-[10px] text-slate-500 dark:text-stone-400">{isTa ? row.roleTa : row.roleEn}</div>
                    </td>
                    <td className="py-2 px-2.5 font-bold text-slate-800 dark:text-stone-200">{isTa ? row.rasiTa : row.rasiEn}</td>
                    <td className="py-2 px-2.5">
                      <span className="font-bold text-indigo-800 dark:text-amber-300">{isTa ? row.lordTa : row.lordEn}</span>{' '}
                      <span className="text-slate-500 dark:text-stone-400">
                        → {row.lordHouse}H ({isTa ? row.lordSignTa : row.lordSignEn}, {isTa ? row.dignityTa : row.dignityEn})
                      </span>
                    </td>
                    <td className="py-2 px-2.5 text-slate-700 dark:text-stone-300">
                      {row.occupants.length > 0
                        ? row.occupants.map((o) => (isTa ? PLANET_EDU_PROFILES[o.id]?.ta : PLANET_EDU_PROFILES[o.id]?.en) || o.id).join(', ')
                        : '—'}
                    </td>
                    <td className="py-2 px-2.5 text-center font-mono font-bold">{row.bindus}</td>
                    <td className="py-2 px-2.5 text-right font-mono font-black text-indigo-700 dark:text-indigo-300">{row.strength}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 5: VIDYA & SARASWATI YOGAS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Award className="w-4 h-4 text-indigo-600" />
            <span>{isTa ? '5. வித்யா & சரஸ்வதி யோகங்கள் (Academic Yogas)' : '5. Active Vidya & Saraswati Yogas'}</span>
          </h4>
          {analysis.eduYogas.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {isTa
                ? 'தொடர் முயற்சியும் ஒழுங்கான படிப்பு அட்டவணையும் மிகச் சிறந்த கல்வி வெற்றியைத் தரும்.'
                : 'Consistent daily revision and structured guidance will yield strong academic achievements.'}
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {analysis.eduYogas.map((y, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/50 space-y-1">
                  <div className="font-black text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>{isTa ? y.nameTa : y.nameEn}</span>
                  </div>
                  <p className="text-[11px] text-slate-700 dark:text-stone-300 leading-relaxed">{isTa ? y.descTa : y.descEn}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* SECTION 6: EXACT STUDY & EXAM BHUKTI WINDOWS */}
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3 break-inside-avoid">
          <h4 className="font-black text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-2">
            <Clock className="w-4 h-4 text-indigo-600" />
            <span>{isTa ? '6. தேர்வு வெற்றி & கல்வி உயர்வு காலங்கள் (நடப்பு புக்திகள்)' : '6. Exam Success & Admission Windows (Exact Upcoming Bhuktis)'}</span>
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {analysis.upcomingBhuktis.map((b, bi) => (
              <div
                key={bi}
                className={`p-3 rounded-xl border text-[11px] ${
                  b.isOngoingToday
                    ? 'bg-indigo-50/90 dark:bg-indigo-950/30 border-indigo-400 dark:border-indigo-700'
                    : b.isPeak
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/50'
                    : 'bg-slate-50/70 dark:bg-stone-900/60 border-slate-200 dark:border-stone-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="font-black text-slate-900 dark:text-stone-100">
                    {isTa ? `${b.nameTa} புக்தி` : `${b.nameEn} Bhukti`}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500 dark:text-stone-400">
                    {b.startDate} – {b.endDate}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  {b.isOngoingToday && (
                    <span className="px-1.5 py-0.5 rounded bg-indigo-700 text-amber-100 text-[9px] font-black">
                      {isTa ? 'நடப்பு' : 'ACTIVE NOW'}
                    </span>
                  )}
                  <span className={`px-1.5 py-0.5 rounded text-[9px] font-black ${b.isPeak ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-stone-700 text-slate-700 dark:text-stone-200'}`}>
                    {b.isPeak ? (isTa ? 'தேர்வு வெற்றி காலம்' : 'PEAK ACADEMIC WINDOW') : (isTa ? 'தொடர் திருப்புதல்' : 'STEADY FOCUS')}
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-600 dark:text-stone-400 mt-1">{isTa ? b.noteTa : b.noteEn}</p>
              </div>
            ))}
          </div>
        </div>

        {/* LIVE TRANSIT (7), PERIOD-WISE ROADMAP (8) & CLASSICAL GEMSTONE (9) */}
        <GuidanceExtrasPanel
          mode="education"
          horoscope={horoscope}
          birthData={birthData}
          keyPlanetId={analysis.h5.lordId}
          favorableLords={[analysis.h4.lordId, analysis.h5.lordId, analysis.h9.lordId, analysis.h2.lordId, 'mercury', 'jupiter', analysis.d24FifthLord]}
          startNumber={7}
          isTa={isTa}
        />

        {/* SECTION 10: STUDY OBSTACLES + HAYAGRIVA / SARASWATI REMEDIES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 break-inside-avoid">
          <div className="bg-white dark:bg-[#1E1815] border border-rose-200 dark:border-rose-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-rose-900 dark:text-rose-300 flex items-center gap-2 border-b border-rose-100 dark:border-rose-900/40 pb-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>{isTa ? '10A. கல்வித் தடைகள் & கவனச்சிதறல் எச்சரிக்கை' : '10A. Study Obstacles & Focus Alerts'}</span>
            </h4>
            <ul className="space-y-2 text-[11px] text-slate-700 dark:text-stone-300">
              {analysis.obstacles.map((ob, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-rose-600 font-black mt-0.5">•</span>
                  <span className="leading-relaxed">{isTa ? ob.ta : ob.en}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white dark:bg-[#1E1815] border border-indigo-200 dark:border-indigo-800/50 rounded-2xl p-4 space-y-2.5 shadow-xs">
            <h4 className="font-black text-sm text-indigo-900 dark:text-indigo-300 flex items-center gap-2 border-b border-indigo-100 dark:border-indigo-900/40 pb-2">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>{isTa ? '10B. சரஸ்வதி / ஹயக்ரீவர் பரிகாரம் & படிப்பு திசை' : '10B. Vidya Remedies & Ideal Study Vastu'}</span>
            </h4>
            <div className="space-y-2 text-[11px] text-slate-700 dark:text-stone-300">
              <div>
                <strong className="text-indigo-900 dark:text-indigo-300">{isTa ? 'கல்வி பரிகாரம்:' : 'Personalized Vidya Remedy:'}</strong>{' '}
                {isTa ? analysis.primaryEduProfile.remedyTa : analysis.primaryEduProfile.remedyEn}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-indigo-100 dark:border-stone-800">
                <div className="p-2 rounded-lg bg-indigo-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'படிக்கும் திசை' : 'Best Study Direction'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryEduProfile.studyDirTa : analysis.primaryEduProfile.studyDirEn}</span>
                </div>
                <div className="p-2 rounded-lg bg-indigo-50/70 dark:bg-stone-900">
                  <span className="text-[9.5px] uppercase font-bold text-slate-400 block">{isTa ? 'சிறந்த தொடக்க நாள்' : 'Auspicious Study Day'}</span>
                  <span className="font-bold text-slate-900 dark:text-stone-100">{isTa ? analysis.primaryEduProfile.luckyDayTa : analysis.primaryEduProfile.luckyDayEn}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-800/50 text-[10.5px] text-indigo-950 dark:text-indigo-200 leading-relaxed">
          <strong>{isTa ? 'பொறுப்புத் துறப்பு:' : 'Disclaimer:'}</strong>{' '}
          {isTa
            ? 'வேத ஜோதிட கல்வி வழிகாட்டுதல் திருக்கணித (லஹிரி) கணிப்புகளின் அடிப்படையில் பாரம்பரிய வழிகாட்டுதலுக்காக மட்டுமே வழங்கப்படுகிறது. மாணவரின் தனிப்பட்ட ஆர்வம் மற்றும் கல்வி ஆலோசனையையும் இணைத்து முடிவெடுக்கவும்.'
            : 'Vedic Education Guidance is generated via Thirukanitha (Lahiri) Ephemeris for traditional astrological guidance. Combine these insights with the student’s personal interest, strengths, and academic counselling.'}
        </div>
      </div>
    </div>
  );
}
