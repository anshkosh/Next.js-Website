-- Restricted records outlive the application rows. Use a migration owner distinct
-- from the runtime role. The application has no read or write API for evidence.
BEGIN;
CREATE SCHEMA anshkosh_retention;
REVOKE ALL ON SCHEMA anshkosh_retention FROM PUBLIC;
CREATE TABLE anshkosh_retention.record (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  kind text NOT NULL,
  subject_id text NOT NULL,
  evidence jsonb NOT NULL,
  media_keys text[] NOT NULL DEFAULT '{}',
  recorded_at timestamptz NOT NULL DEFAULT statement_timestamp(),
  expires_at timestamptz NOT NULL DEFAULT statement_timestamp() + interval '4320 hours',
  hold_until timestamptz,
  hold_reference text,
  CHECK (expires_at >= recorded_at + interval '4320 hours'),
  CHECK (hold_until IS NULL OR length(btrim(coalesce(hold_reference, ''))) > 0)
);
REVOKE ALL ON anshkosh_retention.record FROM PUBLIC;
CREATE INDEX ON anshkosh_retention.record (expires_at);
CREATE INDEX ON anshkosh_retention.record (kind, subject_id);
CREATE INDEX ON anshkosh_retention.record USING gin (media_keys);

-- Capture only registration identity. Never archive passwords, sessions, 2FA,
-- profile dates of birth or linked provider credentials.
CREATE FUNCTION anshkosh_retention.registration() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  INSERT INTO anshkosh_retention.record(kind, subject_id, evidence)
  VALUES ('REGISTRATION', OLD.id, jsonb_build_object('name', OLD.name, 'email', OLD.email,
    'createdAt', OLD."createdAt", 'emailVerified', OLD."emailVerified"));
  RETURN OLD;
END $$;
CREATE TRIGGER retain_cancelled_registration BEFORE DELETE ON public."User"
FOR EACH ROW EXECUTE FUNCTION anshkosh_retention.registration();

-- Record staff takedowns at removal, before a later purge, edit or cascade.
-- A founder's own ordinary removal is not a moderation takedown.
CREATE FUNCTION anshkosh_retention.removal() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  category text;
  target text;
  event jsonb;
  item jsonb;
  keys text[] := '{}';
BEGIN
  IF TG_TABLE_NAME = 'ContentRemoval' THEN
    category := NEW.kind;
    target := NEW."targetId";
    event := to_jsonb(NEW);
    IF category = 'STARTUP' AND EXISTS (
      SELECT FROM public."Startup" WHERE id = target AND "founderId" = NEW."actorId"
    ) THEN RETURN NEW; END IF;
  ELSIF TG_TABLE_NAME = 'Startup' THEN
    category := 'STARTUP';
    target := NEW.id;
    event := jsonb_build_object('reason', NEW."suspensionReason", 'priorStatus', OLD.status);
  ELSIF TG_TABLE_NAME = 'Comment' THEN
    category := 'COMMENT';
    target := NEW.id;
    item := to_jsonb(OLD) - ARRAY['pendingReply','pendingRepliedBy'];
    event := jsonb_build_object('actor', coalesce(NEW."deletedBy", NEW."reviewedBy"),
      'reason', coalesce(NEW."deletionReason", NEW."reviewNote"));
  ELSE
    category := 'UPDATE';
    target := NEW.id;
    item := to_jsonb(OLD);
    event := jsonb_build_object('priorStatus', OLD.status);
  END IF;

  IF category = 'STARTUP' THEN
    SELECT jsonb_build_object(
      'profile', (to_jsonb(s) - ARRAY['searchVector','startupPhone','adminNotes','metadata']) ||
        jsonb_build_object('metadata', CASE WHEN s.metadata->>'pitchDeckVisibility' = 'private'
          THEN s.metadata - 'pitchDeckUrl' ELSE s.metadata END),
      'founders', (SELECT jsonb_agg(f) FROM public."StartupFounder" f WHERE f."startupId" = target),
      'updates', (SELECT jsonb_agg(u) FROM public."StartupUpdate" u WHERE u."startupId" = target AND u.status = 'APPROVED'),
      'comments', (SELECT jsonb_agg(to_jsonb(c) - ARRAY['pendingReply','pendingRepliedBy'])
        FROM public."Comment" c WHERE c."startupId" = target AND c.status = 'APPROVED' AND c."deletedAt" IS NULL),
      'journals', (SELECT jsonb_agg(j) FROM public."FounderJournalEntry" j WHERE j."startupId" = target
        AND j.visibility = 'PUBLIC' AND j."approvedAt" IS NOT NULL AND j."publishedAt" <= now())
    ) INTO item FROM public."Startup" s WHERE s.id = target;
  ELSIF category = 'JOURNAL' THEN
    IF NEW.snapshot->>'visibility' IS DISTINCT FROM 'PUBLIC' THEN RETURN NEW; END IF;
    SELECT to_jsonb(j) INTO item FROM public."FounderJournalEntry" j WHERE j.id = target;
  ELSIF category = 'UPDATE' AND item IS NULL THEN
    -- The status trigger already preserved the approved version in this transaction.
    IF NEW.snapshot->>'status' = 'APPROVED' THEN
      UPDATE anshkosh_retention.record SET evidence = evidence || jsonb_build_object('removal', event)
      WHERE kind = category AND subject_id = target AND xmin = pg_current_xact_id()::xid;
      IF FOUND THEN RETURN NEW; END IF;
    END IF;
    SELECT to_jsonb(u) INTO item FROM public."StartupUpdate" u WHERE u.id = target;
  END IF;
  IF item IS NULL THEN RAISE EXCEPTION 'Missing removal record for %', category; END IF;

  -- Retain references only to recorded uploads, never an arbitrary external URL.
  IF category <> 'COMMENT' THEN
    SELECT coalesce(array_agg(DISTINCT m.key), '{}') INTO keys
    FROM regexp_matches(item::text, '"(?:/api/uploads/serve/)?((?:logos|gallery|founders|pitch-decks|update-images|founder-journal)/[a-zA-Z0-9._/-]+)"', 'g') AS match(parts)
    JOIN public."MediaUpload" m ON m.key = parts[1];
  END IF;
  INSERT INTO anshkosh_retention.record(kind, subject_id, evidence, media_keys)
  VALUES (category, target, jsonb_build_object('event', event, 'item', item), keys);
  RETURN NEW;
END $$;

CREATE TRIGGER retain_staff_removal AFTER INSERT ON public."ContentRemoval"
FOR EACH ROW WHEN (NEW.kind IN ('STARTUP','UPDATE','JOURNAL'))
EXECUTE FUNCTION anshkosh_retention.removal();
CREATE TRIGGER retain_direct_suspension AFTER UPDATE ON public."Startup"
FOR EACH ROW WHEN (OLD.status <> 'SUSPENDED' AND NEW.status = 'SUSPENDED' AND NEW."suspendedFrom" IS NOT NULL)
EXECUTE FUNCTION anshkosh_retention.removal();
CREATE TRIGGER retain_comment_moderation AFTER UPDATE ON public."Comment"
FOR EACH ROW WHEN ((OLD."deletedAt" IS NULL AND NEW."deletedAt" IS NOT NULL) OR
  (OLD.status <> 'REJECTED' AND NEW.status = 'REJECTED' AND (OLD.status = 'APPROVED' OR NEW."reviewedBy" IS NOT NULL)))
EXECUTE FUNCTION anshkosh_retention.removal();

CREATE TRIGGER retain_update_moderation AFTER UPDATE ON public."StartupUpdate"
FOR EACH ROW WHEN (OLD.status = 'APPROVED' AND NEW.status = 'REJECTED')
EXECUTE FUNCTION anshkosh_retention.removal();

-- Workers can only check a queued upload or purge records past both deadlines.
CREATE FUNCTION public.queued_upload_held(upload_id text) RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (
    SELECT FROM public."MediaUpload" m JOIN anshkosh_retention.record r ON r.media_keys @> ARRAY[m.key]
    WHERE m.id = upload_id AND m."erasureRequestedAt" IS NOT NULL
      AND greatest(r.expires_at, r.hold_until) > statement_timestamp()
  );
$$;
CREATE FUNCTION public.erase_expired_retention() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE erased integer;
BEGIN
  DELETE FROM anshkosh_retention.record WHERE id IN (
    SELECT id FROM anshkosh_retention.record WHERE expires_at <= statement_timestamp()
      AND (hold_until IS NULL OR hold_until <= statement_timestamp())
    ORDER BY expires_at LIMIT 500 FOR UPDATE SKIP LOCKED
  );
  GET DIAGNOSTICS erased = ROW_COUNT;
  RETURN erased;
END $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA anshkosh_retention FROM PUBLIC;
REVOKE ALL ON FUNCTION public.queued_upload_held(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.erase_expired_retention() FROM PUBLIC;
COMMIT;
