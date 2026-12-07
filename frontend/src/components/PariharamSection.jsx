import React, { useMemo } from 'react';
import { Sparkles, ShieldCheck } from 'lucide-react';

const PLANET_PARIHARAM = {
  sun: {
    ta: 'சூரியன்', en: 'Sun',
    deityTa: 'ஸ்ரீ சிவன் / சூரிய நாராயணர்', deityEn: 'Lord Shiva / Surya Narayana',
    templeTa: 'சூரியனார் கோவில் (கும்பகோணம்)', templeEn: 'Suryanar Koil (Kumbakonam)',
    dayTa: 'ஞாயிற்றுக்கிழமை', dayEn: 'Sunday',
    danamTa: 'கோதுமை, வெல்லம், சிவப்பு வஸ்திரம்', danamEn: 'Wheat, Jaggery, Red Cloth',
    slokaTa: 'ஆதித்ய ஹிருதயம் / ஓம் சூர்யாய நம:', slokaEn: 'Aditya Hridayam / Om Suryaya Namah',
    gemTa: 'மாணிக்கம் (Ruby)', gemEn: 'Ruby (Manikkam)',
  },
  moon: {
    ta: 'சந்திரன்', en: 'Moon',
    deityTa: 'ஸ்ரீ பார்வதி தேவி / சோமநாதர்', deityEn: 'Goddess Parvati / Lord Somnath',
    templeTa: 'திங்களூர் கைலாசநாதர் கோவில்', templeEn: 'Thingalur Kailasanathar Temple',
    dayTa: 'திங்கட்கிழமை', dayEn: 'Monday',
    danamTa: 'பச்சரிசி, பால், வெள்ளை வஸ்திரம்', danamEn: 'Raw Rice, Milk, White Cloth',
    slokaTa: 'அபிராமி அந்தாதி / ஓம் சோமாய நம:', slokaEn: 'Abhirami Andhadhi / Om Somaya Namah',
    gemTa: 'முத்து (Pearl)', gemEn: 'Pearl (Muthu)',
  },
  mars: {
    ta: 'செவ்வாய்', en: 'Mars',
    deityTa: 'ஸ்ரீ முருகப்பெருமான் / அங்காரகன்', deityEn: 'Lord Murugan / Angaraka',
    templeTa: 'வைத்தீஸ்வரன் கோவில்', templeEn: 'Vaitheeswaran Koil',
    dayTa: 'செவ்வாய்க்கிழமை', dayEn: 'Tuesday',
    danamTa: 'துவரை, செவ்வாழை, சிவப்பு மலர்', danamEn: 'Toor Dal, Red Flowers, Red Fruits',
    slokaTa: 'கந்த சஷ்டி கவசம் / ஓம் அங்காரகாய நம:', slokaEn: 'Kanda Sashti Kavacham / Om Angarakaya Namah',
    gemTa: 'பவளம் (Red Coral)', gemEn: 'Red Coral (Pavalam)',
  },
  mercury: {
    ta: 'புதன்', en: 'Mercury',
    deityTa: 'ஸ்ரீ மஹா விஷ்ணு / ஹயக்ரீவர்', deityEn: 'Lord Maha Vishnu / Hayagriva',
    templeTa: 'திருவெண்காடு சுவேதாரண்யேஸ்வரர்', templeEn: 'Thiruvenkadu Swetharanyeswarar Temple',
    dayTa: 'புதன்கிழமை', dayEn: 'Wednesday',
    danamTa: 'பச்சைப்பயறு, பச்சை வஸ்திரம், புத்தகம்', danamEn: 'Green Gram, Green Cloth, Educational Aid',
    slokaTa: 'விஷ்ணு சஹஸ்ரநாமம் / ஓம் புதாய நம:', slokaEn: 'Vishnu Sahasranamam / Om Budhaya Namah',
    gemTa: 'மரகதம் (Emerald)', gemEn: 'Emerald (Maragatham)',
  },
  jupiter: {
    ta: 'குரு', en: 'Jupiter',
    deityTa: 'ஸ்ரீ தட்சிணாமூர்த்தி / குரு பகவான்', deityEn: 'Lord Dakshinamurthy / Brihaspati',
    templeTa: 'ஆலங்குடி ஆபத்சகாயேஸ்வரர் கோவில்', templeEn: 'Alangudi Guru Sthalam',
    dayTa: 'வியாழக்கிழமை', dayEn: 'Thursday',
    danamTa: 'கொண்டைக்கடலை, மஞ்சள் வஸ்திரம், அன்னதானம்', danamEn: 'Chickpeas, Yellow Cloth, Food Charity',
    slokaTa: 'குரு கவசம் / ஓம் பிருஹஸ்பதயே நம:', slokaEn: 'Guru Kavacham / Om Brihaspataye Namah',
    gemTa: 'புஷ்பராகம் (Yellow Sapphire)', gemEn: 'Yellow Sapphire (Pushparagam)',
  },
  venus: {
    ta: 'சுக்கிரன்', en: 'Venus',
    deityTa: 'ஸ்ரீ மஹாலட்சுமி / சுக்கிர பகவான்', deityEn: 'Goddess Mahalakshmi / Shukra',
    templeTa: 'கஞ்சனூர் அக்னீஸ்வரர் கோவில்', templeEn: 'Kanjanur Agneeswarar Temple',
    dayTa: 'வெள்ளிக்கிழமை', dayEn: 'Friday',
    danamTa: 'மொச்சை, வெள்ளை வஸ்திரம், நெய் தீபம்', danamEn: 'White Beans, White Cloth, Ghee Lamp',
    slokaTa: 'ஸ்ரீ சூக்தம் / ஓம் சுக்ராய நம:', slokaEn: 'Sri Suktam / Om Shukraya Namah',
    gemTa: 'வைரம் (Diamond)', gemEn: 'Diamond / White Sapphire',
  },
  saturn: {
    ta: 'சனி', en: 'Saturn',
    deityTa: 'ஸ்ரீ சனீஸ்வரர் / ஐயப்பன் / ஆஞ்சநேயர்', deityEn: 'Lord Shani / Ayyappan / Hanuman',
    templeTa: 'திருநள்ளாறு தர்ப்பாரண்யேஸ்வரர் கோவில்', templeEn: 'Thirunallar Dharbaranyeswarar Temple',
    dayTa: 'சனிக்கிழமை', dayEn: 'Saturday',
    danamTa: 'எள் தீபம், கருப்பு எள், காகத்திற்கு உணவு', danamEn: 'Sesame Oil Lamp, Black Sesame, Feeding Crows/Needy',
    slokaTa: 'ஹனுமான் சாலிசா / ஓம் சனைச்சராய நம:', slokaEn: 'Hanuman Chalisa / Om Shanaischaraya Namah',
    gemTa: 'நீலம் (Blue Sapphire — ஆலோசனையுடன்)', gemEn: 'Blue Sapphire (with astrologer guidance)',
  },
  rahu: {
    ta: 'ராகு', en: 'Rahu',
    deityTa: 'ஸ்ரீ துர்கை அம்மன் / நாகராஜா', deityEn: 'Goddess Durga / Nagaraja',
    templeTa: 'திருப்பாம்புரம் ஸ்ரீ சேஷபுரீஸ்வரர் / திருநாகேஸ்வரம்', templeEn: 'Thirupampuram Sri Seshapureeswarar / Thirunageswaram',
    dayTa: 'செவ்வாய் / ஞாயிறு (ராகு காலம்)', dayEn: 'Tuesday / Sunday (Rahu Kalam)',
    danamTa: 'உளுந்து, எலுமிச்சை தீபம், அன்னதானம்', danamEn: 'Black Gram (Urad), Lemon Lamp, Food Charity',
    slokaTa: 'துர்கா சப்தசதி / ஓம் ராஹவே நம:', slokaEn: 'Durga Kavacham / Om Rahave Namah',
    gemTa: 'கோமேதகம் (Hessonite)', gemEn: 'Hessonite (Gomedh)',
  },
  ketu: {
    ta: 'கேது', en: 'Ketu',
    deityTa: 'ஸ்ரீ மஹா கணபதி / சித்ரகுப்தர்', deityEn: 'Lord Ganesha / Chitragupta',
    templeTa: 'கீழப்பெரும்பள்ளம் / திருப்பாம்புரம் ஸ்ரீ சேஷபுரீஸ்வரர்', templeEn: 'Keezhperumpallam / Thirupampuram Sri Seshapureeswarar',
    dayTa: 'செவ்வாய் / வியாழன்', dayEn: 'Tuesday / Thursday',
    danamTa: 'கொள்ளு, பலவண்ண போர்வை, நாய்களுக்கு உணவு', danamEn: 'Horse Gram, Multi-color Blanket, Feeding Strays',
    slokaTa: 'விநாயகர் அகவல் / ஓம் கேதவே நம:', slokaEn: 'Ganesha Atharvashirsha / Om Ketave Namah',
    gemTa: 'வைடூரியம் (Cat’s Eye)', gemEn: 'Cat’s Eye (Vaiduryam)',
  },
};

const NAKSHATRA_TEMPLES = [
  { en: 'Tiruthuraipoondi Piravi Marundheeswarar', ta: 'திருத்துறைப்பூண்டி பிறவி மருந்தீஸ்வரர் (அஸ்வினி)' },
  { en: 'Nalladai Agneeswarar Temple', ta: 'நல்லாடை அக்னீஸ்வரர் கோவில் (பரணி)' },
  { en: 'Kanjanagar Kathra Sundareswarar', ta: 'கஞ்சநகரம் கத்ர சுந்தரேஸ்வரர் (கார்த்திகை)' },
  { en: 'Kanchipuram Pandava Thoothar Perumal', ta: 'காஞ்சிபுரம் பாண்டவ தூத பெருமாள் (ரோகிணி)' },
  { en: 'Enkan Aadhi Narayana Perumal', ta: 'எண்கண் ஆதி நாராயண பெருமாள் (மிருகசீரிஷம்)' },
  { en: 'Athirampattinam Abhaya Varadeeswarar', ta: 'அதிராம்பட்டினம் அபய வரதீஸ்வரர் (திருவாதிரை)' },
  { en: 'Vaniyambadi Athitheeswarar Temple', ta: 'வாணியம்பாடி அதிதீஸ்வரர் கோவில் (புனர்பூசம்)' },
  { en: 'Vilankulam Akshayapureeswarar', ta: 'விளங்குளம் அக்ஷயபுரீஸ்வரர் (பூசம்)' },
  { en: 'Thirunthuruthi Karkadeswarar', ta: 'திருந்துதேவன்குடி கற்கடேஸ்வரர் (ஆயில்யம்)' },
  { en: 'Virali Malai / Chidambaram Natarajar', ta: 'விராலிமலை / சிதம்பரம் நடராஜர் (மகம்)' },
  { en: 'Thiruvarangulam Haritheertheswarar', ta: 'திருவரங்குளம் ஹரிதீர்த்தேஸ்வரர் (பூரம்)' },
  { en: 'Idaiyathumangalam Mangalyeswarar', ta: 'இடையாற்றுமங்கலம் மாங்கல்யேஸ்வரர் (உத்திரம்)' },
  { en: 'Komal Kirubakupareswarar Temple', ta: 'கோமல் கிருபாகூபரேஸ்வரர் (ஹஸ்தம்)' },
  { en: 'Kuruvithurai Chithira Ratha Vallabha Perumal', ta: 'குருவித்துறை சித்திர ரத வல்லப பெருமாள் (சித்திரை)' },
  { en: 'Chithukadu Thaatheeswarar Temple', ta: 'சித்துக்காடு தாத்தீஸ்வரர் கோவில் (சுவாதி)' },
  { en: 'Panmozhi Thirumalai Kumaraswamy', ta: 'பண்பொழி திருமலை குமாரசுவாமி (விசாகம்)' },
  { en: 'Thirunindriyur Mahalakshmeeswarar', ta: 'திருநின்றியூர் மகாலக்ஷ்மீஸ்வரர் (அனுஷம்)' },
  { en: 'Pasupathikoil Varadaraja Perumal', ta: 'பசுபதிகோவில் வரதராஜ பெருமாள் (கேட்டை)' },
  { en: 'Mappedu Singeeswarar Temple', ta: 'மப்பேடு சிங்கீஸ்வரர் கோவில் (மூலம்)' },
  { en: 'Kaduveli Akashapureeswarar Temple', ta: 'கடுவெளி ஆகாசபுரீஸ்வரர் (பூராடம்)' },
  { en: 'Keezhapoonkudi Brahmapureeswarar', ta: 'கீழப்பூங்குடி பிரம்மபுரீஸ்வரர் (உத்திராடம்)' },
  { en: 'Thiruparkadal Prasanna Venkatesa Perumal', ta: 'திருப்பாற்கடல் பிரசன்ன வெங்கடேச பெருமாள் (திருவோணம்)' },
  { en: 'Korukkai Veeratteswarar Temple', ta: 'கொருக்கை வீரட்டேஸ்வரர் (அவிட்டம்)' },
  { en: 'Thirupugalur Agnipureeswarar', ta: 'திருப்புகலூர் அக்னிபுரீஸ்வரர் (சதயம்)' },
  { en: 'Ranganathapuram Thiruvaneshwarar', ta: 'ரங்கநாதபுரம் திருவனேஸ்வரர் (பூரட்டாதி)' },
  { en: 'Theeyathur Sahasralakshmeeswarar', ta: 'தீயத்தூர் சகஸ்ரலக்ஷ்மீஸ்வரர் (உத்திரட்டாதி)' },
  { en: 'Karukudi Kailasanathar Temple', ta: 'கருக்குடி கைலாசநாதர் கோவில் (ரேவதி)' },
];

export default function PariharamSection({ horoscope, isTamil }) {
  const pariharam = useMemo(() => {
    if (!horoscope?.planets?.length) return null;

    // 1. Active Maha Dasha Lord (use live summary.currentDashaToday or dashaTable)
    const liveMd = horoscope?.summary?.currentDashaToday?.mahadasha || null;
    const dashaList = Array.isArray(horoscope?.dashaTable) && horoscope.dashaTable.length > 0
      ? horoscope.dashaTable
      : (horoscope?.dashas?.mahadashas || horoscope?.dashas || []);
    const activeDasha = Array.isArray(dashaList)
      ? dashaList.find((d) => d.isOngoingToday) || dashaList.find((d) => d.isBirthDasha) || dashaList[0]
      : null;
    const dashaLordObj = liveMd || activeDasha?.lord || {};
    const dashaLordId = (dashaLordObj.id || activeDasha?.lordId || 'jupiter').toLowerCase();
    const dashaRemedy = PLANET_PARIHARAM[dashaLordId] || PLANET_PARIHARAM.jupiter;

    // 2. Janma Nakshatra Temple
    const moon = horoscope.planets.find((p) => p.id === 'moon');
    const nakIdx = moon && typeof moon.nakshatra === 'number' ? moon.nakshatra : 0;
    const nakTemple = NAKSHATRA_TEMPLES[nakIdx] || NAKSHATRA_TEMPLES[0];

    // 3. Dosha & Weak Planet Checks
    const doshas = [];
    const mars = horoscope.planets.find((p) => p.id === 'mars');
    const lagna = horoscope.planets.find((p) => p.id === 'lagna');
    if (mars && lagna) {
      const h = ((mars.rasi - lagna.rasi + 12) % 12) + 1;
      if ([2, 4, 7, 8, 12].includes(h)) {
        doshas.push({
          titleTa: `செவ்வாய் தோஷ பரிகாரம் (லக்னத்தில் ${h}-ம் வீடு)`,
          titleEn: `Kuja / Mangal Dosha Remedy (Mars in House ${h})`,
          descTa: 'செவ்வாய்க்கிழமை தோறும் முருகப்பெருமான் அல்லது வைத்தீஸ்வரன் கோவில் வழிபாடு செய்து, துவரை தானம் வழங்குவது நன்று.',
          descEn: 'Worship Lord Murugan / Vaitheeswaran Koil on Tuesdays and offer Toor Dal charity for marital & energetic harmony.',
        });
      }
    }

    const rahu = horoscope.planets.find((p) => p.id === 'rahu');
    const ketu = horoscope.planets.find((p) => p.id === 'ketu');
    if (rahu && ketu && lagna) {
      const rh = ((rahu.rasi - lagna.rasi + 12) % 12) + 1;
      if ([1, 2, 5, 7, 8].includes(rh)) {
        doshas.push({
          titleTa: `ராகு-கேது பரிகாரம் (ராகு ${rh}-ம் பாவம்)`,
          titleEn: `Rahu–Ketu Pariharam (Rahu in House ${rh})`,
          descTa: 'ஞாயிறு / செவ்வாய் ராகு காலத்தில் துர்கை அம்மனுக்கு எலுமிச்சை தீபம் ஏற்றி வழிபடவும்; திருப்பாம்புரம் / திருநாகேஸ்வரம் / காளஹஸ்தி தரிசனம் சிறப்பு.',
          descEn: 'Light a lemon ghee lamp for Goddess Durga during Rahu Kalam on Sundays/Tuesdays; visiting Thirupampuram, Thirunageswaram, or Kalahasti is auspicious.',
        });
      }
    }

    return {
      activeDashaNameTa: dashaLordObj.nameTa || activeDasha?.lordNameTa || dashaRemedy.ta,
      activeDashaNameEn: dashaLordObj.nameEn || activeDasha?.lordNameEn || dashaRemedy.en,
      dashaRemedy,
      nakTemple,
      doshas,
    };
  }, [horoscope]);

  if (!pariharam) return null;

  return (
    <div className="space-y-4 text-xs">
      {/* Active Maha Dasha Pariharam */}
      <div className="bg-amber-50/70 dark:bg-stone-900/60 border border-amber-200 dark:border-stone-700 rounded-xl p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 dark:border-stone-800 pb-2">
          <div className="font-black text-[#7A1A22] dark:text-amber-300 flex items-center gap-1.5 text-xs sm:text-sm">
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>
              {isTamil
                ? `நடப்பு மகாதிசை பரிகாரம் (${pariharam.activeDashaNameTa} திசை)`
                : `Active Maha Dasha Pariharam (${pariharam.activeDashaNameEn} Dasha)`}
            </span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-white dark:bg-stone-800 border border-amber-300 dark:border-stone-600 font-bold text-amber-800 dark:text-amber-300 text-[11px]">
            {isTamil ? `உகந்த நாள்: ${pariharam.dashaRemedy.dayTa}` : `Favorable Day: ${pariharam.dashaRemedy.dayEn}`}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          <div className="bg-white dark:bg-[#1E1815] rounded-lg p-2.5 border border-amber-200/70 dark:border-stone-700">
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
              {isTamil ? 'வழிபட வேண்டிய தெய்வம்' : 'Presiding Deity'}
            </div>
            <div className="font-bold text-stone-900 dark:text-stone-100 mt-0.5">
              {isTamil ? pariharam.dashaRemedy.deityTa : pariharam.dashaRemedy.deityEn}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1E1815] rounded-lg p-2.5 border border-amber-200/70 dark:border-stone-700">
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
              {isTamil ? 'பரிகார ஸ்தலம்' : 'Sacred Parihara Temple'}
            </div>
            <div className="font-bold text-stone-900 dark:text-stone-100 mt-0.5">
              {isTamil ? pariharam.dashaRemedy.templeTa : pariharam.dashaRemedy.templeEn}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1E1815] rounded-lg p-2.5 border border-amber-200/70 dark:border-stone-700">
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
              {isTamil ? 'ஸ்லோகம் / மந்திரம்' : 'Recommended Sloka / Mantra'}
            </div>
            <div className="font-bold text-stone-900 dark:text-stone-100 mt-0.5">
              {isTamil ? pariharam.dashaRemedy.slokaTa : pariharam.dashaRemedy.slokaEn}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1E1815] rounded-lg p-2.5 border border-amber-200/70 dark:border-stone-700">
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
              {isTamil ? 'தானம் & பரிகாரம்' : 'Charity & Offerings'}
            </div>
            <div className="font-semibold text-stone-800 dark:text-stone-200 mt-0.5">
              {isTamil ? pariharam.dashaRemedy.danamTa : pariharam.dashaRemedy.danamEn}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1E1815] rounded-lg p-2.5 border border-amber-200/70 dark:border-stone-700">
            <div className="text-[10px] font-bold uppercase text-amber-700 dark:text-amber-400">
              {isTamil ? 'ரத்தினம் (Gemstone)' : 'Gemstone'}
            </div>
            <div className="font-semibold text-stone-800 dark:text-stone-200 mt-0.5">
              {isTamil ? pariharam.dashaRemedy.gemTa : pariharam.dashaRemedy.gemEn}
            </div>
          </div>
          <div className="bg-white dark:bg-[#1E1815] rounded-lg p-2.5 border border-emerald-200 dark:border-emerald-800/50">
            <div className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-400">
              {isTamil ? 'ஜென்ம நட்சத்திர பரிகார ஸ்தலம்' : 'Janma Nakshatra Temple'}
            </div>
            <div className="font-bold text-emerald-900 dark:text-emerald-200 mt-0.5">
              {isTamil ? pariharam.nakTemple.ta : pariharam.nakTemple.en}
            </div>
          </div>
        </div>
      </div>

      {/* Dosha-Specific Pariharam */}
      {pariharam.doshas.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {pariharam.doshas.map((d, idx) => (
            <div key={idx} className="bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-800/50 rounded-xl p-3.5 space-y-1">
              <div className="font-black text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-rose-600" />
                <span>{isTamil ? d.titleTa : d.titleEn}</span>
              </div>
              <p className="text-stone-700 dark:text-stone-300 leading-snug">
                {isTamil ? d.descTa : d.descEn}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
