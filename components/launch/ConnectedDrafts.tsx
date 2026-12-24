"use client";
import { createContext, useContext, useRef, useState, type ReactNode, type MouseEvent } from "react";
import Link from "next/link";
import { saveFounderToolDraft } from "@/app/actions/founder-tool-drafts.actions";
import { FOUNDER_TOOLS } from "@/lib/founder-toolkit";
type Values=Record<string,string>;
type ContextValue={id:string;values:Values;put:(key:string,raw:string)=>void};
const Context=createContext<ContextValue|null>(null);
export const useConnectedDrafts=()=>useContext(Context);
// Keep edits across client-side navigation while their writes are in flight.
const latest=new Map<string,string>();
const pending=new Map<string,{raw:string;timer:ReturnType<typeof setTimeout>|null;chain:Promise<void>}>();
export function ConnectedDrafts({id,userId,active,initial,children}:{id:string;userId:string;active:string;initial:Values;children:ReactNode}){
 const prefix=userId+":"+id+":";
 const [values,setValues]=useState(()=>{
  const merged={...initial};
  for(const [key,raw] of latest){if(key.startsWith(prefix))merged[key.slice(prefix.length)]=raw}
  return merged;
 });
 const ref=useRef(values);
 const [error,setError]=useState("");
 function put(key:string,raw:string){
  const next={...ref.current,[key]:raw};ref.current=next;setValues(next);
  const cacheKey=prefix+key;latest.set(cacheKey,raw);const old=pending.get(cacheKey);
  if(old?.timer)clearTimeout(old.timer);
  const item={raw,timer:null as ReturnType<typeof setTimeout>|null,chain:old?.chain??Promise.resolve()};
  item.timer=setTimeout(()=>{
   item.timer=null;
   item.chain=item.chain.catch(()=>{}).then(async()=>{
    try{const r=await saveFounderToolDraft(id,key,item.raw);if(r.error){setError(r.error);return}setError("");if(pending.get(cacheKey)===item)pending.delete(cacheKey)}
    catch{setError("Your latest changes could not be saved. Keep this page open and retry by editing the draft.")}
   });
  },350);pending.set(cacheKey,item);
 }
 function routeLinks(e:MouseEvent<HTMLDivElement>){
  const anchor=(e.target as Element).closest("a");if(!anchor||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  const href=anchor.getAttribute("href");const match=href?.match(/^\/launch-support\/([a-z-]+)$/);
  if(match && FOUNDER_TOOLS.some(t=>t.id===match[1])){anchor.setAttribute("href","/startup/"+id+"/launch-kit/"+match[1])}
 }
 return <Context.Provider value={{id,values,put}}><div onClickCapture={routeLinks}>
  <nav aria-label="Startup tools" className="my-6 flex flex-wrap gap-2">{FOUNDER_TOOLS.map(t=><Link key={t.id} href={"/startup/"+id+"/launch-kit/"+t.id} aria-current={active===t.id?"page":undefined} className={active===t.id?"rounded bg-coral-700 px-3 py-2 text-white":"rounded border px-3 py-2 text-sm"}>{t.title}</Link>)}</nav>
  <p className="mb-5 text-sm text-gray-600">Private workspace for this startup. Changes save to your account and carry across its tools.</p>
  {error&&<p role="alert" className="mb-4 text-red-700">{error}</p>}{children}
 </div></Context.Provider>;
}
