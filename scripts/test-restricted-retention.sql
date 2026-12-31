-- Run only against a disposable, migrated PostgreSQL test database.
BEGIN;
INSERT INTO "User" (id,name,email,"dateOfBirth","updatedAt")
VALUES ('p0-u','Member','member@example.test','2000-01-01',now());
INSERT INTO "Category" (id,name,slug,"updatedAt") VALUES ('p0-cat','P0','p0',now());
INSERT INTO "Startup" (id,"founderId","categoryId",name,slug,tagline,description,"websiteUrl","founderName","logoUrl","updatedAt",status)
VALUES ('p0-s','p0-u','p0-cat','Sample','p0','Test','Public profile','https://example.test','Member','/api/uploads/serve/logos/p0.webp',now(),'LIVE');
INSERT INTO "MediaUpload" (id,"userId",key,bytes) VALUES ('p0-media','p0-u','logos/p0.webp',12);
INSERT INTO "Comment" (id,"startupId","authorName","authorEmail",body,status,"updatedAt")
VALUES ('p0-comment','p0-s','Person','person@example.test','Public comment','APPROVED',now());
UPDATE "Comment" SET status='REJECTED',"reviewedBy"='staff' WHERE id='p0-comment';
INSERT INTO "StartupUpdate" (id,"startupId",title,body,"updatedAt",status)
VALUES ('p0-up','p0-s','Title','Original text',now(),'APPROVED');
UPDATE "StartupUpdate" SET status='REJECTED' WHERE id='p0-up';
INSERT INTO "FounderJournalEntry" (id,"authorId",title,body,"updatedAt")
VALUES ('p0-j','p0-u','Title','Published entry',now());
INSERT INTO "ContentRemoval" (id,kind,"targetId","actorId",reason,snapshot) VALUES
  ('p0-owner','STARTUP','p0-s','p0-u','Owner requested removal','{}'),
  ('p0-staff','STARTUP','p0-s','staff','Moderation decision','{}'),
  ('p0-up-event','UPDATE','p0-up','staff','Moderation decision','{"status":"APPROVED"}'),
  ('p0-j-event','JOURNAL','p0-j','staff','Moderation decision','{"visibility":"PUBLIC"}');
DELETE FROM "FounderJournalEntry" WHERE id='p0-j';
DELETE FROM "Startup" WHERE id='p0-s';
DELETE FROM "User" WHERE id='p0-u';
UPDATE "MediaUpload" SET "erasureRequestedAt"=now() WHERE id='p0-media';

DO $$
BEGIN
  IF (SELECT count(*) FROM anshkosh_retention.record WHERE subject_id LIKE 'p0-%') <> 5
    OR NOT public.queued_upload_held('p0-media')
    OR public.queued_upload_held('p0-unknown')
    OR NOT EXISTS (SELECT FROM anshkosh_retention.record WHERE subject_id='p0-u'
      AND evidence->>'email'='member@example.test' AND NOT evidence ? 'dateOfBirth'
      AND expires_at - recorded_at = interval '180 days')
    OR NOT EXISTS (SELECT FROM anshkosh_retention.record WHERE subject_id='p0-up'
      AND evidence#>>'{item,body}'='Original text' AND evidence#>>'{removal,actorId}'='staff')
    THEN RAISE EXCEPTION 'Missing preservation or excess private data'; END IF;
END $$;

-- Simulate time passing with one extended, documented hold.
UPDATE anshkosh_retention.record SET recorded_at=now()-interval '182 days', expires_at=now()-interval '1 day'
WHERE subject_id LIKE 'p0-%';
UPDATE anshkosh_retention.record SET hold_until=now()+interval '1 day', hold_reference='test order' WHERE subject_id='p0-s';
CREATE ROLE p0_runtime;
DO $$
BEGIN
  IF has_function_privilege('p0_runtime', 'public.queued_upload_held(text)', 'EXECUTE')
    OR has_function_privilege('p0_runtime', 'public.erase_expired_retention()', 'EXECUTE')
    THEN RAISE EXCEPTION 'Maintenance functions must not be public'; END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.queued_upload_held(text), public.erase_expired_retention() TO p0_runtime;
SET LOCAL ROLE p0_runtime;
DO $$
BEGIN
  IF has_schema_privilege(current_user,'anshkosh_retention','USAGE')
    OR public.erase_expired_retention() <> 4 OR NOT public.queued_upload_held('p0-media')
    THEN RAISE EXCEPTION 'Improper access or lost hold'; END IF;
END $$;
RESET ROLE;
UPDATE anshkosh_retention.record SET hold_until=NULL WHERE subject_id='p0-s';
DO $$
BEGIN
  IF public.queued_upload_held('p0-media') OR public.erase_expired_retention() <> 1
    THEN RAISE EXCEPTION 'Expired records or media remained held'; END IF;
END $$;
ROLLBACK;
