"use client";

import Link from "next/link";

const storageKey = "anshkosh-vote-newsletter-prompt";
let shownInSession = false;

export function claimVoteNewsletterPrompt() {
  if (shownInSession) return false;
  try {
    if (localStorage.getItem(storageKey)) return false;
    localStorage.setItem(storageKey, "shown");
  } catch { /* Keep the prompt limited to this session if storage is unavailable. */ }
  shownInSession = true;
  return true;
}

export default function VoteNewsletterPrompt({ onDismiss }: { onDismiss: () => void }) {
  return <aside aria-label="Newsletter invitation" className="fixed bottom-4 left-4 z-40 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-gray-200 bg-white p-3 text-left text-sm text-gray-700 shadow-lg">
      <button type="button" aria-label="Dismiss newsletter prompt" onClick={onDismiss} className="absolute right-1 top-1 min-h-9 min-w-9 rounded-lg text-gray-600">×</button>
      <p className="pr-6">Get occasional founder stories and pilot updates.</p>
      <Link href="/#newsletter-signup" onClick={onDismiss} className="mt-2 inline-flex min-h-9 items-center font-semibold text-coral-700 underline">Join the newsletter</Link>
    </aside>;
}
