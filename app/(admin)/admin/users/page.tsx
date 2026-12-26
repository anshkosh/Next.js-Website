import Link from "next/link";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/staff-session";
import AdminTabs from "@/components/admin/AdminTabs";
import UserControls from "./UserControls";
export const metadata={title:"Users | Anshkosh Admin"};
export const dynamic="force-dynamic";
export default async function UsersPage({searchParams}:{searchParams:Promise<{q?:string;page?:string}>}){
 const session=await requireStaffPage({adminOnly:true});
 const p=await searchParams,q=(p.q||"").trim().slice(0,100),page=Math.max(1,Math.min(10000,parseInt(p.page||"1")||1));
 const contains={contains:q,mode:"insensitive" as const};
 const users=await db.user.findMany({where:q?{OR:[{name:contains},{email:contains}]}:{},select:{id:true,name:true,email:true,role:true,banned:true,deletedAt:true,startups:{select:{id:true,name:true,slug:true}}},orderBy:{createdAt:"desc"},skip:(page-1)*25,take:26});
 const comments=await db.comment.findMany({where:{authorUserId:{in:users.slice(0,25).map(u=>u.id)}},select:{id:true,authorUserId:true,body:true},orderBy:{createdAt:"desc"}});
 return <main className="mx-auto max-w-4xl space-y-5"><h1 className="text-3xl font-bold">People</h1><AdminTabs group="people" current="/admin/users" role={session.user.role}/><form className="flex gap-2"><input name="q" defaultValue={q} placeholder="Search name or email" className="rounded border p-2"/><button className="rounded border px-3">Search</button></form>
 {users.slice(0,25).map(u=><article key={u.id} className="space-y-3 rounded-xl border bg-white p-5"><h2 className="text-xl font-semibold">{u.name}</h2><p>{u.email} · {u.role} · {u.deletedAt?"Deleted":u.banned?"Banned":"Active"}</p><p>Startups ({u.startups.length})</p><ul>{u.startups.map(s=><li key={s.id}><Link className="underline" href={"/startups/"+s.slug}>{s.name}</Link></li>)}</ul>
 <details><summary className="cursor-pointer">Recent comments</summary>{comments.filter(c=>c.authorUserId===u.id).map(c=><p key={c.id}><Link className="underline" href={"/admin/comments?q="+encodeURIComponent(c.id)}>{c.body.slice(0,100)}</Link></p>)}</details>
 {u.role==="user"&&<UserControls id={u.id} name={u.name} banned={u.banned} deleted={!!u.deletedAt}/>}</article>)}
 <nav className="flex gap-4">{page>1&&<Link href={"?page="+(page-1)+"&q="+encodeURIComponent(q)}>Previous</Link>}{users.length>25&&<Link href={"?page="+(page+1)+"&q="+encodeURIComponent(q)}>Next</Link>}</nav></main>
}
