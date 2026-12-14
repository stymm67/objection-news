// backend/controllers/externalNewsController.js
let cache = {};
const TTL = 10 * 60 * 1000; // 10 minutes

const FEEDS = {
  National: 'https://news.google.com/rss?hl=en-IN&gl=IN&ceid=IN:en',
  Jharkhand: 'https://news.google.com/rss/search?q=Jharkhand+news&hl=en-IN&gl=IN&ceid=IN:en',
  Bihar: 'https://news.google.com/rss/search?q=Bihar+news&hl=en-IN&gl=IN&ceid=IN:en',
  Odisha: 'https://news.google.com/rss/search?q=Odisha+news&hl=en-IN&gl=IN&ceid=IN:en',
  'Markets & Economy': 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-IN&gl=IN&ceid=IN:en',
  Tech: 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-IN&gl=IN&ceid=IN:en',
  Sports: 'https://news.google.com/rss/headlines/section/topic/SPORTS?hl=en-IN&gl=IN&ceid=IN:en',
};

function parseRssItems(xml, category) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < 12) {
    const block = match[1];
    const title = (block.match(/<title><!\[CDATA\[(.*?)\]\]><\/title>/)?.[1] ||
      block.match(/<title>(.*?)<\/title>/)?.[1] || '')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    const link = block.match(/<link>(.*?)<\/link>/)?.[1] || '';
    const pubDate = block.match(/<pubDate>(.*?)<\/pubDate>/)?.[1] || new Date().toISOString();
    const source = block.match(/<source[^>]*>(.*?)<\/source>/)?.[1] || 'Wire Desk';

    if (title && link) {
      items.push({
        id: Buffer.from(link).toString('base64').slice(0, 24),
        title,
        link,
        source,
        category,
        published_at: pubDate,
      });
    }
  }
  return items;
}

// GET /api/external-news?category=National
export const getExternalNews = async (req, res) => {
  try {
    const category = req.query.category || 'National';
    const feedUrl = FEEDS[category] || FEEDS.National;
    const now = Date.now();

    if (cache[category] && now - cache[category].ts < TTL) {
      return res.json({ success: true, data: cache[category].items });
    }

    const response = await fetch(feedUrl);
    const xml = await response.text();
    const items = parseRssItems(xml, category);

    cache[category] = { ts: now, items };
    return res.json({ success: true, data: items });
  } catch (err) {
    console.error('External news fetch error:', err.message);
    return res.status(500).json({ success: false, data: [] });
  }
};