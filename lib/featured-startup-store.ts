import type { Prisma, PrismaClient } from "@prisma/client";
import { db } from "@/lib/db";
import { adminWallStartupWhere, eligibleWallStartupWhere, newestWallOrder, spotlightStartupWhere, wallStartupWhere } from "@/lib/startup-wall";

export class FeaturedStartupError extends Error {}
type Client = Pick<PrismaClient, "$transaction">;
type Tx = Prisma.TransactionClient;
const activeWhere = (now: Date) => ({ OR: [{ featuredUntil: null }, { featuredUntil: { gt: now } }] });

function validId(id: string) {
  if (typeof id !== "string" || !id || id.length > 128) throw new FeaturedStartupError("Invalid Wall startup ID.");
}
function validOrder(order: number) {
  if (!Number.isSafeInteger(order) || Math.abs(order) > 10000) throw new FeaturedStartupError("Invalid Wall order.");
}
export async function lockWallSlots(tx: Tx) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('featured-startup-slots'))::text`;
}

// Called inside the approval transaction after acquiring the Wall allocation lock.
export async function placeApprovedStartup(tx: Tx, startupId: string) {
  const startup = await tx.startup.findFirst({
    where: { id: startupId, ...eligibleWallStartupWhere }, select: { id: true },
  });
  if (!startup) return;
  const existing = await tx.featuredStartup.findUnique({ where: { startupId } });
  if (existing) return;
  const order = await tx.featuredStartup.aggregate({ _max: { sortOrder: true } });
  const optedIn = await tx.startup.findFirst({ where: { id: startupId, ...wallStartupWhere }, select: { id: true } });
  if (!optedIn) await tx.startup.update({ where: { id: startupId }, data: { wallAdminPlacement: true } });
  await tx.featuredStartup.create({ data: { startupId, sortOrder: (order._max.sortOrder ?? -1) + 1 } });
}

async function locked<T>(client: Client, operation: (tx: Tx) => Promise<T>) {
  return client.$transaction(async tx => {
    // Manual, temporary and legacy writers must share the same allocation lock.
    await lockWallSlots(tx);
    return operation(tx);
  });
}
async function allocate(tx: Tx, startupId: string, temporary: boolean, explicitOrder?: number, adminPlacement = false) {
  const eligibility = adminPlacement ? adminWallStartupWhere : wallStartupWhere;
  if (adminPlacement) {
    // Serialize against founder withdrawal, which locks the same profile row.
    await tx.$queryRaw`SELECT id FROM "Startup" WHERE id = ${startupId} FOR UPDATE`;
  }
  const startup = await tx.startup.findUnique({ where: { id: startupId, ...eligibility }, select: { id: true, name: true } });
  if (!startup) throw new FeaturedStartupError(adminPlacement
    ? "An admin placement requires a live public profile with a logo and no founder withdrawal."
    : "Only live, approved, opted-in startups with an image can be added to the Wall.");
  if (adminPlacement) await tx.startup.update({ where: { id: startupId }, data: { wallAdminPlacement: true } });
  const now = new Date();
  const order = await tx.featuredStartup.aggregate({ where: activeWhere(now), _min: { sortOrder: true }, _max: { sortOrder: true } });
  const sortOrder = explicitOrder ?? (temporary ? (order._min.sortOrder ?? 0) - 1 : (order._max.sortOrder ?? -1) + 1);
  const featuredUntil = temporary ? new Date(now.getTime() + 24 * 60 * 60 * 1000) : null;
  await tx.featuredStartup.upsert({
    where: { startupId }, create: { startupId, sortOrder, featuredUntil }, update: { sortOrder, featuredFrom: null, featuredUntil },
  });
  return { startupName: startup.name, featuredUntil };
}

export async function featurePermanentStartup(startupId: string, sortOrder?: number, client: Client = db) {
  validId(startupId);
  if (sortOrder !== undefined) validOrder(sortOrder);
  return locked(client, tx => allocate(tx, startupId, false, sortOrder));
}
export async function placePublicStartup(startupId: string, client: Client = db) {
  validId(startupId);
  return locked(client, tx => allocate(tx, startupId, false, undefined, true));
}
export async function featureLatestLiveStartup(client: Client = db) {
  return locked(client, async tx => {
    const startup = await tx.startup.findFirst({ where: spotlightStartupWhere, orderBy: newestWallOrder, select: { id: true } });
    if (!startup) throw new FeaturedStartupError("There are no eligible startups for the Wall yet.");
    const optedIn = await tx.startup.findFirst({ where: { id: startup.id, ...wallStartupWhere }, select: { id: true } });
    const result = await allocate(tx, startup.id, true, undefined, !optedIn);
    return { startupId: startup.id, startupName: result.startupName, featuredUntil: result.featuredUntil! };
  });
}
export async function removeFeaturedEntry(where: { id: string } | { startupId: string }, client: Client = db) {
  validId("id" in where ? where.id : where.startupId);
  return locked(client, tx => tx.featuredStartup.deleteMany({ where }));
}
export async function setFeaturedEntryOrder(id: string, sortOrder: number, client: Client = db) {
  validId(id); validOrder(sortOrder);
  return locked(client, tx => tx.featuredStartup.update({ where: { id }, data: { sortOrder } }));
}
export async function reorderFeaturedEntries(ids: string[], client: Client = db) {
  if (!Array.isArray(ids)) throw new FeaturedStartupError("Invalid Wall order.");
  const requestedIds = new Set(ids);
  if (requestedIds.size !== ids.length) throw new FeaturedStartupError("Invalid Wall order.");
  ids.forEach(validId);
  return locked(client, async tx => {
    const entries = await tx.featuredStartup.findMany({ where: { OR: [{ featuredFrom: null }, { featuredUntil: null }, { featuredUntil: { gt: new Date() } }] }, select: { id: true, sortOrder: true } });
    if (entries.length !== ids.length || entries.some(entry => !requestedIds.has(entry.id))) throw new FeaturedStartupError("The featured list changed. Refresh and try again.");
    const currentOrder = new Map(entries.map(entry => [entry.id, entry.sortOrder]));
    for (const [sortOrder, id] of ids.entries()) {
      if (currentOrder.get(id) !== sortOrder) await tx.featuredStartup.update({ where: { id }, data: { sortOrder } });
    }
  });
}
