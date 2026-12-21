ALTER TABLE "Startup"
  ADD COLUMN "featured_from" TIMESTAMP(3),
  ADD COLUMN "featured_until" TIMESTAMP(3),
  ADD COLUMN "priority_review" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "priority_review_at" TIMESTAMP(3);
CREATE INDEX "Startup_featured_until_idx" ON "Startup"("featured_until");
