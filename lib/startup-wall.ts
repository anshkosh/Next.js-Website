import { publicStartupWhere } from "./startup-visibility";
import type { Prisma } from "@prisma/client";

// Published fields are approved; pending revisions never enter this projection.
export const wallStartupWhere = {
  ...publicStartupWhere, wallOptIn: true,
  OR: [{ wallImageUrl: { not: "" } }, { logoUrl: { not: "" } }],
} satisfies Prisma.StartupWhereInput;

// null = no admin decision; true = admin placement; false = founder withdrawal.
export const adminWallStartupWhere = {
  ...publicStartupWhere,
  wallOptIn: false,
  logoUrl: { not: "" },
  OR: [{ wallAdminPlacement: null }, { wallAdminPlacement: true }],
} satisfies Prisma.StartupWhereInput;

// A logo can be placed by staff unless the founder explicitly withdrew it.
export const eligibleWallStartupWhere = {
  OR: [wallStartupWhere, adminWallStartupWhere],
} satisfies Prisma.StartupWhereInput;

export const liveWallCandidateWhere = publicStartupWhere;
export const spotlightStartupWhere = { ...eligibleWallStartupWhere, logoUrl: { not: "" } } satisfies Prisma.StartupWhereInput;
// Listing reviews can change reviewedAt without changing the publication date.
export const newestWallOrder = [
  { publishedAt: { sort: "desc", nulls: "last" } },
  { createdAt: "desc" }, { id: "desc" },
] satisfies Prisma.StartupOrderByWithRelationInput[];

export const visibleWallStartupWhere = {
  OR: [wallStartupWhere, { ...publicStartupWhere, wallAdminPlacement: true, logoUrl: { not: "" } }],
} satisfies Prisma.StartupWhereInput;

export function orderWallTiles<T extends { id: string; featuredEntry: { sortOrder: number; featuredUntil: Date | null } | null }>(rows: T[], now = new Date()) {
  const active = (row: T) => !!row.featuredEntry && (!row.featuredEntry.featuredUntil || row.featuredEntry.featuredUntil > now);
  return [...rows].sort((a, b) => Number(active(b)) - Number(active(a)) ||
    Number(active(b) && !!b.featuredEntry?.featuredUntil) - Number(active(a) && !!a.featuredEntry?.featuredUntil) ||
    (active(a) && active(b) ? a.featuredEntry!.sortOrder - b.featuredEntry!.sortOrder : 0));
}
