import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

// Removal keeps the row, marked SUSPENDED, so it can be restored. Lists and counts leave these ids out.
export async function removedStartupIds(client: Pick<Prisma.TransactionClient, "contentRemoval"> = db): Promise<string[]> {
  const rows = await client.contentRemoval.findMany({ where: { kind: "STARTUP", restoredAt: null }, select: { targetId: true } });
  return rows.map(row => row.targetId);
}
