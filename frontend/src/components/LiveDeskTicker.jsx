// frontend/src/components/LiveDeskTicker.jsx
import { useEffect, useState } from "react";
import api from "../api/client";
import { navigate } from "../lib/router";

export default function LiveDeskTicker() {
  const [rates, setRates] = useState({
    gold24k: "--",
    gold22k: "--",
    silver1kg: "--",
  });
  const [liveItems, setLiveItems] = useState([]);
  const [liveIndex, setLiveIndex] = useState(0);

  const formatINR = (num) =>
    num ? `₹${Math.round(num).toLocaleString("en-IN")}` : "--";

  // 1. Fetch Gold & Silver rates from backend /api/ticker
  const fetchTicker = async () => {
    try {
      const { data } = await api.get("/ticker");
      const c = data?.data?.commodities;
      if (c) {
        setRates({
          gold24k: formatINR(c.gold24k),
          gold22k: formatINR(c.gold22k),
          silver1kg: formatINR(c.silver1kg),
        });
      }
    } catch (err) {
      console.error("Ticker rates fetch error:", err);
    }
  };

  // 2. Fetch BOTH Live items + Breaking stories
  const fetchLiveNews = async () => {
    const combined = [];

    try {
      const { data } = await api.get("/live");
      const d = data?.data ?? data;

      if (Array.isArray(d)) {
        combined.push(...d);
      } else if (d && typeof d === "object") {
        if (Array.isArray(d.liveItems)) combined.push(...d.liveItems);
        if (Array.isArray(d.live)) combined.push(...d.live);
        if (Array.isArray(d.breaking)) combined.push(...d.breaking);
        if (Array.isArray(d.breakingStories)) combined.push(...d.breakingStories);
        if (Array.isArray(d.items)) combined.push(...d.items);
      }
    } catch (err) {
      console.error("Live feed fetch error:", err);
    }

    // Fallback/Supplement: also pull published Breaking articles from /api/articles
    try {
      const { data } = await api.get("/articles", { params: { limit: 15 } });
      const articles = Array.isArray(data?.data) ? data.data : [];
      const breaking = articles.filter(
        (a) => a.isBreaking || a.breaking || a.is_breaking || a.isLive
      );
      combined.push(...breaking);
    } catch (err) {
      console.error("Breaking articles fetch error:", err);
    }

    // Deduplicate by _id / id / slug / title
    const seen = new Set();
    const unique = [];
    for (const item of combined) {
      if (!item) continue;
      const headline =
        item.titleHindi ||
        item.titleEnglish ||
        item.title ||
        item.headline ||
        item.message ||
        item.text ||
        "";
      if (!headline.trim()) continue;
      const key = item._id || item.id || item.slug || headline.trim();
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
    }

    if (unique.length > 0) {
      setLiveItems(unique);
    }
  };

  useEffect(() => {
    fetchTicker();
    fetchLiveNews();

    const rateTimer = setInterval(fetchTicker, 5 * 60 * 1000);
    const liveTimer = setInterval(fetchLiveNews, 60 * 1000);
    return () => {
      clearInterval(rateTimer);
      clearInterval(liveTimer);
    };
  }, []);

  useEffect(() => {
    if (liveItems.length <= 1) return;
    const rotate = setInterval(() => {
      setLiveIndex((i) => (i + 1) % liveItems.length);
    }, 5000);
    return () => clearInterval(rotate);
  }, [liveItems.length]);

  const current = liveItems[liveIndex];
  const liveHeadline =
    current?.titleHindi ||
    current?.titleEnglish ||
    current?.title ||
    current?.headline ||
    current?.message ||
    current?.text ||
    "";
  const liveCategory = current?.category || current?.subRegion || "";
  const isLiveType = Boolean(current?.isLive || current?.type === "live");
  const liveTarget = current?.slug ? `/article/${current.slug}` : "/live";

  return (
    <div className="w-full bg-[#181B20] text-white border-y border-neutral-800 shadow-sm">
      <div className="w-full max-w-[1140px] mx-auto px-4 sm:px-6">
        {/* TOP BAR: Compact LIVE badge + Status + Smaller Gold/Silver rates */}
        <div className="w-full bg-[#2B3038] flex flex-wrap items-center justify-between gap-2 overflow-hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-[#D90404] px-3 py-1 flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              <span className="text-[11px] font-black tracking-wider uppercase">
                LIVE
              </span>
            </div>
            <span className="text-[11px] text-neutral-300 font-medium truncate pr-2">
              {liveCategory ? `${liveCategory} · Breaking` : "Live & Breaking"}
            </span>
          </div>

          {/* Right Side: Extra-compact Gold & Silver Rates */}
          <div className="flex items-center gap-2 px-3 py-0.5 text-[10px] overflow-x-auto whitespace-nowrap">
            <span className="text-neutral-400">
              24K <strong className="text-amber-400 font-semibold">{rates.gold24k}</strong>
            </span>
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-400">
              22K <strong className="text-amber-300 font-semibold">{rates.gold22k}</strong>
            </span>
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-400">
              AG <strong className="text-neutral-200 font-semibold">{rates.silver1kg}</strong>
            </span>
          </div>
        </div>

        {/* BOTTOM BAR: Both Live & Breaking Headlines */}
        <div className="w-full bg-[#181B20] py-2 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(liveTarget)}
            className="flex-1 min-w-0 text-left group flex items-center gap-2"
          >
            <span
              className={`px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-[2px] shrink-0 ${
                isLiveType ? "bg-red-600 text-white" : "bg-amber-500 text-black"
              }`}
            >
              {isLiveType ? "LIVE" : "BREAKING"}
            </span>
            <p className="text-sm sm:text-[15px] font-semibold text-white group-hover:text-amber-300 transition-colors line-clamp-2 sm:line-clamp-1 leading-snug">
              {liveHeadline || "Latest breaking news & live updates on Objection News"}
            </p>
          </button>

          {liveItems.length > 1 && (
            <span className="hidden sm:inline-block text-[10px] text-neutral-400 shrink-0 font-mono">
              {liveIndex + 1}/{liveItems.length}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}