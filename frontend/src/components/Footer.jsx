import React from 'react';
import { Link } from '../lib/router';
import { Container } from './ui';
import SocialLinks from './SocialLinks';
import { useSite } from '../context/SiteContext';

export default function Footer() {
  const { categories } = useSite();
  const desks = categories.filter((c) => c.showInNav !== false).slice(0, 5);
  return (
    <footer className="bg-ink text-stone-400 text-sm border-t-4 border-brand mt-10">
      <Container className="py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] gap-10 mb-10">
          <div className="space-y-3 max-w-md">
            <Link to="/" className="inline-block bg-white px-3 py-2">
              <img src="/logo.png" alt="Objection News" className="h-10 w-auto" />
            </Link>
            <p className="leading-relaxed">
              इस पोर्टल के माध्यम से आपको आपके क्षेत्र और देश की ख़बरें सबसे पहले, सबसे सटीक और पूरी ईमानदारी व निष्पक्षता के साथ—बिना किसी मसाले के—पहुंचाई जाएँगी।
              हमें आशा है कि आप अपनी सहभागिता से Objection News और हमारी पत्रकारिता को पूरा सहयोग देंगे।
            </p>
            <div>
              <p className="text-white font-bold mb-1">Follow us</p>
              <SocialLinks tone="dark" className="-ml-2" />
            </div>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3">News desks</h4>
            <ul className="space-y-2">
              {desks.map((c) => (
                <li key={c._id}>
                  <Link to={`/category/${c.slug}`} className="hover:text-white">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3">Standards</h4>
            <ul className="space-y-2">
              <li>Editorial code of conduct</li>
              <li>Fact-checking method</li>
              <li>IT Rules 2021 compliant</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-3">Readers</h4>
            <ul className="space-y-2">
              <li>
                <Link to="/epaper" className="hover:text-white">e-Paper</Link>
              </li>
              <li>
                <Link to="/saved" className="hover:text-white">Saved stories</Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-white">Privacy policy</Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-stone-800 pt-6 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
          <span>© {new Date().getFullYear()} Objection News. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <Link to="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link to="/contact" className="hover:text-white">Contact Us</Link>
          </div>
        </div>
      </Container>
    </footer>
  );
}