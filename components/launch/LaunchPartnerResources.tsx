import { ExternalLink, Mail, Rocket } from "lucide-react";
import { PARTNER_LINKS } from "@/lib/partner-links";

const resources = [
  {
    name: "PeerPush", category: "Product launches", icon: Rocket,
    description: "Explore launch options for software products and get your product in front of founders and early users.",
    action: "Launch on PeerPush", url: PARTNER_LINKS.peerpush,
    disclosure: "Affiliate link: Anshkosh may earn a commission if you buy a paid launch, at no extra cost to you.",
  },
  {
    name: "Google Workspace", category: "Business tools", icon: Mail,
    description: "Set up business email on your domain with Gmail, Drive and Meet for your team.",
    action: "Get Google Workspace", url: PARTNER_LINKS.workspace,
    disclosure: "Referral link: Anshkosh may earn a reward if you sign up, at no extra cost to you.",
  },
] as const;

export default function LaunchPartnerResources() {
  return <section aria-labelledby="partner-resources-heading" className="mt-6 rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-6">
    <h4 id="partner-resources-heading" className="font-heading text-xl font-bold text-gray-900">Launch resources</h4>
    <p className="mt-1 text-sm text-gray-600">Optional services from external partners.</p>
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      {resources.map(({ name, category, icon: Icon, description, action, url, disclosure }) =>
        <article key={name} className="flex min-w-0 flex-col rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-coral-50 text-coral-700"><Icon aria-hidden="true" size={22} /></span>
            <div><p className="text-xs font-semibold text-coral-700">{category}</p><h5 className="font-heading text-lg font-bold text-gray-900">{name}</h5></div>
          </div>
          <p className="mb-4 mt-3 text-sm leading-relaxed text-gray-700">{description}</p>
          <a href={url} target="_blank" rel="sponsored noopener" className="mt-auto inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-lg border border-coral-300 px-4 text-sm font-semibold text-coral-800 hover:bg-coral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-600">
            {action} <ExternalLink aria-hidden="true" size={15} /><span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="mt-3 text-xs leading-relaxed text-gray-600 md:min-h-9">{disclosure}</p>
        </article>
      )}
    </div>
  </section>;
}
