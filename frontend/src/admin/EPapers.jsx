import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, ExternalLink, FileText } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/epapers');
      setRows(data.data || []);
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

  if (loading) return <Spinner label="Loading E-Paper editions…" />;

  return (
    <>
      <PageHeader title="E-Paper Desk" subtitle="Upload daily E-Paper editions. Readers can subscribe for ₹99/month to read them." />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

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
    </>
  );
}