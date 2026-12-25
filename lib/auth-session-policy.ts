import { createAuthMiddleware } from "better-auth/api";
import { deleteSessionCookie } from "better-auth/cookies";

export const DEFAULT_ADMIN_SESSION_SECONDS = 30 * 86400;
const STANDARD_SESSION_SECONDS = 7 * 86400;
const REFRESH_SECONDS = 86400;

export function isDefaultAdmin(user: { email?: string | null; role?: string | null } | null | undefined) {
  return user?.email?.toLowerCase() === "anshkosh@gmail.com" && user.role === "admin";
}

// Better Auth uses a single global expiry and cookie lifetime. Keep its normal
// policy for everyone else and extend the remembered session and cookie together.
export const refreshDefaultAdminSession = async (ctx: Parameters<Parameters<typeof createAuthMiddleware>[0]>[0]) => {
  const fresh = ctx.context.newSession;
  if (fresh && isDefaultAdmin(fresh.user) &&
      fresh.session.expiresAt.getTime() - fresh.session.updatedAt.getTime() > STANDARD_SESSION_SECONDS * 1000) {
    await ctx.setSignedCookie(ctx.context.authCookies.sessionToken.name, fresh.session.token, ctx.context.secret, {
      ...ctx.context.authCookies.sessionToken.attributes, maxAge: DEFAULT_ADMIN_SESSION_SECONDS,
    });
  }

  if (ctx.path !== "/get-session") return;
  const current = ctx.context.session;
  if (!current) return;
  const session = current.session;
  const lifetime = session.expiresAt.getTime() - session.updatedAt.getTime();
  // A demoted account must not retain a privileged extended session.
  if (!isDefaultAdmin(current.user)) {
    if (lifetime > (STANDARD_SESSION_SECONDS + 60) * 1000) {
      await ctx.context.internalAdapter.deleteSession(session.token);
      deleteSessionCookie(ctx);
      return ctx.json(null);
    }
    return;
  }
  // Honor the browser-session choice for users who declined to be remembered.
  if (lifetime < (STANDARD_SESSION_SECONDS - 60) * 1000) return;
  const now = Date.now();
  const alreadyExtended = lifetime > (STANDARD_SESSION_SECONDS + 60) * 1000;
  if (alreadyExtended && now - session.updatedAt.getTime() < REFRESH_SECONDS * 1000) {
    // A server-side session read may have renewed the database without sending
    // a cookie to the browser. Synchronize the cookie with the stored expiry.
    await ctx.setSignedCookie(ctx.context.authCookies.sessionToken.name, session.token, ctx.context.secret, {
      ...ctx.context.authCookies.sessionToken.attributes,
      maxAge: Math.max(1, Math.floor((session.expiresAt.getTime() - now) / 1000)),
    });
    return;
  }

  const expiresAt = new Date(now + DEFAULT_ADMIN_SESSION_SECONDS * 1000);
  const updatedAt = new Date(now);
  const updated = await ctx.context.internalAdapter.updateSession(session.token, { expiresAt, updatedAt });
  if (!updated) return;
  await ctx.setSignedCookie(ctx.context.authCookies.sessionToken.name, session.token, ctx.context.secret, {
    ...ctx.context.authCookies.sessionToken.attributes, maxAge: DEFAULT_ADMIN_SESSION_SECONDS,
  });
  // Keep the session endpoint response consistent with the stored renewal.
  const returned = ctx.context.returned as { session?: { expiresAt: Date; updatedAt: Date } } | undefined;
  if (returned?.session) Object.assign(returned.session, { expiresAt, updatedAt });
};
