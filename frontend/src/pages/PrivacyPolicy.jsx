import React from 'react';
import { Container } from '../components/ui';
import { Link } from '../lib/router';

export default function PrivacyPolicy() {
  return (
    <Container className="py-10 max-w-4xl">
      <div className="space-y-6 text-stone-800 leading-relaxed">
        <div className="border-b border-stone-200 pb-4">
          <h1 className="text-3xl font-bold text-ink">Privacy Policy</h1>
          <p className="text-sm text-stone-500 mt-1">Last updated: December 2026</p>
        </div>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">1. Information We Collect</h2>
          <p>
            When you create an account, save stories, subscribe to our newsletter, or purchase an
            e-Paper subscription on <strong>objectionnews.in</strong>, we may collect your name,
            email address, and payment reference details (such as UPI transaction ID for verification).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">2. How We Use Your Information</h2>
          <p>
            We use this information to manage your account, verify e-Paper subscriptions, deliver
            updates you request, and improve our news coverage and website experience. We do not
            sell your personal data to third parties.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">3. Cookies &amp; Local Storage</h2>
          <p>
            We use standard browser storage and cookies to keep you signed in and remember your
            language or viewing preferences.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">4. Data Security</h2>
          <p>
            Passwords are stored using secure hashing, and communication between your browser and
            our servers is encrypted over HTTPS.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-xl font-bold text-ink">5. Contact Us</h2>
          <p>
            For any privacy-related questions or requests to update or remove your account data,
            please reach out through our{' '}
            <Link to="/contact" className="text-brand font-semibold hover:underline">
              Contact Us
            </Link>{' '}
            page.
          </p>
        </section>
      </div>
    </Container>
  );
}