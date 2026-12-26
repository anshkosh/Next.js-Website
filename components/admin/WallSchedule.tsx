"use client";
import { useState, useTransition } from "react";
import { scheduleWall } from "@/app/actions/wall-schedule.actions";
// India has one fixed offset, so shifting the UTC text gives the IST clock time.
const ist=(d:Date|string|null|undefined)=>d?new Date(new Date(d).getTime()+330*60_000).toISOString().slice(0,16):"";
export default function WallSchedule({id,from,until}:{id:string;from?:Date|string|null;until?:Date|string|null}){
 const [start,setStart]=useState(ist(from)),[end,setEnd]=useState(ist(until)),[msg,setMsg]=useState("");const [pending,run]=useTransition();
 return <details className="text-sm"><summary className="cursor-pointer underline">Schedule</summary><div className="space-y-2 p-2"><label className="block">Starts (IST, optional)<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)} className="block rounded border p-1"/></label><label className="block">Ends (IST, optional)<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)} className="block rounded border p-1"/></label><button disabled={pending} className="rounded border px-2 py-1" onClick={()=>run(async()=>{const r=await scheduleWall(id,start,end);setMsg(r.error||"Schedule saved.")})}>Save schedule</button><p role="status">{msg}</p></div></details>
}
