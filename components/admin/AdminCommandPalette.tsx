"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { searchAdmin } from "@/app/actions/admin-search.actions";
const pages = [
 ["Dashboard","/admin/dashboard"],["Startups","/admin/startups"],["Inbox","/admin/inbox"],["Comments","/admin/comments"],["Published updates and replies","/admin/content-review?view=published"],["Founder stories","/admin/founder-journal"],["Startup Wall","/admin/featured"],["Users","/admin/users"],["Journal posts","/admin/journal"],["Settings","/admin/settings"],["Activity log","/admin/activity"],["Staff access","/admin/admins"],["Categories","/admin/categories"],["Journal categories","/admin/journal/categories"],["Bans","/admin/bans"],["My two-factor","/admin/security"]
];
export default function AdminCommandPalette({role}:{role:string}) {
 const [open,setOpen]=useState(false),[q,setQ]=useState(""),[results,setResults]=useState<{label:string;kind:string;href:string}[]>([]);
 const [pending,startTransition]=useTransition(); const router=useRouter();
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();setOpen(v=>!v)} if(e.key==="Escape")setOpen(false)};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key)},[]);
 useEffect(()=>{let live=true; const timer=setTimeout(()=>{if(q.trim().length<2){setResults([]);return}startTransition(async()=>{const r=await searchAdmin(q);if(live)setResults(r)})},250);return()=>{live=false;clearTimeout(timer)}},[q]);
 const go=(href:string)=>{setOpen(false);setQ("");router.push(href)};
 const visible=pages.filter(([name,href])=>(role==="admin"||!["/admin/users","/admin/settings","/admin/admins","/admin/featured","/admin/journal","/admin/journal/categories","/admin/activity"].includes(href))&&name.toLowerCase().includes(q.toLowerCase()));
 return <><button type="button" onClick={()=>setOpen(true)} className="rounded border px-3 py-2 text-sm">Search ⌘/Ctrl K</button>
 {open&&<div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onMouseDown={()=>setOpen(false)}>
 <div role="dialog" aria-modal="true" aria-label="Admin search" onMouseDown={e=>e.stopPropagation()} className="w-full max-w-xl rounded-xl bg-white p-4 shadow-xl">
 <input autoFocus value={q} onChange={e=>{setQ(e.target.value);setResults([])}} placeholder="Search pages, startups, users, comments" className="w-full rounded border p-3" />
 <div className="max-h-80 overflow-auto">{visible.map(([name,href])=><button key={href} onClick={()=>go(href)} className="block w-full p-2 text-left hover:bg-gray-100">{name} · Page</button>)}
 {results.map((r,i)=><button key={i} onClick={()=>go(r.href)} className="block w-full p-2 text-left hover:bg-gray-100">{r.label} · {r.kind}</button>)}{pending&&<p>Searching…</p>}</div>
 <button onClick={()=>setOpen(false)} className="mt-2 text-sm underline">Close</button></div></div>}</>;
}
