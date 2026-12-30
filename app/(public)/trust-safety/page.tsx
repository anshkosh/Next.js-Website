import { OperatorDetails } from "@/components/content/OperatorDetails";
import Link from "next/link";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata({
  title: "Trust & Safety — Anshkosh",
  description: "How profile review, founder-supplied evidence, moderation and voting work during the Anshkosh pilot.",
  path: "/trust-safety",
});

const sections = [
  { title: "What profile review means", paragraphs: [
    "Startup profiles are reviewed before publication. Founders should explain the problem, their approach, current stage and supporting evidence clearly. They remain responsible for the accuracy of their profile, links, media and updates.",
    "Profile review should not be read as identity certification or independent verification of every claim. A published profile does not prove business registration, prototype performance, traction or product-market fit.",
  ] },
  { title: "Founder progress and evidence", paragraphs: [
    "Progress updates and proof points are supplied by founders. They should distinguish what they plan to do from what they have completed, and explain how results were measured, when the test took place and what its limitations are.",
    "The pilot does not present progress updates as independently verified milestone logs. Read the available evidence, ask questions and consider what remains uncertain.",
  ] },
  { title: "Votes and their limits", paragraphs: [
    "Net votes are all-time upvotes minus downvotes. Leaderboard signals additionally include capped points for public founder publishing days, approved community participants and participants with founder replies. Publishing days combine startup updates and approved, published public founder journal entries, counted once per UTC day. Repeated comments, reply edits and same-day publishing do not add extra activity points. Private and unapproved journal entries are excluded. See the leaderboard for the exact formula and each startup’s breakdown. A visitor can have one active vote per startup, switch it or remove it. Participation signals do not verify identities or establish demand, revenue or product-market fit.",
    "Visitor cookies, a hash derived from request IP address and browser user-agent, and rate limits help reduce duplicate voting and abuse. These controls have limits and do not prove that every vote comes from a unique person. Do not buy, fabricate or automate votes.",
  ] },
  { title: "Discussion and conduct", paragraphs: [
    "Comments, founder replies and startup updates receive automated text safety checks before publication. Flagged submissions and unavailable checks wait for human review. Public founder journal entries always need editorial approval. Images and videos need human review. Automated checks can make mistakes; contact hello@anshkosh.com to request reconsideration.",
    "Approved comments display the commenter’s name, text and posting date; comment email addresses remain private. Published founder replies are public too.",
    "Keep discussions respectful and useful. Say so clearly when a post is paid, sponsored or written to promote a service. Do not submit harassment, hate speech, spam, deceptive impersonation, fabricated claims or material you do not have permission to share. Content that violates these standards may be rejected or removed.",
  ] },
  { title: "No endorsement or guarantee", paragraphs: [
    "Publication, featured placement and voting totals are not an endorsement or a guarantee that a startup will succeed or deliver a product. Featured placement can be paid. Paid placements are labelled 'Featured · Paid placement' on Discover. On the Startup Wall, larger tiles can be paid. Payment never changes votes, leaderboard rankings or review decisions. Founders remain responsible for their public commitments. Visitors should assess the evidence and the risks for themselves.",
  ] },
  { title: "Current pilot limits", paragraphs: [
    "The pilot supports startup profiles, progress, discovery, feedback and free founder tools. Preorders for listed startups aren't open during the pilot. Optional paid founder services are sold on Payhip and explained on the Pricing page. Investments are not offered. A profile, vote or expression of interest creates no financial obligation or order entitlement.",
  ] },
  { title: "Beta tester requests", paragraphs: [
    "A beta tester request tells the founder you’re interested. It does not guarantee selection, product access, onboarding, support, or a reward. The founder reviews requests and contacts approved testers directly. Anshkosh does not provide or verify the product being tested, and does not manage access or rewards.",
    "Founders should describe the test and any reward accurately, avoid asking testers to submit sensitive information, and use tester contact details only to review and coordinate that beta opportunity. Tester names and optional notes are shared for review; email addresses are shown to the founder only after approval. The beta signup is currently limited to adults aged 18 or older. See the Beta Tester Consent Notice for details.",
  ] },
];

export default function TrustSafetyPage() {
  return (
    <section className="bg-white py-16 md:py-24 min-h-screen">
      <div className="max-w-3xl mx-auto px-4">
        <span className="text-xs font-semibold text-coral-500 tracking-widest uppercase mb-4 block">TRUST & SAFETY</span>
        <h1 className="text-4xl md:text-5xl font-bold font-heading text-gray-900 mb-4 tracking-tight">Trust & Safety</h1>
        <p className="text-xl text-gray-500 mb-4">Clear profiles, responsible feedback and an honest view of the pilot’s limits.</p>
        <p className="text-sm text-gray-600 mb-8">Updated: 31 December 2026 · Operator: <OperatorDetails /></p>
        <div className="space-y-12">
          {sections.map(section => (
            <section key={section.title} className="pt-8 border-t border-gray-100">
              <h2 className="text-2xl font-bold text-gray-900 mb-4 font-heading">{section.title}</h2>
              <div className="space-y-4 text-gray-600 leading-relaxed text-base">
                {section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
              </div>
              {section.title === "Beta tester requests" && <p className="mt-4"><Link href="/beta-consent" className="font-semibold text-coral-700 underline">Read the Beta Tester Consent Notice.</Link></p>}
            </section>
          ))}
          <section className="pt-8 border-t border-gray-100">
            <h2 className="text-2xl font-bold text-gray-900 mb-4 font-heading">Report a concern</h2>
            <p className="text-gray-600 leading-relaxed">If a profile, comment or voting pattern concerns you, <Link href="/contact" className="text-coral-700 underline underline-offset-4">contact the team</Link> or email <a href="mailto:hello@anshkosh.com" className="text-coral-700 underline underline-offset-4">hello@anshkosh.com</a>. Include the page link and the specific concern. Read the <Link href="/privacy" className="text-coral-700 underline underline-offset-4">Privacy Notice</Link> for how submitted information is handled.</p>
          </section>
        </div>
      </div>
    </section>
  );
}
