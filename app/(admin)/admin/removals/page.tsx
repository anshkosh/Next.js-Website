import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/staff-session";
import RestoreButton from "./RestoreButton";
export default async function RemovalsPage() {
  await requireStaffPage({ adminOnly: true });
  const rows = await db.contentRemoval.findMany({ where: { restoredAt: null, kind: { not: "USER" } }, orderBy: { createdAt: "desc" }, take: 100 });
  return <section className="space-y-4"><h1 className="text-2xl font-bold">Removed content</h1><p>Restore a removed item after reviewing its reason.</p>
    {rows.map(r => <article key={r.id} className="rounded-xl border bg-white p-4"><p className="font-semibold">{r.kind} · {r.targetId}</p><p>{r.reason}</p><RestoreButton id={r.id} /></article>)}
    {!rows.length && <p>No removed content.</p>}</section>;
}

export const metadata = { title: 'Removals | Anshkosh Admin' };
