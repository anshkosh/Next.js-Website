import { beforeEach, expect, it, vi } from "vitest";
const m=vi.hoisted(()=>({current:vi.fn(),old:vi.fn()}));
vi.mock("@/lib/db",()=>({db:{startup:{findUnique:m.current},slugRedirect:{findUnique:m.old}}}));
import { preflightStartupSlug } from "@/lib/startup-route-preflight";
beforeEach(()=>vi.resetAllMocks());
it("keeps hidden current slugs from redirecting to another startup",async()=>{
 m.current.mockResolvedValueOnce(null).mockResolvedValueOnce({id:"hidden"});
 expect(await preflightStartupSlug("hidden")).toEqual({kind:"missing"});expect(m.old).not.toHaveBeenCalled();
});
it("redirects only to a publicly visible startup",async()=>{
 m.current.mockResolvedValue(null);m.old.mockResolvedValue({startup:{slug:"new",status:"LIVE",founder:{founderMode:true}}});
 expect(await preflightStartupSlug("old")).toEqual({kind:"redirect",slug:"new"});
 m.old.mockResolvedValue({startup:{slug:"new",status:"LIVE",founder:{founderMode:false}}});
 expect(await preflightStartupSlug("old")).toEqual({kind:"missing"});
});
