"use client";

import { useEffect, useRef, useState } from "react";
import { Share2 } from "lucide-react";

export default function ProfileShare({ url, name, tagline }: { url: string; name: string; tagline: string }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [fallback, setFallback] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  const text = `${name} on Anshkosh: ${tagline}`;
  const query = (values: Record<string, string>) => new URLSearchParams(values).toString();
  useEffect(() => {
    if (message !== "Link copied") return;
    const timer = window.setTimeout(() => setMessage(""), 2500);
    return () => window.clearTimeout(timer);
  }, [message]);
  async function share() {
    if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: name, text, url }); return; }
      catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    }
    setOpen(value => !value);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(url); setMessage("Link copied"); setFallback(false); }
    catch { setFallback(true); setMessage("Select and copy the link below."); }
  }
  return <div ref={container} className={`relative text-gray-900 ${open ? "z-45" : ""}`} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.stopPropagation(); setOpen(false); toggle.current?.focus(); }
  }}>
    <button ref={toggle} type="button" onClick={share} aria-expanded={open} className="inline-flex min-h-11 max-sm:min-h-11.5 items-center gap-2 rounded-xl bg-white px-4 font-semibold text-coral-700 shadow-sm">
      <Share2 size={16} aria-hidden="true" /> Share
    </button>
    {open && <div className="absolute right-0 top-full z-20 mt-2 min-w-44 rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
      <button type="button" onClick={copy} className="block min-h-11 w-full rounded-lg px-3 text-left hover:bg-gray-100">Copy link</button>
      {[
        ["WhatsApp", "https://wa.me/?" + query({ text: text + " " + url })],
        ["LinkedIn", "https://www.linkedin.com/sharing/share-offsite/?" + query({ url })],
        ["X", "https://twitter.com/intent/tweet?" + query({ text, url })],
      ].map(([label, href]) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="block min-h-11 rounded-lg px-3 py-3 hover:bg-gray-100">{label}</a>)}
      {fallback && <input aria-label="Profile link" readOnly value={url} onFocus={event => event.currentTarget.select()} className="w-full rounded border p-2 text-sm" />}
    </div>}
    <span role="status" className="sr-only">{message}</span>
    {message === "Link copied" && <span aria-hidden="true" className="absolute right-0 top-full z-50 whitespace-nowrap rounded bg-gray-900 px-3 py-2 text-xs text-white shadow-lg">Link copied</span>}
  </div>;
}
