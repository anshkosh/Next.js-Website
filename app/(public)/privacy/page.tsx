import { OperatorDetails } from "@/components/content/OperatorDetails";
import Link from "next/link";
import { GrievanceOfficer } from "@/components/content/GrievanceOfficer";
import { seoMetadata } from "@/lib/seo";
import { LegalContents, LegalMeta, headingId } from "@/components/content/LegalHeader";

export const metadata = seoMetadata({
  title: "Privacy Notice — Anshkosh",
  description: "How Anshkosh handles accounts, startup profiles, beta tester requests, public comments, voting, and local founder tools and connected workspaces.",
  path: "/privacy",
});

const dataRows = [
  ["Account", "Name, email, credentials and session data to create and secure your account", "Until account deletion, subject to statutory retention"],
  ["Restricted records", "Registration details after account closure and evidence of specified moderation removals, including associated records and media, for investigations", "180 days from closure or removal, extended where required by a lawful order"],
  ["Connected workspace", "Private planning and launch drafts saved on our servers for your startup", "Until replaced or permanently deleted with the startup or account, subject to legal retention"],
  ["Startup submission", "Profile, team, links, media and contact details for review and publication", "Until deletion or removal, subject to statutory retention"],
  ["Comments", "Display name, email and text for moderation and founder replies", "Until removed, subject to evidence retention. Pending receipt cookie lasts 7 days"],
  ["Contact form", "Contact details and message to answer your inquiry", "While handling your inquiry and related follow-up, subject to required records"],
  ["Beta requests", "Name, email, startup, note and consent record to route requests", "Pending 90 days, approved 180 days; closed consent records 1 year"],
  ["Newsletter", "Email and consent timestamps to confirm and send updates", "Withdrawn or unconfirmed records 180 days"],
  ["Votes and cookies", "Visitor identifier, votes and security data to remember votes and prevent abuse", "Vote cookie up to 1 year; optional referral cookie 30 days"],
  ["Page speed and errors", "Page, timing, errors, browser and IP for performance monitoring", "Depends on the retention settings of our Grafana service"],
  ["Founder calls", "Name, email and booking answers to arrange a call", "Depends on the booking record and Calendly retention settings"],
];

const sections = [
  { title: "Services we use", paragraphs: [
    "Brevo delivers email and manages newsletter subscriptions, using addresses and message or consent details. Google provides optional sign-in using account identity and email. Payhip handles purchases on its own checkout, including payment and order details.",
    "Cloudflare Workers AI checks submitted public text and display names. Cloudflare Turnstile checks browser and request information for automated abuse. Calendly receives your name, email and booking answers when you book a founder call.",
    "Grafana Faro receives performance and error reports when analytics is enabled. Our VPS hosts the application and PostgreSQL database, which store account, submission and request records. Cloudflare R2 stores uploaded media and file metadata.",
    "Processing and storage locations vary by provider and service configuration and may include countries outside India. Email hello@anshkosh.com for details about where a particular record is processed or how long it is kept.",
  ] },
  { title: "Account downloads and deletion", paragraphs: [
    "Account settings offers a JSON download of your account profile, preferences, linked sign-in provider names, owned startups, connected workspace drafts, journal content and upload links. File attachments are downloaded separately. Passwords, sign-in tokens, internal security or moderation records, other people's comments and beta applicants' contact details are excluded. Only records linked to your account are included; anonymous voting/comment records, beta applications to other startups and newsletter subscriptions are managed separately.",
    "Both downloading account data and deleting an account require a separate, single-use confirmation code sent to the account's current verified email address. Codes expire after 15 minutes. Opening an email does not delete an account. Deletion requires entering the code and typing DELETE in settings. Accounts with staff access need a responsibility handover through hello@anshkosh.com before closure.",
    "Confirmed deletion ends your sessions and removes your sign-in methods, account, owned startups, connected tool drafts and journal entries from the active service. Owned startups' beta programs and application records are also removed. We block access to recorded uploads and queue them for deletion. We defer erasure of files covered by a preservation requirement. Upload identifiers remain until storage removal succeeds. Browser/device drafts, separately collected records, cached or downloaded copies held by others, and backup copies are not automatically erased by this action. Backups are managed separately and are not erased immediately; contact us about retained copies or a broader privacy request. Download any data and attachments you want to keep before confirming deletion.",
  ] },
  { title: "Restricted records after deletion", paragraphs: [
    "We keep a separate registration record containing the account ID, name, email, verification status and registration date for 180 days after account cancellation. It does not include passwords or sign-in tokens. When we remove specified content through moderation, we preserve evidence of the removal, the content and associated records for 180 days from removal. These records are unavailable through the public site and account dashboard. We schedule expired records for deletion unless a lawful preservation requirement extends that period.",
  ] },
  { title: "Newsletter consent and confirmation", paragraphs: [
    "Brevo provides newsletter email delivery and manages the Anshkosh Newsletter list. Only confirmed addresses are added to that list.",
    "Newsletter signup is optional and uses a separate, unchecked consent choice. We verify your request by an email confirmation link valid for 24 hours. A submitted address is not an active subscriber until confirmed; older unconfirmed entries are not automatically activated. We record the request time, confirmation time and consent-notice version. Network and email request limits help prevent automated signups.",
    "You can withdraw newsletter consent without an account using your unsubscribe link, or email hello@anshkosh.com. Withdrawal excludes the address from newsletter delivery. Hourly housekeeping removes expired confirmation records; withdrawn and never-confirmed subscriber records are removed after 180 days. We do not use beta tester applications as newsletter consent.",
  ] },
  { title: "Information sent to Anshkosh", paragraphs: [
    "You may optionally save a date of birth in account settings. It is private account information, is not displayed on public profiles, and can be removed by clearing the date and saving your profile. Providing it does not independently verify your age.",
    "Account registration and sign-in handle your name, email, credentials and session information. Startup submissions include the profile, founding team, links, media and contact details you provide. These records are stored on our servers for account, review and publishing workflows.",
    "Discussion forms send your display name, email and comment text for moderation. If a comment is approved, the startup founder receives an email alert with the comment’s public display name and text when approved-comment alerts are enabled in account settings; the commenter’s email stays private. Contact forms send your contact details and message. Newsletter signups send your email so we can send the updates you request. Standalone planning tools can be used locally. Connected workspaces also save drafts to our servers.",
  ] },
  { title: "Beta tester requests", paragraphs: [
    "When you request to beta test a startup, Anshkosh collects your name, email address, any optional note you provide, the startup you selected, and a record of the consent notice you accepted and when. CAPTCHA and rate-limit checks may also process browser or request information to prevent abuse. Beta requests are currently limited to people aged 18 or older.",
    "The startup’s founder sees your name and optional note while reviewing your request. Your email address is kept private from the founder until they approve you; after approval, it is shown to that founder so they can contact you. It is not published on your profile or shared with other founders. The email address is entered by you and is not independently verified by Anshkosh.",
    "Anshkosh uses these details only to record and route your interest, support the founder’s review, prevent abuse, and handle privacy or support requests. The founder decides whether to approve you and is responsible for contacting approved testers and arranging product access, onboarding, support, and any reward they describe. Anshkosh does not guarantee selection, access, or a reward, and does not run the founder’s beta program.",
    "Use the withdrawal form linked below for pending or approved requests. We email a one-time code to the address you used. Withdrawal removes your name, email and note from the request and ends founder access through the dashboard. Declined requests have their name, email, and note removed; an approved request can be deleted by the founder or on a valid privacy request. A founder may already have copied contact details outside Anshkosh, which we cannot remove from their separate records.",
  ] },
  { title: "What becomes public", paragraphs: [
    "Published startup profiles, listed founder names and roles, public media, links and founder progress updates can be viewed by visitors and found through site search. Only the published profile is used for public discovery; pending profile revisions are not shown as published changes.",
    "When a discussion comment is approved, its display name, text and posting date become public. A published founder reply and its date are also public. Your comment email is kept private and is excluded from public discussion responses. The founder’s approval alert contains only the public display name and approved comment text, not the commenter’s email. Avoid putting private contact details or sensitive information in your display name or comment text.",
    "Public voting totals include upvotes, downvotes and net votes (upvotes minus downvotes). Leaderboard signals also include capped points for public founder publishing days, approved community participants and participants with founder replies. Comment email addresses are normalized privately to group participation per startup; legacy imported comments without email are grouped by display name. Only aggregate counts are displayed, not email addresses or visitor voting identifiers. These signals do not verify identities or a startup’s claims.",
    "Account email addresses, startup contact numbers, private pitch decks, account credentials and raw security records are not published as part of public profiles. A pitch deck marked public is accessible through its public link; choose its visibility carefully before submitting it.",
  ] },
  { title: "Automated content moderation", paragraphs: [
    "We use automated text safety checks through Cloudflare Workers AI, alongside human review, for comments, founder replies, startup updates and founder journal entries submitted for public publication. Submitted text and display names, where applicable, are sent for this check. Comment email fields, account credentials, private journal drafts and uploaded file bytes are not sent to the AI moderation service. We keep review outcomes and limited operational metadata. Automated checks can make mistakes; contact hello@anshkosh.com to ask for human reconsideration.",
  ] },
  { title: "Founder tools and drafts", paragraphs: [
    "Standalone Launch Support tools work without an account. Shared startup details, planning drafts, validation notes, runway inputs and submission-tracker data are saved in local browser storage on this device when storage is available. Checklist progress is also saved locally. Shared details can appear across the tools in the same browser; drafts do not automatically sync to another device or account. Signed-in accounts and signed-out visitors use separate draft keys. Signing out removes free-tool drafts from this browser; download anything you want to keep first. If cleanup is blocked, the sign-out page tells you to clear site storage before sharing the device.",
    "Standalone tools keep drafts in your browser. In a connected startup workspace, we automatically save tool edits on our servers so you can return to them on another device. Signing out or clearing browser storage does not delete these server copies. These drafts are private to the startup workspace and are not published automatically. They remain until replaced or the startup or account is permanently deleted, subject to applicable retention requirements. The founder's account download includes connected workspace drafts for their owned startups. If browser storage is unavailable, some tools keep a temporary draft for the current visit and display a warning. Download any results you want to keep before leaving.",
    "The launch-card maker reads a selected logo in your browser to create the graphic. That logo is not uploaded or saved between visits. This is different from uploading media through an account’s startup submission form.",
    "Copy and download controls create materials you can save or share yourself. Use a tool’s clear or reset control where provided, or remove this site’s storage in your browser settings. Clear drafts before changing startups or sharing a device. Clearing browser drafts does not delete your account, submitted profiles or saved downloads.",
  ] },
  { title: "Cookies, votes and abuse prevention", paragraphs: [
    "The anshkosh_policy_reminder cookie remembers that you dismissed the policy reminder for up to 12 weeks. We show it again when it expires or when the policy version changes. It contains the reminder version and is separate from optional analytics.",
    "A private comment-receipt cookie lets the submitting browser display comments that are awaiting review. It stores up to 20 comment identifiers for seven days, with no email address or comment text. Anyone using that browser can see its pending comments. Clearing the cookie removes that browser access without deleting the submitted comments; receipts do not sync to other devices.",
    "Session cookies support sign-in. The visitor cookie anshkosh_vid helps remember your active vote for a startup and is set for up to one year. It is not a public voter name and does not require an account. You can remove cookies through your browser settings; doing so may sign you out or remove remembered voting state.",
    "If you choose OK for analytics, a cookie named anshkosh_first_source notes where you came from: the name of the site that linked to us and any campaign tags in the link. It lasts up to 30 days and holds no name, email address or full web address. If you create an account in that time, we save those details with it so we can count which channels bring new founders. They are included in your account download and deleted with your account.",
    "Voting and some public forms use a hash derived from the request’s IP address and browser user-agent to help limit duplicate submissions and abuse. Security checks and rate limits may also process request information. These identifiers help enforce voting controls; they are not proof that every vote comes from a unique person.",
    "Cloudflare Turnstile receives browser and request information, including your IP address, when its security check is shown on forms. We send the challenge token to Cloudflare for verification. Hosting, database, file storage and email services process the information needed to deliver their respective functions.",
  ] },
  { title: "Page speed and error reports", paragraphs: [
    "We use Grafana Faro, a service of Grafana Labs, to learn how fast pages load and when something breaks in the browser. Reports go to Grafana Labs' servers and contain the page visited, loading times, error messages, browser and device type, and a random identifier kept only until you close the tab. As with any web request, Grafana Labs' servers also receive your IP address.",
    "Our report filter removes selected email addresses, URL query strings and identifiers. Error messages and page paths may still contain personal information. Avoid putting personal details in URLs or error messages. We configure Faro without console capture or session replay. Faro and the first-source cookie run only after you choose OK. Turn off analytics using Cookie choices in the footer at any time. Browsers that send a Do Not Track or Global Privacy Control signal are left out.",
  ] },
  { title: "How information is used", paragraphs: [
    "We use submitted information to operate accounts, review and publish startup profiles and comments, deliver requested updates, respond to messages, maintain voting totals and prevent abuse. Staff responsible for these workflows can access the records needed to carry them out.",
    "Public comments are published after approval rather than treated only as anonymous, aggregated feedback. Standalone planning tools work locally. Connected startup workspaces save tool drafts to our servers. Beta tester requests are a separate, optional feature described above; they do not create an order, payment, investment, or entitlement. Preorders for listed startups aren't open during the pilot. Optional paid founder services are sold on Payhip.",
  ] },
  { title: "Retention, access and choices", paragraphs: [
    "We keep personal information only while it is needed for the purpose described in this notice, to operate your account or requested service, to address safety or legal issues, or as otherwise permitted or required by law. Declined beta requests have their identifying details removed. Founders can remove approved request records from their dashboard; you can also contact us to request withdrawal, access, correction, or deletion. Local drafts remain in your browser until you clear them, sign out of the account, or the browser removes its storage; downloaded copies remain wherever you save them.",
    "You may contact us to exercise privacy rights available to you under applicable law, including asking about your personal information, requesting correction or erasure, withdrawing consent where consent is the basis for processing, or raising a grievance. Tell us which account or record your request concerns. We may need to verify your identity and may retain information where law requires or permits it. Removing information from Anshkosh cannot remove copies a founder or another recipient has already saved outside the platform.",
  ] },
  { title: "Security practices", paragraphs: [
    "We use HTTPS for the site, access checks for account and workspace records, and security checks and rate limits for certain forms. Some abuse checks use a hash of the request IP address and browser user-agent. No security measure can prevent every incident. Contact us if you suspect unauthorized access.",
  ] },
  { title: "Children and data breaches", paragraphs: [
    "Accounts, startup submissions, comments and beta requests are for people aged 18 or older. We ask for an age confirmation and do not provide parental consent. Contact us if you believe a child has submitted personal information.",
    "If a breach affects your personal data, we will notify you as required by law and explain what happened, the likely impact, protective steps and a contact point. When the relevant DPDP provisions commence, we will notify affected people and the Board without delay and provide further Board details within 72 hours unless an extension is permitted. Applicable reportable incidents may also require notification to CERT-In within six hours. Deletion is subject to applicable statutory retention. Intermediary rules can require retention of registration information for 180 days after cancellation and specified removed content and associated records for 180 days or longer if law requires. The phased DPDP Rules also provide for at least one year of relevant processing records and logs for specified purposes. If an applicable inactivity erasure rule requires notice, we will notify you at least 48 hours before erasure.",
  ] },
  { title: "Do not submit sensitive material", paragraphs: [
    "Do not put passwords, financial credentials, private health information, confidential trade secrets or other highly sensitive material into public profile fields or discussions. Use only media and personal details you have permission to share. On a shared device, take care with locally saved tool drafts too.",
  ] },
];

export default function PrivacyPage() {
  return (
    <section className="min-h-screen bg-white py-16 md:py-24">
      <div className="mx-auto max-w-3xl px-4">
        <span className="mb-4 block text-xs font-semibold uppercase tracking-widest text-coral-500">Pilot privacy notice</span>
        <h1 className="mb-4 font-heading text-4xl font-bold tracking-tight text-gray-900 md:text-5xl">Privacy Notice</h1>
        <LegalMeta>
          <p>Updated 31 December 2026</p>
          <p>Data fiduciary and operator: <OperatorDetails /></p>
          <p>Questions and grievances: <a className="font-semibold text-coral-700 underline" href="mailto:hello@anshkosh.com">hello@anshkosh.com</a></p>
        </LegalMeta>
        <p className="mb-8 text-base leading-relaxed text-gray-600">This notice describes personal information used for the Anshkosh startup discovery pilot, including accounts, discussions, voting, beta tester requests and free founder tools. The beta tester consent notice gives the specific details shown when you submit a tester request.</p>
        <p className="mb-6 text-gray-600">This notice describes our practices under applicable Indian law, including the Information Technology Act 2000 and SPDI Rules 2011. The Digital Personal Data Protection Act 2023 and Rules 2025 commence in phases. Most substantive provisions are scheduled for 13 May 2027.</p>
        <section className="mb-8">
          <h2 className="mb-3 font-heading text-2xl font-bold">Data, purposes and retention</h2>
          <div className="overflow-x-auto"><table className="w-full text-left text-sm text-gray-600">
            <thead><tr>{["Record", "Purpose", "Retention"].map(x => <th key={x} scope="col" className="border-b p-2">{x}</th>)}</tr></thead>
            <tbody>{dataRows.map(row => <tr key={row[0]}>{row.map((cell, i) => i === 0 ? <th key={i} scope="row" className="border-b p-2 align-top">{cell}</th> : <td key={i} className="border-b p-2 align-top">{cell}</td>)}</tr>)}</tbody>
          </table></div>
        </section>
        <LegalContents titles={[...sections.map(section => section.title), "Privacy requests and grievances", "Grievance Officer"]} />
        <div className="space-y-12">
          {sections.map(section => <section key={section.title} className="border-t border-gray-100 pt-8">
            <h2 id={headingId(section.title)} className="mb-4 scroll-mt-24 font-heading text-2xl font-bold text-gray-900">{section.title}</h2>
            <div className="space-y-4 text-base leading-relaxed text-gray-600">{section.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div>
          </section>)}
          <section className="border-t border-gray-100 pt-8">
            <h2 id="privacy-requests-and-grievances" className="mb-4 scroll-mt-24 font-heading text-2xl font-bold text-gray-900">Privacy requests and grievances</h2>
            <p className="text-base leading-relaxed text-gray-600">Anshkosh’s designated grievance contact is based in Hyderabad, India and can answer questions about how your information is handled and receive requests or grievances. Email <a href="mailto:hello@anshkosh.com" className="font-semibold text-coral-700 underline underline-offset-4">hello@anshkosh.com</a> or use our <Link href="/contact" className="font-semibold text-coral-700 underline underline-offset-4">contact page</Link>. If you are writing about a beta tester request, include the startup name and the email address you used. We aim to respond to privacy requests within 30 days. When the relevant DPDP provisions commence, you may request access to a summary of your personal data and processing, and information about recipients with whom it has been shared, subject to statutory exceptions. You may request correction, completion, updating or erasure and nominate another person to exercise your rights if you die or become unable to exercise them. Email us with the account or record identifier and the right or nomination you wish to exercise. Contact us first with your grievance. After exhausting our grievance process, you may approach the Data Protection Board of India when the relevant provisions are in force. Use the newsletter unsubscribe link or Cookie choices in the footer to withdraw those choices. <Link className="font-semibold text-coral-700 underline underline-offset-2" href="/beta-consent/withdraw">Withdraw a beta request</Link> without an account. You can also email us for help. Contact the founder separately if you want to stop participation in their product or request deletion of copies they already saved.</p>
            <p className="mt-4 text-base leading-relaxed text-gray-600">Read the <Link href="/beta-consent" className="font-semibold text-coral-700 underline underline-offset-4">Beta Tester Consent Notice</Link> for the specific information collected and shared for that feature.</p>
          </section>
          <section className="border-t border-gray-100 pt-8"><GrievanceOfficer /></section>
        </div>
      </div>
    </section>
  );
}
