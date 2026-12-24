import Link from "next/link";
import CopyInvite from "./CopyInvite";
export default function ReferralBanner({invite}:{invite:{url:string;count:number}}){
 return <section aria-labelledby="invite-heading" className="rounded-2xl border border-coral-200 bg-coral-50 p-5">
 <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h2 id="invite-heading" className="font-heading text-xl font-bold">Invite people</h2><p className="text-sm text-gray-700">{invite.count.toLocaleString("en-IN")} verified signups</p></div>
 <Link href="/dashboard/referrals" className="text-sm font-semibold text-coral-800 underline">Invitation details</Link></div>
 <CopyInvite url={invite.url}/>
 </section>
}
