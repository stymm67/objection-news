import React, { useCallback, useEffect, useState } from 'react';
import { Trash2, UserPlus, Search, KeyRound } from 'lucide-react';
import api from '../api/client';
import { Card, PageHeader, Btn, Modal, Label, inputCls, Notice, Switch } from './ui';
import { Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { errMsg, fmtDate, roleLabel } from '../lib/format';

const ROLES = [['SuperAdmin', 'Super Admin'], ['Admin', 'Admin'], ['User', 'User']];
const ROLE_HELP = {
  SuperAdmin: 'Full control: all news, categories, live news, users and settings.',
  Admin: 'Can add, edit, publish and delete news with photos and videos.',
  User: 'Reader account. Can view news and save stories.'
};
const BLANK = { name: '', email: '', password: '', role: 'Admin' };

export default function Users() {
  const { user: me } = useAuth();
  const { showToast } = useSite();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [role, setRole] = useState('all');
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [del, setDel] = useState(null);
  const [pw, setPw] = useState(null);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => { const t = setTimeout(() => { setTerm(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/users', { params: { role, search: term, page, limit: 20 } });
      setRows(data.data); setMeta({ total: data.total, pages: data.pages || 1 }); setError('');
    } catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, [role, term, page]);
  useEffect(() => { load(); }, [load]);

  const patch = async (u, body, msg) => {
    setBusyId(u._id);
    try { await api.put(`/admin/users/${u._id}`, body); showToast(msg); await load(); }
    catch (e) { showToast(errMsg(e), 'error'); } finally { setBusyId(null); }
  };

  const create = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await api.post('/admin/users', form); showToast('Account created'); setForm(null); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setSaving(false); }
  };

  const remove = async () => {
    setBusyId(del._id);
    try { await api.delete(`/admin/users/${del._id}`); showToast('Account deleted'); setDel(null); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setBusyId(null); }
  };

  const resetPw = async (e) => {
    e.preventDefault(); setSaving(true);
    try { await api.put(`/admin/users/${pw.user._id}`, { password: pw.value }); showToast('Password updated'); setPw(null); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setSaving(false); }
  };

  return (
    <>
      <PageHeader title="Users and roles" subtitle="Only Super Admins can create admins and change who can do what."
        actions={<Btn onClick={() => setForm({ ...BLANK })}><UserPlus className="w-4 h-4" />Add account</Btn>} />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        {ROLES.map(([id, label]) => (
          <div key={id} className="bg-white border border-stone-200 rounded-sm p-4"><div className="font-bold text-sm">{label}</div><p className="text-xs text-stone-500 mt-1">{ROLE_HELP[id]}</p></div>
        ))}
      </div>

      <Card pad={false}>
        <div className="p-4 border-b border-stone-200 flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
          <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} className={`${inputCls} sm:w-48`} aria-label="Filter by role">
            <option value="all">All roles</option>{ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <div className="relative sm:w-72">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or email" aria-label="Search users" className={`${inputCls} pl-9`} />
          </div>
        </div>

        {loading ? <Spinner label="Loading users…" /> : rows.length === 0 ? <p className="p-8 text-center text-sm text-stone-500">No accounts match.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-stone-50 text-stone-500 text-xs font-bold border-b border-stone-200">
                <tr><th className="py-2.5 px-4">Name</th><th className="py-2.5 px-4">Role</th><th className="py-2.5 px-4">Active</th><th className="py-2.5 px-4 hidden md:table-cell">Joined</th><th className="py-2.5 px-4 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((u) => {
                  const self = u._id === me._id;
                  return (
                    <tr key={u._id} className="hover:bg-stone-50">
                      <td className="py-3 px-4"><div className="font-semibold">{u.name}{self && <span className="ml-2 text-[11px] font-bold text-brand">You</span>}</div><div className="text-xs text-stone-500">{u.email}</div></td>
                      <td className="py-3 px-4">
                        <select aria-label={`Role for ${u.name}`} value={u.role} disabled={self || busyId === u._id} className={`${inputCls} !py-1.5 w-36`}
                          onChange={(e) => patch(u, { role: e.target.value }, `${u.name} is now ${roleLabel(e.target.value)}`)}>
                          {ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                        </select>
                      </td>
                      <td className="py-3 px-4"><Switch label={`Active: ${u.name}`} checked={u.isActive} disabled={self || busyId === u._id} onChange={(v) => patch(u, { isActive: v }, v ? 'Account activated' : 'Account deactivated')} /></td>
                      <td className="py-3 px-4 hidden md:table-cell text-stone-500 whitespace-nowrap">{fmtDate(u.createdAt)}</td>
                      <td className="py-3 px-4">
                        <div className="flex justify-end gap-0.5">
                          <button aria-label={`Reset password for ${u.name}`} title="Reset password" onClick={() => setPw({ user: u, value: '' })} className="p-2 text-stone-400 hover:text-ink hover:bg-stone-100 rounded-sm"><KeyRound className="w-4 h-4" /></button>
                          <button aria-label={`Delete ${u.name}`} title="Delete" disabled={self} onClick={() => setDel(u)} className="p-2 text-stone-400 hover:text-rose-600 hover:bg-rose-50 rounded-sm disabled:opacity-30"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {meta.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-stone-200 text-sm">
            <span className="text-stone-500">Page {page} of {meta.pages} · {meta.total} accounts</span>
            <div className="flex gap-2"><Btn variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn><Btn variant="ghost" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}>Next</Btn></div>
          </div>
        )}
      </Card>

      {form && (
        <Modal title="Add account" onClose={() => setForm(null)}>
          <form onSubmit={create} className="space-y-4">
            <div><Label htmlFor="un">Full name</Label><input id="un" required minLength={2} className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label htmlFor="ue">Email</Label><input id="ue" type="email" required className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label htmlFor="up" hint="min 8 characters">Password</Label><input id="up" type="text" required minLength={8} className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="off" /></div>
            <div><Label htmlFor="ur">Role</Label>
              <select id="ur" className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
              <p className="text-xs text-stone-500 mt-1">{ROLE_HELP[form.role]}</p>
            </div>
            <div className="flex justify-end gap-2 pt-1"><Btn type="button" variant="ghost" onClick={() => setForm(null)}>Cancel</Btn><Btn busy={saving}>Create account</Btn></div>
          </form>
        </Modal>
      )}

      {pw && (
        <Modal title={`Reset password for ${pw.user.name}`} onClose={() => setPw(null)}>
          <form onSubmit={resetPw} className="space-y-4">
            <div><Label htmlFor="np" hint="min 8 characters">New password</Label><input id="np" type="text" required minLength={8} className={inputCls} value={pw.value} onChange={(e) => setPw({ ...pw, value: e.target.value })} autoComplete="off" /></div>
            <div className="flex justify-end gap-2"><Btn type="button" variant="ghost" onClick={() => setPw(null)}>Cancel</Btn><Btn busy={saving}>Update password</Btn></div>
          </form>
        </Modal>
      )}

      {del && (
        <Modal title="Delete this account?" onClose={() => setDel(null)}>
          <p className="text-sm text-stone-700">{del.name} ({del.email}) and their saved stories will be permanently removed. Stories they published stay on the site.</p>
          <div className="flex justify-end gap-2 mt-5"><Btn variant="ghost" onClick={() => setDel(null)}>Keep account</Btn><Btn variant="danger" busy={busyId === del._id} onClick={remove}>Delete account</Btn></div>
        </Modal>
      )}
    </>
  );
}
