import slugify from 'slugify';
import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, hasOwn, logActivity } from '../utils/helpers.js';

const cleanCities = (arr) => {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  return arr
    .map((c) => String(c || '').trim())
    .filter((c) => {
      if (!c) return false;
      const key = c.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const format = (c, count) => ({
  _id: c.id,
  id: c.id,
  name: c.name,
  nameHindi: c.name_hindi || '',
  slug: c.slug,
  position: c.position,
  showInNav: c.show_in_nav !== false,
  cities: Array.isArray(c.cities) ? c.cities : [],
  ...(count !== undefined ? { articleCount: count } : {})
});

const makeSlug = (name) => slugify(name, { lower: true, strict: true }) || `cat-${Date.now().toString().slice(-5)}`;

const countByCategory = async (publishedOnly) => {
  let q = supabase.from('articles').select('category');
  if (publishedOnly) q = q.eq('status', 'Published');
  const { data } = await q;
  const map = {};
  (data || []).forEach((a) => { map[a.category] = (map[a.category] || 0) + 1; });
  return map;
};

export const getCategories = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('categories').select('*').order('position', { ascending: true });
  if (error) throw error;
  res.json({ success: true, data: (data || []).map((c) => format(c)) });
});

export const getCategoriesAdmin = asyncHandler(async (req, res) => {
  const { data, error } = await supabase.from('categories').select('*').order('position', { ascending: true });
  if (error) throw error;
  const counts = await countByCategory(false);
  res.json({ success: true, data: (data || []).map((c) => format(c, counts[c.name] || 0)) });
});

export const createCategory = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name) throw httpError(400, 'Category name is required');
  if (name.length > 60) throw httpError(400, 'Category name is too long (max 60 characters)');

  const { data: dup } = await supabase.from('categories').select('id').ilike('name', name).maybeSingle();
  if (dup) throw httpError(409, 'A category with this name already exists');

  const { data: last } = await supabase.from('categories').select('position').order('position', { ascending: false }).limit(1);
  const position = (last && last[0] ? Number(last[0].position) : 0) + 1;

  const { data, error } = await supabase.from('categories').insert([{
    name,
    name_hindi: String(req.body.nameHindi || '').trim(),
    slug: makeSlug(name),
    position,
    show_in_nav: hasOwn(req.body, 'showInNav') ? !!req.body.showInNav : true,
    cities: hasOwn(req.body, 'cities') ? cleanCities(req.body.cities) : []
  }]).select().single();
  if (error) throw error;

  await logActivity(req, 'created', 'category', name);
  res.status(201).json({ success: true, data: format(data, 0) });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { data: existing } = await supabase.from('categories').select('*').eq('id', req.params.id).maybeSingle();
  if (!existing) throw httpError(404, 'Category not found');

  const payload = {};
  if (hasOwn(req.body, 'name')) {
    const name = String(req.body.name).trim();
    if (!name) throw httpError(400, 'Category name is required');
    if (name.length > 60) throw httpError(400, 'Category name is too long (max 60 characters)');
    if (name !== existing.name) {
      const { data: dup } = await supabase.from('categories').select('id').ilike('name', name).neq('id', existing.id).maybeSingle();
      if (dup) throw httpError(409, 'A category with this name already exists');
      payload.name = name;
      payload.slug = makeSlug(name);
    }
  }
  if (hasOwn(req.body, 'nameHindi')) payload.name_hindi = String(req.body.nameHindi).trim();
  if (hasOwn(req.body, 'showInNav')) payload.show_in_nav = !!req.body.showInNav;
  if (hasOwn(req.body, 'cities')) payload.cities = cleanCities(req.body.cities);
  if (hasOwn(req.body, 'position') && Number.isFinite(Number(req.body.position))) payload.position = Number(req.body.position);

  const { data, error } = await supabase.from('categories').update(payload).eq('id', existing.id).select().single();
  if (error) throw error;

  if (payload.name) {
    const { error: moveErr } = await supabase.from('articles').update({ category: payload.name }).eq('category', existing.name);
    if (moveErr) throw moveErr;
  }
  await logActivity(req, payload.name ? `renamed "${existing.name}" to` : 'updated', 'category', data.name);
  res.json({ success: true, data: format(data) });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { data: existing } = await supabase.from('categories').select('*').eq('id', req.params.id).maybeSingle();
  if (!existing) throw httpError(404, 'Category not found');

  const { count } = await supabase.from('articles').select('*', { count: 'exact', head: true }).eq('category', existing.name);
  if (count > 0) {
    const target = String(req.query.reassignTo || '').trim();
    if (!target) {
      return res.status(409).json({
        success: false,
        message: `${count} article(s) still use "${existing.name}". Choose a category to move them to.`,
        articleCount: count
      });
    }
    const { data: dest } = await supabase.from('categories').select('id').eq('name', target).neq('id', existing.id).maybeSingle();
    if (!dest) throw httpError(400, 'The category to move articles into does not exist');
    const { error: moveErr } = await supabase.from('articles').update({ category: target }).eq('category', existing.name);
    if (moveErr) throw moveErr;
  }

  const { error } = await supabase.from('categories').delete().eq('id', existing.id);
  if (error) throw error;
  await logActivity(req, 'deleted', 'category', existing.name);
  res.json({ success: true, message: 'Category deleted' });
});