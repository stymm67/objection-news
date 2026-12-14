import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, hasOwn, isUUID, parseBool, logActivity } from '../utils/helpers.js';

const LABELS = ['LIVE', 'BREAKING', 'UPDATE'];

const format = (l) => ({
  _id: l.id,
  id: l.id,
  headlineEnglish: l.headline_english,
  headlineHindi: l.headline_hindi || '',
  label: l.label || 'LIVE',
  articleId: l.article_id || null,
  isActive: !!l.is_active,
  priority: Number(l.priority || 0),
  createdAt: l.created_at
});

// Public feed for the live news presenter: manual live items first, then breaking stories.
export const getLiveFeed = asyncHandler(async (req, res) => {
  const [{ data: items }, { data: breaking }] = await Promise.all([
    supabase.from('live_news').select('*').eq('is_active', true)
      .order('priority', { ascending: false }).order('created_at', { ascending: false }).limit(12),
    supabase.from('articles').select('id, slug, title_english, title_hindi, published_at')
      .eq('status', 'Published').eq('is_breaking', true).order('published_at', { ascending: false }).limit(6)
  ]);

  const slugById = {};
  const linkIds = (items || []).map((i) => i.article_id).filter(Boolean);
  if (linkIds.length) {
    const { data: linked } = await supabase.from('articles').select('id, slug').in('id', linkIds);
    (linked || []).forEach((a) => { slugById[a.id] = a.slug; });
  }

  const feed = [
    ...(items || []).map((i) => ({
      key: `live-${i.id}`, label: i.label || 'LIVE',
      headlineEnglish: i.headline_english, headlineHindi: i.headline_hindi || '',
      articleSlug: i.article_id ? slugById[i.article_id] || null : null, at: i.created_at
    })),
    ...(breaking || []).map((a) => ({
      key: `art-${a.id}`, label: 'BREAKING',
      headlineEnglish: a.title_english, headlineHindi: a.title_hindi || '',
      articleSlug: a.slug, at: a.published_at
    }))
  ];
  res.json({ success: true, data: feed });
});

export const getLiveAdmin = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('live_news').select('*')
    .order('priority', { ascending: false }).order('created_at', { ascending: false });
  if (error) throw error;
  res.json({ success: true, data: (data || []).map(format) });
});

const buildLivePayload = (body, partial) => {
  const payload = {};
  if (!partial || hasOwn(body, 'headlineEnglish')) {
    const h = String(body.headlineEnglish || '').trim();
    if (!h) throw httpError(400, 'A headline is required');
    if (h.length > 220) throw httpError(400, 'Headline is too long (max 220 characters)');
    payload.headline_english = h;
  }
  if (hasOwn(body, 'headlineHindi')) payload.headline_hindi = String(body.headlineHindi || '').trim().slice(0, 220);
  if (hasOwn(body, 'label')) {
    if (!LABELS.includes(body.label)) throw httpError(400, `Label must be one of: ${LABELS.join(', ')}`);
    payload.label = body.label;
  }
  if (hasOwn(body, 'articleId')) {
    if (body.articleId && !isUUID(body.articleId)) throw httpError(400, 'articleId is not valid');
    payload.article_id = body.articleId || null;
  }
  if (hasOwn(body, 'isActive')) payload.is_active = parseBool(body.isActive);
  if (hasOwn(body, 'priority')) payload.priority = Number(body.priority) || 0;
  return payload;
};

export const createLive = asyncHandler(async (req, res) => {
  const payload = buildLivePayload(req.body || {}, false);
  if (!hasOwn(payload, 'is_active')) payload.is_active = true;
  const { data, error } = await supabase.from('live_news').insert([payload]).select().single();
  if (error) throw error;
  await logActivity(req, 'added', 'live item', data.headline_english);
  res.status(201).json({ success: true, data: format(data) });
});

export const updateLive = asyncHandler(async (req, res) => {
  const payload = buildLivePayload(req.body || {}, true);
  const { data, error } = await supabase.from('live_news').update(payload).eq('id', req.params.id).select().maybeSingle();
  if (error) throw error;
  if (!data) throw httpError(404, 'Live item not found');
  await logActivity(req, hasOwn(payload, 'is_active') ? (payload.is_active ? 'activated' : 'paused') : 'updated', 'live item', data.headline_english);
  res.json({ success: true, data: format(data) });
});

export const deleteLive = asyncHandler(async (req, res) => {
  const { data: existing } = await supabase.from('live_news').select('id, headline_english').eq('id', req.params.id).maybeSingle();
  if (!existing) throw httpError(404, 'Live item not found');
  const { error } = await supabase.from('live_news').delete().eq('id', req.params.id);
  if (error) throw error;
  await logActivity(req, 'deleted', 'live item', existing.headline_english);
  res.json({ success: true, message: 'Live item deleted' });
});
