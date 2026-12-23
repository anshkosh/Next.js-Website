"use server";
import { ownsPitchDeck } from "@/lib/validators/pitch-deck.schema";
import { mergeStartupMetadata } from "@/lib/startup-metadata";
import { savePublishedRevision } from "@/lib/startup-revisions";
import { startupFieldErrors } from "@/lib/startup-wizard";
import { logger } from "@/lib/logger";

import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import {
  createStartupSchema,
  updateStartupSchema,
} from "@/lib/validators/startup.schema";
import { generateUniqueSlug } from "@/lib/utils/slug";
import { revalidateSavedPath as revalidatePath } from "@/lib/cache-after-save";
import { getSettingValue } from "@/app/actions/settings.actions";
import { createWithinStartupQuota, StartupQuotaError } from "@/lib/startup-quota";
import { storeNotification, deliverNotification, storeSubmissionNotifications, deliverSubmissionNotifications } from "@/lib/notification-outbox";

export async function createStartup(formData: FormData) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return { error: "Unauthorized" };
    }

    if (!session.user.emailVerified) {
      return { error: "Please verify your email to create a startup." };
    }

    // Check configurable limit from app settings (admin-controlled)
    const limitSetting = await getSettingValue("max_startups_per_user", "1");
    const limit = Math.max(1, parseInt(limitSetting, 10) || 1);

    // Parse form data
    const rawData = {
      name: formData.get("name"),
      tagline: formData.get("tagline"),
      description:
        formData.get("description") ||
        "Draft description - please update this before submitting. It needs to be at least fifty characters long to pass validation.",
      websiteUrl: formData.get("websiteUrl") || "https://example.com",
      categoryId: formData.get("categoryId"),
      founderName: formData.get("founderName") || session.user.name,
      logoUrl: formData.get("logoUrl") || undefined,
      videoUrl: formData.get("videoUrl") || undefined,
      galleryImages: formData.getAll("galleryImages").filter(Boolean),
      wallOptIn: formData.has("wallOptIn") ? formData.get("wallOptIn") === "true" : undefined,
      wallImageUrl: formData.has("wallImageUrl") ? formData.get("wallImageUrl") : undefined,
      // Core Proposition
      problemStatement: formData.get("problemStatement") || undefined,
      solutionStatement: formData.get("solutionStatement") || undefined,
      targetAudience: formData.get("targetAudience") || undefined,
      prototypeStatus: formData.get("prototypeStatus") || undefined,
      tractionEvidence: formData.get("tractionEvidence") || undefined,
      metadata: {
        twitterUrl: formData.get("twitterUrl") || undefined,
        linkedinUrl: formData.get("linkedinUrl") || undefined,
        city: formData.get("city") || undefined,
        pitchDeckUrl: formData.has("pitchDeckUrl") ? formData.get("pitchDeckUrl") : undefined,
        pitchDeckVisibility: formData.get("pitchDeckVisibility") || undefined,
        foundedYear: formData.get("foundedYear")
          ? parseInt(formData.get("foundedYear") as string, 10)
          : undefined,
        features: formData.get("features")
          ? JSON.parse(formData.get("features") as string)
          : undefined,
      },
    };

    const validatedData = createStartupSchema.safeParse(rawData);

    if (!validatedData.success) {
      const errorMsg = validatedData.error.issues
        .map((issue) => {
          const field = String(
            issue.path[issue.path.length - 1] || issue.path[0],
          );
          return `• ${field}: ${issue.message}`;
        })
        .join("\n");
      return {
        error: `Please fix the following errors:\n${errorMsg}`,
        details: startupFieldErrors(validatedData.error.issues),
      };
    }

    const { data } = validatedData;
    if (data.metadata?.pitchDeckUrl && !ownsPitchDeck(data.metadata.pitchDeckUrl, session.user.id)) {
      return { error: "Please upload your own PDF pitch deck." };
    }
    if (data.wallImageUrl) {
      const key = data.wallImageUrl.replace("/api/uploads/serve/", "");
      if (!await db.mediaUpload.findFirst({ where: { key, userId: session.user.id, erasureRequestedAt: null } })) return { error: "Upload your own Wall creative." };
    }
    const slug = await generateUniqueSlug(data.name, async (candidate) => {
      const existing = await db.startup.findUnique({
        where: { slug: candidate },
      });
      return existing !== null;
    });

    const startup = await createWithinStartupQuota(session.user.id, limit, {
        ...data,
        founderName: data.founderName || session.user.name || "Unknown Founder",
        slug,
        founderId: session.user.id,
        status: "DRAFT",
    });

    // The founder layout is dynamic. Draft saves need no cache invalidation;
    // an action-triggered route refresh can race the wizard's next step URL.
    return { data: startup };
  } catch (error) {
    if (error instanceof StartupQuotaError) return { error: error.message };
    logger.error("Create startup error:", error);
    return { error: "Internal server error" };
  }
}

export async function updateStartup(formData: FormData) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return { error: "Unauthorized" };
    }

    const rawData = {
      id: formData.get("id"),
      name: formData.get("name") || undefined,
      tagline: formData.get("tagline") || undefined,
      description: formData.get("description") || undefined,
      websiteUrl: formData.get("websiteUrl") || undefined,
      categoryId: formData.get("categoryId") || undefined,
      founderName: formData.get("founderName") || undefined,
      logoUrl: formData.has("logoUrl") ? formData.get("logoUrl") : undefined,
      videoUrl: formData.get("videoUrl") || undefined,
      galleryImages: formData.has("galleryImages")
        ? formData.getAll("galleryImages").filter(Boolean)
        : undefined,
      wallOptIn: formData.has("wallOptIn") ? formData.get("wallOptIn") === "true" : undefined,
      wallImageUrl: formData.has("wallImageUrl") ? formData.get("wallImageUrl") : undefined,
      // Core Proposition
      problemStatement: formData.get("problemStatement") || undefined,
      solutionStatement: formData.get("solutionStatement") || undefined,
      targetAudience: formData.get("targetAudience") || undefined,
      prototypeStatus: formData.get("prototypeStatus") || undefined,
      tractionEvidence: formData.get("tractionEvidence") || undefined,
      metadata: {
        twitterUrl: formData.get("twitterUrl") || undefined,
        linkedinUrl: formData.get("linkedinUrl") || undefined,
        city: formData.get("city") || undefined,
        pitchDeckUrl: formData.has("pitchDeckUrl") ? formData.get("pitchDeckUrl") : undefined,
        pitchDeckVisibility: formData.get("pitchDeckVisibility") || undefined,
        foundedYear: formData.get("foundedYear")
          ? parseInt(formData.get("foundedYear") as string, 10)
          : undefined,
        features: formData.get("features")
          ? JSON.parse(formData.get("features") as string)
          : undefined,
      },
    };

    // Remove undefined values so partial schema works correctly
    const definedData = Object.fromEntries(Object.entries(rawData).filter(([, value]) => value !== undefined));
    const validatedData = updateStartupSchema.safeParse(definedData);

    if (!validatedData.success) {
      const errorMsg = validatedData.error.issues
        .map((issue) => {
          const field = String(
            issue.path[issue.path.length - 1] || issue.path[0],
          );
          return `• ${field}: ${issue.message}`;
        })
        .join("\n");
      return {
        error: `Please fix the following errors:\n${errorMsg}`,
        details: startupFieldErrors(validatedData.error.issues),
      };
    }

    const { data } = validatedData;
    if (data.metadata?.pitchDeckUrl && !ownsPitchDeck(data.metadata.pitchDeckUrl, session.user.id)) {
      return { error: "Please upload your own PDF pitch deck." };
    }

    const existingStartup = await db.startup.findUnique({
      where: { id: data.id },
    });

    if (!existingStartup) {
      return { error: "Startup not found" };
    }

    if (existingStartup.founderId !== session.user.id) {
      return { error: "Unauthorized" };
    }

    if (!["DRAFT", "REJECTED", "LIVE"].includes(existingStartup.status)) {
      return { error: "Cannot edit startup in its current state" };
    }

    if (data.wallImageUrl && data.wallImageUrl !== existingStartup.wallImageUrl &&
        data.wallImageUrl !== existingStartup.logoUrl && !existingStartup.galleryImages.includes(data.wallImageUrl)) {
      const key = data.wallImageUrl.replace("/api/uploads/serve/", "");
      const upload = await db.mediaUpload.findFirst({ where: { key, userId: session.user.id, erasureRequestedAt: null } });
      if (!upload) return { error: "Choose your own uploaded creative or a profile gallery image." };
    }
    const { id, ...updateData } = data;

    if (existingStartup.status === "LIVE") {
      const { published, event } = await db.$transaction(async tx => {
        const published = await savePublishedRevision(tx, existingStartup, updateData);
        const event = await storeNotification(tx, "notification", "new_submission", {
          startupName: existingStartup.name, founderName: session.user.name, category: "Profile changes",
        });
        return { published, event };
      });
      const notificationDelivered = await deliverNotification(event.id);
      revalidatePath("/startup-wall");
      revalidatePath("/admin/featured");
      revalidatePath("/dashboard");
      revalidatePath("/admin/moderation");
      revalidatePath(`/startups/${published.slug}`);
      return { data: published, pendingRevision: true, notificationPending: !notificationDelivered };
    }

    const isSubmitting = existingStartup.status === "REJECTED";

    const { updatedStartup, events } = await db.$transaction(async tx => {
      const updatedStartup = await tx.startup.update({
      where: { id, founderId: session.user.id, status: existingStartup.status },
      data: {
        ...updateData,
        metadata: mergeStartupMetadata(existingStartup.metadata, updateData.metadata),
        status: isSubmitting ? "PENDING_REVIEW" : existingStartup.status,
      },
      include: { founder: true, category: true },
      });
      const events = isSubmitting ? await storeSubmissionNotifications(tx, {
        startupName: updatedStartup.name,
        founderName: updatedStartup.founder.name,
        founderEmail: updatedStartup.founder.email,
        category: updatedStartup.category.name,
      }) : [];
      return { updatedStartup, events };
    });
    const notificationDelivered = isSubmitting ? await deliverSubmissionNotifications(events) : true;

    if (isSubmitting) revalidatePath("/dashboard");
    return { data: updatedStartup, notificationPending: !notificationDelivered };
  } catch (error) {
    logger.error("Update startup error:", error);
    return { error: "Internal server error" };
  }
}

export async function deleteStartup(id: string) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return { error: "Unauthorized" };
    }

    const existingStartup = await db.startup.findUnique({
      where: { id },
    });

    if (!existingStartup) {
      return { error: "Startup not found" };
    }

    if (existingStartup.founderId !== session.user.id) {
      return { error: "Unauthorized" };
    }

    await db.$transaction(async tx => {
      await tx.startupRevision.deleteMany({ where: { startupId: id } });
      await tx.founderJournalEntry.updateMany({ where: { startupId: id }, data: { startupId: null } });
      await tx.startup.delete({ where: { id } });
    });

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    logger.error("Delete startup error:", error);
    return { error: "Internal server error" };
  }
}

export async function submitForReview(id: string) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return { error: "Unauthorized" };
    }

    const existingStartup = await db.startup.findUnique({
      where: { id },
    });

    if (!existingStartup) {
      return { error: "Startup not found" };
    }

    if (existingStartup.founderId !== session.user.id) {
      return { error: "Unauthorized" };
    }

    if (
      existingStartup.status !== "DRAFT" &&
      existingStartup.status !== "REJECTED"
    ) {
      return { error: "Can only submit DRAFT or REJECTED startups" };
    }

    if (
      !existingStartup.description ||
      existingStartup.description.includes(
        "Draft description - please update this",
      ) ||
      existingStartup.description.length < 10
    ) {
      return {
        error:
          "Please provide a valid description (at least 10 characters) before submitting.",
      };
    }

    if (
      !existingStartup.websiteUrl ||
      existingStartup.websiteUrl === "https://example.com"
    ) {
      return { error: "Please provide a valid website URL before submitting." };
    }

    if (!existingStartup.logoUrl) {
      return { error: "Please upload a startup logo before submitting." };
    }

    const metadata = existingStartup.metadata && typeof existingStartup.metadata === "object" && !Array.isArray(existingStartup.metadata) ? existingStartup.metadata : null;
    if (!metadata || !metadata.city) {
      return { error: "Please provide your City before submitting." };
    }

    if (!metadata || !metadata.foundedYear) {
      return { error: "Please provide the Founded Year before submitting." };
    }

    // Core Proposition gates
    if (
      !existingStartup.problemStatement ||
      existingStartup.problemStatement.length < 100
    ) {
      return {
        error:
          "Please complete the Problem Statement (min 100 characters) before submitting.",
      };
    }
    if (
      !existingStartup.solutionStatement ||
      existingStartup.solutionStatement.length < 100
    ) {
      return {
        error:
          "Please complete the Solution Statement (min 100 characters) before submitting.",
      };
    }
    if (!existingStartup.targetAudience) {
      return {
        error: "Please describe your Target Audience before submitting.",
      };
    }
    if (!existingStartup.prototypeStatus) {
      return {
        error: "Please select your Prototype / Build Status before submitting.",
      };
    }

    const { updatedStartup, events } = await db.$transaction(async tx => {
      const updatedStartup = await tx.startup.update({
      where: { id, founderId: session.user.id, status: existingStartup.status },
      data: {
        status: "PENDING_REVIEW",
        publishedAt: existingStartup.publishedAt ? undefined : new Date(), // Set publishedAt if first submission
      },
      include: { founder: true, category: true },
      });
      const events = await storeSubmissionNotifications(tx, {
      startupName: updatedStartup.name,
      founderName: updatedStartup.founder.name,
      founderEmail: updatedStartup.founder.email,
      category: updatedStartup.category.name,
      });
      return { updatedStartup, events };
    });
    const notificationDelivered = await deliverSubmissionNotifications(events);

    revalidatePath("/dashboard");
    return { data: updatedStartup, notificationPending: !notificationDelivered };
  } catch (error) {
    logger.error("Submit for review error:", error);
    return { error: "Internal server error" };
  }
}
