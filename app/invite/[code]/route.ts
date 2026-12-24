import { NextResponse, type NextRequest } from "next/server";
import { REFERRAL_COOKIE, validInviteCode } from "@/lib/referrals";
export async function GET(request:NextRequest,{params}:{params:Promise<{code:string}>}){
 const {code}=await params;
 const response=NextResponse.redirect(new URL("/register",request.url));
 response.headers.set("Cache-Control","no-store");
 if(validInviteCode(code))response.cookies.set(REFERRAL_COOKIE,code,{httpOnly:true,secure:request.nextUrl.protocol==="https:",sameSite:"lax",path:"/",maxAge:60*60*24*30});
 return response;
}
