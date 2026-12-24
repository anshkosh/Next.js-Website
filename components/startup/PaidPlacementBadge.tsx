import { featuredDaysRemaining } from "@/lib/founder-services";
export default function PaidPlacementBadge({startup}:{startup:{featuredFrom:Date|null;featuredUntil:Date|null}}){
 const days=featuredDaysRemaining(startup);
 if(!days)return null;
 return <span className="inline-flex w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Paid placement · {days} {days===1?"day":"days"} left</span>;
}
