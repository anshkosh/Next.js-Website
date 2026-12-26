"use client";

import { FormEvent, useState, useTransition } from "react";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { subscribeToNewsletter } from "@/app/actions/newsletter.actions";

export default function NewsletterSignup({ initialEmail = "" }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [consent, setConsent] = useState(false);
  const [isPending, startTransition] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    startTransition(async () => {
      const result = await subscribeToNewsletter({ email, consent });
      if (result.error) setMessage(result.error);
      else {
        setSuccess(true);
        setEmail("");
      }
    });
  };

  return (
    <section id="newsletter-signup" aria-labelledby="newsletter-title" className="grid scroll-mt-24 gap-6 rounded-2xl bg-[#1A1A2E] p-6 sm:p-8 lg:grid-cols-2 lg:items-center lg:gap-12 lg:p-10">
      <div>
        <h2 id="newsletter-title" className="text-3xl font-bold text-white sm:text-4xl">The Anshkosh Signal</h2>
        <p className="mt-3 max-w-md text-base text-gray-300">One email a month with new Indian startups and founder tips.</p>
      </div>
      {success ? (
        <p role="status" className="flex items-start gap-2 text-sm text-white"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-green-400" aria-hidden="true" /> Check your inbox to confirm. You are not subscribed until you confirm.</p>
      ) : (
        <div>
          <form onSubmit={submit}>
            <label htmlFor="newsletter-email" className="sr-only">Email for newsletter</label>
            <div className="flex items-center gap-1 rounded-xl bg-white p-1 focus-within:ring-2 focus-within:ring-coral-500">
              <Mail size={16} className="ml-2 shrink-0 text-gray-500 sm:ml-3" aria-hidden="true" />
              <input id="newsletter-email" name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" className="min-h-11 w-full min-w-0 flex-1 bg-transparent px-2 text-base text-gray-900 placeholder:text-gray-500 focus-visible:outline-none!" />
              <button type="submit" disabled={isPending} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-coral-600 px-4 sm:px-5 text-sm font-semibold text-white transition-colors hover:bg-coral-700 disabled:opacity-60">{isPending && <Loader2 size={14} className="animate-spin" />}Join</button>
            </div>
            <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm text-white"><input type="checkbox" required checked={consent} onChange={event => setConsent(event.target.checked)} className="h-5 w-5 shrink-0 accent-coral-600" /> Yes, send me The Anshkosh Signal</label>
          </form>
          {message && <p role="alert" className="mb-2 text-sm text-coral-300">{message}</p>}
          <p className="text-xs text-gray-300">Your email is used to send these updates. Unsubscribe any time. See our <Link href="/privacy" className="underline underline-offset-2">Privacy Notice</Link>.</p>
        </div>
      )}
    </section>
  );
}
