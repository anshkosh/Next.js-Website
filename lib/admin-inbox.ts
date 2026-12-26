import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { reviewableRevisionWhere } from "@/lib/startup-revisions";
import { publicStartupWhere } from "@/lib/startup-visibility";

export const inboxTypes = ["startups", "changes", "comments", "updates", "stories"] as const;
export type InboxType = typeof inboxTypes[number];

// One definition of "waiting for staff", shared by the Inbox, the menu and the dashboard.
// Items under a startup that is not public are left out because they cannot be published.
export const inboxWhere = {
  startups: { status: "PENDING_REVIEW" } satisfies Prisma.StartupWhereInput,
  changes: reviewableRevisionWhere,
  comments: { status: "PENDING", deletedAt: null, startup: publicStartupWhere } satisfies Prisma.CommentWhereInput,
  // Comments and stories have their own cards, so only updates and founder replies come from here.
  updates: {
    status: { in: ["PENDING", "CHECKING", "FLAGGED", "UNAVAILABLE"] },
    OR: [
      { kind: "UPDATE", update: { status: "PENDING", startup: publicStartupWhere } },
      { kind: "REPLY", comment: { status: "APPROVED", pendingReply: { not: null }, startup: publicStartupWhere } },
    ],
  } satisfies Prisma.ContentModerationWhereInput,
  stories: { status: "PENDING_REVIEW", entry: { visibility: "PUBLIC", startup: publicStartupWhere } } satisfies Prisma.FounderJournalRevisionWhereInput,
};

export async function inboxCounts() {
  const [startups, changes, comments, updates, stories] = await Promise.all([
    db.startup.count({ where: inboxWhere.startups }),
    db.startupRevision.count({ where: inboxWhere.changes }),
    db.comment.count({ where: inboxWhere.comments }),
    db.contentModeration.count({ where: inboxWhere.updates }),
    db.founderJournalRevision.count({ where: inboxWhere.stories }),
  ]);
  return { startups, changes, comments, updates, stories, total: startups + changes + comments + updates + stories };
}
