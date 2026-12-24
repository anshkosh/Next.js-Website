import { ConnectedLaunchPage } from "@/components/launch/ConnectedLaunchPage";
export const metadata={title:"Startup launch workspace | Anshkosh",robots:{index:false,follow:false}};
export default async function ToolPage({params}:{params:Promise<{id:string;tool:string}>}){
 const {id,tool}=await params;return <ConnectedLaunchPage id={id} tool={tool}/>;
}
