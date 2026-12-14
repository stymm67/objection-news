import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../api/client';

const SiteContext = createContext(null);

// Used only if the categories table is empty/unreachable, so navigation never disappears.
const FALLBACK_CATEGORIES = [
  ['Jharkhand', 'झारखंड'], ['Bihar', 'बिहार'], ['Markets & Economy', 'बाजार व अर्थव्यवस्था'], ['Companies', 'कंपनियां'],
  ['Politics', 'राजनीति'], ['Tech', 'टेक'], ['Education', 'शिक्षा'], ['Sports', 'खेल'], ['Opinion', 'विचार']
].map(([name, nameHindi], i) => ({
  _id: `fallback-${i}`, name, nameHindi, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), showInNav: true, position: i + 1
}));

export const SiteProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => localStorage.getItem('obj_lang') || 'en');
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [toast, setToast] = useState(null);
  const [authModal, setAuthModal] = useState(null); // null | 'login' | 'register'
  const timer = useRef();

  useEffect(() => {
    localStorage.setItem('obj_lang', language);
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
  }, [language]);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await api.get('/categories');
      if (data.data?.length) setCategories(data.data);
    } catch (e) { /* keep fallback */ }
  }, []);
  useEffect(() => { loadCategories(); }, [loadCategories]);

  const showToast = useCallback((message, tone = 'ok') => {
    setToast({ message, tone, id: Date.now() });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Picks the right language with a graceful fallback to the other one.
  const getText = useCallback((en, hi) => (language === 'hi' ? hi || en || '' : en || hi || ''), [language]);
  const catLabel = useCallback((name) => {
    const c = categories.find((x) => x.name === name);
    return language === 'hi' && c?.nameHindi ? c.nameHindi : name;
  }, [categories, language]);

  return (
    <SiteContext.Provider value={{ language, setLanguage, categories, reloadCategories: loadCategories, toast, showToast, getText, catLabel, authModal, setAuthModal }}>
      {children}
    </SiteContext.Provider>
  );
};

export const useSite = () => useContext(SiteContext);
