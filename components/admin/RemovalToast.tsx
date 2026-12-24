"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { restoreAsStaff, restoreOwnStartup } from "@/app/actions/content-removal.actions";
type Notice = { id: string; name: string; owner: boolean };
export default function RemovalToast() {
  const [notice,setNotice] = useState<Notice | null>(null);
  const [message,setMessage] = useState("");
  const router = useRouter();
  useEffect(() => {
    const listener = (event: Event) => { setNotice((event as CustomEvent<Notice>).detail); setMessage(""); };
    window.addEventListener("content-removed", listener);
    return () => window.removeEventListener("content-removed", listener);
  }, []);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(null), 15000); return () => clearTimeout(timer); }, [notice]);
  if (!notice) return null;
  return <aside role="status" className="fixed bottom-5 left-4 z-50 rounded-xl bg-gray-900 p-4 text-white shadow-lg">
    {notice.name} removed. <button className="ml-2 font-semibold underline" onClick={async () => {
      try { const r = notice.owner ? await restoreOwnStartup(notice.id) : await restoreAsStaff(notice.id); if (r.error) { setMessage(r.error); return; } setNotice(null); router.refresh(); }
      catch { setMessage("Restore failed."); }
    }}>Undo</button> {message}
  </aside>;
}
