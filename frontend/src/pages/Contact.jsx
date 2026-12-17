// frontend/src/pages/Contact.jsx
import React from 'react';
import { Mail, Phone, User } from 'lucide-react';
import { Container } from '../components/ui';

export default function Contact() {
  return (
    <Container className="py-10 max-w-3xl">
      <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink border-b-2 border-brand pb-3 mb-6">
        Contact Us
      </h1>

      <p className="text-sm sm:text-base text-stone-700 leading-relaxed mb-8">
        Kisi bhi news tip, correction, copyright inquiry, ya feedback ke liye aap seedha humse neeche diye gaye details par contact kar sakte hain.
      </p>

      <div className="bg-stone-50 border border-stone-200 rounded-sm p-6 space-y-5">
        <div className="flex items-start gap-3">
          <User className="w-5 h-5 text-brand mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Name</p>
            <p className="text-base font-semibold text-ink">Rohit Kumar</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Phone className="w-5 h-5 text-brand mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Phone</p>
            <a href="tel:+91XXXXXXXXXX" className="text-base font-semibold text-ink hover:text-brand">
              +91 XXXXX XXXXX
            </a>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Mail className="w-5 h-5 text-brand mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-stone-500">Email</p>
            <a href="mailto:rohitkr707054@gmail.com" className="text-base font-semibold text-brand hover:underline">
              rohitkr707054@gmail.com
            </a>
          </div>
        </div>
      </div>
    </Container>
  );
}