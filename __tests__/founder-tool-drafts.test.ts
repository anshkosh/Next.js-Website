import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({session:vi.fn(),owner:vi.fn(),save:vi.fn()}));
vi.mock("@/lib/staff-session",()=>({getCurrentSession:mocks.session}));
vi.mock("@/lib/db",()=>({db:{startup:{findFirst:mocks.owner},founderToolDraft:{upsert:mocks.save}}}));
import { saveFounderToolDraft } from "@/app/actions/founder-tool-drafts.actions";
import { calculateRunway } from "@/lib/founder-toolkit";
beforeEach(()=>{vi.resetAllMocks();mocks.session.mockResolvedValue({user:{id:"owner",emailVerified:true,banned:false}});mocks.owner.mockResolvedValue({id:"startup"});mocks.save.mockResolvedValue({})});
describe("connected tool drafts",()=>{
 it("requires a verified owner and validates the tool key",async()=>{
  expect(await saveFounderToolDraft("startup","unknown","{}")).toHaveProperty("error");
  mocks.session.mockResolvedValue({user:{id:"other",emailVerified:false}});
  expect(await saveFounderToolDraft("startup","anshkosh-mvp-v1","{}")).toHaveProperty("error");
  expect(mocks.save).not.toHaveBeenCalled();
 });
 it("never saves to another founder's startup",async()=>{
  mocks.owner.mockResolvedValue(null);
  expect(await saveFounderToolDraft("startup","anshkosh-mvp-v1","{}")).toHaveProperty("error");
  expect(mocks.owner).toHaveBeenCalledWith(expect.objectContaining({where:expect.objectContaining({founderId:"owner"})}));
  expect(mocks.save).not.toHaveBeenCalled();
 });
 it("upserts each tool independently",async()=>{
  expect(await saveFounderToolDraft("startup","anshkosh-mvp-v1",'{"features":[]}')).toEqual({success:true});
  expect(mocks.save).toHaveBeenCalledWith(expect.objectContaining({where:{startupId_key:{startupId:"startup",key:"anshkosh-mvp-v1"}}}));
 });
});
it("includes incoming cash only if the startup reaches its arrival month",()=>{
 const base={cash:"600000",expenses:"150000",revenue:"50000",adjustment:"0",incomingAmount:"200000",incomingMonth:"3"};
 const result=calculateRunway(base);
 expect(result).toMatchObject({months:8});
 if(!("error" in result))expect(result.balances[2].balance).toBe(500000);
 expect(calculateRunway({...base,incomingMonth:"9"})).toMatchObject({months:6});
 expect(calculateRunway({...base,incomingMonth:"13"})).toHaveProperty("error");
});
