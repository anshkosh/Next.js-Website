export const dynamic = "force-dynamic";
import { FOUNDER_CALL_BOOKING, FOUNDER_CALL_END_DATE, FOUNDER_SERVICE_PRICES, PRIORITY_REVIEW_TRUST_LINE, PAYHIP } from "@/lib/founder-services";
import { getSettingValue } from "@/app/actions/settings.actions";
import { seoMetadata } from "@/lib/seo";

export const metadata = seoMetadata({ title: "Founder Services Pricing — Anshkosh", description: "Free startup listings and optional paid founder services.", path: "/pricing" });

const offers = [
  { title: "Priority Review", price: FOUNDER_SERVICE_PRICES.priorityReview, description: `Your profile reviewed within 2 working days. ${PRIORITY_REVIEW_TRUST_LINE}`, button: "Get priority review", url: PAYHIP.priorityReview, note: "Sold on Payhip" },
  { title: "Featured Week", price: FOUNDER_SERVICE_PRICES.featuredWeek, description: "7 days in the Featured row at the top of Discover, plus one social post about your startup. For published profiles.", button: "Feature your startup", url: PAYHIP.featuredWeek, note: "Sold on Payhip" },
  { title: "Launch Bundle", price: "Rs 799", description: "Founder Kit + Pilot Pack + one Featured Week. Save Rs 498.", button: "Get the bundle", url: PAYHIP.launchBundle, note: "Sold on Payhip" },
  { title: "Free founder call", price: `Free during the pilot, until ${FOUNDER_CALL_END_DATE}`, description: "One hour with Rinu to plan your first 10 customers: who to sell to first, which channels to try, and a first outreach message. Includes a one-page plan after the call. 3 calls a week.", button: "Book a free call", url: FOUNDER_CALL_BOOKING, note: "Booked on Calendly" },
];

export default async function PricingPage() {
  const timing = await getSettingValue("free_review_timing", "Free review timing to be confirmed") || "Free review timing to be confirmed";
  return <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
    <h1 className="font-heading text-4xl font-bold">Founder services pricing</h1>
    <p className="mt-4 max-w-2xl text-gray-700">Listing your startup on Anshkosh is free and stays free. If you want to move faster or reach more people, these optional services help.</p>
    <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">{offers.map(offer => <article key={offer.title} className="flex flex-col rounded-2xl border border-gray-200 p-6">
      <h2 className="font-heading text-2xl font-bold">{offer.title}</h2>
      <p className="mt-3 text-xl font-semibold text-coral-700">{offer.price}</p>
      <p className="mb-6 mt-3 text-gray-700">{offer.title === "Priority Review" && <span className="mb-2 block">{timing}</span>}{offer.description}</p>
      <a href={offer.url} target="_blank" rel="noopener" className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-coral-600 px-4 font-semibold text-white hover:bg-coral-700">{offer.button}</a>
      <p className="mt-2 text-xs text-gray-600">{offer.note}</p>
    </article>)}</div>
    <section className="mt-12 max-w-3xl"><h2 className="font-heading text-2xl font-bold">How paid placement works</h2>
      <p className="mt-3 text-gray-700">Featured startups are marked &apos;Featured · Paid placement&apos;. Featuring doesn&apos;t change votes, the leaderboard or review decisions, and it isn&apos;t an endorsement. After you buy, email <a className="underline" href="mailto:hello@anshkosh.com">hello@anshkosh.com</a> and we&apos;ll confirm the details. Refund terms are on each product page.</p>
    </section>
  </div>;
}
