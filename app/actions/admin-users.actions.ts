"use server";
import { db } from "@/lib/db";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";
import { revalidatePath } from "next/cache";
export async function manageUser(id: string, action: "ban" | "unban" | "delete" | "restore", reason: string, confirmedName: string) {
 const staff=await getStaffSession({adminOnly:true});
 if(!staff || !["ban","unban","delete","restore"].includes(action)) return {error:"Admin access required."};
 if(typeof reason!=="string" || reason.trim().length<5 || reason.length>500) return {error:"Enter a reason of 5 to 500 characters."};
 try {
 const result=await db.$transaction(async tx=>{
  const user=await tx.user.findUnique({where:{id}});
  if(!user || user.role!=="user" || user.id===staff.user.id || confirmedName!==user.name) return {error:"Confirm the name of an ordinary user."};
  if(action==="restore"){
   const removal=await tx.contentRemoval.findFirst({where:{kind:"USER",targetId:id,restoredAt:null},orderBy:{createdAt:"desc"}});
   if(!user.deletedAt || !removal) return {error:"No deletion to restore."};
   const snap=removal.snapshot as {banned:boolean;banReason:string|null;banExpires:string|null};
   await tx.user.update({where:{id},data:{deletedAt:null,banned:snap.banned,banReason:snap.banReason,banExpires:snap.banExpires?new Date(snap.banExpires):null}});
   await tx.contentRemoval.update({where:{id:removal.id},data:{restoredAt:new Date()}});
  }else{
   if(action==="unban" && await tx.moderationAccountBan.findFirst({where:{targetUserId:id,revokedAt:null,OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]}})) return {error:"Revoke the moderation ban from the Bans page first."};
   if(user.deletedAt) return {error:"Restore this account first."};
   if(action==="delete"){
    await tx.contentRemoval.create({data:{kind:"USER",targetId:id,actorId:staff.user.id,reason:reason.trim(),snapshot:{banned:user.banned,banReason:user.banReason,banExpires:user.banExpires?.toISOString()??null}}});
   }
   await tx.user.update({where:{id},data:{banned:action!=="unban",banReason:action==="unban"?null:reason.trim(),banExpires:null,deletedAt:action==="delete"?new Date():null}});
   if(action!=="unban") await tx.session.deleteMany({where:{userId:id}});
  }
  return {success:true};
 });
 if("success" in result) await recordStaffActivity(staff.user,{ban:"Banned user",unban:"Unbanned user",delete:"Deleted user account",restore:"Restored user account"}[action],{kind:"user",id},reason);
 revalidatePath("/admin/users"); return result;
 } catch { return {error:"Account change failed."}; }
}
