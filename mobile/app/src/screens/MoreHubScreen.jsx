import React, { useState, useEffect } from 'react';
import {
  Heart, Hash, Sparkles, Users, ShoppingBag, Crown, LogOut, LogIn,
  ChevronRight, ShieldCheck, Globe, Compass, BookOpen
} from 'lucide-react';
import { API } from '@shared/api';
import { calculateThirukanithaHoroscope } from '@shared/utils/thirukanithaEngine';
import VedicChartGrid from '../components/VedicChartGrid';

export default function MoreHubScreen({
  lang,
  setLang,
  user,
  onOpenTool,
  onOpenAuth,
  onLogout,
}) {
  const tr = (en, ta) => (lang === 'ta' ? ta : en);
  const [activeSubView, setActiveSubView] = useState(null);
  const [matrimonyProfiles, setMatrimonyProfiles] = useState([]);
  const [products, setProducts] = useState([]);
  const [plans, setPlans] = useState([]);
  const [prasannamChart, setPrasannamChart] = useState(null);

  useEffect(() => {
    if (activeSubView === 'matrimony') {
      API.getMatrimonyProfiles().then((res) => setMatrimonyProfiles(res?.profiles || res || [])).catch(() => {});
    } else if (activeSubView === 'shop') {
      API.getMarketplace().then((res) => setProducts(res?.products || res || [])).catch(() => {});
    } else if (activeSubView === 'plans') {
      API.getSubscriptionPlans().then((res) => setPlans(res?.plans || res || [])).catch(() => {});
    } else if (activeSubView === 'prasannam') {
      const now = new Date();
      const dob = now.toISOString().split('T')[0];
      const dobTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      try {
        const res = calculateThirukanithaHoroscope({
          name: 'Prasannam (Now)',
          dob,
          dobTime,
          city: 'Chennai',
          lat: 13.0827,
          lon: 80.2707,
          utcOffset: 5.5,
        });
        setPrasannamChart(res);
      } catch {}
    }
  }, [activeSubView]);

  if (activeSubView) {
    return (
      <div className="px-4 pt-4 space-y-4 screen-enter">
        <button
          type="button"
          onClick={() => setActiveSubView(null)}
          className="text-xs font-extrabold text-[#7A1A22] flex items-center gap-1 tap-scale"
        >
          ← {tr('Back to Astrojit Hub', 'முகப்புக்குத் திரும்பு')}
        </button>

        {activeSubView === 'prasannam' && prasannamChart && (
          <div className="space-y-3.5">
            <div className="hero-maroon-card p-4 text-white">
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-200/80">
                {tr('Live Horary Chart (Prasannam)', 'நேரடி பிரசன்ன ஜாதகம்')}
              </div>
              <div className="text-base font-extrabold text-[#F6E2B3] mt-0.5">
                {tr('Arudha / Lagna:', 'லக்னம்:')} {lang === 'ta' ? prasannamChart.summary?.lagnaTa : prasannamChart.summary?.lagnaEn}
              </div>
              <div className="text-xs text-amber-100/85 mt-0.5">
                {tr('Moon Nakshatra:', 'நட்சத்திரம்:')} {lang === 'ta' ? prasannamChart.summary?.nakshatraWithPadaTa : prasannamChart.summary?.nakshatraWithPadaEn}
              </div>
            </div>
            <VedicChartGrid
              title={tr('Prasannam Chart', 'பிரசன்ன கட்டம்')}
              subtitle={new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              chartData={prasannamChart.charts?.D1}
              lagnaRasi={prasannamChart.summary?.lagnaRasi}
              lang={lang}
            />
          </div>
        )}

        {activeSubView === 'matrimony' && (
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-stone-900">{tr('AstroJit Matrimony Profiles', 'AstroJit மணமாலை')}</h3>
            {matrimonyProfiles.length === 0 ? (
              <div className="app-card p-5 text-center text-xs text-stone-500">
                {tr('No matrimony profiles found yet.', 'மணமாலை சுயவிவரங்கள் எதுவும் இல்லை.')}
              </div>
            ) : (
              matrimonyProfiles.slice(0, 12).map((m, idx) => (
                <div key={m.id || idx} className="app-card p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-stone-900">{m.fullName || m.name}</div>
                    <div className="text-[11px] text-stone-500">
                      {m.rasi || '—'} • {m.nakshatra || '—'} • {m.city || 'Tamil Nadu'}
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[10px] font-extrabold">
                    {m.gender || 'Profile'}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {activeSubView === 'shop' && (
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-stone-900">{tr('Sacred Remedies & Marketplace', 'பூஜை & பரிகாரப் பொருட்கள்')}</h3>
            {products.length === 0 ? (
              <div className="app-card p-5 text-center text-xs text-stone-500">
                {tr('No marketplace items listed yet.', 'பொருட்கள் எதுவும் இல்லை.')}
              </div>
            ) : (
              products.slice(0, 12).map((prod, idx) => (
                <div key={prod.id || idx} className="app-card p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-extrabold text-stone-900">{prod.name || prod.title}</div>
                    <div className="text-[11px] text-stone-500">{prod.category || 'Vedic Remedy'}</div>
                  </div>
                  <div className="text-sm font-black text-[#7A1A22]">₹{prod.price || 499}</div>
                </div>
              ))
            )}
          </div>
        )}

        {activeSubView === 'plans' && (
          <div className="space-y-3">
            <h3 className="text-base font-extrabold text-stone-900">{tr('Astrojit Subscription Plans', 'Astrojit சந்தா திட்டங்கள்')}</h3>
            {plans.length === 0 ? (
              <div className="app-card p-5 text-center text-xs text-stone-500">
                {tr('Plans are synced from your Astrojit server.', 'சந்தா திட்டங்கள் சேவையகத்தில் இருந்து ஏற்றப்படும்.')}
              </div>
            ) : (
              plans.map((plan, idx) => (
                <div key={plan.id || idx} className="app-card-warm p-4 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-[#7A1A22]">{plan.name}</div>
                    <div className="text-[11px] text-stone-600 mt-0.5">
                      {plan.promoCodeOnly || plan.billingCycle === 'promo_code'
                        ? tr('Promo Code • No Payment', 'சலுகைக் குறியீடு • கட்டணமில்லை')
                        : `${plan.billingCycle || 'Monthly'} • ${plan.targetRole || plan.role || 'All'}`}
                    </div>
                  </div>
                  <div className="text-sm font-black text-stone-900">
                    {plan.promoCodeOnly || plan.billingCycle === 'promo_code'
                      ? tr('Promo Code', 'குறியீடு')
                      : Number(plan.priceInr ?? plan.price ?? 0) <= 0
                      ? tr('FREE', 'இலவசம்')
                      : `₹${plan.priceInr ?? plan.price ?? 0}`}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  const menuItems = [
    { icon: Heart, color: 'text-rose-600 bg-rose-50', title: tr('Marriage Match Making', 'திருமண பொருத்தம்'), sub: tr('10 Porutham & Paavasamyam', 'தச பொருத்தம் & பாவசாமியம்'), onClick: () => onOpenTool('matchmaking') },
    { icon: Hash, color: 'text-indigo-600 bg-indigo-50', title: tr('Chaldean Numerology', 'எண் கணிதம்'), sub: tr('Name, Birth & Destiny Numbers', 'பெயர் மற்றும் பிறப்பு எண்'), onClick: () => onOpenTool('numerology') },
    { icon: Sparkles, color: 'text-purple-600 bg-purple-50', title: tr('Live Jamakol Prasannam', 'நேரடி பிரசன்னம்'), sub: tr('Instant Horary chart for right now', 'தற்போதைய நேர பிரசன்ன கட்டம்'), onClick: () => setActiveSubView('prasannam') },
    { icon: Users, color: 'text-pink-600 bg-pink-50', title: tr('AstroJit Matrimony', 'AstroJit மணமாலை'), sub: tr('Verified horoscope-matched profiles', 'ஜாதகப் பொருத்த சுயவிவரங்கள்'), onClick: () => setActiveSubView('matrimony') },
    { icon: ShoppingBag, color: 'text-amber-700 bg-amber-50', title: tr('Sacred Remedies Shop', 'பரிகார அங்காடி'), sub: tr('Gemstones, Yantras & Pooja items', 'ரத்தினங்கள், யந்திரங்கள்'), onClick: () => setActiveSubView('shop') },
    { icon: Crown, color: 'text-[#7A1A22] bg-red-50', title: tr('Subscription Plans', 'சந்தா திட்டங்கள்'), sub: tr('Unlock unlimited booklets & tools', 'முழு அம்சங்களைப் பெறுக'), onClick: () => setActiveSubView('plans') },
  ];

  return (
    <div className="px-4 pt-4 space-y-4 screen-enter">
      {/* User Account Card */}
      <div className="hero-maroon-card p-4 text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-[#D9A94E] text-[#4A0D12] font-black text-lg flex items-center justify-center shrink-0">
            {user ? (user.name || user.username || 'A').charAt(0).toUpperCase() : 'G'}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold truncate">
              {user ? (user.name || user.username) : tr('Guest Explorer', 'விருந்தினர்')}
            </div>
            <div className="text-[11px] text-amber-200/85 uppercase tracking-wider font-bold">
              {user ? `${user.role || 'client'} • ${user.mobile || user.username || ''}` : tr('Not signed in', 'உள்நுழையவில்லை')}
            </div>
          </div>
        </div>
        {user ? (
          <button
            type="button"
            onClick={onLogout}
            className="px-3 py-2 rounded-xl bg-white/15 border border-white/20 text-xs font-bold text-[#F6E2B3] flex items-center gap-1 tap-scale shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            {tr('Logout', 'வெளியேறு')}
          </button>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-3.5 py-2 rounded-xl bg-[#D9A94E] text-[#4A0D12] text-xs font-extrabold flex items-center gap-1 tap-scale shrink-0"
          >
            <LogIn className="w-3.5 h-3.5" />
            {tr('Login', 'உள்நுழை')}
          </button>
        )}
      </div>

      {/* All Astrology Modules List */}
      <div className="app-card divide-y divide-[#F3ECE0] overflow-hidden">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={item.onClick}
              className="w-full p-3.5 flex items-center justify-between gap-3 text-left tap-scale"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-stone-900">{item.title}</div>
                  <div className="text-[11px] text-stone-500 truncate">{item.sub}</div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Language & App Info */}
      <div className="app-card p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-[#7A1A22]" />
          <span className="text-xs font-extrabold text-stone-800">{tr('App Language', 'மொழி')}</span>
        </div>
        <button
          type="button"
          onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
          className="px-3 py-1.5 rounded-xl bg-[#FAF6EE] border border-[#E7DAC3] text-xs font-extrabold text-[#7A1A22] tap-scale"
        >
          {lang === 'en' ? 'English → தமிழ்' : 'தமிழ் → English'}
        </button>
      </div>

      <div className="text-center text-[10px] text-stone-400 py-2">
        Astrojit Mobile v2.0 • Powered by Jishnu Infotech
      </div>
    </div>
  );
}
