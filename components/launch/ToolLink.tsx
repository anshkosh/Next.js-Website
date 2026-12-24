"use client";
import Link from "next/link";
import type { ComponentProps } from "react";
import { useConnectedDrafts } from "./ConnectedDrafts";
export default function ToolLink({href,...props}:ComponentProps<typeof Link>){
 const connected=useConnectedDrafts();
 let target=href;
 if(connected&&typeof href==="string"){
  const match=href.match(/^\/launch-support\/([a-z-]+)(#.*)?$/);
  if(match)target="/startup/"+connected.id+"/launch-kit/"+match[1]+(match[2]||"");
  else if(href==="/startup/new")target="/startup/"+connected.id+"/edit";
 }
 return <Link href={target} {...props}/>;
}
