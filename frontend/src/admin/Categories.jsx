import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, Check, X, Plus, MapPin } from 'lucide-react';
import api from '../api/client';
import { Card, PageHeader, Btn, Modal, Label, inputCls, Notice, Switch } from './ui';
import { Spinner } from '../components/ui';
import { useSite } from '../context/SiteContext';
import { errMsg } from '../lib/format';

export default function Categories() {
  const { showToast, reloadCategories } = useSite();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [add, setAdd] = useState({ name: '', nameHindi: '' });
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState({ name: '', nameHindi: '' });
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [target, setTarget] = useState('');
  const [deleting, setDeleting] = useState(false);

  // City management state
  const [selectedStateId, setSelectedStateId] = useState('');
  const [cityInput, setCityInput] = useState('');
  const [savingCity, setSavingCity] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/categories');
      setRows(data.data);
      setError('');
      setSelectedStateId((prev) => prev || data.data.find((c) => ['Jharkhand', 'Bihar', 'Odisha'].includes(c.name))?._id || data.data[0]?._id || '');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const refresh = async () => { await load(); reloadCategories(); };

  const create = async (e) => {
    e.preventDefault(); setAdding(true);
    try { await api.post('/admin/categories', add); setAdd({ name: '', nameHindi: '' }); showToast('Category created'); await refresh(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setAdding(false); }
  };

  const save = async (c) => {
    setSaving(true);
    try { await api.put(`/admin/categories/${c._id}`, edit); showToast(edit.name !== c.name ? `Renamed to “${edit.name}”. Its articles moved with it` : 'Category updated'); setEditId(null); await refresh(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setSaving(false); }
  };

  const toggleNav = async (c, v) => {
    try { await api.put(`/admin/categories/${c._id}`, { showInNav: v }); await refresh(); }
    catch (err) { showToast(errMsg(err), 'error'); }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/admin/categories/${del._id}`, { params: del.articleCount > 0 ? { reassignTo: target } : {} });
      showToast('Category deleted'); setDel(null); await refresh();
    } catch (err) { showToast(errMsg(err), 'error'); } finally { setDeleting(false); }
  };
  const openDelete = (c) => { setDel(c); setTarget(rows.find((r) => r._id !== c._id)?.name || ''); };

  const activeState = rows.find((r) => r._id === selectedStateId);

  const addCity = async (e) => {
    e.preventDefault();
    const city = cityInput.trim();
    if (!city || !activeState) return;
    setSavingCity(true);
    try {
      const nextCities = [...(activeState.cities || []), city];
      await api.put(`/admin/categories/${activeState._id}`, { cities: nextCities });
      setCityInput('');
      showToast(`Added ${city} under ${activeState.name}`);
      await refresh();
    } catch (err) {
      showToast(errMsg(err), 'error');
    } finally {
      setSavingCity(false);
    }
  };

  const removeCity = async (cityToRemove) => {
    if (!activeState) return;
    setSavingCity(true);
    try {
      const nextCities = (activeState.cities || []).filter((c) => c !== cityToRemove);
      await api.put(`/admin/categories/${activeState._id}`, { cities: nextCities });
      showToast(`Removed ${cityToRemove}`);
      await refresh();
    } catch (err) {
      showToast(errMsg(err), 'error');
    } finally {
      setSavingCity(false);
    }
  };

  if (loading) return <Spinner label="Loading categories…" />;

  return (
    <>
      <PageHeader title="Categories & State Cities" subtitle="Manage sections in the navigation bar and add cities inside state categories." />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <Card title="Add a category / state">
          <form onSubmit={create} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <div><Label htmlFor="cn">Name</Label><input id="cn" required maxLength={60} className={inputCls} value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="West Bengal" /></div>
            <div><Label htmlFor="ch" hint="optional">Hindi name</Label><input id="ch" className={inputCls} value={add.nameHindi} onChange={(e) => setAdd({ ...add, nameHindi: e.target.value })} placeholder="पश्चिम बंगाल" /></div>
            <Btn busy={adding}><Plus className="w-4 h-4" />Add</Btn>
          </form>
        </Card>

        <Card title="Add cities inside a state">
          <form onSubmit={addCity} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
            <div>
              <Label htmlFor="st-select">Select State / Category</Label>
              <select id="st-select" className={inputCls} value={selectedStateId} onChange={(e) => setSelectedStateId(e.target.value)}>
                {rows.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <Label htmlFor="city-in">City name</Label>
              <input id="city-in" required maxLength={60} className={inputCls} value={cityInput} onChange={(e) => setCityInput(e.target.value)} placeholder="Ranchi, Hazaribagh…" />
            </div>
            <Btn busy={savingCity}><Plus className="w-4 h-4" />Add city</Btn>
          </form>
          {activeState && (
            <div className="mt-4 pt-3 border-t border-stone-100">
              <div className="text-xs font-bold uppercase tracking-wide text-stone-500 mb-2">
                Cities in {activeState.name} ({(activeState.cities || []).length})
              </div>
              {(activeState.cities || []).length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {activeState.cities.map((city) => (
                    <span key={city} className="inline-flex items-center gap-1.5 bg-stone-100 border border-stone-200 text-stone-800 text-xs font-semibold px-2.5 py-1 rounded-sm">
                      <MapPin className="w-3 h-3 text-brand" />
                      {city}
                      <button type="button" onClick={() => removeCity(city)} aria-label={`Remove ${city}`} className="text-stone-400 hover:text-rose-600 ml-0.5">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-stone-400">No cities added under {activeState.name} yet.</p>
              )}
            </div>
          )}
        </Card>
      </div>

      <Card pad={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-stone-50 text-stone-500 text-xs font-bold border-b border-stone-200">
              <tr><th className="py-2.5 px-4">Name</th><th className="py-2.5 px-4 hidden md:table-cell">Hindi name</th><th className="py-2.5 px-4 hidden lg:table-cell">Cities</th><th className="py-2.5 px-4">Articles</th><th className="py-2.5 px-4">In menu</th><th className="py-2.5 px-4 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {rows.map((c) => {
                const editing = editId === c._id;
                return (
                  <tr key={c._id} className="hover:bg-stone-50">
                    <td className="py-3 px-4 font-semibold">
                      {editing ? <input aria-label="Category name" className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} autoFocus /> : c.name}
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      {editing ? <input aria-label="Hindi name" className={inputCls} value={edit.nameHindi} onChange={(e) => setEdit({ ...edit, nameHindi: e.target.value })} /> : (c.nameHindi || <span className="text-stone-300">—</span>)}
                    </td>
                    <td className="py-3 px-4 hidden lg:table-cell text-xs text-stone-600">
                      {(c.cities || []).length > 0 ? c.cities.join(', ') : <span className="text-stone-300">—</span>}
                    </td>
                    <td className="py-3 px-4 tabular-nums">{c.articleCount}</td>
                    <td className="py-3 px-4"><Switch label={`Show ${c.name} in menu`} checked={c.showInNav} onChange={(v) => toggleNav(c, v)} /></td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-0.5">
                        {editing ? (
                          <>
                            <button aria-label="Save" disabled={saving || !edit.name.trim()} onClick={() => save(c)} className="p-2 text-emerald-700 hover:bg-emerald-50 rounded-sm disabled:opacity-40"><Check className="w-4 h-4" /></button>
                            <button aria-label="Cancel" onClick={() => setEditId(null)} className="p-2 text-stone-500 hover:bg-stone-100 rounded-sm"><X className="w-4 h-4" /></button>
                          </>
                        ) : (
                          <>
                            <button aria-label={`Rename ${c.name}`} title="Rename" onClick={() => { setEditId(c._id); setEdit({ name: c.name, nameHindi: c.nameHindi }); }} className="p-2 text-stone-400 hover:text-ink hover:bg-stone-100 rounded-sm"><Pencil className="w-4 h-4" /></button>
                            <button aria-label={`Delete ${c.name}`} title="Delete" onClick={() => openDelete(c)} className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-sm"><Trash2 className="w-4 h-4" /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {del && (
        <Modal title={`Delete “${del.name}”?`} onClose={() => setDel(null)}>
          {del.articleCount > 0 ? (
            <>
              <p className="text-sm text-stone-700">{del.articleCount} {del.articleCount === 1 ? 'article uses' : 'articles use'} this category. Choose where to move {del.articleCount === 1 ? 'it' : 'them'}.</p>
              <div className="mt-3"><Label htmlFor="rt">Move articles to</Label>
                <select id="rt" className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)}>{rows.filter((r) => r._id !== del._id).map((r) => <option key={r._id}>{r.name}</option>)}</select>
              </div>
            </>
          ) : <p className="text-sm text-stone-700">This category has no articles. Deleting it removes it from the site menu.</p>}
          <div className="flex justify-end gap-2 mt-5">
            <Btn variant="ghost" onClick={() => setDel(null)}>Keep category</Btn>
            <Btn variant="danger" busy={deleting} disabled={del.articleCount > 0 && !target} onClick={confirmDelete}>Delete category</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}