// frontend/src/components/Header.jsx
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, Menu, X, LogOut, User as UserIcon, Bookmark, LayoutDashboard, ChevronDown, Plus, Image as ImageIcon, Newspaper } from 'lucide-react';
import { Link, navigate, useLocation, matchPath } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { Container } from './ui';
import LiveDeskTicker from './LiveDeskTicker';
import SocialLinks from './SocialLinks';
import { isStaff } from '../lib/format';

const useVisibleCount = () => {
  const calc = () => (window.innerWidth >= 1536 ? 11 : window.innerWidth >= 1280 ? 8 : 5);
  const [n, setN] = useState(calc);
  useEffect(() => {
    const on = () => setN(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return n;
};

const useOutside = (ref, onOut) => {
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && onOut();
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [ref, onOut]);
};

function LanguageToggle() {
  const { language, setLanguage } = useSite();
  return (
    <div className="relative shrink-0">
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        aria-label="Language"
        className="appearance-none border border-stone-300 rounded-md bg-white pl-2.5 pr-7 py-1 text-xs sm:text-sm font-semibold text-ink hover:border-ink focus:outline-none focus:border-brand cursor-pointer whitespace-nowrap"
      >
        <option value="en">English</option>
        <option value="hi">हिंदी</option>
      </select>
      <ChevronDown className="w-3.5 h-3.5 text-stone-500 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  );
}

function UserMenu() {
  const { user, logout } = useAuth();
  const { setAuthModal, showToast } = useSite();
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useOutside(ref, () => setOpen(false));

  if (!user) {
    return (
      <button onClick={() => setAuthModal('login')} aria-label="Sign in or register" title="Sign in / Register"
        className="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-stone-700 hover:bg-stone-100 hover:text-brand transition-colors shrink-0">
        <UserIcon className="w-[18px] h-[18px]" />
      </button>
    );
  }
  const go = (to) => { setOpen(false); navigate(to); };
  return (
    <div className="relative shrink-0" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-sm hover:bg-stone-100">
        <span className="w-7 h-7 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center">{user.name.charAt(0).toUpperCase()}</span>
        <span className="hidden md:block text-sm font-semibold max-w-[9rem] truncate">{user.name}</span>
        <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-60 bg-white border border-stone-200 shadow-xl rounded-sm z-50 py-1 fade-in">
          <div className="px-4 py-2.5 border-b border-stone-100">
            <div className="text-sm font-bold truncate">{user.name}</div>
            <div className="text-xs text-stone-500 truncate">{user.email}</div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-brand mt-0.5">{user.role}</div>
          </div>
          {isStaff(user) && <MenuItem icon={Plus} onClick={() => go('/admin/articles')}>Upload / Manage news</MenuItem>}
          {isStaff(user) && <MenuItem icon={Newspaper} onClick={() => go('/admin/epaper')}>Manage E-Paper</MenuItem>}
          {isStaff(user) && <MenuItem icon={ImageIcon} onClick={() => go('/admin/media')}>Upload photos & media</MenuItem>}
          {isStaff(user) && <MenuItem icon={LayoutDashboard} onClick={() => go('/admin')}>Admin dashboard</MenuItem>}
          <MenuItem icon={UserIcon} onClick={() => go('/profile')}>My profile</MenuItem>
          <MenuItem icon={Bookmark} onClick={() => go('/saved')}>Saved stories</MenuItem>
          <MenuItem icon={LogOut} onClick={() => { logout(); setOpen(false); showToast('Signed out'); if (location.pathname.startsWith('/admin') || ['/profile', '/saved'].includes(location.pathname)) navigate('/'); }}>Sign out</MenuItem>
        </div>
      )}
    </div>
  );
}

const MenuItem = ({ icon: Icon, children, onClick }) => (
  <button onClick={onClick} className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-stone-700 hover:bg-stone-50 text-left"><Icon className="w-4 h-4 text-stone-400" />{children}</button>
);

function SearchOverlay({ onClose }) {
  const [q, setQ] = useState('');
  const inputRef = useRef();
  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[80] bg-ink/70 backdrop-blur-sm fade-in" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white shadow-2xl">
        <Container className="py-6 sm:py-8">
          <form onSubmit={submit} role="search" className="flex items-center gap-3 border-b-2 border-ink pb-3">
            <Search className="w-6 h-6 text-brand shrink-0" />
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search stories, places, topics"
              className="flex-1 min-w-0 text-xl sm:text-3xl font-serif font-semibold outline-none placeholder:text-stone-300" aria-label="Search" />
            <button type="submit" className="bg-brand text-white text-sm font-bold px-4 py-2 rounded-sm hover:bg-brand-dark">Search</button>
            <button type="button" onClick={onClose} aria-label="Close search" className="p-2 text-stone-400 hover:text-ink"><X className="w-6 h-6" /></button>
          </form>
        </Container>
      </div>
    </div>
  );
}

export default function Header() {
  const { categories, language, showToast } = useSite();
  const { user, logout } = useAuth();
  const { setAuthModal } = useSite();
  const { path, search } = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [weather, setWeather] = useState({ city: 'BBSR', temp: '--' });
  const moreRef = useRef();
  useOutside(moreRef, () => setMoreOpen(false));
  const visible = useVisibleCount();

  // Location-based Live Weather (Open-Meteo + BigDataCloud Reverse Geocoding - Free, No API Key)
  useEffect(() => {
    const fetchWeatherByCoords = async (lat, lon, fallbackCity = '') => {
      try {
        const [wRes, geoRes] = await Promise.all([
          fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m`).then((r) => r.json()),
          fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`).then((r) => r.json()),
        ]);
        const cityName = geoRes.city || geoRes.locality || fallbackCity || 'Your City';
        const tempVal = `${Math.round(wRes?.current?.temperature_2m ?? 0)}°C`;
        setWeather({ city: cityName, temp: tempVal });
      } catch {
        setWeather({ city: fallbackCity || 'BBSR', temp: '--' });
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeatherByCoords(20.2961, 85.8245, 'BBSR')
      );
    } else {
      fetchWeatherByCoords(20.2961, 85.8245, 'BBSR');
    }
  }, []);

  useEffect(() => { setMobileOpen(false); setMoreOpen(false); }, [path, search]);
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const navCats = useMemo(() => categories.filter((c) => c.showInNav !== false), [categories]);
  const inline = navCats.slice(0, visible);
  const more = navCats.slice(visible);
  const activeSlug = matchPath('/category/:slug', path)?.slug;
  const activeCity = new URLSearchParams(search || '').get('city') || '';

  const activeCat = useMemo(() => categories.find((c) => c.slug === activeSlug), [categories, activeSlug]);
  const showCityBar = activeCat && Array.isArray(activeCat.cities) && activeCat.cities.length > 0;

  const today = useMemo(() => {
    const now = new Date();
    if (language === 'hi') {
      const days = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
      const months = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
      return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
    }
    return now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }, [language]);

  const navLink = (to, active, label) => (
    <Link key={to} to={to} aria-current={active ? 'page' : undefined}
      className={`relative px-3 xl:px-3.5 py-2.5 sm:py-3 text-sm sm:text-[0.95rem] font-medium whitespace-nowrap transition-colors ${active ? 'text-brand' : 'text-stone-700 hover:text-brand'}`}>
      {label}
      {active && <span className="absolute left-0 right-0 -bottom-px h-[3px] bg-brand" />}
    </Link>
  );

  return (
    <header>
      {/* Mobile / Compact Date & Temperature strip */}
      <div className="md:hidden bg-stone-50 border-b border-stone-200 px-3 py-1 flex items-center justify-between text-[11px] text-stone-600">
        <div className="flex items-center gap-2 whitespace-nowrap truncate">
          <span>{today}</span>
          <span className="text-stone-300">|</span>
          <span className="font-semibold text-stone-800">{weather.city} {weather.temp}</span>
        </div>
      </div>

      <div className="bg-white">
        <Container className="flex items-center justify-between gap-2 sm:gap-4 py-2 sm:py-3 lg:py-4">
          {/* Left Controls */}
          <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 shrink-0">
            <button onClick={() => setMobileOpen(true)} aria-label="Open menu" className="p-1.5 sm:p-2 -ml-1.5 text-ink hover:text-brand shrink-0">
              <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
            <button onClick={() => setSearchOpen(true)} aria-label="Search" className="p-1.5 sm:p-2 text-ink hover:text-brand shrink-0">
              <Search className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </button>
            <div className="hidden lg:flex items-center gap-2 text-xs text-stone-600 whitespace-nowrap">
              <span>{today}</span>
              <span className="text-stone-300">|</span>
              <span className="font-medium text-stone-700">
                {weather.city} {weather.temp}
              </span>
            </div>
            <div className="hidden sm:block shrink-0">
              <LanguageToggle />
            </div>
          </div>

          {/* Center Logo (never overlaps controls) */}
          <Link to="/" className="flex items-center justify-center select-none shrink-0 mx-auto px-1" aria-label="Objection News home">
            <img src="/logo.png" alt="Objection News" className="h-8 sm:h-12 lg:h-14 w-auto object-contain" />
          </Link>

          {/* Right Controls */}
          <div className="flex items-center justify-end gap-1 sm:gap-2 shrink-0">
            {isStaff(user) && (
              <Link
                to="/admin/articles"
                className="inline-flex items-center gap-1 bg-brand hover:bg-brand-dark text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2 sm:px-3 py-1.5 rounded-sm transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Upload</span>
                <span className="hidden xl:inline">News</span>
              </Link>
            )}
            <SocialLinks className="hidden xl:flex" />
            <span className="hidden sm:block w-px h-6 bg-stone-300 mx-0.5" aria-hidden="true" />
            {/* Chhota E-Paper button */}
            <Link
              to="/epaper"
              className="inline-flex items-center gap-1 border border-ink hover:bg-ink hover:text-white text-ink text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-sm transition-colors whitespace-nowrap"
            >
              <Newspaper className="w-3 h-3" />
              <span>{language === 'hi' ? 'ई-पेपर' : 'E-Paper'}</span>
            </Link>
            <UserMenu />
          </div>
        </Container>
      </div>

      {/* Horizontal scrollable category bar on Mobile/Tablet */}
      <nav aria-label="Mobile Sections" className="lg:hidden overflow-x-auto border-y border-stone-200 bg-white scrollbar-none">
        <div className="flex items-center px-2">
          {navLink('/', path === '/', language === 'hi' ? 'मुख्य पृष्ठ' : 'Home')}
          {navCats.map((c) => navLink(`/category/${c.slug}`, activeSlug === c.slug, language === 'hi' && c.nameHindi ? c.nameHindi : c.name))}
        </div>
      </nav>

      {/* Desktop Sections Bar */}
      <nav aria-label="Sections" className="hidden lg:block sticky top-0 z-40 bg-white border-b border-stone-300">
        <Container>
          <div className="flex items-center">
            {navLink('/', path === '/', language === 'hi' ? 'मुख्य पृष्ठ' : 'Home')}
            {inline.map((c) => navLink(`/category/${c.slug}`, activeSlug === c.slug, language === 'hi' && c.nameHindi ? c.nameHindi : c.name))}
            {more.length > 0 && (
              <div className="relative" ref={moreRef}>
                <button onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen} className="px-3 py-3 text-[0.95rem] font-medium text-stone-700 hover:text-brand flex items-center gap-1">
                  More <ChevronDown className="w-3.5 h-3.5" />
                </button>
                {moreOpen && (
                  <div className="absolute left-0 top-full bg-white border border-stone-200 shadow-xl rounded-sm min-w-[13rem] py-1 fade-in">
                    {more.map((c) => (
                      <Link key={c._id} to={`/category/${c.slug}`} className="block px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 hover:text-brand">
                        {language === 'hi' && c.nameHindi ? c.nameHindi : c.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </Container>
      </nav>

      {/* Single Combined LIVE Bar (Top: LIVE + Gold/Silver Rates | Bottom: Admin Live News) */}
      <LiveDeskTicker />

      {/* Horizontal Cities Sub-bar */}
      {showCityBar && (
        <div className="bg-stone-50 border-b border-stone-200">
          <Container>
            <div className="flex items-center gap-2 overflow-x-auto py-2 scrollbar-none">
              <Link
                to={`/category/${activeCat.slug}`}
                className={`px-3 py-1 text-xs font-bold uppercase tracking-wide whitespace-nowrap rounded-sm border transition-colors ${
                  !activeCity
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white text-stone-700 border-stone-300 hover:border-brand hover:text-brand'
                }`}
              >
                All {language === 'hi' && activeCat.nameHindi ? activeCat.nameHindi : activeCat.name}
              </Link>
              {activeCat.cities.map((city) => {
                const isSelected = activeCity.toLowerCase() === city.toLowerCase();
                return (
                  <Link
                    key={city}
                    to={`/category/${activeCat.slug}?city=${encodeURIComponent(city)}`}
                    className={`px-3 py-1 text-xs font-semibold whitespace-nowrap rounded-sm border transition-colors ${
                      isSelected
                        ? 'bg-brand text-white border-brand'
                        : 'bg-white text-stone-700 border-stone-200 hover:border-brand hover:text-brand'
                    }`}
                  >
                    {city}
                  </Link>
                );
              })}
            </div>
          </Container>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] fade-in">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-[85%] max-w-sm bg-white shadow-2xl flex flex-col" aria-label="Menu">
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200">
              <Link to="/" onClick={() => setMobileOpen(false)} aria-label="Objection News home" className="inline-flex items-center">
                <img src="/logo.png" alt="Objection News" className="h-9 w-auto" />
              </Link>
              <button onClick={() => setMobileOpen(false)} aria-label="Close menu" className="p-1"><X className="w-6 h-6" /></button>
            </div>
            <div className="flex-1 overflow-y-auto py-2">
              <Link to="/" className="block px-5 py-3 text-base font-bold border-b border-stone-100">{language === 'hi' ? 'मुख्य पृष्ठ' : 'Home'}</Link>
              <Link to="/epaper" className={`block px-5 py-3 text-base font-bold border-b border-stone-100 ${path === '/epaper' ? 'text-brand' : 'text-stone-800'}`}>{language === 'hi' ? 'ई-पेपर' : 'E-Paper'}</Link>
              {navCats.map((c) => (
                <div key={c._id} className="border-b border-stone-100">
                  <Link to={`/category/${c.slug}`} className={`block px-5 py-3 text-base font-semibold ${activeSlug === c.slug ? 'text-brand' : 'text-stone-800'}`}>
                    {language === 'hi' && c.nameHindi ? c.nameHindi : c.name}
                  </Link>
                  {activeSlug === c.slug && Array.isArray(c.cities) && c.cities.length > 0 && (
                    <div className="bg-stone-50/70 px-5 pb-2.5 flex flex-wrap gap-1.5">
                      {c.cities.map((city) => (
                        <Link
                          key={city}
                          to={`/category/${c.slug}?city=${encodeURIComponent(city)}`}
                          className="text-xs font-semibold text-stone-600 hover:text-brand bg-white border border-stone-200 px-2.5 py-1 rounded-sm"
                        >
                          {city}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="border-t border-stone-200 p-5 space-y-4 bg-stone-50">
              <div className="flex items-center justify-between"><LanguageToggle /><SocialLinks /></div>
              {user ? (
                <>
                  <div className="text-sm font-bold">{user.name} <span className="text-xs font-normal text-stone-500">({user.role})</span></div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/profile" className="text-center text-sm font-semibold border border-stone-300 rounded-sm py-2 bg-white">Profile</Link>
                    <Link to="/saved" className="text-center text-sm font-semibold border border-stone-300 rounded-sm py-2 bg-white">Saved</Link>
                    {isStaff(user) && (
                      <>
                        <Link to="/admin/articles" className="text-center text-sm font-bold bg-brand text-white rounded-sm py-2">+ Upload News</Link>
                        <Link to="/admin/epaper" className="text-center text-sm font-bold bg-stone-800 text-white rounded-sm py-2">+ E-Paper</Link>
                        <Link to="/admin" className="col-span-2 text-center text-sm font-bold bg-ink text-white rounded-sm py-2">Admin dashboard</Link>
                      </>
                    )}
                    <button onClick={() => { logout(); setMobileOpen(false); showToast('Signed out'); }} className="col-span-2 text-sm font-semibold text-rose-700 py-2">Sign out</button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => { setMobileOpen(false); setAuthModal('login'); }} className="text-sm font-bold border border-stone-300 rounded-sm py-2.5 bg-white">Sign in</button>
                  <button onClick={() => { setMobileOpen(false); setAuthModal('register'); }} className="text-sm font-bold bg-brand text-white rounded-sm py-2.5">Register</button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}

      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </header>
  );
}