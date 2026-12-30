"use client";

import { useCallback, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { clearToolDrafts } from "@/lib/browser-tool-drafts";
import { navigateAfterSignOut } from "@/lib/browser-navigation";

export default function Logout() {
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
  return <main className="mx-auto max-w-lg px-4 py-20 text-center">
    <h1 className="text-2xl font-bold">Sign out</h1>
    {error && <p role="alert" className="my-4">{error}</p>}
    <button disabled={pending} className="mt-4 rounded-lg bg-gray-900 px-5 py-3 text-white" onClick={() => void signOut()}>{pending ? "Signing out…" : "Log out"}</button>
  </main>;
}
