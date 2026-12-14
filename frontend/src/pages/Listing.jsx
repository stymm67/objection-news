import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useSite } from '../context/SiteContext';
import { Container, Spinner, EmptyState } from '../components/ui';
import { StoryCard } from '../components/ArticleCards';
import { navigate } from '../lib/router';
import { errMsg } from '../lib/format';

const PAGE = 12;

// Shared by category pages (?category=) and search results (?search=).
export default function Listing({ title, params, empty }) {
  const { catLabel } = useSite();
  const key = JSON.stringify(params);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');

  const load = async (pg, append) => {
    try {
      pg > 1 ? setMore(true) : setLoading(true);
      const { data } = await api.get('/articles', { params: { ...params, limit: PAGE, page: pg } });
      setItems((cur) => (append ? [...cur, ...(data.data || [])] : data.data || []));
      setPage(pg); setPages(data.pages || 1); setTotal(data.total || 0); setError('');
    } catch (err) {
      setError(errMsg(err, 'Could not load stories'));
    } finally {
      setLoading(false); setMore(false);
    }
  };
  useEffect(() => { load(1, false); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Container className="py-8 lg:py-10">
      <div className="border-b-2 border-ink pb-4 mb-8">
        <h1 className="font-serif text-3xl sm:text-4xl xl:text-5xl font-bold tracking-tight">{title}</h1>
        {!loading && !error && <p className="text-sm text-stone-500 mt-1.5">{total} {total === 1 ? 'story' : 'stories'}</p>}
      </div>
      {loading ? <Spinner /> : error ? <EmptyState title="Stories are unavailable" text={error} /> : items.length === 0 ? (
        <EmptyState title={empty?.title || 'Nothing here yet'} text={empty?.text}>
          <button onClick={() => navigate('/')} className="bg-ink text-white text-sm font-bold px-4 py-2 rounded-sm hover:bg-brand">Back to front page</button>
        </EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 3xl:grid-cols-5 gap-x-6 gap-y-9">
            {items.map((a) => <StoryCard key={a._id} a={a} />)}
          </div>
          {page < pages && (
            <div className="text-center mt-10">
              <button disabled={more} onClick={() => load(page + 1, true)} className="border-2 border-ink px-6 py-2.5 text-sm font-bold rounded-sm hover:bg-ink hover:text-white disabled:opacity-50 transition-colors">
                {more ? 'Loading…' : 'Load more stories'}
              </button>
            </div>
          )}
        </>
      )}
    </Container>
  );
}
