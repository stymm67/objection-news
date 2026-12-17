import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, ExternalLink, FileText, Check, X, Image as ImageIcon } from 'lucide-react';
import api from '../api/client';
import { Card, PageHeader, Btn, Label, inputCls, Notice, Switch } from './ui';
import { Spinner } from '../components/ui';
import { useSite } from '../context/SiteContext';
import { errMsg } from '../lib/format';

const EMPTY = {
  title: '',
  edition: 'Ranchi Edition',
  publishDate: new Date().toISOString().slice(0, 10),
  coverImage: '',
  pdfUrl: '',
  summary: ''
};

export default function EPapers() {
  const { showToast } = useSite();
  const [rows, setRows] = useState([]);
  const [subs, setSubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [previewImg, setPreviewImg] = useState('');

  const load = useCallback(async () => {
    try {
      const [epRes, subRes] = await Promise.all([
        api.get('/admin/epapers'),
        api.get('/admin/epapers/subscriptions')
      ]);
      setRows(epRes.data.data || []);
      setSubs(subRes.data.data || []);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/epapers', form);
      setForm({ ...EMPTY, publishDate: new Date().toISOString().slice(0, 10) });
      showToast('E-Paper edition published');
      await load();
    } catch (err) {
      showToast(errMsg(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (item, v) => {
    try {
      await api.put(`/admin/epapers/${item._id}`, { isActive: v });
      await load();
    } catch (err) {
      showToast(errMsg(err), 'error');
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete “${item.title}”?`)) return;
    try {
      await api.delete(`/admin/epapers/${item._id}`);
      showToast('E-Paper deleted');
      await load();
    } catch (err) {
      showToast(errMsg(err), 'error');
    }
  };

  const updateSub = async (id, status) => {
    try {
      await api.put(`/admin/epapers/subscriptions/${id}`, { status });
      showToast(status === 'active' ? 'Subscription approved (12 months)' : 'Payment rejected');
      await load();
    } catch (err) {
      showToast(errMsg(err), 'error');
    }
  };

  if (loading) return <Spinner label="Loading E-Paper desk…" />;

  return (
    <>
      <PageHeader title="E-Paper Desk" subtitle="Upload daily E-Paper editions and approve ₹99 (12 months) UPI subscriptions." />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

      {/* Pending & Recent UPI Subscriptions */}
      <Card title="UPI Subscription Requests (₹99 / 12 months)" className="mb-6" pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs font-bold border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-4">Reader</th>
                <th className="py-2.5 px-4">UTR / Ref No.</th>
                <th className="py-2.5 px-4">Screenshot</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {subs.length === 0 ? (
                <tr><td colSpan={5} className="py-6 text-center text-stone-400">No UPI payment requests yet.</td></tr>
              ) : subs.map((s) => (
                <tr key={s.id} className="hover:bg-stone-50">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink">{s.user_name || 'Reader'}</div>
                    <div className="text-xs text-stone-500">{s.user_email}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-xs font-bold">{s.utr_number || '—'}</td>
                  <td className="py-3 px-4">
                    {s.screenshot_url ? (
                      <button
                        type="button"
                        onClick={() => setPreviewImg(s.screenshot_url)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
                      >
                        <ImageIcon className="w-3.5 h-3.5" /> View Screenshot
                      </button>
                    ) : (
                      <span className="text-xs text-stone-400">No image</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-block text-[11px] font-bold uppercase px-2 py-0.5 rounded-sm ${
                      s.status === 'active' ? 'bg-emerald-100 text-emerald-800'
                      : s.status === 'rejected' ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                    }`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    {s.status === 'pending' && (
                      <div className="inline-flex gap-1">
                        <button onClick={() => updateSub(s.id, 'active')} title="Approve (12 months)" className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1 rounded-sm">
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button onClick={() => updateSub(s.id, 'rejected')} title="Reject" className="inline-flex items-center gap-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold px-2.5 py-1 rounded-sm">
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Add new E-Paper edition" className="mb-6">
        <form onSubmit={create} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="ep-title">Title</Label>
            <input id="ep-title" required className={inputCls} value={form.title} onChange={set('title')} placeholder="Morning Edition — 17 Dec 2026" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="ep-edition">Edition / City</Label>
              <input id="ep-edition" className={inputCls} value={form.edition} onChange={set('edition')} placeholder="Ranchi Edition" />
            </div>
            <div>
              <Label htmlFor="ep-date">Publish Date</Label>
              <input id="ep-date" type="date" required className={inputCls} value={form.publishDate} onChange={set('publishDate')} />
            </div>
          </div>
          <div>
            <Label htmlFor="ep-pdf">PDF / E-Paper Link</Label>
            <input id="ep-pdf" required className={inputCls} value={form.pdfUrl} onChange={set('pdfUrl')} placeholder="https://.../epaper.pdf" />
          </div>
          <div>
            <Label htmlFor="ep-cover" hint="optional">Cover Image URL</Label>
            <input id="ep-cover" className={inputCls} value={form.coverImage} onChange={set('coverImage')} placeholder="https://.../cover.jpg" />
          </div>
          <div className="md:col-span-2">
            <Label htmlFor="ep-sum" hint="optional">Highlights / Summary</Label>
            <textarea id="ep-sum" rows={2} className={inputCls} value={form.summary} onChange={set('summary')} placeholder="Today's front page stories, budget analysis, Jharkhand updates…" />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <Btn type="submit" busy={saving}><Plus className="w-4 h-4" />Publish E-Paper</Btn>
          </div>
        </form>
      </Card>

      <Card pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs font-bold border-b border-stone-200">
              <tr>
                <th className="py-2.5 px-4">Edition</th>
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">PDF</th>
                <th className="py-2.5 px-4">Visible</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.length === 0 ? (
                <tr><td colSpan={5} className="py-8 text-center text-stone-400">No E-Paper editions added yet.</td></tr>
              ) : rows.map((item) => (
                <tr key={item._id} className="hover:bg-stone-50">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-ink">{item.title}</div>
                    <div className="text-xs text-stone-500">{item.edition}</div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap tabular-nums">{item.publishDate}</td>
                  <td className="py-3 px-4">
                    <a href={item.pdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
                      <FileText className="w-3.5 h-3.5" />Open PDF <ExternalLink className="w-3 h-3" />
                    </a>
                  </td>
                  <td className="py-3 px-4">
                    <Switch label={`Show ${item.title}`} checked={item.isActive} onChange={(v) => toggleActive(item, v)} />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button onClick={() => remove(item)} aria-label={`Delete ${item.title}`} className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-sm">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Screenshot Preview Modal */}
      {previewImg && (
        <div className="fixed inset-0 z-[95] bg-black/75 flex items-center justify-center p-4" onClick={() => setPreviewImg('')}>
          <div className="relative max-w-lg w-full bg-white p-2 rounded-sm shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setPreviewImg('')} aria-label="Close" className="absolute -top-3 -right-3 bg-ink text-white rounded-full p-1.5 shadow">
              <X className="w-4 h-4" />
            </button>
            <img src={previewImg} alt="Payment screenshot" className="w-full max-h-[80vh] object-contain rounded-sm" />
          </div>
        </div>
      )}
    </>
  );
}