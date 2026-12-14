import { supabase } from '../config/supabase.js';

// Express 4 does not catch rejected promises from async handlers; this wrapper does.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// Three roles:  SuperAdmin = everything,  Admin = news (text, photo, video),  User = reader (view only).
export const ROLES = { SUPER: 'SuperAdmin', ADMIN: 'Admin', USER: 'User' };
export const STAFF_ROLES = [ROLES.SUPER, ROLES.ADMIN];
export const SUPER_ROLES = [ROLES.SUPER];

export const isUUID = (v) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));

export const parseBool = (v) => v === true || v === 'true' || v === '1' || v === 'on';

export const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

export const httpError = (status, message) => {
  const e = new Error(message);
  e.status = status;
  return e;
};

// Strip characters that have meaning inside a PostgREST .or()/.ilike filter string.
export const cleanSearch = (s) => String(s || '').replace(/[,()%*\\]/g, ' ').trim().slice(0, 80);

export const logActivity = async (req, action, entityType, entityName) => {
  try {
    await supabase.from('activity_log').insert([{
      actor_id: req.user?.id || null,
      actor_name: req.user?.name || 'System',
      action,
      entity_type: entityType,
      entity_name: String(entityName || '').slice(0, 200)
    }]);
  } catch (e) {
    console.warn('[activity_log]', e.message);
  }
};

// Tiny in-memory rate limiter (per IP) for auth endpoints – no extra dependency.
export const rateLimit = ({ windowMs = 15 * 60 * 1000, max = 20 } = {}) => {
  const hits = new Map();
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    const entry = hits.get(key) && hits.get(key).reset > now ? hits.get(key) : { count: 0, reset: now + windowMs };
    entry.count += 1;
    hits.set(key, entry);
    if (entry.count > max) {
      return res.status(429).json({ success: false, message: 'Too many attempts. Please try again later.' });
    }
    next();
  };
};
