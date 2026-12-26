import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/staff-session";
import RestoreButton from "./RestoreButton";
export default async function RemovalsPage() {
  await requireStaffPage({ adminOnly: true });
  const rows = await db.contentRemoval.findMany({ where: { restoredAt: null, kind: { in: ["UPDATE", "JOURNAL"] } }, orderBy: { createdAt: "desc" }, take: 100 });
  const ids = rows.map(row => row.targetId);
  const [updates, stories] = await Promise.all([
    db.startupUpdate.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } }),
    db.founderJournalEntry.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } }),
  ]);
  const titles = new Map([...updates, ...stories].map(item => [item.id, item.title]));
  return <section className="max-w-4xl space-y-4"><h1 className="font-heading text-3xl font-bold">Removed updates and stories</h1><p className="text-sm text-gray-600">Removed startups are in the <Link href="/admin/startups?status=REMOVED" className="underline">Removed tab of Startups</Link>.</p>
    {rows.map(row => <article key={row.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl border bg-white p-4"><div className="space-y-1 text-sm"><h2 className="text-base font-semibold">{titles.get(row.targetId) ?? "No longer available"}</h2><p>{row.reason}</p><p className="text-gray-600">{row.kind === "UPDATE" ? "Startup update" : "Founder story"} · removed on {row.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" })}</p></div><RestoreButton id={row.id} name={titles.get(row.targetId)} /></article>)}
    {!rows.length && <p>Nothing has been removed.</p>}</section>;
}

export const metadata = { title: 'Removed updates and stories | Anshkosh Admin' };
