import bcrypt from 'bcryptjs';
import { supabase } from '../config/supabase.js';
import { asyncHandler, httpError, hasOwn, parseBool, cleanSearch, logActivity, ROLES } from '../utils/helpers.js';

const VALID = Object.values(ROLES);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const format = (u) => ({
  _id: u.id, id: u.id, name: u.name, email: u.email, role: u.role,
  isActive: u.is_active !== false, city: u.city || '', createdAt: u.created_at
});

const countSupers = async () => {
  const { count } = await supabase.from('users').select('*', { count: 'exact', head: true }).eq('role', ROLES.SUPER).eq('is_active', true);
  return count || 0;
};

// Super Admin only: list every account (optionally filtered by role / search).
export const listUsers = asyncHandler(async (req, res) => {
  const { role, search, page = 1, limit = 20 } = req.query;
  const lim = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const pg = Math.max(Number(page) || 1, 1);
  let q = supabase.from('users').select('*', { count: 'exact' });
  if (role && VALID.includes(role)) q = q.eq('role', role);
  const s = cleanSearch(search);
  if (s) q = q.or(`name.ilike.%${s}%,email.ilike.%${s}%`);
  const from = (pg - 1) * lim;
  const { data, count, error } = await q.order('created_at', { ascending: false }).range(from, from + lim - 1);
  if (error) throw error;
  res.json({ success: true, total: count, pages: Math.ceil((count || 0) / lim), data: (data || []).map(format) });
});

// Create an Admin (or another Super Admin / User) directly from the dashboard.
export const createUser = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').toLowerCase().trim();
  const password = String(req.body.password || '');
  const role = req.body.role || ROLES.ADMIN;
  if (name.length < 2) throw httpError(400, 'Please enter a name');
  if (!EMAIL_RE.test(email)) throw httpError(400, 'Please enter a valid email address');
  if (password.length < 8) throw httpError(400, 'Password must be at least 8 characters');
  if (!VALID.includes(role)) throw httpError(400, `Role must be one of: ${VALID.join(', ')}`);

  const { data: dup } = await supabase.from('users').select('id').eq('email', email).maybeSingle();
  if (dup) throw httpError(409, 'An account with this email already exists');

  const { data, error } = await supabase.from('users')
    .insert([{ name, email, password: await bcrypt.hash(password, 10), role }]).select('*').single();
  if (error) throw error;
  await logActivity(req, `created ${role} account for`, 'user', email);
  res.status(201).json({ success: true, data: format(data) });
});

export const updateUser = asyncHandler(async (req, res) => {
  const { data: target } = await supabase.from('users').select('*').eq('id', req.params.id).maybeSingle();
  if (!target) throw httpError(404, 'User not found');
  const isSelf = target.id === req.user.id;

  const payload = {};
  if (hasOwn(req.body, 'name')) {
    const name = String(req.body.name).trim();
    if (name.length < 2) throw httpError(400, 'Name must be at least 2 characters');
    payload.name = name.slice(0, 80);
  }
  if (hasOwn(req.body, 'role')) {
    if (!VALID.includes(req.body.role)) throw httpError(400, `Role must be one of: ${VALID.join(', ')}`);
    if (isSelf && req.body.role !== target.role) throw httpError(400, 'You cannot change your own role');
    payload.role = req.body.role;
  }
  if (hasOwn(req.body, 'isActive')) {
    const active = parseBool(req.body.isActive);
    if (isSelf && !active) throw httpError(400, 'You cannot deactivate your own account');
    payload.is_active = active;
  }
  if (hasOwn(req.body, 'password') && String(req.body.password)) {
    if (String(req.body.password).length < 8) throw httpError(400, 'Password must be at least 8 characters');
    payload.password = await bcrypt.hash(String(req.body.password), 10);
  }
  if (!Object.keys(payload).length) throw httpError(400, 'Nothing to update');

  // Never leave the site without an active Super Admin.
  const losesSuper = target.role === ROLES.SUPER && ((payload.role && payload.role !== ROLES.SUPER) || payload.is_active === false);
  if (losesSuper && (await countSupers()) <= 1) throw httpError(400, 'At least one active Super Admin must remain');

  payload.updated_at = new Date().toISOString();
  const { data, error } = await supabase.from('users').update(payload).eq('id', target.id).select('*').single();
  if (error) throw error;
  const what = payload.role ? `changed role to ${payload.role} for` : hasOwn(payload, 'is_active') ? (payload.is_active ? 'activated' : 'deactivated') : 'updated';
  await logActivity(req, what, 'user', target.email);
  res.json({ success: true, data: format(data) });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const { data: target } = await supabase.from('users').select('*').eq('id', req.params.id).maybeSingle();
  if (!target) throw httpError(404, 'User not found');
  if (target.id === req.user.id) throw httpError(400, 'You cannot delete your own account');
  if (target.role === ROLES.SUPER && (await countSupers()) <= 1) throw httpError(400, 'At least one active Super Admin must remain');
  const { error } = await supabase.from('users').delete().eq('id', target.id);
  if (error) throw error;
  await logActivity(req, 'deleted account of', 'user', target.email);
  res.json({ success: true, message: 'User deleted' });
});
