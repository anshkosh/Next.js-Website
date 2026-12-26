"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setCommentModerationStatus } from "@/app/actions/moderation-controls.actions";

export default function CommentCard({ id, author, body, startup, reasons }: { id: string; author: string; body: string; startup: { name: string; slug: string }; reasons: string[] }) {
  const [busy, start] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  function decide(status: "APPROVED" | "REJECTED") {
    start(async () => {
      try {
        const result = await setCommentModerationStatus(id, "PENDING", status, note);
        if ("error" in result) setError(result.error);
        else router.refresh();
      } catch { setError("The decision could not be confirmed. Refresh before trying again."); }
    });
  }

  return <article className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
    <h2 className="text-lg font-semibold">{author} on <Link href={`/startups/${startup.slug}`} className="underline">{startup.name}</Link></h2>
    <p className="whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-4 text-sm">{body}</p>
    {reasons.length > 0 && <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
    {rejecting && <label className="block text-sm font-semibold">Reason
      <textarea value={note} onChange={event => setNote(event.target.value)} maxLength={500} rows={2} className="mt-1 block w-full rounded-lg border p-2 font-normal" /></label>}
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} onClick={() => decide("APPROVED")} className="min-h-11 rounded-lg bg-green-700 px-4 font-semibold text-white disabled:opacity-50">Approve and publish</button>
      <button type="button" disabled={busy || (rejecting && note.trim().length < 5)} onClick={() => rejecting ? decide("REJECTED") : setRejecting(true)} className="min-h-11 rounded-lg border border-red-200 px-4 font-semibold text-red-700 disabled:opacity-50">{rejecting ? "Confirm rejection" : "Reject"}</button>
      <Link href={`/admin/comments?q=${id}`} className="text-sm underline">Edit, delete or ban</Link>
    </div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </article>;
}
