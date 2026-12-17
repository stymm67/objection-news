import { useEffect, useState } from "react";

export default function LiveDeskTicker() {
  const [ticker, setTicker] = useState({
    bhubaneswar: "--",
    delhi: "--",
    gold24k: "--",
    gold22k: "--",
    silver1kg: "--",
  });

  const formatINR = (num) =>
    num ? `₹${Math.round(num).toLocaleString("en-IN")}` : "--";

  const fetchLiveData = async () => {
    try {
      // 1. Live Weather API (Open-Meteo - Free, No API Key)
      const [bbsrRes, delhiRes] = await Promise.all([
        fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=20.2961&longitude=85.8245&current=temperature_2m"
        ).then((r) => r.json()),
        fetch(
          "https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&current=temperature_2m"
        ).then((r) => r.json()),
      ]);

      // 2. Live Gold & Silver (CoinGecko PAX Gold / Kinesis Silver)
      const metalRes = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=pax-gold,kinesis-silver&vs_currencies=inr"
      ).then((r) => r.json());

      // 1 troy ounce = 31.1035 grams
      const goldPer10g24k = metalRes["pax-gold"]?.inr
        ? (metalRes["pax-gold"].inr / 31.1035) * 10
        : null;
      const goldPer10g22k = goldPer10g24k ? goldPer10g24k * (22 / 24) : null;
      const silverPer1kg = metalRes["kinesis-silver"]?.inr
        ? (metalRes["kinesis-silver"].inr / 31.1035) * 1000
        : null;

      setTicker({
        bhubaneswar: `${Math.round(bbsrRes?.current?.temperature_2m ?? 0)}°C`,
        delhi: `${Math.round(delhiRes?.current?.temperature_2m ?? 0)}°C`,
        gold24k: formatINR(goldPer10g24k),
        gold22k: formatINR(goldPer10g22k),
        silver1kg: formatINR(silverPer1kg),
      });
    } catch (err) {
      console.error("Live ticker fetch error:", err);
    }
  };

  useEffect(() => {
    fetchLiveData();
    const interval = setInterval(fetchLiveData, 5 * 60 * 1000); // Har 5 minute mein refresh
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center gap-6 overflow-x-auto whitespace-nowrap px-4 py-2 text-xs border-y bg-white">
      <span className="flex items-center gap-1.5 font-bold text-red-600 shrink-0">
        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
        LIVE DESK
      </span>

      <span className="text-gray-500 shrink-0">
        BHUBANESWAR{" "}
        <strong className="text-black ml-1">{ticker.bhubaneswar}</strong>
      </span>
      <span className="text-gray-500 shrink-0">
        NEW DELHI <strong className="text-black ml-1">{ticker.delhi}</strong>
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
  );
}