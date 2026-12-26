"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { restoreAsStaff } from "@/app/actions/content-removal.actions";
export default function RestoreButton({ id, name }: { id: string; name?: string }) {
  const [message,setMessage] = useState(""); const [busy,start] = useTransition(); const router = useRouter();
  return <><button disabled={busy} aria-label={name ? `Restore ${name}` : undefined} className="min-h-10 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50" onClick={() => start(async () => {
    if (!window.confirm("Restore this removed item?")) return;
    const r = await restoreAsStaff(id); setMessage(r.error ?? "Restored."); if (!r.error) router.refresh();
  })}>Restore</button><p role="status">{message}</p></>;
}
