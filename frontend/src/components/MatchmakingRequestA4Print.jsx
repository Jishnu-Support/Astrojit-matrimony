import React from 'react';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { getMatchText, translateEntity } from '../matchmakingI18n';

export default function MatchmakingRequestA4Print({ req, user, lang = 'en', reviewDraft = null }) {
  if (!req) return null;

  const isTa = lang === 'ta';
  const letterhead = getInitialLetterhead(user, isTa);
  const astrologerTitle =
    letterhead?.line1 ||
    user?.astrologerName ||
    user?.name ||
    (isTa ? 'ஸ்ரீ ஜிஷ்ணு ஜோதிடம் & வாஸ்து ஆராய்ச்சி மையம்' : 'ASTROJIT VEDIC ASTROLOGY CENTRE');
  const rawLine2 = letterhead?.line2 || '';
  const astrologerSubTitle =
    rawLine2 && rawLine2 !== 'Authentic Vedic Natal Horoscope Dossier'
      ? rawLine2
      : user?.name
      ? `${isTa ? 'ஜோதிடர்' : 'Astrologer'}: ${user.name}`
      : '';
  const astrologerAddress = [letterhead?.address1, letterhead?.address2].filter(Boolean).join(' • ');
  const astrologerContact = letterhead?.phoneEmail || [user?.phone, user?.email].filter(Boolean).join(' | ');
  const invocationText =
    letterhead?.invocation !== undefined
      ? letterhead.invocation
      : isTa
      ? '|| ஸ்ரீ கணேசாய நமஹ ||'
      : '|| OM SRI GANESHAYA NAMAHA ||';

  const report = req.matchReport || {};
  const tp = report.tamilPorutham || {};
  const poruthams = tp.poruthams || [];
  const kootas = report.kootas || [];
  const guja = report.gujaDashaAnalysis || {};
  const rk = report.rahuKetuAnalysis || {};
  const manglik = report.manglik || {};

  const girlInfo = req.girl || {};
  const boyInfo = req.boy || {};
  const girlTp = tp.girlDetails || report.girl || {};
  const boyTp = tp.boyDetails || report.boy || {};

  const activeReview = req.astrologerReview || (reviewDraft && (reviewDraft.verdict || reviewDraft.suggestions || reviewDraft.remedies) ? reviewDraft : null);

  return (
    <div
      id="astrojit-matchmaking-req-a4"
      className="bg-white text-black mx-auto p-6"
      style={{
        width: '210mm',
        maxWidth: '210mm',
        boxSizing: 'border-box',
        fontFamily: isTa ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif" : "'Source Serif 4', Georgia, serif"
      }}
    >
      {/* Letterhead */}
      <div className="border-b-2 border-[#7A1A22] pb-2 mb-3">
        <div className="text-center text-[10px] font-bold text-amber-800 tracking-widest uppercase">
          {invocationText}
        </div>
        <div className="flex items-center justify-between gap-3 mt-1">
          <img src="/astrojit-logo.webp" alt="AstroJit" className="h-11 w-auto object-contain shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />
          <div className="text-center flex-1">
            <h1 className="text-[17px] font-black text-[#7A1A22] uppercase leading-tight">{astrologerTitle}</h1>
            {astrologerSubTitle && <div className="text-[11px] font-bold text-stone-700">{astrologerSubTitle}</div>}
            {astrologerAddress && <div className="text-[10px] text-stone-600">{astrologerAddress}</div>}
            {astrologerContact && <div className="text-[10px] font-mono text-stone-700">{astrologerContact}</div>}
          </div>
          {(letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo) && (
            <img
              src={letterhead?.astrologerLogo || user?.pagerHeader?.astrologerLogo}
              alt="Astrologer"
              className="h-11 w-auto object-contain rounded border border-amber-300 bg-white p-0.5 shrink-0"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
          )}
        </div>
      </div>

      {/* Report Title Bar */}
      <div className="bg-[#7A1A22] text-amber-100 px-3 py-1.5 rounded-sm flex items-center justify-between mb-3">
        <span className="text-[13px] font-black uppercase tracking-wide">
          {isTa ? 'திருமணப் பொருத்த ஆய்வு அறிக்கை (A4)' : 'VEDIC MARRIAGE COMPATIBILITY & MATCHMAKING REPORT'}
        </span>
        <span className="text-[10px] font-mono">
          {req.createdAt ? new Date(req.createdAt).toLocaleDateString('en-GB') : ''}
        </span>
      </div>

      {/* Client & Request Metadata */}
      <div className="border border-amber-300 bg-[#FAF3E0]/70 px-3 py-2 rounded-sm mb-3 text-[11px] flex flex-wrap justify-between gap-2">
        <div>
          <strong>{isTa ? 'வாடிக்கையாளர்:' : 'Client:'}</strong> {req.clientName || '---'} ({req.clientMobile || '---'})
        </div>
        <div>
          <strong>{isTa ? 'நிலை:' : 'Status:'}</strong>{' '}
          <span className="uppercase font-bold text-[#7A1A22]">{req.status || 'pending'}</span>
        </div>
        {req.clientQuery && (
          <div className="w-full border-t border-amber-200 pt-1 mt-0.5 text-stone-800">
            <strong>{isTa ? 'வாடிக்கையாளர் கேள்வி:' : 'Client Query:'}</strong> "{req.clientQuery}"
          </div>
        )}
      </div>

      {/* Bride & Groom Birth Details Side-by-Side */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[11px]">
        <div className="border border-rose-300 rounded-sm overflow-hidden">
          <div className="bg-rose-900 text-amber-50 px-2.5 py-1 font-black text-[11.5px] uppercase">
            {isTa ? 'மணமகள் விவரம் (Bride)' : 'Bride (Female) Details'}
          </div>
          <table className="w-full border-collapse">
            <tbody className="divide-y divide-stone-200">
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22] w-[38%]">{isTa ? 'பெயர்' : 'Name'}</td>
                <td className="py-1 px-2 font-bold">{girlInfo.name || '---'}</td>
              </tr>
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த தேதி' : 'Date of Birth'}</td>
                <td className="py-1 px-2">{formatDobDDMMYYYY(girlInfo.dob)}</td>
              </tr>
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த நேரம்' : 'Time of Birth'}</td>
                <td className="py-1 px-2">{girlInfo.dobTime || '---'}</td>
              </tr>
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த ஊர்' : 'Place'}</td>
                <td className="py-1 px-2">{girlInfo.dobPlace || '---'}</td>
              </tr>
              {(girlTp.nakshatra || girlTp.rasi) && (
                <tr>
                  <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'நட்சத்திரம் / ராசி' : 'Star / Rasi'}</td>
                  <td className="py-1 px-2 font-semibold">
                    {translateEntity(girlTp.nakshatra, lang) || '---'} / {translateEntity(girlTp.rasi, lang) || '---'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="border border-indigo-300 rounded-sm overflow-hidden">
          <div className="bg-indigo-900 text-amber-50 px-2.5 py-1 font-black text-[11.5px] uppercase">
            {isTa ? 'மணமகன் விவரம் (Groom)' : 'Groom (Male) Details'}
          </div>
          <table className="w-full border-collapse">
            <tbody className="divide-y divide-stone-200">
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22] w-[38%]">{isTa ? 'பெயர்' : 'Name'}</td>
                <td className="py-1 px-2 font-bold">{boyInfo.name || '---'}</td>
              </tr>
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த தேதி' : 'Date of Birth'}</td>
                <td className="py-1 px-2">{formatDobDDMMYYYY(boyInfo.dob)}</td>
              </tr>
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த நேரம்' : 'Time of Birth'}</td>
                <td className="py-1 px-2">{boyInfo.dobTime || '---'}</td>
              </tr>
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'பிறந்த ஊர்' : 'Place'}</td>
                <td className="py-1 px-2">{boyInfo.dobPlace || '---'}</td>
              </tr>
              {(boyTp.nakshatra || boyTp.rasi) && (
                <tr>
                  <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'நட்சத்திரம் / ராசி' : 'Star / Rasi'}</td>
                  <td className="py-1 px-2 font-semibold">
                    {translateEntity(boyTp.nakshatra, lang) || '---'} / {translateEntity(boyTp.rasi, lang) || '---'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overall Compatibility Summary */}
      {report.totalScore !== undefined && (
        <div className="border border-[#7A1A22] bg-[#FAF3E0] rounded-sm p-2.5 mb-3 flex items-center justify-between text-[11.5px]">
          <div>
            <div className="font-black text-[#7A1A22] text-[12.5px]">
              {isTa ? 'மொத்த பொருத்த மதிப்பீடு' : 'Overall Compatibility Summary'}
            </div>
            <div className="text-stone-800 font-semibold">
              {report.compatibility} ({report.percentage}%)
              {tp.totalScore !== undefined ? ` • ${isTa ? 'தமிழ் பொருத்தம்' : 'Tamil Porutham'}: ${tp.totalScore}/${tp.maxScore || 10}` : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-black text-[#7A1A22]">{report.totalScore} / 36</div>
            <div className="text-[10px] text-stone-600">{isTa ? 'அஷ்டகூட குணங்கள்' : 'Ashtakoota Gunas'}</div>
          </div>
        </div>
      )}

      {/* Tamil 10 Porutham Table */}
      {poruthams.length > 0 && (
        <div className="border border-stone-400 rounded-sm overflow-hidden mb-3">
          <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1 text-[11.5px] font-black uppercase flex justify-between">
            <span>{isTa ? 'தமிழ் தசப் பொருத்தம் (10 பொருத்தங்கள்)' : 'Tamil 10 Porutham Analysis'}</span>
            <span>{tp.totalScore ?? 0} / {tp.maxScore ?? 10}</span>
          </div>
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr className="bg-[#FAF3E0] border-b border-stone-300 text-[#7A1A22] font-black text-left">
                <th className="py-1 px-2">#</th>
                <th className="py-1 px-2">{isTa ? 'பொருத்தம்' : 'Porutham'}</th>
                <th className="py-1 px-2">{isTa ? 'நிலை' : 'Status'}</th>
                <th className="py-1 px-2">{isTa ? 'விளக்கம்' : 'Details'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {poruthams.map((p, idx) => (
                <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                  <td className="py-1 px-2 font-mono w-7">{idx + 1}</td>
                  <td className="py-1 px-2 font-bold text-[#7A1A22]">
                    {getMatchText(p.nameKey || p.name, lang) || p.name}
                  </td>
                  <td className={`py-1 px-2 font-bold ${p.matched || p.status === 'Match' || p.status === 'Good' ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {p.statusLabel || p.status || (p.matched ? (isTa ? 'பொருந்தும்' : 'Matched') : (isTa ? 'பொருந்தாது' : 'Not Matched'))}
                  </td>
                  <td className="py-1 px-2 text-stone-700">{getMatchText(p.reasonKey || p.reason || p.description, lang) || p.reason || p.description || '---'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(tp.rajjuAnalysis?.status || tp.vedhaAnalysis?.status) && (
            <div className="bg-[#FDFBF7] border-t border-stone-300 px-2.5 py-1.5 text-[10.5px] flex flex-wrap gap-4">
              {tp.rajjuAnalysis?.status && (
                <div><strong>{isTa ? 'ரஜ்ஜு:' : 'Rajju:'}</strong> {tp.rajjuAnalysis.status} {tp.rajjuAnalysis.reason ? `(${tp.rajjuAnalysis.reason})` : ''}</div>
              )}
              {tp.vedhaAnalysis?.status && (
                <div><strong>{isTa ? 'வேதை:' : 'Vedha:'}</strong> {tp.vedhaAnalysis.status}</div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Ashtakoota 8 Kootas Table */}
      {kootas.length > 0 && (
        <div className="border border-stone-400 rounded-sm overflow-hidden mb-3">
          <div className="bg-amber-800 text-amber-50 px-2.5 py-1 text-[11.5px] font-black uppercase flex justify-between">
            <span>{isTa ? 'அஷ்டகூட குண மிலன் (36 புள்ளிகள்)' : 'Ashtakoota Guna Milan Matrix (36 Points)'}</span>
            <span>{report.totalScore} / 36</span>
          </div>
          <div className="grid grid-cols-4 divide-x divide-y divide-stone-200 text-[10.5px]">
            {kootas.map((k, i) => (
              <div key={i} className="p-1.5 flex justify-between items-center">
                <span className="font-bold text-[#7A1A22]">{k.koota}</span>
                <span className="font-mono font-black text-stone-900">{k.obtained} / {k.max}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Kuja / Chevvai Dosha, Dasha Sandhi & Rahu-Ketu Analysis */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[10.5px]">
        <div className="border border-stone-400 rounded-sm p-2 bg-[#FDFBF7] space-y-1">
          <div className="font-black text-[#7A1A22] border-b border-stone-200 pb-0.5">
            {isTa ? 'செவ்வாய் தோஷம் & தசா சந்தி' : 'Chevvai (Manglik) Dosha & Dasha Sandhi'}
          </div>
          <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {manglik?.girl?.details || guja?.girl?.status || '---'}</div>
          <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {manglik?.boy?.details || guja?.boy?.status || '---'}</div>
          {guja?.doshaSamyam?.verdict && (
            <div><strong>{isTa ? 'தோஷ சாம்யம்:' : 'Dosha Samyam:'}</strong> {isTa ? (guja.doshaSamyam.verdictTamil || guja.doshaSamyam.verdict) : guja.doshaSamyam.verdict}</div>
          )}
          {guja?.dasaSandhi?.status && (
            <div><strong>{isTa ? 'தசா சந்தி:' : 'Dasha Sandhi:'}</strong> {isTa ? (guja.dasaSandhi.statusTamil || guja.dasaSandhi.status) : guja.dasaSandhi.status}</div>
          )}
        </div>

        <div className="border border-stone-400 rounded-sm p-2 bg-[#FDFBF7] space-y-1">
          <div className="font-black text-[#7A1A22] border-b border-stone-200 pb-0.5">
            {isTa ? 'ராகு – கேது தோஷ ஆய்வு' : 'Rahu – Ketu Dosha Analysis'}
          </div>
          <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {rk?.girl?.status || rk?.girl?.details || '---'}</div>
          <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {rk?.boy?.status || rk?.boy?.details || '---'}</div>
          {rk?.doshaSamyam?.verdict && (
            <div><strong>{isTa ? 'முடிவு:' : 'Verdict:'}</strong> {isTa ? (rk.doshaSamyam.verdictTamil || rk.doshaSamyam.verdict) : rk.doshaSamyam.verdict}</div>
          )}
        </div>
      </div>

      {/* Astrologer Official Verdict, Suggestions & Remedies */}
      {activeReview && (
        <div className="border-2 border-[#7A1A22] rounded-sm p-3 bg-[#FAF3E0]/50 space-y-1.5 text-[11px] mb-3">
          <div className="font-black text-[#7A1A22] text-[12px] uppercase border-b border-amber-300 pb-1">
            {isTa ? 'ஜோதிடர் அதிகாரப்பூர்வ தீர்ப்பு & பரிகாரங்கள்' : 'Astrologer Official Verdict & Remedies'}
          </div>
          <div>
            <strong>{isTa ? 'தீர்ப்பு:' : 'Verdict:'}</strong>{' '}
            <span className="font-black text-emerald-800">{activeReview.verdict}</span>
          </div>
          {activeReview.suggestions && (
            <div>
              <strong>{isTa ? 'ஆலோசனை:' : 'Suggestions:'}</strong> {activeReview.suggestions}
            </div>
          )}
          {activeReview.remedies && (
            <div>
              <strong>{isTa ? 'பரிந்துரைக்கப்பட்ட பரிகாரங்கள்:' : 'Prescribed Remedies:'}</strong> {activeReview.remedies}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="border-t border-amber-400/70 pt-1.5 flex justify-between items-center text-[9.5px] text-stone-600 font-mono">
        <span>{new Date().toLocaleDateString('en-GB')} • Thirukanitha Ephemeris (Lahiri)</span>
        <span>AstroJit • Official A4 Matchmaking Report</span>
      </div>
    </div>
  );
}
