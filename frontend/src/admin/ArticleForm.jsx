import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ImagePlus, X, ArrowLeft, Video as VideoIcon } from 'lucide-react';
import VideoPlayer from '../components/VideoPlayer';
import api from '../api/client';
import { Link, navigate } from '../lib/router';
import { Card, PageHeader, Btn, Label, inputCls, Notice, Switch } from './ui';
import { Spinner, Img } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { errMsg, isStaff } from '../lib/format';

const EMPTY = {
  titleEnglish: '', titleHindi: '', summaryEnglish: '', summaryHindi: '', contentEnglish: '', contentHindi: '',
  primerText: '', category: '', state: 'Jharkhand', subRegion: '', imageCaption: '', image: '', videoUrl: '',
  isFeatured: false, isBreaking: false, status: 'Draft'
};

export default function ArticleForm({ id }) {
  const { user } = useAuth();
  const { categories, showToast } = useSite();
  const editor = isStaff(user);
  const [form, setForm] = useState({ ...EMPTY });
  const [loading, setLoading] = useState(!!id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const fileRef = useRef();
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState('');
  const videoRef = useRef();

  useEffect(() => {
    if (!form.category && categories.length) setForm((f) => ({ ...f, category: categories[0].name }));
  }, [categories]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!id) return;
    api.get(`/articles/${id}`, { params: { preview: 1 } })
      .then(({ data }) => {
        const a = data.data;
        setForm({
          titleEnglish: a.titleEnglish || '', titleHindi: a.titleHindi || '', summaryEnglish: a.summaryEnglish || '', summaryHindi: a.summaryHindi || '',
          contentEnglish: a.contentEnglish || '', contentHindi: a.contentHindi || '', primerText: (a.primerPoints || []).join('\n'),
          category: a.category, state: a.state || 'National', subRegion: a.subRegion || '', imageCaption: a.imageCaption || '', image: a.image || '', videoUrl: a.videoUrl || '',
          isFeatured: a.isFeatured, isBreaking: a.isBreaking, status: a.status
        });
      })
      .catch((e) => setError(errMsg(e, 'Could not load this article')))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);
  useEffect(() => () => videoPreview && URL.revokeObjectURL(videoPreview), [videoPreview]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  const categoryOptions = useMemo(() => {
    const names = categories.map((c) => c.name);
    return form.category && !names.includes(form.category) ? [form.category, ...names] : names;
  }, [categories, form.category]);

  const availableCities = useMemo(() => {
    const matched = categories.find((c) => c.name === form.category) || categories.find((c) => c.name === form.state);
    return Array.isArray(matched?.cities) ? matched.cities : [];
  }, [categories, form.category, form.state]);

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(f.type)) { setError('Choose a JPEG, PNG, WEBP or GIF image.'); return; }
    if (f.size > 5 * 1024 * 1024) { setError('Image must be smaller than 5 MB.'); return; }
    setError(''); setFile(f); setPreview(URL.createObjectURL(f));
  };
  const pickVideo = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!/^video\/(mp4|webm)$/.test(f.type)) { setError('Upload an MP4 or WEBM video, or paste a YouTube link.'); return; }
    if (f.size > 50 * 1024 * 1024) { setError('Video must be smaller than 50 MB. Paste a YouTube link for longer videos.'); return; }
    setError(''); setVideoFile(f); setVideoPreview(URL.createObjectURL(f));
  };
  const clearVideo = () => { setVideoFile(null); setVideoPreview(''); setForm((f) => ({ ...f, videoUrl: '' })); if (videoRef.current) videoRef.current.value = ''; };
  const clearFile = () => { setFile(null); setPreview(''); if (fileRef.current) fileRef.current.value = ''; };

  const submit = async (e, forceStatus) => {
    e?.preventDefault();
    setError('');
    if (!form.titleEnglish.trim() && !form.titleHindi.trim()) { setError('Add a headline in English or Hindi.'); return; }
    const status = forceStatus || form.status;
    const fd = new FormData();
    const { primerText, image, videoUrl, ...rest } = form;
    Object.entries({ ...rest, status }).forEach(([k, v]) => fd.append(k, typeof v === 'boolean' ? String(v) : v));
    fd.append('primerPoints', JSON.stringify(primerText.split('\n').map((s) => s.trim()).filter(Boolean)));
    if (image.trim()) fd.append('image', image.trim());
    if (file) fd.append('imageFile', file);
    fd.append('videoUrl', videoFile ? '' : videoUrl.trim());
    if (videoFile) fd.append('videoFile', videoFile);

    setSaving(true);
    try {
      const res = id ? await api.put(`/articles/${id}`, fd) : await api.post('/articles', fd);
      const saved = res.data.data;
      showToast(saved.status === 'Published' ? 'Published' : saved.status === 'Pending' ? 'Submitted for review' : 'Saved as draft');
      navigate('/admin/articles');
    } catch (err) {
      setError(errMsg(err, 'Could not save the article'));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally { setSaving(false); }
  };

  if (loading) return <Spinner label="Loading article…" />;
  const shownImage = preview || form.image;

  return (
    <form onSubmit={submit}>
      <Link to="/admin/articles" className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-brand mb-3"><ArrowLeft className="w-4 h-4" />All articles</Link>
      <PageHeader title={id ? 'Edit article' : 'New article'} subtitle="Write in English, Hindi or both. Readers see their chosen language." />
      {error && <div className="mb-4"><Notice>{error}</Notice></div>}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] gap-6 items-start">
        <div className="space-y-6">
          <Card title="Headline and summary">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div><Label htmlFor="te">Headline (English)</Label><input id="te" className={inputCls} value={form.titleEnglish} onChange={set('titleEnglish')} maxLength={250} /></div>
              <div><Label htmlFor="th">शीर्षक (Hindi)</Label><input id="th" className={inputCls} value={form.titleHindi} onChange={set('titleHindi')} maxLength={250} /></div>
              <div><Label htmlFor="se" hint="shown on cards">Summary (English)</Label><textarea id="se" rows={3} className={inputCls} value={form.summaryEnglish} onChange={set('summaryEnglish')} /></div>
              <div><Label htmlFor="sh">सारांश (Hindi)</Label><textarea id="sh" rows={3} className={inputCls} value={form.summaryHindi} onChange={set('summaryHindi')} /></div>
            </div>
          </Card>

          <Card title="Story">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div><Label htmlFor="ce">Full story (English)</Label><textarea id="ce" rows={14} className={inputCls} value={form.contentEnglish} onChange={set('contentEnglish')} /></div>
              <div><Label htmlFor="ch">पूरी खबर (Hindi)</Label><textarea id="ch" rows={14} className={inputCls} value={form.contentHindi} onChange={set('contentHindi')} /></div>
            </div>
            <div className="mt-4">
              <Label htmlFor="pp" hint="one point per line">Key takeaways</Label>
              <textarea id="pp" rows={4} className={inputCls} value={form.primerText} onChange={set('primerText')} placeholder={'Targets ₹15,000 crore in private investment\n75% domicile quota in industrial parks'} />
            </div>
          </Card>
        </div>

        <div className="space-y-6 xl:sticky xl:top-20">
          <Card title="Publish">
            <Label htmlFor="st">Status</Label>
            <select id="st" className={inputCls} value={form.status} onChange={set('status')}>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>
            <div className="flex flex-col gap-2 mt-4">
              <Btn type="submit" busy={saving}>{id ? 'Save changes' : form.status === 'Published' ? 'Publish article' : 'Save article'}</Btn>
              {editor && form.status !== 'Published' && <Btn type="button" variant="dark" busy={saving} onClick={() => submit(null, 'Published')}>Publish now</Btn>}
              <Btn type="button" variant="ghost" onClick={() => navigate('/admin/articles')}>Cancel</Btn>
            </div>
          </Card>

          <Card title="Placement">
            <div className="space-y-4">
              <div><Label htmlFor="cat">Category</Label>
                <select id="cat" className={inputCls} value={form.category} onChange={set('category')}>{categoryOptions.map((c) => <option key={c}>{c}</option>)}</select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="stt">State</Label>
                  <select id="stt" className={inputCls} value={form.state} onChange={set('state')}>
                    {['Jharkhand', 'Bihar', 'Odisha', 'National', 'International', 'Other'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <Label htmlFor="sr">City</Label>
                  <input
                    id="sr"
                    list="state-cities-list"
                    className={inputCls}
                    value={form.subRegion}
                    onChange={set('subRegion')}
                    placeholder="Select or type city"
                  />
                  <datalist id="state-cities-list">
                    {availableCities.map((city) => <option key={city} value={city} />)}
                  </datalist>
                </div>
              </div>
              {editor && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between"><span className="text-sm font-semibold">Breaking news</span><Switch label="Breaking news" checked={form.isBreaking} onChange={(v) => setForm({ ...form, isBreaking: v })} /></div>
                  <div className="flex items-center justify-between"><span className="text-sm font-semibold">Lead story on front page</span><Switch label="Lead story" checked={form.isFeatured} onChange={(v) => setForm({ ...form, isFeatured: v })} /></div>
                </div>
              )}
            </div>
          </Card>

          <Card title="Image">
            <div className="aspect-[16/10] rounded-sm overflow-hidden bg-stone-100 border border-stone-200 relative">
              {shownImage ? <Img src={shownImage} className="w-full h-full object-cover" /> : (
                <button type="button" onClick={() => fileRef.current?.click()} className="w-full h-full flex flex-col items-center justify-center gap-1 text-stone-500 hover:text-brand">
                  <ImagePlus className="w-7 h-7" /><span className="text-sm font-semibold">Upload an image</span>
                </button>
              )}
              {file && <button type="button" onClick={clearFile} aria-label="Remove selected image" className="absolute top-2 right-2 bg-ink/80 text-white p-1 rounded-sm"><X className="w-4 h-4" /></button>}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={pickFile} className="hidden" aria-label="Choose image file" />
            <div className="flex gap-2 mt-3">
              <Btn type="button" variant="ghost" className="flex-1" onClick={() => fileRef.current?.click()}>{shownImage ? 'Replace image' : 'Choose file'}</Btn>
            </div>
            <div className="mt-3"><Label htmlFor="iu" hint="optional">Or image URL</Label><input id="iu" className={inputCls} value={form.image} onChange={(e) => { setForm({ ...form, image: e.target.value }); if (file) clearFile(); }} placeholder="https://…" /></div>
            <div className="mt-3"><Label htmlFor="ic">Caption</Label><input id="ic" className={inputCls} value={form.imageCaption} onChange={set('imageCaption')} /></div>
            <p className="text-xs text-stone-500 mt-2">A chosen file takes priority over the URL. Max 5 MB.</p>
          </Card>

          <Card title="Video (optional)">
            {(videoPreview || form.videoUrl) ? (
              <div className="relative">
                <VideoPlayer url={videoPreview || form.videoUrl} poster={shownImage} />
                <button type="button" onClick={clearVideo} aria-label="Remove video" className="absolute top-2 right-2 bg-ink/80 text-white p-1 rounded-sm"><X className="w-4 h-4" /></button>
              </div>
            ) : (
              <button type="button" onClick={() => videoRef.current?.click()} className="w-full aspect-video border border-dashed border-stone-300 rounded-sm flex flex-col items-center justify-center gap-1 text-stone-500 hover:text-brand hover:border-brand">
                <VideoIcon className="w-7 h-7" /><span className="text-sm font-semibold">Upload a video</span><span className="text-xs">MP4 or WEBM, up to 50 MB</span>
              </button>
            )}
            <input ref={videoRef} type="file" accept="video/mp4,video/webm" onChange={pickVideo} className="hidden" aria-label="Choose video file" />
            {(videoPreview || form.videoUrl) && <Btn type="button" variant="ghost" className="w-full mt-3" onClick={() => videoRef.current?.click()}>Replace video</Btn>}
            <div className="mt-3"><Label htmlFor="vu" hint="YouTube, Vimeo or .mp4 link">Or video link</Label>
              <input id="vu" className={inputCls} value={videoFile ? '' : form.videoUrl} disabled={!!videoFile} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} placeholder="https://youtu.be/…" />
            </div>
            <p className="text-xs text-stone-500 mt-2">Longer videos: paste a YouTube link. It plays inside the article.</p>
          </Card>
        </div>
      </div>
    </form>
  );
}