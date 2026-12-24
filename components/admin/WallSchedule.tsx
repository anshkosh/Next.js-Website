"use client";
import { useState, useTransition } from "react";
import { scheduleWall } from "@/app/actions/wall-schedule.actions";
const utc=(d:Date|string|null|undefined)=>d?new Date(d).toISOString().slice(0,16):"";
export default function WallSchedule({id,from,until}:{id:string;from?:Date|string|null;until?:Date|string|null}){
 const [start,setStart]=useState(utc(from)),[end,setEnd]=useState(utc(until)),[msg,setMsg]=useState("");const [pending,run]=useTransition();
 return <details className="text-sm"><summary className="cursor-pointer underline">Schedule</summary><div className="space-y-2 p-2"><label className="block">Starts (UTC, optional)<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} className="block rounded border p-1"/></label><label className="block">Ends (UTC, optional)<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} className="block rounded border p-1"/></label><button disabled={pending} className="rounded border px-2 py-1" onClick={()=>run(async()=>{const r=await scheduleWall(id,start,end);setMsg(r.error||"Schedule saved.")})}>Save schedule</button><p role="status">{msg}</p></div></details>
}
