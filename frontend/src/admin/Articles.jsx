import React, { useCallback, useEffect, useState } from 'react';
import { Pencil, Trash2, Eye, EyeOff, Radio, ExternalLink, Search, FilePlus2, Share2 } from 'lucide-react';
import api from '../api/client';
import { Link, navigate, useLocation, useQuery } from '../lib/router';
import { Card, PageHeader, StatusPill, Btn, Modal, inputCls, Notice } from './ui';
import { Img, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { errMsg, fmtDate, isStaff } from '../lib/format';

const TABS = [['all', 'All'], ['Published', 'Published'], ['Draft', 'Drafts'], ['Pending', 'In review']];

export default function Articles() {
  const { user } = useAuth();
  const { categories, showToast } = useSite();
  const { search: qs } = useLocation();
  const statusFromUrl = useQuery(qs).get('status') || 'all';

  const [status, setStatus] = useState(statusFromUrl);
  const [category, setCategory] = useState('all');
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const editor = isStaff(user);

  useEffect(() => { setStatus(statusFromUrl); setPage(1); }, [statusFromUrl]);
  useEffect(() => { const t = setTimeout(() => { setTerm(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/articles', { params: { status, category, search: term, page, limit: 15 } });
      setRows(data.data); setMeta({ total: data.total, pages: data.pages || 1 }); setError('');
    } catch (e) { setError(errMsg(e)); }
    finally { setLoading(false); }
  }, [status, category, term, page]);
  useEffect(() => { load(); }, [load]);

  const patch = async (a, body, okMsg) => {
    setBusyId(a._id);
    try { await api.put(`/articles/${a._id}`, body); showToast(okMsg); await load(); }
    catch (e) { showToast(errMsg(e), 'error'); }
    finally { setBusyId(null); }
  };

  const remove = async () => {
    const a = toDelete;
    setBusyId(a._id);
    try { await api.delete(`/articles/${a._id}`); showToast('Article deleted'); setToDelete(null); await load(); }
    catch (e) { showToast(errMsg(e), 'error'); }
    finally { setBusyId(null); }
  };

  const shareToWhatsApp = (a) => {
    const headline = a.titleEnglish || a.titleHindi || 'Objection News';
    const link = `${window.location.origin}/share/article/${a.slug}`;
    const text = `🔴 *BREAKING NEWS*\n\n*${headline}*\n\nRead full story: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const setTab = (id) => { setStatus(id); setPage(1); navigate(id === 'all' ? '/admin/articles' : `/admin/articles?status=${id}`, { replace: true }); };

  return (
    <>
      <PageHeader title="Articles" subtitle={`${meta.total} ${meta.total === 1 ? 'article' : 'articles'}${status !== 'all' ? ` · ${status === 'Pending' ? 'in review' : status.toLowerCase()}` : ''}`}
        actions={<Link to="/admin/articles/new"><Btn><FilePlus2 className="w-4 h-4" />New article</Btn></Link>} />

      <Card pad={false}>
        <div className="p-4 border-b border-stone-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1" role="tablist">
            {TABS.map(([id, label]) => (
              <button key={id} role="tab" aria-selected={status === id} onClick={() => setTab(id)}
                className={`px-3 py-1.5 text-sm font-bold rounded-sm ${status === id ? 'bg-ink text-white' : 'text-stone-600 hover:bg-stone-100'}`}>{label}</button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className={`${inputCls} sm:w-48`} aria-label="Filter by category">
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search headlines" aria-label="Search articles" className={`${inputCls} pl-9`} />
            </div>
          </div>
        </div>

        {error && <div className="p-4"><Notice>{error}</Notice></div>}
        {loading ? <Spinner label="Loading articles…" /> : rows.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-serif text-lg font-bold">No articles match</p>
            <p className="text-sm text-stone-500 mt-1">Try another filter, or write a new article.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-stone-500 text-xs font-bold border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-4 w-20">Image</th><th className="py-2.5 px-4">Headline</th>
                  <th className="py-2.5 px-4 hidden md:table-cell">Category</th><th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 hidden lg:table-cell">Updated</th><th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {rows.map((a) => (
                  <tr key={a._id} className="hover:bg-stone-50">
                    <td className="py-3 px-4"><Img src={a.image} className="w-14 h-10 object-cover rounded-sm" /></td>
                    <td className="py-3 px-4 max-w-[22rem] xl:max-w-xl">
                      <Link to={`/admin/articles/${a._id}/edit`} className="font-semibold text-ink hover:text-brand line-clamp-2">{a.titleEnglish || a.titleHindi || 'Untitled'}</Link>
                      <div className="flex gap-1.5 mt-1">
                        {a.isBreaking && <span className="text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-1.5 rounded-sm">Breaking</span>}
                        {a.isFeatured && <span className="text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 px-1.5 rounded-sm">Lead</span>}
                        <span className="text-xs text-stone-400 md:hidden">{a.category}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell text-stone-700">{a.category}</td>
                    <td className="py-3 px-4"><StatusPill status={a.status} /></td>
                    <td className="py-3 px-4 hidden lg:table-cell text-stone-500 whitespace-nowrap">{fmtDate(a.updatedAt || a.createdAt)}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-0.5">
                        {a.status === 'Published' && (
                          <button
                            type="button"
                            onClick={() => shareToWhatsApp(a)}
                            aria-label="Share to WhatsApp"
                            title="Share to WhatsApp"
                            className="p-2 rounded-sm text-[#25D366] hover:bg-green-50 hover:text-[#1da851]"
                          >
                            <Share2 className="w-4 h-4" />
                          </button>
                        )}
                        {editor && (a.status === 'Published'
                          ? <IconBtn label="Unpublish" disabled={busyId === a._id} onClick={() => patch(a, { status: 'Draft' }, 'Unpublished. Moved to drafts')}><EyeOff className="w-4 h-4" /></IconBtn>
                          : <IconBtn label="Publish" disabled={busyId === a._id} onClick={() => patch(a, { status: 'Published' }, 'Published')}><Eye className="w-4 h-4" /></IconBtn>)}
                        {editor && a.status === 'Published' && (
                          <IconBtn label={a.isBreaking ? 'Remove from breaking' : 'Mark as breaking'} active={a.isBreaking} disabled={busyId === a._id}
                            onClick={() => patch(a, { isBreaking: !a.isBreaking }, a.isBreaking ? 'Removed from breaking news' : 'Marked as breaking news')}><Radio className="w-4 h-4" /></IconBtn>
                        )}
                        <a href={`/article/${a.slug}`} target="_blank" rel="noopener noreferrer" aria-label="Open on site" title="Open on site" className="p-2 text-stone-400 hover:text-ink"><ExternalLink className="w-4 h-4" /></a>
                        <IconBtn label="Edit" onClick={() => navigate(`/admin/articles/${a._id}/edit`)}><Pencil className="w-4 h-4" /></IconBtn>
                        {editor && <IconBtn label="Delete" danger onClick={() => setToDelete(a)}><Trash2 className="w-4 h-4" /></IconBtn>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-stone-200 text-sm">
            <span className="text-stone-500">Page {page} of {meta.pages}</span>
            <div className="flex gap-2">
              <Btn variant="ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Btn>
              <Btn variant="ghost" disabled={page >= meta.pages} onClick={() => setPage(page + 1)}>Next</Btn>
            </div>
          </div>
        )}
      </Card>

      {toDelete && (
        <Modal title="Delete this article?" onClose={() => setToDelete(null)}>
          <p className="text-sm text-stone-700">“{toDelete.titleEnglish || toDelete.titleHindi}” will be permanently removed, including any reader bookmarks. This cannot be undone.</p>
          <div className="flex justify-end gap-2 mt-5">
            <Btn variant="ghost" onClick={() => setToDelete(null)}>Keep article</Btn>
            <Btn variant="danger" busy={busyId === toDelete._id} onClick={remove}>Delete article</Btn>
          </div>
        </Modal>
      )}
    </>
  );
}

const IconBtn = ({ label, children, onClick, danger, active, disabled }) => (
  <button onClick={onClick} disabled={disabled} aria-label={label} title={label}
    className={`p-2 rounded-sm disabled:opacity-40 ${danger ? 'text-stone-400 hover:text-rose-600 hover:bg-rose-50' : active ? 'text-brand bg-brand-soft' : 'text-stone-400 hover:text-ink hover:bg-stone-100'}`}>{children}</button>
);