import SearchResultsPage from "@/components/search/SearchResultsPage";
import { seoMetadata } from "@/lib/seo";
export const metadata = {
  ...seoMetadata({ title: "Search — Anshkosh", description: "Search Anshkosh startups, public founder names, stories, and categories.", path: "/search" }),
  robots: { index: false, follow: true },
};

export default function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  return SearchResultsPage({ searchParams });
}
