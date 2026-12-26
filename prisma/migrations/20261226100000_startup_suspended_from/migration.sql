-- The status a startup had when staff suspended it, so lifting the suspension can put it back.
ALTER TABLE "Startup" ADD COLUMN "suspendedFrom" "StartupStatus";
