import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/staff-session";

export const metadata = { title: "Activity log | Anshkosh Admin" };
export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;
const when = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  await requireStaffPage({ adminOnly: true });
  const params = await searchParams;
  const q = (params.q || "").trim().slice(0, 100);
  const page = Math.max(1, Math.min(10000, parseInt(params.page || "1") || 1));
  const contains = { contains: q, mode: "insensitive" as const };
  const matchingStaff = q ? await db.user.findMany({ where: { name: contains }, select: { id: true }, take: 100 }) : [];
  const rows = await db.staffActivity.findMany({
    where: q ? { OR: [{ action: contains }, { target: contains }, { actorName: contains }, { actorId: { in: matchingStaff.map(user => user.id) } }] } : {},
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE + 1,
  });
  const staff = await db.user.findMany({
    where: { id: { in: [...new Set(rows.flatMap(row => row.actorId ?? []))] } }, select: { id: true, name: true },
  });
  const names = new Map(staff.map(user => [user.id, user.name]));
  const link = (to: number) => `?${new URLSearchParams({ ...(q ? { q } : {}), page: String(to) })}`;

  return <div className="mx-auto max-w-5xl space-y-5">
    <header className="space-y-1">
      <h1 className="font-heading text-2xl font-bold">Activity log</h1>
      <p className="text-sm text-gray-600">What staff changed, newest first. Times are IST. Changes made before 26 December 2026 are not listed.</p>
    </header>
    <form className="flex gap-2">
      <input name="q" defaultValue={q} aria-label="Search the activity log" placeholder="Search person, action or item" className="w-full max-w-xs rounded border p-2 text-sm" />
      <button className="rounded border bg-white px-3 text-sm">Search</button>
    </form>
    {!rows.length ? <p className="rounded-xl border bg-white p-6 text-sm text-gray-600">{q ? "Nothing matches that search." : "No activity yet."}</p>
      : <ul className="divide-y rounded-xl border bg-white">
        {rows.slice(0, PAGE_SIZE).map(row => <li key={row.id} className="grid gap-1 p-4 text-sm sm:grid-cols-[11rem_1fr] sm:gap-4">
          <time dateTime={row.createdAt.toISOString()} className="text-gray-600">{when.format(row.createdAt)}</time>
          <div className="min-w-0 break-words">
            <p><span className="font-semibold">{row.actorName || (row.actorId && names.get(row.actorId)) || "Former staff member"}{row.actorRole && ` (${row.actorRole.charAt(0).toUpperCase()}${row.actorRole.slice(1)})`}</span> · {row.action} · <span className="font-medium">{row.target}{row.subjectKind && row.action.startsWith("Removed ") ? " (deleted)" : ""}</span></p>
            {row.detail && <p className="text-gray-600">{row.detail}</p>}
          </div>
        </li>)}
      </ul>}
    <nav aria-label="Activity pages" className="flex gap-4 text-sm font-semibold text-coral-700">
      {page > 1 && <Link href={link(page - 1)}>← Newer</Link>}
      {rows.length > PAGE_SIZE && <Link href={link(page + 1)}>Older →</Link>}
    </nav>
  </div>;
}
