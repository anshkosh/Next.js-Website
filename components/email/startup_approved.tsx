import { PARTNER_LINKS } from "@/lib/partner-links";
import { Link, Text } from "@react-email/components";
import EmailLayout, { EmailAction } from "./layout";
import { getBaseUrl, text } from "./shared";
import { PAYHIP, FOUNDER_CALL_BOOKING, FOUNDER_CALL_END_DATE, FOUNDER_SERVICE_PRICES } from "@/lib/founder-services";

export const StartupApprovedEmail = ({ startupName = "Your startup", slug }: { startupName?: string; slug?: string }) => (
  <EmailLayout preview={`${startupName} has been approved on Anshkosh.`} category="Startup review" title="Your startup is approved."
    reason="You received this update about your startup submission." preferences>
    <Text style={text}>Your startup, <strong>{startupName}</strong>, has been approved on Anshkosh.</Text>
    <Text style={text}>Your approved listing is public while founder mode is on. You can manage its visibility from your dashboard without losing saved work.</Text>
    {slug && <EmailAction href={`${getBaseUrl()}/startups/${encodeURIComponent(slug)}`}>View your public profile</EmailAction>}
    <Text style={text}><strong>Next steps</strong></Text>
    <Text style={text}>1. Make a launch card with the <Link href={`${getBaseUrl()}/launch-support/launch-card`}>free launch card maker</Link>.</Text>
    <Text style={text}>2. Put your startup at the top of Discover for 7 days with <Link href={PAYHIP.featuredWeek} target="_blank" rel="noopener">Featured Week ({FOUNDER_SERVICE_PRICES.featuredWeek})</Link>. Sold on Payhip.</Text>
    <Text style={text}>3. <Link href={FOUNDER_CALL_BOOKING} target="_blank" rel="noopener">Book a free 1-hour founder call</Link> to plan your first 10 customers (free until {FOUNDER_CALL_END_DATE}, booked on Calendly).</Text>
    <Text style={text}>Planning your launch? <Link href={PARTNER_LINKS.peerpush} rel="sponsored noopener" target="_blank">PeerPush</Link> is one of the places founders use to get early users. <span style={{ color: "#6b7280" }}>(Affiliate link: Anshkosh may earn a commission at no extra cost to you.)</span></Text>
    <Text style={text}><Link href={`${getBaseUrl()}/dashboard`}>Open your dashboard</Link></Text>
  </EmailLayout>
);
export default StartupApprovedEmail;
