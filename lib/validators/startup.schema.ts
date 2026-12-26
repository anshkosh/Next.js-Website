import { z } from "zod";
import { startupIdSchema } from "./id.schema";
import { pitchDeckUrlSchema } from "./pitch-deck.schema";
import { STARTUP_STAGES, LEGACY_STARTUP_STAGES } from "../startup-stages";
import { cityName } from "../startup-metadata";

export const createStartupSchema = z.object({
  name: z.string().min(2).max(100),
  tagline: z.string().min(10, "Write a tagline of at least 10 characters").max(120),
  description: z.string().min(50).max(5000),
  // URL syntax alone also accepts custom schemes such as "Website: https://...".
  websiteUrl: z.string().trim().url().refine(value => /^https?:\/\//i.test(value), {
    message: "Enter a complete http or https website address.",
  }),
  categoryId: z.string().cuid("Select a category"),
  founderName: z.string().min(2).max(100).optional(),
  logoUrl: z.string().min(1, "Logo is required").refine((val) => val.startsWith("http") || val.startsWith("/"), { message: "Please upload a valid logo" }).or(z.literal("")).optional(),
  videoUrl: z.string().url().optional().or(z.literal("")),
  galleryImages: z.array(z.string()).max(4).optional(),
  wallOptIn: z.boolean().optional(),
  wallImageUrl: z.string().max(2048).refine(value => value === "" || (/^\/api\/uploads\/serve\/(gallery|logos)\/[a-zA-Z0-9-]+\.webp$/.test(value) || z.string().url().safeParse(value).success && value.startsWith("https://")), "Choose an uploaded Wall image").optional(),
  // Core Proposition
  problemStatement: z
    .string()
    .min(100, "Minimum 100 characters required")
    .max(800, "Maximum 800 characters allowed")
    .optional()
    .or(z.literal("")),
  solutionStatement: z
    .string()
    .min(100, "Minimum 100 characters required")
    .max(1000, "Maximum 1000 characters allowed")
    .optional()
    .or(z.literal("")),
  targetAudience: z
    .string()
    .max(500, "Maximum 500 characters allowed")
    .optional()
    .or(z.literal("")),
  prototypeStatus: z
    .enum([...STARTUP_STAGES, ...LEGACY_STARTUP_STAGES])
    .optional()
    .or(z.literal("")),
  tractionEvidence: z
    .string()
    .max(600, "Maximum 600 characters allowed")
    .optional()
    .or(z.literal("")),
  metadata: z
    .object({
      twitterUrl: z.string().url().optional(),
      linkedinUrl: z.string().url().optional(),
      city: z.string().transform(cityName).optional(),
      foundedYear: z.number().int().optional(),
      pitchDeckUrl: pitchDeckUrlSchema.optional(),
      pitchDeckVisibility: z.enum(["private", "public"]).optional(),
      features: z.array(
        z.object({
          icon: z.string(),
          title: z.string().min(1).max(50),
          description: z.string().min(1).max(150)
        })
      ).max(6).optional(),
    })
    .optional(),
});

export const updateStartupSchema = createStartupSchema.partial().extend({
  id: startupIdSchema,
});

export const submitForReviewSchema = z.object({
  id: startupIdSchema,
});
