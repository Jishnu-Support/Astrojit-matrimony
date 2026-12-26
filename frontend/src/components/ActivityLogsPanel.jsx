import React, { useState, useEffect, useMemo } from 'react';
import { Activity, RefreshCw, Download, Search, ShieldCheck, AlertTriangle, Info, CheckCircle2, Phone, X, MessageCircle, UserCheck, Clock, Trash2 } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';
import { useAuth } from '../context/AuthContext';

const SEVERITY_BADGE = {
  info: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700',
  success: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  warning: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  critical: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
};

export default function ActivityLogsPanel() {
  const { lang } = useLang();
  const { user } = useAuth();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);
  const canDeleteLogs = user?.role === 'company' && user?.adminLevel === 'admin';

  const [logs, setLogs] = useState([]);
  const [sectionCounts, setSectionCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [deletingLogId, setDeletingLogId] = useState(null);
  const [moduleFilter, setModuleFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [lookupMobile, setLookupMobile] = useState(null);
  const [lookupData, setLookupData] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState('');

  const extract10DigitMobile = (logEntry) => {
    const candidates = [logEntry?.targetId, logEntry?.actorName, logEntry?.summary];
    for (const c of candidates) {
      const m = String(c || '').match(/(?:\+?91[\s-]?)?([6-9]\d{9})/);
      if (m && m[1]) return m[1];
    }
    return null;
  };

  const handleInspectMobile = async (mobile10) => {
    if (!mobile10) return;
    setLookupMobile(mobile10);
    setLookupData(null);
    setLookupError('');
    setLookupLoading(true);
    try {
      const res = await API.lookupCompanyMobile(mobile10);
      setLookupData(res);
    } catch (err) {
      setLookupError(err.message || 'Failed to look up mobile number');
    } finally {
      setLookupLoading(false);
    }
  };

  const SECTION_TABS = [
    { id: 'all', en: 'All Sections', ta: 'அனைத்து பிரிவுகள்' },
    { id: 'auth', en: 'Login / Logout & OTP', ta: 'உள்நுழைவு / வெளியேற்றம்' },
    { id: 'clients', en: 'Client Records', ta: 'வாடிக்கையாளர் பதிவுகள்' },
    { id: 'panchangam', en: 'Daily Panchangam', ta: 'தினசரி பஞ்சாங்கம்' },
    { id: 'rasi-palan', en: 'Daily Rasi Palan', ta: 'தினசரி ராசி பலன்' },
    { id: 'horoscope', en: 'Horoscope', ta: 'ஜாதகம்' },
    { id: 'matchmaking', en: 'Matchmaking', ta: 'பொருத்தம்' },
    { id: 'muhurtham', en: 'Muhurtham', ta: 'முகூர்த்தம்' },
    { id: 'prasannam', en: 'Prasannam / Jamakol', ta: 'பிரசன்னம்' },
    { id: 'numerology', en: 'Numerology', ta: 'எண் கணிதம்' },
    { id: 'baby-naming', en: 'Baby Naming', ta: 'குழந்தை பெயர்' },
    { id: 'medical', en: 'Medical Astrology', ta: 'மருத்துவ ஜோதிடம்' },
    { id: 'guidance', en: 'Career / Biz / Edu', ta: 'தொழில் / வியாபாரம் / கல்வி' },
    { id: 'prints', en: 'Prints Taken', ta: 'எடுத்த அச்சுகள் (PDF)' },
    { id: 'matrimony', en: 'Matrimony', ta: 'மேட்ரிமோனி' },
    { id: 'subscriptions', en: 'Subscriptions', ta: 'சந்தாத் திட்டங்கள்' },
    { id: 'payments', en: 'Payments', ta: 'கட்டணங்கள்' },
    { id: 'appointments', en: 'Appointments', ta: 'முன்பதிவுகள்' },
    { id: 'library', en: 'Library Books', ta: 'நூலகம்' },
    { id: 'shop', en: 'Puja Shop', ta: 'ஆன்மீக அங்காடி' },
    { id: 'profile', en: 'Profile & Settings', ta: 'சுயவிவரம்' },
    { id: 'admin', en: 'Admin & RBAC', ta: 'நிர்வாகம்' },
    { id: 'feedback', en: 'Feedback Desk', ta: 'கருத்துக்கள்' },
    { id: 'ads', en: 'Ad Manager', ta: 'விளம்பரம்' }
  ];

  const loadLogs = () => {
    setLoading(true);
    API.getActivityLogs({ limit: 5000 })
      .then((res) => {
        setLogs(res?.logs || []);
        setSectionCounts(res?.sectionCounts || {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const handleDeleteLog = async (logEntry) => {
    if (!canDeleteLogs || !logEntry?.id) return;
    const confirmed = window.confirm(
      tr(
        `Delete this activity log permanently?\n\nAction: ${logEntry.action || '—'}\nActor: ${logEntry.actorName || '—'}\nTime: ${new Date(logEntry.timestamp).toLocaleString()}`,
        `இந்த செயல்பாட்டுப் பதிவை நிரந்தரமாக நீக்கவா?\n\nசெயல்: ${logEntry.action || '—'}\nபயனர்: ${logEntry.actorName || '—'}`
      )
    );
    if (!confirmed) return;
    setDeletingLogId(logEntry.id);
    try {
      await API.deleteActivityLog(logEntry.id);
      setLogs((prev) => prev.filter((item) => item.id !== logEntry.id));
      const mod = logEntry.module || 'general';
      setSectionCounts((prev) => ({
        ...prev,
        [mod]: Math.max(0, (prev[mod] || 0) - 1),
      }));
    } catch (err) {
      window.alert(err?.message || tr('Failed to delete activity log', 'பதிவை நீக்க முடியவில்லை'));
    } finally {
      setDeletingLogId(null);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (moduleFilter !== 'all' && l.module !== moduleFilter) return false;
      if (roleFilter !== 'all' && l.actorRole !== roleFilter) return false;
      if (severityFilter !== 'all' && l.severity !== severityFilter) return false;
      if (!q) return true;
      return (
        (l.actorName || '').toLowerCase().includes(q) ||
        (l.action || '').toLowerCase().includes(q) ||
        (l.summary || '').toLowerCase().includes(q) ||
        (l.module || '').toLowerCase().includes(q)
      );
    });
  }, [logs, moduleFilter, roleFilter, severityFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = ['Timestamp', 'Actor', 'Role', 'Module', 'Action', 'Severity', 'Summary', 'IP'];
    const rows = filteredLogs.map((l) => [
      l.timestamp,
      l.actorName,
      l.actorRole,
      l.module,
      l.action,
      l.severity,
      `"${String(l.summary || '').replace(/"/g, '""')}"`,
      l.ip,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `astrojit_activity_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 dark:bg-amber-950/50 text-[#7A1A22] dark:text-amber-300 border border-amber-200 dark:border-amber-800/50">
              <ShieldCheck className="w-3.5 h-3.5" />
              {tr('Company Admin & Super Admin Audit Trail', 'நிர்வாகி செயல்பாட்டு தணிக்கை')}
            </span>
            <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/50">
              {tr('6 Months Retention', '6 மாத பதிவு சேமிப்பு')}
            </span>
            <h2 className="mt-1.5 text-lg sm:text-xl font-black text-slate-900 dark:text-stone-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#7A1A22] dark:text-amber-300" />
              <span>{tr('Portal Activity Logs', 'தள செயல்பாட்டுப் பதிவுகள்')}</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-stone-400">
              {tr(
                'Real-time security & operational trail across logins, protected books, vlogs, feedback, and admin actions.',
                'உள்நுழைவு, பாதுகாக்கப்பட்ட நூல்கள், வீடியோ, கருத்துக்கள் மற்றும் நிர்வாகச் செயல்களின் நேரடிப் பதிவு.'
              )}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadLogs}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{tr('Refresh', 'புதுப்பி')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 rounded-xl bg-[#7A1A22] hover:bg-[#5E1219] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{tr('Export CSV', 'CSV ஏற்றுமதி')}</span>
            </button>
          </div>
        </div>

        {/* Separate Section Tabs for All Sections */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-amber-100 dark:border-stone-800">
          {SECTION_TABS.map((sec) => {
            const count = sec.id === 'all' ? logs.length : (sectionCounts[sec.id] ?? logs.filter((l) => l.module === sec.id).length);
            const active = moduleFilter === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setModuleFilter(sec.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#7A1A22] text-amber-100 border-[#7A1A22] shadow-xs'
                    : 'bg-stone-50 dark:bg-stone-900 text-stone-700 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:bg-amber-50 dark:hover:bg-stone-800'
                }`}
              >
                <span>{tr(sec.en, sec.ta)}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                  active ? 'bg-amber-200/20 text-amber-100' : 'bg-stone-200 dark:bg-stone-800 text-stone-600 dark:text-stone-400'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-amber-100 dark:border-stone-800 text-xs">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('Search actor, action, details...', 'தேடு...')}
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E]"
            />
          </div>

          <select value={moduleFilter} onChange={(e) => setModuleFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] font-semibold">
            <option value="all">{tr('All Sections', 'அனைத்து பிரிவுகள்')}</option>
            {SECTION_TABS.filter((s) => s.id !== 'all').map((s) => (
              <option key={s.id} value={s.id}>{tr(s.en, s.ta)}</option>
            ))}
          </select>

          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] font-semibold">
            <option value="all">{tr('All Roles', 'அனைத்து பயனர்கள்')}</option>
            <option value="company">{tr('Admin / Super Admin', 'நிர்வாகி')}</option>
            <option value="astrologer">{tr('Astrologer', 'ஜோதிடர்')}</option>
            <option value="client">{tr('Client', 'வாடிக்கையாளர்')}</option>
            <option value="vendor">{tr('Vendor', 'விற்பனையாளர்')}</option>
          </select>

          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 dark:border-stone-600 bg-slate-50 dark:bg-[#16110E] font-semibold">
            <option value="all">{tr('All Severities', 'அனைத்து நிலைகள்')}</option>
            <option value="info">Info</option>
            <option value="success">Success</option>
            <option value="warning">Warning</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-[#1E1815] border border-amber-200/80 dark:border-stone-700 rounded-2xl overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-amber-50/90 dark:bg-stone-900 border-b border-amber-200 dark:border-stone-700 text-left font-bold text-[#7A1A22] dark:text-amber-300">
                <th className="px-3 py-2.5">{tr('Time', 'நேரம்')}</th>
                <th className="px-3 py-2.5">{tr('Actor', 'பயனர்')}</th>
                <th className="px-3 py-2.5">{tr('Module', 'பிரிவு')}</th>
                <th className="px-3 py-2.5">{tr('Action', 'செயல்')}</th>
                <th className="px-3 py-2.5">{tr('Severity', 'நிலை')}</th>
                <th className="px-3 py-2.5">{tr('Details', 'விவரம்')}</th>
                {canDeleteLogs && <th className="px-3 py-2.5 text-right">{tr('Action', 'நீக்கு')}</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={canDeleteLogs ? 7 : 6} className="px-4 py-8 text-center text-slate-500">
                    {tr('Loading activity logs...', 'பதிவுகள் ஏற்றப்படுகின்றன...')}
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={canDeleteLogs ? 7 : 6} className="px-4 py-8 text-center text-slate-500 italic">
                    {tr('No activity logs recorded yet.', 'இதுவரை செயல்பாட்டுப் பதிவுகள் இல்லை.')}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => {
                  const mobile10 = extract10DigitMobile(l);
                  return (
                  <tr key={l.id} className="border-b border-slate-100 dark:border-stone-800 hover:bg-amber-50/40 dark:hover:bg-stone-800/40">
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {new Date(l.timestamp).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">
                      {mobile10 ? (
                        <button
                          type="button"
                          onClick={() => handleInspectMobile(mobile10)}
                          title={tr('Click to check registration status & details', 'பதிவு நிலை & விவரங்களைப் பார்க்க கிளிக் செய்யவும்')}
                          className="font-bold text-indigo-700 dark:text-amber-300 hover:underline inline-flex items-center gap-1 cursor-pointer text-left"
                        >
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>{l.actorName}</span>
                        </button>
                      ) : (
                        <div className="font-bold text-slate-800 dark:text-stone-200">{l.actorName}</div>
                      )}
                      <div className="text-[10px] uppercase text-slate-400">{l.actorRole}</div>
                    </td>
                    <td className="px-3 py-2 font-semibold uppercase text-[11px]">{l.module}</td>
                    <td className="px-3 py-2 font-mono text-[11px] font-bold text-[#7A1A22] dark:text-amber-300">{l.action}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${SEVERITY_BADGE[l.severity] || SEVERITY_BADGE.info}`}>
                        {l.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-700 dark:text-stone-300">
                      <span>{l.summary}</span>
                      {mobile10 && (
                        <button
                          type="button"
                          onClick={() => handleInspectMobile(mobile10)}
                          className="ml-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold cursor-pointer"
                        >
                          {tr('Check Status', 'நிலை பார்')}
                        </button>
                      )}
                    </td>
                    {canDeleteLogs && (
                      <td className="px-3 py-2 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={deletingLogId === l.id}
                          onClick={() => handleDeleteLog(l)}
                          title={tr('Delete this activity log', 'இந்த பதிவை நீக்கு')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/50 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{deletingLogId === l.id ? tr('Deleting...', 'நீக்குகிறது...') : tr('Delete', 'நீக்கு')}</span>
                        </button>
                      </td>
                    )}
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Registration & Lead Status Inspector Modal */}
      {lookupMobile && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto shadow-2xl text-xs">
            <div className="sticky top-0 bg-gradient-to-r from-[#5C1219] to-[#7A1A22] text-white px-5 py-3.5 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-300" />
                <div>
                  <h3 className="font-black text-sm font-mono">+91 {lookupMobile}</h3>
                  <p className="text-[10px] text-amber-200/90">
                    {tr('Registration Status & Lead Details Inspector', 'பதிவு நிலை & விவர ஆய்வு')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLookupMobile(null)}
                className="p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {lookupLoading ? (
                <div className="py-8 text-center text-slate-500">
                  {tr('Checking registration status...', 'பதிவு நிலை சரிபார்க்கப்படுகிறது...')}
                </div>
              ) : lookupError ? (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                  {lookupError}
                </div>
              ) : lookupData ? (
                <>
                  {/* Registration Status Banner */}
                  {lookupData.isRegistered ? (
                    <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-700 flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <div className="font-black text-emerald-900 dark:text-emerald-200">
                          {tr('REGISTERED ON ASTROJIT', 'ஆஸ்ட்ரோஜித்தில் பதிவு செய்யப்பட்டுவிட்டது')}
                        </div>
                        <div className="text-[11px] text-emerald-800/80 dark:text-emerald-300/80">
                          {tr(
                            `Found ${lookupData.registeredAccounts.length} active account(s) • OTP requests: ${lookupData.otpAttempts}`,
                            `${lookupData.registeredAccounts.length} கணக்கு உள்ளது • OTP கோரிக்கைகள்: ${lookupData.otpAttempts}`
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300 dark:border-amber-700 flex items-center gap-2.5">
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                      <div>
                        <div className="font-black text-amber-950 dark:text-amber-200">
                          {tr('NOT REGISTERED YET (OTP Only / Drop-Off)', 'இன்னும் பதிவு செய்யவில்லை (OTP மட்டும்)')}
                        </div>
                        <div className="text-[11px] text-amber-800 dark:text-amber-300/90">
                          {tr(
                            `Requested OTP ${lookupData.otpAttempts} time(s) but did not complete registration yet.`,
                            `${lookupData.otpAttempts} முறை OTP பெற்றார், ஆனால் பதிவை முடிக்கவில்லை.`
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Registered Account Details */}
                  {lookupData.registeredAccounts?.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{tr('Registered Account Details', 'பதிவு செய்யப்பட்ட கணக்கு விவரங்கள்')}</span>
                      </div>
                      {lookupData.registeredAccounts.map((acc, idx) => (
                        <div key={idx} className="p-3.5 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-sm text-slate-900 dark:text-stone-100">{acc.name || acc.shopName || '—'}</span>
                            <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-[10px] font-black uppercase">
                              {acc.role}
                            </span>
                          </div>
                          {acc.referralCode && (
                            <div><span className="text-slate-400">Referral Code:</span> <strong className="font-mono text-amber-800 dark:text-amber-300">{acc.referralCode}</strong></div>
                          )}
                          {acc.clientCode && (
                            <div><span className="text-slate-400">Global Client ID:</span> <strong className="font-mono text-amber-800 dark:text-amber-300">{acc.clientCode}</strong></div>
                          )}
                          {(acc.address || acc.city || acc.state) && (
                            <div><span className="text-slate-400">Location:</span> <strong>{[acc.address, acc.city, acc.state].filter(Boolean).join(', ')}</strong></div>
                          )}
                          {acc.specializations && (
                            <div><span className="text-slate-400">Specializations:</span> <strong>{Array.isArray(acc.specializations) ? acc.specializations.join(', ') : acc.specializations}</strong></div>
                          )}
                          {acc.experience && (
                            <div><span className="text-slate-400">Experience:</span> <strong>{acc.experience}</strong> {acc.languages ? `• ${acc.languages}` : ''}</div>
                          )}
                          {acc.subscriptionPlanName && (
                            <div><span className="text-slate-400">Active Plan:</span> <strong className="text-emerald-700 dark:text-emerald-400">{acc.subscriptionPlanName}</strong></div>
                          )}
                          {acc.createdAt && (
                            <div className="text-[10.5px] text-slate-400">Registered: {new Date(acc.createdAt).toLocaleString()}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Details Entered on Registration Form when clicking Send OTP */}
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-black uppercase text-slate-500">
                      {tr('Details Entered on Registration Page (at OTP Click)', 'பதிவுப் பக்கத்தில் உள்ளிட்ட விவரங்கள் (OTP நேரத்தில்)')}
                    </div>
                    {lookupData.draftDetails ? (
                      <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-stone-900 border border-amber-200 dark:border-stone-800 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(lookupData.draftDetails).map(([k, v]) => (
                          <div key={k} className="break-words">
                            <span className="text-[10px] uppercase font-bold text-slate-400 block">{k}</span>
                            <span className="font-semibold text-slate-900 dark:text-stone-100">{String(v)}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-stone-900 border border-slate-200 dark:border-stone-800 text-slate-500 text-[11px]">
                        {tr(
                          'No form draft details were captured for this earlier OTP (all new OTP clicks will automatically record entered Name, City, Address, etc.).',
                          'இந்த முந்தைய OTP-க்கு படிவ விவரங்கள் இல்லை (இனி வரும் அனைத்து OTP கோரிக்கைகளிலும் பெயர், ஊர், முகவரி தானாகப் பதிவாகும்).'
                        )}
                      </div>
                    )}
                  </div>

                  {/* Recent Activity Timeline */}
                  {lookupData.recentLogs?.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{tr('Recent Activity for this Number', 'இந்த எண்ணின் சமீபத்திய செயல்பாடுகள்')}</span>
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {lookupData.recentLogs.map((rl) => (
                          <div key={rl.id} className="p-2 rounded-lg bg-slate-50 dark:bg-stone-900 border border-slate-100 dark:border-stone-800 flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="font-mono font-bold text-[#7A1A22] dark:text-amber-300">{rl.action}</span>
                            <span className="text-slate-500 font-mono">{new Date(rl.timestamp).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quick Actions */}
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-stone-800">
                    <a
                      href={`https://wa.me/91${lookupMobile}?text=${encodeURIComponent('🙏 Namaste from Astrojit! We noticed you started registering on https://astrojit.co.in/. Do you need any assistance completing your registration?')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{tr('Follow Up on WhatsApp', 'WhatsApp-இல் தொடர்பு கொள்')}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setLookupMobile(null)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-stone-800 text-slate-700 dark:text-stone-200 font-bold cursor-pointer"
                    >
                      {tr('Close', 'மூடு')}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
