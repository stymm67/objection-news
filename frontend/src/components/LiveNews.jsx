import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../api/client';
import { Link } from '../lib/router';
import { useSite } from '../context/SiteContext';
import { Container } from './ui';
import { timeAgo } from '../lib/format';

const DWELL_MS = 6000;
const LABEL_STYLE = {
  BREAKING: 'bg-rose-600 text-white',
  LIVE: 'bg-white/15 text-white',
  UPDATE: 'bg-amber-400 text-ink',
  LATEST: 'bg-white/15 text-white'
};

// Professional "news channel" presenter: one headline at a time, animated in and out,
// auto-advancing with a progress line. No horizontal scrolling anywhere.
export default function LiveNews() {
  const { getText, language } = useSite();
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [leaving, setLeaving] = useState(null);
  const [paused, setPaused] = useState(false);
  const timer = useRef();

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const { data } = await api.get('/live');
        let feed = data.data || [];
        if (!feed.length) {
          const res = await api.get('/articles', { params: { limit: 5 } });
          feed = (res.data.data || []).map((a) => ({
            key: `latest-${a._id}`, label: 'LATEST', headlineEnglish: a.titleEnglish, headlineHindi: a.titleHindi,
            articleSlug: a.slug, at: a.publishedAt
          }));
        }
        if (alive) setItems(feed);
      } catch (e) { /* the presenter simply stays hidden if the API is down */ }
    };
    load();
    const refresh = setInterval(load, 60000);
    return () => { alive = false; clearInterval(refresh); };
  }, []);

  const go = useCallback((next) => {
    setIndex((cur) => {
      if (!items.length) return 0;
      const target = (next + items.length) % items.length;
      if (target !== cur) {
        setLeaving(cur);
        setTimeout(() => setLeaving(null), 380);
      }
      return target;
    });
  }, [items.length]);

  useEffect(() => {
    clearTimeout(timer.current);
    if (paused || items.length < 2) return undefined;
    timer.current = setTimeout(() => go(index + 1), DWELL_MS);
    return () => clearTimeout(timer.current);
  }, [index, paused, items.length, go]);

  useEffect(() => { if (index >= items.length) setIndex(0); }, [items.length, index]);

  if (!items.length) return null;
  const cur = items[index] || items[0];
  const prev = leaving !== null ? items[leaving] : null;

  const Headline = ({ item, cls }) => {
    const text = getText(item.headlineEnglish, item.headlineHindi);
    const inner = <span className="line-clamp-2 sm:line-clamp-1">{text}</span>;
    return (
      <div className={`${cls} flex items-center`}>
        {item.articleSlug
          ? <Link to={`/article/${item.articleSlug}`} className="font-semibold text-white hover:text-brand-soft hover:underline decoration-brand underline-offset-4">{inner}</Link>
          : <span className="font-semibold text-white">{inner}</span>}
      </div>
    );
  };

  return (
    <section aria-label="Live news" className="bg-ink text-white relative"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <Container>
        <div className="flex items-stretch gap-3 sm:gap-5 min-h-[3rem]">
          <div className="relative overflow-hidden flex items-center gap-2 bg-brand px-3 sm:px-4 -ml-4 sm:-ml-6 lg:-ml-10 2xl:-ml-14 pl-4 sm:pl-6 lg:pl-10 2xl:pl-14 live-sheen shrink-0">
            <span className="live-dot w-2.5 h-2.5 rounded-full bg-white" aria-hidden="true" />
            <span className="text-sm font-extrabold tracking-wider">{language === 'hi' ? 'लाइव' : 'LIVE'}</span>
          </div>

          <span className={`${cur.label === 'LIVE' ? 'hidden' : 'hidden sm:inline-flex'} self-center text-[11px] font-bold tracking-wide px-2 py-0.5 rounded-sm ${LABEL_STYLE[cur.label] || LABEL_STYLE.LIVE}`}>
            {cur.label}
          </span>

          <div className="relative flex-1 min-w-0 overflow-hidden" aria-live="polite" aria-atomic="true">
            <div className="relative h-12">
              {prev && <Headline key={`out-${prev.key}`} item={prev} cls="headline-out" />}
              <Headline key={cur.key} item={cur} cls="absolute inset-0 headline-in" />
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <span className="hidden md:inline text-xs text-stone-400 mr-2 tabular-nums">{timeAgo(cur.at)}</span>
            {items.length > 1 && (
              <>
                <span className="text-xs text-stone-400 tabular-nums mr-1 hidden sm:inline">{index + 1}/{items.length}</span>
                <button onClick={() => go(index - 1)} aria-label="Previous headline" className="p-1.5 rounded-sm text-stone-300 hover:text-white hover:bg-white/10"><ChevronLeft className="w-4 h-4" /></button>
                <button onClick={() => go(index + 1)} aria-label="Next headline" className="p-1.5 rounded-sm text-stone-300 hover:text-white hover:bg-white/10"><ChevronRight className="w-4 h-4" /></button>
              </>
            )}
          </div>
        </div>
      </Container>
      {items.length > 1 && (
        <div className="absolute left-0 right-0 bottom-0 h-[2px] bg-white/10 overflow-hidden" aria-hidden="true">
          <div key={`${cur.key}-${index}`} className="h-full bg-brand live-progress" style={{ '--live-ms': `${DWELL_MS}ms`, animationPlayState: paused ? 'paused' : 'running' }} />
        </div>
      )}
    </section>
  );
}
