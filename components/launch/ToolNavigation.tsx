import Link from "next/link";
import FadeScroller from "@/components/ui/FadeScroller";
import { FOUNDER_TOOLS } from "@/lib/founder-toolkit";

export default function ToolNavigation({ active }: { active: string }) {
  return <nav aria-label="Launch tools" className="my-8 border-b border-gray-200 pb-5">
    <FadeScroller active={active} className="gap-2 sm:flex-wrap">
      {FOUNDER_TOOLS.map(({ id, title }) => <Link key={id} href={`/launch-support/${id}`} aria-current={active === id ? "page" : undefined}
        className={`inline-flex min-h-11 shrink-0 items-center rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-coral-500 ${active === id ? "border-coral-200 bg-coral-50 text-coral-800" : "border-gray-200 bg-white text-gray-700 hover:border-coral-300"}`}>{title}</Link>)}
    </FadeScroller>
  </nav>;
}
