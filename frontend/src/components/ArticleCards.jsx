import React from 'react';
import { Clock, Play } from 'lucide-react';
import { Link } from '../lib/router';
import { Img, SaveButton } from './ui';
import { useSite } from '../context/SiteContext';
import { istTime } from '../lib/format';

const href = (a) => `/article/${a.slug || a._id}`;

const PlayBadge = ({ big }) => (
  <span className={`absolute left-2 bottom-2 bg-black/75 text-white rounded-full flex items-center justify-center ${big ? 'w-12 h-12' : 'w-7 h-7'}`} aria-label="Video">
    <Play className={`${big ? 'w-5 h-5' : 'w-3.5 h-3.5'} fill-white`} />
  </span>
);

// Mint-style label: red diamond + category, then "3 MIN READ • 04:39 PM IST".
const Label = ({ a }) => {
  const { catLabel } = useSite();
  return (
    <div className="flex items-center gap-2 text-[12px] uppercase tracking-wide text-stone-600">
      <span className="text-brand text-[9px] leading-none" aria-hidden="true">◆</span>
      <span>{catLabel(a.category)}</span>
    </div>
  );
};
const Meta = ({ a }) => (
  <div className="flex items-center gap-2 text-[12px] uppercase tracking-wide text-stone-500">
    {a.readTime && <span>{a.readTime}</span>}
    {a.readTime && a.publishedAt && <span className="w-1 h-1 rounded-full bg-stone-400" aria-hidden="true" />}
    {a.publishedAt && <span>{istTime(a.publishedAt)}</span>}
  </div>
);

// Large lead story: big image, bold headline, summary.
export const LeadCard = ({ a, large }) => {
  const { getText } = useSite();
  return (
    <article className="group relative">
      <Link to={href(a)} className="block">
        <div className="space-y-2.5">
          <Label a={a} />
          <h1 className={`font-serif font-semibold leading-[1.18] text-ink group-hover:text-brand transition-colors ${large ? 'text-[1.9rem] sm:text-[2.3rem]' : 'text-[1.6rem] sm:text-[1.85rem]'}`}>
            {getText(a.titleEnglish, a.titleHindi)}
          </h1>
        </div>
        <div className="img-zoom relative aspect-[16/9] overflow-hidden mt-3">
          <Img src={a.image} className="w-full h-full object-cover" />
          {a.isBreaking && <span className="absolute top-0 left-0 bg-brand text-white text-[11px] font-bold uppercase tracking-wider px-2.5 py-1">Breaking</span>}
          {a.videoUrl && <PlayBadge big />}
        </div>
        <div className="mt-2"><Meta a={a} /></div>
      </Link>
      <div className="absolute bottom-0 right-0"><SaveButton articleId={a._id} /></div>
    </article>
  );
};

// Standard card for grids.
export const StoryCard = ({ a, showSummary = true }) => {
  const { getText } = useSite();
  return (
    <article className="group relative flex flex-col h-full">
      <Link to={href(a)} className="flex flex-col h-full">
        <div className="img-zoom relative aspect-[16/10] overflow-hidden">
          <Img src={a.image} className="w-full h-full object-cover" />
          {a.videoUrl && <PlayBadge />}
        </div>
        <div className="pt-3 flex flex-col gap-2 flex-1">
          <Label a={a} />
          <h3 className="font-serif font-semibold text-[1.12rem] leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">{getText(a.titleEnglish, a.titleHindi)}</h3>
          {showSummary && <p className="text-sm text-stone-600 leading-relaxed line-clamp-2">{getText(a.summaryEnglish, a.summaryHindi)}</p>}
          <Meta a={a} />
        </div>
      </Link>
      <div className="absolute top-2 right-2"><SaveButton articleId={a._id} className="bg-white/90 backdrop-blur-sm shadow-sm" /></div>
    </article>
  );
};

// Text-only story with hairline divider (Mint-style column list).
export const TextStory = ({ a }) => {
  const { getText } = useSite();
  return (
    <article className="group py-4 first:pt-0 border-b border-stone-300 last:border-0">
      <Link to={href(a)} className="block space-y-2">
        <Label a={a} />
        <h3 className="font-serif font-semibold text-[1.3rem] leading-[1.25] text-ink group-hover:text-brand transition-colors">{getText(a.titleEnglish, a.titleHindi)}</h3>
        <Meta a={a} />
      </Link>
    </article>
  );
};

// Tinted card with image on top (the "Spotlight" column).
export const TintCard = ({ a }) => {
  const { getText } = useSite();
  return (
    <article className="group bg-[#fbeef0]">
      <Link to={href(a)} className="block">
        <div className="img-zoom relative aspect-[16/10] overflow-hidden"><Img src={a.image} className="w-full h-full object-cover" />{a.videoUrl && <PlayBadge />}</div>
        <div className="p-3.5 space-y-2">
          <h3 className="font-serif font-semibold text-[1.05rem] leading-snug text-ink group-hover:text-brand transition-colors line-clamp-4">{getText(a.titleEnglish, a.titleHindi)}</h3>
          <Meta a={a} />
        </div>
      </Link>
    </article>
  );
};

// TOI-style list row: headline on the left, small thumbnail on the right.
export const RowCard = ({ a, thumb = true }) => {
  const { getText } = useSite();
  return (
    <article className="group py-3 first:pt-0 border-b border-stone-200 last:border-0">
      <Link to={href(a)} className="flex gap-3 justify-between">
        <div className="min-w-0 flex flex-col gap-1">
          <Label a={a} />
          <h4 className="font-serif font-semibold text-[1.05rem] leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">{getText(a.titleEnglish, a.titleHindi)}</h4>
        </div>
        {thumb && (
          <div className="img-zoom relative w-[6.5rem] h-[4.6rem] sm:w-28 sm:h-[4.9rem] shrink-0 overflow-hidden">
            <Img src={a.image} className="w-full h-full object-cover" />
            {a.videoUrl && <PlayBadge />}
          </div>
        )}
      </Link>
    </article>
  );
};

// Text-only bullet headline (used under lead stories and in category blocks).
export const BulletLink = ({ a }) => {
  const { getText } = useSite();
  return (
    <li>
      <Link to={href(a)} className="group flex gap-2.5 py-2 border-b border-stone-200 last:border-0">
        <span className="mt-[0.4rem] text-brand text-[9px] leading-none shrink-0" aria-hidden="true">◆</span>
        <span className="font-serif font-semibold text-[1.02rem] leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">{getText(a.titleEnglish, a.titleHindi)}</span>
      </Link>
    </li>
  );
};

// Numbered "most read" row.
export const RankRow = ({ a, rank }) => {
  const { getText, catLabel } = useSite();
  return (
    <Link to={href(a)} className="group flex items-start gap-3 py-3 border-b border-stone-200 last:border-0 first:pt-0">
      <span className="font-serif text-3xl font-semibold text-stone-300 group-hover:text-brand transition-colors leading-none w-7 shrink-0 text-center">{rank}</span>
      <div className="min-w-0">
        <span className="text-[11px] uppercase tracking-wide text-stone-600"><span className="text-brand text-[9px]">◆</span> {catLabel(a.category)}</span>
        <h4 className="font-serif font-semibold text-[1rem] leading-snug text-ink group-hover:text-brand transition-colors line-clamp-3">{getText(a.titleEnglish, a.titleHindi)}</h4>
      </div>
    </Link>
  );
};

// Dark video tile for the "Videos" strip.
export const VideoTile = ({ a }) => {
  const { getText } = useSite();
  return (
    <Link to={href(a)} className="group block">
      <div className="img-zoom relative aspect-video overflow-hidden bg-stone-800">
        <Img src={a.image} className="w-full h-full object-cover opacity-90" />
        <span className="absolute inset-0 flex items-center justify-center"><span className="w-12 h-12 rounded-full bg-brand text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"><Play className="w-5 h-5 fill-white" /></span></span>
      </div>
      <h4 className="font-serif font-semibold text-[1rem] leading-snug text-white group-hover:text-red-300 transition-colors mt-2 line-clamp-2">{getText(a.titleEnglish, a.titleHindi)}</h4>
    </Link>
  );
};
