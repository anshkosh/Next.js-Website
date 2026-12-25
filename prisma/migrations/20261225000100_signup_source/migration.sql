CREATE TABLE "SignupSource" (
 "userId" TEXT NOT NULL, "source" TEXT, "medium" TEXT, "campaign" TEXT, "referrerHost" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "SignupSource_pkey" PRIMARY KEY ("userId")
);

-- On the live server, the dashboard's totals function counts accounts by first source. It may read only these columns.
DO $$ BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = 'anshkosh_dashboard_reader') THEN
    GRANT SELECT ("userId", "source", "referrerHost") ON "SignupSource" TO anshkosh_dashboard_reader;
  END IF;
END $$;
