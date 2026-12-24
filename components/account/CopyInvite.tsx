"use client";
import { useState } from "react";
export default function CopyInvite({url}:{url:string}){
 const [message,setMessage]=useState("");
 return <div className="space-y-2"><label className="block text-sm font-semibold">Your invite link<input readOnly value={url} onFocus={e=>e.target.select()} className="mt-2 block w-full rounded border p-3 font-normal"/></label>
 <button className="rounded bg-coral-700 px-4 py-2 text-white" onClick={async()=>{try{await navigator.clipboard.writeText(url);setMessage("Link copied.")}catch{setMessage("Select the link and copy it manually.")}}}>Copy link</button><p role="status">{message}</p></div>
}
