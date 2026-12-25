CREATE TABLE "SignupSource" (
 "userId" TEXT NOT NULL, "source" TEXT, "medium" TEXT, "campaign" TEXT, "referrerHost" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "SignupSource_pkey" PRIMARY KEY ("userId")
);
