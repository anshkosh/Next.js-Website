import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/staff-session";
import { loginHref } from "@/lib/login-return";
import { db } from "@/lib/db";
import { startupIdSchema } from "@/lib/validators/id.schema";
import { launchKitFromProfile } from "@/lib/launch-resources";
import { FOUNDER_KEY, KIT_KEY, FOUNDER_TOOLS } from "@/lib/founder-toolkit";
import { ConnectedDrafts } from "./ConnectedDrafts";
import LaunchKit from "./LaunchKit";
import PitchBuilder from "./PitchBuilder";
import LaunchCardMaker from "./LaunchCardMaker";
import ValidationPlanner from "./ValidationPlanner";
import MvpScopeCutter from "./MvpScopeCutter";
import RunwayCalculator from "./RunwayCalculator";
import LaunchChecklist from "./LaunchChecklist";
import DirectoryCatalogue from "./DirectoryCatalogue";
import SubmissionTracker from "./SubmissionTracker";
import Link from "next/link";
export async function ConnectedLaunchPage({id,tool}:{id:string;tool:string}){
 const session=await getCurrentSession();
 if(!session?.user.emailVerified || session.user.banned)redirect(loginHref((await headers()).get("x-anshkosh-path")));
 if(!startupIdSchema.safeParse(id).success||!FOUNDER_TOOLS.some(t=>t.id===tool))notFound();
 const startup=await db.startup.findFirst({where:{id,founderId:session.user.id,status:{not:"SUSPENDED"}},select:{
  name:true,tagline:true,description:true,websiteUrl:true,targetAudience:true,prototypeStatus:true,tractionEvidence:true,problemStatement:true,solutionStatement:true,logoUrl:true,galleryImages:true,
  founders:{orderBy:{sortOrder:"asc"},select:{name:true,role:true}}
 }});
 if(!startup)notFound();
 const kit=launchKitFromProfile(startup);
 const initial:Record<string,string>={
  [KIT_KEY]:JSON.stringify(kit),
  [FOUNDER_KEY]:JSON.stringify({name:startup.name,tagline:startup.tagline,websiteUrl:startup.websiteUrl,audience:startup.targetAudience??"",stage:startup.prototypeStatus??"",problem:startup.problemStatement??"",approach:startup.solutionStatement??"",outcome:""})
 };
 const saved=await db.founderToolDraft.findMany({where:{startupId:id},select:{key:true,data:true}});
 for(const row of saved)initial[row.key]=JSON.stringify(row.data);
 const content=tool==="kit"?<LaunchKit initialData={kit}/>:tool==="pitch"?<PitchBuilder/>:tool==="launch-card"?<LaunchCardMaker profileLogoUrl={startup.logoUrl}/>:tool==="validation"?<ValidationPlanner/>:tool==="mvp"?<MvpScopeCutter/>:tool==="runway"?<RunwayCalculator/>:tool==="checklist"?<LaunchChecklist/>:tool==="directories"?<DirectoryCatalogue/>:<SubmissionTracker/>;
 return <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6"><Link className="text-sm font-semibold underline" href="/dashboard">← Dashboard</Link>
 <h1 className="mt-6 font-heading text-4xl font-bold">{startup.name} · Launch workspace</h1>
 <p className="mt-2 text-gray-600">Use your saved profile to prepare and track your launch. Tool edits stay private and do not change the public profile.</p>
 <ConnectedDrafts key={id+":"+tool} id={id} userId={session.user.id} active={tool} initial={initial}>{content}</ConnectedDrafts></main>
}
