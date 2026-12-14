import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, Plus } from 'lucide-react';
import api from '../api/client';
import { Card, PageHeader, Btn, Label, inputCls, Notice, Switch, Modal } from './ui';
import { Spinner } from '../components/ui';
import { useSite } from '../context/SiteContext';
import { errMsg } from '../lib/format';

const BLANK = { headlineEnglish: '', headlineHindi: '', label: 'LIVE', articleId: '', priority: 0 };
const LABEL_TONE = { BREAKING: 'bg-rose-50 text-rose-700 border-rose-200', LIVE: 'bg-brand-soft text-brand border-brand/30', UPDATE: 'bg-amber-50 text-amber-800 border-amber-200' };

export default function Live() {
  const { showToast } = useSite();
  const [items, setItems] = useState([]);
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null); // null | {id?, ...fields}
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      const [l, a] = await Promise.all([api.get('/admin/live'), api.get('/admin/articles', { params: { status: 'Published', limit: 50 } })]);
      setItems(l.data.data); setArticles(a.data.data); setError('');
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (e) => {
    e.preventDefault(); setSaving(true);
    const { id, ...body } = form;
    body.articleId = body.articleId || null;
    try {
      id ? await api.put(`/admin/live/${id}`, body) : await api.post('/admin/live', body);
      showToast(id ? 'Live item updated' : 'Live item added'); setForm(null); await load();
    } catch (err) { showToast(errMsg(err), 'error'); } finally { setSaving(false); }
  };

  const toggleActive = async (i, v) => {
    setBusyId(i._id);
    try { await api.put(`/admin/live/${i._id}`, { isActive: v }); showToast(v ? 'Live item is on air' : 'Live item paused'); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setBusyId(null); }
  };

  const toggleBreaking = async (a, v) => {
    setBusyId(a._id);
    try { await api.put(`/articles/${a._id}`, { isBreaking: v }); showToast(v ? 'Marked as breaking news' : 'Removed from breaking news'); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setBusyId(null); }
  };

  const remove = async () => {
    setBusyId(del._id);
    try { await api.delete(`/admin/live/${del._id}`); showToast('Live item deleted'); setDel(null); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setBusyId(null); }
  };

  if (loading) return <Spinner label="Loading live desk…" />;
  const breaking = articles.filter((a) => a.isBreaking);
  const others = articles.filter((a) => !a.isBreaking);

  return (
    <>
      <PageHeader title="Live and breaking" subtitle="Everything active here rotates in the live presenter at the top of the site."
        actions={<Btn onClick={() => setForm({ ...BLANK })}><Plus className="w-4 h-4" />Add live item</Btn>} />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
        <Card title="Live items" pad={false}>
          {items.length === 0 ? <p className="p-5 text-sm text-stone-500">No live items yet. Add a headline to put it on air.</p> : (
            <ul className="divide-y divide-stone-100">
              {items.map((i) => (
                <li key={i._id} className="px-5 py-3.5 flex items-start gap-3">
                  <span className={`text-[11px] font-bold border px-1.5 py-0.5 rounded-sm mt-0.5 ${LABEL_TONE[i.label]}`}>{i.label}</span>
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${i.isActive ? '' : 'text-stone-400'}`}>{i.headlineEnglish}</p>
                    {i.headlineHindi && <p className="text-xs text-stone-500 mt-0.5">{i.headlineHindi}</p>}
                    <p className="text-xs text-stone-400 mt-1">Priority {i.priority}{i.articleId ? ' · linked to an article' : ''}</p>
                  </div>
                  <Switch label={`${i.isActive ? 'Pause' : 'Activate'} live item`} checked={i.isActive} disabled={busyId === i._id} onChange={(v) => toggleActive(i, v)} />
                  <button aria-label="Edit live item" onClick={() => setForm({ id: i._id, headlineEnglish: i.headlineEnglish, headlineHindi: i.headlineHindi, label: i.label, articleId: i.articleId || '', priority: i.priority })} className="p-1.5 text-stone-400 hover:text-ink"><Pencil className="w-4 h-4" /></button>
                  <button aria-label="Delete live item" onClick={() => setDel(i)} className="p-1.5 text-stone-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Breaking stories" pad={false}>
          <p className="px-5 pt-4 text-sm text-stone-500">Published stories marked as breaking also appear in the presenter and carry a Breaking tag.</p>
          <ul className="divide-y divide-stone-100 mt-3">
            {[...breaking, ...others].slice(0, 20).map((a) => (
              <li key={a._id} className="px-5 py-3 flex items-center gap-3">
                <span className="flex-1 min-w-0 text-sm font-semibold line-clamp-2">{a.titleEnglish || a.titleHindi}</span>
                <Switch label={`Breaking: ${a.titleEnglish}`} checked={a.isBreaking} disabled={busyId === a._id} onChange={(v) => toggleBreaking(a, v)} />
              </li>
            ))}
            {articles.length === 0 && <li className="px-5 py-6 text-sm text-stone-500">Publish an article to mark it as breaking.</li>}
          </ul>
        </Card>
      </div>

      {form && (
        <Modal title={form.id ? 'Edit live item' : 'Add live item'} onClose={() => setForm(null)} wide>
          <form onSubmit={save} className="space-y-4">
            <div><Label htmlFor="he">Headline (English)</Label><input id="he" required maxLength={220} className={inputCls} value={form.headlineEnglish} onChange={(e) => setForm({ ...form, headlineEnglish: e.target.value })} /></div>
            <div><Label htmlFor="hh" hint="optional">शीर्षक (Hindi)</Label><input id="hh" maxLength={220} className={inputCls} value={form.headlineHindi} onChange={(e) => setForm({ ...form, headlineHindi: e.target.value })} /></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><Label htmlFor="lb">Label</Label>
                <select id="lb" className={inputCls} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}>{['LIVE', 'BREAKING', 'UPDATE'].map((l) => <option key={l}>{l}</option>)}</select>
              </div>
              <div><Label htmlFor="pr" hint="higher shows first">Priority</Label><input id="pr" type="number" className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} /></div>
            </div>
            <div><Label htmlFor="la" hint="optional">Link to an article</Label>
              <select id="la" className={inputCls} value={form.articleId} onChange={(e) => setForm({ ...form, articleId: e.target.value })}>
                <option value="">No link</option>
                {articles.map((a) => <option key={a._id} value={a._id}>{(a.titleEnglish || a.titleHindi).slice(0, 80)}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Btn type="button" variant="ghost" onClick={() => setForm(null)}>Cancel</Btn>
              <Btn busy={saving}>{form.id ? 'Save changes' : 'Add live item'}</Btn>
            </div>
          </form>
        </Modal>
      )}

      {del && (
        <Modal title="Delete this live item?" onClose={() => setDel(null)}>
          <p className="text-sm text-stone-700">“{del.headlineEnglish}” will be removed from the live presenter.</p>
          <div className="flex justify-end gap-2 mt-5"><Btn variant="ghost" onClick={() => setDel(null)}>Keep item</Btn><Btn variant="danger" busy={busyId === del._id} onClick={remove}>Delete item</Btn></div>
        </Modal>
      )}
    </>
  );
}
