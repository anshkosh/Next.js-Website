import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import type { BetterAuthOptions } from "better-auth";
import { authEndpointBlock, isGuardedAuthPath, sessionTwoFactorVerified } from "./staff-access";
import { DEFAULT_ADMIN_SESSION_SECONDS, isDefaultAdmin, refreshDefaultAdminSession } from "./auth-session-policy";

// Better Auth guards kept apart from lib/auth.ts (which needs the database)
// so tests can run the real hooks.

export const staffSessionOptions = {
  additionalFields: {
    // No Better Auth default: a rotated session keeps its predecessor's value,
    // a fresh one gets the database default (false). See sessionTwoFactorVerified.
    twoFactorVerified: { type: "boolean", required: false, input: false },
  },
} satisfies BetterAuthOptions["session"];

export const staffDatabaseHooks = {
  session: {
    create: {
      before: async (session, ctx) => {
        const user = ctx && session.expiresAt.getTime() - Date.now() > 6 * 86400
          ? await ctx.context.internalAdapter.findUserById(session.userId) : null;
        return { data: {
          ...session,
          ...(isDefaultAdmin(user) ? { expiresAt: new Date(Date.now() + DEFAULT_ADMIN_SESSION_SECONDS * 1000) } : {}),
          twoFactorVerified: sessionTwoFactorVerified(ctx?.path, session),
        } };
      },
    },
  },
} satisfies BetterAuthOptions["databaseHooks"];

export const authRequestHooks = {
  after: createAuthMiddleware(refreshDefaultAdminSession),
  before: createAuthMiddleware(async (ctx) => {
    if (ctx.path === "/sign-up/email" && ctx.body?.adultConfirmed !== true) {
      throw new APIError("BAD_REQUEST", { message: "You must confirm you are 18 or older." });
    }
    if (ctx.path === "/send-verification-email") {
      // Better Auth checks that a signed-in caller can only resend to their own address.
      if (!await getSessionFromCtx(ctx)) {
        throw new APIError("UNAUTHORIZED", { message: "Sign in to request a verification email." });
      }
      return;
    }
    // Better Auth's own endpoints check only the role. Apply the staff two-factor
    // rules to its admin API and to the endpoints that manage a second factor.
    if (!isGuardedAuthPath(ctx.path)) return;
    const reason = authEndpointBlock(ctx.path, await getSessionFromCtx(ctx));
    if (reason) throw new APIError("FORBIDDEN", { message: reason });
  }),
} satisfies BetterAuthOptions["hooks"];

export const authIpAddressOptions = {
  // nginx overwrites X-Real-IP with the connecting address and appends to
  // X-Forwarded-For. Better Auth discards a multi-value X-Forwarded-For, which
  // would put those visitors in one shared sign-in rate-limit bucket.
  ipAddressHeaders: ["x-real-ip"],
} satisfies NonNullable<BetterAuthOptions["advanced"]>["ipAddress"];
