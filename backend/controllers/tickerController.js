// backend/controllers/tickerController.js
let cachedTicker = null;
let lastFetched = 0;
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes cache (fresh throughout the day, safe for free API quotas)

// Optional: set these in Render Environment Variables to tune Indian market rates (duty + GST)
const GOLD_PREMIUM_PCT = Number(process.env.GOLD_PREMIUM_PCT ?? 0); // e.g., 9 for ~9% duty+GST adjustment on spot
const SILVER_PREMIUM_PCT = Number(process.env.SILVER_PREMIUM_PCT ?? 0);
const GOLDAPI_KEY = process.env.GOLDAPI_KEY || ''; // Optional free key from goldapi.io

const TROY_OZ_TO_GRAMS = 31.1035;

async function fetchFromGoldApi() {
  if (!GOLDAPI_KEY) return null;
  try {
    const headers = { 'x-access-token': GOLDAPI_KEY, 'Content-Type': 'application/json' };
    const [goldRes, silverRes] = await Promise.all([
      fetch('https://www.goldapi.io/api/XAU/INR', { headers }).then((r) => r.json()),
      fetch('https://www.goldapi.io/api/XAG/INR', { headers }).then((r) => r.json()),
    ]);

    if (!goldRes?.price_gram_24k || !silverRes?.price_gram_24k) return null;

    const gold24k10g = Math.round(goldRes.price_gram_24k * 10 * (1 + GOLD_PREMIUM_PCT / 100));
    const gold22k10g = Math.round(
      (goldRes.price_gram_22k || goldRes.price_gram_24k * (22 / 24)) *
        10 *
        (1 + GOLD_PREMIUM_PCT / 100)
    );
    const silver1kg = Math.round(silverRes.price_gram_24k * 1000 * (1 + SILVER_PREMIUM_PCT / 100));

    return {
      gold24k: gold24k10g,
      gold22k: gold22k10g,
      silver1kg,
      source: 'goldapi',
    };
  } catch (err) {
    console.error('GoldAPI fetch error:', err);
    return null;
  }
}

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

    // 2. Live Crypto + Spot Gold/Silver fallback via CoinGecko
    const cryptoPromise = (async () => {
      try {
        const r = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana,pax-gold,kinesis-silver&vs_currencies=inr&include_24hr_change=true'
        );
        return await r.json();
      } catch {
        return {};
      }
    })();

    const [weather, prices, goldApiData] = await Promise.all([
      Promise.all(weatherPromises),
      cryptoPromise,
      fetchFromGoldApi(),
    ]);

    // 3. Commodities: Prefer GoldAPI if key is set, otherwise CoinGecko PAX Gold + Kinesis Silver
    let commodities;
    if (goldApiData) {
      commodities = goldApiData;
    } else {
      const goldOzInr = prices?.['pax-gold']?.inr;
      const silverOzInr = prices?.['kinesis-silver']?.inr;

      const gold24k10g = goldOzInr
        ? Math.round((goldOzInr / TROY_OZ_TO_GRAMS) * 10 * (1 + GOLD_PREMIUM_PCT / 100))
        : null;
      const gold22k10g = gold24k10g ? Math.round(gold24k10g * (22 / 24)) : null;
      const silver1kg = silverOzInr
        ? Math.round((silverOzInr / TROY_OZ_TO_GRAMS) * 1000 * (1 + SILVER_PREMIUM_PCT / 100))
        : null;

      commodities = {
        gold24k: gold24k10g,
        gold22k: gold22k10g,
        silver1kg,
        source: 'coingecko-spot',
      };
    }

    const payload = {
      weather,
      crypto: [
        {
          symbol: 'BTC',
          price: prices?.bitcoin?.inr ?? null,
          change: Number((prices?.bitcoin?.inr_24h_change || 0).toFixed(2)),
        },
        {
          symbol: 'ETH',
          price: prices?.ethereum?.inr ?? null,
          change: Number((prices?.ethereum?.inr_24h_change || 0).toFixed(2)),
        },
        {
          symbol: 'SOL',
          price: prices?.solana?.inr ?? null,
          change: Number((prices?.solana?.inr_24h_change || 0).toFixed(2)),
        },
      ],
      commodities,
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