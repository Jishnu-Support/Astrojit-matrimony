import React, { useState, useEffect } from 'react';
import { ShoppingBag, Sparkles } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';

export default function PujaShopPanel() {
  const { lang, t } = useLang();
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let active = true;
    setLoadingProducts(true);
    API.getMarketplace()
      .then((items) => {
        if (active) setProducts(Array.isArray(items) ? items : []);
      })
      .catch((err) => {
        console.error('Error fetching marketplace:', err);
      })
      .finally(() => {
        if (active) setLoadingProducts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getLocalizedProductCategory = (cat) => {
    const clean = (cat || '').toLowerCase().trim();
    if (clean.includes('rudraksha') || clean.includes('gemstone')) {
      if (lang === 'ta') return 'ருத்ராட்சம் & ரத்தினங்கள்';
      if (lang === 'kn') return 'ರುದ್ರಾಕ್ಷಿ ಮತ್ತು ರತ್ನಗಳು';
      if (lang === 'hi') return 'रुद्राक्ष एवं रत्न';
    }
    if (clean.includes('puja samagri') || clean.includes('samagri')) {
      if (lang === 'ta') return 'பூஜை பொருட்கள்';
      if (lang === 'kn') return 'ಪೂಜಾ ಸಾಮಗ್ರಿಗಳು';
      if (lang === 'hi') return 'पूजा सामग्री';
    }
    if (clean.includes('service') || clean.includes('pooja services')) {
      if (lang === 'ta') return 'பூஜை சேவைகள்';
      if (lang === 'kn') return 'ಪೂಜಾ ಸೇವೆಗಳು';
      if (lang === 'hi') return 'पूजा सेवाएं';
    }
    return cat;
  };

  const getLocalizedProduct = (item) => {
    if (lang === 'en') return { title: item.title, description: item.description };
    const id = item.id;
    if (id === 'prod-1' || item.title?.includes('5-Mukhi')) {
      if (lang === 'ta') {
        return {
          title: 'உண்மையான 5-முக நேபாள ருத்ராட்ச மாலை (108 மணிகள்)',
          description: 'காசி விஸ்வநாதர் ஆலயத்தில் பூஜித்து உருவேற்றப்பட்ட வெள்ளி உறை கொண்ட அசல் இமயமலை 5-முக ருத்ராட்ச மாலை. மன அமைதி, ஆரோக்கியம் மற்றும் ஆன்மீக வளர்ச்சிக்கு உகந்தது.'
        };
      }
      if (lang === 'kn') {
        return {
          title: 'ಅಸಲಿ 5-ಮುಖಿ ನೇಪಾಳಿ ರುದ್ರಾಕ್ಷಿ ಮಾಲೆ (108 ಮಣಿಗಳು)',
          description: 'ಕಾಶಿ ವಿಶ್ವನಾಥ ಸನ್ನಿಧಿಯಲ್ಲಿ ಅಭಿಮಂತ್ರಿತವಾದ ಶುದ್ಧ ಹಿಮಾಲಯದ 5-ಮುಖಿ ರುದ್ರಾಕ್ಷಿ ಮಾಲೆ. ಮನಃಶಾಂತಿ, ಆರೋಗ್ಯ ಮತ್ತು ಆಧ್ಯಾತ್ಮಿಕ ಏಳಿಗೆಗೆ ಶ್ರೇಷ್ಠ.'
        };
      }
      if (lang === 'hi') {
        return {
          title: 'प्रामाणिक 5-मुखी नेपाली रुद्राक्ष माला (108 मनके)',
          description: 'काशी विश्वनाथ मंदिर में प्राण-प्रतिष्ठित, चांदी में जड़ा हुआ प्राकृतिक नेपाली 5-मुखी रुद्राक्ष। शांति, स्वास्थ्य और आध्यात्मिक उन्नति के लिए।'
        };
      }
    }
    if (id === 'prod-2' || item.title?.includes('Navagraha Shanti')) {
      if (lang === 'ta') {
        return {
          title: 'முழுமையான நவக்கிரக சாந்தி பூஜை பொருட்கள் தொகுப்பு',
          description: '9 கிரகங்களின் சாந்தி ஹோமத்திற்கு தேவையான இயற்கை மர சமித்துகள், தூய பசு நெய், நவதானியங்கள் மற்றும் மூலிகைகள் அடங்கிய மங்களகரமான தொகுப்பு.'
        };
      }
      if (lang === 'kn') {
        return {
          title: 'ಸಂಪೂರ್ಣ ನವಗ್ರಹ ಶಾಂತಿ ಪೂಜಾ ಸಾಮಗ್ರಿ ಕಿಟ್',
          description: 'ನವಗ್ರಹ ಶಾಂತಿ ಹೋಮಕ್ಕೆ ಅಗತ್ಯವಿರುವ ನೈಸರ್ಗಿಕ ಸಮಿತ್ತುಗಳು, ಶುದ್ಧ ತುಪ್ಪ, ನವಧಾನ್ಯಗಳು ಹಾಗೂ ಮೂಲಿಕೆಗಳ ಪವಿತ್ರ ಸಂಪುಟ.'
        };
      }
      if (lang === 'hi') {
        return {
          title: 'सम्पूर्ण नवग्रह शांति पूजा सामग्री किट',
          description: 'नवग्रह शांति हवन हेतु सभी आवश्यक प्राकृतिक समिधाएं, शुद्ध गाय का घी, नवधान्य एवं जड़ी-बूटियों का संपूर्ण पावन संकलन।'
        };
      }
    }
    if (id === 'prod-3' || item.title?.includes('Maha Mrityunjaya')) {
      if (lang === 'ta') {
        return {
          title: 'மகா மிருத்யுஞ்சய ஹோமம் & ஜெபம் (11,000 உரு)',
          description: 'ஆயுள் பலம், ஆரோக்கியம் மற்றும் கொடிய நோய்களில் இருந்து நிவாரணம் பெற காசி வைதீக பண்டிதர்களால் நடத்தப்படும் தனிப்பயனாக்கப்பட்ட நேரடி ஹோம சேவை.'
        };
      }
      if (lang === 'kn') {
        return {
          title: 'ಮಹಾ ಮೃತ್ಯುಂಜಯ ಹೋಮ ಮತ್ತು ಜಪ (11,000 ಜಪಗಳು)',
          description: 'ದೀರ್ಘಾಯುಷ್ಯ, ಆರೋಗ್ಯ ವೃದ್ಧಿ ಹಾಗೂ ರೋಗ ನಿವಾರಣೆಗಾಗಿ ಕಾಶಿಯ ವಿದ್ವಾಂಸರಿಂದ ನೆರವೇರಿಸಲ್ಪಡುವ ವಿಶೇಷ ವೈದಿಕ ಪೂಜಾ ಸೇವೆ.'
        };
      }
      if (lang === 'hi') {
        return {
          title: 'महा मृत्युंजय होम एवं जाप (11,000 मंत्र जाप)',
          description: 'दीर्घायु, उत्तम स्वास्थ्य एवं संकट निवारण हेतु काशी के अनुभवी आचार्यों द्वारा विधि-विधान से संपन्न विशेष वैदिक अनुष्ठान।'
        };
      }
    }
    if (id === 'prod-4' || item.title?.includes('Shani Sade Sati')) {
      if (lang === 'ta') {
        return {
          title: 'சனி ஏழரைச் சனி நிவாரண பூஜை மற்றும் நல்லெண்ணெய் அர்ச்சனை',
          description: 'சனீஸ்வர பகவானின் தாக்கத்தைக் குறைத்து நன்மைகளைப் பெற திருநள்ளாறு முறைப்படி நல்லெண்ணெய் தீபம் மற்றும் அர்ச்சனையுடன் நடத்தப்படும் சிறப்பு பரிகார பூஜை.'
        };
      }
      if (lang === 'kn') {
        return {
          title: 'ಶನಿ ಸಾಡೇ ಸಾತಿ ನಿವಾರಣಾ ಪೂಜೆ ಮತ್ತು ಎಳ್ಳೆಣ್ಣೆ ಅರ್ಚನೆ',
          description: 'ಶನೇಶ್ವರನ ಅಶುಭ ಪ್ರಭಾವವನ್ನು ಕಡಿಮೆಗೊಳಿಸಲು ತಿರುನಳ್ಳಾರು ಸಂಪ್ರದಾಯದಂತೆ ಎಳ್ಳೆಣ್ಣೆ ದೀಪ ಮತ್ತು ಅರ್ಚನೆ ಸಹಿತ ನಡೆಸಲಾಗುವ ಶಾಂತಿ ಪೂಜೆ.'
        };
      }
      if (lang === 'hi') {
        return {
          title: 'शनि साढ़े साती निवारण पूजा एवं तिल तेल अर्चना',
          description: 'शनि देव के कुप्रभावों को शांत करने तथा जीवन में स्थायित्व व सुख-शांति हेतु विशेष तिल-तेल दीपदान व शांति पूजा।'
        };
      }
    }
    return { title: item.title, description: item.description };
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs">
        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-stone-100 mb-1 flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-amber-600" />
          {t('marketplaceTitle')}
        </h3>
        <p className="text-xs text-slate-500 dark:text-stone-400">
          {t('marketplaceSubtitle')}
        </p>
      </div>

      {loadingProducts ? (
        <div className="p-10 text-center bg-white dark:bg-[#1E1815] rounded-2xl border border-slate-200 dark:border-stone-700">
          <Sparkles className="w-8 h-8 text-amber-500 mx-auto animate-spin mb-3" />
          <p className="text-slate-500 dark:text-stone-400 text-xs">{t('loadingDivineItems')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((item) => {
            const locItem = getLocalizedProduct(item);
            const locCategory = getLocalizedProductCategory(item.category);
            const locType = item.type === 'Service'
              ? (lang === 'ta' ? 'சேவை' : lang === 'kn' ? 'ಸೇವೆ' : lang === 'hi' ? 'सेवा' : 'Service')
              : (lang === 'ta' ? 'பொருள்' : lang === 'kn' ? 'ವಸ್ತು' : lang === 'hi' ? 'सामग्री' : 'Product');
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl overflow-hidden shadow-2xs flex flex-col hover:border-amber-400 hover:shadow-xs transition-all group"
              >
                <div className="h-40 bg-slate-100 dark:bg-stone-800/80 relative overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={locItem.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-2 left-2 flex gap-1">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.type === 'Service' ? 'bg-indigo-600 text-white' : 'bg-amber-500 text-slate-950 font-bold'
                    }`}>
                      {locType}
                    </span>
                  </div>
                  <div className="absolute bottom-2 right-2 bg-white/95 dark:bg-[#1E1815]/95 text-slate-900 dark:text-stone-100 font-black text-sm px-2.5 py-0.5 rounded-lg shadow-xs border border-slate-200 dark:border-stone-700">
                    ₹{Number(item.price || 0).toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="p-3.5 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">{locCategory}</span>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-stone-100 group-hover:text-amber-700 transition-colors mt-0.5">
                      {locItem.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-stone-400 mt-1.5 line-clamp-2 leading-relaxed">{locItem.description}</p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-stone-800 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-500 dark:text-stone-400 truncate max-w-[130px]">
                      {t('byVendor')} <span className="text-slate-700 dark:text-stone-300 font-semibold">{item.vendorName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => alert(`Inquiry recorded for "${locItem.title}". The vendor has been notified.`)}
                      className="bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-500 hover:text-slate-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60 text-xs px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer"
                    >
                      {t('orderBookBtn')}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
