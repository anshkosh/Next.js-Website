import { z } from "zod";
import { updateStartupSchema } from "./validators/startup.schema";
import { startupMetadataFields } from "./startup-metadata";

export const STAFF_LISTING_FIELDS = [
  "tagline", "description", "categoryId", "prototypeStatus", "problemStatement",
  "solutionStatement", "targetAudience", "tractionEvidence", "city", "foundedYear",
] as const;
export type StaffListingField = typeof STAFF_LISTING_FIELDS[number];
export type StaffListingValues = Record<StaffListingField, string>;

type ListingRecord = { [field in Exclude<StaffListingField, "city" | "foundedYear">]: string | null } & { metadata: unknown };

export function staffListingValues(startup: ListingRecord): StaffListingValues {
  const metadata = startupMetadataFields(startup.metadata);
  return Object.fromEntries(STAFF_LISTING_FIELDS.map(field => [
    field, field === "city" || field === "foundedYear" ? String(metadata[field]) : startup[field] ?? "",
  ])) as StaffListingValues;
}

// Each change carries the text the admin saw, so a newer edit is never overwritten.
export const staffListingChangesSchema = z.partialRecord(z.enum(STAFF_LISTING_FIELDS), z.object({ from: z.string(), to: z.string().trim() }))
  .refine(changes => Object.keys(changes).length > 0);

/** Only the changed fields are checked: an older listing may not meet today's rules elsewhere. */
export function staffListingPatch(id: string, changes: z.infer<typeof staffListingChangesSchema>) {
  const { city, foundedYear, ...columns } = Object.fromEntries(Object.entries(changes).map(([field, change]) => [field, change!.to]));
  const year = Number(foundedYear);
  if (foundedYear !== undefined && !(Number.isInteger(year) && year >= 1900 && year <= new Date().getFullYear())) {
    return { success: false as const, error: "Enter a founding year between 1900 and this year." };
  }
  const metadata = { ...(city !== undefined ? { city } : {}), ...(foundedYear !== undefined ? { foundedYear: year } : {}) };
  const parsed = updateStartupSchema.safeParse({ ...columns, id, ...(Object.keys(metadata).length ? { metadata } : {}) });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { success: false as const, error: `${issue.path.join(".")}: ${issue.message}` };
  }
  const { id: _id, ...patch } = parsed.data;
  void _id;
  return { success: true as const, patch };
}
