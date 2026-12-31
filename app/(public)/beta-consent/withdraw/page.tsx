"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import TurnstileWidget from "@/components/startup/TurnstileWidget";
import { listWithdrawalChoices, requestWithdrawalCode, withdrawBetaRequest } from "@/app/actions/beta-withdrawal.actions";

const inputStyle = "mt-2 block min-h-11 w-full rounded-lg border border-gray-400 px-3";
const buttonStyle = "min-h-11 rounded-lg bg-coral-700 px-4 py-2 font-semibold text-white disabled:opacity-60";

export default function WithdrawBetaPage() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [sent, setSent] = useState(false);
  const [choices, setChoices] = useState<{ id: string; name: string; slug: string }[]>();
  const [done, setDone] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();

  function reset() {
    setSent(false);
    setChoices(undefined);
    setCode("");
    setDone("");
    setError("");
    setToken("");
    setAttempt(a => a + 1);
  }

  function run(action: () => Promise<void>) {
    setError("");
    start(async () => {
      try { await action(); }
      catch { setError("We couldn’t confirm the result. Please check again or contact us below."); }
    });
  }

  return <section className="mx-auto max-w-xl space-y-6 px-5 py-16 text-gray-800">
    <h1 className="font-heading text-3xl font-bold">Withdraw a beta request</h1>
    <p>Use the email address you applied with. You can withdraw a pending or approved request without an account.</p>
    <div aria-live="polite" aria-busy={busy}>
      {done ? <p role="status">Your request for {done} has been withdrawn. Your name, email and note have been removed from the request.</p>
        : choices ? <div className="space-y-4">
          {choices.length === 0 ? <p>No pending or approved requests were found for this address.</p> :
            <p>Choose one request. Withdrawal immediately removes your details from the founder dashboard. It cannot recall copies a founder already saved.</p>}
          {choices.map(choice => <button key={choice.id} type="button" className={buttonStyle + " block"} disabled={busy}
            onClick={() => run(async () => {
              const result = await withdrawBetaRequest({ email, code, id: choice.id });
              if (result.error) return setError(result.error);
              reset();
              setDone(choice.name);
            })}>Withdraw from {choice.name} (/{choice.slug})</button>)}
        </div> : sent ? <form method="post" className="space-y-4" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            const result = await listWithdrawalChoices({ email, code });
            if (result.error) return setError(result.error);
            setChoices(result.choices);
          });
        }}>
          <label className="block">Enter the code sent to {email}. It expires in 15 minutes.
            <input className={inputStyle} required autoComplete="one-time-code" autoCapitalize="none" spellCheck={false}
              value={code} onChange={e => setCode(e.target.value.trim())} disabled={busy} />
          </label>
          <button className={buttonStyle} disabled={busy}>Show my requests</button>
        </form> : <form method="post" className="space-y-4" onSubmit={event => {
          event.preventDefault();
          run(async () => {
            try {
              const result = await requestWithdrawalCode({ email, token });
              if (result.error) return setError(result.error);
              setSent(true);
            } finally {
              setToken("");
              setAttempt(a => a + 1);
            }
          });
        }}>
          <label className="block">Email address
            <input type="email" className={inputStyle} autoComplete="email" required maxLength={254} value={email}
              onChange={e => setEmail(e.target.value)} disabled={busy} />
          </label>
          <TurnstileWidget key={attempt} onToken={setToken} onExpire={() => setToken("")} />
          <button className={buttonStyle} disabled={busy || !token}>Email me a code</button>
        </form>}
      {busy && <p role="status">Please wait…</p>}
    </div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {(sent || done) && <button type="button" className="min-h-11 underline" disabled={busy} onClick={reset}>Request another code</button>}
    <p className="text-sm">Need help? Email <a className="underline" href="mailto:hello@anshkosh.com">hello@anshkosh.com</a> with the startup name and the address you used. Never share your code.</p>
    <Link className="block underline" href="/beta-consent">Beta Tester Consent Notice</Link>
  </section>;
}
