"use client";
import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

export default function CopyInvite({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setMessage(""); }
    catch { setMessage("Select the link and copy it manually."); }
  }
  return <div className="space-y-3">
    <label className="block text-sm font-semibold">Your invite link<input readOnly value={url} onFocus={event => event.target.select()} className="mt-2 block w-full rounded-xl border border-gray-300 bg-white p-3 font-normal" /></label>
    <button type="button" onClick={copy} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />} {copied ? "Copied" : "Copy link"}
    </button>
    <p role="status" className={message ? "text-sm" : "sr-only"}>{message || (copied ? "Link copied." : "")}</p>
  </div>;
}
