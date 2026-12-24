"use server";
import { db } from "@/lib/db";
import { getCurrentSession } from "@/lib/staff-session";
import { validToolKey } from "@/lib/founder-tool-keys";
import { Prisma } from "@prisma/client";
export async function saveFounderToolDraft(startupId:string,key:string,raw:string) {
 const session=await getCurrentSession();
 if(!session?.user.emailVerified || session.user.banned) return {error:"Sign in to save your work."};
 if(!validToolKey(key)||typeof raw!=="string"||raw.length>64000) return {error:"Invalid draft."};
 let data:unknown;
 try { data=JSON.parse(raw); } catch {return {error:"Invalid draft."};}
 if(data===null || typeof data!=="object") return {error:"Invalid draft."};
 try {
  const owner=await db.startup.findFirst({where:{id:startupId,founderId:session.user.id,status:{not:"SUSPENDED"}},select:{id:true}});
  if(!owner)return {error:"Startup access unavailable."};
  await db.founderToolDraft.upsert({where:{startupId_key:{startupId,key}},create:{startupId,key,data:data as Prisma.InputJsonValue},update:{data:data as Prisma.InputJsonValue}});
  return {success:true};
 } catch {return {error:"Draft could not be saved."};}
}
