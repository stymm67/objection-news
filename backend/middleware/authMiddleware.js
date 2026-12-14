// backend/middleware/authMiddleware.js
import jwt from 'jsonwebtoken';
import { supabase } from '../config/supabase.js';

const loadUserFromToken = async (token) => {
  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const { data: user, error } = await supabase
    .from('users')
    .select('id, name, email, role, is_active, bio, city, avatar, created_at')
    .eq('id', decoded.id)
    .maybeSingle();
  if (error || !user || user.is_active === false) return null;
  return user;
};

const bearer = (req) =>
  req.headers.authorization && req.headers.authorization.startsWith('Bearer ')
    ? req.headers.authorization.split(' ')[1]
    : null;

export const protect = async (req, res, next) => {
  const token = bearer(req);
  if (!token) {
    return res.status(401).json({ success: false, message: 'No authorization token supplied' });
  }
  try {
    const user = await loadUserFromToken(token);
    if (!user) return res.status(401).json({ success: false, message: 'User unauthorized or deactivated' });
    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Token expired or invalid' });
  }
};

// Attaches req.user when a valid token is present, but never blocks public readers.
export const optionalAuth = async (req, res, next) => {
  const token = bearer(req);
  if (token) {
    try {
      req.user = (await loadUserFromToken(token)) || undefined;
    } catch (e) {
      req.user = undefined;
    }
  }
  next();
};