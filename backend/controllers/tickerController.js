// backend/controllers/tickerController.js
let cachedTicker = null;
let lastFetched = 0;
const CACHE_TTL = 2 * 60 * 1000; // 2 minutes cache

// GET /api/ticker
export const getLiveTicker = async (req, res) => {
  try {
    const now = Date.now();
    if (cachedTicker && now - lastFetched < CACHE_TTL) {
      return res.json({ success: true, data: cachedTicker });
    }

    // 1. Live Weather (Ranchi, Patna, Bhubaneswar, New Delhi) - Free Open-Meteo API
    const cities = [
      { name: 'Ranchi', lat: 23.3441, lon: 85.3096 },
      { name: 'Patna', lat: 25.5941, lon: 85.1376 },
      { name: 'Bhubaneswar', lat: 20.2961, lon: 85.8245 },
      { name: 'New Delhi', lat: 28.6139, lon: 77.2090 },
    ];

    const weatherPromises = cities.map(async (c) => {
      try {
        const r = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${c.lat}&longitude=${c.lon}&current_weather=true`
        );
        const d = await r.json();
        return {
          city: c.name,
          temp: Math.round(d?.current_weather?.temperature ?? 26),
        };
      } catch {
        return { city: c.name, temp: '--' };
      }
    });

    // 2. Live Crypto + Gold (PAX Gold) in INR - Free CoinGecko API
    const cryptoPromise = (async () => {
      try {
        const r = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,pax-gold&vs_currencies=inr&include_24hr_change=true'
        );
        return await r.json();
      } catch {
        return {};
      }
    })();

    const [weather, prices] = await Promise.all([Promise.all(weatherPromises), cryptoPromise]);

    // 1 Troy Ounce = 31.1035 grams -> Convert PAX Gold (1 oz) to 10g 24K & 22K INR
    const ozInr = prices?.['pax-gold']?.inr || 242000;
    const gold24k10g = Math.round((ozInr / 31.1035) * 10);
    const gold22k10g = Math.round(gold24k10g * 0.916);
    const silver1kg = Math.round(gold24k10g * 1.16); // Approximate 1kg silver ratio fallback

    const payload = {
      weather,
      crypto: [
        {
          symbol: 'BTC',
          price: prices?.bitcoin?.inr || 8250000,
          change: Number((prices?.bitcoin?.inr_24h_change || 0).toFixed(2)),
        },
        {
          symbol: 'ETH',
          price: prices?.ethereum?.inr || 285000,
          change: Number((prices?.ethereum?.inr_24h_change || 0).toFixed(2)),
        },
        {
          symbol: 'SOL',
          price: prices?.solana?.inr || 16800,
          change: Number((prices?.solana?.inr_24h_change || 0).toFixed(2)),
        },
      ],
      commodities: {
        gold24k: gold24k10g,
        gold22k: gold22k10g,
        silver1kg,
      },
      updatedAt: new Date().toISOString(),
    };

    cachedTicker = payload;
    lastFetched = now;

    return res.json({ success: true, data: payload });
  } catch (err) {
    console.error('Ticker error:', err);
    return res.status(500).json({ success: false, message: 'Ticker unavailable' });
  }
};