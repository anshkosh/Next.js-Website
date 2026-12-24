"use client";
import { useState, useTransition } from "react";
import { manageUser } from "@/app/actions/admin-users.actions";
export default function UserControls({id,name,deleted,banned}:{id:string;name:string;deleted:boolean;banned:boolean}){
 const [action,setAction]=useState<"ban"|"unban"|"delete"|"restore"|null>(null),[reason,setReason]=useState(""),[confirm,setConfirm]=useState(""),[msg,setMsg]=useState("");const [pending,start]=useTransition();
 function submit(){if(!action)return;start(async()=>{const r=await manageUser(id,action,reason,confirm);setMsg(r.error||"Account updated.");if(!r.error){setAction(null);setReason("");setConfirm("")}})}
 return <div className="space-y-2">{(deleted?["restore"] as const:banned?["unban","delete"] as const:["ban","delete"] as const).map(a=><button key={a} onClick={()=>{setAction(a);setMsg("");setConfirm("");setReason("")}} className="mr-3 rounded border px-3 py-2 capitalize">{a}</button>)}
 {action&&<div className="space-y-2 rounded border p-3"><p>Confirm {action} for {name}.</p><label className="block">Type the user name<input className="block w-full rounded border p-2" value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><label className="block">Reason<textarea className="block w-full rounded border p-2" value={reason} maxLength={500} onChange={e=>setReason(e.target.value)}/></label><button disabled={pending||confirm!==name||reason.trim().length<5} onClick={submit} className="rounded bg-red-700 px-3 py-2 text-white disabled:opacity-50">Confirm {action}</button> <button onClick={()=>setAction(null)}>Cancel</button></div>}
 <p role="status">{msg}</p></div>
}
