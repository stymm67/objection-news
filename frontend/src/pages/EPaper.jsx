import React, { useEffect, useState, useMemo } from 'react';
import { Lock, Newspaper, CheckCircle2, ExternalLink, X, Copy, Check, Clock, Smartphone, Upload } from 'lucide-react';
import api from '../api/client';
import { Container, Spinner, EmptyState } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { isStaff, errMsg } from '../lib/format';

const UPI_ID = 'objectionnews@axl';
const PAYEE_NAME = 'Mr. Satyam Gupta';
const AMOUNT = '99';

const upiLink = `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${AMOUNT}&cu=INR&tn=${encodeURIComponent('Objection News E-Paper')}`;
const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiLink)}`;

const getSubscriptionInfo = (endDate) => {
  if (!endDate) return null;
  const expiry = new Date(endDate);
  if (Number.isNaN(expiry.getTime())) return null;
  const today = new Date();
  const diffMs = expiry - today;
  const daysLeft = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
  return {
    formattedEndDate: expiry.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    daysLeft,
  };
};

export default function EPaper() {
  const { user } = useAuth();
  const { setAuthModal, showToast } = useSite();
  const [items, setItems] = useState([]);
  const [unlocked, setUnlocked] = useState(false);
  const [pending, setPending] = useState(false);
  const [expiresAt, setExpiresAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [payModal, setPayModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [utr, setUtr] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    api.get('/epapers')
      .then(({ data }) => {
        setItems(data.data || []);
        setUnlocked(!!data.unlocked || isStaff(user));
        setPending(!!data.pending);
        const rawExpiry =
          data.expiresAt ||
          data.expires_at ||
          data.subscription?.expiresAt ||
          data.subscription?.expires_at ||
          data.subscription?.end_date ||
          data.subscription?.valid_till ||
          null;
        setExpiresAt(rawExpiry);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const subInfo = useMemo(() => getSubscriptionInfo(expiresAt), [expiresAt]);

  const handleSubscribe = () => {
    if (!user) {
      setAuthModal('login');
      return;
    }
    setPayModal(true);
  };

  const copyUpi = () => {
    navigator.clipboard?.writeText(UPI_ID);
    setCopied(true);
    showToast('UPI ID copied');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('Screenshot must be under 2 MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setScreenshotUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const submitUtr = async (e) => {
    e.preventDefault();
    if (utr.trim().length < 8) {
      showToast('Enter a valid UTR / Reference number', 'error');
      return;
    }
    if (!screenshotUrl) {
      showToast('Please upload your payment screenshot', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/epapers/subscribe-upi', { utrNumber: utr.trim(), screenshotUrl });
      showToast('Payment & screenshot submitted for verification!');
      setUtr('');
      setScreenshotUrl('');
      setPayModal(false);
      setPending(true);
    } catch (err) {
      showToast(errMsg(err, 'Could not submit payment'), 'error');
    } finally {
      setSubmitting(false);
    }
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
          <div className="flex flex-col items-start md:items-end gap-1.5">
            <div className="inline-flex items-center gap-2 bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 px-4 py-2.5 rounded-sm text-sm font-bold whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4" />
              {isStaff(user) ? 'Staff Access Unlocked' : 'Subscribed (12 Months)'}
            </div>
            {!isStaff(user) && subInfo && (
              <div className="text-xs font-semibold text-emerald-200 bg-white/10 px-3 py-1 rounded-sm whitespace-nowrap">
                Valid till <span className="text-white">{subInfo.formattedEndDate}</span> ·{' '}
                <span className="text-emerald-300">{subInfo.daysLeft} days left</span>
              </div>
            )}
          </div>
        ) : pending ? (
          <div className="inline-flex items-center gap-2 bg-amber-500/20 border border-amber-400/40 text-amber-200 px-4 py-2.5 rounded-sm text-sm font-bold whitespace-nowrap">
            <Clock className="w-4 h-4" />
            Payment Verification Pending
          </div>
        ) : (
          <div className="bg-white text-ink p-4 rounded-sm shrink-0 text-center min-w-[14rem]">
            <div className="text-xs font-bold uppercase tracking-wider text-stone-500">Yearly Plan (12 Months)</div>
            <div className="text-3xl font-black mt-0.5">₹99<span className="text-sm font-semibold text-stone-500">/year</span></div>
            <button
              onClick={handleSubscribe}
              className="mt-3 w-full bg-brand hover:bg-brand-dark text-white text-sm font-bold py-2.5 px-4 rounded-sm transition-colors"
            >
              Pay via UPI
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
                  ) : pending ? (
                    <div className="w-full text-center text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 py-2 rounded-sm">
                      Waiting for admin approval
                    </div>
                  ) : (
                    <button
                      onClick={handleSubscribe}
                      className="w-full inline-flex items-center justify-center gap-1.5 border border-brand text-brand hover:bg-brand hover:text-white text-sm font-bold py-2 rounded-sm transition-colors"
                    >
                      <Lock className="w-3.5 h-3.5" /> Unlock for ₹99 (12 months)
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* UPI Payment Modal */}
      {payModal && (
        <div className="fixed inset-0 z-[90] bg-black/60 flex items-center justify-center p-4 fade-in" onClick={() => setPayModal(false)}>
          <div className="bg-white rounded-sm shadow-2xl max-w-md w-full p-6 relative max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setPayModal(false)} aria-label="Close" className="absolute top-4 right-4 text-stone-400 hover:text-ink">
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-ink">Pay ₹99 via UPI</h3>
            <p className="text-xs text-stone-500 mt-0.5">To: <span className="font-semibold text-stone-700">{PAYEE_NAME}</span> · 12 months access</p>

            {/* Auto-generated QR Code */}
            <div className="mt-4 flex flex-col items-center bg-stone-50 border border-stone-200 rounded-sm p-4">
              <img src={qrUrl} alt="UPI QR Code for ₹99" className="w-40 h-40 bg-white p-2 border border-stone-200 rounded-sm" />
              <div className="mt-3 flex items-center gap-2 bg-white border border-stone-300 px-3 py-1.5 rounded-sm w-full justify-between">
                <span className="text-sm font-mono font-bold text-ink truncate">{UPI_ID}</span>
                <button type="button" onClick={copyUpi} className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline shrink-0">
                  {copied ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}
                </button>
              </div>
              <a
                href={upiLink}
                className="mt-3 w-full sm:hidden inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold py-2 rounded-sm"
              >
                <Smartphone className="w-4 h-4" /> Open UPI App (₹99)
              </a>
            </div>

            {/* UTR + Screenshot Submission Form */}
            <form onSubmit={submitUtr} className="mt-4 space-y-3">
              <div>
                <label htmlFor="utr-input" className="block text-xs font-bold uppercase tracking-wide text-stone-600 mb-1">
                  Enter 12-digit UTR / Reference No.
                </label>
                <input
                  id="utr-input"
                  required
                  value={utr}
                  onChange={(e) => setUtr(e.target.value)}
                  placeholder="e.g. 435198273645"
                  className="w-full border border-stone-300 rounded-sm px-3 py-2 text-sm focus:outline-none focus:border-brand"
                />
              </div>

              <div>
                <label htmlFor="ss-input" className="block text-xs font-bold uppercase tracking-wide text-stone-600 mb-1">
                  Upload Payment Screenshot (Max 2 MB)
                </label>
                <label
                  htmlFor="ss-input"
                  className="flex flex-col items-center justify-center border-2 border-dashed border-stone-300 rounded-sm p-3 cursor-pointer hover:border-brand bg-stone-50"
                >
                  {screenshotUrl ? (
                    <img src={screenshotUrl} alt="Payment screenshot preview" className="max-h-36 object-contain rounded-sm" />
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-semibold text-stone-600">
                      <Upload className="w-4 h-4 text-brand" /> Click to choose screenshot
                    </div>
                  )}
                  <input id="ss-input" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-ink hover:bg-brand text-white text-sm font-bold py-2.5 rounded-sm transition-colors disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit Payment for Approval'}
              </button>
            </form>
          </div>
        </div>
      )}
    </Container>
  );
}