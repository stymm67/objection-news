import React, { useState } from 'react';
import { LayoutDashboard, Newspaper, FolderTree, Radio, Image as ImageIcon, LogOut, Menu, X, ExternalLink, Loader2, Users as UsersIcon, FileText } from 'lucide-react';
import { Link, navigate, useLocation, matchPath } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import { isStaff, isSuper, roleLabel, errMsg } from '../lib/format';
import { Btn, inputCls, Label, Notice } from './ui';
import Dashboard from './Dashboard';
import Articles from './Articles';
import ArticleForm from './ArticleForm';
import Categories from './Categories';
import Live from './Live';
import Media from './Media';
import Users from './Users';
import EPapers from './EPapers';

function AdminLogin() {
  const { login, logout, user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(''); setBusy(true);
    try {
      const u = await login(email, password);
      if (!isStaff(u)) { logout(); setError('This account does not have dashboard access. Normal user accounts can only read news on the main site.'); }
    } catch (err) { setError(errMsg(err, 'Could not sign in')); }
    finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-ink flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-sm p-7 shadow-2xl">
        <img src="/logo.png" alt="Objection News" className="h-12 w-auto" />
        <h1 className="font-serif text-xl font-bold mt-4">Newsroom desk</h1>
        <p className="text-sm text-stone-500 mt-1">Sign in with your staff account to manage stories, categories and live news.</p>
        {user && !isStaff(user) && <div className="mt-4"><Notice>You are signed in as a normal user. Sign in with an Admin or Super Admin account to continue.</Notice></div>}
        <form onSubmit={submit} className="space-y-4 mt-5">
          <div><Label htmlFor="ae">Email</Label><input id="ae" type="email" required autoComplete="username" className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div><Label htmlFor="ap">Password</Label><input id="ap" type="password" required autoComplete="current-password" className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} /></div>
          {error && <Notice>{error}</Notice>}
          <Btn busy={busy} className="w-full">Sign in to dashboard</Btn>
        </form>
        <Link to="/" className="block text-center text-sm font-semibold text-stone-500 hover:text-brand mt-5">Back to the news site</Link>
      </div>
    </div>
  );
}

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/articles', label: 'Articles', icon: Newspaper },
  { to: '/admin/epaper', label: 'E-Paper', icon: FileText },
  { to: '/admin/categories', label: 'Categories & Cities', icon: FolderTree },
  { to: '/admin/live', label: 'Live and breaking', icon: Radio, superOnly: true },
  { to: '/admin/media', label: 'Media', icon: ImageIcon },
  { to: '/admin/users', label: 'Users and roles', icon: UsersIcon, superOnly: true }
];

export default function AdminApp() {
  const { user, loading, logout } = useAuth();
  const { showToast } = useSite();
  const { path } = useLocation();
  const [open, setOpen] = useState(false);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-brand" /></div>;
  if (!user || !isStaff(user)) return <AdminLogin />;

  const items = NAV.filter((n) => !n.superOnly || isSuper(user));
  const sub = path.replace(/^\/admin/, '') || '/';
  const edit = matchPath('/articles/:id/edit', sub);

  let page;
  if (sub === '/') page = <Dashboard />;
  else if (sub === '/articles') page = <Articles />;
  else if (sub === '/articles/new') page = <ArticleForm key="new" />;
  else if (edit) page = <ArticleForm key={edit.id} id={edit.id} />;
  else if (sub === '/epaper') page = <EPapers />;
  else if (sub === '/categories') page = <Categories />;
  else if (sub === '/live' && isSuper(user)) page = <Live />;
  else if (sub === '/media') page = <Media />;
  else if (sub === '/users' && isSuper(user)) page = <Users />;
  else page = <div className="py-20 text-center"><h1 className="font-serif text-2xl font-bold">Page not found</h1><Link to="/admin" className="text-brand font-semibold">Back to dashboard</Link></div>;

  const isActive = (n) => (n.exact ? path === n.to : path.startsWith(n.to));

  const sidebar = (
    <nav aria-label="Admin" className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-white/10">
        <Link to="/admin" className="inline-block bg-white px-2.5 py-1.5"><img src="/logo.png" alt="Objection News" className="h-8 w-auto" /></Link>
        <p className="text-xs text-stone-400 mt-1">Newsroom desk</p>
      </div>
      <ul className="flex-1 py-3">
        {items.map((n) => (
          <li key={n.to}>
            <Link to={n.to} onClick={() => setOpen(false)} aria-current={isActive(n) ? 'page' : undefined}
              className={`flex items-center gap-3 px-5 py-2.5 text-sm font-semibold border-l-4 ${isActive(n) ? 'border-brand bg-white/10 text-white' : 'border-transparent text-stone-300 hover:bg-white/5 hover:text-white'}`}>
              <n.icon className="w-4 h-4" />{n.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="p-4 border-t border-white/10 space-y-2">
        <Link to="/" className="flex items-center gap-2 text-sm text-stone-300 hover:text-white"><ExternalLink className="w-4 h-4" />View site</Link>
        <div className="text-xs text-stone-400 truncate">{user.name} · {roleLabel(user.role)}</div>
        <button onClick={() => { logout(); showToast('Signed out'); navigate('/'); }} className="flex items-center gap-2 text-sm text-stone-300 hover:text-white"><LogOut className="w-4 h-4" />Sign out</button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-stone-100 lg:flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-ink sticky top-0 h-screen">{sidebar}</aside>
      <div className="lg:hidden sticky top-0 z-40 bg-ink text-white flex items-center justify-between px-4 py-3">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu"><Menu className="w-6 h-6" /></button>
        <span className="bg-white px-2 py-1"><img src="/logo.png" alt="Objection News" className="h-6 w-auto" /></span>
        <span className="w-6" />
      </div>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden fade-in">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-72 bg-ink"><button onClick={() => setOpen(false)} aria-label="Close admin menu" className="absolute top-4 right-4 text-white"><X className="w-5 h-5" /></button>{sidebar}</aside>
        </div>
      )}
      <main className="flex-1 min-w-0 p-4 sm:p-6 xl:p-8 2xl:p-10">{page}</main>
    </div>
  );
}