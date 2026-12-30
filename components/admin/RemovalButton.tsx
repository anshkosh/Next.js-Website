"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { removeAsStaff, restoreAsStaff, restoreOwnStartup } from "@/app/actions/content-removal.actions";
import { validStaffRemovalReason } from "@/lib/removal-reason";
import { deleteStartup } from "@/app/actions/startup.actions";
import type { RemovalKind } from "@/lib/content-removal";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function RemovalButton({ kind, id, name, owner = false, label = "Delete" }: { kind: RemovalKind; id: string; name: string; owner?: boolean; label?: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [undo, setUndo] = useState("");
  const [busy, start] = useTransition();
  const router = useRouter();
  useEffect(() => { if (!undo) return; const timer = setTimeout(() => setUndo(""), 15000); return () => clearTimeout(timer); }, [undo]);
  function remove() {
    start(async () => {
      try {
        const result = owner ? await deleteStartup(id) : await removeAsStaff(kind, id, reason);
        if (result.error) { setMessage(result.error); return; }
        if ("removalId" in result && result.removalId) { setUndo(result.removalId); window.dispatchEvent(new CustomEvent("content-removed", { detail: { id: result.removalId, name, owner } })); }
        setMessage(name + " removed. You can undo for 15 seconds."); setOpen(false); setReason(""); router.refresh();
      } catch { setMessage("Removal could not be confirmed. Refresh before retrying."); }
    });
  }
  function restore() {
    start(async () => {
      try { const result = owner ? await restoreOwnStartup(undo) : await restoreAsStaff(undo);
        setMessage(result.error ?? "Item restored."); if (!result.error) { setUndo(""); router.refresh(); }
      } catch { setMessage("Restore could not be confirmed."); }
    });
  }
  return <div className="inline-block text-left">
    <Dialog open={open} onOpenChange={setOpen}><DialogTrigger aria-label={label === "Delete startup" ? "Delete " + name : label + " " + name} className="min-h-10 rounded-lg border border-red-300 px-3 text-sm font-semibold text-red-800">{label}</DialogTrigger>
      <DialogContent><DialogTitle>{label} {name}?</DialogTitle><DialogDescription>This removes the item from public view. An admin can restore it.</DialogDescription>
        {!owner && <label className="mt-3 block text-sm font-semibold">Reason (at least three words)<textarea value={reason} onChange={e => setReason(e.target.value)} minLength={5} maxLength={500} className="mt-1 block w-full rounded border p-2" /></label>}
        {message && <p role="status">{message}</p>}
        <div className="mt-4 flex gap-3"><DialogClose className="rounded border px-4 py-2">Cancel</DialogClose><button type="button" disabled={busy || !owner && !validStaffRemovalReason(reason)} onClick={remove} className="rounded bg-red-700 px-4 py-2 text-white disabled:opacity-50">Confirm {label.toLowerCase()}</button></div>
      </DialogContent>
    </Dialog>
    {message && !open && <div role="status" className="mt-2 rounded bg-gray-100 p-2 text-sm">{message} {undo && <button disabled={busy} onClick={restore} className="font-semibold underline">Undo</button>}</div>}
  </div>;
}
