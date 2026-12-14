import React from 'react';

// Turns a YouTube / Vimeo link into an embeddable URL. Returns null for direct video files.
export const embedUrl = (url) => {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`;
  return null;
};

// Plays an uploaded MP4/WEBM, or embeds YouTube / Vimeo.
export default function VideoPlayer({ url, poster, className = '' }) {
  if (!url) return null;
  const embed = embedUrl(url);
  return (
    <div className={`aspect-video bg-black overflow-hidden rounded-sm ${className}`}>
      {embed ? (
        <iframe src={embed} title="News video" className="w-full h-full" loading="lazy" allowFullScreen
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" />
      ) : (
        <video src={url} poster={poster || undefined} controls preload="metadata" playsInline className="w-full h-full">
          Your browser cannot play this video.
        </video>
      )}
    </div>
  );
}
