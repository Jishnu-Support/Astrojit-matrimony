import React, { useState, useEffect, useMemo } from 'react';
import { Activity, RefreshCw, Download, Search, ShieldCheck, AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { API } from '../api';
import { useLang } from '../i18n';

const SEVERITY_BADGE = {
  info: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-stone-800 dark:text-stone-300 dark:border-stone-700',
  success: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  warning: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  critical: 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
};

export default function ActivityLogsPanel() {
  const { lang } = useLang();
  const isTa = lang === 'ta';
  const tr = (en, ta) => (isTa ? ta : en);

  const [logs, setLogs] = useState([]);
  const [sectionCounts, setSectionCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [moduleFilter, setModuleFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const SECTION_TABS = [
    { id: 'all', en: 'All Sections', ta: 'அனைத்து பிரிவுகள்' },
    { id: 'auth', en: 'Auth & Logins', ta: 'உள்நுழைவு' },
    { id: 'payments', en: 'Payments (HDFC)', ta: 'கட்டணங்கள்' },
    { id: 'subscriptions', en: 'Subscriptions', ta: 'சந்தாத் திட்டங்கள்' },
    { id: 'admin', en: 'Admin & RBAC', ta: 'நிர்வாகம்' },
    { id: 'library', en: 'Library Books', ta: 'நூலகம்' },
    { id: 'vlogs', en: 'Vlogs', ta: 'வீடியோக்கள்' },
    { id: 'feedback', en: 'Feedback Desk', ta: 'கருத்துக்கள்' },
    { id: 'horoscope', en: 'Horoscope', ta: 'ஜாதகம்' },
    { id: 'matchmaking', en: 'Matchmaking', ta: 'பொருத்தம்' },
    { id: 'appointments', en: 'Appointments', ta: 'முன்பதிவுகள்' },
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
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    {tr('Loading activity logs...', 'பதிவுகள் ஏற்றப்படுகின்றன...')}
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500 italic">
                    {tr('No activity logs recorded yet.', 'இதுவரை செயல்பாட்டுப் பதிவுகள் இல்லை.')}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((l) => (
                  <tr key={l.id} className="border-b border-slate-100 dark:border-stone-800 hover:bg-amber-50/40 dark:hover:bg-stone-800/40">
                    <td className="px-3 py-2 whitespace-nowrap font-mono text-[11px] text-slate-500">
                      {new Date(l.timestamp).toLocaleString()}
                    </td>
                    <td className="px-3 py-2">
                      <div className="font-bold text-slate-800 dark:text-stone-200">{l.actorName}</div>
                      <div className="text-[10px] uppercase text-slate-400">{l.actorRole}</div>
                    </td>
                    <td className="px-3 py-2 font-semibold uppercase text-[11px]">{l.module}</td>
                    <td className="px-3 py-2 font-mono text-[11px] font-bold text-[#7A1A22] dark:text-amber-300">{l.action}</td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase ${SEVERITY_BADGE[l.severity] || SEVERITY_BADGE.info}`}>
                        {l.severity}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-slate-700 dark:text-stone-300">{l.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
