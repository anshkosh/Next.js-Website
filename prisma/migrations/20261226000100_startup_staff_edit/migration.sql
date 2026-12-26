CREATE TABLE "StartupStaffEdit" (
 "id" TEXT NOT NULL, "startupId" TEXT NOT NULL, "actorId" TEXT, "before" JSONB NOT NULL, "after" JSONB NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "StartupStaffEdit_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "StartupStaffEdit_startupId_fkey" FOREIGN KEY ("startupId") REFERENCES "Startup"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "StartupStaffEdit_startupId_createdAt_idx" ON "StartupStaffEdit"("startupId", "createdAt" DESC);
