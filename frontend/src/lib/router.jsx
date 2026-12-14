import React, { useEffect, useState, useCallback } from 'react';

// Minimal history-based router (no extra dependency).
const EVT = 'objection:navigate';

export const navigate = (to, { replace = false } = {}) => {
  if (replace) window.history.replaceState({}, '', to);
  else window.history.pushState({}, '', to);
  window.dispatchEvent(new Event(EVT));
  window.scrollTo({ top: 0 });
};

export const useLocation = () => {
  const read = () => ({ path: window.location.pathname.replace(/\/+$/, '') || '/', search: window.location.search });
  const [loc, setLoc] = useState(read);
  useEffect(() => {
    const on = () => setLoc(read());
    window.addEventListener('popstate', on);
    window.addEventListener(EVT, on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener(EVT, on);
    };
  }, []);
  return loc;
};

export const useQuery = (search) => new URLSearchParams(search);

export const Link = ({ to, children, onClick, className, ...rest }) => {
  const handle = useCallback((e) => {
    if (onClick) onClick(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  }, [to, onClick]);
  return <a href={to} onClick={handle} className={className} {...rest}>{children}</a>;
};

// Matches "/article/:slug" style patterns. Returns params object or null.
export const matchPath = (pattern, path) => {
  const a = pattern.split('/').filter(Boolean);
  const b = path.split('/').filter(Boolean);
  if (a.length !== b.length) return null;
  const params = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) params[a[i].slice(1)] = decodeURIComponent(b[i]);
    else if (a[i] !== b[i]) return null;
  }
  return params;
};