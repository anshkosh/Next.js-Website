"use client";

import { useCallback, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { clearToolDrafts } from "@/lib/browser-tool-drafts";
import { navigateAfterSignOut } from "@/lib/browser-navigation";
import { LogOut } from "lucide-react";

export default function Logout({ compact = false }: { compact?: boolean }) {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const signOut = useCallback(async () => {
    setError("");
    setPending(true);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign out failed");
      const cleared = clearToolDrafts();
      if (!cleared) { setError("You are signed out, but this browser blocked draft cleanup. Clear this site's browser data before sharing the device."); return; }
      // A full navigation discards every cached signed-in page and local form.
      navigateAfterSignOut();
    } catch { setError("Could not sign you out. Please try again."); }
    finally { setPending(false); }
  }, []);
  if (compact) return <div>
    <button type="button" disabled={pending} aria-label="Log out" title="Log out" onClick={() => void signOut()} className="flex min-h-11 items-center gap-2 text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50">
      <LogOut size={16} aria-hidden="true" /><span className="hidden sm:inline-block">{pending ? "Signing out…" : "Log out"}</span>
    </button>
    {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
  </div>;
  return <main className="mx-auto max-w-lg px-4 py-20 text-center">
    <h1 className="text-2xl font-bold">Sign out</h1>
    {error && <p role="alert" className="my-4">{error}</p>}
    <button disabled={pending} className="mt-4 rounded-lg bg-gray-900 px-5 py-3 text-white" onClick={() => void signOut()}>{pending ? "Signing out…" : "Log out"}</button>
  </main>;
}
