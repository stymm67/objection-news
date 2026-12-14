import React, { useEffect, useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Mail } from 'lucide-react';
import api from '../api/client';
import { navigate } from '../lib/router';
import { useSite } from '../context/SiteContext';
import { Container, Spinner, SectionHeading, EmptyState } from '../components/ui';
import { LeadCard, StoryCard, RowCard, RankRow, BulletLink, VideoTile, TextStory, TintCard } from '../components/ArticleCards';
import { errMsg } from '../lib/format';

// Indicative figures shown as a static snapshot (no live market feed is connected).
const MARKETS = [
  { name: 'BSE Sensex', value: '81,942.30', change: '+0.40%', up: true },
  { name: 'Nifty 50', value: '24,886.15', change: '+0.40%', up: true },
  { name: 'Nifty Bank', value: '52,340.80', change: '-0.21%', up: false },
  { name: 'Gold (10 g)', value: '₹78,450', change: '+0.36%', up: true },
  { name: 'USD / INR', value: '₹84.42', change: '-0.05%', up: true },
  { name: 'East Coal Index', value: '3,840.10', change: '+1.11%', up: true }
];

function MarketsCard() {
  return (
    <section aria-label="Market snapshot" className="border border-stone-200 bg-white">
      <div className="px-4 py-3 border-b border-stone-200 flex items-center justify-between">
        <h3 className="font-serif font-bold text-lg">Markets</h3>
        <span className="text-xs text-stone-500">Indicative, delayed</span>
      </div>
      <ul className="divide-y divide-stone-100">
        {MARKETS.map((m) => (
          <li key={m.name} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="font-semibold text-stone-700">{m.name}</span>
            <span className="flex items-center gap-3 tabular-nums">
              <span className="font-bold text-ink">{m.value}</span>
              <span className={`flex items-center gap-0.5 font-semibold w-[4.6rem] justify-end ${m.up ? 'text-emerald-700' : 'text-rose-700'}`}>
                {m.up ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}{m.change}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Newsletter() {
  const { showToast } = useSite();
  const [email, setEmail] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/newsletter/subscribe', { email });
      showToast(data.message);
      setEmail('');
    } catch (err) {
      showToast(errMsg(err, 'Subscription failed'), 'error');
    }
  };
  return (
    <section className="bg-brand-soft border-t-4 border-brand p-5">
      <div className="flex items-center gap-2 text-brand font-bold text-sm"><Mail className="w-4 h-4" />Eastern Brief</div>
      <h3 className="font-serif font-bold text-lg leading-snug mt-1.5">The morning state and economy briefing</h3>
      <p className="text-sm text-stone-600 mt-1">Delivered at 7:00 AM IST. Free to read.</p>
      <form onSubmit={submit} className="flex gap-2 mt-3">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" aria-label="Email address"
          className="flex-1 min-w-0 text-sm border border-stone-300 rounded-sm px-3 py-2 bg-white focus:outline-none focus:border-brand" />
        <button className="bg-ink hover:bg-brand text-white text-sm font-bold px-4 rounded-sm transition-colors">Join</button>
      </form>
    </section>
  );
}

export default function Home() {
  const { categories, catLabel, getText } = useSite();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await api.get('/articles', { params: { limit: 60 } });
        if (alive) setArticles(data.data || []);
      } catch (err) {
        if (alive) setError(errMsg(err, 'Could not load stories'));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const layout = useMemo(() => {
    const lead = articles.find((a) => a.isFeatured) || articles[0] || null;
    const rest = articles.filter((a) => a._id !== lead?._id);
    const col1 = rest.slice(0, 2);
    const col2 = rest.slice(2, 6);
    const spotlight = rest.slice(6, 8);
    const mostRead = [...articles].sort((a, b) => (b.views || 0) - (a.views || 0));
    const picked = rest.slice(8, 11);
    const recommended = picked.length >= 2 ? picked : mostRead.slice(0, 3);
    const videos = articles.filter((a) => a.videoUrl).slice(0, 4);
    const sections = categories
      .map((c) => ({ cat: c, items: rest.filter((a) => a.category === c.name).slice(0, 4) }))
      .filter((s) => s.items.length > 0)
      .slice(0, 6);
    return { lead, col1, col2, spotlight, recommended, mostRead: mostRead.slice(0, 5), videos, sections };
  }, [articles, categories]);

  if (loading) return <Container><Spinner label="Loading the latest stories…" /></Container>;
  if (error) return <Container className="py-16"><EmptyState title="Stories are unavailable" text={error} /></Container>;
  if (!layout.lead) {
    return <Container className="py-16"><EmptyState title="No stories published yet" text="Once the newsroom publishes a story, it will appear here." /></Container>;
  }

  const { lead, col1, col2, spotlight, recommended, mostRead, videos, sections } = layout;

  return (
    <>
      <Container className="py-6 lg:py-8">
        {/* Front page in four columns (Mint style): lead | stories | spotlight | recommended */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-x-8 gap-y-10">
          <div className="xl:col-span-3">
            <LeadCard a={lead} />
            {col1.length > 0 && <div className="mt-5 border-t border-stone-300 pt-4">{col1.map((a) => <TextStory key={a._id} a={a} />)}</div>}
          </div>

          <section className="xl:col-span-3 xl:border-l xl:border-stone-300 xl:pl-8" aria-label="More stories">
            {col2.map((a) => <TextStory key={a._id} a={a} />)}
          </section>

          {spotlight.length > 0 && (
            <section className="xl:col-span-2 xl:border-l xl:border-stone-300 xl:pl-8" aria-label="Spotlight">
              <h2 className="font-serif text-[1.5rem] font-semibold text-brand mb-3">Spotlight</h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-1">{spotlight.map((a) => <TintCard key={a._id} a={a} />)}</div>
            </section>
          )}

          <aside className="md:col-span-2 xl:col-span-4 space-y-8" aria-label="Recommended">
            <MarketsCard />
            <section>
              <h2 className="font-serif font-semibold uppercase tracking-wide text-[1.7rem] border-t border-stone-300 pt-4 mb-4">Recommended for you</h2>
              <StoryCard a={recommended[0]} />
              <div className="mt-4 border-t border-stone-300 pt-4">{recommended.slice(1).map((a) => <RowCard key={a._id} a={a} />)}</div>
            </section>
            <section>
              <SectionHeading title="Most read" />
              {mostRead.map((a, i) => <RankRow key={a._id} a={a} rank={i + 1} />)}
            </section>
            <Newsletter />
          </aside>
        </div>
      </Container>

      {videos.length > 0 && (
        <section className="bg-ink mt-4 py-8" aria-label="Videos">
          <Container>
            <div className="flex items-center justify-between border-b border-stone-700 pb-2 mb-5">
              <h2 className="font-serif font-black uppercase tracking-wide text-white flex items-center gap-2 text-[0.95rem]"><span className="inline-block w-2 h-5 bg-brand" />Videos</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">{videos.map((a) => <VideoTile key={a._id} a={a} />)}</div>
          </Container>
        </section>
      )}

      {/* One block per section; sections come from the categories managed in the dashboard */}
      <Container className="py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-9 gap-y-10">
          {sections.map(({ cat, items }) => (
            <section key={cat._id} aria-label={cat.name}>
              <SectionHeading title={getText(cat.name, cat.nameHindi)} action="More" onAction={() => navigate(`/category/${cat.slug}`)} />
              <StoryCard a={items[0]} showSummary={false} />
              {items.length > 1 && <ul className="mt-3 border-t border-stone-200">{items.slice(1).map((a) => <BulletLink key={a._id} a={a} />)}</ul>}
            </section>
          ))}
        </div>
      </Container>
    </>
  );
}
