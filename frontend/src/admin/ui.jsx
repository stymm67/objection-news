import React, { useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';

export const inputCls = 'w-full text-sm border border-stone-300 rounded-sm px-3 py-2 bg-white focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand disabled:bg-stone-100';

export const Label = ({ children, hint, htmlFor }) => (
  <label htmlFor={htmlFor} className="block text-sm font-semibold text-stone-700 mb-1">{children}{hint && <span className="font-normal text-stone-400 ml-1.5">{hint}</span>}</label>
);

export const Card = ({ title, action, children, className = '', pad = true }) => (
  <section className={`bg-white border border-stone-200 rounded-sm ${className}`}>
    {(title || action) && (
      <header className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-stone-200">
        <h2 className="font-serif font-bold text-lg">{title}</h2>
        {action}
      </header>
    )}
    <div className={pad ? 'p-5' : ''}>{children}</div>
  </section>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
    <div>
      <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm text-stone-500 mt-1">{subtitle}</p>}
    </div>
    {actions && <div className="flex items-center gap-2">{actions}</div>}
  </div>
);

const PILL = {
  Published: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Draft: 'bg-stone-100 text-stone-700 border-stone-300',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200'
};
export const StatusPill = ({ status }) => (
  <span className={`inline-block px-2 py-0.5 rounded-sm text-xs font-bold border ${PILL[status] || PILL.Draft}`}>{status === 'Pending' ? 'In review' : status}</span>
);

export const Btn = ({ variant = 'primary', busy, children, className = '', ...rest }) => {
  const v = {
    primary: 'bg-brand text-white hover:bg-brand-dark',
    dark: 'bg-ink text-white hover:bg-stone-800',
    ghost: 'border border-stone-300 text-stone-700 hover:border-ink bg-white',
    danger: 'bg-rose-600 text-white hover:bg-rose-700'
  }[variant];
  return (
    <button {...rest} disabled={busy || rest.disabled}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-sm text-sm font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${v} ${className}`}>
      {busy && <Loader2 className="w-4 h-4 animate-spin" />}{children}
    </button>
  );
};

export const Modal = ({ title, onClose, children, wide }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 fade-in" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`bg-white rounded-sm shadow-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
          <h3 className="font-serif font-bold text-lg">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="text-stone-400 hover:text-ink"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export const Switch = ({ checked, onChange, label, disabled }) => (
  <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)}
    className={`relative w-10 h-[22px] rounded-full transition-colors shrink-0 disabled:opacity-50 ${checked ? 'bg-brand' : 'bg-stone-300'}`}>
    <span className={`absolute top-[3px] left-[3px] w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-[18px]' : ''}`} />
  </button>
);

export const Notice = ({ tone = 'error', children }) => (
  <p role="alert" className={`text-sm px-3 py-2 rounded-sm border ${tone === 'error' ? 'text-rose-800 bg-rose-50 border-rose-200' : 'text-emerald-800 bg-emerald-50 border-emerald-200'}`}>{children}</p>
);
