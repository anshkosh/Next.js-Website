"use client";
import { useEffect, useState } from "react";
import { fetchStartupFounders } from "@/lib/startup-team-client";
export default function ReviewTeam({ startupId }: { startupId: string }) {
  const [names, setNames] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetchStartupFounders(startupId, controller.signal).then(result => {
      if (result.error) setError(true);
      else setNames((result.data || []).map(founder => founder.name));
    }).catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [startupId]);
  return <p className="text-sm text-gray-700">{error ? "Could not load co-founders." : names === null ? "Loading co-founders…" : names.length ? "Founding team: " + names.join(", ") : "No additional co-founders."}</p>;
}
