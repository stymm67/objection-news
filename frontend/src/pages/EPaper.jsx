import React, { useEffect, useState } from 'react';
import { Lock, Newspaper, CheckCircle2, ExternalLink, X } from 'lucide-react';
import api from '../api/client';
import { Container, Spinner, EmptyState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { isStaff } from '../lib/format';

export default function EPaper() {
  const { user } = useAuth();
  const { setAuthModal } = useSite();
  const [items, setItems] = useState([]);
  const [unlocked, setUnlocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payModal, setPayModal] = useState(false);

  useEffect(() => {
    api.get('/epapers')
      .then(({ data }) => {
        setItems(data.data || []);
        setUnlocked(!!data.unlocked || isStaff(user));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleSubscribe = () => {
    if (!user) {
      setAuthModal('login');
      return;
    }
    setPayModal(true);
  };

  if (loading) return <Container><Spinner label="Loading E-Paper…" /></Container>;

  return (
    <Container className="py-8 lg:py-10">
      {/* Header Banner */}
      <div className="bg-ink text-white p-6 sm:p-8 rounded-sm flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 border-t-4 border-brand">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand bg-white/10 px-2.5 py-1 rounded-sm mb-3">
            <Newspaper className="w-3.5 h-3.5" /> Objection News E-Paper
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">Daily Digital Newspaper</h1>
          <p className="text-stone-300 text-sm sm:text-base mt-2 max-w-2xl">
            Read the complete digital edition every morning with full state, city, and economy coverage.
          </p>
        </div>

        {unlocked ? (
          <div className="inline-flex items-center gap-2 bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-sm text-sm font-bold whitespace-nowrap">
            <CheckCircle2 className="w-4 h-4" />
            {isStaff(user) ? 'Staff Access Unlocked' : 'Subscribed (₹99/mo)'}
          </div>
        ) : (
          <div className="bg-white text-ink p-4 rounded-sm shrink-0 text-center min-w-[14rem]">
            <div className="text-xs font-bold uppercase tracking-wider text-stone-500">Monthly Plan</div>
            <div className="text-3xl font-black mt-0.5">₹99<span className="text-sm font-semibold text-stone-500">/month</span></div>
            <button
              onClick={handleSubscribe}
              className="mt-3 w-full bg-brand hover:bg-brand-dark text-white text-sm font-bold py-2.5 px-4 rounded-sm transition-colors"
            >
              Subscribe Now
            </button>
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState title="No E-Paper editions yet" text="New daily editions will appear here soon." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <article key={item._id} className="bg-white border border-stone-200 rounded-sm overflow-hidden flex flex-col hover:shadow-md transition-shadow">
              <div className="aspect-[4/3] bg-stone-100 relative overflow-hidden flex items-center justify-center">
                {item.coverImage ? (
                  <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover" />
                ) : (
                  <Newspaper className="w-12 h-12 text-stone-300" />
                )}
                {!unlocked && (
                  <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px] flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 bg-white text-ink text-xs font-bold px-3 py-1.5 rounded-sm shadow">
                      <Lock className="w-3.5 h-3.5 text-brand" /> Subscribers Only
                    </span>
                  </div>
                )}
              </div>

              <div className="p-4 flex-1 flex flex-col">
                <div className="text-[11px] font-bold uppercase tracking-wider text-brand">
                  {item.edition} · {item.publishDate}
                </div>
                <h2 className="font-serif text-lg font-bold text-ink mt-1">{item.title}</h2>
                {item.summary && <p className="text-sm text-stone-600 mt-1.5 line-clamp-2">{item.summary}</p>}

                <div className="mt-auto pt-4">
                  {unlocked && item.pdfUrl ? (
                    <a
                      href={item.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-ink hover:bg-brand text-white text-sm font-bold py-2 rounded-sm transition-colors"
                    >
                      Read E-Paper <ExternalLink className="w-4 h-4" />
                    </a>
                  ) : (
                    <button
                      onClick={handleSubscribe}
                      className="w-full inline-flex items-center justify-center gap-1.5 border border-brand text-brand hover:bg-brand hover:text-white text-sm font-bold py-2 rounded-sm transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5" /> Unlock for ₹99/month
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Placeholder Payment Modal (ready to hook up Razorpay later) */}
      {payModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 flex items-center justify-center p-4 fade-in" onClick={() => setPayModal(false)}>
          <div className="bg-white rounded-sm shadow-2xl max-w-md w-full p-6 relative" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setPayModal(false)} aria-label="Close" className="absolute top-4 right-4 text-stone-400 hover:text-ink">
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-serif text-2xl font-bold text-ink">E-Paper Subscription</h3>
            <p className="text-sm text-stone-600 mt-1">Unlimited access to all daily E-Paper editions for 30 days.</p>

            <div className="mt-4 p-4 bg-stone-50 border border-stone-200 rounded-sm flex items-center justify-between">
              <div>
                <div className="font-bold text-ink">Monthly Plan</div>
                <div className="text-xs text-stone-500">All editions included</div>
              </div>
              <div className="text-2xl font-black text-brand">₹99</div>
            </div>

            <div className="mt-4 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-sm p-3">
              Online payment gateway (Razorpay) will be enabled here shortly.
            </div>

            <button
              onClick={() => setPayModal(false)}
              className="mt-5 w-full bg-ink hover:bg-brand text-white text-sm font-bold py-2.5 rounded-sm transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </Container>
  );
}