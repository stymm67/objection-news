import React from 'react';
import { Bookmark, BookmarkCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { PLACEHOLDER_IMG } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';

export const Container = ({ children, className = '' }) => (
  <div className={`w-full max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-10 2xl:px-14 ${className}`}>{children}</div>
);

export const Img = ({ src, alt = '', className = '', ...rest }) => (
  <img
    src={src || PLACEHOLDER_IMG}
    alt={alt}
    loading="lazy"
    onError={(e) => { if (e.currentTarget.src !== PLACEHOLDER_IMG) e.currentTarget.src = PLACEHOLDER_IMG; }}
    className={className}
    {...rest}
  />
);

export const Spinner = ({ label = 'Loading…' }) => (
  <div className="flex items-center justify-center gap-2 py-24 text-sm font-semibold text-stone-500" role="status">
    <Loader2 className="w-5 h-5 animate-spin text-brand" />
    <span>{label}</span>
  </div>
);

export const Toast = () => {
  const { toast } = useSite();
  if (!toast) return null;
  const bad = toast.tone === 'error';
  return (
    <div key={toast.id} role="status" aria-live="polite"
      className={`toast-in fixed bottom-5 right-5 left-5 sm:left-auto z-[100] max-w-md bg-ink text-white px-4 py-3 rounded-sm shadow-xl flex items-start gap-2.5 text-sm font-medium border-l-4 ${bad ? 'border-rose-500' : 'border-brand'}`}>
      {bad ? <AlertCircle className="w-4 h-4 mt-0.5 text-rose-400 shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 text-brand shrink-0" />}
      <span>{toast.message}</span>
    </div>
  );
};

// Section title: serif, uppercase, hairline underneath.
export const SectionHeading = ({ title, action, onAction, size = 'md' }) => (
  <div className="flex items-end justify-between gap-4 border-b border-stone-300 pb-2 mb-4">
    <h2 className={`font-serif font-semibold text-ink uppercase tracking-wide ${size === 'lg' ? 'text-[1.7rem]' : 'text-[1.15rem]'}`}>{title}</h2>
    {action && (
      <button onClick={onAction} className="text-xs font-bold uppercase tracking-wide text-brand hover:text-brand-dark whitespace-nowrap">{action} ›</button>
    )}
  </div>
);

export const SaveButton = ({ articleId, className = '' }) => {
  const { user, savedIds, toggleSaved } = useAuth();
  const { setAuthModal, showToast } = useSite();
  const saved = savedIds.includes(articleId);
  const onClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      setAuthModal('login');
      showToast('Sign in to save stories. Reading stays free without an account.');
      return;
    }
    try {
      const res = await toggleSaved(articleId);
      showToast(res.message);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update your reading list', 'error');
    }
  };
  return (
    <button onClick={onClick} aria-pressed={saved} aria-label={saved ? 'Remove from saved stories' : 'Save story'}
      className={`p-1.5 rounded-sm text-stone-400 hover:text-brand hover:bg-brand-soft transition-colors ${className}`}>
      {saved ? <BookmarkCheck className="w-[18px] h-[18px] text-brand" /> : <Bookmark className="w-[18px] h-[18px]" />}
    </button>
  );
};

export const EmptyState = ({ title, text, children }) => (
  <div className="border border-dashed border-stone-300 rounded-sm py-16 px-6 text-center bg-stone-50">
    <h3 className="font-serif text-xl font-bold text-ink">{title}</h3>
    {text && <p className="text-sm text-stone-500 mt-1.5 max-w-md mx-auto">{text}</p>}
    {children && <div className="mt-5">{children}</div>}
  </div>
);
