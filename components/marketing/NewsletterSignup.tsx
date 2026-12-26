"use client";

import { FormEvent, useRef, useState, useTransition } from "react";
import { Mail, Loader2, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { subscribeToNewsletter } from "@/app/actions/newsletter.actions";

export default function NewsletterSignup({ initialEmail = "" }: { initialEmail?: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentMissing, setConsentMissing] = useState(false);
  const consentBox = useRef<HTMLInputElement>(null);
  const [isPending, startTransition] = useTransition();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (!consent) {
      setConsentMissing(true);
      consentBox.current?.focus();
      return;
    }
    startTransition(async () => {
      const result = await subscribeToNewsletter({ email, consent });
      if (result.error) setMessage(result.error);
      else {
        setSuccess(true);
        setEmail("");
      }
    });
  };

  if (success) return <p role="status" className="flex max-w-sm items-start gap-2 text-sm text-green-700 dark:text-green-400"><CheckCircle2 size={16} className="mt-0.5 shrink-0" aria-hidden="true" /> <span>Check your inbox to confirm. If this address is not subscribed yet, you will get an email with a link, and you join when you confirm. Nothing after 10 minutes? Check spam, then try again. We send at most one confirmation a day.</span></p>;

  return (
    <div id="newsletter-signup" className="max-w-sm scroll-mt-24">
      <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">The Anshkosh Signal</p>
      <p className="mb-3 text-xs text-gray-600 dark:text-gray-400">One email a month with new Indian startups and founder tips.</p>
      <p className="mb-3 text-xs text-gray-500 dark:text-gray-400">Your email is used to send these updates. Unsubscribe any time. See our <Link href="/privacy" className="underline underline-offset-2">Privacy Notice</Link>.</p>
      <form onSubmit={submit} className="flex flex-wrap gap-2">
        <label htmlFor="newsletter-email" className="sr-only">Email for newsletter</label>
        <div className="relative min-w-0 flex-1"><Mail size={15} className="pointer-events-none absolute left-3 top-3.5 text-gray-500" aria-hidden="true" /><input id="newsletter-email" name="email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="min-h-11 w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-500 focus:border-coral-500 dark:border-gray-600 dark:bg-gray-900 dark:text-white" /></div>
        <label className="flex w-full items-start gap-2 text-xs text-gray-700"><input ref={consentBox} type="checkbox" aria-required="true" aria-invalid={consentMissing} aria-describedby={consentMissing ? "newsletter-consent-error" : undefined} checked={consent} onChange={event => { setConsent(event.target.checked); setConsentMissing(false); }} /> Yes, send me The Anshkosh Signal</label>
        {consentMissing && <p id="newsletter-consent-error" role="alert" className="w-full text-xs font-medium text-red-600">Tick this box to join the newsletter.</p>}
        <button type="submit" disabled={isPending} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-coral-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-coral-700 disabled:opacity-60">{isPending && <Loader2 size={14} className="animate-spin" />}Join</button>
      </form>
      {message && <p role="alert" className="mt-2 text-xs text-red-600">{message}</p>}
    </div>
  );
}
