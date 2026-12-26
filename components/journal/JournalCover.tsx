"use client";

import Image from "next/image";
import { useState } from "react";

export default function JournalCover({ src, title }: { src: string; title: string }) {
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  return <div className="relative aspect-video max-h-[520px] w-full bg-gray-900">
    {!loaded && !failed && <p role="status" aria-label="Loading article cover" className="absolute inset-x-0 top-16 px-4 text-center text-sm text-white before:content-['Loading_article_cover…']" />}
    {failed ? <div className="absolute inset-x-0 top-16 z-10 px-4 text-center text-white">
      <p role="status">The cover image could not load.</p>
      <button className="mt-3 min-h-11 rounded-lg border border-white/60 px-4" onClick={() => { setAttempt(value => value + 1); setFailed(false); }}>Retry cover image</button>
    </div> : <Image key={attempt} src={src} alt={title} fill className="object-contain" priority sizes="100vw" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />}
  </div>;
}
