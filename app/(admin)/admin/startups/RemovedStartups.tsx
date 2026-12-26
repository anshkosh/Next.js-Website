import { db } from "@/lib/db";
import RestoreButton from "../removals/RestoreButton";
import DeleteForeverButton from "./DeleteForeverButton";

export default async function RemovedStartups({ q }: { q: string }) {
  const removals = await db.contentRemoval.findMany({ where: { kind: "STARTUP", restoredAt: null }, orderBy: { createdAt: "desc" } });
  const [startups, actors] = await Promise.all([
    db.startup.findMany({ where: { id: { in: removals.map(row => row.targetId) }, ...(q ? { name: { contains: q, mode: "insensitive" as const } } : {}) }, select: { id: true, name: true, founderId: true, founder: { select: { name: true } } } }),
    db.user.findMany({ where: { id: { in: removals.map(row => row.actorId) } }, select: { id: true, name: true } }),
  ]);
  const byId = new Map(startups.map(startup => [startup.id, startup]));
  const rows = removals.flatMap(removal => { const startup = byId.get(removal.targetId); return startup ? [{ removal, startup }] : []; });

  return <div className="space-y-3">
    <p className="text-sm text-gray-600">These are hidden from the website and do not count towards any limit or total.</p>
    {!rows.length && <p className="rounded-lg border border-gray-200 bg-white p-8 text-center text-gray-600">No removed startups.</p>}
    {rows.map(({ removal, startup }) => <article key={removal.id} aria-label={startup.name} className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4">
      <div className="min-w-0 space-y-1 text-sm">
        <h2 className="break-words text-base font-semibold">{startup.name}</h2>
        <p className="text-gray-600">Founder: {startup.founder.name}</p>
        <p className="break-words">{removal.reason}</p>
        <p className="text-gray-600">Removed by {removal.actorId === startup.founderId ? "the founder" : actors.find(actor => actor.id === removal.actorId)?.name ?? "a former admin"} on {removal.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" })}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3"><RestoreButton id={removal.id} name={startup.name} /><DeleteForeverButton id={removal.id} name={startup.name} /></div>
    </article>)}
  </div>;
}
