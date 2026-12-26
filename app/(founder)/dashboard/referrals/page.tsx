import { headers } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentSession } from "@/lib/staff-session";
import { loginHref } from "@/lib/login-return";
import { referralOverview } from "@/lib/referrals";
import CopyInvite from "@/components/account/CopyInvite";
export const metadata={title:"Your invitations — Anshkosh",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";
export default async function ReferralsPage(){
 const session=await getCurrentSession();
 if(!session?.user.emailVerified||session.user.banned)redirect(loginHref((await headers()).get("x-anshkosh-path")));
 const invite=await referralOverview(session.user.id);
 return <main className="mx-auto max-w-2xl space-y-5 px-4 py-12"><Link href="/dashboard" className="underline">← Dashboard</Link>
 <h1 className="font-heading text-4xl font-bold">Invite people to Anshkosh</h1>
 <p>Share your personal link. Verified new accounts created through it count toward your signup total.</p>
 <div className="rounded-xl border bg-white p-5"><p className="text-sm text-gray-600">Verified signups</p><p className="text-3xl font-bold">{invite.count.toLocaleString("en-IN")}</p></div>
 <CopyInvite url={invite.url}/><p className="text-sm text-gray-600">The invite link saves a first-party attribution cookie for up to 30 days. There are no referral rewards.</p></main>
}
