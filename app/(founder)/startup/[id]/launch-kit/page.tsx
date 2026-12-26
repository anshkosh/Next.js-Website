import { ConnectedLaunchPage } from "@/components/launch/ConnectedLaunchPage";
export const metadata={title:"Startup launch workspace — Anshkosh",robots:{index:false,follow:false}};
export default async function StartupLaunchKitPage({params}:{params:Promise<{id:string}>}){
 const {id}=await params;return ConnectedLaunchPage({id,tool:"kit"});
}
