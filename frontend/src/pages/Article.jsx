import React, { useEffect, useState } from 'react';
import { ArrowLeft, Copy, Share2, Sparkles } from 'lucide-react';
import api from '../api/client';
import { navigate } from '../lib/router';
import { useSite } from '../context/SiteContext';
import { Container, Spinner, EmptyState, Img, SaveButton, SectionHeading } from '../components/ui';
import { RowCard, RankRow } from '../components/ArticleCards';
import VideoPlayer from '../components/VideoPlayer';
import { fmtDate, errMsg } from '../lib/format';

const SIZES = {
  normal: {
    summary: 'text-base sm:text-lg',
    body: 'text-[1.0625rem] sm:text-[1.15rem] leading-[1.8]',
    takeaways: 'text-[0.95rem]',
  },
  large: {
    summary: 'text-lg sm:text-xl',
    body: 'text-[1.25rem] sm:text-[1.375rem] leading-[1.85]',
    takeaways: 'text-[1.05rem]',
  },
  xlarge: {
    summary: 'text-xl sm:text-2xl',
    body: 'text-[1.45rem] sm:text-[1.625rem] leading-[1.9]',
    takeaways: 'text-[1.15rem]',
  },
};

export default function Article({ slug }) {
  const { getText, catLabel, showToast, categories } = useSite();
  const [a, setA] = useState(null);
  const [state, setState] = useState('loading'); // loading | ok | missing | error
  const [message, setMessage] = useState('');
  const [size, setSize] = useState('normal');
  const [related, setRelated] = useState([]);
  const [popular, setPopular] = useState([]);

  useEffect(() => {
    let alive = true;
    setState('loading'); setA(null);
    (async () => {
      try {
        const { data } = await api.get(`/articles/${encodeURIComponent(slug)}`);
        if (!alive) return;
        setA(data.data); setState('ok');
        document.title = `${data.data.titleEnglish || data.data.titleHindi} — Objection News`;
      } catch (err) {
        if (!alive) return;
        if (err.response?.status === 404) setState('missing');
        else { setState('error'); setMessage(errMsg(err)); }
      }
    })();
    return () => { alive = false; document.title = 'Objection News — Financial & State Journal'; };
  }, [slug]);

  useEffect(() => {
    if (!a) return;
    api.get('/articles', { params: { category: a.category, limit: 6 } }).then(({ data }) => setRelated((data.data || []).filter((x) => x._id !== a._id).slice(0, 4))).catch(() => {});
    api.get('/articles', { params: { limit: 30 } }).then(({ data }) => setPopular([...(data.data || [])].sort((x, y) => y.views - x.views).filter((x) => x._id !== a._id).slice(0, 5))).catch(() => {});
  }, [a?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (state === 'loading') return <Container><Spinner label="Opening story…" /></Container>;
  if (state !== 'ok') {
    return (
      <Container className="py-16">
        <EmptyState title={state === 'missing' ? 'This story is not available' : 'Could not open this story'} text={state === 'missing' ? 'It may have been moved, unpublished or the link is incorrect.' : message}>
          <button onClick={() => navigate('/')} className="bg-ink text-white text-sm font-bold px-4 py-2 rounded-sm hover:bg-brand">Back to front page</button>
        </EmptyState>
      </Container>
    );
  }

  const title = getText(a.titleEnglish, a.titleHindi);
  const url = `${window.location.origin}/article/${a.slug}`;
  const apiBase = (api.defaults?.baseURL || import.meta.env.VITE_API_URL || '').replace(/\/api\/?$/, '');
  const shareUrl = apiBase ? `${apiBase}/api/share/article/${a.slug}` : url;
  const shareText = `${title}\n\n${shareUrl}`;

  const copy = async () => {
    try { await navigator.clipboard.writeText(shareUrl); showToast('Link copied'); } catch { showToast('Could not copy the link', 'error'); }
  };

  return (
    <Container className="py-6 lg:py-8">
      <div className="flex items-center justify-between border-b border-stone-200 pb-3 mb-6 text-sm">
        <button onClick={() => (window.history.length > 1 ? window.history.back() : navigate('/'))} className="flex items-center gap-1.5 font-bold text-stone-800 hover:text-brand"><ArrowLeft className="w-4 h-4" />Back</button>
        <div className="flex items-center gap-2" role="group" aria-label="Text size">
          <span className="text-stone-500 hidden sm:inline">Text size</span>
          <div className="inline-flex bg-stone-100 p-0.5 rounded-sm border border-stone-200">
            {[['normal', 'A', 'text-sm'], ['large', 'A', 'text-base'], ['xlarge', 'A', 'text-lg']].map(([id, l, c]) => (
              <button key={id} type="button" onClick={() => setSize(id)} aria-pressed={size === id} aria-label={`Text size ${id}`}
                className={`px-2.5 py-0.5 rounded-sm font-bold transition ${c} ${size === id ? 'bg-white text-brand shadow-sm' : 'text-stone-600 hover:text-ink'}`}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      {a.status !== 'Published' && (
        <div className="mb-5 border border-amber-300 bg-amber-50 text-amber-900 text-sm font-semibold px-4 py-2.5 rounded-sm">Preview: this story is {a.status === 'Draft' ? 'a draft' : 'awaiting review'} and is not visible to readers.</div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_22rem] 2xl:grid-cols-[minmax(0,1fr)_24rem] gap-10 xl:gap-14">
        <article className="min-w-0">
          <div className="max-w-[56rem] mx-auto xl:mx-0 2xl:mx-auto w-full">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-500">
              <button onClick={() => navigate('/')} className="hover:text-brand">Home</button><span>›</span>
              <button onClick={() => navigate(`/category/${categories.find((c) => c.name === a.category)?.slug || ''}`)} className="text-brand hover:underline">{catLabel(a.category)}</button>
            </nav>

            <h1 className="font-serif font-semibold text-[1.9rem] sm:text-4xl lg:text-[2.6rem] leading-[1.15] text-ink mt-3">{title}</h1>
            <p className={`${SIZES[size].summary} text-stone-700 font-medium leading-relaxed mt-3 border-l-4 border-brand pl-4 transition-all`}>{getText(a.summaryEnglish, a.summaryHindi)}</p>

            <div className="flex flex-wrap items-center justify-between gap-3 border-y border-stone-300 py-2.5 mt-5">
              <p className="text-[13px] text-stone-600">
                {a.subRegion && <><span className="font-bold text-ink uppercase">{a.subRegion}</span><span> | </span></>}
                <span>Updated: {fmtDate(a.updatedAt || a.publishedAt, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })} IST</span>
                {a.readTime && <span> | {a.readTime}</span>}
              </p>
              <div className="flex items-center gap-2">
                <button onClick={copy} className="p-2 border border-stone-300 text-stone-600 hover:border-brand hover:text-brand" aria-label="Copy link"><Copy className="w-4 h-4" /></button>
                <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer"
                  className="px-3 py-2 bg-[#25D366] hover:bg-[#20ba59] text-white text-sm font-bold flex items-center gap-1.5"><Share2 className="w-4 h-4" />Share</a>
                <SaveButton articleId={a._id} className="border border-stone-300 !p-2" />
              </div>
            </div>

            <figure className="mt-5">
              {a.videoUrl ? <VideoPlayer url={a.videoUrl} poster={a.image} /> : (
                <div className="aspect-[16/9] overflow-hidden bg-stone-100"><Img src={a.image} className="w-full h-full object-cover" loading="eager" /></div>
              )}
              {a.imageCaption && <figcaption className="text-[13px] text-stone-500 mt-2">{a.imageCaption}</figcaption>}
            </figure>

            {a.primerPoints?.length > 0 && (
              <aside className="bg-stone-50 border-t-4 border-brand p-5 mt-7">
                <div className="flex items-center gap-1.5 text-sm font-black uppercase tracking-wide text-brand"><Sparkles className="w-4 h-4" />Key takeaways</div>
                <ul className={`mt-2.5 space-y-2 list-disc pl-5 ${SIZES[size].takeaways} text-stone-800 leading-relaxed font-medium`}>
                  {a.primerPoints.map((p, i) => <li key={i}>{p}</li>)}
                </ul>
              </aside>
            )}

            <div className={`mt-7 text-stone-900 whitespace-pre-line transition-all ${SIZES[size].body}`}>{getText(a.contentEnglish, a.contentHindi)}</div>
          </div>
        </article>

        <aside className="space-y-9 xl:border-l xl:border-stone-200 xl:pl-10" aria-label="More stories">
          {related.length > 0 && (
            <section><SectionHeading title={`More in ${catLabel(a.category)}`} />{related.map((r) => <RowCard key={r._id} a={r} />)}</section>
          )}
          {popular.length > 0 && (
            <section><SectionHeading title="Most read" />{popular.map((r, i) => <RankRow key={r._id} a={r} rank={i + 1} />)}</section>
          )}
        </aside>
      </div>
    </Container>
  );
}