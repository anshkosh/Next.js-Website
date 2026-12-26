"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { suspendStartup, unsuspendStartup } from "@/app/actions/admin.actions";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function SuspensionButton({ id, name, suspended }: { id: string; name: string; suspended: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  const label = suspended ? "Lift suspension" : "Suspend";

  function confirm() {
    start(async () => {
      try {
        const result = suspended ? await unsuspendStartup(id) : await suspendStartup(id, reason);
        if (result.error) { setError(result.error); return; }
        setOpen(false); setReason(""); router.refresh();
      } catch { setError("The change could not be confirmed. Refresh before trying again."); }
    });
  }

  return <Dialog open={open} onOpenChange={next => { if (!busy) { setOpen(next); setError(""); } }}>
    <DialogTrigger aria-label={`${label}: ${name}`} className="min-h-10 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">{label}</DialogTrigger>
    <DialogContent>
      <DialogTitle>{label}: {name}</DialogTitle>
      <DialogDescription>{suspended ? "The startup goes back to the status it had before it was suspended." : "This hides the startup from the public. The founder sees your reason on their dashboard."}</DialogDescription>
      {!suspended && <label className="mt-3 block text-sm font-semibold">Reason<textarea value={reason} onChange={event => setReason(event.target.value)} minLength={5} maxLength={500} rows={3} className="mt-1 block w-full rounded border p-2 font-normal" /></label>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex gap-3">
        <DialogClose className="min-h-10 rounded border px-4">Cancel</DialogClose>
        <button type="button" disabled={busy || (!suspended && reason.trim().length < 5)} onClick={confirm} className="min-h-10 rounded bg-gray-900 px-4 font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : `Confirm: ${label.toLowerCase()}`}</button>
      </div>
    </DialogContent>
  </Dialog>;
}
