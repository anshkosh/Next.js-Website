"use server";
import { db } from "@/lib/db";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";
import { revalidatePath } from "next/cache";
export async function scheduleWall(id:string,from:string,until:string){
 const session=await getStaffSession({adminOnly:true});
 if(!session) return {error:"Admin access required."};
 const parse=(s:string)=>s && /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(s)?new Date(s+"+05:30"):null;
 const start=parse(from),end=parse(until);
 if((from&&(!start||!Number.isFinite(start.getTime())))||(until&&(!end||!Number.isFinite(end.getTime())))||(start&&end&&start>=end))return {error:"Enter a valid IST range."};
 try{const entry=await db.featuredStartup.update({where:{id},data:{featuredFrom:start,featuredUntil:end}});await recordStaffActivity(session.user,"Changed Startup Wall schedule",{kind:"startup",id:entry.startupId});revalidatePath("/admin/featured");revalidatePath("/startup-wall");return {success:true}}catch{return {error:"Could not save the schedule."}}
}
