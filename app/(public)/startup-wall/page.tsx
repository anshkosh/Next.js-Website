import StartupWallGallery from "@/components/startup/StartupWallGallery";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { loginHref } from "@/lib/login-return";
import { db } from "@/lib/db";
import { seoMetadata } from "@/lib/seo";
import { visibleWallStartupWhere, orderWallTiles } from "@/lib/startup-wall";
import { categoryLabel } from "@/lib/category-label";
import { isPaidFeatured } from "@/lib/founder-services";
export const dynamic = "force-dynamic";
export const metadata = seoMetadata({ title: "Startup Wall — Anshkosh", description: "Discover startups through their logos and creatives. Visit a startup profile to learn more.", path: "/startup-wall" });
export default async function StartupWallPage() {
  const now = new Date();
  const placements = process.env.DATABASE_URL ? await db.featuredStartup.findMany({
    // An ordinary Wall placement remains after its temporary spotlight ends.
    where: { startup: visibleWallStartupWhere, OR: [{ featuredFrom: null }, { featuredUntil: null }, { featuredUntil: { gt: now } }], AND: [{ OR: [{ featuredFrom: null }, { featuredFrom: { lte: now } }] }] },
    select: { sortOrder: true, featuredFrom: true, featuredUntil: true, startup: {
      select: { id: true, name: true, slug: true, logoUrl: true, wallImageUrl: true, wallOptIn: true, featuredFrom: true, featuredUntil: true, category: { select: { name: true } } },
    } },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  }) : [];
  const rows = placements.map(({ startup, sortOrder, featuredFrom, featuredUntil }) => ({
    ...startup,
    wallImageUrl: startup.wallOptIn ? startup.wallImageUrl : "",
    featuredEntry: { sortOrder, featuredFrom, featuredUntil },
  }));
  const tiles = orderWallTiles(rows, now).filter(row => row.wallImageUrl || row.logoUrl);
  const wallItems = tiles.map(({ category, featuredEntry, featuredFrom, featuredUntil, ...startup }) => ({
    ...startup,
    category: categoryLabel(category.name),
    promotion: isPaidFeatured({ featuredFrom, featuredUntil }, now) ? "paid" as const
      : featuredEntry?.featuredUntil && featuredEntry.featuredUntil > now ? "spotlight" as const : null,
  }));
  const session = process.env.DATABASE_URL ? await auth.api.getSession({ headers: await headers() }) : null;
  let promoteHref: string | null = loginHref("/startup-wall");
  if (session?.user.banned) promoteHref = null;
  else if (session?.user) {
    const owned = await db.startup.findMany({
      where: { founderId: session.user.id }, select: { id: true, status: true },
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    const visibleIds = new Set(tiles.map(startup => startup.id));
    const eligible = owned.filter(startup => !visibleIds.has(startup.id));
    const target = eligible.find(startup => startup.status === "LIVE") ?? eligible.find(startup => ["DRAFT", "REJECTED"].includes(startup.status));
    promoteHref = target ? `/startup/${target.id}/edit#startup-wall-settings` : owned.length === 0 ? "/startup/new" : null;
  }
  return <StartupWallGallery items={wallItems} promoteHref={promoteHref} />;
}
