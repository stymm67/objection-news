import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, isUUID } from '../utils/helpers.js';
import { formatArticle } from './articleController.js';

export const toggleBookmark = asyncHandler(async (req, res) => {
  const { articleId } = req.body;
  const userId = req.user.id;
  if (!isUUID(articleId)) throw httpError(400, 'A valid articleId is required');

  const { data: article } = await supabase.from('articles').select('id, status').eq('id', articleId).maybeSingle();
  if (!article || article.status !== 'Published') throw httpError(404, 'Article not found');

  const { data: existing } = await supabase
    .from('bookmarks').select('id').eq('user_id', userId).eq('article_id', articleId).maybeSingle();

  if (existing) {
    const { error } = await supabase.from('bookmarks').delete().eq('id', existing.id);
    if (error) throw error;
    return res.json({ success: true, bookmarked: false, message: 'Removed from Reading List' });
  }

  const { error } = await supabase.from('bookmarks').insert([{ user_id: userId, article_id: articleId }]);
  if (error) throw error;
  return res.json({ success: true, bookmarked: true, message: 'Added to Reading List' });
});

// Returns saved articles (full objects) – newest save first.
export const getUserBookmarks = asyncHandler(async (req, res) => {
  const { data: rows, error } = await supabase
    .from('bookmarks').select('article_id, created_at').eq('user_id', req.user.id).order('created_at', { ascending: false });
  if (error) throw error;

  const ids = (rows || []).map((r) => r.article_id);
  if (ids.length === 0) return res.json({ success: true, data: [], ids: [] });

  const { data: articles, error: artErr } = await supabase.from('articles').select('*').in('id', ids).eq('status', 'Published');
  if (artErr) throw artErr;

  const byId = new Map((articles || []).map((a) => [a.id, a]));
  const ordered = ids.map((id) => byId.get(id)).filter(Boolean).map(formatArticle);
  res.json({ success: true, data: ordered, ids: ordered.map((a) => a._id) });
});

export const subscribeNewsletter = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, 'Invalid email address');

  const { data: existing } = await supabase.from('newsletters').select('id').eq('email', email).maybeSingle();
  if (existing) return res.json({ success: true, message: 'Already subscribed to Eastern Brief' });

  const { error } = await supabase.from('newsletters').insert([{ email }]);
  if (error) throw error;
  res.status(201).json({ success: true, message: 'Subscribed to Eastern Brief successfully' });
});
