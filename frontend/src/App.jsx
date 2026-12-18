// frontend/src/App.jsx
import React, { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import { SiteProvider, useSite } from './context/SiteContext';
import { useLocation, useQuery, matchPath, Link } from './lib/router';
import Header from './components/Header';
import Footer from './components/Footer';
import AuthModal from './components/AuthModal';
import { Toast, Container, EmptyState } from './components/ui';
import Home from './pages/Home';
import Listing from './pages/Listing';
import Article from './pages/Article';
import EPaper from './pages/EPaper';
import { Saved, Profile } from './pages/Account';
import ResetPassword from './pages/ResetPassword';
import AdminApp from './admin/AdminApp';
import Terms from './pages/Terms';
import Contact from './pages/Contact';
import PrivacyPolicy from './pages/PrivacyPolicy';

const NotFound = () => (
  <Container className="py-16">
    <EmptyState title="Page not found" text="The page you are looking for does not exist.">
      <Link to="/" className="bg-ink text-white text-sm font-bold px-4 py-2 rounded-sm hover:bg-brand inline-block">Back to front page</Link>
    </EmptyState>
  </Container>
);

function CategoryPage({ slug, search }) {
  const { categories, catLabel } = useSite();
  const city = useQuery(search).get('city') || '';
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return categories.length ? <NotFound /> : null;

  const title = city ? `${city} — ${catLabel(cat.name)}` : catLabel(cat.name);
  const params = city ? { category: cat.name, subRegion: city } : { category: cat.name };

  return (
    <Listing
      title={title}
      params={params}
      empty={{
        title: `No stories in ${city || cat.name} yet`,
        text: 'Check back soon.',
      }}
    />
  );
}

function PublicSite({ path, search }) {
  let page;
  let m;
  if (path === '/') page = <Home />;
  else if (path === '/epaper') page = <EPaper />;
  else if ((m = matchPath('/category/:slug', path))) page = <CategoryPage slug={m.slug} search={search} />;
  else if ((m = matchPath('/article/:slug', path))) page = <Article slug={m.slug} />;
  else if (path === '/search') {
    const q = useQuery(search).get('q') || '';
    page = <Listing title={`Search: ${q}`} params={{ search: q }} empty={{ title: 'No stories found', text: 'Try different keywords.' }} />;
  } else if (path === '/saved') page = <Saved />;
  else if (path === '/profile') page = <Profile />;
  else if (path === '/reset-password') page = <ResetPassword />;
  else if (path === '/terms') page = <Terms />;
  else if (path === '/contact') page = <Contact />;
  else if (path === '/privacy-policy') page = <PrivacyPolicy />;
  else page = <NotFound />;

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1">{page}</main>
      <Footer />
    </div>
  );
}

function Routes() {
  const { path, search } = useLocation();
  useEffect(() => {
    if (!path.startsWith('/article/')) {
      document.title = path.startsWith('/admin') ? 'Newsroom desk — Objection News' : 'Objection News';
    }
  }, [path]);
  return (
    <>
      {path === '/admin' || path.startsWith('/admin/') ? <AdminApp /> : <PublicSite path={path} search={search} />}
      <AuthModal />
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SiteProvider>
        <Routes />
      </SiteProvider>
    </AuthProvider>
  );
}