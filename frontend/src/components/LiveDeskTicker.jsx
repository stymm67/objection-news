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

  // 2. Fetch Admin Live News from /api/live (fallback: breaking articles)
  const fetchLiveNews = async () => {
    try {
      const { data } = await api.get("/live");
      const list = Array.isArray(data?.data)
        ? data.data
        : Array.isArray(data)
          ? data
          : [];

      if (list.length > 0) {
        setLiveItems(list);
        return;
      }
    } catch (err) {
      console.error("Live feed fetch error:", err);
    }

    // Fallback: if /api/live is empty, pull latest Breaking articles from /api/articles
    try {
      const { data } = await api.get("/articles", { params: { limit: 10 } });
      const articles = Array.isArray(data?.data) ? data.data : [];
      const breaking = articles.filter(
        (a) => a.isBreaking || a.breaking || a.is_breaking || a.isLive
      );
      setLiveItems(breaking.length > 0 ? breaking : articles.slice(0, 5));
    } catch (err) {
      console.error("Fallback breaking articles fetch error:", err);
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
  const liveTarget = current?.slug ? `/article/${current.slug}` : "/live";

  return (
    <div className="w-full bg-[#181B20] text-white border-y border-neutral-800 shadow-sm">
      {/* TOP BAR: Red LIVE badge + Status + Right side Gold/Silver rates */}
      <div className="w-full bg-[#2B3038] flex flex-wrap items-center justify-between gap-2 overflow-hidden">
        <div className="flex items-center gap-3 min-w-0">
          <div className="bg-[#D90404] px-3.5 sm:px-4 py-1.5 flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="text-xs sm:text-[13px] font-black tracking-wider uppercase">
              LIVE
            </span>
          </div>
          <span className="text-xs sm:text-[13px] text-neutral-300 font-medium truncate pr-2">
            {liveCategory ? `${liveCategory} Live` : "Breaking Updates"}
          </span>
        </div>

        {/* Right Side: Compact Gold & Silver Rates (reference jahan IND need 60 runs tha) */}
        <div className="flex items-center gap-3 sm:gap-4 px-3 py-1 text-[11px] sm:text-xs overflow-x-auto whitespace-nowrap">
          <span className="text-neutral-400">
            GOLD 24K{" "}
            <strong className="text-amber-400 font-bold ml-0.5">
              {rates.gold24k}
            </strong>
          </span>
          <span className="text-neutral-600">|</span>
          <span className="text-neutral-400">
            22K{" "}
            <strong className="text-amber-300 font-bold ml-0.5">
              {rates.gold22k}
            </strong>
          </span>
          <span className="text-neutral-600">|</span>
          <span className="text-neutral-400">
            SILVER 1KG{" "}
            <strong className="text-neutral-100 font-bold ml-0.5">
              {rates.silver1kg}
            </strong>
          </span>
        </div>
      </div>

      {/* BOTTOM BAR: Admin Live News Headline */}
      <div className="w-full bg-[#181B20] px-3 sm:px-4 py-2.5 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(liveTarget)}
          className="flex-1 min-w-0 text-left group flex items-center gap-2.5"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
          <p className="text-sm sm:text-[15px] font-semibold text-white group-hover:text-amber-300 transition-colors line-clamp-2 sm:line-clamp-1 leading-snug">
            {liveHeadline || "Latest breaking news & live updates on Objection News"}
          </p>
        </button>

        {liveItems.length > 1 && (
          <span className="hidden sm:inline-block text-[11px] text-neutral-400 shrink-0 font-mono">
            {liveIndex + 1}/{liveItems.length}
          </span>
        )}
      </div>
    </div>
  );
}