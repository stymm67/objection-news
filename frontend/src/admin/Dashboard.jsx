import React, { useEffect, useState } from 'react';
import { FilePlus2, Eye, Newspaper, FileClock, FileEdit, Radio, Users, FolderTree } from 'lucide-react';
import api from '../api/client';
import { Link } from '../lib/router';
import { Card, PageHeader, StatusPill, Btn, Notice } from './ui';
import { Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { errMsg, timeAgo, isSuper } from '../lib/format';

const Tile = ({ icon: Icon, label, value, tone = 'text-ink', to }) => {
  const body = (
    <div className="bg-white border border-stone-200 rounded-sm p-4 flex items-start justify-between h-full hover:border-ink transition-colors">
      <div>
        <div className="text-sm font-semibold text-stone-500">{label}</div>
        <div className={`font-serif text-3xl font-bold mt-1 tabular-nums ${tone}`}>{value ?? '—'}</div>
      </div>
      <Icon className="w-5 h-5 text-stone-300" />
    </div>
  );
  return to ? <Link to={to} className="block">{body}</Link> : body;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [m, setM] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/admin/metrics').then(({ data }) => setM(data.data)).catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <Notice>{error}</Notice>;
  if (!m) return <Spinner label="Loading dashboard…" />;

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Good to see you, ${user.name}. Here is where the newsroom stands.`}
        actions={<Link to="/admin/articles/new"><Btn><FilePlus2 className="w-4 h-4" />New article</Btn></Link>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Tile icon={Newspaper} label="Total articles" value={m.totalArticles} to="/admin/articles" />
        <Tile icon={Eye} label="Published" value={m.totalPublished} tone="text-emerald-700" to="/admin/articles?status=Published" />
        <Tile icon={FileEdit} label="Drafts" value={m.totalDrafts} to="/admin/articles?status=Draft" />
        <Tile icon={FileClock} label="Awaiting review" value={m.totalPending} tone="text-amber-700" to="/admin/articles?status=Pending" />
        <Tile icon={Radio} label="Breaking now" value={m.breakingCount} tone="text-brand" />
        <Tile icon={Eye} label="Total reads" value={Number(m.totalViews).toLocaleString('en-IN')} />
        {isSuper(user) && <Tile icon={FolderTree} label="Categories" value={m.categoryCount} to="/admin/categories" />}
        {isSuper(user) && <Tile icon={Users} label="Registered users" value={m.readerCount} />}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 mt-6">
        <Card title="Recent activity" className="xl:col-span-3" pad={false}>
          {m.recentActivity.length === 0 ? (
            <p className="p-5 text-sm text-stone-500">No activity yet. Create or edit an article and it will be logged here.</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {m.recentActivity.map((a) => (
                <li key={a.id} className="px-5 py-3 flex items-start justify-between gap-4 text-sm">
                  <p className="min-w-0"><span className="font-bold">{a.actor}</span> {a.action} {a.entityType} <span className="font-semibold text-stone-800">“{a.entityName}”</span></p>
                  <span className="text-xs text-stone-400 whitespace-nowrap">{timeAgo(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Top stories" className="xl:col-span-2" pad={false}
          action={<Link to="/admin/articles" className="text-sm font-semibold text-brand">All articles</Link>}>
          {m.topArticles.length === 0 ? <p className="p-5 text-sm text-stone-500">Published stories will rank here by reads.</p> : (
            <ol className="divide-y divide-stone-100">
              {m.topArticles.map((a, i) => (
                <li key={a._id} className="px-5 py-3 flex items-center gap-3">
                  <span className="font-serif text-xl font-bold text-stone-300 w-5">{i + 1}</span>
                  <Link to={`/admin/articles/${a._id}/edit`} className="flex-1 min-w-0 text-sm font-semibold hover:text-brand line-clamp-2">{a.titleEnglish || a.titleHindi}</Link>
                  <span className="text-xs text-stone-500 tabular-nums whitespace-nowrap">{a.views.toLocaleString('en-IN')} reads</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
}
