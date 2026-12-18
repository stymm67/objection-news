// frontend/src/components/AuthModal.jsx
import React, { useState, useEffect } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import api from '../api/client';

export function Field({ label, hint, className = '', ...props }) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1 block text-sm font-semibold text-stone-700">
          {label}
        </span>
      )}
      <input
        {...props}
        className={`w-full rounded-sm border border-stone-300 px-3 py-2.5 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand ${className}`}
      />
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export default function AuthModal() {
  const { login, register } = useAuth();
  const { authModal, setAuthModal, showToast } = useSite();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    setError('');
    setSuccessMsg('');
    setPassword('');
    setShowPassword(false);
  }, [authModal]);

  if (!authModal) return null;

  const close = () => {
    setAuthModal(null);
    setError('');
    setSuccessMsg('');
    setName('');
    setEmail('');
    setPassword('');
    setShowPassword(false);
  };

  const switchMode = (mode) => {
    setAuthModal(mode);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');

    try {
      if (authModal === 'forgot') {
        const { data } = await api.post('/auth/forgot-password', { email });
        setSuccessMsg(
          data.message || 'If an account exists with that email, a temporary password has been sent.'
        );
        return;
      }

      if (authModal === 'login') {
        await login(email, password);
        showToast('Signed in successfully');
        close();
      } else if (authModal === 'register') {
        await register(name, email, password);
        showToast('Account created');
        close();
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="w-full max-w-md rounded-sm border border-stone-200 bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-stone-200 pb-3">
          <h2 className="font-serif text-xl font-bold text-ink">
            {authModal === 'login' && 'Sign In to Objection News'}
            {authModal === 'register' && 'Create Reader Account'}
            {authModal === 'forgot' && 'Reset Your Password'}
          </h2>
          <button
            type="button"
            onClick={close}
            aria-label="Close modal"
            className="text-lg font-bold text-stone-500 hover:text-ink"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="mb-4 rounded-sm border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {authModal === 'register' && (
            <Field
              label="Full name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
            />
          )}

          <Field
            label="Email address"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />

          {authModal !== 'forgot' && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <span className="text-sm font-semibold text-stone-700">Password</span>
                {authModal === 'login' && (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={authModal === 'register' ? 8 : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-sm border border-stone-300 px-3 py-2.5 pr-10 text-sm focus:border-brand focus:outline-none focus:ring-1 focus:ring-brand"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-ink"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-sm bg-ink py-2.5 text-sm font-bold text-white transition hover:bg-brand disabled:opacity-50"
          >
            {loading
              ? 'Please wait...'
              : authModal === 'login'
              ? 'Sign In'
              : authModal === 'register'
              ? 'Create Account'
              : 'Send Temporary Password'}
          </button>
        </form>

        <div className="mt-4 border-t border-stone-100 pt-3 text-center text-sm text-stone-600">
          {authModal === 'login' && (
            <p>
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-bold text-brand hover:underline"
              >
                Register
              </button>
            </p>
          )}
          {(authModal === 'register' || authModal === 'forgot') && (
            <p>
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                className="font-bold text-brand hover:underline"
              >
                Back to Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}