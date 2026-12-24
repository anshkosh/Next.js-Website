CREATE TABLE "ReferralInvite" (
 "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "code" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ReferralInvite_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ReferralInvite_userId_key" ON "ReferralInvite"("userId");
CREATE UNIQUE INDEX "ReferralInvite_code_key" ON "ReferralInvite"("code");
CREATE TABLE "ReferralSignup" (
 "userId" TEXT NOT NULL, "inviteId" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "ReferralSignup_pkey" PRIMARY KEY ("userId")
);
CREATE INDEX "ReferralSignup_inviteId_idx" ON "ReferralSignup"("inviteId");
ALTER TABLE "ReferralInvite" ADD CONSTRAINT "ReferralInvite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id");
ALTER TABLE "ReferralSignup" ADD CONSTRAINT "ReferralSignup_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id");
ALTER TABLE "ReferralSignup" ADD CONSTRAINT "ReferralSignup_inviteId_fkey" FOREIGN KEY ("inviteId") REFERENCES "ReferralInvite"("id");
