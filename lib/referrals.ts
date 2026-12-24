import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { absoluteUrl } from "@/lib/seo";
export const REFERRAL_COOKIE="anshkosh_invite";
export const validInviteCode=(code:unknown):code is string=>typeof code==="string" && /^[a-f0-9]{48}$/.test(code);
export async function referralOverview(userId:string){
 const invite=await db.referralInvite.upsert({where:{userId},create:{userId,code:randomBytes(24).toString("hex")},update:{}});
 const count=await db.referralSignup.count({where:{inviteId:invite.id,user:{emailVerified:true,banned:false,deletedAt:null}}});
 return {url:absoluteUrl("/invite/"+invite.code),count};
}
// Called once when the account is created. The unique user ID prevents double attribution.
export async function recordReferral(userId:string,code:unknown){
 if(!validInviteCode(code))return;
 try{
  const invite=await db.referralInvite.findUnique({where:{code},select:{id:true,userId:true}});
  if(!invite||invite.userId===userId)return;
  await db.referralSignup.upsert({where:{userId},create:{userId,inviteId:invite.id},update:{}});
 }catch{ /* Attribution must never prevent account creation. */ }
}
