import { viewerSession } from "@/lib/viewer-session";
import { db } from "@/lib/db";

import { getSettingValue } from "@/app/actions/settings.actions";
import { PILOT_DESCRIPTION, seoMetadata } from "@/lib/seo";
import { Suspense } from "react";
import { RankingRowsLoading } from "@/components/layout/PublicListLoading";

import LandingHero from "@/components/landing/LandingHero";
import LandingMission from "@/components/landing/LandingMission";
import LandingFounderStory from "@/components/landing/LandingFounderStory";
import TopRankedStartups from "@/components/landing/TopRankedStartups";
import LandingParticipation from "@/components/landing/LandingParticipation";
import LandingFAQTeaser from "@/components/landing/LandingFAQTeaser";
import { removedStartupIds } from "@/lib/removed-startups";
import LandingCTA from "@/components/landing/LandingCTA";
import LandingFeaturedOn from "@/components/landing/LandingFeaturedOn";

export const metadata = seoMetadata({
  title: "Anshkosh — Explore Indian Startups and What Founders Are Building",
  description: PILOT_DESCRIPTION,
  path: "/",
});

export default async function HomePage() {
  const session = await viewerSession();
  const limit = process.env.DATABASE_URL ? Math.max(1, Number(await getSettingValue("max_startups_per_user", "1")) || 1) : 1;
  const used = session?.user ? await db.startup.count({ where: { founderId: session.user.id, id: { notIn: await removedStartupIds() } } }) : 0;
  const canList = used < limit;
  return (
    <div className="w-full">
      <LandingHero canList={canList} />
      <LandingFounderStory />
      <Suspense fallback={<RankingRowsLoading />}>
        <TopRankedStartups />
      </Suspense>
      <LandingParticipation />
      <LandingMission />
      <LandingFAQTeaser />
      <LandingCTA canList={canList} />
      <LandingFeaturedOn />
    </div>
  );
}
