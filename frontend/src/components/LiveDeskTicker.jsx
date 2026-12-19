import { useEffect, useState } from "react";
import api from "../api/client";
import { navigate } from "../lib/router";

export default function LiveDeskTicker() {
  const [ticker, setTicker] = useState({
    gold24k: "--",
    gold22k: "--",
    silver1kg: "--",
  });
  const [liveItems, setLiveItems] = useState([]);
  const [liveIndex, setLiveIndex] = useState(0);

  const formatINR = (num) =>
    num ? `₹${Math.round(num).toLocaleString("en-IN")}` : "--";

  const fetchTicker = async () => {
    try {
      const { data } = await api.get("/ticker");
      const c = data?.data?.commodities;
      if (c) {
        setTicker({
          gold24k: formatINR(c.gold24k),
          gold22k: formatINR(c.gold22k),
          silver1kg: formatINR(c.silver1kg),
        });
      }
    } catch (err) {
      console.error("Ticker fetch error:", err);
    }
  };

  useEffect(() => {
    fetchTicker();
    const interval = setInterval(fetchTicker, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let alive = true;
    api
      .get("/live")
      .then(({ data }) => {
        if (!alive) return;
        const list = Array.isArray(data?.data) ? data.data : [];
        if (list.length > 0) setLiveItems(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (liveItems.length <= 1) return;
    const timer = setInterval(() => {
      setLiveIndex((i) => (i + 1) % liveItems.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [liveItems.length]);

  const current = liveItems[liveIndex];
  const liveText =
    current?.titleHindi ||
    current?.titleEnglish ||
    current?.title ||
    current?.headline ||
    "";
  const liveTarget = current?.slug ? `/article/${current.slug}` : "/live";

  return (
    <div className="w-full">
      {/* Red LIVE Breaking News Bar */}
      {liveText && (
        <div className="w-full bg-[#181818] text-white flex items-stretch overflow-hidden border-y border-neutral-800">
          <div className="bg-[#dc2626] px-3 sm:px-4 py-2 flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
            <span className="text-xs sm:text-sm font-black tracking-wider uppercase">
              LIVE
            </span>
          </div>

          <button
            type="button"
            onClick={() => navigate(liveTarget)}
            className="flex-1 min-w-0 px-3 sm:px-4 py-2 text-left text-sm sm:text-[15px] font-medium hover:text-amber-300 transition-colors"
          >
            <p className="line-clamp-2 sm:line-clamp-1 leading-snug">
              {liveText}
            </p>
          </button>
        </div>
      )}

      {/* Gold & Silver LIVE DESK Bar */}
      <div className="flex items-center gap-6 overflow-x-auto whitespace-nowrap px-4 py-2 text-xs border-b bg-white">
        <span className="flex items-center gap-1.5 font-bold text-red-600 shrink-0">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          LIVE DESK
        </span>

        <span className="text-gray-500 shrink-0">
          GOLD 24K (10G){" "}
          <strong className="text-black ml-1">{ticker.gold24k}</strong>
        </span>
        <span className="text-gray-500 shrink-0">
          GOLD 22K (10G){" "}
          <strong className="text-black ml-1">{ticker.gold22k}</strong>
        </span>
        <span className="text-gray-500 shrink-0">
          SILVER (1KG){" "}
          <strong className="text-black ml-1">{ticker.silver1kg}</strong>
        </span>
      </div>
    </div>
  );
}