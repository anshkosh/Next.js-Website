"use server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";
import { staffActivityDiff } from "@/lib/staff-activity-diff";
import { mergeStartupMetadata } from "@/lib/startup-metadata";
import { startupIdSchema } from "@/lib/validators/id.schema";
import { revalidateSavedPath } from "@/lib/cache-after-save";
import { staffListingChangesSchema, staffListingPatch, staffListingValues, type StaffListingField, type StaffListingValues } from "@/lib/staff-listing-edit";

export async function saveStaffListingEdit(id: string, input: unknown): Promise<{ success: true; values: StaffListingValues } | { error: string }> {
  const session = await getStaffSession({ adminOnly: true });
  if (!session) return { error: "Unauthorized. Admin role required." };
  const changes = staffListingChangesSchema.safeParse(input);
  if (!startupIdSchema.safeParse(id).success || !changes.success) return { error: "Change at least one field before saving." };
  const checked = staffListingPatch(id, changes.data);
  if (!checked.success) return { error: checked.error };
  const { metadata, ...columns } = checked.patch;
  try {
    const result = await db.$transaction(async tx => {
      // The same lock founder revisions take, so neither can overwrite the other.
      await tx.$queryRaw`SELECT id FROM "Startup" WHERE id = ${id} FOR UPDATE`;
      const current = await tx.startup.findUnique({ where: { id } });
      if (!current || current.status !== "LIVE") return { error: "Only published listings can be edited here." };
      const revision = await tx.startupRevision.findUnique({ where: { startupId: id } });
      if (revision?.status === "PENDING_REVIEW") return { error: "The founder has changes waiting for review. Review those first." };
      const values = staffListingValues(current);
      const entries = Object.entries(changes.data) as [StaffListingField, { from: string; to: string }][];
      if (entries.some(([field, change]) => values[field] !== change.from)) return { error: "This listing changed since you opened it. Reload and try again." };

      const categoryIds = changes.data.categoryId ? [changes.data.categoryId.from, changes.data.categoryId.to] : [];
      const categories = categoryIds.length ? await tx.category.findMany({ where: { id: { in: categoryIds } }, select: { id: true, name: true } }) : [];
      const diff = staffActivityDiff(changes.data, new Map(categories.map(category => [category.id, category.name])));
      const updated = await tx.startup.update({ where: { id }, data: {
        ...columns, ...(metadata ? { metadata: mergeStartupMetadata(current.metadata, metadata) } : {}),
      } });
      // A rejected revision refills the founder's form, so it must carry the same text.
      if (revision) {
        const data = revision.data as Prisma.JsonObject;
        await tx.startupRevision.update({ where: { startupId: id }, data: { data: {
          ...data, ...columns, ...(metadata ? { metadata: mergeStartupMetadata(data.metadata, metadata) } : {}),
        } as Prisma.InputJsonObject } });
      }
      await tx.startupStaffEdit.create({ data: {
        startupId: id, actorId: session.user.id,
        before: Object.fromEntries(entries.map(([field, change]) => [field, change.from])),
        after: Object.fromEntries(entries.map(([field, change]) => [field, change.to])),
      } });
      return { slug: current.slug, values: staffListingValues(updated), diff };
    });
    if ("error" in result) return { error: result.error! };
    await recordStaffActivity(session.user, "Edited listing", { kind: "startup", id }, result.diff);
    for (const path of ["/", "/discover", "/categories", "/startup-wall", "/dashboard", "/admin/startups", `/startups/${result.slug}`]) revalidateSavedPath(path);
    return { success: true, values: result.values };
  } catch (error) {
    logger.error("Staff listing edit failed", error);
    return { error: "The listing could not be saved. Try again." };
  }
}
