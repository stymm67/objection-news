import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, TrendingDown, Search, X, Share2, Bookmark, BookmarkCheck, 
  Clock, ArrowRight, Calendar, PlusCircle, Edit3, Trash2, CheckCircle2, 
  Copy, Sparkles, SlidersHorizontal, MapPin, ArrowLeft, Flame, Menu, 
  FileText, LogIn, LogOut, User as UserIcon, Loader2
} from 'lucide-react';
import api from './api/client';
import { AuthProvider, useAuth } from './context/AuthContext';

const MARKET_INDICES = [
  { name: 'BSE SENSEX', value: '81,942.30', change: '+324.60', percent: '+0.40%', isPositive: true },
  { name: 'NIFTY 50', value: '24,886.15', change: '+98.45', percent: '+0.40%', isPositive: true },
  { name: 'NIFTY BANK', value: '52,340.80', change: '-112.20', percent: '-0.21%', isPositive: false },
  { name: 'GOLD (10g)', value: '₹78,450', change: '+280.00', percent: '+0.36%', isPositive: true },
  { name: 'USD / INR', value: '₹84.42', change: '-0.04', percent: '-0.05%', isPositive: true },
  { name: 'EAST COAL IDX', value: '3,840.10', change: '+42.30', percent: '+1.11%', isPositive: true }
];

const TRENDING_TAGS = [
  '#JharkhandIndustryPolicy', '#BiharExpressways', '#RBIrates',
  '#RanchiSmartCity', '#CoalAuction2026', '#StartupsEast', '#AIinGovernance', '#PatnaMetro'
];

const NAV_CATEGORIES = [
  { id: 'all', en: 'Home', hi: 'मुख्य पृष्ठ' },
  { id: 'Jharkhand', en: 'Jharkhand', hi: 'झारखंड' },
  { id: 'Bihar', en: 'Bihar', hi: 'बिहार' },
  { id: 'Markets & Economy', en: 'Markets & Economy', hi: 'बाजार व अर्थव्यवस्था' },
  { id: 'Companies', en: 'Companies', hi: 'कंपनियां' },
  { id: 'Politics', en: 'Politics', hi: 'राजनीति' },
  { id: 'Tech', en: 'Technology', hi: 'टेक' },
  { id: 'Education', en: 'Education & Careers', hi: 'शिक्षा' },
  { id: 'Sports', en: 'Sports', hi: 'खेल' },
  { id: 'Opinion', en: 'Opinion & Mint Primer', hi: 'विचार' }
];

function MainContent() {
  const { user, login, logout } = useAuth();

  // Navigation & View States
  const [currentView, setCurrentView] = useState('home');
  const [selectedArticleId, setSelectedArticleId] = useState(null);
  const [language, setLanguage] = useState('en');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeTag, setActiveTag] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Auth Modal State
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');

  // Articles & Data from Real MongoDB API
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarks, setBookmarks] = useState([]);
  const [toastMessage, setToastMessage] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  // Reader Font Sizer
  const [readerFontSize, setReaderFontSize] = useState('normal');

  // Admin CMS & Metrics
  const [adminMetrics, setAdminMetrics] = useState(null);
  const [adminSearch, setAdminSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    _id: '',
    titleEnglish: '',
    titleHindi: '',
    summaryEnglish: '',
    summaryHindi: '',
    contentEnglish: '',
    contentHindi: '',
    category: 'Jharkhand',
    subRegion: 'Ranchi',
    state: 'Jharkhand',
    image: '',
    isFeatured: false,
    isBreaking: false,
    status: 'Published'
  });

  // Fetch real articles from backend API
  const fetchArticles = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/articles', {
        params: {
          category: selectedCategory !== 'all' ? selectedCategory : undefined,
          search: searchQuery.trim() !== '' ? searchQuery : undefined
        }
      });
      setArticles(data.data || []);
    } catch (err) {
      showToast('Error loading live stories from database');
    } finally {
      setLoading(false);
    }
  };

  // Fetch Admin Metrics if in Admin View
  const fetchAdminMetrics = async () => {
    try {
      const { data } = await api.get('/admin/metrics');
      setAdminMetrics(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, [selectedCategory, searchQuery]);

  useEffect(() => {
    if (currentView === 'admin' && user && ['Admin', 'Editor', 'Journalist'].includes(user.role)) {
      fetchAdminMetrics();
    }
  }, [currentView, user]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const currentDateFormatted = useMemo(() => {
    const now = new Date();
    if (language === 'hi') {
      const days = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
      const months = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
      return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()} | IST`;
    }
    return now.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }) + ' | 10:45 AM IST';
  }, [language]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    try {
      await login(authEmail, authPassword);
      setIsAuthModalOpen(false);
      showToast('Successfully logged in');
    } catch (err) {
      showToast(err.response?.data?.message || 'Login failed');
    }
  };

  const toggleBookmark = async (id, e) => {
    if (e) e.stopPropagation();
    if (!user) {
      setIsAuthModalOpen(true);
      showToast('Please login to bookmark stories');
      return;
    }
    try {
      const { data } = await api.post('/bookmarks/toggle', { articleId: id });
      if (data.bookmarked) {
        setBookmarks([...bookmarks, id]);
      } else {
        setBookmarks(bookmarks.filter(bId => bId !== id));
      }
      showToast(data.message);
    } catch (err) {
      showToast('Could not save bookmark');
    }
  };

  const handleSubscribeNewsletter = async () => {
    if (!newsletterEmail) return;
    try {
      const { data } = await api.post('/newsletter/subscribe', { email: newsletterEmail });
      showToast(data.message);
      setNewsletterEmail('');
    } catch (err) {
      showToast('Subscription failed');
    }
  };

  const leadStory = useMemo(() => {
    return articles.find(a => a.isFeatured) || articles[0] || null;
  }, [articles]);

  const quickDigestStories = useMemo(() => {
    if (!leadStory) return [];
    return articles.filter(a => a._id !== leadStory._id).slice(0, 4);
  }, [articles, leadStory]);

  const spotlightStories = useMemo(() => {
    if (!leadStory) return [];
    const usedIds = new Set([leadStory._id, ...quickDigestStories.map(a => a._id)]);
    return articles.filter(a => !usedIds.has(a._id)).slice(0, 3);
  }, [articles, leadStory, quickDigestStories]);

  const jharkhandStories = useMemo(() => {
    return articles.filter(a => a.state === 'Jharkhand').slice(0, 3);
  }, [articles]);

  const biharStories = useMemo(() => {
    return articles.filter(a => a.state === 'Bihar').slice(0, 3);
  }, [articles]);

  const trendingArticles = useMemo(() => {
    return [...articles].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);
  }, [articles]);

  const activeArticle = useMemo(() => {
    return articles.find(a => a._id === selectedArticleId) || null;
  }, [articles, selectedArticleId]);

  const openArticle = async (id) => {
    setSelectedArticleId(id);
    setCurrentView('article');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      await api.get(`/articles/${id}`);
    } catch (e) {}
  };

  const openHome = (cat = 'all') => {
    setSelectedCategory(cat);
    setActiveTag(null);
    setCurrentView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Real Database Save via API
  const handleSaveArticle = async (e) => {
    e.preventDefault();
    if (!formData.titleEnglish && !formData.titleHindi) {
      showToast('Please provide at least one title');
      return;
    }
    try {
      if (formData._id) {
        await api.put(`/articles/${formData._id}`, formData);
        showToast('Story updated in MongoDB Atlas');
      } else {
        await api.post('/articles', formData);
        showToast('Story published live to MongoDB Atlas');
      }
      setIsModalOpen(false);
      fetchArticles();
      if (currentView === 'admin') fetchAdminMetrics();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error saving story');
    }
  };

  const handleDeleteArticle = async (id) => {
    if (!window.confirm('Delete this article from the database permanently?')) return;
    try {
      await api.delete(`/articles/${id}`);
      showToast('Article deleted from database');
      fetchArticles();
      if (currentView === 'admin') fetchAdminMetrics();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to delete');
    }
  };

  const getText = (enText, hiText) => {
    if (language === 'hi') return hiText || enText || '';
    return enText || hiText || '';
  };

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#171717] font-sans antialiased flex flex-col selection:bg-[#f25c05] selection:text-white">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#171717] text-white px-4 py-2.5 rounded shadow-xl flex items-center space-x-2.5 text-xs font-medium border-l-4 border-[#f25c05]">
          <CheckCircle2 className="w-4 h-4 text-[#f25c05]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Auth Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xs p-6 w-full max-w-sm border border-stone-200 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200">
              <h3 className="text-sm font-black uppercase tracking-wider text-stone-900">
                Staff / Reader Login
              </h3>
              <button onClick={() => setIsAuthModalOpen(false)}><X className="w-4 h-4 text-stone-400" /></button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-4 pt-4">
              <div>
                <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="editor@objectionnews.in"
                  className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-stone-600 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-[#f25c05] hover:bg-[#e05300] text-white text-xs font-bold py-2 rounded transition-colors"
              >
                Sign In to Objection
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 1. MINT-STYLE TOP MARKET TICKER STRIP */}
      <div className="bg-[#111111] text-[#d6d6d6] text-[11px] font-medium border-b border-stone-800 overflow-x-auto scrollbar-none py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center space-x-1 shrink-0">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping mr-1"></span>
            <span className="text-stone-400 font-bold uppercase tracking-wider text-[10px]">MARKETS</span>
          </div>
          <div className="flex items-center space-x-6 overflow-x-auto scrollbar-none whitespace-nowrap">
            {MARKET_INDICES.map((idx, i) => (
              <div key={i} className="flex items-center space-x-1.5 shrink-0 text-xs font-mono">
                <span className="font-sans font-semibold text-stone-300 text-[11px]">{idx.name}</span>
                <span className="text-white font-bold">{idx.value}</span>
                <span className={`flex items-center text-[10px] font-bold ${idx.isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {idx.isPositive ? <TrendingUp className="w-3 h-3 mr-0.5 inline" /> : <TrendingDown className="w-3 h-3 mr-0.5 inline" />}
                  {idx.change} ({idx.percent})
                </span>
              </div>
            ))}
          </div>
          <div className="hidden lg:flex items-center space-x-2 text-[10px] text-stone-400 shrink-0">
            <span>Market Data: Delayed 15 min</span>
          </div>
        </div>
      </div>

      {/* 2. SUPER HEADER: DATE, EDITION, LANGUAGE & LOGIN / CMS */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between text-xs text-stone-600">
          <div className="flex items-center space-x-3">
            <span className="font-medium text-stone-500 flex items-center gap-1">
              <Calendar className="w-3 h-3 text-[#f25c05]" />
              {currentDateFormatted}
            </span>
            <span className="hidden sm:inline text-stone-300">|</span>
            <span className="hidden sm:flex items-center gap-1 text-stone-600 font-semibold">
              <MapPin className="w-3 h-3 text-[#f25c05]" />
              Jharkhand & Bihar Edition
            </span>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center bg-stone-100 p-0.5 rounded border border-stone-200 text-xs font-bold">
              <button
                onClick={() => setLanguage('en')}
                className={`px-2 py-0.5 rounded transition-all ${
                  language === 'en' ? 'bg-white text-[#171717] shadow-xs' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLanguage('hi')}
                className={`px-2 py-0.5 rounded transition-all ${
                  language === 'hi' ? 'bg-[#f25c05] text-white shadow-xs' : 'text-stone-500 hover:text-stone-900'
                }`}
              >
                हिंदी
              </button>
            </div>

            {user ? (
              <div className="flex items-center space-x-2">
                <span className="text-[11px] font-bold text-stone-700 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                  {user.name} ({user.role})
                </span>
                {['Admin', 'Editor', 'Journalist'].includes(user.role) && (
                  <button
                    onClick={() => setCurrentView(currentView === 'admin' ? 'home' : 'admin')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-[#171717] text-white hover:bg-stone-800"
                  >
                    <SlidersHorizontal className="w-3 h-3 text-[#f25c05]" />
                    <span>{currentView === 'admin' ? 'Exit Desk' : 'CMS Desk'}</span>
                  </button>
                )}
                <button onClick={logout} className="p-1 text-stone-500 hover:text-rose-600" title="Logout">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthModalOpen(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold bg-stone-100 text-stone-700 hover:bg-stone-200"
              >
                <LogIn className="w-3.5 h-3.5 text-[#f25c05]" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. MASTHEAD */}
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex items-center justify-between">
          <div className="hidden md:flex flex-col text-left">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#f25c05]">
              FAST • OBJECTIVE • ANALYTICAL
            </span>
            <span className="text-xs text-stone-500 font-medium">India's Uncompromising Journal</span>
          </div>

          <div onClick={() => openHome('all')} className="cursor-pointer group flex flex-col items-center select-none">
            <div className="flex items-center gap-1.5">
              <span className="bg-[#f25c05] text-white font-black text-2xl sm:text-3xl px-2 py-0.5 rounded-xs tracking-tight">O</span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-[#171717] uppercase">
                OBJECTION<span className="text-[#f25c05]">.</span>
              </h1>
            </div>
            <span className="text-[10px] tracking-[0.25em] text-stone-400 uppercase font-bold mt-0.5">
              FINANCIAL & STATE JOURNAL
            </span>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded border border-stone-200 text-xs text-stone-600 hover:border-[#f25c05] hover:text-[#f25c05] transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline font-medium">Search</span>
            </button>
            <button
              onClick={() => showToast('e-Paper Edition available for Subscribers')}
              className="px-3 py-1.5 rounded bg-[#171717] hover:bg-stone-800 text-white text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-xs"
            >
              <FileText className="w-3 h-3 text-[#f25c05]" />
              <span>e-Paper</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. NAVIGATION BAR */}
      <nav className="bg-white border-b-2 border-stone-900 sticky top-0 z-40 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="hidden lg:flex items-center space-x-1 overflow-x-auto py-1.5 scrollbar-none">
            {NAV_CATEGORIES.map(cat => {
              const isActive = selectedCategory === cat.id && currentView === 'home';
              return (
                <button
                  key={cat.id}
                  onClick={() => openHome(cat.id)}
                  className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wide rounded-xs whitespace-nowrap transition-colors ${
                    isActive ? 'text-[#f25c05] border-b-2 border-[#f25c05]' : 'text-stone-700 hover:text-[#f25c05]'
                  }`}
                >
                  {language === 'hi' ? cat.hi : cat.en}
                </button>
              );
            })}
          </div>

          <div className="lg:hidden flex items-center justify-between w-full py-2">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-1 rounded text-stone-800 flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 text-[#f25c05]" /> : <Menu className="w-5 h-5" />}
              <span>Sections</span>
            </button>
            <span className="text-xs font-bold text-[#f25c05] uppercase">
              {selectedCategory === 'all' ? 'All Sections' : selectedCategory}
            </span>
          </div>
        </div>
      </nav>

      {/* 5. TRENDING TOPICS */}
      <div className="bg-[#fcfcfc] border-b border-stone-200 py-1.5 px-4 overflow-x-auto scrollbar-none text-xs">
        <div className="max-w-7xl mx-auto flex items-center space-x-2">
          <span className="font-bold text-stone-400 uppercase text-[10px] tracking-wider shrink-0 flex items-center gap-1">
            <Flame className="w-3 h-3 text-[#f25c05]" />
            Trending:
          </span>
          <div className="flex items-center space-x-2">
            {TRENDING_TAGS.map(tag => (
              <button
                key={tag}
                onClick={() => {
                  setActiveTag(tag);
                  showToast(`Filtered by ${tag}`);
                }}
                className="text-stone-600 hover:text-[#f25c05] font-semibold text-xs whitespace-nowrap px-1.5 py-0.5 rounded transition-colors"
              >
                {tag}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN VIEW CONTENT */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {loading ? (
          <div className="flex items-center justify-center py-24 space-x-2 text-stone-500 text-sm font-semibold">
            <Loader2 className="w-5 h-5 animate-spin text-[#f25c05]" />
            <span>Connecting to MongoDB Atlas...</span>
          </div>
        ) : (
          <>
            {/* HOME VIEW */}
            {currentView === 'home' && (
              <div className="space-y-10">
                {leadStory && (
                  <section className="border-b border-stone-200 pb-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                      {/* Left: Lead */}
                      <div onClick={() => openArticle(leadStory._id)} className="lg:col-span-7 group cursor-pointer flex flex-col justify-between">
                        <div>
                          <div className="relative aspect-16/10 rounded overflow-hidden bg-stone-100 mb-4">
                            <img src={leadStory.image} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-102" />
                            <span className="absolute top-3 left-3 bg-[#f25c05] text-white text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs shadow-xs">
                              {leadStory.category}
                            </span>
                            {leadStory.subRegion && (
                              <span className="absolute top-3 right-3 bg-black/75 backdrop-blur-xs text-white text-[11px] font-semibold px-2 py-0.5 rounded-xs">
                                {leadStory.subRegion}
                              </span>
                            )}
                          </div>
                          <div className="space-y-2.5">
                            <div className="flex items-center space-x-3 text-xs text-stone-500 font-medium">
                              <span className="text-[#f25c05] font-bold uppercase tracking-wide">Big Story</span>
                              <span>•</span>
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-stone-400" />{leadStory.readTime}</span>
                              <span>•</span>
                              <span>{leadStory.authorName || leadStory.author}</span>
                            </div>
                            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#171717] group-hover:text-[#f25c05] transition-colors leading-tight tracking-tight">
                              {getText(leadStory.titleEnglish, leadStory.titleHindi)}
                            </h2>
                            <p className="text-stone-600 text-sm sm:text-base leading-relaxed line-clamp-3">
                              {getText(leadStory.summaryEnglish, leadStory.summaryHindi)}
                            </p>
                          </div>
                        </div>
                        <div className="pt-4 flex items-center justify-between border-t border-stone-100 mt-4">
                          <span className="text-xs font-bold text-[#f25c05] flex items-center gap-1 group-hover:translate-x-1 transition-transform uppercase tracking-wider">
                            Read Analysis <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                          <button onClick={(e) => toggleBookmark(leadStory._id, e)} className="p-1 text-stone-400 hover:text-[#f25c05]">
                            {bookmarks.includes(leadStory._id) ? <BookmarkCheck className="w-4 h-4 text-[#f25c05]" /> : <Bookmark className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* Right: 2-Min Digest */}
                      <div className="lg:col-span-5 flex flex-col justify-between border-t lg:border-t-0 lg:border-l lg:border-stone-200 lg:pl-8 pt-6 lg:pt-0">
                        <div>
                          <div className="flex items-center justify-between border-b-2 border-stone-900 pb-2 mb-4">
                            <div className="flex items-center space-x-2">
                              <span className="w-2 h-2 rounded-full bg-[#f25c05] animate-ping"></span>
                              <h3 className="font-black text-sm uppercase tracking-wider text-[#171717]">LATEST STORIES • 2-MIN DIGEST</h3>
                            </div>
                            <span className="text-[10px] text-stone-400 font-bold uppercase">Live Wire</span>
                          </div>
                          <div className="divide-y divide-stone-100 space-y-3">
                            {quickDigestStories.map(story => (
                              <div key={story._id} onClick={() => openArticle(story._id)} className="pt-3 first:pt-0 group cursor-pointer">
                                <div className="flex items-center space-x-2 text-[10px] text-stone-400 font-bold mb-1">
                                  <span className="text-[#f25c05] uppercase">{story.category}</span>
                                  <span>•</span>
                                  <span>{story.readTime}</span>
                                </div>
                                <h4 className="text-sm font-bold text-stone-900 group-hover:text-[#f25c05] leading-snug line-clamp-2">
                                  {getText(story.titleEnglish, story.titleHindi)}
                                </h4>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Newsletter Box */}
                        <div className="mt-6 bg-stone-50 border border-stone-200 p-4 rounded-xs">
                          <div className="text-[10px] font-black uppercase tracking-wider text-[#f25c05] mb-1">MINT EASTERN BRIEF</div>
                          <h4 className="text-xs font-bold text-stone-900 mb-1">Get the morning state and economic intelligence newsletter</h4>
                          <p className="text-[11px] text-stone-500 mb-3">Delivered straight to your inbox at 7:00 AM IST. Free to read.</p>
                          <div className="flex gap-2">
                            <input
                              type="email"
                              value={newsletterEmail}
                              onChange={(e) => setNewsletterEmail(e.target.value)}
                              placeholder="name@company.com"
                              className="flex-1 text-xs border border-stone-300 rounded px-2.5 py-1.5 focus:outline-none focus:border-[#f25c05]"
                            />
                            <button
                              onClick={handleSubscribeNewsletter}
                              className="bg-[#171717] hover:bg-[#f25c05] text-white text-xs font-bold px-3 py-1.5 rounded transition-colors shrink-0"
                            >
                              Join
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* Spotlight 3-Grid */}
                <section className="border-b border-stone-200 pb-8">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-black uppercase tracking-wider text-stone-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[#f25c05]" />
                      <span>Objection Spotlight & Deep Dives</span>
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {spotlightStories.map(story => (
                      <div
                        key={story._id}
                        onClick={() => openArticle(story._id)}
                        className="border border-stone-200 rounded-xs overflow-hidden group cursor-pointer hover:border-[#f25c05] transition-colors flex flex-col justify-between bg-white"
                      >
                        <div>
                          <div className="aspect-16/9 overflow-hidden bg-stone-100">
                            <img src={story.image} alt="" className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-300" />
                          </div>
                          <div className="p-4 space-y-2">
                            <div className="flex items-center justify-between text-[10px] text-stone-400 font-bold uppercase">
                              <span className="text-[#f25c05]">{story.category}</span>
                              <span>{story.readTime}</span>
                            </div>
                            <h4 className="text-base font-bold text-stone-900 group-hover:text-[#f25c05] line-clamp-2 leading-snug">
                              {getText(story.titleEnglish, story.titleHindi)}
                            </h4>
                            <p className="text-xs text-stone-500 line-clamp-2">
                              {getText(story.summaryEnglish, story.summaryHindi)}
                            </p>
                          </div>
                        </div>
                        <div className="px-4 pb-3 pt-1 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400">
                          <span>{story.authorName || story.author}</span>
                          <span>{new Date(story.publishedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                {/* State Desks & Trending */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-8 space-y-8">
                    {/* Jharkhand */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b-2 border-stone-900 pb-2">
                        <div className="flex items-center space-x-2">
                          <span className="w-2.5 h-2.5 bg-[#f25c05]"></span>
                          <h3 className="font-black text-base uppercase tracking-wider text-stone-900">
                            {language === 'hi' ? 'झारखंड समाचार एवं आर्थिकी' : 'Jharkhand Economy & Governance'}
                          </h3>
                        </div>
                        <button onClick={() => openHome('Jharkhand')} className="text-xs font-bold text-[#f25c05] hover:underline">
                          View All →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {jharkhandStories.map(item => (
                          <div key={item._id} onClick={() => openArticle(item._id)} className="group cursor-pointer space-y-2 bg-stone-50 p-3 rounded-xs border border-stone-200 hover:border-[#f25c05] transition-colors">
                            <img src={item.image} alt="" className="w-full h-28 object-cover rounded-xs" />
                            <span className="text-[10px] font-bold uppercase text-[#f25c05]">{item.subRegion}</span>
                            <h4 className="text-xs font-bold text-stone-900 group-hover:text-[#f25c05] line-clamp-2 leading-snug">
                              {getText(item.titleEnglish, item.titleHindi)}
                            </h4>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bihar */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b-2 border-stone-900 pb-2">
                        <div className="flex items-center space-x-2">
                          <span className="w-2.5 h-2.5 bg-[#f25c05]"></span>
                          <h3 className="font-black text-base uppercase tracking-wider text-stone-900">
                            {language === 'hi' ? 'बिहार इन्फ्रास्ट्रक्चर व नीतियां' : 'Bihar Infrastructure & Markets'}
                          </h3>
                        </div>
                        <button onClick={() => openHome('Bihar')} className="text-xs font-bold text-[#f25c05] hover:underline">
                          View All →
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {biharStories.map(item => (
                          <div key={item._id} onClick={() => openArticle(item._id)} className="group cursor-pointer space-y-2 bg-stone-50 p-3 rounded-xs border border-stone-200 hover:border-[#f25c05] transition-colors">
                            <img src={item.image} alt="" className="w-full h-28 object-cover rounded-xs" />
                            <span className="text-[10px] font-bold uppercase text-[#f25c05]">{item.subRegion}</span>
                            <h4 className="text-xs font-bold text-stone-900 group-hover:text-[#f25c05] line-clamp-2 leading-snug">
                              {getText(item.titleEnglish, item.titleHindi)}
                            </h4>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Sidebar Most Read */}
                  <div className="lg:col-span-4 space-y-6">
                    <div className="border border-stone-200 rounded-xs p-5 bg-white">
                      <div className="flex items-center justify-between border-b border-stone-200 pb-2 mb-4">
                        <h3 className="font-black text-xs uppercase tracking-wider text-stone-900 flex items-center gap-1">
                          <TrendingUp className="w-4 h-4 text-[#f25c05]" />
                          <span>Most Read on Objection</span>
                        </h3>
                        <span className="text-[10px] font-bold text-stone-400">24H RANK</span>
                      </div>
                      <div className="space-y-4">
                        {trendingArticles.map((tItem, idx) => (
                          <div key={tItem._id} onClick={() => openArticle(tItem._id)} className="flex items-start space-x-3 cursor-pointer group">
                            <span className="text-2xl font-black text-stone-300 group-hover:text-[#f25c05] transition-colors leading-none w-6">
                              {idx + 1}
                            </span>
                            <div className="flex-1">
                              <span className="text-[10px] font-bold text-[#f25c05] uppercase">{tItem.category}</span>
                              <h4 className="text-xs font-bold text-stone-900 group-hover:text-[#f25c05] line-clamp-2">
                                {getText(tItem.titleEnglish, tItem.titleHindi)}
                              </h4>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ARTICLE DETAIL VIEW */}
            {currentView === 'article' && activeArticle && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center justify-between border-b border-stone-200 pb-3 text-xs text-stone-500">
                  <button onClick={() => openHome('all')} className="flex items-center gap-1.5 text-stone-800 hover:text-[#f25c05] font-bold transition-colors">
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Headlines</span>
                  </button>
                  <div className="flex items-center space-x-2">
                    <span className="text-stone-400">Font:</span>
                    <div className="flex items-center space-x-1 bg-stone-100 p-0.5 rounded border border-stone-200">
                      <button onClick={() => setReaderFontSize('normal')} className={`px-1.5 py-0.5 text-xs font-medium rounded ${readerFontSize === 'normal' ? 'bg-white shadow-xs font-bold text-[#f25c05]' : 'text-stone-600'}`}>A</button>
                      <button onClick={() => setReaderFontSize('large')} className={`px-1.5 py-0.5 text-sm font-medium rounded ${readerFontSize === 'large' ? 'bg-white shadow-xs font-bold text-[#f25c05]' : 'text-stone-600'}`}>A+</button>
                      <button onClick={() => setReaderFontSize('xlarge')} className={`px-1.5 py-0.5 text-base font-medium rounded ${readerFontSize === 'xlarge' ? 'bg-white shadow-xs font-bold text-[#f25c05]' : 'text-stone-600'}`}>A++</button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <span className="bg-[#f25c05] text-white text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs">
                      {activeArticle.category}
                    </span>
                    <span className="text-xs text-stone-500 font-medium">{activeArticle.subRegion} • {activeArticle.state}</span>
                    <span className="text-stone-300">•</span>
                    <span className="text-xs text-stone-400">{activeArticle.readTime}</span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-[#171717] leading-tight tracking-tight">
                    {getText(activeArticle.titleEnglish, activeArticle.titleHindi)}
                  </h1>

                  <p className="text-base sm:text-lg text-stone-600 font-medium leading-relaxed">
                    {getText(activeArticle.summaryEnglish, activeArticle.summaryHindi)}
                  </p>

                  <div className="flex flex-wrap items-center justify-between border-y border-stone-200 py-3 gap-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-stone-900 text-white flex items-center justify-center font-bold text-xs">
                        {(activeArticle.authorName || 'E').charAt(0)}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-stone-900">{activeArticle.authorName || 'Editorial Bureau'}</div>
                        <div className="text-[11px] text-stone-500">
                          {activeArticle.authorRole} • Published: {new Date(activeArticle.publishedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => {
                          if (navigator.clipboard) {
                            navigator.clipboard.writeText(window.location.href);
                            showToast('Article link copied to clipboard');
                          }
                        }}
                        className="p-1.5 rounded border border-stone-200 hover:border-[#f25c05] text-stone-600 hover:text-[#f25c05] transition-colors"
                        title="Copy Link"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          const shareUrl = encodeURIComponent(window.location.href);
                          const title = encodeURIComponent(getText(activeArticle.titleEnglish, activeArticle.titleHindi));
                          window.open(`https://api.whatsapp.com/send?text=${title}%20${shareUrl}`, '_blank');
                        }}
                        className="px-3 py-1.5 rounded bg-[#25D366] hover:bg-[#20ba59] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </button>
                      <button onClick={() => toggleBookmark(activeArticle._id)} className="p-1.5 rounded border border-stone-200 hover:border-[#f25c05] text-stone-600 hover:text-[#f25c05] transition-colors">
                        {bookmarks.includes(activeArticle._id) ? <BookmarkCheck className="w-4 h-4 text-[#f25c05]" /> : <Bookmark className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                <figure className="space-y-1.5">
                  <div className="rounded-xs overflow-hidden bg-stone-100 aspect-16/9">
                    <img src={activeArticle.image} alt="" className="w-full h-full object-cover" />
                  </div>
                  <figcaption className="text-xs text-stone-500 text-center">
                    {activeArticle.imageCaption || 'Photo: Objection News Archives'}
                  </figcaption>
                </figure>

                <div className="bg-[#fcfaf7] border-l-4 border-[#f25c05] border-y border-r border-stone-200 p-5 rounded-xs space-y-2">
                  <div className="flex items-center space-x-1.5 text-xs font-black uppercase tracking-wider text-[#f25c05]">
                    <Sparkles className="w-4 h-4" />
                    <span>Objection Primer • Key Takeaways</span>
                  </div>
                  <ul className="text-xs sm:text-sm text-stone-700 space-y-2 list-disc list-inside leading-relaxed font-medium">
                    {activeArticle.primerPoints && activeArticle.primerPoints.length > 0 ? (
                      activeArticle.primerPoints.map((p, i) => <li key={i}>{p}</li>)
                    ) : (
                      <li>{getText(activeArticle.summaryEnglish, activeArticle.summaryHindi)}</li>
                    )}
                  </ul>
                </div>

                <article className={`prose prose-stone max-w-none text-stone-900 leading-relaxed whitespace-pre-line ${
                  readerFontSize === 'large' ? 'text-lg sm:text-xl' : readerFontSize === 'xlarge' ? 'text-xl sm:text-2xl' : 'text-base sm:text-lg'
                }`}>
                  {getText(activeArticle.contentEnglish, activeArticle.contentHindi)}
                </article>
              </div>
            )}

            {/* EDITORIAL ADMIN DESK VIEW */}
            {currentView === 'admin' && (
              <div className="space-y-6">
                <div className="bg-[#171717] text-white p-6 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#f25c05]">NEWSROOM MANAGEMENT SYSTEM</span>
                    <h2 className="text-xl sm:text-2xl font-black text-white mt-0.5">Editorial CMS Desk • Connected to MongoDB Atlas</h2>
                    <p className="text-xs text-stone-400 mt-1">Live Database CRUD Operations, Role Enforcement, and Cloudinary Media Pipeline.</p>
                  </div>
                  <button
                    onClick={() => {
                      setFormData({
                        _id: '',
                        titleEnglish: '',
                        titleHindi: '',
                        summaryEnglish: '',
                        summaryHindi: '',
                        contentEnglish: '',
                        contentHindi: '',
                        category: 'Jharkhand',
                        subRegion: 'Ranchi',
                        state: 'Jharkhand',
                        image: '',
                        isFeatured: false,
                        isBreaking: false,
                        status: 'Published'
                      });
                      setIsModalOpen(true);
                    }}
                    className="bg-[#f25c05] hover:bg-[#e05300] text-white text-xs font-bold px-4 py-2.5 rounded-xs flex items-center gap-2 shadow-xs transition-colors shrink-0"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>+ Create New Story</span>
                  </button>
                </div>

                {/* Real-time DB Metrics */}
                {adminMetrics && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="border border-stone-200 p-4 rounded-xs bg-white">
                      <div className="text-xs text-stone-500 font-bold uppercase">Published Stories</div>
                      <div className="text-2xl font-black text-stone-900 mt-1">{adminMetrics.totalPublished}</div>
                      <div className="text-[11px] text-emerald-600 font-semibold mt-0.5">Live on MongoDB</div>
                    </div>
                    <div className="border border-stone-200 p-4 rounded-xs bg-white">
                      <div className="text-xs text-stone-500 font-bold uppercase">Breaking Alerts</div>
                      <div className="text-2xl font-black text-[#f25c05] mt-1">{adminMetrics.breakingCount}</div>
                      <div className="text-[11px] text-stone-400 font-medium mt-0.5">Broadcasting live</div>
                    </div>
                    <div className="border border-stone-200 p-4 rounded-xs bg-white">
                      <div className="text-xs text-stone-500 font-bold uppercase">Pending Review</div>
                      <div className="text-2xl font-black text-amber-600 mt-1">{adminMetrics.totalPending}</div>
                      <div className="text-[11px] text-stone-400 font-medium mt-0.5">Awaiting Editor Signoff</div>
                    </div>
                    <div className="border border-stone-200 p-4 rounded-xs bg-white">
                      <div className="text-xs text-stone-500 font-bold uppercase">Total Readership</div>
                      <div className="text-2xl font-black text-stone-900 mt-1">{adminMetrics.totalViews.toLocaleString()}</div>
                      <div className="text-[11px] text-stone-400 font-medium mt-0.5">Atomic View Increments</div>
                    </div>
                  </div>
                )}

                {/* Table */}
                <div className="bg-white border border-stone-200 rounded-xs overflow-hidden">
                  <div className="p-4 border-b border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="font-black text-sm uppercase tracking-wider text-stone-900">Live Database Article Records</h3>
                    <input
                      type="text"
                      placeholder="Filter database..."
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      className="px-3 py-1.5 text-xs border border-stone-300 rounded w-full sm:w-64 focus:outline-none focus:border-[#f25c05]"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs text-stone-700">
                      <thead className="bg-stone-50 border-b border-stone-200 text-stone-400 font-bold uppercase text-[10px] tracking-wider">
                        <tr>
                          <th className="py-2.5 px-4">Thumb</th>
                          <th className="py-2.5 px-4">Headline</th>
                          <th className="py-2.5 px-4">Desk</th>
                          <th className="py-2.5 px-4">State</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4">Flags</th>
                          <th className="py-2.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {articles
                          .filter(a => !adminSearch || a.titleEnglish?.toLowerCase().includes(adminSearch.toLowerCase()))
                          .map(item => (
                            <tr key={item._id} className="hover:bg-stone-50 transition-colors">
                              <td className="py-2.5 px-4">
                                <img src={item.image} alt="" className="w-10 h-7 object-cover rounded bg-stone-100" />
                              </td>
                              <td className="py-2.5 px-4 max-w-xs sm:max-w-md">
                                <div className="font-bold text-stone-900 line-clamp-1">{item.titleEnglish}</div>
                                <div className="text-[11px] text-stone-400 line-clamp-1">{item.titleHindi}</div>
                              </td>
                              <td className="py-2.5 px-4 font-bold text-stone-800">{item.category}</td>
                              <td className="py-2.5 px-4">{item.state}</td>
                              <td className="py-2.5 px-4">
                                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  item.status === 'Published' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}>
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 space-x-1">
                                {item.isBreaking && <span className="bg-rose-50 text-rose-800 px-1.5 py-0.5 rounded text-[10px] font-bold">Breaking</span>}
                                {item.isFeatured && <span className="bg-amber-50 text-amber-800 px-1.5 py-0.5 rounded text-[10px] font-bold">Hero</span>}
                              </td>
                              <td className="py-2.5 px-4 text-right space-x-2">
                                <button
                                  onClick={() => {
                                    setFormData({ ...item });
                                    setIsModalOpen(true);
                                  }}
                                  className="p-1 text-stone-500 hover:text-[#f25c05]"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                {['Admin', 'Editor'].includes(user?.role) && (
                                  <button onClick={() => handleDeleteArticle(item._id)} className="p-1 text-stone-400 hover:text-rose-600">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Create/Edit Modal with Dual-Language Fields */}
                {isModalOpen && (
                  <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
                    <div className="bg-white rounded-xs border border-stone-200 shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
                      <div className="p-4 border-b border-stone-200 flex items-center justify-between sticky top-0 bg-white z-10">
                        <h3 className="font-bold text-base text-stone-900">
                          {formData._id ? 'Edit Story (MongoDB Atlas)' : 'Create New Story (MongoDB Atlas)'}
                        </h3>
                        <button onClick={() => setIsModalOpen(false)}><X className="w-5 h-5 text-stone-400" /></button>
                      </div>
                      <form onSubmit={handleSaveArticle} className="p-6 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">English Title *</label>
                            <input
                              type="text"
                              required
                              value={formData.titleEnglish}
                              onChange={(e) => setFormData({ ...formData, titleEnglish: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">हिंदी शीर्षक (Hindi Title)</label>
                            <input
                              type="text"
                              value={formData.titleHindi}
                              onChange={(e) => setFormData({ ...formData, titleHindi: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">English Summary</label>
                            <textarea
                              rows={2}
                              value={formData.summaryEnglish}
                              onChange={(e) => setFormData({ ...formData, summaryEnglish: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">हिंदी सारांश</label>
                            <textarea
                              rows={2}
                              value={formData.summaryHindi}
                              onChange={(e) => setFormData({ ...formData, summaryHindi: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">English Content</label>
                            <textarea
                              rows={5}
                              value={formData.contentEnglish}
                              onChange={(e) => setFormData({ ...formData, contentEnglish: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">हिंदी पूर्ण विवरण</label>
                            <textarea
                              rows={5}
                              value={formData.contentHindi}
                              onChange={(e) => setFormData({ ...formData, contentHindi: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 focus:outline-none focus:border-[#f25c05]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">Category</label>
                            <select
                              value={formData.category}
                              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2"
                            >
                              {NAV_CATEGORIES.filter(c => c.id !== 'all').map(c => (
                                <option key={c.id} value={c.id}>{c.en}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">State</label>
                            <select
                              value={formData.state}
                              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2"
                            >
                              <option value="Jharkhand">Jharkhand</option>
                              <option value="Bihar">Bihar</option>
                              <option value="National">National</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">City Hub</label>
                            <input
                              type="text"
                              value={formData.subRegion}
                              onChange={(e) => setFormData({ ...formData, subRegion: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold uppercase text-stone-700 mb-1">Status</label>
                            <select
                              value={formData.status}
                              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                              className="w-full text-xs border border-stone-300 rounded p-2 font-bold"
                            >
                              <option value="Published">Published</option>
                              <option value="Draft">Draft</option>
                              <option value="Pending">Pending Review</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold uppercase text-stone-700 mb-1">Featured Image URL</label>
                          <input
                            type="text"
                            value={formData.image}
                            onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                            className="w-full text-xs border border-stone-300 rounded p-2"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-stone-200">
                          <label className="flex items-center space-x-2 text-xs font-bold text-stone-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.isBreaking}
                              onChange={(e) => setFormData({ ...formData, isBreaking: e.target.checked })}
                              className="rounded text-[#f25c05] focus:ring-[#f25c05] h-4 w-4"
                            />
                            <span>Mark as Breaking Alert</span>
                          </label>
                          <label className="flex items-center space-x-2 text-xs font-bold text-stone-800 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={formData.isFeatured}
                              onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                              className="rounded text-[#f25c05] focus:ring-[#f25c05] h-4 w-4"
                            />
                            <span>Place as Mint Hero Lead</span>
                          </label>
                        </div>

                        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-stone-200">
                          <button
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            className="px-4 py-2 border border-stone-300 text-stone-700 rounded text-xs font-bold hover:bg-stone-100"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-6 py-2 bg-[#f25c05] hover:bg-[#e05300] text-white rounded text-xs font-bold shadow-xs"
                          >
                            Commit to Database
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* 6. FOOTER */}
      <footer className="bg-[#111111] text-[#a3a3a3] text-xs border-t-2 border-[#f25c05] mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center space-x-2">
                <span className="bg-[#f25c05] text-white font-black text-xl px-1.5 py-0.2 rounded-xs">O</span>
                <span className="text-xl font-black text-white tracking-tight uppercase">OBJECTION<span className="text-[#f25c05]">.</span></span>
              </div>
              <p className="text-stone-400 text-xs leading-relaxed max-w-sm">
                Objection News is India's premium digital financial and regional daily. Delivering fast, analytical, and uncompromising reporting on Jharkhand, Bihar, macroeconomic trends, and corporate governance.
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-white font-bold uppercase tracking-wider text-xs border-b border-stone-800 pb-1">News Desks</h4>
              <ul className="space-y-1 text-stone-400">
                <li className="hover:text-white cursor-pointer" onClick={() => openHome('Jharkhand')}>Jharkhand Bureau</li>
                <li className="hover:text-white cursor-pointer" onClick={() => openHome('Bihar')}>Bihar Economy</li>
                <li className="hover:text-white cursor-pointer" onClick={() => openHome('Markets & Economy')}>Macro & Policy</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-white font-bold uppercase tracking-wider text-xs border-b border-stone-800 pb-1">Compliance & Rules</h4>
              <ul className="space-y-1 text-stone-400">
                <li>Editorial Code of Conduct</li>
                <li>Fact-Checking Methodology</li>
                <li>IT Rules 2021 Compliant</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="text-white font-bold uppercase tracking-wider text-xs border-b border-stone-800 pb-1">Reader Services</h4>
              <ul className="space-y-1 text-stone-400">
                <li className="hover:text-white cursor-pointer">Mint Eastern e-Paper</li>
                <li className="hover:text-white cursor-pointer">Privacy Policy</li>
                <li className="hover:text-white cursor-pointer" onClick={() => {
                  if (!user) setIsAuthModalOpen(true);
                  else setCurrentView('admin');
                }}>Staff Editorial Desk</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-stone-800 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-500 gap-3">
            <p>© {new Date().getFullYear()} Objection News Network. Connected to MongoDB Atlas & Cloudinary.</p>
            <p className="text-stone-600 font-mono">Designed with Livemint Architectural Aesthetic & Financial Clarity</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainContent />
    </AuthProvider>
  );
}