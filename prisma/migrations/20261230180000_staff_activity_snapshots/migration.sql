-- Preserve audit context after staff or content records disappear.
ALTER TABLE "StaffActivity"
  ADD COLUMN "actorName" VARCHAR(200),
  ADD COLUMN "actorRole" VARCHAR(40),
  ADD COLUMN "subjectKind" VARCHAR(40),
  ADD COLUMN "itemId" TEXT;
