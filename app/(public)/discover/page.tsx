import SearchPage from "@/components/search/SearchResultsPage";
import { paidFeaturedWhere } from "@/lib/founder-services";
import { publicStartupWhere } from "@/lib/startup-visibility";
import { startupSearchWhere } from "@/lib/startup-search";
import { publicStartupCard, publicStartupCardSelect } from "@/lib/public-startup-card";
import { sortBySignals, withActivitySignals } from "@/lib/leaderboard";
import { db } from "@/lib/db";
import { Prisma } from "@prisma/client";
import StartupCard from "@/components/startup/StartupCard";
import SearchBar from "@/components/search/SearchBar";
import { cookies } from "next/headers";
import Link from "next/link";
import { seoMetadata } from "@/lib/seo";
import ErrorState, { recoveryLinkClass, secondaryRecoveryLinkClass } from "@/components/site/ErrorState";
import { pageNumber, pageHref, searchText } from "@/lib/pagination";
import PublicPageIntro from "@/components/layout/PublicPageIntro";

export const dynamic = "force-dynamic";

const SORTS = [
  // Signals include activity points that are computed, not stored, so this option
  // is ordered by sortBySignals; the query order breaks ties by newest.
  { value: "votes", label: "Most signals", orderBy: [{ createdAt: "desc" }] },
  { value: "newest", label: "Newest", orderBy: [{ createdAt: "desc" }] },
  { value: "updated", label: "Recently updated", orderBy: [{ updatedAt: "desc" }] },
] as const satisfies { value: string; label: string; orderBy: Prisma.StartupOrderByWithRelationInput[] }[];

export const metadata = seoMetadata({
  title: "Discover Startups — Anshkosh",
  description: "Browse Indian startup profiles by category, review the evidence founders share, and join public discussions.",
  path: "/discover",
});

async function startupsBySignals(where: Prisma.StartupWhereInput, cookieId: string | undefined, skip: number, take: number) {
  const ids = (await sortBySignals(await db.startup.findMany({ where, select: { id: true }, orderBy: [...SORTS[0].orderBy] })))
    .slice(skip, skip + take).map(row => row.id);
  if (!ids.length) return [];
  const rows = await db.startup.findMany({ where: { ...where, id: { in: ids } }, select: publicStartupCardSelect(cookieId) });
  const byId = new Map(rows.map(row => [row.id, row]));
  return ids.flatMap(id => byId.get(id) ?? []);
}

export default async function DiscoverPage(props: {
  searchParams?: Promise<{
    category?: string;
    q?: string;
    page?: string;
    sort?: string;
  }>;
}) {
  const searchParams = await props.searchParams;
  const categorySlug = searchText(searchParams?.category, 100);
  const query = searchText(searchParams?.q);
  if (query && !categorySlug && !searchParams?.page && !searchParams?.sort) return SearchPage({ discover: true, searchParams: Promise.resolve({ q: query }) });
  const page = pageNumber(searchParams?.page);
  const sort = SORTS.find(option => option.value === searchParams?.sort) ?? SORTS[0];
  // Links keep the default sort out of the URL.
  const sortParam = sort === SORTS[0] ? undefined : sort.value;
  // Fill complete rows in both the two- and three-column layouts.
  const pageSize = 24;

  if (!process.env.DATABASE_URL) {
    return (
      <div className="w-full">
        <PublicPageIntro compact title={<>Discover <span className="text-coral-500">Startups</span></>} description="Explore startup profiles, review what founders share about their idea and product, and join public discussions.">
            <Link href="/categories" className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 px-5 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-coral-500 hover:text-coral-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral-500">
              Browse categories
            </Link>
            <Link href="/leaderboard" className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 px-5 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-coral-500 hover:text-coral-600">View leaderboard</Link>
        </PublicPageIntro>
        <section className="container mx-auto px-4 py-12 max-w-3xl">
          <div className="rounded-2xl border border-coral-100 bg-coral-50 p-8 text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-2">The directory is unavailable right now</h2>
            <p className="text-gray-600 mb-6">Please try again later. Founders can still read about the pilot and prepare a profile for review.</p>
            <p className="text-gray-600 mb-6">Learn <Link href="/faq" className="text-coral-600 underline">how public validation works</Link> and read our <Link href="/trust-safety" className="text-coral-600 underline">trust and safety standards</Link>.</p>
            <Link href="/startup/new" className="inline-flex min-h-12 items-center rounded-xl bg-coral-600 px-6 py-3 font-semibold text-white hover:bg-coral-700">List your startup</Link>
          </div>
        </section>
      </div>
    );
  }

  const cookieStore = await cookies();
  const cookieId = cookieStore.get("anshkosh_vid")?.value;

  const where: Prisma.StartupWhereInput = {
    ...publicStartupWhere,
  };

  if (categorySlug && categorySlug !== "all") {
    where.category = { slug: categorySlug };
  }

  if (query && query.trim() !== "") {
    where.AND = startupSearchWhere(query);
  }

  const unfiltered = !categorySlug && !query;

  const [startups, totalCount, categories, featured] = await Promise.all([
    sort === SORTS[0]
      ? startupsBySignals(where, cookieId, (page - 1) * pageSize, pageSize)
      : db.startup.findMany({
          where,
          select: publicStartupCardSelect(cookieId),
          orderBy: sort.orderBy,
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
    db.startup.count({ where }),
    db.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, slug: true, iconName: true },
    }),
    db.startup.findMany({
      where: { ...publicStartupWhere, ...paidFeaturedWhere() },
      select: publicStartupCardSelect(cookieId),
      orderBy: [{ featuredFrom: "desc" }, { id: "desc" }],
      take: 3,
    }),
  ]);

  const totalPages = Math.ceil(totalCount / pageSize);
  const [formattedStartups, featuredCards] = await Promise.all([
    withActivitySignals(startups.map(publicStartupCard)),
    withActivitySignals(featured.map(publicStartupCard)),
  ]);

  return (
    <div className="w-full">
      <PublicPageIntro compact title={<>Discover <span className="text-coral-500">Startups</span></>} description="Explore startup profiles, review what founders share about their idea and product, and join public discussions." />

      <section aria-label="Directory controls" className="container mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5">
        <SearchBar categories={categories} />
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/categories" className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-coral-500 hover:text-coral-600">
            Browse categories
          </Link>
          <Link href="/leaderboard" className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:border-coral-500 hover:text-coral-600">View leaderboard</Link>
          <Link href="/startup-wall" className="inline-flex min-h-11 items-center rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700">Startup Wall</Link>
          <Link href="/startup/new" className="inline-flex min-h-11 items-center rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition-colors hover:border-coral-500 hover:text-coral-700">List your startup</Link>
        </div>
      </section>

      {featuredCards.length > 0 && <section aria-labelledby="featured-title" className="container mx-auto max-w-7xl px-4 pb-8 pt-2">
        <h2 id="featured-title" className="mb-4 font-heading text-2xl font-bold text-gray-900">Featured</h2>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featuredCards.map(startup => <div key={startup.id}>
            <p className="mb-2 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">Featured · Paid placement</p>
            <StartupCard startup={startup} />
          </div>)}
        </div>
      </section>}

      {query && <p className="container mx-auto mb-4 max-w-7xl px-4 text-gray-700">Results for &quot;{query}&quot; <Link href="/discover" className="ml-2 font-semibold text-coral-700 underline">Clear</Link></p>}
      {/* Main Content */}
      <section aria-labelledby={formattedStartups.length > 0 ? "discover-grid-title" : undefined} className="container mx-auto max-w-7xl px-4 pb-12 pt-2">
        {formattedStartups.length > 0 && (
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="discover-grid-title" className="font-heading text-2xl font-bold text-gray-900">
                {query || (categorySlug && categorySlug !== "all") ? "Matching startups" : "All startups"}
              </h2>
              <p className="mt-1 text-sm text-gray-600 tabular-nums">
                {unfiltered
                  ? `${totalCount.toLocaleString("en-IN")} published in total`
                  : `${totalCount.toLocaleString("en-IN")} ${totalCount === 1 ? "startup" : "startups"}`}
              </p>
            </div>
            <nav aria-label="Sort startups" className="flex flex-wrap items-center gap-1 text-sm">
              <span className="mr-1 text-gray-600">Sort:</span>
              {SORTS.map(option => (
                <Link
                  key={option.value}
                  href={pageHref("/discover", 1, { q: query, category: categorySlug, sort: option === SORTS[0] ? undefined : option.value })}
                  aria-current={option === sort ? "true" : undefined}
                  className={`inline-flex min-h-10 items-center rounded-full px-3 font-medium transition-colors duration-(--duration-quick) ${option === sort ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-100"}`}
                >
                  {option.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {formattedStartups.length > 0 ? (
            formattedStartups.map((startup, index) => (
              <StartupCard key={startup.id} startup={startup} preloadLogo={index < 3} />
            ))
          ) : (
            <div className="col-span-full rounded-2xl border border-gray-100 bg-white">
              <ErrorState
                compact
                headingLevel={2}
                status="No startups found"
                title="Kosh came back empty-pawed."
                message={query || (categorySlug && categorySlug !== "all")
                  ? "No startups matched these filters. Try a broader search or explore another category."
                  : page > 1
                    ? "There are no startup profiles on this page. Head back to the first page to keep exploring."
                    : "There aren’t any public startup profiles here yet. Building something? Yours could be first."}
                foxComment="I found a squirrel. It declined to pitch."
              >
                {query || (categorySlug && categorySlug !== "all") || page > 1 ? (
                  <Link href="/discover" className={recoveryLinkClass}>{query || (categorySlug && categorySlug !== "all") ? "Clear all filters" : "Back to first page"}</Link>
                ) : (
                  <Link href="/startup/new" className={recoveryLinkClass}>List your startup</Link>
                )}
                <Link href="/categories" className={secondaryRecoveryLinkClass}>Browse categories</Link>
              </ErrorState>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-12 flex justify-center gap-2">
            {page > 1 && (
              <Link
                href={pageHref("/discover", page - 1, { q: query, category: categorySlug, sort: sortParam })}
                className="px-4 py-2 border border-gray-200 rounded-md text-gray-600 hover:bg-gray-50 font-medium"
              >
                Previous
              </Link>
            )}
            <span className="px-4 py-2 text-gray-500">
              Page {page} of {totalPages}
            </span>
            {page < totalPages && (
              <Link
                href={pageHref("/discover", page + 1, { q: query, category: categorySlug, sort: sortParam })}
                className="px-4 py-2 border border-gray-200 rounded-md text-gray-600 hover:bg-gray-50 font-medium"
              >
                Next
              </Link>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
