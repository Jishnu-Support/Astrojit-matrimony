import React, { useState, useEffect } from 'react';
import {
  IndianRupee, Calendar, ShoppingBag, Megaphone, Database, Download,
  CheckCircle2, Trash2, RefreshCw, Plus, Send, ShieldCheck, MessageCircle, RotateCcw, Save
} from 'lucide-react';
import { API } from '../api';
import { formatDobDDMMYYYY } from '../utils/dateUtils';

function downloadBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function toCsv(rows, columns) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const header = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(r[c.key])).join(',')).join('\n');
  return `${header}\n${body}`;
}

export function RevenuePayoutsPanel({ isSuperAdmin, astrologers = [], vendors = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ recipientType: 'astrologer', recipientName: '', amount: '', referenceId: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.getCompanyRevenuePayouts();
      setData(res);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleRecordPayout = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await API.createCompanyPayout(form);
      setForm({ recipientType: 'astrologer', recipientName: '', amount: '', referenceId: '', notes: '' });
      await load();
    } catch (err) {
      alert(err.message || 'Failed to record payout');
    } finally {
      setSaving(false);
    }
  };

  const sum = data?.summary || {};
  const paidSubscriptions = data?.paidSubscriptions || [];
  const payouts = data?.payouts || [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-500 uppercase">
            Paid Subscriptions ({sum.totalPaidSubscriptions || 0})
          </div>
          <div className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
            ₹{Number(sum.totalSubscriptionRevenue || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-500 uppercase">
            Astrologer Plans ({sum.astrologerPaidCount || 0})
          </div>
          <div className="text-2xl font-black text-indigo-700 dark:text-indigo-400 mt-1">
            ₹{Number(sum.astrologerSubscriptionRevenue || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-500 uppercase">
            Client &amp; Other Plans ({sum.clientPaidCount || 0})
          </div>
          <div className="text-2xl font-black text-amber-700 dark:text-amber-400 mt-1">
            ₹{Number(sum.clientSubscriptionRevenue || 0).toLocaleString()}
          </div>
        </div>
        <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4">
          <div className="text-[11px] font-bold text-slate-500 uppercase">Settled Payouts</div>
          <div className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-1">
            ₹{Number(sum.totalSettledPayouts || 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Paid Subscription Plans Ledger (Only paid purchases with amount > 0) */}
      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 space-y-3 text-xs">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div>
            <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100">
              Paid Subscription Purchases ({paidSubscriptions.length})
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-stone-400">
              Displays only completed subscription plans purchased by paying an amount (free trials &amp; unpaid orders excluded).
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob('astrojit_paid_subscriptions.csv', toCsv(paidSubscriptions, [
              { key: 'orderId', label: 'Order ID' },
              { key: 'transactionId', label: 'Transaction ID' },
              { key: 'userName', label: 'Subscriber' },
              { key: 'userRole', label: 'Role' },
              { key: 'planName', label: 'Plan Name' },
              { key: 'billingCycle', label: 'Cycle' },
              { key: 'couponCode', label: 'Coupon' },
              { key: 'amountInr', label: 'Paid Amount (INR)' },
              { key: 'paidAt', label: 'Paid Date' }
            ]), 'text/csv')}
            className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 font-bold cursor-pointer flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
        {loading ? (
          <p className="text-slate-400">Loading...</p>
        ) : paidSubscriptions.length === 0 ? (
          <p className="text-slate-400 py-4 text-center">No paid subscription plan purchases recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500">
                  <th className="py-2 px-2">Subscriber</th>
                  <th className="py-2 px-2">Role</th>
                  <th className="py-2 px-2">Plan</th>
                  <th className="py-2 px-2">Order / Txn ID</th>
                  <th className="py-2 px-2">Paid Amount</th>
                  <th className="py-2 px-2">Date</th>
                </tr>
              </thead>
              <tbody>
                {paidSubscriptions.map((sub) => (
                  <tr key={sub.id || sub.orderId} className="border-b border-slate-100 dark:border-stone-800">
                    <td className="py-2 px-2">
                      <div className="font-bold text-slate-800 dark:text-stone-100">{sub.userName}</div>
                      {sub.userMobile && <div className="text-[10px] text-slate-400">{sub.userMobile}</div>}
                    </td>
                    <td className="py-2 px-2 capitalize">{sub.userRole}</td>
                    <td className="py-2 px-2">
                      <div className="font-semibold text-slate-800 dark:text-stone-200">{sub.planName}</div>
                      <div className="text-[10px] text-slate-400 capitalize">
                        {sub.billingCycle}{sub.couponCode ? ` • Coupon: ${sub.couponCode}` : ''}
                      </div>
                    </td>
                    <td className="py-2 px-2 font-mono text-[11px] text-slate-600 dark:text-stone-400">
                      <div>{sub.orderId}</div>
                      {sub.transactionId && <div className="text-[10px] text-slate-400">{sub.transactionId}</div>}
                    </td>
                    <td className="py-2 px-2 font-black text-emerald-700 dark:text-emerald-400">
                      ₹{Number(sub.amountInr || 0).toLocaleString()}
                    </td>
                    <td className="py-2 px-2 text-slate-500">
                      {sub.paidAt ? formatDobDDMMYYYY(sub.paidAt) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isSuperAdmin && (
        <form onSubmit={handleRecordPayout} className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 space-y-3 text-xs">
          <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
            <IndianRupee className="w-4 h-4 text-emerald-600" />
            <span>Record Astrologer / Vendor Payout Settlement</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <select
              value={form.recipientType}
              onChange={(e) => setForm((p) => ({ ...p, recipientType: e.target.value, recipientName: '' }))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
            >
              <option value="astrologer">Astrologer</option>
              <option value="vendor">Vendor</option>
            </select>
            <input
              type="text"
              required
              list="payout-recipients"
              placeholder="Recipient Name"
              value={form.recipientName}
              onChange={(e) => setForm((p) => ({ ...p, recipientName: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
            />
            <datalist id="payout-recipients">
              {(form.recipientType === 'astrologer' ? astrologers : vendors).map((r) => (
                <option key={r.id} value={r.name || r.shopName} />
              ))}
            </datalist>
            <input
              type="number"
              required
              min="1"
              placeholder="Amount (₹)"
              value={form.amount}
              onChange={(e) => setForm((p) => ({ ...p, amount: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
            />
            <input
              type="text"
              placeholder="UTR / Reference ID"
              value={form.referenceId}
              onChange={(e) => setForm((p) => ({ ...p, referenceId: e.target.value }))}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer flex items-center justify-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Record Payout'}</span>
            </button>
          </div>
        </form>
      )}

      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 space-y-3 text-xs">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100">Payout Settlement Ledger ({payouts.length})</h3>
          <button type="button" onClick={() => downloadBlob('astrojit_payouts.csv', toCsv(payouts, [
            { key: 'id', label: 'ID' }, { key: 'recipientType', label: 'Type' }, { key: 'recipientName', label: 'Recipient' },
            { key: 'amount', label: 'Amount' }, { key: 'referenceId', label: 'Reference' }, { key: 'createdAt', label: 'Date' }
          ]), 'text/csv')} className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-stone-800 font-bold cursor-pointer flex items-center gap-1">
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>
        {loading ? <p className="text-slate-400">Loading...</p> : payouts.length === 0 ? (
          <p className="text-slate-400 py-4 text-center">No payout settlements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500">
                  <th className="py-2 px-2">Recipient</th>
                  <th className="py-2 px-2">Type</th>
                  <th className="py-2 px-2">Amount</th>
                  <th className="py-2 px-2">Reference</th>
                  <th className="py-2 px-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-2 font-bold">{p.recipientName}</td>
                    <td className="py-2 px-2 capitalize">{p.recipientType}</td>
                    <td className="py-2 px-2 font-bold text-emerald-700 dark:text-emerald-400">₹{p.amount}</td>
                    <td className="py-2 px-2 font-mono">{p.referenceId || '—'}</td>
                    <td className="py-2 px-2 text-slate-500">{String(p.createdAt || '').slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function CompanyAppointmentsPanel({ astrologers = [] }) {
  const [list, setList] = useState([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.getCompanyAppointments();
      setList(Array.isArray(res) ? res : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleUpdate = async (id, updates) => {
    try {
      await API.updateCompanyAppointment(id, updates);
      await load();
    } catch (err) {
      alert(err.message || 'Update failed');
    }
  };

  const filtered = filterStatus === 'all' ? list : list.filter((a) => (a.status || 'pending') === filterStatus);

  return (
    <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-indigo-600" />
          <span>Platform-Wide Appointments Monitor ({filtered.length})</span>
        </h3>
        <div className="flex items-center gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button type="button" onClick={load} className="p-1.5 rounded-lg bg-slate-100 dark:bg-stone-800 cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /></button>
        </div>
      </div>

      {loading ? <p className="text-slate-400">Loading appointments...</p> : filtered.length === 0 ? (
        <p className="text-slate-400 py-6 text-center">No appointments found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500">
                <th className="py-2 px-2">Client</th>
                <th className="py-2 px-2">Astrologer</th>
                <th className="py-2 px-2">Date & Slot</th>
                <th className="py-2 px-2">Status</th>
                <th className="py-2 px-2">Reassign Astrologer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
              {filtered.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 px-2 font-bold">{a.clientName || 'Client'} <span className="text-slate-400 font-normal">({a.clientMobile})</span></td>
                  <td className="py-2 px-2">{a.astrologerName || '—'}</td>
                  <td className="py-2 px-2">{formatDobDDMMYYYY(a.date)} • {a.slotTime}</td>
                  <td className="py-2 px-2">
                    <select
                      value={a.status || 'pending'}
                      onChange={(e) => handleUpdate(a.id, { status: e.target.value })}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td className="py-2 px-2">
                    <select
                      value={a.astrologerId || ''}
                      onChange={(e) => {
                        const ast = astrologers.find((x) => x.id === e.target.value);
                        if (ast) handleUpdate(a.id, { astrologerId: ast.id, astrologerName: ast.name });
                      }}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
                    >
                      <option value="">-- Reassign --</option>
                      {astrologers.map((ast) => (
                        <option key={ast.id} value={ast.id}>{ast.name}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function CompanyOrdersPanel() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await API.getCompanyOrders();
      setOrders(Array.isArray(res) ? res : []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleStatusChange = async (id, status) => {
    try {
      await API.updateCompanyOrder(id, { status });
      await load();
    } catch (err) {
      alert(err.message || 'Failed to update order');
    }
  };

  return (
    <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 space-y-4 text-xs">
      <div className="flex justify-between items-center">
        <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-amber-600" />
          <span>Marketplace Orders & Refund Management ({orders.length})</span>
        </h3>
        <button type="button" onClick={load} className="p-1.5 rounded-lg bg-slate-100 dark:bg-stone-800 cursor-pointer"><RefreshCw className="w-3.5 h-3.5" /></button>
      </div>
      {loading ? <p className="text-slate-400">Loading orders...</p> : orders.length === 0 ? (
        <p className="text-slate-400 py-6 text-center">No marketplace orders placed yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-stone-700 text-slate-500">
                <th className="py-2 px-2">Order ID</th>
                <th className="py-2 px-2">Customer</th>
                <th className="py-2 px-2">Amount</th>
                <th className="py-2 px-2">Status / Refund</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-stone-800">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-2 px-2 font-mono font-bold">{o.id}</td>
                  <td className="py-2 px-2">{o.customerName || o.clientName || 'Customer'}</td>
                  <td className="py-2 px-2 font-bold text-emerald-700">₹{o.totalAmount || o.amount || 0}</td>
                  <td className="py-2 px-2">
                    <select
                      value={o.status || 'pending'}
                      onChange={(e) => handleStatusChange(o.id, e.target.value)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
                    >
                      <option value="pending">Pending</option>
                      <option value="shipped">Shipped</option>
                      <option value="delivered">Delivered</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function BroadcastAlertsPanel({ isSuperAdmin = false }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState({ title: '', message: '', audience: 'all', priority: 'normal' });
  const [sending, setSending] = useState(false);

  // Super Admin WhatsApp Format Editor state
  const [waTemplates, setWaTemplates] = useState(null);
  const [waPlaceholders, setWaPlaceholders] = useState([]);
  const [waLang, setWaLang] = useState('en');
  const [waSaving, setWaSaving] = useState(false);
  const [waSavedMsg, setWaSavedMsg] = useState('');

  const load = async () => {
    try {
      const res = await API.getCompanyAnnouncements();
      setList(Array.isArray(res) ? res : []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    load();
    if (isSuperAdmin) {
      API.getWhatsappTemplate()
        .then((res) => {
          if (res?.templates) setWaTemplates(res.templates);
          if (Array.isArray(res?.placeholders)) setWaPlaceholders(res.placeholders);
        })
        .catch(() => {});
    }
  }, [isSuperAdmin]);

  const handleSaveWhatsappTemplate = async () => {
    if (!waTemplates) return;
    setWaSaving(true);
    setWaSavedMsg('');
    try {
      const res = await API.updateWhatsappTemplate({ templates: waTemplates });
      if (res?.templates) setWaTemplates(res.templates);
      setWaSavedMsg('WhatsApp message format saved!');
      setTimeout(() => setWaSavedMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Failed to save WhatsApp template');
    } finally {
      setWaSaving(false);
    }
  };

  const handleResetWhatsappTemplate = async () => {
    if (!window.confirm('Reset all WhatsApp Panchangam templates back to default?')) return;
    setWaSaving(true);
    try {
      const res = await API.updateWhatsappTemplate({ reset: true });
      if (res?.templates) setWaTemplates(res.templates);
      setWaSavedMsg('Reset to default WhatsApp format.');
      setTimeout(() => setWaSavedMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Failed to reset WhatsApp template');
    } finally {
      setWaSaving(false);
    }
  };

  const renderSamplePreview = (tpl) => {
    const sample = {
      '{{date}}': 'Thursday, December 10, 2026',
      '{{vaara}}': 'Guruvara (Thursday)',
      '{{vaaraLord}}': 'Jupiter',
      '{{tithi}}': 'Prathama (Shukla)',
      '{{paksha}}': 'Shukla Paksha',
      '{{nakshatra}}': 'Mula',
      '{{nakshatraLord}}': 'Ketu',
      '{{yoga}}': 'Shula',
      '{{karana}}': 'Bava',
      '{{sunrise}}': '06:24 AM',
      '{{sunset}}': '05:52 PM',
      '{{moonrise}}': '07:10 AM',
      '{{moonset}}': '06:45 PM',
      '{{abhijit}}': '11:45 AM - 12:30 PM',
      '{{rahu}}': '01:33 PM - 02:58 PM',
      '{{yamagandam}}': '06:24 AM - 07:49 AM',
      '{{url}}': 'https://astrojit.com',
    };
    let out = String(tpl || '');
    for (const [k, v] of Object.entries(sample)) {
      out = out.split(k).join(v);
    }
    return out;
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      await API.createCompanyAnnouncement(form);
      setForm({ title: '', message: '', audience: 'all', priority: 'normal' });
      await load();
    } catch (err) {
      alert(err.message || 'Failed to publish announcement');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await API.deleteCompanyAnnouncement(id);
      await load();
    } catch {}
  };

  return (
    <div className="space-y-4 text-xs">
      <form onSubmit={handlePublish} className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 sm:p-5 space-y-3">
        <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-rose-600" />
          <span>Broadcast Festival Alert / Platform Announcement</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="text"
            required
            placeholder="Title (e.g., Ekadashi / Pradosham / New Feature)"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
          />
          <select
            value={form.audience}
            onChange={(e) => setForm((p) => ({ ...p, audience: e.target.value }))}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold"
          >
            <option value="all">All Users</option>
            <option value="astrologer">Astrologers Only</option>
            <option value="client">Clients Only</option>
            <option value="vendor">Vendors Only</option>
          </select>
        </div>
        <textarea
          rows={2}
          required
          placeholder="Announcement message..."
          value={form.message}
          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
          className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900"
        />
        <button type="submit" disabled={sending} className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer flex items-center gap-1.5">
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? 'Publishing...' : 'Publish Broadcast'}</span>
        </button>
      </form>

      <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-4 space-y-2.5">
        <h4 className="font-bold text-slate-800 dark:text-stone-200">Active Announcements ({list.length})</h4>
        {list.length === 0 ? <p className="text-slate-400 py-3">No broadcasts yet.</p> : list.map((item) => (
          <div key={item.id} className="p-3 rounded-xl border border-slate-200 dark:border-stone-700 flex justify-between items-start gap-2">
            <div>
              <div className="font-bold text-slate-900 dark:text-stone-100">{item.title} <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 uppercase">{item.audience}</span></div>
              <p className="text-slate-600 dark:text-stone-400 mt-0.5">{item.message}</p>
            </div>
            <button type="button" onClick={() => handleDelete(item.id)} className="text-rose-600 hover:text-rose-800 p-1 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>

      {isSuperAdmin && waTemplates && (
        <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100 flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-600" />
                <span>WhatsApp Daily Panchangam Share Format (Super Admin)</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-stone-400 mt-0.5">
                Customize the WhatsApp message format sent when astrologers or clients share Daily Panchangam & alerts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'en', label: 'English' },
                { id: 'ta', label: 'தமிழ்' },
                { id: 'kn', label: 'ಕನ್ನಡ' },
                { id: 'hi', label: 'हिन्दी' },
                { id: 'te', label: 'తెలుగు' },
                { id: 'bn', label: 'বাংলা' },
              ].map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setWaLang(l.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                    waLang === l.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-stone-700'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {waPlaceholders.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-slate-600 dark:text-stone-400">
                Click a dynamic field to insert into template:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {waPlaceholders.map((ph) => (
                  <button
                    key={ph}
                    type="button"
                    onClick={() =>
                      setWaTemplates((prev) => ({
                        ...prev,
                        [waLang]: `${prev?.[waLang] || ''}${prev?.[waLang]?.endsWith('\n') || !prev?.[waLang] ? '' : ' '}${ph}`,
                      }))
                    }
                    className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-mono text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
                  >
                    {ph}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">
                Template Editor ({waLang.toUpperCase()})
              </label>
              <textarea
                rows={9}
                value={waTemplates[waLang] || ''}
                onChange={(e) => setWaTemplates((prev) => ({ ...prev, [waLang]: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-mono text-xs text-slate-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">
                Live WhatsApp Preview
              </label>
              <div className="h-[198px] overflow-y-auto p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-slate-800 dark:text-stone-200 whitespace-pre-wrap font-sans leading-relaxed">
                {renderSamplePreview(waTemplates[waLang])}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              {waSavedMsg && (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{waSavedMsg}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetWhatsappTemplate}
                disabled={waSaving}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 hover:bg-slate-100 text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Default</span>
              </button>
              <button
                type="button"
                onClick={handleSaveWhatsappTemplate}
                disabled={waSaving}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{waSaving ? 'Saving...' : 'Save WhatsApp Format'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function WhatsappFormatPanel() {
  const [waTemplates, setWaTemplates] = useState(null);
  const [waPlaceholders, setWaPlaceholders] = useState([]);
  const [waLang, setWaLang] = useState('en');
  const [waSaving, setWaSaving] = useState(false);
  const [waSavedMsg, setWaSavedMsg] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.getWhatsappTemplate()
      .then((res) => {
        if (res?.templates) setWaTemplates(res.templates);
        if (Array.isArray(res?.placeholders)) setWaPlaceholders(res.placeholders);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSaveWhatsappTemplate = async () => {
    if (!waTemplates) return;
    setWaSaving(true);
    setWaSavedMsg('');
    try {
      const res = await API.updateWhatsappTemplate({ templates: waTemplates });
      if (res?.templates) setWaTemplates(res.templates);
      setWaSavedMsg('WhatsApp message format saved! All shares & alerts will now use this format.');
      setTimeout(() => setWaSavedMsg(''), 4000);
    } catch (err) {
      alert(err.message || 'Failed to save WhatsApp template');
    } finally {
      setWaSaving(false);
    }
  };

  const handleResetWhatsappTemplate = async () => {
    if (!window.confirm('Reset all WhatsApp Panchangam templates back to default?')) return;
    setWaSaving(true);
    try {
      const res = await API.updateWhatsappTemplate({ reset: true });
      if (res?.templates) setWaTemplates(res.templates);
      setWaSavedMsg('Reset to default WhatsApp format.');
      setTimeout(() => setWaSavedMsg(''), 3000);
    } catch (err) {
      alert(err.message || 'Failed to reset WhatsApp template');
    } finally {
      setWaSaving(false);
    }
  };

  const renderSamplePreview = (tpl) => {
    const sample = {
      '{{date}}': 'Thursday, December 10, 2026',
      '{{vaara}}': 'Guruvara (Thursday)',
      '{{vaaraLord}}': 'Jupiter',
      '{{tithi}}': 'Prathama (Shukla)',
      '{{paksha}}': 'Shukla Paksha',
      '{{nakshatra}}': 'Mula',
      '{{nakshatraLord}}': 'Ketu',
      '{{yoga}}': 'Shula',
      '{{karana}}': 'Bava',
      '{{sunrise}}': '06:24 AM',
      '{{sunset}}': '05:52 PM',
      '{{moonrise}}': '07:10 AM',
      '{{moonset}}': '06:45 PM',
      '{{abhijit}}': '11:45 AM - 12:30 PM',
      '{{rahu}}': '01:33 PM - 02:58 PM',
      '{{yamagandam}}': '06:24 AM - 07:49 AM',
      '{{url}}': 'https://astrojit.com',
    };
    let out = String(tpl || '');
    for (const [k, v] of Object.entries(sample)) {
      out = out.split(k).join(v);
    }
    return out;
  };

  if (loading || !waTemplates) {
    return (
      <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-6 text-center text-xs text-slate-500">
        Loading WhatsApp Format Editor...
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#1E1815] border border-emerald-200 dark:border-emerald-800/60 rounded-2xl p-4 sm:p-5 space-y-4 text-xs shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-black text-base text-slate-900 dark:text-stone-100 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-600" />
            <span>WhatsApp Daily Panchangam Share Format (Super Admin)</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-stone-400 mt-0.5">
            Customize the WhatsApp message text, emojis, fields & link sent when users share Daily Panchangam or subscribe to alerts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'en', label: 'English' },
            { id: 'ta', label: 'தமிழ்' },
            { id: 'kn', label: 'ಕನ್ನಡ' },
            { id: 'hi', label: 'हिन्दी' },
            { id: 'te', label: 'తెలుగు' },
            { id: 'bn', label: 'বাংলা' },
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setWaLang(l.id)}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                waLang === l.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-stone-800 text-slate-600 dark:text-stone-300 hover:bg-emerald-50 dark:hover:bg-stone-700'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {waPlaceholders.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-slate-600 dark:text-stone-400">
            Click a dynamic field to insert into the template:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {waPlaceholders.map((ph) => (
              <button
                key={ph}
                type="button"
                onClick={() =>
                  setWaTemplates((prev) => ({
                    ...prev,
                    [waLang]: `${prev?.[waLang] || ''}${prev?.[waLang]?.endsWith('\n') || !prev?.[waLang] ? '' : ' '}${ph}`,
                  }))
                }
                className="px-2 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-mono text-[10px] font-bold hover:bg-emerald-100 cursor-pointer"
              >
                {ph}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">
            Template Editor ({waLang.toUpperCase()})
          </label>
          <textarea
            rows={10}
            value={waTemplates[waLang] || ''}
            onChange={(e) => setWaTemplates((prev) => ({ ...prev, [waLang]: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-mono text-xs text-slate-800 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-stone-300">
            Live WhatsApp Preview
          </label>
          <div className="h-[220px] overflow-y-auto p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs text-slate-800 dark:text-stone-200 whitespace-pre-wrap font-sans leading-relaxed">
            {renderSamplePreview(waTemplates[waLang])}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
          {waSavedMsg && (
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>{waSavedMsg}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetWhatsappTemplate}
            disabled={waSaving}
            className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 hover:bg-slate-100 text-slate-700 dark:text-stone-300 font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Default</span>
          </button>
          <button
            type="button"
            onClick={handleSaveWhatsappTemplate}
            disabled={waSaving}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{waSaving ? 'Saving...' : 'Save WhatsApp Format'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function DataBackupExportPanel({ clients = [], astrologers = [], vendors = [] }) {
  const [exporting, setExporting] = useState(false);

  const handleFullJsonBackup = async () => {
    setExporting(true);
    try {
      const data = await API.getCompanyBackup();
      downloadBlob(`astrojit_backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json');
    } catch (err) {
      alert(err.message || 'Backup failed');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#1E1815] border border-slate-200 dark:border-stone-700 rounded-2xl p-5 space-y-4 text-xs">
      <div className="flex items-center gap-2 border-b border-slate-100 dark:border-stone-800 pb-3">
        <ShieldCheck className="w-5 h-5 text-emerald-600" />
        <div>
          <h3 className="font-bold text-sm text-slate-900 dark:text-stone-100">Super Admin Data Export & Backup</h3>
          <p className="text-slate-500">Download full JSON database backups or CSV spreadsheets for offline accounting.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={handleFullJsonBackup}
          disabled={exporting}
          className="p-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex flex-col items-center gap-2 cursor-pointer"
        >
          <Database className="w-6 h-6" />
          <span>{exporting ? 'Exporting...' : 'Full JSON Backup'}</span>
        </button>

        <button
          type="button"
          onClick={() => downloadBlob('astrojit_clients.csv', toCsv(clients, [
            { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'mobile', label: 'Mobile' },
            { key: 'gender', label: 'Gender' }, { key: 'dob', label: 'DOB' }, { key: 'dobPlace', label: 'Place' }
          ]), 'text/csv')}
          className="p-4 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold flex flex-col items-center gap-2 cursor-pointer hover:bg-slate-100"
        >
          <Download className="w-6 h-6 text-indigo-600" />
          <span>Export Clients CSV ({clients.length})</span>
        </button>

        <button
          type="button"
          onClick={() => downloadBlob('astrojit_astrologers.csv', toCsv(astrologers, [
            { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'mobile', label: 'Mobile' },
            { key: 'referralCode', label: 'ReferralCode' }, { key: 'experience', label: 'Experience' }
          ]), 'text/csv')}
          className="p-4 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold flex flex-col items-center gap-2 cursor-pointer hover:bg-slate-100"
        >
          <Download className="w-6 h-6 text-amber-600" />
          <span>Export Astrologers CSV ({astrologers.length})</span>
        </button>

        <button
          type="button"
          onClick={() => downloadBlob('astrojit_vendors.csv', toCsv(vendors, [
            { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'shopName', label: 'Shop' }, { key: 'mobile', label: 'Mobile' }
          ]), 'text/csv')}
          className="p-4 rounded-xl border border-slate-200 dark:border-stone-700 bg-slate-50 dark:bg-stone-900 font-bold flex flex-col items-center gap-2 cursor-pointer hover:bg-slate-100"
        >
          <Download className="w-6 h-6 text-rose-600" />
          <span>Export Vendors CSV ({vendors.length})</span>
        </button>
      </div>
    </div>
  );
}
