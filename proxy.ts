import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { preflightStartupSlug } from "@/lib/startup-route-preflight";
import { contentSecurityPolicy } from "@/lib/content-security-policy";
import { FIRST_SOURCE_COOKIE, FIRST_SOURCE_MAX_AGE, firstSourceValue } from "@/lib/signup-source";

// Next.js discovers Proxy beside app/, rather than inside app/.
// Authentication and ownership checks remain in layouts and server actions.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Drop old build hashes when forwarding either legacy favicon URL.
  if (pathname === "/favicon.ico" || pathname === "/icon.svg") {
    return NextResponse.redirect(new URL("/favicon.png", request.url), 308);
  }

  const nonce = randomBytes(16).toString("base64");
  const policy = contentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const requestHeaders = new Headers(request.headers);
  // Overwrite visitor-supplied values before Next.js extracts the SSR nonce.
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("x-anshkosh-path", `${pathname}${search}`);
  requestHeaders.set("Content-Security-Policy", policy);
  const match = pathname.match(/^\/startups\/([^/]+)\/?$/);
  if (match && process.env.DATABASE_URL) {
    try {
      const result = await preflightStartupSlug(decodeURIComponent(match[1]));
      if (result.kind !== "public") {
        // No route matches the rewrite target, so Next.js renders app/not-found
        // with a real 404 before the profile's loading boundary can stream a 200.
        // Next.js fetches the target from this server, which speaks plain HTTP
        // even when nginx reports the visitor's request as HTTPS.
        const notFoundUrl = new URL("/startup-not-found", request.url);
        notFoundUrl.protocol = "http:";
        const response = result.kind === "redirect"
          ? NextResponse.redirect(new URL("/startups/" + encodeURIComponent(result.slug) + search, request.url), 308)
          : NextResponse.rewrite(notFoundUrl, { status: 404, headers: { "X-Robots-Tag": "noindex" }, request: { headers: requestHeaders } });
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("Content-Security-Policy", policy);
        return response;
      }
    } catch {
      // Let the page handle database outages and malformed encodings.
    }
  }
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
  }
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Cache-Control", "private, no-store");
  const firstSource = firstSourceValue(request);
  if (firstSource) response.cookies.set(FIRST_SOURCE_COOKIE, firstSource, { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/", maxAge: FIRST_SOURCE_MAX_AGE });
  return response;
}

export const config = {
  // API routes keep their own security headers, including PDF sandbox responses.
  matcher: [
    "/favicon.ico",
    "/icon.svg",
    "/((?!api(?:/|$)|_next/static|_next/image|.*\\.(?:png|jpg|jpeg|webp|gif|svg|ico|woff2?|ttf|txt|xml|json)$).*)",
  ],
};
