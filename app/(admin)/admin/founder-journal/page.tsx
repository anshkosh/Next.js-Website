import Link from "next/link";
import { db } from "@/lib/db";
import { founderEntrySchema, journalPage } from "@/lib/founder-journal";
import AdminTabs from "@/components/admin/AdminTabs";
import BulkSelection, { BulkBar, BulkCheck } from "@/components/admin/BulkSelection";
import RemovalButton from "@/components/admin/RemovalButton";
import FounderJournalReview from "@/components/admin/FounderJournalReview";
import { requireStaffPage } from "@/lib/staff-session";

export default async function FounderReviewPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const session = await requireStaffPage();
  const page = journalPage((await searchParams).page);
  const rows = await db.founderJournalRevision.findMany({ where: { status: { in: ["PENDING_REVIEW", "SCHEDULED"] }, entry: { visibility: "PUBLIC" } }, include: { moderations: { where: { kind: "JOURNAL" }, select: { status: true, reasons: true }, take: 1 }, entry: { select: { id: true, approvedAt: true, authorId: true, startup: { select: { name: true } } } } }, orderBy: { updatedAt: "asc" }, skip: (page - 1) * 50, take: 51 });
  const published = await db.founderJournalEntry.findMany({ where: { visibility: "PUBLIC", approvedAt: { not: null } }, select: { id: true, title: true }, orderBy: { publishedAt: "desc" }, take: 50 });
  return <BulkSelection kind="journal"><div className="max-w-4xl space-y-6"><h1 className="font-heading text-2xl font-bold">Journal</h1><AdminTabs group="journal" current="/admin/founder-journal" role={session.user.role} /><p className="text-sm leading-relaxed text-gray-600">Review public submissions and scheduled replacements. Private entries are not included. Requested times use IST. Approval after a requested time has passed returns the entry to its founder with a note.</p>
    <BulkBar empty={!rows.length} />
    {!rows.length && <p className="rounded-xl border bg-white p-6 text-sm text-gray-600">No entries awaiting review or publication.</p>}
    {rows.slice(0, 50).map(row => {
      const parsed = founderEntrySchema.safeParse(row.data); if (!parsed.success) return null;
      return <div key={row.id}><BulkCheck id={row.id} name={parsed.data.title} /><FounderJournalReview key={`${row.id}-${row.version}-${row.status}`} id={row.id} version={row.version} data={parsed.data} status={row.status} scheduledAt={row.scheduledAt?.toISOString() ?? null} notes={row.reviewerNotes} startup={row.entry.startup?.name ?? "Startup"} hasLiveVersion={Boolean(row.entry.approvedAt)} aiStatus={row.moderations[0]?.status} aiReasons={row.moderations[0]?.reasons} /><RemovalButton kind="JOURNAL" id={row.entry.id} name={parsed.data.title} /></div>;
    })}
    <section className="space-y-3"><h2 className="text-xl font-bold">Published entries</h2>{published.map(entry => <article key={entry.id} className="rounded-xl border bg-white p-4"><h3 className="font-semibold">{entry.title}</h3><RemovalButton kind="JOURNAL" id={entry.id} name={entry.title} label="Unpublish" /> <RemovalButton kind="JOURNAL" id={entry.id} name={entry.title} /></article>)}</section>
    <nav aria-label="Review pages" className="flex gap-4 text-sm font-semibold text-coral-700">{page > 1 && <Link href={`?page=${page - 1}`}>← Previous</Link>}{rows.length > 50 && <Link href={`?page=${page + 1}`}>Next →</Link>}</nav>
  </div></BulkSelection>;
}

export const metadata = { title: 'Founder Journal | Anshkosh Admin' };
