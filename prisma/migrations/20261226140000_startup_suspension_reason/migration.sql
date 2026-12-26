-- Kept apart from adminNotes so that suspending a rejected listing does not lose its feedback.
ALTER TABLE "Startup" ADD COLUMN "suspensionReason" VARCHAR(500);
