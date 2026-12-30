// Run by an authorized operator with the production database connection and staff ID.
// Defaults to a read-only preview. Never run automatically during deployment.
import { PrismaClient, type Prisma } from "@prisma/client";

const db = new PrismaClient();
const copy = "Hitchens AI is live on iPhone and on Android in India. Adults can try sample conversations in Hindi and Hinglish before downloading. Personalised coaching is available with Hitchens Plus.";
const links = "iPhone: https://apps.apple.com/in/app/hitchens-ai-dating-coach/id6835961158\nAndroid (India): https://play.google.com/store/apps/details?id=com.hitchens.dating";

async function main() {
  const row = await db.startup.findUnique({ where: { slug: "hitchens-ai" } });
  if (!row || row.name !== "Hitchens AI" || row.status !== "LIVE") throw new Error("Expected live Hitchens AI listing");
  const replaceBeta = (value: string | null) => {
    if (!value) throw new Error("Expected existing listing text");
    const sentences = value.split(/(?<=[.!?])\s+|\n+/);
    let replaced = 0;
    const result = sentences.map(sentence => {
      if (/\b(testing|tested|closed beta|invite-only beta)\b/i.test(sentence)) { replaced++; return copy; }
      return sentence;
    }).join(" ");
    if (replaced !== 1) throw new Error("Expected one beta sentence; review manually");
    return result;
  };
  const description = `${replaceBeta(row.description)}\n\n${links}`;
  const tractionEvidence = replaceBeta(row.tractionEvidence);
  if (!process.argv.includes("--apply")) { console.log("Preview validated for Hitchens AI. Supply --apply and STAFF_ACTOR_ID to save."); return; }
  const actorId = process.env.STAFF_ACTOR_ID;
  if (!actorId) throw new Error("STAFF_ACTOR_ID required");
  await db.$transaction(async tx => {
    await tx.$queryRaw`SELECT id FROM "Startup" WHERE id = ${row.id} FOR UPDATE`;
    const revision = await tx.startupRevision.findUnique({ where: { startupId: row.id } });
    if (revision?.status === "PENDING_REVIEW") throw new Error("Review the pending founder revision first");
    const actor = await tx.user.findUnique({ where: { id: actorId }, select: { role: true, name: true } });
    if (actor?.role !== "admin") throw new Error("An admin actor is required");
    const result = await tx.startup.updateMany({ where: { id: row.id, updatedAt: row.updatedAt }, data: { description, tractionEvidence, prototypeStatus: "Launched and serving customers" } });
    if (result.count !== 1) throw new Error("Listing changed; review again");
    if (revision) await tx.startupRevision.update({ where: { startupId: row.id }, data: { data: {
      ...(revision.data as Prisma.JsonObject), description, tractionEvidence, prototypeStatus: "Launched and serving customers",
    } as Prisma.InputJsonObject } });
    await tx.startupStaffEdit.create({ data: { startupId: row.id, actorId, before: { description: row.description, tractionEvidence: row.tractionEvidence, prototypeStatus: row.prototypeStatus }, after: { description, tractionEvidence, prototypeStatus: "Launched and serving customers" } } });
    await tx.staffActivity.create({ data: { actorId, actorName: actor.name, actorRole: actor.role, subjectKind: "startup", itemId: row.id, action: "Edited listing", target: row.name, subjectId: row.id, detail: "Hitchens AI launch status and store links" } });
  });
  console.log("Hitchens AI updated. Revalidate the public listing cache if required.");
}
main().finally(() => db.$disconnect());
