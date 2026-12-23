import { countLabel } from "@/lib/count-label";
import { Link, Text } from "@react-email/components";
import EmailLayout, { EmailAction } from "./layout";
import { getBaseUrl, text } from "./shared";

export const UpvoteMilestoneEmail = ({ startupName = "Your startup", milestone = 100, slug = "your-startup" }: { startupName?: string; milestone?: number; slug?: string }) => (
  <EmailLayout preview={milestone === 1 ? `First upvote for ${startupName} on Anshkosh.` : `${startupName} reached ${countLabel(milestone, "upvote")} on Anshkosh.`} category="Community activity"
    title={milestone === 1 ? `First upvote for ${startupName}.` : `${countLabel(milestone, "upvote")} for ${startupName}.`} reason="You received this because vote milestone alerts are enabled for your account." preferences>
    <Text style={text}>{milestone === 1 ? <>Your startup received its first upvote on Anshkosh.</> : <>Your startup profile has reached <strong>{countLabel(milestone, "upvote")}</strong> on Anshkosh.</>}</Text>
    <Text style={text}>Keep sharing progress and inviting useful feedback. Votes reflect community participation; they do not verify demand or product-market fit.</Text>
    {milestone === 1 && <Text style={text}>Share your profile and <Link href={`${getBaseUrl()}/dashboard`}>post an update</Link> to keep people following your progress.</Text>}
    <EmailAction href={`${getBaseUrl()}/startups/${encodeURIComponent(slug)}`}>View your listing</EmailAction>
  </EmailLayout>
);
export default UpvoteMilestoneEmail;
