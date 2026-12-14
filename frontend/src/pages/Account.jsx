
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSite } from '../context/SiteContext';
import api from '../api/client';

export function Saved() {
  const { user } = useAuth();
  const { language } = useSite();

  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    const loadSaved = async () => {
      try {
        const { data } = await api.get('/bookmarks');

        if (active) {
          setArticles(data.data || []);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.message ||
            'Unable to load your saved stories.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    if (user) loadSaved();
    else setLoading(false);

    return () => {
      active = false;
    };
  }, [user]);

  const removeSaved = async (articleId) => {
    try {
      await api.post('/bookmarks/toggle', { articleId });

      setArticles((previous) =>
        previous.filter((article) => article._id !== articleId)
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to remove this story.'
      );
    }
  };

  const getTitle = (article) =>
    language === 'hi'
      ? article.titleHindi || article.titleEnglish
      : article.titleEnglish || article.titleHindi;

  const getSummary = (article) =>
    language === 'hi'
      ? article.summaryHindi || article.summaryEnglish
      : article.summaryEnglish || article.summaryHindi;

  if (!user) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-bold text-ink">
          Your Reading List
        </h1>
        <p className="mt-3 text-stone-600">
          Please sign in to view your saved stories.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 border-b border-stone-200 pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-brand">
          Your Library
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-ink">
          Saved Stories
        </h1>
        <p className="mt-2 text-sm text-stone-500">
          Your personally saved news articles.
        </p>
      </div>

      {loading && (
        <p className="py-10 text-center text-stone-500">
          Loading saved stories...
        </p>
      )}

      {error && (
        <p className="mb-5 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {!loading && articles.length === 0 && !error && (
        <div className="py-16 text-center">
          <h2 className="font-serif text-xl font-bold text-ink">
            No saved stories yet
          </h2>
          <p className="mt-2 text-sm text-stone-500">
            Save interesting articles and they will appear here.
          </p>
          <a
            href="/"
            className="mt-5 inline-block bg-ink px-5 py-3 text-sm font-bold text-white hover:bg-brand"
          >
            Explore Latest News
          </a>
        </div>
      )}

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((article) => (
          <article
            key={article._id}
            className="overflow-hidden border border-stone-200 bg-white"
          >
            <a href={`/article/${article.slug}`}>
              <img
                src={article.image}
                alt={getTitle(article)}
                className="h-48 w-full object-cover"
                loading="lazy"
              />
            </a>

            <div className="p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-brand">
                {article.category}
              </p>

              <a href={`/article/${article.slug}`}>
                <h2 className="mt-2 font-serif text-lg font-bold text-ink hover:text-brand">
                  {getTitle(article)}
                </h2>
              </a>

              <p className="mt-2 line-clamp-3 text-sm text-stone-600">
                {getSummary(article)}
              </p>

              <button
                type="button"
                onClick={() => removeSaved(article._id)}
                className="mt-4 text-sm font-semibold text-red-600 hover:underline"
              >
                Remove from saved
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function Profile() {
  const { user } = useAuth();
  const { showToast } = useSite();

  const [form, setForm] = useState({
    name: '',
    bio: '',
    city: '',
    avatar: ''
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        bio: user.bio || '',
        city: user.city || '',
        avatar: user.avatar || ''
      });
    }
  }, [user]);

  const handleChange = (event) => {
    setForm((previous) => ({
      ...previous,
      [event.target.name]: event.target.value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      await api.put('/auth/me', form);
      showToast('Profile updated successfully');
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Unable to update profile.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-serif text-3xl font-bold text-ink">
          My Profile
        </h1>
        <p className="mt-3 text-stone-600">
          Please sign in to access your profile.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-8 border-b border-stone-200 pb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-brand">
          Account Settings
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold text-ink">
          My Profile
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 border border-stone-200 bg-white p-6"
      >
        <div>
          <label className="mb-2 block text-sm font-semibold text-stone-700">
            Full Name
          </label>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            minLength={2}
            className="w-full border border-stone-300 px-3 py-3 text-sm outline-none focus:border-brand"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-stone-700">
            Email Address
          </label>
          <input
            value={user.email || ''}
            disabled
            className="w-full border border-stone-200 bg-stone-100 px-3 py-3 text-sm text-stone-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-stone-700">
            City
          </label>
          <input
            name="city"
            value={form.city}
            onChange={handleChange}
            className="w-full border border-stone-300 px-3 py-3 text-sm outline-none focus:border-brand"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-stone-700">
            About Me
          </label>
          <textarea
            name="bio"
            value={form.bio}
            onChange={handleChange}
            rows={4}
            maxLength={500}
            className="w-full border border-stone-300 px-3 py-3 text-sm outline-none focus:border-brand"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-stone-700">
            Profile Image URL
          </label>
          <input
            name="avatar"
            type="url"
            value={form.avatar}
            onChange={handleChange}
            placeholder="https://example.com/profile.jpg"
            className="w-full border border-stone-300 px-3 py-3 text-sm outline-none focus:border-brand"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="bg-ink px-6 py-3 text-sm font-bold text-white hover:bg-brand disabled:opacity-50"
        >
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </section>
  );
}
