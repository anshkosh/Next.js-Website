import { Skeleton } from "@/components/ui/skeleton";
export default function RouteSkeleton({variant}:{variant:"wall"|"profile"|"dashboard"|"form"}){
 return <div role="status" aria-busy="true" aria-label={"Loading "+variant} className="mx-auto max-w-6xl space-y-6 px-4 py-10">
 <span className="sr-only">Loading {variant}…</span><div aria-hidden="true" className="space-y-6">
 <Skeleton className="h-10 w-3/5"/><Skeleton className="h-5 w-4/5"/>
 {variant==="wall"?<div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">{Array.from({length:18},(_,i)=><Skeleton key={i} className="aspect-square rounded-xl"/>)}</div>
 :variant==="profile"?<><Skeleton className="h-48 w-full rounded-xl"/><Skeleton className="h-16 w-16 rounded-xl"/><Skeleton className="h-5 w-2/3"/><Skeleton className="h-32 w-full"/></>
 :variant==="dashboard"?<><div className="grid grid-cols-3 gap-4">{[0,1,2].map(i=><Skeleton key={i} className="h-20 rounded-xl"/>)}</div><div className="grid gap-4 md:grid-cols-2">{[0,1,2,3].map(i=><Skeleton key={i} className="h-48 rounded-xl"/>)}</div></>
 :<div className="max-w-2xl space-y-5">{[0,1,2,3].map(i=><div key={i} className="space-y-2"><Skeleton className="h-4 w-32"/><Skeleton className="h-12 w-full rounded-lg"/></div>)}</div>}
 </div></div>
}
