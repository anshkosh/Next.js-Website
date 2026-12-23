-- Existing subscribers remain unsynced until the owner explicitly runs the backfill.
ALTER TABLE "NewsletterSubscriber"
  ADD COLUMN "brevoSyncState" TEXT,
  ADD COLUMN "brevoSyncAttempts" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "brevoNextAttemptAt" TIMESTAMP(3);
CREATE INDEX "NewsletterSubscriber_brevo_sync_idx"
  ON "NewsletterSubscriber"("brevoSyncState", "brevoNextAttemptAt");
