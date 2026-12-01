import React from 'react';
import { getInitialLetterhead } from './LetterheadBrandingModal';
import { formatDobDDMMYYYY } from '../utils/dateUtils';
import { translateEntity } from '../matchmakingI18n';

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
  const puthra = report.puthrasthanamAnalysis || {};
  const paksha = report.pakshaAnalysis || {};
  const marsVenus = report.marsVenusAnalysis || {};
  const shasht = report.shashtashtagamAnalysis || {};
  const chandran = report.chandranAnalysis || {};
  const guru = report.guruAnalysis || {};
  const dasaSandhi = report.dasaSandhiAnalysis || {};
  const matchNaks = report.matchingNakshatrasAnalysis || {};

  const girlInfo = req.girl || {};
  const boyInfo = req.boy || {};
  const girlTp = tp.girlDetails || report.girl || {};
  const boyTp = tp.boyDetails || report.boy || {};

  const girlNakStr = isTa
    ? (girlTp.nakshatraTamil || translateEntity('nakshatras', girlTp.nakshatra || girlTp.star, 'ta'))
    : (girlTp.nakshatra || girlTp.star || '');
  const girlRasiStr = isTa
    ? (girlTp.rashiTamil || translateEntity('rashis', girlTp.rashi || girlTp.rasi, 'ta'))
    : (girlTp.rashi || girlTp.rasi || '');
  const boyNakStr = isTa
    ? (boyTp.nakshatraTamil || translateEntity('nakshatras', boyTp.nakshatra || boyTp.star, 'ta'))
    : (boyTp.nakshatra || boyTp.star || '');
  const boyRasiStr = isTa
    ? (boyTp.rashiTamil || translateEntity('rashis', boyTp.rashi || boyTp.rasi, 'ta'))
    : (boyTp.rashi || boyTp.rasi || '');

  const activeReview =
    req.astrologerReview ||
    (reviewDraft && (reviewDraft.verdict || reviewDraft.suggestions || reviewDraft.remedies) ? reviewDraft : null);

  const sectionTitle = (num, en, ta) => (
    <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1 text-[11px] font-black uppercase tracking-wide flex justify-between items-center">
      <span>{num}. {isTa ? ta : en}</span>
    </div>
  );

  const formatStarList = (arr = []) =>
    (arr || [])
      .map((s) => (isTa ? (s.nakshatraTa || s.nameTa || s.name || s) : (s.nakshatraEn || s.nameEn || s.name || s)))
      .filter(Boolean)
      .slice(0, 14)
      .join(', ');

  return (
    <div
      id="astrojit-matchmaking-req-a4"
      className="bg-white text-black mx-auto p-3"
      style={{
        width: '190mm',
        maxWidth: '190mm',
        boxSizing: 'border-box',
        fontFamily: isTa ? "'Noto Serif Tamil', 'Source Serif 4', Georgia, serif" : "'Source Serif 4', Georgia, serif"
      }}
    >
      {/* Letterhead */}
      <div className="border-b-2 border-[#7A1A22] pb-2 mb-3 break-inside-avoid">
        <div className="text-center text-[10px] font-bold text-amber-800 tracking-widest uppercase">
          {invocationText}
        </div>
        <div className="flex items-center justify-between gap-3 mt-1">
          <img src="/astrojit-logo.webp" alt="AstroJit" className="h-11 w-auto object-contain shrink-0" onError={(e) => { e.target.style.display = 'none'; }} />
          <div className="text-center flex-1">
            <h1 className="text-[16px] font-black text-[#7A1A22] uppercase leading-tight">{astrologerTitle}</h1>
            {astrologerSubTitle && <div className="text-[11px] font-bold text-stone-700">{astrologerSubTitle}</div>}
            {astrologerAddress && <div className="text-[9.5px] text-stone-600">{astrologerAddress}</div>}
            {astrologerContact && <div className="text-[9.5px] font-mono text-stone-700">{astrologerContact}</div>}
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
      <div className="bg-[#7A1A22] text-amber-100 px-3 py-1.5 rounded-sm flex items-center justify-between mb-2.5 break-inside-avoid">
        <span className="text-[12.5px] font-black uppercase tracking-wide">
          {isTa ? 'திருமணப் பொருத்த முழு ஆய்வு அறிக்கை (12 பிரிவுகள்)' : 'COMPLETE VEDIC MARRIAGE MATCHMAKING REPORT (12 SECTIONS)'}
        </span>
        <span className="text-[10px] font-mono">
          {req.createdAt ? formatDobDDMMYYYY(req.createdAt.slice(0, 10)) : formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))}
        </span>
      </div>

      {/* Client & Request Metadata */}
      <div className="border border-amber-300 bg-[#FAF3E0]/70 px-3 py-1.5 rounded-sm mb-2.5 text-[10.5px] flex flex-wrap justify-between gap-2 break-inside-avoid">
        <div>
          <strong>{isTa ? 'வாடிக்கையாளர்:' : 'Client:'}</strong> {req.clientName || '---'} ({req.clientMobile || '---'})
        </div>
        <div>
          <strong>{isTa ? 'நிலை:' : 'Status:'}</strong>{' '}
          <span className="uppercase font-bold text-[#7A1A22]">{req.status || 'completed'}</span>
        </div>
        {req.clientQuery && (
          <div className="w-full border-t border-amber-200 pt-1 mt-0.5 text-stone-800">
            <strong>{isTa ? 'வாடிக்கையாளர் கேள்வி:' : 'Client Query:'}</strong> "{req.clientQuery}"
          </div>
        )}
      </div>

      {/* Bride & Groom Birth Details Side-by-Side */}
      <div className="grid grid-cols-2 gap-3 mb-2.5 text-[10.5px] break-inside-avoid">
        <div className="border border-rose-300 rounded-sm overflow-hidden">
          <div className="bg-rose-900 text-amber-50 px-2.5 py-1 font-black text-[11px] uppercase">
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
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'நட்சத்திரம் / ராசி' : 'Star / Rasi'}</td>
                <td className="py-1 px-2 font-semibold">
                  {girlNakStr || '---'}{girlTp.padam ? ` (Pd ${girlTp.padam})` : ''} / {girlRasiStr || '---'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="border border-indigo-300 rounded-sm overflow-hidden">
          <div className="bg-indigo-900 text-amber-50 px-2.5 py-1 font-black text-[11px] uppercase">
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
              <tr>
                <td className="py-1 px-2 font-bold text-[#7A1A22]">{isTa ? 'நட்சத்திரம் / ராசி' : 'Star / Rasi'}</td>
                <td className="py-1 px-2 font-semibold">
                  {boyNakStr || '---'}{boyTp.padam ? ` (Pd ${boyTp.padam})` : ''} / {boyRasiStr || '---'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Overall Compatibility Summary */}
      {report.totalScore !== undefined && (
        <div className="border border-[#7A1A22] bg-[#FAF3E0] rounded-sm p-2 mb-3 flex items-center justify-between text-[11px] break-inside-avoid">
          <div>
            <div className="font-black text-[#7A1A22] text-[12px]">
              {isTa ? 'மொத்த பொருத்த மதிப்பீடு' : 'Overall Compatibility Summary'}
            </div>
            <div className="text-stone-800 font-semibold">
              {report.compatibility} ({report.percentage}%)
              {tp.totalScore !== undefined ? ` • ${isTa ? 'தமிழ் பொருத்தம்' : 'Tamil Porutham'}: ${tp.totalScore}/${tp.maxScore || 10}` : ''}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[17px] font-black text-[#7A1A22]">{report.totalScore} / 36</div>
            <div className="text-[9.5px] text-stone-600">{isTa ? 'அஷ்டகூட குணங்கள்' : 'Ashtakoota Gunas'}</div>
          </div>
        </div>
      )}

      {/* 1. Tamil 10 / 12 Poruthams */}
      {poruthams.length > 0 && (
        <div className="border border-stone-400 rounded-sm overflow-hidden mb-3 break-inside-avoid">
          <div className="bg-[#7A1A22] text-amber-100 px-2.5 py-1 text-[11px] font-black uppercase flex justify-between">
            <span>1. {isTa ? 'தமிழ் தசப் பொருத்தம் (12 பொருத்தங்கள்)' : 'Tamil 10 / 12 Poruthams Analysis'}</span>
            <span>{tp.totalScore ?? 0} / {tp.maxScore ?? 10}</span>
          </div>
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr className="bg-[#FAF3E0] border-b border-stone-300 text-[#7A1A22] font-black text-left">
                <th className="py-1 px-2">#</th>
                <th className="py-1 px-2">{isTa ? 'பொருத்தம்' : 'Porutham'}</th>
                <th className="py-1 px-2">{isTa ? 'நிலை' : 'Status'}</th>
                <th className="py-1 px-2 text-center">{isTa ? 'மதிப்பெண்' : 'Pts'}</th>
                <th className="py-1 px-2">{isTa ? 'விளக்கம்' : 'Details / Rule'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {poruthams.map((p, idx) => {
                const isGood = p.points > 0 || /uttamam|madhyamam|match|good/i.test(String(p.status || ''));
                return (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                    <td className="py-1 px-2 font-mono w-6">{idx + 1}</td>
                    <td className="py-1 px-2 font-bold text-[#7A1A22]">
                      {isTa ? (p.nameTamil || p.name) : (p.name || p.nameTamil)}
                    </td>
                    <td className={`py-1 px-2 font-bold ${isGood ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {isTa ? (p.statusTamil || p.status) : (p.status || p.statusTamil)}
                    </td>
                    <td className="py-1 px-2 text-center font-mono font-bold">
                      {p.points ?? 0}/{p.maxPoints ?? 1}
                    </td>
                    <td className="py-1 px-2 text-stone-700 leading-snug">{p.rule || p.desc || '---'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {(tp.rajjuAnalysis?.status || tp.vedhaAnalysis?.status) && (
            <div className="bg-[#FDFBF7] border-t border-stone-300 px-2.5 py-1 text-[10px] flex flex-wrap gap-4">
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

      {/* 2. Ashtakoota Guna Milan (36 Points) */}
      {kootas.length > 0 && (
        <div className="border border-stone-400 rounded-sm overflow-hidden mb-3 break-inside-avoid">
          <div className="bg-amber-800 text-amber-50 px-2.5 py-1 text-[11px] font-black uppercase flex justify-between">
            <span>2. {isTa ? 'அஷ்டகூட குண மிலன் (36 புள்ளிகள்)' : 'Ashtakoota Guna Milan Matrix (36 Points)'}</span>
            <span>{report.totalScore} / 36</span>
          </div>
          <table className="w-full border-collapse text-[10px]">
            <thead>
              <tr className="bg-[#FAF3E0] border-b border-stone-300 text-[#7A1A22] font-black text-left">
                <th className="py-1 px-2">{isTa ? 'கூடம்' : 'Koota'}</th>
                <th className="py-1 px-2 text-center">{isTa ? 'மதிப்பெண்' : 'Score'}</th>
                <th className="py-1 px-2">{isTa ? 'விளக்கம்' : 'Significance'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200">
              {kootas.map((k, i) => (
                <tr key={i} className={i % 2 === 0 ? 'bg-white' : 'bg-stone-50/70'}>
                  <td className="py-1 px-2 font-bold text-[#7A1A22] w-32">{k.name || k.koota}</td>
                  <td className="py-1 px-2 text-center font-mono font-black w-20">{k.obtained} / {k.total ?? k.max}</td>
                  <td className="py-1 px-2 text-stone-700">{k.desc || '---'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 3. Guja (Chevvai) Dosha & 4. Rahu-Ketu Dosha */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[10px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(3, 'Chevvai (Guja) Dosha Analysis', 'செவ்வாய் தோஷ ஆய்வு')}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? (guja?.girl?.verdictTamil || guja?.girl?.verdict) : (guja?.girl?.verdict || '---')}</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? (guja?.boy?.verdictTamil || guja?.boy?.verdict) : (guja?.boy?.verdict || '---')}</div>
            {guja?.doshaSamyam?.verdict && (
              <div><strong>{isTa ? 'தோஷ சாம்யம்:' : 'Dosha Samyam:'}</strong> {isTa ? (guja.doshaSamyam.verdictTamil || guja.doshaSamyam.verdict) : guja.doshaSamyam.verdict}</div>
            )}
            {guja?.doshaSamyam?.summary && (
              <div className="text-stone-700 leading-snug">{guja.doshaSamyam.summary}</div>
            )}
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(4, 'Rahu – Ketu Dosha Analysis', 'ராகு – கேது தோஷ ஆய்வு')}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? (rk?.girl?.verdictTamil || rk?.girl?.verdict) : (rk?.girl?.verdict || '---')}</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? (rk?.boy?.verdictTamil || rk?.boy?.verdict) : (rk?.boy?.verdict || '---')}</div>
            {rk?.doshaSamyam?.verdict && (
              <div><strong>{isTa ? 'முடிவு:' : 'Verdict:'}</strong> {isTa ? (rk.doshaSamyam.verdictTamil || rk.doshaSamyam.verdict) : rk.doshaSamyam.verdict}</div>
            )}
            {rk?.doshaSamyam?.summary && (
              <div className="text-stone-700 leading-snug">{rk.doshaSamyam.summary}</div>
            )}
          </div>
        </div>
      </div>

      {/* 5. Puthrasthanam & 6. Paksha Match */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[10px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(5, `Puthrasthanam (Score: ${puthra?.combinedScore ?? '-'}/100)`, `புத்திர ஸ்தானம் (${puthra?.combinedScore ?? '-'}/100)`)}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள் 5-ம் இடம்:' : 'Bride 5th House:'}</strong> {puthra?.girl?.fifthSign || '---'} ({isTa ? puthra?.girl?.statusTa : puthra?.girl?.status || '---'})</div>
            <div><strong>{isTa ? 'மணமகன் 5-ம் இடம்:' : 'Groom 5th House:'}</strong> {puthra?.boy?.fifthSign || '---'} ({isTa ? puthra?.boy?.statusTa : puthra?.boy?.status || '---'})</div>
            <div className="text-stone-800 leading-snug">{isTa ? (puthra?.verdictTa || puthra?.verdictEn) : (puthra?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(6, `Paksha Match (${paksha?.status || 'Checked'})`, `பக்ஷ பொருத்தம் (${paksha?.statusTa || paksha?.status || ''})`)}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? paksha?.girl?.pakshaTa : paksha?.girl?.pakshaEn} • {isTa ? paksha?.girl?.tithiNameTa : paksha?.girl?.tithiNameEn} ({paksha?.girl?.illuminationPct ?? 0}%)</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? paksha?.boy?.pakshaTa : paksha?.boy?.pakshaEn} • {isTa ? paksha?.boy?.tithiNameTa : paksha?.boy?.tithiNameEn} ({paksha?.boy?.illuminationPct ?? 0}%)</div>
            <div className="text-stone-800 leading-snug">{isTa ? (paksha?.verdictTa || paksha?.verdictEn) : (paksha?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 7. Mars-Venus Harmony & 8. Shashtashtagam */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[10px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(7, `Mars–Venus Harmony (${marsVenus?.combinedScore ?? '-'}/100)`, `செவ்வாய்–சுக்கிரன் இணக்கம் (${marsVenus?.combinedScore ?? '-'}/100)`)}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? marsVenus?.girl?.relationTa : marsVenus?.girl?.relationEn} ({isTa ? marsVenus?.girl?.statusTa : marsVenus?.girl?.status})</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? marsVenus?.boy?.relationTa : marsVenus?.boy?.relationEn} ({isTa ? marsVenus?.boy?.statusTa : marsVenus?.boy?.status})</div>
            <div className="text-stone-800 leading-snug">{isTa ? (marsVenus?.verdictTa || marsVenus?.verdictEn) : (marsVenus?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(8, `Shashtashtagam 6/8 Check (${shasht?.score ?? '-'}/100)`, `ஷஷ்டாஷ்டகம் 6/8 ஆய்வு (${shasht?.score ?? '-'}/100)`)}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'நிலை:' : 'Status:'}</strong> {isTa ? (shasht?.statusLabelTa || shasht?.statusLabelEn) : (shasht?.statusLabelEn || '---')}</div>
            <div className="text-stone-800 leading-snug">{isTa ? (shasht?.verdictTa || shasht?.verdictEn) : (shasht?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 9. Chandran Match & 10. Guru Blessing */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[10px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(9, `Chandran (Moon) Match (${chandran?.combinedScore ?? '-'}/100)`, `சந்திரன் மனப்பொருத்தம் (${chandran?.combinedScore ?? '-'}/100)`)}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? chandran?.girl?.moonRasiTa : chandran?.girl?.moonRasi} • <strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? chandran?.boy?.moonRasiTa : chandran?.boy?.moonRasi}</div>
            <div className="text-stone-800 leading-snug">{isTa ? (chandran?.verdictTa || chandran?.verdictEn) : (chandran?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(10, `Guru (Jupiter) Match (${guru?.combinedScore ?? '-'}/100)`, `குரு பலம் & ஆசி (${guru?.combinedScore ?? '-'}/100)`)}
          <div className="p-2 space-y-1">
            <div>
              <strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? guru?.girl?.jupRasiTa : guru?.girl?.jupRasi} •{' '}
              <strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? guru?.boy?.jupRasiTa : guru?.boy?.jupRasi}
            </div>
            <div className="text-stone-800 leading-snug">{isTa ? (guru?.verdictTa || guru?.verdictEn) : (guru?.verdictEn || '---')}</div>
          </div>
        </div>
      </div>

      {/* 11. Dasa Sandhi & 12. Matching Nakshatras */}
      <div className="grid grid-cols-2 gap-3 mb-3 text-[10px] break-inside-avoid">
        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(11, `Dasa Sandhi Check (${dasaSandhi?.score ?? '-'}/100)`, `தசா சந்தி ஆய்வு (${dasaSandhi?.score ?? '-'}/100)`)}
          <div className="p-2 space-y-1">
            <div><strong>{isTa ? 'மணமகள்:' : 'Bride:'}</strong> {isTa ? dasaSandhi?.girl?.currentDasha?.lordTa : dasaSandhi?.girl?.currentDasha?.lord} Dasha (Ends {dasaSandhi?.girl?.currentDasha?.endDate})</div>
            <div><strong>{isTa ? 'மணமகன்:' : 'Groom:'}</strong> {isTa ? dasaSandhi?.boy?.currentDasha?.lordTa : dasaSandhi?.boy?.currentDasha?.lord} Dasha (Ends {dasaSandhi?.boy?.currentDasha?.endDate})</div>
            <div><strong>{isTa ? 'நிலை:' : 'Status:'}</strong> {isTa ? dasaSandhi?.statusLabelTa : dasaSandhi?.statusLabelEn}</div>
            <div className="text-stone-800 leading-snug">{isTa ? (dasaSandhi?.verdictTa || dasaSandhi?.verdictEn) : (dasaSandhi?.verdictEn || '---')}</div>
          </div>
        </div>

        <div className="border border-stone-400 rounded-sm overflow-hidden bg-[#FDFBF7]">
          {sectionTitle(12, 'Matching Nakshatras (27 Stars)', 'பொருந்தும் நட்சத்திரங்கள் (27 நட்சத்திரம்)')}
          <div className="p-2 space-y-1">
            <div>
              <strong>{isTa ? 'மணமகளுக்கு உகந்தவை (உத்தமம்):' : 'Best Stars for Bride:'}</strong>{' '}
              <span className="text-emerald-800">{formatStarList(matchNaks?.forGirl?.uttamam) || '---'}</span>
            </div>
            <div>
              <strong>{isTa ? 'மணமகனுக்கு உகந்தவை (உத்தமம்):' : 'Best Stars for Groom:'}</strong>{' '}
              <span className="text-emerald-800">{formatStarList(matchNaks?.forBoy?.uttamam) || '---'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Astrologer Official Verdict, Suggestions & Remedies */}
      {activeReview && (
        <div className="border-2 border-[#7A1A22] rounded-sm p-2.5 bg-[#FAF3E0]/50 space-y-1 text-[10.5px] mb-3 break-inside-avoid">
          <div className="font-black text-[#7A1A22] text-[11.5px] uppercase border-b border-amber-300 pb-0.5">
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
        <span>{formatDobDDMMYYYY(new Date().toISOString().slice(0, 10))} • Thirukanitha Ephemeris (Lahiri)</span>
        <span>AstroJit • Official A4 Matchmaking Report</span>
      </div>
    </div>
  );
}
