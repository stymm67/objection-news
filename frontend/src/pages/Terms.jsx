// frontend/src/pages/Terms.jsx
import React from 'react';
import { Container } from '../components/ui';

export default function Terms() {
  return (
    <Container className="py-10 max-w-4xl">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink border-b-2 border-brand pb-3 mb-6">
        Terms & Conditions
      </h1>

      <div className="space-y-6 text-sm sm:text-base text-stone-700 leading-relaxed">
        <p className="text-stone-500 text-sm">
          Last updated: December 17, 2026
        </p>

        <section>
          <h2 className="font-serif text-xl font-bold text-ink mb-2">1. Acceptance of Terms</h2>
          <p>
            By accessing and using <strong>Objection News</strong> (objectionnews.in), you agree to be bound by these Terms & Conditions. If you do not agree with any part of these terms, please discontinue using our website.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-bold text-ink mb-2">2. Content & Copyright</h2>
          <p>
            All articles, headlines, photographs, videos, graphics, logos, and E-Paper editions published on Objection News are protected by applicable copyright and intellectual property laws. You may read, share links, and print content for personal, non-commercial use only. Reproducing, republishing, scraping, or redistributing any content without prior written permission is strictly prohibited.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-bold text-ink mb-2">3. Accuracy of Information</h2>
          <p>
            We strive to publish accurate, verified, and timely news. However, live market data, metal prices (Gold/Silver), and weather information displayed on the site are sourced from third-party APIs and are provided for general informational purposes only. Objection News does not guarantee their real-time accuracy or completeness and is not liable for any decisions made based on them.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-bold text-ink mb-2">4. User Accounts & Conduct</h2>
          <p>
            Users who create an account or subscribe to our newsletter agree to provide accurate information and not to misuse the platform, attempt unauthorized access, or post unlawful, defamatory, or misleading content.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-bold text-ink mb-2">5. External Links & Ads</h2>
          <p>
            Our website may contain links to third-party websites or embedded media. Objection News is not responsible for the content, privacy practices, or availability of those external sites.
          </p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-bold text-ink mb-2">6. Changes to Terms</h2>
          <p>
            Objection News reserves the right to update or modify these Terms & Conditions at any time without prior notice. Continued use of the website after changes are posted constitutes acceptance of the revised terms.
          </p>
        </section>

        <section className="bg-stone-50 border border-stone-200 p-4 rounded-sm">
          <h2 className="font-serif text-xl font-bold text-ink mb-2">7. Grievance Redressal & Contact</h2>
          <p>
            For copyright inquiries, news corrections, feedback, or complaints under the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, please contact our admin team at:
          </p>
          <p className="mt-2 font-semibold text-ink">
            Email:{' '}
            <a href="mailto:rohitkr707054@gmail.com" className="text-brand hover:underline">
              rohitkr707054@gmail.com
            </a>
          </p>
        </section>
      </div>
    </Container>
  );
}