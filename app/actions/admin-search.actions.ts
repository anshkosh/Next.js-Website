"use server";
import { db } from "@/lib/db";
import { removedStartupIds } from "@/lib/removed-startups";
import { getStaffSession } from "@/lib/staff-session";
export async function searchAdmin(query: string) {
  const staff = await getStaffSession();
  const q = typeof query === "string" ? query.trim().slice(0, 80) : "";
  if (!staff || q.length < 2) return [];
  const contains = { contains: q, mode: "insensitive" as const };
  const [startups, users, comments] = await Promise.all([
    db.startup.findMany({where:{name:contains,id:{notIn:await removedStartupIds()}},select:{id:true,name:true},take:8}),
    staff.user.role === "admin" ? db.user.findMany({where:{OR:[{name:contains},{email:contains}]},select:{id:true,name:true},take:8}) : Promise.resolve([]),
    db.comment.findMany({where:{body:contains,deletedAt:null},select:{id:true,body:true},take:8})
  ]);
  return [
    ...startups.map(x=>({label:x.name,kind:"Startup",href:"/admin/startups?q="+encodeURIComponent(x.name)})),
    ...users.map(x=>({label:x.name,kind:"User",href:"/admin/users?q="+encodeURIComponent(x.name)})),
    ...comments.map(x=>({label:x.body.slice(0,80),kind:"Comment",href:"/admin/comments?q="+encodeURIComponent(x.body.slice(0,40))}))
  ];
}
