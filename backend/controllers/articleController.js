import slugify from 'slugify';
import { supabase } from '../config/supabase.js';
import {
  asyncHandler, isUUID, parseBool, hasOwn, httpError, cleanSearch, logActivity, STAFF_ROLES, ROLES
} from '../utils/helpers.js';
import { uploadImage, uploadVideo } from '../utils/storage.js';

const DEFAULT_IMAGE = 'https://images.unsplash.com/photo-1585829365295-ab7cd400c167?auto=format&fit=crop&w=1000&q=80';
const STATUSES = ['Published', 'Draft', 'Pending'];

// Map Supabase snake_case columns to the camelCase shape the frontend uses.
export const formatArticle = (a) => ({
  _id: a.id,
  id: a.id,
  slug: a.slug,
  titleEnglish: a.title_english,
  titleHindi: a.title_hindi,
  summaryEnglish: a.summary_english,
  summaryHindi: a.summary_hindi,
  contentEnglish: a.content_english,
  contentHindi: a.content_hindi,
  primerPoints: a.primer_points || [],
  category: a.category,
  state: a.state,
  subRegion: a.sub_region,
  author: a.author_id,
  authorName: a.author_name,
  authorRole: a.author_role,
  image: a.image,
  videoUrl: a.video_url || '',
  imageCaption: a.image_caption,
  isFeatured: !!a.is_featured,
  isBreaking: !!a.is_breaking,
  status: a.status,
  views: Number(a.views || 0),
  readTime: a.read_time,
  publishedAt: a.published_at,
  createdAt: a.created_at,
  updatedAt: a.updated_at
});

const estimateReadTime = (text) => {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
};

const parsePrimer = (v) => {
  if (Array.isArray(v)) return v.map(String).filter(Boolean);
  if (typeof v === 'string' && v.trim()) {
    try {
      const parsed = JSON.parse(v);
      if (Array.isArray(parsed)) return parsed.map(String).filter(Boolean);
    } catch (e) { /* treat as newline-separated */ }
    return v.split('\n').map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

// Builds a DB payload from a request body, touching only the fields that were sent.
const buildPayload = (body) => {
  const map = {
    titleEnglish: 'title_english', titleHindi: 'title_hindi',
    summaryEnglish: 'summary_english', summaryHindi: 'summary_hindi',
    contentEnglish: 'content_english', contentHindi: 'content_hindi',
    category: 'category', state: 'state', subRegion: 'sub_region',
    imageCaption: 'image_caption', authorName: 'author_name', authorRole: 'author_role'
  };
  const payload = {};
  Object.entries(map).forEach(([k, col]) => {
    if (hasOwn(body, k)) payload[col] = String(body[k] ?? '').trim();
  });
  if (hasOwn(body, 'primerPoints')) payload.primer_points = parsePrimer(body.primerPoints);
  if (hasOwn(body, 'isFeatured')) payload.is_featured = parseBool(body.isFeatured);
  if (hasOwn(body, 'isBreaking')) payload.is_breaking = parseBool(body.isBreaking);
  if (hasOwn(body, 'status')) {
    if (!STATUSES.includes(body.status)) throw httpError(400, `Status must be one of: ${STATUSES.join(', ')}`);
    payload.status = body.status;
  }
  if (hasOwn(body, 'image') && String(body.image).trim()) payload.image = String(body.image).trim();
  if (hasOwn(body, 'videoUrl')) payload.video_url = String(body.videoUrl || '').trim().slice(0, 500);
  return payload;
};

// ---------- Public ----------

export const getArticles = asyncHandler(async (req, res) => {
  const { category, state, search, breaking, featured, limit = 20, page = 1 } = req.query;
  const lim = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const pg = Math.max(Number(page) || 1, 1);

  // Public endpoint: only published stories, regardless of query string.
  let query = supabase.from('articles').select('*', { count: 'exact' }).eq('status', 'Published');
  if (category && category !== 'all') query = query.eq('category', category);
  if (state && state !== 'all') query = query.eq('state', state);
  if (breaking === 'true') query = query.eq('is_breaking', true);
  if (featured === 'true') query = query.eq('is_featured', true);
  const q = cleanSearch(search);
  if (q) query = query.or(`title_english.ilike.%${q}%,title_hindi.ilike.%${q}%,summary_english.ilike.%${q}%`);

  const from = (pg - 1) * lim;
  const { data, count, error } = await query
    .order('published_at', { ascending: false })
    .range(from, from + lim - 1);
  if (error) throw error;

  res.json({
    success: true,
    total: count,
    page: pg,
    pages: Math.ceil((count || 0) / lim),
    data: (data || []).map(formatArticle)
  });
});

export const getArticleById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const col = isUUID(id) ? 'id' : 'slug';
  const { data: article, error } = await supabase.from('articles').select('*').eq(col, id).maybeSingle();
  if (error) throw error;

  const isStaff = req.user && STAFF_ROLES.includes(req.user.role);
  if (!article || (article.status !== 'Published' && !isStaff)) {
    return res.status(404).json({ success: false, message: 'Article not found' });
  }

  // Staff opening the editor (?preview=1) must not inflate the public view counter.
  const skipCount = isStaff && req.query.preview === '1';
  if (article.status === 'Published' && !skipCount) {
    const { error: rpcError } = await supabase.rpc('increment_article_views', { article_id: article.id });
    if (rpcError) {
      await supabase.from('articles').update({ views: Number(article.views || 0) + 1 }).eq('id', article.id);
    }
    article.views = Number(article.views || 0) + 1;
  }
  res.json({ success: true, data: formatArticle(article) });
});

// ---------- Staff ----------

export const getAdminArticles = asyncHandler(async (req, res) => {
  const { status, category, search, limit = 20, page = 1 } = req.query;
  const lim = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const pg = Math.max(Number(page) || 1, 1);

  let query = supabase.from('articles').select('*', { count: 'exact' });
  if (status && status !== 'all') query = query.eq('status', status);
  if (category && category !== 'all') query = query.eq('category', category);
  const q = cleanSearch(search);
  if (q) query = query.or(`title_english.ilike.%${q}%,title_hindi.ilike.%${q}%`);

  const from = (pg - 1) * lim;
  const { data, count, error } = await query
    .order('created_at', { ascending: false })
    .range(from, from + lim - 1);
  if (error) throw error;

  res.json({
    success: true,
    total: count,
    page: pg,
    pages: Math.ceil((count || 0) / lim),
    data: (data || []).map(formatArticle)
  });
});

export const createArticle = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!String(body.titleEnglish || '').trim() && !String(body.titleHindi || '').trim()) {
    throw httpError(400, 'A title (English or Hindi) is required');
  }
  const payload = buildPayload(body);

  const slugBase = slugify(payload.title_english || 'story', { lower: true, strict: true }) || 'story';
  payload.slug = `${slugBase}-${Date.now().toString().slice(-5)}`;
  payload.author_id = req.user.id;
  payload.author_name = payload.author_name || req.user.name;
  payload.author_role = payload.author_role || 'Editorial Desk';
  payload.category = payload.category || 'Jharkhand';
  payload.state = payload.state || 'National';
  payload.sub_region = payload.sub_region ?? '';
  payload.read_time = estimateReadTime(payload.content_english || payload.content_hindi);

  payload.status = payload.status || 'Published';
  if (payload.status === 'Published') payload.published_at = new Date().toISOString();

  const uploaded = await uploadImage(req.files?.imageFile?.[0]);
  payload.image = uploaded?.url || payload.image || DEFAULT_IMAGE;
  const video = await uploadVideo(req.files?.videoFile?.[0]);
  if (video) payload.video_url = video.url;

  const { data, error } = await supabase.from('articles').insert([payload]).select().single();
  if (error) throw error;
  await logActivity(req, 'created', 'article', data.title_english || data.title_hindi);
  res.status(201).json({ success: true, data: formatArticle(data) });
});

export const updateArticle = asyncHandler(async (req, res) => {
  const { data: existing, error: findErr } = await supabase.from('articles').select('*').eq('id', req.params.id).maybeSingle();
  if (findErr) throw findErr;
  if (!existing) throw httpError(404, 'Article not found');

  const payload = buildPayload(req.body || {});
  const uploaded = await uploadImage(req.files?.imageFile?.[0]);
  if (uploaded) payload.image = uploaded.url;
  const video = await uploadVideo(req.files?.videoFile?.[0]);
  if (video) payload.video_url = video.url;

  const content = payload.content_english ?? payload.content_hindi;
  if (content !== undefined) payload.read_time = estimateReadTime(content);
  if (payload.status === 'Published' && existing.status !== 'Published') payload.published_at = new Date().toISOString();
  payload.updated_at = new Date().toISOString();

  const { data, error } = await supabase.from('articles').update(payload).eq('id', req.params.id).select().single();
  if (error) throw error;

  const title = data.title_english || data.title_hindi;
  let action = 'updated';
  if (payload.status && payload.status !== existing.status) {
    action = payload.status === 'Published' ? 'published' : payload.status === 'Draft' ? 'unpublished' : 'moved to review';
  }
  await logActivity(req, action, 'article', title);
  res.json({ success: true, data: formatArticle(data) });
});

export const deleteArticle = asyncHandler(async (req, res) => {
  const { data: existing } = await supabase.from('articles').select('id, title_english, title_hindi').eq('id', req.params.id).maybeSingle();
  if (!existing) throw httpError(404, 'Article not found');
  const { error } = await supabase.from('articles').delete().eq('id', req.params.id);
  if (error) throw error;
  await logActivity(req, 'deleted', 'article', existing.title_english || existing.title_hindi);
  res.json({ success: true, message: 'Article deleted successfully' });
});

export const getAdminMetrics = asyncHandler(async (req, res) => {
  const count = async (build) => {
    const { count: c } = await build(supabase.from('articles').select('*', { count: 'exact', head: true }));
    return c || 0;
  };
  const scope = (q) => q;

  const [totalArticles, totalPublished, totalDrafts, totalPending, breakingCount] = await Promise.all([
    count((q) => scope(q)),
    count((q) => scope(q).eq('status', 'Published')),
    count((q) => scope(q).eq('status', 'Draft')),
    count((q) => scope(q).eq('status', 'Pending')),
    count((q) => scope(q).eq('is_breaking', true).eq('status', 'Published'))
  ]);

  const { data: viewsData } = await supabase.from('articles').select('views');
  const totalViews = (viewsData || []).reduce((acc, a) => acc + Number(a.views || 0), 0);

  const { data: top } = await supabase.from('articles').select('*').eq('status', 'Published').order('views', { ascending: false }).limit(5);

  const [{ count: categoryCount }, { count: liveCount }, { count: readerCount }, { data: activity }] = await Promise.all([
    supabase.from('categories').select('*', { count: 'exact', head: true }),
    supabase.from('live_news').select('*', { count: 'exact', head: true }).eq('is_active', true),
    supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', ROLES.USER),
    supabase.from('activity_log').select('*').order('created_at', { ascending: false }).limit(10)
  ]);

  res.json({
    success: true,
    data: {
      totalArticles,
      totalPublished,
      totalDrafts,
      totalPending,
      breakingCount,
      totalViews,
      categoryCount: categoryCount || 0,
      liveCount: liveCount || 0,
      readerCount: req.user.role === ROLES.SUPER ? readerCount || 0 : null,
      topArticles: (top || []).map(formatArticle),
      recentActivity: (activity || []).map((a) => ({
        id: a.id, actor: a.actor_name, action: a.action, entityType: a.entity_type,
        entityName: a.entity_name, createdAt: a.created_at
      }))
    }
  });
});
