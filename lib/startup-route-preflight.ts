import { db } from "@/lib/db";
import { publicStartupWhere } from "@/lib/startup-visibility";
// Resolve visibility before a loading boundary can stream a 200 response.
// A current hidden slug always takes precedence over a historical redirect.
export async function preflightStartupSlug(slug:string):Promise<{kind:"public"}|{kind:"missing"}|{kind:"redirect";slug:string}>{
 const current=await db.startup.findUnique({where:{slug,...publicStartupWhere},select:{id:true}});
 if(current)return {kind:"public"};
 if(await db.startup.findUnique({where:{slug},select:{id:true}}))return {kind:"missing"};
 const old=await db.slugRedirect.findUnique({where:{oldSlug:slug},select:{startup:{select:{slug:true,status:true,founder:{select:{founderMode:true}}}}}});
 if(old?.startup.status==="LIVE"&&old.startup.founder.founderMode)return {kind:"redirect",slug:old.startup.slug};
 return {kind:"missing"};
}
