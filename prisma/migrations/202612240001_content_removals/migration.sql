CREATE TABLE "ContentRemoval" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "kind" TEXT NOT NULL,
  "targetId" TEXT NOT NULL,
  "actorId" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "snapshot" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "restoredAt" TIMESTAMP(3)
);
CREATE INDEX "ContentRemoval_kind_targetId_restoredAt_idx" ON "ContentRemoval"("kind","targetId","restoredAt");
