import { spotlightStartupWhere, newestWallOrder, liveWallCandidateWhere } from "@/lib/startup-wall";
import { db } from "@/lib/db";
import FeaturedManager from "./FeaturedManager";
import { requireStaffPage } from "@/lib/staff-session";

export const dynamic = "force-dynamic";

export default async function AdminFeaturedPage() {
  const session = await requireStaffPage();

  const now = new Date();
  const featuredEntries = await db.featuredStartup.findMany({
    where: { OR: [{ featuredFrom: null }, { featuredUntil: null }, { featuredUntil: { gt: now } }] },
    include: {
      startup: {
        select: {
          id: true,
          name: true,
          slug: true,
          logoUrl: true,
          wallImageUrl: true,
          wallOptIn: true,
          wallAdminPlacement: true,
          tagline: true,
        },
      },
    },
    // Temporary entries are placed first; all other entries retain their manual order.
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  const liveStartups = await db.startup.findMany({
    where: liveWallCandidateWhere,
    select: { id: true, name: true, slug: true, logoUrl: true, wallImageUrl: true, wallOptIn: true, wallAdminPlacement: true, createdAt: true },
    orderBy: newestWallOrder,
  });
  const latest = await db.startup.findFirst({
    where: spotlightStartupWhere,
    select: { id: true, name: true, slug: true, logoUrl: true, createdAt: true },
    orderBy: newestWallOrder,
  });
  const candidates = liveStartups.map(startup => {
    const optedIn = startup.wallOptIn && Boolean(startup.wallImageUrl || startup.logoUrl);
    const reason = optedIn ? undefined : !startup.logoUrl ? "No logo"
      : startup.wallAdminPlacement === false ? "Founder withdrew from the Wall"
      : session.user.role !== "admin" ? "Admin placement required" : undefined;
    return { id: startup.id, name: startup.name, adminPlacement: !optedIn, reason };
  });

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 font-heading">
          Manage Startup Wall
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage placements for live startups. Admin placements use the published profile logo. Founders can withdraw either kind of placement.
        </p>
      </div>

      <FeaturedManager
        featuredList={featuredEntries}
        availableStartups={candidates}
        latestLiveStartup={latest}
      />
    </div>
  );
}

export const metadata = { title: 'Featured | Anshkosh Admin' };
