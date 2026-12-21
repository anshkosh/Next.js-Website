"use client";

import { useState, useTransition } from "react";
import { setPaidFeature, setPriorityReview } from "@/app/actions/founder-services";

export function FeatureControls({ id, active }: { id: string; active: boolean }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  function save(date: string | null) {
    setError("");
    start(async () => {
      try { const result = await setPaidFeature(id, date); if (result.error) setError(result.error); }
      catch { setError("Unable to confirm the change. Refresh before retrying."); }
    });
  }
  return <div className="space-y-2">
    <form onSubmit={event => {
      event.preventDefault();
      const value = new FormData(event.currentTarget).get("start") as string;
      save(value ? new Date(value).toISOString() : new Date().toISOString());
    }}>
      <label className="block text-xs">Start date and time (local)
        <input type="datetime-local" name="start" className="block rounded border p-1" />
      </label>
      <button disabled={pending} className="mt-2 rounded bg-coral-600 px-2 py-1 text-xs text-white">Feature for 7 days</button>
    </form>
    {active && <button type="button" disabled={pending} onClick={() => save(null)} className="text-xs underline">Stop featuring</button>}
    {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
  </div>;
}

export function PriorityControl({ id, enabled }: { id: string; enabled: boolean }) {
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  return <div>
    <button type="button" disabled={pending} aria-pressed={enabled} className="rounded border px-3 py-2 text-sm"
      onClick={() => start(async () => {
        setError("");
        try { const result = await setPriorityReview(id, !enabled); if (result.error) setError(result.error); }
        catch { setError("Unable to confirm the change. Refresh before retrying."); }
      })}>{enabled ? "Remove priority" : "Mark priority"}</button>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </div>;
}
