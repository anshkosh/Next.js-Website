"use client";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { runAdminBulk, type BulkKind, type BulkAction } from "@/app/actions/admin-bulk.actions";
const Context = createContext<{ selected: string[]; toggle: (id: string) => void } | null>(null);
export function BulkCheck({ id, name }: { id: string; name: string }) {
  const ctx = useContext(Context);
  if (!ctx) return null;
  return <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" data-bulk-id={id} checked={ctx.selected.includes(id)} onChange={() => ctx.toggle(id)} /> <span className="sr-only">Select {name}</span></label>;
}
export default function BulkSelection({ kind, children }: { kind: BulkKind; children: ReactNode }) {
  const [selected,setSelected] = useState<string[]>([]); const [reason,setReason] = useState(""); const [message,setMessage] = useState(""); const [action,setAction] = useState<BulkAction | null>(null);
  const [busy,start] = useTransition(); const router = useRouter();
  function toggle(id: string) { setSelected(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id].slice(0,50)); }
  function selectAll() {
    const ids = [...document.querySelectorAll<HTMLInputElement>("input[data-bulk-id]")].map(el => el.dataset.bulkId!).slice(0,50);
    setSelected(selected.length === ids.length ? [] : ids);
  }
  return <Context.Provider value={{ selected, toggle }}><div className="space-y-4">
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-white p-3">
      <button className="underline" onClick={selectAll}>Select all on page</button><span>{selected.length} selected</span>
      {(["approve","hide","delete"] as const).map(a => <button key={a} disabled={!selected.length || busy} onClick={() => { setAction(a); setReason(""); }} className="rounded border px-3 py-1 capitalize disabled:opacity-40">{a}</button>)}
    </div>
    {action && <div role="dialog" aria-modal="true" aria-label="Confirm bulk action" className="rounded-xl border border-amber-400 bg-amber-50 p-4">
      <p>Confirm {action} for {selected.length} selected items?</p>
      {action !== "approve" && <label className="block">Reason<input className="ml-2 rounded border p-2" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} /></label>}
      <button disabled={busy || action !== "approve" && reason.trim().length < 5} className="mr-3 rounded bg-gray-900 px-3 py-2 text-white disabled:opacity-50" onClick={() => start(async () => {
        try { const r = await runAdminBulk(kind, action, selected, reason); if ("error" in r) { setMessage(r.error ?? "Failed."); return; }
          setMessage(r.done + " completed; " + r.failed.length + " failed."); setSelected(r.failed); setAction(null); router.refresh();
        } catch { setMessage("Batch failed. Refresh before retrying."); }
      })}>Confirm batch</button><button onClick={() => setAction(null)}>Cancel</button>
    </div>}
    <p role="status">{message}</p>{children}
  </div></Context.Provider>;
}
