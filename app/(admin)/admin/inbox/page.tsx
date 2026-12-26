import Link from "next/link";
import type { ReactNode } from "react";
import type { StartupRevision } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/staff-session";
import { inboxCounts, inboxTypes, inboxWhere, type InboxType } from "@/lib/admin-inbox";
import { moderationSource } from "@/lib/moderation-source";
import { founderEntrySchema } from "@/lib/founder-journal";
import { revisionPatch } from "@/lib/startup-revisions";
import RevisionReviewCard from "@/components/startup/RevisionReviewCard";
import FounderJournalReview from "@/components/admin/FounderJournalReview";
import ModerationCard from "../moderation/ModerationCard";
import ReviewButtons from "../content-review/ReviewButtons";
import CommentCard from "./CommentCard";

const labels: Record<InboxType, string> = { startups: "Startups", changes: "Listing changes", comments: "Comments", updates: "Updates and replies", stories: "Founder stories" };
const singular: Record<InboxType, string> = { startups: "New startup", changes: "Listing change", comments: "Comment", updates: "Update or reply", stories: "Founder story" };
const LIMIT = 50;
type Item = { type: InboxType; key: string; since: Date; first?: boolean; card: ReactNode };

function revisionChanges(revision: Pick<StartupRevision, "data" | "startupId">, startup: object) {
  const proposed = revisionPatch(revision.data, revision.startupId);
  const current = startup as unknown as Record<string, unknown>;
  const changes = Object.entries(proposed).flatMap(([key, value]) => {
    if (key === "metadata") {
      const previous = current.metadata as Record<string, unknown> | null;
      return Object.entries(value || {}).filter(([field]) => ["city", "foundedYear", "twitterUrl", "linkedinUrl", "features", "pitchDeckUrl", "pitchDeckVisibility"].includes(field))
        .filter(([field, proposedValue]) => JSON.stringify(previous?.[field]) !== JSON.stringify(proposedValue))
        .map(([field, proposedValue]) => ({ label: field, current: typeof previous?.[field] === "string" ? previous[field] as string : JSON.stringify(previous?.[field]) || "", proposed: typeof proposedValue === "string" ? proposedValue : JSON.stringify(proposedValue) }));
    }
    if (JSON.stringify(current[key]) === JSON.stringify(value)) return [];
    return [{ label: key, current: typeof current[key] === "string" ? current[key] as string : JSON.stringify(current[key]) || "", proposed: typeof value === "string" ? value : JSON.stringify(value) || "" }];
  });
  return { proposed, changes };
}

async function startupItems(): Promise<Item[]> {
  const rows = await db.startup.findMany({
    where: inboxWhere.startups,
    include: { category: true, founder: { select: { name: true, email: true } } },
    orderBy: [{ priorityReview: "desc" }, { priorityReviewAt: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    take: LIMIT,
  });
  return rows.map(startup => ({ type: "startups", key: startup.id, since: startup.priorityReviewAt ?? startup.createdAt, first: startup.priorityReview, card: <ModerationCard startup={startup} /> }));
}

async function changeItems(): Promise<Item[]> {
  const rows = await db.startupRevision.findMany({
    where: inboxWhere.changes,
    include: { startup: { include: { founder: { select: { name: true } } } } },
    orderBy: { updatedAt: "asc" }, take: LIMIT,
  });
  return rows.map(revision => {
    const { proposed, changes } = revisionChanges(revision, revision.startup);
    const wallPreview = (proposed.wallOptIn ?? revision.startup.wallOptIn) ? (proposed.wallImageUrl ?? revision.startup.wallImageUrl) || proposed.logoUrl || revision.startup.logoUrl || undefined : undefined;
    return { type: "changes", key: revision.id, since: revision.updatedAt, card: <RevisionReviewCard id={revision.id} version={revision.updatedAt.toISOString()} name={revision.startup.name} owner={revision.startup.founder.name} changes={changes} wallPreview={wallPreview} /> };
  });
}

async function commentItems(): Promise<Item[]> {
  const rows = await db.comment.findMany({
    where: inboxWhere.comments,
    select: { id: true, authorName: true, body: true, createdAt: true, startup: { select: { name: true, slug: true } }, moderations: { where: { kind: "COMMENT" }, select: { reasons: true }, take: 1 } },
    orderBy: { createdAt: "asc" }, take: LIMIT,
  });
  return rows.map(row => ({ type: "comments", key: row.id, since: row.createdAt, card: <CommentCard id={row.id} author={row.authorName} body={row.body} startup={row.startup} reasons={row.moderations[0]?.reasons ?? []} /> }));
}

async function updateItems(): Promise<Item[]> {
  const rows = await db.contentModeration.findMany({ where: inboxWhere.updates, orderBy: { createdAt: "asc" }, take: LIMIT });
  return Promise.all(rows.map(async row => {
    const source = await moderationSource(db, row);
    return { type: "updates" as const, key: `${row.id}-${row.contentHash}`, since: row.createdAt, card: <article className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-semibold">{row.kind === "UPDATE" ? "Startup update" : "Founder reply"}</h2>
      {source ? <>
        <p className="whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-4 text-sm">{source.content.text}</p>
        <Reasons reasons={row.reasons} />
        {source.mediaUrl && <a href={source.mediaUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm font-semibold underline">Open the submitted image before approving</a>}
        <p className="text-sm"><Link href={`/startups/${source.slug}`} className="underline">View startup</Link></p>
        <ReviewButtons id={row.id} hash={row.contentHash} />
      </> : <p className="text-sm text-gray-600">This cannot be published while the founder&apos;s account is unverified or banned.</p>}
    </article> };
  }));
}

async function storyItems(): Promise<Item[]> {
  const rows = await db.founderJournalRevision.findMany({
    where: inboxWhere.stories,
    include: { moderations: { where: { kind: "JOURNAL" }, select: { status: true, reasons: true }, take: 1 }, entry: { select: { approvedAt: true, startup: { select: { name: true } } } } },
    orderBy: { updatedAt: "asc" }, take: LIMIT,
  });
  return rows.map(row => {
    const parsed = founderEntrySchema.safeParse(row.data);
    return { type: "stories", key: `${row.id}-${row.version}-${row.status}`, since: row.updatedAt, card: parsed.success
      ? <FounderJournalReview id={row.id} version={row.version} data={parsed.data} status={row.status} scheduledAt={row.scheduledAt?.toISOString() ?? null} notes={row.reviewerNotes} startup={row.entry.startup?.name ?? "Startup"} hasLiveVersion={Boolean(row.entry.approvedAt)} aiStatus={row.moderations[0]?.status} aiReasons={row.moderations[0]?.reasons} />
      : <p className="rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-600">This story was saved in a format that can no longer be read. Ask the founder to submit it again.</p> };
  });
}

function Reasons({ reasons }: { reasons: string[] }) {
  return reasons.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">{reasons.map(reason => <li key={reason}>{reason}</li>)}</ul> : null;
}

const loaders: Record<InboxType, () => Promise<Item[]>> = { startups: startupItems, changes: changeItems, comments: commentItems, updates: updateItems, stories: storyItems };

export default async function InboxPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const session = await requireStaffPage();
  const requested = (await searchParams).type;
  const type = inboxTypes.find(item => item === requested);
  const [counts, loaded] = await Promise.all([inboxCounts(), Promise.all((type ? [type] : inboxTypes).map(item => loaders[item]()))]);
  // Paid priority reviews first, then whatever has waited longest.
  const items = loaded.flat().sort((a, b) => Number(b.first ?? false) - Number(a.first ?? false) || a.since.getTime() - b.since.getTime()).slice(0, LIMIT);
  const waiting = type ? counts[type] : counts.total;

  return <div className="mx-auto max-w-4xl space-y-6">
    <header className="space-y-1">
      <h1 className="font-heading text-3xl font-bold">Inbox</h1>
      <p className="text-sm text-gray-600">Everything waiting for a decision, oldest first.</p>
    </header>
    <nav aria-label="Inbox type" className="flex flex-wrap gap-2">
      {[undefined, ...inboxTypes].map(item => <Link key={item ?? "all"} href={item ? `/admin/inbox?type=${item}` : "/admin/inbox"} aria-current={type === item ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold ${type === item ? "border-coral-700 bg-coral-700 text-white" : "bg-white text-gray-700 hover:bg-gray-100"}`}>{item ? labels[item] : "All"} ({item ? counts[item] : counts.total})</Link>)}
    </nav>
    {!items.length && <p className="rounded-xl border border-gray-200 bg-white p-8 text-center text-gray-600">Nothing is waiting for you here.</p>}
    {items.map(item => <section key={`${item.type}-${item.key}`} aria-label={singular[item.type]} className="space-y-2">
      <p className="text-xs font-semibold text-gray-600">{singular[item.type]} · waiting since {item.since.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" })}</p>
      {item.card}
    </section>)}
    {waiting > items.length && <p className="text-sm text-gray-600">Showing the first {items.length} of {waiting}. More appear as you decide these.</p>}
    <footer className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-4 text-sm">
      <Link href="/admin/content-review?view=published" className="underline">Published updates and replies</Link>
      <Link href="/admin/founder-journal" className="underline">Scheduled and published stories</Link>
      {session.user.role === "admin" && <Link href="/admin/removals" className="underline">Removed updates and stories</Link>}
    </footer>
  </div>;
}

export const metadata = { title: 'Inbox | Anshkosh Admin' };
