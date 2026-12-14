export const fmtDate = (d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  d ? new Date(d).toLocaleDateString('en-IN', opts) : '';

export const timeAgo = (d) => {
  if (!d) return '';
  const s = Math.max(1, Math.floor((Date.now() - new Date(d).getTime()) / 1000));
  const units = [[31536000, 'y'], [2592000, 'mo'], [86400, 'd'], [3600, 'h'], [60, 'm']];
  for (const [sec, label] of units) if (s >= sec) return `${Math.floor(s / sec)}${label} ago`;
  return 'just now';
};

export const PLACEHOLDER_IMG =
  "data:image/svg+xml;utf8," + encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 100'><rect width='160' height='100' fill='#e7e5e4'/><text x='80' y='58' font-size='26' font-weight='800' text-anchor='middle' fill='#a8a29e' font-family='Arial'>O.</text></svg>"
  );

// Roles: SuperAdmin = everything · Admin = news (text, photo, video) · User = view only
export const STAFF_ROLES = ['SuperAdmin', 'Admin'];
export const isStaff = (u) => !!u && STAFF_ROLES.includes(u.role);
export const isSuper = (u) => !!u && u.role === 'SuperAdmin';
export const roleLabel = (r) => ({ SuperAdmin: 'Super Admin', Admin: 'Admin', User: 'User' }[r] || r);

export const errMsg = (err, fallback = 'Something went wrong') =>
  err?.response?.data?.message || (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running?' : err?.message) || fallback;

// "04:39 PM IST" – used in story meta lines
export const istTime = (d) => (d ? `${new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })} IST` : '');
