import { Link, Text } from "@react-email/components";
import { PAYHIP, FOUNDER_SERVICE_PRICES, PRIORITY_REVIEW_TRUST_LINE } from "@/lib/founder-services";
import EmailLayout, { EmailAction } from "./layout";
import { getBaseUrl, text } from "./shared";

export default function StartupSubmittedEmail({ startupName = "Your startup", freeReviewTiming = "Free review timing to be confirmed" }: { startupName?: string; freeReviewTiming?: string }) {
  return <EmailLayout preview={`We have received ${startupName}.`} category="Startup review" title="We’ve received your startup."
    reason="You received this update about your startup submission." preferences>
    <Text style={text}>We’ve received {startupName} and will review it before it appears in Discover. We’ll email you when it’s approved or if changes are needed.</Text>
    <Text style={text}>Free review is included. Review time: {freeReviewTiming}. Want a decision within 2 working days? <Link href={PAYHIP.priorityReview} target="_blank" rel="noopener">Priority Review ({FOUNDER_SERVICE_PRICES.priorityReview})</Link>. Sold on Payhip.</Text>
    <Text style={text}>{PRIORITY_REVIEW_TRUST_LINE}</Text>
    <Text style={text}>Explore the <Link href={`${getBaseUrl()}/launch-support`}>free founder tools</Link> while you wait.</Text>
    <EmailAction href={`${getBaseUrl()}/dashboard`}>Open your dashboard</EmailAction>
  </EmailLayout>;
}
