import { OperatorDetails } from "@/components/content/OperatorDetails";
import Link from "next/link";
import { GrievanceOfficer } from "@/components/content/GrievanceOfficer";
import { seoMetadata } from "@/lib/seo";
import { LegalContents, LegalMeta, headingId } from "@/components/content/LegalHeader";

export const metadata = seoMetadata({
  title: "Terms of Service — Anshkosh",
  description: "Terms for using the Anshkosh early-access platform and beta tester request feature.",
  path: "/terms",
});

const sections = [
  { title: "Eligibility", paragraphs: [
    "You must be 18 or older to create an account, submit a startup, comment or request beta access. By confirming your age you agree to use the platform lawfully and keep your account details accurate.",
  ] },
  { title: "Prohibited content", paragraphs: [
    "Do not post unlawful, obscene, sexually explicit or child sexual abuse material, content harmful to children, harassment, hateful or discriminatory material, or content that invades privacy or infringes intellectual property. Do not impersonate people, mislead readers, share malicious code, or post spam.",
    "Do not threaten India’s sovereignty, security, defence, public order or friendly relations with other countries, incite offences, obstruct investigations, launder money, or promote unlawful gaming. Do not disguise the origin of messages or share unlawful synthetic media. Do not publish misinformation or deceptive content, including misleading synthetic material.",
  ] },
  { title: "Reporting and takedown", paragraphs: [
    "Email hello@anshkosh.com with the page link, the content and your reason for reporting it. We review valid notices and act on applicable court orders and lawful government directions. We may restrict or remove content that violates these terms or law. Ask the Grievance Officer to review a decision. If you disagree with the decision or your grievance remains unresolved within the applicable period, you may appeal to the Grievance Appellate Committee under Rule 3A. The rule specifies 30 days from receipt of the officer’s communication.",
  ] },
  { title: "Policy and safety reminders", paragraphs: [
    "If you breach these terms or our policies, we may immediately suspend access or remove or disable the content. If your conduct violates the law, you may face penalties under applicable law. Where the law requires an offence to be reported, it must be reported to the appropriate authority.",
    "Our Privacy Notice explains how we handle personal information. Review it and these terms for the rules that apply to your use of Anshkosh.",
  ] },
  { title: "Suspension and termination", paragraphs: [
    "You may delete your account in settings or contact us for help. We may suspend or terminate access for serious or repeated violations, abuse or legal requirements. Contact the Grievance Officer if you believe a decision was mistaken.",
  ] },
  { title: "Governing law and changes", paragraphs: [
    "Indian law governs these terms. Courts at Hyderabad have jurisdiction where legally permitted. You may use a competent consumer forum where the law allows. We will announce material changes by email or an on-site banner and show the updated date.",
  ] },
  {
    title: "The pilot service",
    paragraphs: [
      "Anshkosh is an early-access platform for discovering startup profiles, following founder progress, sharing feedback, and using free founder tools. Features and availability may change during the pilot. Listing a startup is free. Preorders and investments in listed startups are not open through Anshkosh during the pilot.",
      "A published or featured profile, vote, comment, or beta tester request does not verify a startup or its claims, guarantee that it will succeed, or create an order, investment, or financial entitlement.",
    ],
  },
  {
    title: "Paid founder services",
    paragraphs: [
      "Optional paid founder services, including Priority Review and Featured Week, are offered through Payhip checkout. Check the total charges and product refund terms before paying. For service complaints, missed commitments or refund requests, contact hello@anshkosh.com. We will review the issue and applicable remedies. Payhip may also handle checkout issues. Statutory consumer rights remain available where applicable.",
      "The Launch Bundle listing states that each digital kit follows its own refund terms and that Featured Week can be refunded in full before it starts. To arrange your featured week, email hello@anshkosh.com with your order number and preferred start date. Review the product page for the terms applying to each kit.",
      "Paying changes how fast we review a profile or where it is placed. It never changes review decisions, votes, or leaderboard rankings, and it is not an endorsement.",
    ],
  },
  {
    title: "Accounts and acceptable use",
    paragraphs: [
      "Keep account details accurate, protect your sign-in credentials, and use the platform lawfully. Do not impersonate another person, submit information without permission, manipulate votes, harass others, distribute spam, or attempt to access another person’s account or private information.",
      "You are responsible for the accuracy of information and for having the rights needed to submit any text, image, link, or other material. Do not submit passwords, financial credentials, confidential trade secrets, or sensitive personal information in public profiles or discussions.",
    ],
  },
  {
    title: "Beta tester requests",
    paragraphs: [
      "A beta tester request is an expression of interest, not a promise of selection or access. Requests are currently limited to people aged 18 or older. Anshkosh shares your name and optional note with the selected startup’s founder for review. If the founder approves your request, Anshkosh shares your email address with that founder so they can contact you.",
      "The founder decides whether to approve a request and is responsible for contacting approved testers and arranging product access, onboarding, support, and any reward stated on the startup page. Anshkosh does not provide the product being tested, guarantee a reward, or manage the founder’s beta program. Applicants should review the separate Beta Tester Consent Notice before submitting a request.",
      "Founders must describe the beta opportunity and any reward accurately, use tester details only to review and coordinate that opportunity, keep contact details private, and remove records they no longer need. A reward does not create a payment or preorder through Anshkosh.",
    ],
  },
  {
    title: "Content and moderation",
    paragraphs: [
      "You retain any rights you hold in material you submit. You grant Anshkosh a non-exclusive, worldwide, royalty-free licence to store, review, display and distribute it as needed to operate the feature you used. The licence ends when the material is removed, except for copies retained as required by law or needed to complete removal. Public content may be visible, indexed, copied, or shared by others. Do not submit content you intend to keep confidential.",
      "We may review, restrict, or remove content or access when reasonably needed to protect people, enforce these terms, comply with law, or keep the pilot operating safely. Profile review is not independent verification of every claim.",
    ],
  },
  {
    title: "Privacy and requests",
    paragraphs: [
      "The Privacy Notice explains the information Anshkosh handles, how to make privacy requests, and how to raise a concern. Beta tester data is handled as described in the Beta Tester Consent Notice.",
    ],
  },
  {
    title: "Availability and liability",
    paragraphs: [
      "The pilot is provided while it is being developed and may be changed, paused, or discontinued. To the extent permitted by applicable law, Anshkosh does not guarantee uninterrupted availability or the accuracy, safety, or performance of a third-party startup’s product. Our total liability to you is limited to the greater of the fees you paid us in the 12 months before the claim or Rs 2,500. This cap does not apply to fraud, wilful misconduct or breaches of data protection law. Nothing in these terms limits a right or remedy that cannot lawfully be limited.",
    ],
  },
];

export default function TermsPage() {
  return (
    <section className="min-h-screen bg-white px-4 py-16 md:py-24">
      <div className="mx-auto max-w-3xl">
        <span className="mb-4 block text-xs font-semibold uppercase tracking-widest text-coral-600">PILOT TERMS</span>
        <h1 className="mb-4 font-heading text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">Terms of Service</h1>
        <LegalMeta>
          <p>Updated 31 December 2026</p>
          <p>Operator: <OperatorDetails /></p>
          <p>Questions: <a className="font-semibold text-coral-700 underline" href="mailto:hello@anshkosh.com">hello@anshkosh.com</a></p>
        </LegalMeta>
        <LegalContents titles={[...sections.map(section => section.title), "Contact", "Grievance Officer"]} />
        <div className="space-y-12 text-base leading-relaxed text-gray-600">
          {sections.map((section) => <section key={section.title} className="border-t border-gray-100 pt-8">
            <h2 id={headingId(section.title)} className="mb-4 scroll-mt-24 font-heading text-2xl font-bold text-gray-900">{section.title}</h2>
            <div className="space-y-4">{section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
            {section.title === "Paid founder services" && <p className="mt-4">See what each service includes on the <Link href="/pricing" className="font-semibold text-coral-700 underline">Pricing page</Link>.</p>}
            {section.title === "Beta tester requests" && <p className="mt-4">Read the <Link href="/beta-consent" className="font-semibold text-coral-700 underline">Beta Tester Consent Notice</Link> for details of the information collected and shared.</p>}
            {section.title === "Privacy and requests" && <p className="mt-4">Read our <Link href="/privacy" className="font-semibold text-coral-700 underline">Privacy Notice</Link> and the <Link href="/beta-consent" className="font-semibold text-coral-700 underline">Beta Tester Consent Notice</Link>.</p>}
          </section>)}
          <section className="border-t border-gray-100 pt-8">
            <h2 id="contact" className="mb-4 scroll-mt-24 font-heading text-2xl font-bold text-gray-900">Contact</h2>
            <p>Questions about these terms can be sent to <a className="font-semibold text-coral-700 underline" href="mailto:hello@anshkosh.com">hello@anshkosh.com</a> or through our <Link href="/contact" className="font-semibold text-coral-700 underline">contact page</Link>.</p>
          </section>
          <section className="border-t border-gray-100 pt-8"><GrievanceOfficer /></section>
        </div>
      </div>
    </section>
  );
}
