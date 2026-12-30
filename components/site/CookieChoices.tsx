"use client";
import { useEffect, useState } from "react";
import { saveAnalyticsChoice } from "@/app/actions/analytics.actions";
import { ANALYTICS_EVENT } from "@/lib/analytics-choice";
import Link from "next/link";

export function CookieChoices({ initialChoice }: { initialChoice?: string }) {
  const [open, setOpen] = useState(!initialChoice);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(ANALYTICS_EVENT, show);
    return () => window.removeEventListener(ANALYTICS_EVENT, show);
  }, []);
  async function choose(enabled: boolean) {
    setBusy(true);
    try {
      await saveAnalyticsChoice(enabled);
      // Reload so monitoring stops immediately and the server sees the new choice.
      window.location.reload();
    } catch { setError("Could not save your choice. Please try again."); setBusy(false); }
  }
  if (!open) return null;
  return <aside aria-label="Cookie choices" className="fixed bottom-3 left-3 z-50 max-w-md rounded-xl border border-gray-200 bg-white p-4 text-sm text-gray-800 shadow-lg">
    <p>Optional analytics helps us understand referrals and page performance. You can change your choice later. <Link href="/privacy" className="underline">Privacy Notice</Link></p>
    <div className="mt-3 flex flex-wrap gap-3">
      <button disabled={busy} onClick={() => choose(true)} className="min-h-10 rounded-lg bg-gray-900 px-4 font-semibold text-white">OK</button>
      <button disabled={busy} onClick={() => choose(false)} className="min-h-10 rounded-lg border border-gray-300 px-4 font-semibold">Turn off analytics</button>
    </div>{error && <p role="alert">{error}</p>}
  </aside>;
}
export function CookieChoicesLink() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event(ANALYTICS_EVENT))} className="underline">Cookie choices</button>;
}
