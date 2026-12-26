CREATE TABLE "StaffActivity" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" VARCHAR(80) NOT NULL,
    "target" VARCHAR(200) NOT NULL,
    "subjectId" TEXT,
    "detail" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StaffActivity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "StaffActivity_createdAt_idx" ON "StaffActivity"("createdAt" DESC);

CREATE INDEX "StaffActivity_subjectId_idx" ON "StaffActivity"("subjectId");
