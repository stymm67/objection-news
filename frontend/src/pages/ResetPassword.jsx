// frontend/src/pages/ResetPassword.jsx
import React, { useState } from 'react';
import { useLocation, useQuery, navigate } from '../lib/router';
import { useSite } from '../context/SiteContext';
import { Container } from '../components/ui';
import { Field } from '../components/AuthModal';
import api from '../api/client';

export default function ResetPassword() {
  const { search } = useLocation();
  const { setAuthModal, showToast } = useSite();
  const query = useQuery(search);
  const uid = query.get('uid') || '';
  const token = query.get('token') || '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  const hasParams = Boolean(uid && token);

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      return setStatus({ type: 'error', message: 'Passwords do not match.' });
    }
    if (newPassword.length < 8) {
      return setStatus({ type: 'error', message: 'Password must be at least 8 characters.' });
    }

    setLoading(true);
    setStatus({ type: '', message: '' });

    try {
      const { data } = await api.post('/auth/reset-password', {
        uid,
        token,
        newPassword,
      });
      const msg = data.message || 'Password reset successful!';
      setStatus({ type: 'success', message: msg });
      showToast('Password updated');
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.message || err.message || 'Reset link is invalid or expired.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="py-16">
      <div className="mx-auto max-w-md rounded-sm border border-stone-200 bg-white p-8 shadow-sm">
        <h1 className="mb-2 font-serif text-2xl font-bold text-ink">Set New Password</h1>
        <p className="mb-6 text-sm text-stone-600">
          Enter a strong new password for your Objection News account.
        </p>

        {!hasParams && !status.message && (
          <div className="mb-4 rounded-sm border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Invalid or missing password reset link. Please request a new reset email.
          </div>
        )}

        {status.message && (
          <div
            className={`mb-4 rounded-sm border p-3 text-sm ${
              status.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-green-200 bg-green-50 text-green-700'
            }`}
          >
            {status.message}
          </div>
        )}

        {hasParams && status.type !== 'success' && (
          <form onSubmit={handleReset} className="space-y-4">
            <Field
              label="New password"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              hint="At least 8 characters."
            />

            <Field
              label="Confirm new password"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
            />

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-sm bg-brand py-2.5 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        {(status.type === 'success' || !hasParams) && (
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => {
                navigate('/');
                if (status.type === 'success') setAuthModal('login');
              }}
              className="w-full rounded-sm bg-ink py-2.5 text-center text-sm font-bold text-white hover:bg-brand"
            >
              {status.type === 'success' ? 'Sign In Now' : 'Return to Homepage'}
            </button>
          </div>
        )}
      </div>
    </Container>
  );
}