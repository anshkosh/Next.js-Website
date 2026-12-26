"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { deleteStartupForever } from "@/app/actions/content-removal.actions";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function DeleteForeverButton({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();

  function confirm() {
    start(async () => {
      try {
        const result = await deleteStartupForever(id, typed);
        if (result.error) { setError(result.error); return; }
        setOpen(false); router.refresh();
      } catch { setError("The deletion could not be confirmed. Refresh before trying again."); }
    });
  }

  return <Dialog open={open} onOpenChange={next => { if (!busy) { setOpen(next); setTyped(""); setError(""); } }}>
    <DialogTrigger aria-label={`Delete ${name} forever`} className="min-h-10 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-800">Delete forever</DialogTrigger>
    <DialogContent>
      <DialogTitle>Delete {name} forever?</DialogTitle>
      <DialogDescription>This deletes the listing with its votes, comments, updates and beta requests. It cannot be undone. The founder keeps their account, their uploaded files, and their stories as private entries.</DialogDescription>
      <label className="mt-3 block text-sm font-semibold">Type the startup name to confirm<input value={typed} onChange={event => setTyped(event.target.value)} autoComplete="off" className="mt-1 block w-full rounded border p-2 font-normal" /></label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex gap-3">
        <DialogClose className="min-h-10 rounded border px-4">Cancel</DialogClose>
        <button type="button" disabled={busy || typed.trim() !== name.trim()} onClick={confirm} className="min-h-10 rounded bg-red-700 px-4 font-semibold text-white disabled:opacity-50">{busy ? "Deleting…" : "Delete forever"}</button>
      </div>
    </DialogContent>
  </Dialog>;
}
