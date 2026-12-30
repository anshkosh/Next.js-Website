"use server";
import { validStaffRemovalReason } from "@/lib/removal-reason";

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { deliverNotification } from "@/lib/notification-outbox";
import { storeApprovedCommentEmail } from "@/lib/comment-notifications";
import { commenterEmailHash, moderationExpiry, parseModerationDuration } from "@/lib/commenter-restrictions";
import { revalidateSavedPath } from "@/lib/cache-after-save";
import { recordStaffActivity } from "@/lib/staff-activity";
import { getStaffSession } from "@/lib/staff-session";

type CommentModerationResult = { error: string } | { success: true; notificationPending?: boolean };

async function getModerator() {
  const session = await getStaffSession();
  if (!session) return null;
  return session.user;
}

function validReason(reason: unknown): reason is string {
  return typeof reason === "string" && reason.trim().length >= 5 && reason.trim().length <= 500;
}

function validId(id: unknown): id is string {
  return typeof id === "string" && id.length > 0 && id.length <= 100;
}

function refreshModeration(commentSlug?: string) {
  revalidateSavedPath("/admin/comments");
  revalidateSavedPath("/admin/bans");
  revalidateSavedPath("/admin/content-review");
  revalidateSavedPath("/");
  revalidateSavedPath("/leaderboard");
  if (commentSlug) revalidateSavedPath(`/startups/${commentSlug}`);
}

export async function blockCommenterFromComment(commentId: string, reason: string, durationValue: string) {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(commentId) || !validReason(reason)) return { error: "Add a reason of 5–500 characters." };
  const duration = parseModerationDuration(durationValue);
  if (!duration) return { error: "Choose a valid block duration." };

  const now = new Date();
  const expiresAt = moderationExpiry(duration, now);
  try {
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Comment" WHERE id = ${commentId} FOR UPDATE`;
      const comment = await tx.comment.findUnique({ where: { id: commentId }, select: { authorEmail: true, authorUserId: true, startup: { select: { slug: true } } } });
      if (!comment) return { error: "Comment no longer exists." };
      if (!comment.authorUserId) return { error: "This email was not verified when the comment was submitted, so it cannot be blocked safely." };
      const linkedUser = await tx.user.findUnique({ where: { id: comment.authorUserId }, select: { role: true } });
      if (linkedUser?.role !== "user") return { error: "Only ordinary user accounts can be restricted here." };
      const emailHash = commenterEmailHash(comment.authorEmail);
      if (!emailHash) return { error: "Commenter restrictions are unavailable until the server secret is configured." };
      const existing = await tx.commenterBlock.findUnique({ where: { emailHash } });
      if (existing && !existing.revokedAt && (!existing.expiresAt || existing.expiresAt > now)) return { error: "This email is already blocked from commenting." };
      if (existing) {
        await tx.commenterBlock.update({ where: { id: existing.id }, data: { reason: reason.trim(), sourceCommentId: commentId, accountBanId: null, expiresAt, createdAt: now, createdById: moderator.id, revokedAt: null, revokedById: null } });
      } else {
        await tx.commenterBlock.create({ data: { emailHash, reason: reason.trim(), sourceCommentId: commentId, expiresAt, createdById: moderator.id } });
      }
      return { success: true as const, slug: comment.startup.slug };
    });
    if (result.error) return result;
    await recordStaffActivity(moderator, "Blocked commenter email", { kind: "comment", id: commentId }, reason);
    refreshModeration(result.slug);
    return { success: true };
  } catch {
    return { error: "The commenter block could not be saved. Refresh and try again." };
  }
}

export async function banCommentAccount(commentId: string, reason: string, durationValue: string) {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(commentId) || !validReason(reason)) return { error: "Add a reason of 5–500 characters." };
  const duration = parseModerationDuration(durationValue);
  if (!duration) return { error: "Choose a valid ban duration." };

  const comment = await db.comment.findUnique({ where: { id: commentId }, select: { authorUserId: true, authorEmail: true, startup: { select: { slug: true } } } });
  if (!comment?.authorUserId) return { error: "This comment is not linked to a verified Anshkosh account. Use the commenter block instead." };

  const now = new Date();
  const expiresAt = moderationExpiry(duration, now);
  const banId = randomUUID();
  const banMarker = `[moderation-ban:${banId}]`;
  try {
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${comment.authorUserId} FOR UPDATE`;
      const target = await tx.user.findUnique({ where: { id: comment.authorUserId! }, select: { id: true, role: true, banned: true, banReason: true, banExpires: true } });
      if (!target || target.role !== "user" || target.id === moderator.id) return { error: "Only ordinary user accounts linked to this comment can be banned here." };
      if (target.banned && (!target.banExpires || target.banExpires > now)) return { error: "This account already has an active ban." };

      await tx.$queryRaw`SELECT id FROM "Comment" WHERE id = ${commentId} FOR UPDATE`;
      const lockedComment = await tx.comment.findUnique({ where: { id: commentId }, select: { authorEmail: true, authorUserId: true, startup: { select: { slug: true } } } });
      if (!lockedComment || lockedComment.authorUserId !== target.id) return { error: "The verified account link changed or the comment no longer exists." };
      const emailHash = commenterEmailHash(lockedComment.authorEmail);
      if (!emailHash) return { error: "Account bans are unavailable until the server secret is configured." };

      const previous = await tx.moderationAccountBan.findFirst({ where: { targetUserId: target.id, revokedAt: null }, orderBy: { createdAt: "desc" } });
      if (previous) {
        const stillOwnsBan = target.banned && target.banReason?.includes(previous.banMarker);
        if (stillOwnsBan && (!previous.expiresAt || previous.expiresAt > now)) return { error: "This account already has an active moderation ban." };
        await tx.moderationAccountBan.update({ where: { id: previous.id }, data: { revokedAt: previous.expiresAt && previous.expiresAt <= now ? previous.expiresAt : now, sourceCommentId: null } });
      }

      await tx.moderationAccountBan.create({ data: { id: banId, targetUserId: target.id, sourceCommentId: commentId, reason: reason.trim(), banMarker, expiresAt, createdById: moderator.id } });
      await tx.user.update({ where: { id: target.id }, data: { banned: true, banReason: `${banMarker} ${reason.trim()}`, banExpires: expiresAt } });
      await tx.session.deleteMany({ where: { userId: target.id } });

      const existingBlock = await tx.commenterBlock.findUnique({ where: { emailHash } });
      const existingBlockActive = existingBlock && !existingBlock.revokedAt && (!existingBlock.expiresAt || existingBlock.expiresAt > now);
      if (!existingBlockActive) {
        if (existingBlock) {
          await tx.commenterBlock.update({ where: { id: existingBlock.id }, data: { reason: reason.trim(), sourceCommentId: commentId, accountBanId: banId, expiresAt, createdAt: now, createdById: moderator.id, revokedAt: null, revokedById: null } });
        } else {
          await tx.commenterBlock.create({ data: { emailHash, reason: reason.trim(), sourceCommentId: commentId, accountBanId: banId, expiresAt, createdById: moderator.id } });
        }
      }
      return { success: true as const, slug: lockedComment.startup.slug };
    });
    if (result.error) return result;
    await recordStaffActivity(moderator, "Banned user", { kind: "user", id: comment.authorUserId }, reason);
    refreshModeration(result.slug);
    return { success: true };
  } catch {
    return { error: "The account ban could not be saved. Refresh and try again." };
  }
}

export async function revokeCommenterBlock(blockId: string) {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(blockId)) return { error: "Invalid block." };
  try {
    const result = await db.$transaction(async tx => {
      const block = await tx.commenterBlock.findUnique({ where: { id: blockId } });
      if (!block || block.revokedAt || (block.expiresAt && block.expiresAt <= new Date())) return { error: "This commenter block is no longer active." };
      if (block.accountBanId) {
        const accountBan = await tx.moderationAccountBan.findUnique({ where: { id: block.accountBanId } });
        if (accountBan && !accountBan.revokedAt && (!accountBan.expiresAt || accountBan.expiresAt > new Date())) {
          const target = await tx.user.findUnique({ where: { id: accountBan.targetUserId }, select: { banned: true, banReason: true } });
          if (target?.banned && target.banReason?.includes(accountBan.banMarker)) return { error: "This email block is linked to an account ban. Revoke that ban to release both." };
          await tx.moderationAccountBan.update({ where: { id: accountBan.id }, data: { revokedAt: new Date(), revokedById: moderator.id, sourceCommentId: null } });
        }
      }
      await tx.commenterBlock.update({ where: { id: blockId }, data: { revokedAt: new Date(), revokedById: moderator.id, sourceCommentId: null, accountBanId: null } });
      return { success: true as const, commentId: block.sourceCommentId };
    });
    if (result.error) return result;
    await recordStaffActivity(moderator, "Lifted commenter block", result.commentId ? { kind: "comment", id: result.commentId } : { name: "Commenter email" });
    refreshModeration();
    return { success: true };
  } catch {
    return { error: "The commenter block could not be removed. Refresh and try again." };
  }
}

export async function revokeModerationAccountBan(banId: string) {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(banId)) return { error: "Invalid account ban." };
  try {
    const result = await db.$transaction(async tx => {
      const ban = await tx.moderationAccountBan.findUnique({ where: { id: banId } });
      if (!ban || ban.revokedAt) return { error: "This account ban is no longer active." };
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${ban.targetUserId} FOR UPDATE`;
      const target = await tx.user.findUnique({ where: { id: ban.targetUserId }, select: { id: true, banned: true, banReason: true } });
      if (!target) return { error: "The account no longer exists." };
      const stillOwnsBan = target.banned && target.banReason?.includes(ban.banMarker);
      const expiredAndClearedByAuth = Boolean(ban.expiresAt && ban.expiresAt <= new Date() && !target.banned);
      if (!stillOwnsBan && !expiredAndClearedByAuth) return { error: "The account ban changed elsewhere; no account access was changed." };
      if (stillOwnsBan) await tx.user.update({ where: { id: target.id }, data: { banned: false, banReason: null, banExpires: null } });
      await tx.moderationAccountBan.update({ where: { id: banId }, data: { revokedAt: new Date(), revokedById: moderator.id, sourceCommentId: null } });
      await tx.commenterBlock.updateMany({ where: { accountBanId: banId, revokedAt: null }, data: { revokedAt: new Date(), revokedById: moderator.id, sourceCommentId: null, accountBanId: null } });
      return { success: true as const, userId: target.id };
    });
    if (result.error) return result;
    if (result.userId) await recordStaffActivity(moderator, "Unbanned user", { kind: "user", id: result.userId });
    refreshModeration();
    return { success: true };
  } catch {
    return { error: "The account ban could not be removed. Refresh and try again." };
  }
}

export async function setCommentModerationStatus(commentId: string, expectedStatus: string, nextStatus: string, note = ""): Promise<CommentModerationResult> {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(commentId) || !["PENDING", "APPROVED", "REJECTED"].includes(expectedStatus) || !["APPROVED", "REJECTED"].includes(nextStatus) || expectedStatus === nextStatus) return { error: "Invalid comment review." };
  if (typeof note !== "string" || note.trim().length > 500 || (nextStatus === "REJECTED" && note.trim().length < 5)) return { error: "Add a review reason of at least 5 characters when hiding or rejecting a comment." };
  try {
    const result = await db.$transaction(async tx => {
      const comment = await tx.comment.findUnique({ where: { id: commentId }, select: { id: true, status: true, deletedAt: true, startup: { select: { slug: true } } } });
      if (!comment || comment.deletedAt || comment.status !== expectedStatus) return { error: "This comment changed in another review. Refresh before deciding." };
      const reviewedAt = new Date();
      const changed = await tx.comment.updateMany({ where: { id: commentId, status: expectedStatus as "PENDING" | "APPROVED" | "REJECTED", deletedAt: null }, data: { status: nextStatus as "APPROVED" | "REJECTED", reviewedBy: moderator.id, reviewedAt, reviewNote: note.trim() || null } });
      if (!changed.count) return { error: "This comment changed in another review. Refresh before deciding." };
      await tx.commentStaffEvent.create({ data: { commentId, action: nextStatus === "APPROVED" ? "APPROVE" : "HIDE", actorId: moderator.id, reason: note.trim() || null } });
      await tx.contentModeration.updateMany({ where: { kind: "COMMENT", targetId: commentId }, data: { status: nextStatus, leaseToken: null, reviewedBy: moderator.id, reviewedAt } });
      const notification = nextStatus === "APPROVED" ? await storeApprovedCommentEmail(tx, commentId) : null;
      return { success: true as const, slug: comment.startup.slug, notificationId: notification?.id ?? null };
    });
    if ("error" in result && typeof result.error === "string") return { error: result.error };
    const notificationDelivered = result.notificationId ? await deliverNotification(result.notificationId) : true;
    await recordStaffActivity(moderator, nextStatus === "APPROVED" ? "Approved comment" : "Hid comment", { kind: "comment", id: commentId }, note);
    refreshModeration(result.slug);
    return { success: true, ...(result.notificationId && !notificationDelivered ? { notificationPending: true } : {}) };
  } catch {
    return { error: "The comment decision could not be saved. Refresh and try again." };
  }
}

export async function editCommentAsStaff(commentId: string, authorName: string, body: string) {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(commentId) || typeof authorName !== "string" || authorName.trim().length < 2 || authorName.trim().length > 80 || typeof body !== "string" || body.trim().length < 5 || body.trim().length > 2000) return { error: "Enter a name and comment within the allowed length." };
  try {
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Comment" WHERE id = ${commentId} FOR UPDATE`;
      const current = await tx.comment.findUnique({ where: { id: commentId }, select: { authorName: true, body: true, status: true, deletedAt: true, startup: { select: { slug: true } } } });
      if (!current || current.deletedAt) return { error: "This comment is unavailable." };
      if (current.authorName === authorName.trim() && current.body === body.trim()) return { slug: current.startup.slug, changed: false };
      await tx.commentRevision.create({ data: { commentId, authorName: current.authorName, body: current.body, editorId: moderator.id } });
      await tx.comment.update({ where: { id: commentId }, data: { authorName: authorName.trim(), body: body.trim(), status: "PENDING", reviewedAt: null, reviewedBy: null, reviewNote: null } });
      await tx.commentStaffEvent.create({ data: { commentId, action: "EDIT", actorId: moderator.id } });
      const updated = await tx.comment.findUniqueOrThrow({ where: { id: commentId }, select: { id: true, authorName: true, body: true } });
      const { commentContent } = await import("@/lib/moderation-policy");
      const { queueModeration } = await import("@/lib/moderation-store");
      await queueModeration(tx, "COMMENT", updated.id, commentContent(updated));
      return { slug: current.startup.slug, changed: true };
    });
    if (result.error) return { error: result.error };
    if (result.changed) await recordStaffActivity(moderator, "Edited comment", { kind: "comment", id: commentId });
    refreshModeration(result.slug);
    return { success: true as const, message: result.changed ? "Edited comment sent to review." : "No changes to save." };
  } catch {
    return { error: "The comment could not be edited. Refresh and try again." };
  }
}

export async function deleteCommentAsStaff(commentId: string, reason: string) {
  const moderator = await getModerator();
  if (!moderator) return { error: "Moderator access required." };
  if (!validId(commentId) || !validStaffRemovalReason(reason)) return { error: "Enter a deletion reason of at least three words and at most 500 characters." };
  try {
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Comment" WHERE id = ${commentId} FOR UPDATE`;
      const current = await tx.comment.findUnique({ where: { id: commentId }, select: { status: true, deletedAt: true, startup: { select: { slug: true } } } });
      if (!current || current.deletedAt) return { error: "This comment is already deleted or unavailable." };
      const now = new Date();
      await tx.comment.update({ where: { id: commentId }, data: { deletedAt: now, deletedBy: moderator.id, deletionReason: reason.trim(), deletedFromStatus: current.status, status: "REJECTED", reviewedAt: now, reviewedBy: moderator.id, reviewNote: reason.trim() } });
      await tx.commentStaffEvent.create({ data: { commentId, action: "DELETE", actorId: moderator.id, reason: reason.trim() } });
      await tx.contentModeration.updateMany({ where: { kind: "COMMENT", targetId: commentId }, data: { status: "REJECTED", leaseToken: null, reviewedBy: moderator.id, reviewedAt: now } });
      return { slug: current.startup.slug };
    });
    if (result.error) return { error: result.error };
    await recordStaffActivity(moderator, "Deleted comment", { kind: "comment", id: commentId }, reason);
    refreshModeration(result.slug);
    return { success: true as const };
  } catch {
    return { error: "The comment could not be removed. Refresh and try again." };
  }
}

export async function restoreDeletedComment(commentId: string) {
  const moderator = await getModerator();
  if (!moderator || moderator.role !== "admin") return { error: "Admin access required." };
  if (!validId(commentId)) return { error: "Invalid comment." };
  try {
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Comment" WHERE id = ${commentId} FOR UPDATE`;
      const current = await tx.comment.findUnique({ where: { id: commentId }, select: { deletedAt: true, deletedFromStatus: true, startup: { select: { slug: true } } } });
      if (!current?.deletedAt || !current.deletedFromStatus) return { error: "This comment is not available to restore." };
      const now = new Date();
      await tx.comment.update({ where: { id: commentId }, data: { deletedAt: null, deletedBy: null, deletionReason: null, deletedFromStatus: null, status: current.deletedFromStatus, reviewedAt: current.deletedFromStatus === "APPROVED" ? now : null, reviewedBy: current.deletedFromStatus === "APPROVED" ? moderator.id : null, reviewNote: null } });
      await tx.commentStaffEvent.create({ data: { commentId, action: "RESTORE", actorId: moderator.id } });
      return { slug: current.startup.slug };
    });
    if (result.error) return { error: result.error };
    await recordStaffActivity(moderator, "Restored comment", { kind: "comment", id: commentId });
    refreshModeration(result.slug);
    return { success: true as const };
  } catch {
    return { error: "The comment could not be restored. Refresh and try again." };
  }
}

export async function purgeDeletedComment(commentId: string, reason: string) {
  const moderator = await getModerator();
  if (!moderator || moderator.role !== "admin") return { error: "Admin access required." };
  if (!validId(commentId) || !validReason(reason)) return { error: "Enter a purge reason of 5–500 characters." };
  try {
    const result = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Comment" WHERE id = ${commentId} FOR UPDATE`;
      const current = await tx.comment.findUnique({ where: { id: commentId }, select: { deletedAt: true, startupId: true, startup: { select: { slug: true, name: true } } } });
      if (!current?.deletedAt) return { error: "Only a deleted comment can be permanently purged." };
      await tx.commentPurgeAudit.create({ data: { commentId, actorId: moderator.id, reason: reason.trim() } });
      await tx.commenterBlock.updateMany({ where: { sourceCommentId: commentId }, data: { sourceCommentId: null } });
      await tx.moderationAccountBan.updateMany({ where: { sourceCommentId: commentId }, data: { sourceCommentId: null } });
      await tx.commentStaffEvent.deleteMany({ where: { commentId } });
      await tx.comment.delete({ where: { id: commentId } });
      return { slug: current.startup.slug, startupId: current.startupId, name: current.startup.name };
    });
    if (result.error) return { error: result.error };
    await recordStaffActivity(moderator, "Deleted comment forever", { name: `Comment on ${result.name}`, subjectId: result.startupId, kind: "comment", id: commentId }, reason);
    refreshModeration(result.slug);
    return { success: true as const };
  } catch {
    return { error: "The comment could not be permanently purged." };
  }
}
