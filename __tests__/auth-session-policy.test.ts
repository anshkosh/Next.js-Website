 // @vitest-environment node
import { beforeAll, expect, it } from "vitest";
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { admin, twoFactor } from "better-auth/plugins";
import { accountAdminOptions } from "@/lib/auth-roles";
import { authRequestHooks, staffDatabaseHooks, staffSessionOptions } from "@/lib/auth-staff-guard";

type Row = Record<string, unknown>;
const data: Record<string, Row[]> = { user: [], session: [], account: [], verification: [], twoFactor: [] };
const origin = "https://session-policy.example.test";
const auth = betterAuth({
  baseURL: origin, secret: "isolated-session-policy-test-secret-not-production",
  database: memoryAdapter(data), emailAndPassword: { enabled: true },
  session: staffSessionOptions, databaseHooks: staffDatabaseHooks, hooks: authRequestHooks,
  plugins: [admin(accountAdminOptions), twoFactor({ issuer: "Anshkosh" })],
  rateLimit: { enabled: false }, logger: { disabled: true },
});
const password = "isolated-fixture-password-only";
async function request(path: string, body?: object, cookie = "") {
  return auth.handler(new Request(origin + "/api/auth" + path, {
    method: body ? "POST" : "GET",
    headers: { origin, cookie, "content-type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
}
function cookieFrom(response: Response) {
  return response.headers.getSetCookie().filter(c => c.includes("session_token=")).at(-1)!.split(";")[0];
}
function sessionFor(email: string) {
  const user = data.user.find(u => u.email === email)!;
  return data.session.find(s => s.userId === user.id)!;
}
function secondsBetween(row: Row) {
  return Math.round(((row.expiresAt as Date).getTime() - (row.updatedAt as Date).getTime()) / 1000);
}
beforeAll(async () => {
  for (const email of ["anshkosh@gmail.com", "other@example.test"]) {
    expect((await request("/sign-up/email", { name: "Fixture", email, password, adultConfirmed: true })).status).toBe(200);
    Object.assign(data.user.find(u => u.email === email)!, { role: "admin" });
  }
}, 30000);

it("extends only the default admin and renews its cookie and stored session", async () => {
  data.session.splice(0);
  const login = await request("/sign-in/email", { email: "anshkosh@gmail.com", password });
  expect(login.status).toBe(200);
  expect(login.headers.getSetCookie().filter(c => c.includes("session_token=")).at(-1)).toMatch(/Max-Age=2592000/i);
  const row = sessionFor("anshkosh@gmail.com");
  expect(secondsBetween(row)).toBe(30 * 86400);
  const cookie = cookieFrom(login);
  const old = new Date(Date.now() - 2 * 86400000);
  Object.assign(row, { updatedAt: old, expiresAt: new Date(old.getTime() + 30 * 86400000) });
  const refreshed = await request("/get-session", undefined, cookie);
  expect(refreshed.status).toBe(200);
  expect(refreshed.headers.getSetCookie().filter(c => c.includes("session_token=")).at(-1)).toMatch(/Max-Age=2592000/i);
  expect(secondsBetween(row)).toBe(30 * 86400);
  expect((await refreshed.json()).session.expiresAt).toBe((row.expiresAt as Date).toISOString());
  await request("/sign-out", {}, cookie);
  expect(await (await request("/get-session", undefined, cookie)).json()).toBeNull();
}, 30000);

it("keeps other admins at seven days and promotes an existing default-admin session", async () => {
  data.session.splice(0);
  const other = await request("/sign-in/email", { email: "other@example.test", password });
  expect(other.headers.getSetCookie().filter(c => c.includes("session_token=")).at(-1)).toMatch(/Max-Age=604800/i);
  expect(secondsBetween(sessionFor("other@example.test"))).toBe(7 * 86400);
  const login = await request("/sign-in/email", { email: "anshkosh@gmail.com", password });
  const row = sessionFor("anshkosh@gmail.com");
  const now = new Date();
  Object.assign(row, { updatedAt: now, expiresAt: new Date(now.getTime() + 7 * 86400000) });
  const refreshed = await request("/get-session", undefined, cookieFrom(login));
  expect(refreshed.headers.getSetCookie().filter(c => c.includes("session_token=")).at(-1)).toMatch(/Max-Age=2592000/i);
  expect(secondsBetween(row)).toBe(30 * 86400);
}, 30000);

it("revokes an extended session after the account loses its admin role", async () => {
  data.session.splice(0);
  const login = await request("/sign-in/email", { email: "anshkosh@gmail.com", password });
  const user = data.user.find(u => u.email === "anshkosh@gmail.com")!;
  user.role = "user";
  try {
    const response = await request("/get-session", undefined, cookieFrom(login));
    expect(await response.json()).toBeNull();
    expect(sessionFor("anshkosh@gmail.com")).toBeUndefined();
  } finally { user.role = "admin"; }
}, 30000);

it("does not retain a session cookie while the default admin is awaiting two-factor verification", async () => {
  data.session.splice(0);
  const user = data.user.find(u => u.email === "anshkosh@gmail.com")!;
  user.twoFactorEnabled = true;
  try {
    const response = await request("/sign-in/email", { email: "anshkosh@gmail.com", password });
    expect((await response.json()).twoFactorRedirect).toBe(true);
    const cookies = response.headers.getSetCookie().filter(c => c.includes("session_token="));
    expect(cookies.at(-1)).toMatch(/Max-Age=0/i);
    expect(sessionFor("anshkosh@gmail.com")).toBeUndefined();
  } finally { user.twoFactorEnabled = false; }
}, 30000);
