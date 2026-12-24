import { beforeEach, describe, expect, it, vi } from "vitest";
const m=vi.hoisted(()=>({inviteFind:vi.fn(),inviteUpsert:vi.fn(),signupUpsert:vi.fn(),count:vi.fn()}));
vi.mock("@/lib/db",()=>({db:{referralInvite:{findUnique:m.inviteFind,upsert:m.inviteUpsert},referralSignup:{upsert:m.signupUpsert,count:m.count}}}));
import { recordReferral, referralOverview, validInviteCode } from "@/lib/referrals";
import { featuredDaysRemaining } from "@/lib/founder-services";
const code="a".repeat(48);
beforeEach(()=>{vi.resetAllMocks()});
describe("referral attribution",()=>{
 it("rejects malformed codes and self referrals",async()=>{
  expect(validInviteCode("short")).toBe(false);
  await recordReferral("new","short");expect(m.inviteFind).not.toHaveBeenCalled();
  m.inviteFind.mockResolvedValue({id:"invite",userId:"new"});
  await recordReferral("new",code);expect(m.signupUpsert).not.toHaveBeenCalled();
 });
 it("records each new user once without changing prior attribution",async()=>{
  m.inviteFind.mockResolvedValue({id:"invite",userId:"owner"});
  await recordReferral("new",code);
  expect(m.signupUpsert).toHaveBeenCalledWith({where:{userId:"new"},create:{userId:"new",inviteId:"invite"},update:{}});
 });
 it("counts verified active accounts only",async()=>{
  m.inviteUpsert.mockResolvedValue({id:"invite",code});m.count.mockResolvedValue(3);
  expect(await referralOverview("owner")).toMatchObject({count:3});
  expect(m.count).toHaveBeenCalledWith({where:{inviteId:"invite",user:{emailVerified:true,banned:false,deletedAt:null}}});
 });
 it("does not block registration if attribution storage fails",async()=>{
  m.inviteFind.mockRejectedValue(new Error("unavailable"));
  await expect(recordReferral("new",code)).resolves.toBeUndefined();
 });
});
it("shows only active paid placement days, rounded up",()=>{
 const now=new Date("2026-12-24T00:00:00Z");
 expect(featuredDaysRemaining({featuredFrom:now,featuredUntil:new Date("2026-12-25T01:00:00Z")},now)).toBe(2);
 expect(featuredDaysRemaining({featuredFrom:new Date("2026-12-25T00:00:00Z"),featuredUntil:new Date("2026-12-26T00:00:00Z")},now)).toBe(0);
 expect(featuredDaysRemaining({featuredFrom:now,featuredUntil:now},now)).toBe(0);
});
