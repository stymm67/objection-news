import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Copy, Trash2 } from 'lucide-react';
import api from '../api/client';
import { PageHeader, Btn, Modal, Notice } from './ui';
import { Spinner, Img, EmptyState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { errMsg, isStaff } from '../lib/format';

const kb = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export default function Media() {
  const { user } = useAuth();
  const { showToast } = useSite();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState(null);
  const input = useRef();

  const load = useCallback(async () => {
    try { const { data } = await api.get('/admin/media'); setFiles(data.data); setError(''); }
    catch (e) { setError(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const upload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { showToast('Image must be smaller than 5 MB', 'error'); e.target.value = ''; return; }
    const fd = new FormData(); fd.append('imageFile', f);
    setBusy(true);
    try { await api.post('/admin/media', fd); showToast('Image uploaded'); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setBusy(false); e.target.value = ''; }
  };

  const copy = async (url) => { try { await navigator.clipboard.writeText(url); showToast('Image URL copied'); } catch { showToast('Could not copy the URL', 'error'); } };
  const remove = async () => {
    setBusy(true);
    try { await api.delete(`/admin/media/${encodeURIComponent(del.name)}`); showToast('Image deleted'); setDel(null); await load(); }
    catch (err) { showToast(errMsg(err), 'error'); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Media library" subtitle="Images uploaded for articles. Paste a URL into any article, or upload straight from the article editor."
        actions={<><input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={upload} className="hidden" aria-label="Upload image" /><Btn busy={busy} onClick={() => input.current?.click()}><Upload className="w-4 h-4" />Upload image</Btn></>} />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}
      {loading ? <Spinner label="Loading images…" /> : files.length === 0 ? (
        <EmptyState title="No uploaded images yet" text="Uploaded images are stored in your Supabase storage bucket." />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6 gap-4">
          {files.map((f) => (
            <figure key={f.name} className="bg-white border border-stone-200 rounded-sm overflow-hidden group">
              <div className="aspect-[4/3] bg-stone-100"><Img src={f.url} className="w-full h-full object-cover" /></div>
              <figcaption className="p-2.5">
                <p className="text-xs font-semibold truncate" title={f.name}>{f.name}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <span className="text-xs text-stone-400">{f.size ? kb(f.size) : ''}</span>
                  <div className="flex">
                    <button aria-label="Copy URL" title="Copy URL" onClick={() => copy(f.url)} className="p-1.5 text-stone-400 hover:text-ink"><Copy className="w-4 h-4" /></button>
                    {isStaff(user) && <button aria-label="Delete image" title="Delete" onClick={() => setDel(f)} className="p-1.5 text-stone-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>}
                  </div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      {del && (
        <Modal title="Delete this image?" onClose={() => setDel(null)}>
          <p className="text-sm text-stone-700">Articles that still use this image will show a blank placeholder until you replace it.</p>
          <div className="flex justify-end gap-2 mt-5"><Btn variant="ghost" onClick={() => setDel(null)}>Keep image</Btn><Btn variant="danger" busy={busy} onClick={remove}>Delete image</Btn></div>
        </Modal>
      )}
    </>
  );
}
