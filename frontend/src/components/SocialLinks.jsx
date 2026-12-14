import React from 'react';
import { Facebook, Instagram, Youtube } from 'lucide-react';
import { SOCIAL } from '../config/social';

const WhatsAppIcon = (props) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.3-.15-1.263-.465-2.403-1.485-.888-.795-1.484-1.77-1.66-2.07-.174-.3-.019-.465.13-.615.136-.135.301-.345.451-.523.146-.181.194-.301.297-.496.1-.21.049-.375-.025-.524-.075-.15-.672-1.62-.922-2.206-.24-.584-.487-.51-.672-.51-.172-.015-.371-.015-.571-.015-.2 0-.523.074-.797.359-.273.3-1.045 1.02-1.045 2.475s1.07 2.865 1.219 3.075c.149.18 2.095 3.195 5.076 4.483.709.309 1.262.49 1.694.629.713.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  </svg>
);

const ITEMS = [
  { key: 'facebook', label: 'Facebook', hover: 'hover:text-[#1877F2]', Icon: Facebook },
  { key: 'instagram', label: 'Instagram', hover: 'hover:text-[#E1306C]', Icon: Instagram },
  { key: 'youtube', label: 'YouTube', hover: 'hover:text-[#FF0000]', Icon: Youtube },
  { key: 'whatsapp', label: 'WhatsApp', hover: 'hover:text-[#25D366]', Icon: WhatsAppIcon }
];

// Links come from src/config/social.js. tone="dark" is for dark backgrounds (footer).
export default function SocialLinks({ className = '', tone = 'light' }) {
  const items = ITEMS.filter((i) => SOCIAL[i.key]);
  if (!items.length) return null;
  const base = tone === 'dark' ? 'text-stone-300 hover:bg-white/10' : 'text-stone-700 hover:bg-stone-100';
  return (
    <ul className={`flex items-center gap-0.5 ${className}`} aria-label="Follow us">
      {items.map(({ key, label, hover, Icon }) => (
        <li key={key}>
          <a href={SOCIAL[key]} target="_blank" rel="noopener noreferrer" aria-label={`Objection News on ${label}`} title={label}
            className={`flex items-center justify-center w-9 h-9 rounded-full transition-colors ${base} ${hover}`}>
            <Icon className="w-[18px] h-[18px]" />
          </a>
        </li>
      ))}
    </ul>
  );
}
