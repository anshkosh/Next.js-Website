"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { restoreAsStaff } from "@/app/actions/content-removal.actions";
export default function RestoreButton({ id }: { id: string }) {
  const [message,setMessage] = useState(""); const [busy,start] = useTransition(); const router = useRouter();
  return <><button disabled={busy} className="mt-2 underline" onClick={() => start(async () => {
    if (!window.confirm("Restore this removed item?")) return;
    const r = await restoreAsStaff(id); setMessage(r.error ?? "Restored."); if (!r.error) router.refresh();
  })}>Restore</button><p role="status">{message}</p></>;
}
