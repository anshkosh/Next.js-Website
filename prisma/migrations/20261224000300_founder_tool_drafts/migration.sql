CREATE TABLE "FounderToolDraft" (
  "startupId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "data" JSONB NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FounderToolDraft_pkey" PRIMARY KEY ("startupId", "key"),
  CONSTRAINT "FounderToolDraft_startupId_fkey" FOREIGN KEY ("startupId") REFERENCES "Startup"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
