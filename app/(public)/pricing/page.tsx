export const dynamic = "force-dynamic";
import { FOUNDER_CALL_BOOKING, FOUNDER_CALL_END_DATE, FOUNDER_SERVICE_PRICES, PRIORITY_REVIEW_TRUST_LINE, PAYHIP } from "@/lib/founder-services";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata({ title: "Founder Services Pricing — Anshkosh", description: "Free startup listings and optional paid founder services.", path: "/pricing" });

const offers = [
  { title: "Priority Review", price: FOUNDER_SERVICE_PRICES.priorityReview, description: `Your profile reviewed within 2 working days. ${PRIORITY_REVIEW_TRUST_LINE}`, button: "Get priority review", url: PAYHIP.priorityReview, note: "Sold on Payhip" },
  { title: "Featured Week", price: FOUNDER_SERVICE_PRICES.featuredWeek, description: "7 days in the Featured row at the top of Discover, plus one social post about your startup. For published profiles.", button: "Feature your startup", url: PAYHIP.featuredWeek, note: "Sold on Payhip" },
  { title: "Launch Bundle", price: "Rs 799", description: `Founder Kit (${FOUNDER_SERVICE_PRICES.founderKit}), Pilot Pack (${FOUNDER_SERVICE_PRICES.pilotPack}) and one Featured Week (${FOUNDER_SERVICE_PRICES.featuredWeek}). Bought separately they cost Rs 1,297, so you save Rs 498.`, button: "Get the bundle", url: PAYHIP.launchBundle, note: "Sold on Payhip" },
];

export default function PricingPage() {
  return <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
    <h1 className="font-heading text-4xl font-bold">Founder services pricing</h1>
    <p className="mt-4 max-w-2xl text-gray-700">Listing your startup on Anshkosh is free and stays free. If you want to move faster or reach more people, these optional services help.</p>
    <h2 className="mt-10 font-heading text-2xl font-bold">Optional services</h2>
    <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{offers.map(offer => <article key={offer.title} className="flex flex-col rounded-2xl border border-gray-200 p-6">
      <h3 className="font-heading text-2xl font-bold">{offer.title}</h3>
      <p className="mt-3 text-xl font-semibold text-coral-700">{offer.price}</p>
      <p className="mb-6 mt-3 text-gray-700">{offer.description}</p>
      {offer.title === "Launch Bundle" && <ul className="mb-6 list-disc space-y-2 pl-5 text-sm text-gray-700">
        <li>Founder Kit helps you interview customers and test an offer over 14 days with scripts and workbooks.</li>
        <li>For B2B SaaS founders, the Pilot Pack includes a handbook, seven editable templates and a cost estimator to scope a trial, agree success measures and record the buying decision.</li>
        <li>Featured Week gives your published profile 7 days in the Featured row and one social post.</li>
      </ul>}
      <a href={offer.url} target="_blank" rel="noopener" className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-coral-600 px-4 font-semibold text-white hover:bg-coral-700">{offer.button}</a>
      <p className="mt-2 text-xs text-gray-600">{offer.note}</p>
    </article>)}</div>
    <section className="mt-12 max-w-3xl"><h2 className="font-heading text-2xl font-bold">Free founder call</h2>
      <p className="mt-3 text-gray-700">One hour with Rinu to plan your first 10 customers: who to sell to first, which channels to try, and a first outreach message. Includes a one-page plan after the call. 3 calls a week. Free during the pilot, until {FOUNDER_CALL_END_DATE}.</p>
      <a href={FOUNDER_CALL_BOOKING} target="_blank" rel="noopener" className="mt-4 inline-flex min-h-11 items-center justify-center rounded-xl border border-gray-300 bg-white px-4 font-semibold text-gray-900 hover:border-coral-500 hover:text-coral-700">Book a free call</a>
      <p className="mt-2 text-xs text-gray-600">Booked on Calendly</p>
    </section>
    <section className="mt-12 max-w-3xl"><h2 className="font-heading text-2xl font-bold">How paid placement works</h2>
      <p className="mt-3 text-gray-700">Featured startups are marked &apos;Featured · Paid placement&apos; on Discover. If they are on the Startup Wall, they get a larger tile there. Featuring doesn&apos;t change votes, the leaderboard or review decisions, and it isn&apos;t an endorsement. After you buy, email <a className="underline" href="mailto:hello@anshkosh.com">hello@anshkosh.com</a> and we&apos;ll confirm the details. Refund terms are on each product page.</p>
    </section>
  </div>;
}
