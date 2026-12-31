import { test, expect, type Page, type Browser } from "@playwright/test";
import { PrismaClient, type Prisma } from "@prisma/client";
import sharp from "sharp";
import { createHmac, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { createEmailVerificationToken } from "better-auth/api";
import { Queue } from "bullmq";
import Redis from "ioredis";
import { founderEntryPath } from "../lib/founder-journal-seo";

// The upload route rewrites PDFs and rejects ones pdf-lib cannot parse, so the fixture must be a real document.
async function validPdf() {
  const doc = await PDFDocument.create();
  doc.addPage();
  return Buffer.from(await doc.save());
}

const database = new URL(process.env.DATABASE_URL || "http://invalid");
if (process.env.E2E_TEST_MODE !== "1" || !["127.0.0.1", "localhost"].includes(database.hostname) || database.pathname !== "/anshkosh_e2e") throw new Error("Browser tests only run against the isolated local anshkosh_e2e database.");
const db = new PrismaClient();
const password = "IsolatedTesting123!";
const email = `founder-${randomUUID()}@example.test`;
const adminEmail = `reviewer-${randomUUID()}@example.test`;
const originalTagline = "A pilot-ready startup built for real customers";
const startupName = `Launch Test ${randomUUID().slice(0, 8)}`;
let categoryId: string, startupId: string, slug: string;
let clientNumber = 2;

function clientHeaders() {
  // Each test/device represents a separate visitor behind the trusted proxy.
  // Use benchmarking addresses; real production IP/rate checks still execute.
  const index = clientNumber++;
  const ip = `198.18.${Math.floor(index / 254)}.${index % 254 + 1}`;
  return { "x-real-ip": ip, "x-forwarded-for": ip };
}

function fixtureWidget() {
  window.turnstile = {
    render: (_container, options) => {
      setTimeout(() => { if (typeof options.callback === "function") options.callback("isolated-browser-token"); }, 0);
      return "isolated-widget";
    }, reset: () => {}, remove: () => {},
  };
}
async function isolatedContext(browser: Browser, options: Parameters<Browser["newContext"]>[0] = {}) {
  const context = await browser.newContext({ ...options, extraHTTPHeaders: { ...clientHeaders(), ...options.extraHTTPHeaders } });
  await context.addInitScript(fixtureWidget);
  return context;
}

async function reveal(page: Page) {
  const enterButton = page.getByRole("button", { name: "Browse Anshkosh", exact: true });
  if (await enterButton.isVisible()) { await enterButton.click(); await expect(enterButton).toBeHidden({ timeout: 15000 }); }
  const cookieNotice = page.getByRole("button", { name: "Dismiss cookie and browser storage notice", exact: true });
  if (await cookieNotice.isVisible()) await cookieNotice.click();
}
async function enter(page: Page, url: string) {
  await page.addInitScript(() => {
    try { localStorage.setItem("anshkosh-cookie-consent", "dismissed"); } catch { /* Test navigation must not be blocked by browser storage. */ }
  });
  await page.goto(url);
  if (new URL(page.url()).pathname !== "/") {
    await expect(page.getByRole("dialog", { name: "Explore the Anshkosh pilot." })).toHaveCount(0);
    await expect(page.getByRole("complementary", { name: "Site status" })).toHaveCount(0);
  }
  await reveal(page);
}
// RFC 6238 code from the base32 key shown on the setup page, as Google Authenticator computes it.
function totp(base32Secret: string, at = Date.now()) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of base32Secret.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map(byte => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(at / 30000)));
  const digest = createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
let adminTotpSecret = "";
async function login(page: Page, account: string, secret = password, admin = false) {
  await enter(page, admin ? "/admin/login" : "/login");
  await page.locator('input[type="email"]').fill(account);
  await page.locator(admin ? '#admin-password' : 'input[name="password"]').fill(secret);
  await page.getByRole("button", { name: admin ? "Authenticate" : /^Sign in$/i }).click();
  if (admin) {
    // Admins must use two-factor: enroll through the real setup page once, then answer the code step.
    // Wait for each page's own heading. The address bar can show /admin/dashboard for a moment
    // before the redirect to setup lands, so the URL alone does not say which page this is.
    if (!adminTotpSecret) {
      await expect(page.getByRole("heading", { name: "Set up two-factor", exact: true })).toBeVisible({ timeout: 30000 });
      await page.locator("#enable-password").fill(secret);
      await page.getByRole("button", { name: "Set up authenticator" }).click();
      await expect(page.getByRole("img", { name: "QR code for your authenticator app" })).toBeVisible({ timeout: 15000 });
      await page.getByText("Can't scan? Enter this key instead").click();
      const key = (await page.locator("details code").innerText()).trim();
      expect(key).toMatch(/^[A-Z2-7]+$/);
      await page.locator("#setup-code").fill(totp(key));
      await page.getByRole("button", { name: "Turn on two-factor" }).click();
      await expect(page.getByText("Save these backup codes now.")).toBeVisible({ timeout: 15000 });
      adminTotpSecret = key;
      await page.getByRole("button", { name: "I've saved my codes" }).click();
    } else {
      await expect(page.getByRole("heading", { name: "Two-factor check", exact: true })).toBeVisible({ timeout: 30000 });
      await page.locator("#two-factor-code").fill(totp(adminTotpSecret));
      await page.getByRole("button", { name: "Verify", exact: true }).click();
    }
    await expect(page.getByRole("heading", { name: "Dashboard Overview", exact: true })).toBeVisible({ timeout: 30000 });
  }
  await expect(page).toHaveURL(admin ? /\/admin\/dashboard/ : /\/dashboard/, { timeout: 30000 });
}
async function emailLink(to: string, match: RegExp) {
  let link = "";
  await expect.poll(async () => {
    const messages = await (await fetch("http://127.0.0.1:3181/messages")).json();
    for (const message of messages.reverse()) {
      if (!message.to.some((recipient: { email: string }) => recipient.email === to)) continue;
      const candidate = [...message.htmlContent.matchAll(/href="([^"]+)"/g)].map((item: RegExpMatchArray) => item[1].replaceAll("&amp;", "&")).find((href: string) => match.test(href));
      if (candidate) { link = candidate; return true; }
    }
    return false;
  }, { timeout: 30000 }).toBe(true);
  return link;
}
async function privacyCode(to: string, subject: string) {
  let code = "";
  await expect.poll(async () => {
    const messages = await (await fetch("http://127.0.0.1:3181/messages")).json();
    for (const message of messages.reverse()) {
      if (message.subject !== subject || !message.to.some((recipient: { email: string }) => recipient.email === to)) continue;
      const match = message.textContent?.match(/\b[a-f0-9]{32}\b/);
      if (match) { code = match[0]; return true; }
    }
    return false;
  }, { timeout: 30000 }).toBe(true);
  return code;
}
async function uploadPhoto(page: Page, label: string) {
  const bytes = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#ec5524" } }).png().toBuffer();
  const input = page.getByLabel(label, { exact: true });
  // setInputFiles does not wait for the control; the input is disabled until its change handler is attached.
  await expect(input).toBeEnabled();
  await input.setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: bytes });
  const dialog = page.getByRole("dialog").filter({ hasText: "Edit photo" });
  await expect(dialog.getByLabel("Photo crop preview")).toBeVisible();
  await dialog.getByRole("slider", { name: /^Zoom/ }).fill("1.5");
  await dialog.getByRole("slider", { name: /^Straighten/ }).fill("10");
  // Route compilation can be cold in the disposable dev server. Assert actual
  // acceptance within the same 30-second action budget, then require the UI to
  // close. A rejected upload must expose its response, not just a modal timeout.
  const upload = page.waitForResponse(response => response.request().method() === "POST" &&
    /^\/api\/uploads\/(?:logo|gallery|founder-photo)$/.test(new URL(response.url()).pathname), { timeout: 30000 });
  await dialog.getByRole("button", { name: "Apply & upload" }).click();
  const response = await upload;
  const payload = await response.json();
  expect(response.status(), typeof payload.error === "string" ? payload.error : "edited image upload accepted").toBe(200);
  expect(payload.url).toMatch(/^\/api\/uploads\/serve\/(?:logos|gallery|founders)\/[a-zA-Z0-9_-]+\.webp$/);
  await expect(dialog).toBeHidden({ timeout: 15000 });
}

test.beforeAll(async ({ request }) => {
  categoryId = (await db.category.upsert({ where: { slug: "foodtech" }, update: {}, create: { name: "FoodTech", slug: "foodtech" } })).id;
  const response = await request.post("/api/auth/sign-up/email", { headers: { origin: "http://127.0.0.1:3100" }, data: { name: "Test Reviewer", email: adminEmail, password, founderMode: true, adultConfirmed: true } });
  expect(response.ok()).toBe(true);
  // Fixture privilege only inside the disposable database, never an app auth bypass.
  await db.user.update({ where: { email: adminEmail }, data: { role: "admin", emailVerified: true } });
});
test.afterAll(async () => { await db.$disconnect(); });

test.beforeEach(async ({ page }) => {
  await page.context().setExtraHTTPHeaders(clientHeaders());
  // Captured widget API; no Cloudflare connection or real challenge in tests.
  // The isolated development server has no Turnstile verification secret.
  await page.addInitScript(fixtureWidget);
});
// Startup journeys share persisted state and retain their order. CI filters
// three tagged groups onto separate runners with disposable databases and Redis.
// Local runs still execute all twenty journeys in the original order.

test.setTimeout(180000);

test.describe("Launch journeys", () => {
test.describe.configure({ mode: "serial", retries: 0 });
test("Startup Wall shows only active approved opted-in placements", { tag: "@public" }, async ({ page }) => {
  const owner = await db.user.findUniqueOrThrow({ where: { email: adminEmail } });
  const fixtures: { id: string; slug: string }[] = [];
  try {
    for (const [index, status] of ["LIVE", "LIVE", "DRAFT", "SUSPENDED"].entries()) {
      const fixture = await db.startup.create({ data: {
        founderId: owner.id, founderName: owner.name, categoryId, name: `Wall check ${index}`,
        slug: `wall-${randomUUID()}`, tagline: "An isolated Startup Wall fixture", description: "Isolated Wall visibility and image navigation fixture.",
        websiteUrl: "https://example.test", logoUrl: "/logo.svg", galleryImages: [],
        status: status as "LIVE" | "DRAFT" | "SUSPENDED", ...(index === 1 ? {} : { wallOptIn: true }),
      } });
      fixtures.push(fixture);
      await db.featuredStartup.create({ data: { startupId: fixture.id, sortOrder: -100 + index } });
    }
    await enter(page, "/startup-wall");
    await expect(page.getByRole("link", { name: "Visit Wall check 0", exact: true })).toBeVisible();
    for (const index of [1, 2, 3]) await expect(page.getByRole("link", { name: `Visit Wall check ${index}`, exact: true })).toHaveCount(0);
    await page.getByRole("link", { name: "Visit Wall check 0", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/startups/${fixtures[0].slug}$`));
    await db.featuredStartup.update({ where: { startupId: fixtures[0].id }, data: { featuredUntil: new Date(0) } });
    await enter(page, "/startup-wall");
    await expect(page.getByRole("link", { name: "Visit Wall check 0", exact: true })).toHaveCount(0);
  } finally {
    const ids = fixtures.map(fixture => fixture.id);
    await db.featuredStartup.deleteMany({ where: { startupId: { in: ids } } });
    await db.startup.deleteMany({ where: { id: { in: ids } } });
  }
});

test("legacy redirects and missing public details preserve real HTTP status codes", { tag: "@public" }, async ({ request }) => {
  const response = await request.get("/campaigns/cane-theory?utm_source=legacy", { maxRedirects: 0 });
  expect(response.status()).toBe(308);
  const destination = new URL(response.headers().location, "http://127.0.0.1:3100");
  expect(destination.pathname).toBe("/startups/cane-theory");
  expect(destination.search).toBe("?utm_source=legacy");
  for (const slug of ["looplane", "glasswing-robotics", "unknown-legacy-campaign"]) {
    expect((await request.get(`/campaigns/${slug}`, { maxRedirects: 0 })).status()).toBe(404);
  }
  // An ancestor loading.tsx can flush a 200 response before notFound() runs.
  // Exercise HTTP responses, not only the metadata function's thrown signal.
  for (const path of ["/journal/seo-check-nonexistent-article", "/startups/seo-check-nonexistent-startup", "/category/seo-check-nonexistent-category", "/seo-check-nonexistent-page"]) {
    for (const userAgent of ["Mozilla/5.0", "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"]) {
      // nginx adds this header in production, where a missing startup once returned a 500.
      const missing = await request.get(path, { headers: { "user-agent": userAgent, "x-forwarded-proto": "https" } });
      expect(missing.status(), `${path} must return a real 404 before streaming`).toBe(404);
      const html = await missing.text();
      expect(html).toContain("noindex");
      if (path.startsWith("/startups/")) expect(html, "a missing startup shows the site's own page").toContain("We couldn’t find that page.");
    }
  }
});

test("founder tools isolate two real accounts, clear drafts, and return to protected pages after login", { tag: "@accounts" }, async ({ page }) => {
  test.setTimeout(300000);
  const accounts = [`tool-a-${randomUUID()}@example.test`, `tool-b-${randomUUID()}@example.test`];
  try {
    for (const account of accounts) {
      const response = await page.request.post("/api/auth/sign-up/email", { headers: { origin: "http://127.0.0.1:3100" }, data: { name: "Tool isolation fixture", email: account, password, adultConfirmed: true } });
      expect(response.status()).toBe(200);
      await db.user.update({ where: { email: account }, data: { emailVerified: true } });
    }
    await login(page, accounts[0]);
    const paths = ["validation", "mvp", "runway", "pitch", "launch-card", "kit", "checklist", "tracker", "directories"];
    for (const path of paths) {
      await enter(page, `/launch-support/${path}`);
      await expect(page.locator("fieldset[aria-busy]")).toHaveAttribute("aria-busy", "false");
      const fields = page.locator('textarea:not([readonly])');
      for (let index = 0; index < await fields.count(); index++) await fields.nth(index).fill(`Alice Wil ${path} ${index}`);
      if (path === "runway") {
        const amounts = page.locator('input[type="number"]');
        for (const [index, value] of ["10000", "2500", "1000"].entries()) await amounts.nth(index).fill(value);
      }
      if (path === "launch-card") await page.getByLabel("Card format", { exact: true }).selectOption("square");
      if (path === "kit") await expect(page.locator("#kit-name")).toHaveValue("Alice Wil kit 0");
      if (path === "mvp") {
        await page.getByLabel("Add a planned feature", { exact: true }).fill("Manual fixture");
        await page.getByRole("button", { name: "Add feature", exact: true }).click();
        await page.getByLabel("We can handle this manually during the test", { exact: true }).check();
        await expect(page.getByRole("heading", { name: "Handle manually", exact: true })).toBeVisible();
        await page.getByRole("button", { name: "Clear this draft", exact: true }).click();
        await page.getByRole("button", { name: "Yes, clear draft", exact: true }).click();
        await page.reload();
        await expect(page.getByLabel("What result would make this test worthwhile?", { exact: true })).toHaveValue("");
        await expect(page.getByRole("group", { name: "Manual fixture", exact: true })).toHaveCount(0);
      }
      if (path === "checklist") {
        const tick = page.getByRole("checkbox").first();
        await tick.check(); await page.reload(); await expect(tick).toBeChecked();
        await tick.uncheck(); await page.reload(); await expect(tick).not.toBeChecked();
      }
    }
    await enter(page, "/logout");
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(key => /anshkosh-(founder|mvp|validation|runway|launch-card|launch-checklist|submissions)/.test(key)))).toEqual([]);
    await login(page, accounts[1]);
    for (const path of paths) {
      await enter(page, `/launch-support/${path}`);
      await expect(page.locator("fieldset[aria-busy]")).toHaveAttribute("aria-busy", "false");
      const fields = page.locator('textarea:not([readonly])');
      for (let index = 0; index < await fields.count(); index++) await expect(fields.nth(index)).not.toHaveValue(/Alice|Wil/);
      if (path === "runway") for (const input of await page.locator('input[type="number"]').all()) await expect(input).toHaveValue("");
      if (path === "launch-card") await expect(page.getByLabel("Card format", { exact: true })).toHaveValue("landscape");
    }
    await enter(page, "/logout");
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await enter(page, "/settings");
    await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);
    await page.getByLabel("Email address", { exact: true }).fill(accounts[1]);
    await page.locator('input[name="password"]').fill(password);
    await page.getByRole("button", { name: /^Sign in$/i }).click();
    await expect(page).toHaveURL(/\/settings$/);
  } finally {
    await db.$transaction(async tx => {
      await tx.referralSignup.deleteMany({ where: { OR: [{ user: { email: { in: accounts } } }, { invite: { user: { email: { in: accounts } } } }] } });
      await tx.referralInvite.deleteMany({ where: { user: { email: { in: accounts } } } });
      await tx.user.deleteMany({ where: { email: { in: accounts } } });
    });
  }
});

test("390px cookie notice leaves auth controls reachable and mobile search opens a usable input", { tag: "@public" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/login", "/register"]) {
    await page.goto(path);
    const notice = page.getByRole("dialog", { name: "Cookie and browser storage notice" });
    await expect(notice).toBeVisible();
    const submit = page.getByRole("button", { name: path === "/login" ? /^Sign in$/i : /^Create account$/i });
    if (path === "/register") { await page.locator('input[name="password"]').fill(password); await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
  await page.locator("#terms").check(); }
    await submit.scrollIntoViewIfNeeded();
    await submit.click({ trial: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await page.goto("/launch-support");
  await Promise.all([
    page.waitForNavigation({ waitUntil: "load" }),
    page.getByRole("button", { name: "Turn off analytics" }).click(),
  ]);
  await page.getByRole("button", { name: "Open navigation menu", exact: true }).click();
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("button", { name: "Search the site", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Search the site", exact: true })).toBeVisible();
  await page.getByRole("textbox", { name: "Search the site", exact: true }).fill("Tools");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page).toHaveURL(/\/search\?q=Tools$/);
  await page.goto("/signup"); await expect(page).toHaveURL(/\/register$/);
});

test("founder signup keeps the startup submission destination", { tag: "@accounts" }, async ({ page }) => {
  await enter(page, "/startup/new");
  await expect(page).toHaveURL(/\/register\?next=%2Fstartup%2Fnew$/);
  await expect(page.locator('input[name="founderMode"]')).toBeChecked();
  await expect(page.locator("#register-mode-help")).toContainText("founder mode is selected");
  await page.getByRole("link", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/login\?next=%2Fstartup%2Fnew$/);
  await page.getByRole("link", { name: "Register here" }).click();
  await expect(page).toHaveURL(/\/register\?next=%2Fstartup%2Fnew$/);

  await enter(page, "/register");
  await expect(page.locator('input[name="founderMode"]')).not.toBeChecked();
});

// Verify privacy controls before the longer shared startup journey.
test("private data export and confirmed deletion isolate owners, roll back failures and revoke all sessions", { tag: "@accounts" }, async ({ page, browser }) => {
  test.setTimeout(300000);
  const ownerEmail = `privacy-${randomUUID()}@example.test`;
  // The first journey uses the HTTP auth endpoint already compiled by beforeAll.
  const signup = await page.request.post("/api/auth/sign-up/email", { headers: { origin: "http://127.0.0.1:3100" }, data: { name: "Privacy fixture", email: ownerEmail, password, adultConfirmed: true } });
  expect(signup.status(), await signup.text()).toBe(200);
  const owner = await db.user.update({ where: { email: ownerEmail }, data: { emailVerified: true, dateOfBirth: "1996-02-29" } });
  await login(page, ownerEmail);
  const owned = await db.startup.create({ data: {
    founderId: owner.id, categoryId, name: `Privacy owned ${randomUUID()}`, slug: `privacy-${randomUUID()}`,
    tagline: "Owned privacy fixture", description: "This isolated content must be deleted only with its owner.", websiteUrl: "https://example.test", founderName: owner.name, galleryImages: [],
    revision: { create: { data: { tagline: "Pending owned revision" } } },
    betaTesterProgram: { create: { enabled: true, description: "Private tester fixture", requests: { create: { name: "Private applicant", email: "DO-NOT-EXPORT@example.test", consentedAt: new Date(), consentVersion: "isolated" } } } },
    comments: { create: { authorName: "Other commenter", authorEmail: "COMMENT-DO-NOT-EXPORT@example.test", body: "Other person's private record", reply: "Owner reply" } },
  } });
  const entry = await db.founderJournalEntry.create({ data: { authorId: owner.id, startupId: owned.id, title: "Owned journal", body: "Owned private journal content", revision: { create: { data: { title: "Pending journal" } } } } });
  const controlOwner = await db.user.findUniqueOrThrow({ where: { email: adminEmail } });
  // Staff history on a comment has no cascade, and used to block the deletion.
  const ownedComment = await db.comment.findFirstOrThrow({ where: { startupId: owned.id } });
  await db.commentStaffEvent.create({ data: { commentId: ownedComment.id, action: "APPROVE", actorId: controlOwner.id } });
  const activity = await db.staffActivity.create({ data: { actorId: controlOwner.id, action: "Approved startup", target: owned.name, subjectId: owned.id, detail: "Private note" } });
  const control = await db.startup.create({ data: { founderId: controlOwner.id, categoryId, name: "Unrelated privacy control", slug: `privacy-control-${randomUUID()}`, tagline: "Unrelated owner remains intact", description: "An isolated control that must survive another member's deletion.", websiteUrl: "https://example.test", founderName: controlOwner.name, galleryImages: [] } });
  const otherDevice = await isolatedContext(browser);
  try {
    const otherPage = await otherDevice.newPage(); await login(otherPage, ownerEmail);
    await enter(page, "/settings");
    await uploadPhoto(page, "Upload profile photo");
    const media = await db.mediaUpload.findFirstOrThrow({ where: { userId: owner.id } });
    await page.getByRole("button", { name: "Email download code", exact: true }).click();
    const downloadCode = await privacyCode(ownerEmail, "Your Anshkosh data download code");
    await page.getByLabel("Download confirmation code", { exact: true }).fill(downloadCode);
    const [exportResponse, downloaded] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith("/api/account/export") && response.request().method() === "POST").then(response => { expect(response.status()).toBe(200); return response; }),
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download my data", exact: true }).click(),
    ]);
    expect(exportResponse.status()).toBe(200);
    // Chromium may omit an attachment response body from its debugging API.
    // Validate the actual saved file, including complete JSON and private fields.
    expect(await downloaded.failure()).toBeNull();
    const downloadPath = await downloaded.path();
    expect(downloadPath).not.toBeNull();
    const exported = JSON.parse(await readFile(downloadPath!, "utf8"));
    expect(exported.account.dateOfBirth).toBe("1996-02-29");
    expect(exported.startups.map((startup: { id: string }) => startup.id)).toEqual([owned.id]);
    expect(JSON.stringify(exported)).not.toContain("DO-NOT-EXPORT");
    expect(exported.linkedSignIns[0]).not.toHaveProperty("password");
    expect(downloaded.suggestedFilename()).toBe("anshkosh-account-data.json");
    expect((await page.request.post("/api/account/export", { headers: { origin: "http://127.0.0.1:3100" }, data: { code: downloadCode } })).status()).toBe(400);
    await page.getByText("Delete account…", { exact: true }).click();
    await page.getByRole("button", { name: "Email deletion code", exact: true }).click();
    const deletionCode = await privacyCode(ownerEmail, "Confirm your Anshkosh account deletion");
    expect((await page.request.post("/api/account/export", { headers: { origin: "http://127.0.0.1:3100" }, data: { code: deletionCode } })).status()).toBe(400);
    // Inject a real transaction failure after dependent rows were deleted. Every
    // content row and the confirmation proof must roll back, allowing a retry.
    const { eraseAccount } = await import("../lib/account-privacy");
    const active = await (await page.request.get("/api/auth/get-session")).json();
    const failingClient = {
      $transaction: <T,>(fn: (tx: Prisma.TransactionClient) => Promise<T>) => db.$transaction(tx => fn(new Proxy(tx, {
        get(target, property) {
          if (property === "user") return new Proxy(target.user, { get(model, method) { return method === "delete" ? async () => { throw new Error("isolated rollback injection"); } : Reflect.get(model, method); } });
          return Reflect.get(target, property);
        },
      }))),
    } as Pick<PrismaClient, "$transaction">;
    await expect(eraseAccount({ userId: owner.id, sessionId: active.session.id }, deletionCode, failingClient)).rejects.toThrow("isolated rollback injection");
    expect(await db.startup.count({ where: { id: owned.id } })).toBe(1);
    expect(await db.founderJournalEntry.count({ where: { id: entry.id } })).toBe(1);
    expect((await db.mediaUpload.findUniqueOrThrow({ where: { id: media.id } })).erasureRequestedAt).toBeNull();
    await page.getByLabel("Deletion confirmation code", { exact: true }).fill(deletionCode);
    await page.getByLabel("Type DELETE to confirm", { exact: true }).fill("DELETE");
    await page.getByRole("button", { name: "Delete my account permanently", exact: true }).click();
    await expect(page).toHaveURL(/\/account-deleted$/);
    await expect(page.getByRole("heading", { name: "Your account has been deleted", exact: true })).toBeVisible({ timeout: 30000 });
    expect(await db.user.count({ where: { id: owner.id } })).toBe(0);
    expect(await db.account.count({ where: { userId: owner.id } })).toBe(0);
    expect(await db.session.count({ where: { userId: owner.id } })).toBe(0);
    expect(await db.startup.count({ where: { id: owned.id } })).toBe(0);
    expect(await db.founderJournalEntry.count({ where: { id: entry.id } })).toBe(0);
    expect(await db.staffActivity.findUniqueOrThrow({ where: { id: activity.id } })).toMatchObject({ target: "Deleted account", detail: null });
    expect(await db.startup.count({ where: { id: control.id } })).toBe(1);
    expect(await (await otherPage.request.get("/api/auth/get-session")).json()).toBeNull();
    expect((await page.request.get(`/api/uploads/serve/${media.key}`)).status()).toBe(404);
    expect((await db.mediaUpload.findUniqueOrThrow({ where: { id: media.id } })).erasureRequestedAt).not.toBeNull();
    const { eraseQueuedAccountMedia } = await import("../lib/account-media-erasure");
    await eraseQueuedAccountMedia();
    expect(await db.mediaUpload.findUnique({ where: { id: media.id } })).toBeNull();
    expect((await fetch(`http://127.0.0.1:3181/${process.env.R2_BUCKET_NAME}/${media.key}`)).status).toBe(404);
  } finally { await otherDevice.close(); await db.startup.delete({ where: { id: control.id } }); }
});

test("signup, real verification token, login, photo editing, private deck and startup submission", { tag: "@startup" }, async ({ page }) => {
  await enter(page, "/register");
  await page.getByLabel("Full Name", { exact: true }).fill("Test Founder");
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("checkbox", { name: "Enable founder mode" }).check();
  await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
  await page.locator("#terms").check();
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await enter(page, await emailLink(email, /verify-email/));
  expect((await db.user.findUniqueOrThrow({ where: { email } })).emailVerified).toBe(true);
  await login(page, email);
  await enter(page, "/startup/new");
  await page.locator('[name="name"]').fill(startupName);
  await page.locator('[name="tagline"]').fill(originalTagline);
  await page.getByText("Select a category", { exact: true }).click();
  await page.locator(`input[name="categoryId"][value="${categoryId}"]`).check();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Step 2: Details", exact: true })).toBeVisible({ timeout: 15000 });
  await page.locator('textarea[name="description"]').fill("We are testing a repeatable food business through a local pilot, real customer feedback and a carefully measured operating model.");
  await page.locator('[name="websiteUrl"]').fill("https://example.test");
  await expect(page.locator('[name="startupPhone"]')).toHaveCount(0);
  await page.locator('[name="city"]').fill("Hyderabad");
  await page.locator('[name="foundedYear"]').selectOption("2026");
  await uploadPhoto(page, "Upload startup logo");
  const savedWebsite = (await db.startup.findFirstOrThrow({ where: { founder: { email } } })).websiteUrl;
  await page.locator('[name="websiteUrl"]').fill("Website: https://example.test");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Enter a complete http or https website address.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Step 2: Details", exact: true })).toBeVisible();
  expect((await db.startup.findFirstOrThrow({ where: { founder: { email } } })).websiteUrl).toBe(savedWebsite);
  await page.locator('[name="websiteUrl"]').fill("https://example.test");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.locator('[name="problemStatement"]').fill("Customers currently struggle to find a consistent, convenient and hygienic fresh beverage experience that they can trust and return to every week.");
  await page.locator('[name="solutionStatement"]').fill("We offer a standardized fresh beverage experience with reliable preparation, clear ingredients and service that can be repeated across multiple pilot locations.");
  await page.locator('[name="targetAudience"]').fill("Urban customers and office workers in Hyderabad");
  await page.locator('[name="prototypeStatus"]').selectOption("Preparing a pilot");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Add another founder" }).click();
  await page.getByPlaceholder("Jane Doe").fill("Test Founder");
  await uploadPhoto(page, "Upload founder photo");
  await page.getByRole("button", { name: "Save Founder" }).click();
  await expect(page.getByRole("button", { name: "Save Founder" })).toBeHidden();
  await expect(page).toHaveURL(/draft=.*step=4/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Step 4: Founders & Team" })).toBeVisible();
  await expect(page.getByText("Test Founder", { exact: true }).last()).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByLabel("Pitch deck visibility")).toHaveValue("private");
  await uploadPhoto(page, "Upload new gallery image");
  await page.getByLabel("Upload PDF pitch deck").setInputFiles({ name: "deck.pdf", mimeType: "application/pdf", buffer: await validPdf() });
  await expect(page.getByRole("link", { name: "Download uploaded pitch deck" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Edit media and features", exact: true }).click();
  await page.getByRole("button", { name: "Add Feature", exact: true }).click();
  await expect(page.getByLabel("Feature 1 title", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByLabel("Feature 1 title", { exact: true })).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Feature 1 title", { exact: true }).fill("A saved feature");
  await page.getByLabel("Feature 1 description", { exact: true }).fill("This feature should survive a browser refresh.");
  await expect(page.getByLabel("Feature 1 title", { exact: true })).toHaveValue("A saved feature");
  await expect(page.getByLabel("Feature 1 description", { exact: true })).toHaveValue("This feature should survive a browser refresh.");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("A saved feature", { exact: true })).toBeVisible();
  await expect(page.getByText("Draft saved at", { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Step 6: Review & Submit" })).toBeVisible();
  await expect(page.getByText("A saved feature", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Restore unfinished changes" })).toHaveCount(0);
  await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
  await page.getByRole("button", { name: "Submit for Review" }).click();
  // Verify the persisted result before expecting navigation through a cold
  // dashboard compilation. A button click alone does not establish a save.
  await expect.poll(async () => (await db.startup.findFirst({ where: { founder: { email } } }))?.status, { timeout: 15000 }).toBe("PENDING_REVIEW");
  await expect(page.getByRole("link", { name: "Go to dashboard" })).toBeVisible({ timeout: 15000 });
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  const record = await db.startup.findFirstOrThrow({ where: { founder: { email } } });
  startupId = record.id; slug = record.slug;
  expect(record.status).toBe("PENDING_REVIEW"); expect(record.prototypeStatus).toBe("Preparing a pilot");
});

test("admin approves, edits remain unpublished, recovery survives refresh, revision approval publishes changes", { tag: "@startup" }, async ({ page, browser }) => {
  await login(page, adminEmail, password, true);
  const anonymous = await isolatedContext(browser);
  const guestReview = await anonymous.newPage();
  await guestReview.goto(`/admin/moderation/${startupId}`);
  await expect(guestReview).toHaveURL(/\/admin\/login$/);
  await expect(guestReview.getByRole("heading", { name: startupName, exact: true })).toHaveCount(0);
  await guestReview.close();

  await enter(page, "/admin/moderation");
  await expect(page.locator(`a[href="/admin/moderation/${startupId}"]`)).toHaveText("Review full submission");
  await enter(page, "/admin/startups");
  await page.getByRole("link", { name: `Review full submission for ${startupName}` }).click();
  await expect(page.getByRole("heading", { name: startupName, exact: true })).toBeVisible();
  await expect(page.getByText("Urban customers and office workers in Hyderabad")).toBeVisible();
  await expect(page.getByText("A saved feature", { exact: true })).toBeVisible();
  for (const name of ["Startup logo", "Gallery image 1", "Photo of Test Founder"]) {
    const image = page.getByRole("img", { name, exact: true });
    await expect(image).toBeVisible();
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  }
  const deckLink = page.getByRole("link", { name: "Download pitch deck (PDF) · Private" });
  await expect(deckLink).toBeVisible();
  const deckPath = (await deckLink.getAttribute("href"))!;
  expect((await page.request.get(deckPath)).status()).toBe(200);
  expect((await anonymous.request.get(deckPath)).status()).toBe(404);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).status).toBe("LIVE");
  const ownerContext = await isolatedContext(browser); const ownerPage = await ownerContext.newPage();
  await login(ownerPage, email);
  await enter(ownerPage, `/startup/${startupId}/edit`);
  await ownerPage.locator('[name="tagline"]').fill("Updated pilot evidence from real customer feedback");
  await expect(ownerPage.getByRole("status").filter({ hasText: "Recovery copy saved" })).toBeVisible();
  ownerPage.on("dialog", dialog => dialog.accept()); await ownerPage.reload(); await reveal(ownerPage);
  await ownerPage.getByRole("button", { name: "Restore unfinished changes" }).click();
  await expect(ownerPage.locator('[name="tagline"]')).toHaveValue("Updated pilot evidence from real customer feedback");
  await ownerPage.getByRole("button", { name: "Review changes", exact: true }).click(); await expect(ownerPage.getByRole("heading", { name: "Review your changes" })).toBeVisible(); await ownerPage.getByRole("button", { name: "Confirm and save changes", exact: true }).click(); await expect(ownerPage.getByRole("status").filter({ hasText: "Saved. Your changes have been submitted." })).toBeVisible(); await expect(ownerPage).toHaveURL(/\/startup\/[^/]+\/edit/);
  const published = await db.startup.findUniqueOrThrow({ where: { id: startupId } });
  expect(published.status).toBe("LIVE"); expect(published.tagline).toBe(originalTagline);
  const metadata = published.metadata as { pitchDeckUrl: string };
  expect((await page.request.get(metadata.pitchDeckUrl)).status()).toBe(200); // Reviewer may read private decks.
  expect((await anonymous.request.get(`http://127.0.0.1:3100${metadata.pitchDeckUrl}`)).status()).toBe(404);
  const publicPage = await anonymous.newPage(); await enter(publicPage, `/startups/${slug}`);
  await expect(publicPage.getByRole("link", { name: /pitch deck/i })).toHaveCount(0);
  await enter(page, "/admin/moderation");
  await page.getByRole("article").filter({ has: page.getByRole("heading", { name: `${startupName}: profile changes`, exact: true }) }).getByRole("button", { name: "Approve changes" }).click();
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).tagline).toBe("Updated pilot evidence from real customer feedback");
  await enter(publicPage, `/startups/${slug}`); await expect(publicPage.getByText("Updated pilot evidence from real customer feedback", { exact: true })).toBeVisible();
  await anonymous.close(); await ownerContext.close();
});

test("admin corrects a published listing and the earlier text is kept", { tag: "@startup" }, async ({ page }) => {
  const before = await db.startup.findUniqueOrThrow({ where: { id: startupId } });
  const traction = "We have reached out to local pilots and started onboarding some of them.";
  await login(page, adminEmail, password, true);
  await enter(page, "/admin/startups");
  await page.getByRole("link", { name: `Edit listing for ${startupName}` }).click();
  await page.getByLabel("Proof Points & Traction").fill(traction);
  await expect(page.getByRole("heading", { name: "Check your changes" })).toBeVisible();
  await page.getByRole("button", { name: "Save and publish" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Saved." })).toBeVisible();
  const after = await db.startup.findUniqueOrThrow({ where: { id: startupId } });
  expect(after).toMatchObject({ status: "LIVE", tractionEvidence: traction, tagline: before.tagline, metadata: before.metadata });
  expect(await db.startupStaffEdit.findFirstOrThrow({ where: { startupId } })).toMatchObject({ before: { tractionEvidence: before.tractionEvidence ?? "" }, after: { tractionEvidence: traction } });
  await enter(page, `/startups/${slug}`);
  await expect(page.getByText(traction, { exact: true })).toBeVisible();
});

test("admin suspends with a reason, lifts to the earlier status, and removed startups leave the list", { tag: "@startup" }, async ({ page }) => {
  const reviewer = await db.user.findUniqueOrThrow({ where: { email: adminEmail } });
  const marker = `Admin list ${randomUUID().slice(0, 8)}`;
  const fixtures = await Promise.all(Array.from({ length: 21 }, (_, index) => db.startup.create({ data: {
    name: `${marker} ${String(index).padStart(2, "0")}`, slug: `admin-list-${randomUUID()}`, tagline: "An isolated admin list fixture", description: "An isolated fixture for the admin startups list.",
    websiteUrl: "https://example.test", founderName: reviewer.name, founderId: reviewer.id, categoryId, status: "DRAFT",
  } })));
  const [target] = fixtures;
  const ids = fixtures.map(fixture => fixture.id);
  const status = async () => (await db.startup.findUniqueOrThrow({ where: { id: target.id } })).status;
  const list = (query: string) => `/admin/startups?q=${encodeURIComponent(marker)}&sort=name_asc${query}`;
  try {
    await login(page, adminEmail, password, true);
    await enter(page, list(""));
    await page.getByRole("link", { name: "2", exact: true }).click();
    await expect(page).toHaveURL(/page=2/);
    await expect(page.getByText(fixtures[20].name, { exact: true })).toBeVisible();
    // The search box used to push page one again shortly after the page opened.
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/page=2/);

    await enter(page, list(""));
    const table = page.locator('[data-slot="table-container"]');
    expect(await table.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    await page.getByRole("button", { name: `More actions for ${target.name}`, exact: true }).click();
    await page.getByRole("button", { name: `Suspend: ${target.name}` }).click();
    await expect(page.getByRole("button", { name: "Confirm: suspend" })).toBeDisabled();
    await page.getByLabel("Reason").fill("The website link is broken");
    await page.getByRole("button", { name: "Confirm: suspend" }).click();
    await expect.poll(status).toBe("SUSPENDED");
    expect(await db.startup.findUniqueOrThrow({ where: { id: target.id } })).toMatchObject({ suspendedFrom: "DRAFT", suspensionReason: "The website link is broken" });
    await page.getByRole("button", { name: `Lift suspension: ${target.name}` }).click();
    await page.getByRole("button", { name: "Confirm: lift suspension" }).click();
    await expect.poll(status).toBe("DRAFT");

    await page.getByRole("button", { name: `Delete ${target.name}`, exact: true }).click();
    await page.getByLabel("Reason").fill("Removed by the browser test");
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect.poll(status).toBe("SUSPENDED");
    await expect(page.getByText(target.name, { exact: true })).toHaveCount(0);
    await enter(page, list("&status=SUSPENDED"));
    await expect(page.getByText("No startups found matching your filters.")).toBeVisible();

    // Restore from the Removed tab, then remove again and delete for good with everything that hangs off it.
    await enter(page, list("&status=REMOVED"));
    page.once("dialog", dialog => dialog.accept());
    await page.getByRole("button", { name: `Restore ${target.name}`, exact: true }).click();
    await expect.poll(status).toBe("DRAFT");
    const comment = await db.comment.create({ data: { startupId: target.id, authorName: "Fixture", authorEmail: "fixture@example.test", body: "A fixture comment" } });
    await db.commentStaffEvent.create({ data: { commentId: comment.id, action: "EDIT", actorId: reviewer.id } });
    await db.startupRevision.create({ data: { startupId: target.id, data: {} } });
    await db.startupStaffEdit.create({ data: { startupId: target.id, actorId: reviewer.id, before: {}, after: {} } });
    const story = await db.founderJournalEntry.create({ data: { authorId: reviewer.id, startupId: target.id, title: "Kept story", body: "The founder keeps this.", visibility: "PUBLIC", approvedAt: new Date(), publishedAt: new Date() } });
    await enter(page, list(""));
    await page.getByRole("button", { name: `More actions for ${target.name}`, exact: true }).click();
    await page.getByRole("button", { name: `Delete ${target.name}`, exact: true }).click();
    await page.getByLabel("Reason").fill("Removed again by the test");
    await page.getByRole("button", { name: "Confirm delete" }).click();
    await expect.poll(status).toBe("SUSPENDED");
    await enter(page, list("&status=REMOVED"));
    await page.getByRole("button", { name: `Delete ${target.name} forever`, exact: true }).click();
    const confirm = page.getByRole("button", { name: "Delete forever", exact: true });
    await expect(confirm).toBeDisabled();
    await page.getByLabel("Type the startup name to confirm").fill(target.name);
    await confirm.click();
    await expect.poll(async () => db.startup.count({ where: { id: target.id } })).toBe(0);
    expect(await db.comment.count({ where: { id: comment.id } })).toBe(0);
    expect(await db.contentRemoval.count({ where: { targetId: target.id } })).toBe(0);
    expect(await db.founderJournalEntry.findUniqueOrThrow({ where: { id: story.id } })).toMatchObject({ startupId: null, visibility: "PRIVATE", publishedAt: null });
    await expect(page.getByText("No removed startups.")).toBeVisible();

    // Every step above is in the activity log, newest first, and the log fits a phone.
    await enter(page, `/admin/activity?q=${encodeURIComponent(marker)}`);
    const log = page.getByRole("main").getByRole("listitem");
    await expect(log).toHaveCount(6);
    for (const [index, action] of ["Deleted startup forever", "Removed startup", "Restored startup", "Removed startup", "Lifted suspension", "Suspended startup"].entries()) await expect(log.nth(index)).toContainText(action);
    await expect(log.last()).toContainText("The website link is broken");
    await expect(log.last()).toContainText(reviewer.name);
    // The startup is gone, so its entries belong to the founder and are cleared with that account.
    expect(await db.staffActivity.count({ where: { target: target.name, subjectId: reviewer.id } })).toBe(6);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  } finally {
    await db.staffActivity.deleteMany({ where: { target: target.name } });
    await db.founderJournalEntry.deleteMany({ where: { authorId: reviewer.id, title: "Kept story" } });
    await db.commentStaffEvent.deleteMany({ where: { comment: { startupId: { in: ids } } } });
    await db.startupRevision.deleteMany({ where: { startupId: { in: ids } } });
    await db.startupStaffEdit.deleteMany({ where: { startupId: { in: ids } } });
    await db.contentRemoval.deleteMany({ where: { targetId: { in: ids } } });
    await db.startup.deleteMany({ where: { id: { in: ids } } });
  }
});

test("inbox lists what is waiting and decides comments and updates in place", { tag: "@startup" }, async ({ page }) => {
  const { queueModeration } = await import("../lib/moderation-store");
  const { commentContent, updateContent } = await import("../lib/moderation-policy");
  const text = `Inbox fixture ${randomUUID()}`;
  const [approved, rejected] = await Promise.all(["approve", "reject"].map(word => db.comment.create({ data: { startupId, authorName: `Inbox ${word}`, authorEmail: "inbox@example.test", body: `${text} ${word}`, status: "PENDING" } })));
  const update = await db.startupUpdate.create({ data: { startupId, title: text, body: "A pending update waiting in the inbox.", status: "PENDING" } });
  await db.$transaction(async tx => {
    await queueModeration(tx, "COMMENT", approved.id, commentContent(approved));
    await queueModeration(tx, "UPDATE", update.id, updateContent(update));
  });
  const card = (content: string) => page.getByRole("article").filter({ hasText: content });
  try {
    await login(page, adminEmail, password, true);
    await enter(page, "/admin/inbox");
    // A comment that is also in the text check appears once.
    await expect(card(`${text} approve`)).toHaveCount(1);
    await expect(page.getByRole("article").filter({ hasText: "A pending update waiting" })).toHaveCount(1);
    await card(`${text} approve`).getByRole("button", { name: "Approve and publish" }).click();
    await expect.poll(async () => (await db.comment.findUniqueOrThrow({ where: { id: approved.id } })).status).toBe("APPROVED");
    await expect(card(`${text} approve`)).toHaveCount(0);
    await card(`${text} reject`).getByRole("button", { name: "Reject", exact: true }).click();
    await card(`${text} reject`).getByLabel("Reason").fill("Not about the startup");
    await card(`${text} reject`).getByRole("button", { name: "Confirm rejection" }).click();
    await expect.poll(async () => (await db.comment.findUniqueOrThrow({ where: { id: rejected.id } })).status).toBe("REJECTED");
    await enter(page, "/admin/inbox?type=updates");
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("article").filter({ hasText: "A pending update waiting" }).getByRole("button", { name: "Approve and publish" }).click();
    await expect.poll(async () => (await db.startupUpdate.findUniqueOrThrow({ where: { id: update.id } })).status).toBe("APPROVED");
  } finally {
    const ids = [approved.id, rejected.id];
    await db.commentStaffEvent.deleteMany({ where: { commentId: { in: ids } } });
    await db.comment.deleteMany({ where: { id: { in: ids } } });
    await db.startupUpdate.delete({ where: { id: update.id } });
    await db.startup.update({ where: { id: startupId }, data: { updateCount: await db.startupUpdate.count({ where: { startupId, status: "APPROVED" } }) } });
  }
});

test("pending and rejected startup updates stay hidden in the rollback-compatible public reader", { tag: "@startup" }, async ({ page }) => {
  const pendingTitle = `Private pending update ${randomUUID()}`;
  const rejectedTitle = `Private rejected update ${randomUUID()}`;
  const records = await Promise.all([
    db.startupUpdate.create({ data: { startupId, title: pendingTitle, body: "Pending content must not appear publicly.", status: "PENDING" } }),
    db.startupUpdate.create({ data: { startupId, title: rejectedTitle, body: "Rejected content must not appear publicly.", status: "REJECTED" } }),
  ]);
  try {
    await enter(page, `/startups/${slug}`);
    await expect(page.getByRole("heading", { name: "Founder Updates", exact: true })).toBeVisible();
    await expect(page.getByText(pendingTitle, { exact: true })).toHaveCount(0);
    await expect(page.getByText(rejectedTitle, { exact: true })).toHaveCount(0);
    await enter(page, "/discover");
    await expect(page.getByText(pendingTitle, { exact: true })).toHaveCount(0);
    await expect(page.getByText(rejectedTitle, { exact: true })).toHaveCount(0);
  } finally { await db.startupUpdate.deleteMany({ where: { id: { in: records.map(row => row.id) } } }); }
});

test("password reset uses a delivered token and mobile forms fit the viewport", { tag: "@startup" }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enter(page, "/forgot-password"); await page.getByLabel("Email address", { exact: true }).fill(email);
  await page.getByRole("button", { name: /Send reset link/i }).click();
  await enter(page, await emailLink(email, /reset-password/));
  await page.getByLabel("New password", { exact: true }).fill("ChangedTesting123!");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
  await login(page, email, "ChangedTesting123!"); await enter(page, `/startup/${startupId}/edit`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: "test-results/startup-edit-mobile.png", fullPage: true });
});

test("public founder search and bidirectional voting share accurate signals across pages", { tag: "@startup" }, async ({ page }) => {
  await enter(page, "/search?q=test%20founder");
  await expect(page.getByRole("heading", { name: startupName, exact: true })).toBeVisible();
  const startupResult = page.getByRole("link").filter({ has: page.getByRole("heading", { name: startupName, exact: true }) });
  await expect(startupResult.getByText("Founders: Test Founder", { exact: true })).toBeVisible();
  await enter(page, "/search?q=office%20workers");
  await expect(page.getByRole("heading", { name: startupName, exact: true })).toBeVisible();
  await enter(page, `/discover?q=${encodeURIComponent("test founder")}`);
  await expect(page.getByRole("heading", { name: startupName, exact: true })).toBeVisible();
  await enter(page, `/startups/${slug}`);
  await expect(page.getByRole("heading", { name: "Founder Updates", exact: true })).toBeVisible();
  await expect(page.getByText("No updates yet. The founder hasn’t published a progress update.", { exact: true })).toBeVisible();
  const up = () => page.getByRole("button", { name: /^(Remove upvote|Upvote)( for|,)/ });
  const down = () => page.getByRole("button", { name: /^(Remove downvote|Downvote)( for|,)/ });
  await down().click();
  await expect(down()).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).signalCount).toBe(-1);
  await up().click();
  await expect(up()).toHaveAttribute("aria-pressed", "true");
  await expect(down()).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).signalCount).toBe(1);
  await up().click();
  await expect(up()).toHaveAttribute("aria-pressed", "false");
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).signalCount).toBe(0);
  await down().click(); await expect(down()).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).signalCount).toBe(-1);
  await enter(page, "/leaderboard");
  const row = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: startupName, exact: true }) });
  await expect(row.getByRole("status")).toContainText("-1 signal");
  await expect(row.getByRole("button", { name: /Remove downvote/ })).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await row.screenshot({ path: "test-results/net-signals-mobile.png" });
  await row.getByRole("button", { name: /Remove downvote/ }).click();
  await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: startupId } })).signalCount).toBe(0);
  await enter(page, `/search?q=${encodeURIComponent(email)}`);
  await expect(page.getByRole("heading", { name: startupName, exact: true })).toHaveCount(0);
});

test("leaderboard and featured rows combine activity without leaking private or pending content", { tag: "@startup" }, async ({ page }) => {
  const owner = await db.user.findUniqueOrThrow({ where: { email } });
  const token = randomUUID();
  const name = `Activity Test ${token.slice(0, 8)}`;
  const fixture = await db.startup.create({ data: { name, slug: `activity-${token}`, tagline: "A disposable community activity fixture", description: "For scoring tests only", websiteUrl: "https://example.test", founderName: owner.name, founderId: owner.id, categoryId, status: "LIVE" } });
  const when = new Date("2026-01-01T12:00:00Z");
  const commenter = `private-${token}@example.test`;
  try {
    await db.featuredStartup.create({ data: { startupId: fixture.id } });
    await db.startupUpdate.createMany({ data: [1, 2].map(i => ({ startupId: fixture.id, title: `Progress ${i}`, body: "Same-day progress should only count once.", createdAt: when })) });
    await db.founderJournalEntry.createMany({ data: [
      { startupId: fixture.id, authorId: owner.id, title: "Public progress", body: "Approved progress", visibility: "PUBLIC", publishedAt: when, approvedAt: when },
      { startupId: fixture.id, authorId: owner.id, title: "PRIVATE-SIGNAL-FIXTURE", body: "Private progress must never count", visibility: "PRIVATE", publishedAt: new Date("2026-01-02"), approvedAt: when },
    ] });
    await db.comment.createMany({ data: [
      { startupId: fixture.id, authorName: "Community fixture", authorEmail: commenter, body: "Approved feedback", status: "APPROVED", reply: "Founder reply", repliedAt: when, createdAt: when },
      { startupId: fixture.id, authorName: "Community fixture", authorEmail: commenter.toUpperCase(), body: "Repeat feedback", status: "APPROVED", reply: "Another reply", repliedAt: when, createdAt: when },
      { startupId: fixture.id, authorName: "Pending fixture", authorEmail: `pending-${token}@example.test`, body: "PENDING-SIGNAL-FIXTURE", status: "PENDING", createdAt: when },
    ] });
    const row = () => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await enter(page, "/leaderboard");
    await expect(row().getByRole("status")).toContainText("7 signals");
    await row().getByText("Signal breakdown", { exact: false }).click();
    await expect(row().getByText("Founder publishing days: 1 · 2 points", { exact: true })).toBeVisible();
    await expect(row().getByText("Community participants: 1 · 2 points", { exact: true })).toBeVisible();
    await expect(row().getByText("Participants with founder replies: 1 · 3 points", { exact: true })).toBeVisible();
    const rank = await row().getByRole("link").innerText();
    expect(await page.content()).not.toContain(commenter);
    expect(await page.content()).not.toContain("PRIVATE-SIGNAL-FIXTURE");
    expect(await page.content()).not.toContain("PENDING-SIGNAL-FIXTURE");
    await enter(page, "/");
    await expect(row().getByRole("status")).toContainText("7 signals");
    expect(await row().getByRole("link").innerText()).toContain(rank.split("\n")[0]);
    await row().getByRole("button", { name: /^Upvote/ }).click();
    await expect.poll(async () => (await db.startup.findUniqueOrThrow({ where: { id: fixture.id } })).signalCount).toBe(1);
    await expect(row().getByRole("status")).toContainText("8 signals");
    await enter(page, "/leaderboard");
    await expect(row().getByRole("status")).toContainText("8 signals");
    await page.setViewportSize({ width: 320, height: 740 });
    await row().getByText("Signal breakdown", { exact: false }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await row().screenshot({ path: "test-results/activity-signals-mobile.png" });
  } finally {
    await db.founderJournalEntry.deleteMany({ where: { startupId: fixture.id } });
    await db.startup.delete({ where: { id: fixture.id } });
  }
});

test("concurrent vote switches and reconciliation preserve one vote and correct counters", { tag: "@startup" }, async () => {
  const { recordVote, recountVotes } = await import("../lib/vote-store");
  const fixture = await db.startup.create({ data: { name: "Concurrent vote fixture", slug: `concurrent-${randomUUID()}`, tagline: "Isolated voting fixture", description: "For concurrency testing only", websiteUrl: "https://example.test", founderName: "Test Founder", founderId: (await db.user.findUniqueOrThrow({ where: { email } })).id, categoryId, status: "LIVE" } });
  const identity = { cookieId: randomUUID(), fingerprintHash: randomUUID() };
  await recordVote(fixture.id, 1, identity);
  await Promise.all([recordVote(fixture.id, -1, identity), recordVote(fixture.id, 1, identity), recountVotes()]);
  const counts = { up: await db.upvote.count({ where: { startupId: fixture.id } }), down: await db.downvote.count({ where: { startupId: fixture.id } }) };
  expect(counts.up + counts.down).toBeLessThanOrEqual(1);
  const startup = await db.startup.findUniqueOrThrow({ where: { id: fixture.id } });
  expect(startup.upvoteCount).toBe(counts.up); expect(startup.downvoteCount).toBe(counts.down); expect(startup.signalCount).toBe(counts.up - counts.down);
  await db.startup.update({ where: { id: fixture.id }, data: { status: "SUSPENDED" } });
  expect(await recordVote(fixture.id, -1, identity)).toMatchObject({ success: false });
});

test("homepage opens directly and navigation remains usable without entry overlays", { tag: "@public" }, async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Back the next thing. Before it launches." })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Explore the Anshkosh pilot." })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Site status" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Search the site", exact: true })).toBeVisible();
  await reveal(page);
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  // A 1280px laptop with a browser sidebar and 125% zoom leaves about 980px.
  await page.setViewportSize({ width: 980, height: 720 });
  await expect(navigation).toBeVisible();
  await navigation.getByRole("button", { name: "Discover", exact: true }).click();
  await navigation.getByRole("link", { name: "All startups", exact: true }).click();
  await expect(page).toHaveURL(/\/discover$/);
  await expect(page.getByRole("dialog", { name: "Explore the Anshkosh pilot." })).toHaveCount(0);
  await expect(page.getByRole("complementary", { name: "Site status" })).toHaveCount(0);
  expect(await page.evaluate(() => !document.getElementById("site-content")?.inert && document.body.style.overflow !== "hidden")).toBe(true);
});

test("journal titles and bylines remain readable with and without a cover at narrow widths", { tag: "@public" }, async ({ page }) => {
  const post = await db.journalPost.create({ data: {
    title: "Why a student community closed with money still in the bank and what founders can learn from its decisions",
    slug: `journal-header-${randomUUID()}`, authorName: "Journal Layout Reviewer",
    coverImageUrl: "/logo.png", contentHtml: "<p>A published layout fixture.</p>",
    status: "PUBLISHED", publishedAt: new Date(), tags: [], metaKeywords: [], isFeatured: true,
  } });
  try {
    for (const coverImageUrl of ["/logo.png", null]) {
      await db.journalPost.update({ where: { id: post.id }, data: { coverImageUrl } });
      for (const width of [375, 768, 1280]) {
        await page.setViewportSize({ width, height: 900 });
        await enter(page, `/journal/${post.slug}`);
        const title = page.getByRole("heading", { level: 1, name: post.title });
        await expect(title).toBeVisible();
        // Check rendered colors against the nearest painted background, not Tailwind class names.
        for (const text of [title, page.locator("article").getByText(post.authorName, { exact: true }).first()]) {
          const contrast = await text.evaluate(element => {
            const canvas = document.createElement("canvas");
            canvas.width = canvas.height = 1;
            const context = canvas.getContext("2d")!;
            const rgb = (color: string) => {
              context.clearRect(0, 0, 1, 1);
              context.fillStyle = color;
              context.fillRect(0, 0, 1, 1);
              return Array.from(context.getImageData(0, 0, 1, 1).data);
            };
            const luminance = (color: number[]) => color.slice(0, 3).map(value => {
              const channel = value / 255;
              return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
            }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
            let parent: Element | null = element;
            let background = [255, 255, 255];
            while (parent) {
              const color = rgb(getComputedStyle(parent).backgroundColor);
              if (color[3] > 0) { background = color; break; }
              parent = parent.parentElement;
            }
            const foreground = luminance(rgb(getComputedStyle(element).color));
            const backdrop = luminance(background);
            return (Math.max(foreground, backdrop) + 0.05) / (Math.min(foreground, backdrop) + 0.05);
          });
          expect(contrast).toBeGreaterThanOrEqual(4.5);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      }
    }
  } finally {
    await db.journalPost.delete({ where: { id: post.id } });
  }
});

test("public Journal dates use India's calendar while structured dates preserve UTC", { tag: "@public" }, async ({ page }) => {
  // A future fixture wins the featured hero without changing other records.
  const publishedAt = new Date("2030-11-19T18:30:00.000Z");
  const updatedAt = new Date("2030-11-20T18:30:00.000Z");
  const post = await db.journalPost.create({ data: {
    title: "Journal India-time fixture", slug: `journal-dates-${randomUUID()}`,
    authorName: "Journal Date Reviewer", contentHtml: "<p>A synthetic date fixture.</p>",
    status: "PUBLISHED", publishedAt, updatedAt, isFeatured: true, tags: [], metaKeywords: [],
  } });
  try {
    await enter(page, `/journal/${post.slug}`);
    const header = page.locator("article header");
    await expect(header.getByText("20 November 2030", { exact: true })).toBeVisible();
    await expect(header.getByText("Updated 21 November 2030", { exact: true })).toBeVisible();
    const structured = (await page.locator('script[type="application/ld+json"]').allTextContents())
      .map(text => JSON.parse(text)).find(value => value["@type"] === "Article");
    expect(structured).toMatchObject({ datePublished: publishedAt.toISOString(), dateModified: updatedAt.toISOString() });
    await enter(page, "/journal");
    const links = page.locator(`a[href="/journal/${post.slug}"]`);
    await expect(links.filter({ hasText: "✦ Featured" }).getByText("20 November 2030", { exact: true })).toBeVisible();
    await expect(links.filter({ hasText: "Updated 21 November 2030" })).toBeVisible();
    await enter(page, `/search?q=${encodeURIComponent(post.title)}`);
    await expect(page.locator(`a[href="/journal/${post.slug}"]`).getByText("Updated 21 November 2030", { exact: true })).toBeVisible();
    expect(await db.journalPost.findUnique({ where: { id: post.id }, select: { publishedAt: true, updatedAt: true } }))
      .toEqual({ publishedAt, updatedAt });
  } finally {
    await db.journalPost.delete({ where: { id: post.id } });
  }
});

test("an unhydrated login submits credentials in a POST body", { tag: "@public" }, async ({ browser }) => {
  const context = await isolatedContext(browser, { javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3100/login");
    await page.getByLabel("Email address", { exact: true }).fill("native-form@example.test");
    await page.locator('input[name="password"]').fill("SyntheticNativeForm123!");
    const submission = page.waitForRequest(request => request.isNavigationRequest() && request.method() === "POST" && new URL(request.url()).pathname === "/login");
    await page.getByRole("button", { name: "Sign In", exact: true }).click();
    const request = await submission;
    expect(new URL(request.url()).search).toBe("");
    expect(request.postData()).toContain("password=");
    expect(page.url()).not.toContain("SyntheticNativeForm123");
  } finally { await context.close(); }
});

test("signed-in comments prefill identity and remain privately visible while pending", { tag: "@startup" }, async ({ page, browser }) => {
  await login(page, adminEmail, password, true);
  await page.goto("/");
    await expect(page.getByRole("dialog", { name: "Explore the Anshkosh pilot." })).toHaveCount(0);
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Account menu for Test Reviewer", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Dashboard", exact: true })).toHaveAttribute("href", "/dashboard");
  await page.getByRole("menuitem", { name: "Dashboard", exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard/);
  const body = `Private pending receipt ${randomUUID()}`;
  try {
    await enter(page, `/startups/${slug}`);
    await expect(page.locator("#comment-name")).toHaveValue("Test Reviewer");
    await expect(page.locator("#comment-email")).toHaveValue(adminEmail);
    await page.locator("#comment-body").fill(body);
    await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
    await expect(page.getByRole("button", { name: "Post Comment", exact: true })).toBeEnabled();
    await page.getByRole("button", { name: "Post Comment", exact: true }).click();
    await expect(page.getByRole("region", { name: "Your pending comments" }).getByText(body, { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("region", { name: "Your pending comments" }).getByText(body, { exact: true })).toBeVisible();
    const stranger = await isolatedContext(browser);
    try {
      const other = await stranger.newPage(); await enter(other, `/startups/${slug}`);
      await expect(other.getByText(body, { exact: true })).toHaveCount(0);
    } finally { await stranger.close(); }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(page.getByRole("link", { name: "Contact Anshkosh", exact: true })).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  } finally { await db.comment.deleteMany({ where: { startupId, body, status: "PENDING" } }); }
});

test("founder lesson submission, update feedback and direct sign-out work together", { tag: "@startup" }, async ({ page }) => {
  await login(page, email, "ChangedTesting123!");
  const title = `Journal regression ${randomUUID()}`;
  const updateTitle = `Update regression ${randomUUID()}`;
  try {
    await enter(page, "/dashboard/journal");
    await page.getByLabel("Entry style").selectOption("LESSON");
    await page.locator("#entry-title").fill(title);
    await page.getByRole("textbox", { name: "Your entry", exact: true }).fill("A synthetic lesson from our isolated pilot. ".repeat(15));
    await page.getByRole("radio", { name: /Public/ }).check();
    await page.getByRole("combobox").nth(1).selectOption(startupId);
    await page.getByRole("button", { name: "Submit for review", exact: true }).click();
    await expect(page.getByRole("status"), (await page.getByRole("alert").allTextContents()).join("; ")).toContainText("Submitted for review");
    await expect.poll(async () => db.founderJournalRevision.count({ where: { entry: { title, startupId }, status: "PENDING_REVIEW" } })).toBe(1);
    await page.reload();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await enter(page, `/startup/${startupId}/updates`);
    await page.getByRole("button", { name: "Post a New Update", exact: true }).click();
    await page.locator('input[type="text"]').fill(updateTitle);
    await page.locator("textarea").fill("A synthetic progress update for an isolated fixture.");
    await page.getByRole("button", { name: "Submit update", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Update submitted for review");
    await expect.poll(async () => db.startupUpdate.count({ where: { startupId, title: updateTitle, status: "PENDING" } })).toBe(1);
    const other = await isolatedContext(page.context().browser()!);
    try {
      const publicPage = await other.newPage(); await enter(publicPage, `/startups/${slug}`);
      await expect(publicPage.getByText(updateTitle, { exact: true })).toHaveCount(0);
    } finally { await other.close(); }
    const signedOut = page.waitForResponse(response => response.request().method() === "POST"
      && new URL(response.url()).pathname === "/api/auth/sign-out");
    await enter(page, "/logout");
    await page.getByRole("button", { name: "Log out" }).click();
    expect((await signedOut).ok()).toBe(true);
    await expect(page).toHaveURL(/\/login$/, { timeout: 30000 });
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
  } finally {
    await db.founderJournalRevision.deleteMany({ where: { entry: { startupId, title } } });
    await db.founderJournalEntry.deleteMany({ where: { startupId, title } });
    await db.startupUpdate.deleteMany({ where: { startupId, title: updateTitle } });
    await db.startup.update({ where: { id: startupId }, data: { updateCount: await db.startupUpdate.count({ where: { startupId } }) } });
  }
});


test("verification recovery needs the correct password and preserves the founder destination", { tag: "@accounts" }, async ({ browser }) => {
  const context = await isolatedContext(browser, { baseURL: "http://127.0.0.1:3100" });
  const other = await isolatedContext(browser, { baseURL: "http://127.0.0.1:3100" });
  const redis = new Redis({ host: "127.0.0.1", port: Number(process.env.REDIS_PORT || 6379), db: 1, maxRetriesPerRequest: 1 });
  const queue = new Queue("email", { connection: redis });
  const page = await context.newPage();
  const accountEmail = `verification-${randomUUID()}@example.test`;
  const origin = "http://127.0.0.1:3100";
  try {
    await enter(page, "/register?next=%2Fstartup%2Fnew");
    await expect(page.getByRole("link", { name: "Resend verification email" })).toHaveCount(0);
    await expect(page.getByRole("checkbox", { name: "Enable founder mode" })).toBeChecked();
    await page.getByLabel("Full Name", { exact: true }).fill("Verification Founder");
    await page.getByLabel("Email address", { exact: true }).fill(accountEmail);
    await page.locator("#register-password").fill(password);
    await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
  await page.locator("#terms").check();
    await page.getByRole("button", { name: "Create Account", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    const initialLink = new URL(await emailLink(accountEmail, /verify-email/));
    expect(initialLink.searchParams.get("callbackURL")).toBe("/login?next=%2Fstartup%2Fnew&verified=1");

    const anonymous = await other.request.post("/api/auth/send-verification-email", {
      headers: { origin }, data: { email: accountEmail },
    });
    expect(anonymous.status()).toBe(401);
    expect((await other.request.get("/resend-verification")).status()).toBe(404);
    const expiredLink = new URL(initialLink);
    expiredLink.searchParams.set("token", await createEmailVerificationToken(process.env.BETTER_AUTH_SECRET!, accountEmail, undefined, -60));
    await enter(page, expiredLink.href);
    await expect(page.getByRole("status").filter({ hasText: "This verification link is expired or invalid." })).toBeVisible();
    await expect(page.getByRole("link", { name: "Resend verification email" })).toHaveCount(0);
    await page.getByLabel("Email address", { exact: true }).fill(accountEmail);
    await page.locator("#login-password").fill("IncorrectPassword123!");
    const submit = () => page.getByRole("button", { name: "Sign In", exact: true }).click();
    await submit();
    await expect(page.getByRole("alert").filter({ hasText: "Invalid email or password" })).toBeVisible();

    const user = await db.user.findUniqueOrThrow({ where: { email: accountEmail } });
    const cooldownId = `verification-resend-${user.id}`;
    expect(await queue.getDeduplicationJobId(cooldownId)).toBeNull();
    const requestResend = () => other.request.post("/api/auth/sign-in/email?next=%2Fstartup%2Fnew", {
      headers: { origin }, data: { email: accountEmail, password },
    });
    await page.locator("#login-password").fill(password);
    const [, concurrent] = await Promise.all([submit(), requestResend()]);
    expect(concurrent.status()).toBe(403);
    await expect(page.getByRole("alert").filter({ hasText: "Check your inbox and spam folder" })).toBeVisible();

    const jobId = await queue.getDeduplicationJobId(cooldownId);
    expect(jobId).toBeTruthy();
    const resendJob = await queue.getJob(jobId!);
    await expect.poll(() => resendJob?.getState()).toBe("completed");
    expect((await requestResend()).status()).toBe(403);
    const jobs = await queue.getJobs(["waiting", "active", "completed", "delayed", "failed"]);
    expect(jobs.filter(job => job.name === "email-verification" && job.data.to === accountEmail)).toHaveLength(2);

    const cooldownKey = queue.toKey(`de:${cooldownId}`);
    const remainingMs = await redis.pttl(cooldownKey);
    expect(remainingMs).toBeGreaterThan(0);
    expect(remainingMs).toBeLessThanOrEqual(60_000);
    await redis.pexpire(cooldownKey, 1);
    await expect.poll(() => queue.getDeduplicationJobId(cooldownId)).toBeNull();
    expect((await requestResend()).status()).toBe(403);
    const nextJobId = await queue.getDeduplicationJobId(cooldownId);
    expect(nextJobId).toBeTruthy();
    expect(nextJobId).not.toBe(jobId);
    const nextJob = await queue.getJob(nextJobId!);
    await expect.poll(() => nextJob?.getState()).toBe("completed");

    await enter(page, nextJob!.data.data.url);
    await expect(page.getByRole("status").filter({ hasText: "Email verified. Sign in to continue." })).toBeVisible();
    expect(await (await context.request.get("/api/auth/get-session")).json()).toBeNull();
    await page.getByLabel("Email address", { exact: true }).fill(accountEmail);
    await page.locator("#login-password").fill(password);
    await submit();
    await expect(page).toHaveURL(/\/startup\/new$/, { timeout: 30000 });
    await expect(page.getByRole("heading", { name: "Step 1: Basic Info" })).toBeVisible();
  } finally {
    await queue.close();
    redis.disconnect();
    await context.close();
    await other.close();
  }
});

test("member registration and profile settings work across modes without losing founder data", { tag: "@accounts" }, async ({ page }) => {
  const memberEmail = `member-${randomUUID()}@example.test`;
  await enter(page, "/register");
  await expect(page.getByRole("checkbox", { name: "Enable founder mode" })).not.toBeChecked();
  await page.getByLabel("Full Name", { exact: true }).fill("Community Member");
  await page.locator('input[type="email"]').fill(memberEmail);
  await page.locator('input[name="password"]').fill(password);
  await page.getByRole("checkbox", { name: "I confirm I am 18 or older." }).check();
  await page.locator("#terms").check();
  await page.getByRole("button", { name: "Create Account", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await enter(page, await emailLink(memberEmail, /verify-email/));
  await login(page, memberEmail);
  await expect(page.getByRole("link", { name: "Explore startups", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Submit a new startup" })).toHaveCount(0);
  await enter(page, "/settings");
  await page.getByLabel("Full name", { exact: true }).fill("Updated Community Member");
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Profile saved." })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Full name", { exact: true })).toHaveValue("Updated Community Member");
  await enter(page, "/dashboard");
  await page.getByRole("switch", { name: /Founder mode/ }).click();
  await expect(page.getByRole("link", { name: "Submit a new startup", exact: true })).toBeVisible();
  const member = await db.user.findUniqueOrThrow({ where: { email: memberEmail } });
  const modeStartup = await db.startup.create({ data: { name: `Mode test ${randomUUID()}`, slug: `mode-${randomUUID()}`, tagline: "A preserved account preference fixture", description: "This fixture verifies that founder mode never deletes saved work.", websiteUrl: "https://example.test", founderName: member.name, founderId: member.id, categoryId, status: "DRAFT" } });
  const before = await db.startup.findUniqueOrThrow({ where: { id: modeStartup.id } });
  await enter(page, "/dashboard");
  await page.getByRole("switch", { name: /Founder mode/ }).click();
  await expect(page.getByRole("link", { name: "Explore startups", exact: true })).toBeVisible();
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.screenshot({ path: ".impeccable/review/desktop.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.screenshot({ path: ".impeccable/review/mobile.png", fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await enter(page, "/dashboard");
  await expect(page.getByRole("link", { name: "Explore startups", exact: true })).toBeVisible();
  const after = await db.startup.findUniqueOrThrow({ where: { id: modeStartup.id } });
  expect(after).toEqual(before);
  await enter(page, "/dashboard");
  await page.getByRole("switch", { name: /Founder mode/ }).click();
  await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: member.id } })).founderMode).toBe(true);
  await enter(page, "/dashboard");
  await expect(page.getByRole("heading", { name: modeStartup.name, exact: true })).toBeVisible();
});

test("founder mode hides every owned startup publicly and restores approved visibility without losing data", { tag: "@accounts" }, async ({ page, browser }) => {
  test.setTimeout(300000);
  const visibilityEmail = `visibility-${randomUUID()}@example.test`;
  const signup = await page.request.post("/api/auth/sign-up/email", {
    headers: { origin: "http://127.0.0.1:3100" },
    data: { name: "Visibility Founder", email: visibilityEmail, password, founderMode: true, adultConfirmed: true },
  });
  expect(signup.ok()).toBe(true);
  const owner = await db.user.update({ where: { email: visibilityEmail }, data: { emailVerified: true } });
  const fixtures = await Promise.all(["LIVE", "LIVE", "DRAFT", "SUSPENDED"].map((status, index) => db.startup.create({ data: {
    name: `Visibility fixture ${index} ${randomUUID()}`, slug: `visibility-${randomUUID()}`,
    tagline: "Visibility changes preserve all saved startup data", description: "An isolated fixture for founder mode public visibility.",
    websiteUrl: "https://example.test", founderName: owner.name, founderId: owner.id, categoryId,
    status: status as "LIVE" | "DRAFT" | "SUSPENDED",
  } })));
  const [live] = fixtures;
  const teamName = `Visibility team ${randomUUID()}`;
  await db.startupFounder.create({ data: { startupId: live.id, name: teamName } });
  const reviewer = await db.user.findUniqueOrThrow({ where: { email: adminEmail } });
  const control = await db.startup.create({ data: { name: "Visible control startup", slug: `control-${randomUUID()}`, tagline: "A different owner remains visible", description: "An isolated public visibility control.", websiteUrl: "https://example.test", founderName: reviewer.name, founderId: reviewer.id, categoryId, status: "LIVE" } });
  // A historical address can be reused by a current startup. Hiding the
  // current startup must not resurrect this redirect to a different owner.
  await db.slugRedirect.create({ data: { oldSlug: live.slug, startupId: control.id } });
  await db.featuredStartup.create({ data: { startupId: live.id, sortOrder: -100 } });
  const entry = await db.founderJournalEntry.create({ data: {
    authorId: owner.id, startupId: live.id, title: `Visibility story ${randomUUID()}`, body: "A preserved approved story.",
    visibility: "PUBLIC", approvedAt: new Date(), publishedAt: new Date(),
  } });
  const oldSlug = `old-${live.slug}`;
  await db.slugRedirect.create({ data: { oldSlug, startupId: live.id } });
  const visitor = await isolatedContext(browser);
  try {
    const direct = (slug: string) => `/startups/${slug}`;
    const storyPath = founderEntryPath(entry);
    const publicPages = ["/", "/discover", "/leaderboard", "/category/foodtech", `/search?q=${encodeURIComponent(live.name)}`];
    // Warm and assert visible pages before changing mode, so cached public reads
    // and redirects are exercised as well as new requests.
    for (const fixture of fixtures.slice(0, 2)) {
      expect((await visitor.request.get(direct(fixture.slug))).status()).toBe(200);
    }
    expect((await visitor.request.get(storyPath)).status()).toBe(200);
    const publicTeam = await visitor.request.get(`/api/startups/${live.id}/founders`);
    expect(publicTeam.headers()["cache-control"]).toContain("no-store");
    expect((await publicTeam.json()).data).toEqual([expect.objectContaining({ name: teamName })]);
    expect((await visitor.request.get(direct(oldSlug))).url()).toContain(direct(live.slug));
    expect(await (await visitor.request.get("/discover")).text()).toContain(`href="${direct(live.slug)}"`);
    expect(await (await visitor.request.get("/sitemap.xml")).text()).toContain(storyPath);
    // This is the first category request on the on-demand CI development server.
    // Give cold compilation its own budget, then require a successful warm-up.
    for (const route of publicPages) expect((await visitor.request.get(route, { timeout: 60000 })).status()).toBe(200);
    await login(page, visibilityEmail);
    await enter(page, "/dashboard");
    await page.getByRole("switch", { name: /Founder mode/ }).click();
    await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: owner.id } })).founderMode).toBe(false);
    await expect(page.getByRole("link", { name: "Explore startups", exact: true })).toBeVisible();

    for (const fixture of fixtures) {
      expect((await visitor.request.get(direct(fixture.slug))).status()).toBe(404);
      expect((await visitor.request.get(`/api/og/${fixture.slug}`)).status()).toBe(404);
    }
    expect((await visitor.request.get(direct(oldSlug))).status()).toBe(404);
    expect((await visitor.request.get(storyPath)).status()).toBe(404);
    expect((await (await visitor.request.get(`/api/startups/${live.id}/founders`)).json()).data).toEqual([]);
    expect((await (await page.request.get(`/api/startups/${live.id}/founders`)).json()).data).toEqual([expect.objectContaining({ name: teamName })]);
    expect((await visitor.request.get(direct(control.slug))).status()).toBe(200);
    // The storage action must reject a mutation from a previously open page too.
    const { recordVote } = await import("../lib/vote-store");
    expect(await recordVote(live.id, 1, { cookieId: randomUUID(), fingerprintHash: randomUUID() })).toMatchObject({ success: false });
    expect(await db.upvote.count({ where: { startupId: live.id } })).toBe(0);
    for (const route of [...publicPages, "/sitemap.xml"]) {
      const html = await (await visitor.request.get(route)).text();
      for (const fixture of fixtures) expect(html).not.toContain(`href="${direct(fixture.slug)}"`);
      if (route === "/sitemap.xml") {
        expect(html).not.toContain(live.slug);
        expect(html).not.toContain(storyPath);
      }
    }
    // Public URLs stay hidden even when their owner is the visitor.
    expect((await page.request.get(direct(live.slug))).status()).toBe(404);
    const after = await Promise.all(fixtures.map(fixture => db.startup.findUniqueOrThrow({ where: { id: fixture.id } })));
    expect(after).toEqual(fixtures);
    expect(await db.founderJournalEntry.findUniqueOrThrow({ where: { id: entry.id } })).toEqual(entry);

    await page.getByRole("switch", { name: /Founder mode/ }).click();
    await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: owner.id } })).founderMode).toBe(true);
    for (const fixture of fixtures.slice(0, 2)) expect((await visitor.request.get(direct(fixture.slug))).status()).toBe(200);
    for (const fixture of fixtures.slice(2)) expect((await visitor.request.get(direct(fixture.slug))).status()).toBe(404);
    expect((await visitor.request.get(storyPath)).status()).toBe(200);
    expect((await visitor.request.get(direct(oldSlug))).url()).toContain(direct(live.slug));
    expect(await (await visitor.request.get("/discover")).text()).toContain(`href="${direct(live.slug)}"`);
    expect(await (await visitor.request.get("/sitemap.xml")).text()).toContain(storyPath);
  } finally {
    await visitor.close();
    await db.founderJournalEntry.deleteMany({ where: { authorId: owner.id } });
    await db.slugRedirect.deleteMany({ where: { startupId: { in: [live.id, control.id] } } });
    await db.featuredStartup.deleteMany({ where: { startupId: live.id } });
    await db.startup.deleteMany({ where: { founderId: owner.id } });
    await db.startup.delete({ where: { id: control.id } });
    await db.$transaction(async tx => {
      await tx.referralSignup.deleteMany({ where: { OR: [{ userId: owner.id }, { invite: { userId: owner.id } }] } });
      await tx.referralInvite.deleteMany({ where: { userId: owner.id } });
      await tx.signupSource.deleteMany({ where: { userId: owner.id } });
      await tx.user.delete({ where: { id: owner.id } });
    });
  }
});

test("expanded profile, optional emails and verified sign-in changes persist", { tag: "@accounts" }, async ({ page, browser }) => {
  test.setTimeout(300000);
  const originalEmail = `profile-${randomUUID()}@example.test`;
  const changedEmail = `changed-${randomUUID()}@example.test`;
  const changedPassword = "NewProfilePassword123!";
  const signup = await page.request.post("/api/auth/sign-up/email", { headers: { origin: "http://127.0.0.1:3100" }, data: { name: "Profile Member", email: originalEmail, password, adultConfirmed: true } });
  expect(signup.ok()).toBe(true);
  const member = await db.user.update({ where: { email: originalEmail }, data: { emailVerified: true } });
  await login(page, originalEmail);
  await enter(page, "/settings");
  await expect(page.getByRole("switch", { name: /Founder mode/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Change password", exact: true })).toHaveAttribute("href", "#change-password");
  await page.getByLabel("Date of birth", { exact: false }).fill("29/02/1996");
  await uploadPhoto(page, "Upload profile photo");
  await page.getByLabel("Bio", { exact: true }).fill("A member interested in useful early-stage products.");
  await page.getByLabel("Location", { exact: true }).fill("Hyderabad");
  await page.getByLabel("Website", { exact: true }).fill("https://example.test/member");
  await page.getByRole("checkbox", { name: /Startup review updates/ }).uncheck();
  await page.getByRole("checkbox", { name: /Vote milestones/ }).uncheck();
  await page.getByRole("button", { name: "Save profile", exact: true }).click();
  // Cold compilation plus the owned-photo check can exceed the five-second
  // assertion default on CI. Still require the real confirmed save.
  await expect(page.getByText("Profile saved.", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/Saved at/)).toBeVisible();
  await page.reload();
  const saved = await db.user.findUniqueOrThrow({ where: { id: member.id } });
  expect(saved).toMatchObject({ bio: "A member interested in useful early-stage products.", location: "Hyderabad", websiteUrl: "https://example.test/member", dateOfBirth: "1996-02-29", notifyStartupReviews: false, notifyVoteMilestones: false });
  await expect(page.getByLabel("Date of birth", { exact: false })).toHaveValue("29/02/1996");
  expect(saved.image).toMatch(/^\/api\/uploads\/serve\/founders\//);
  await expect(page.getByLabel("Bio", { exact: true })).toHaveValue(saved.bio);
  await expect(page.getByRole("checkbox", { name: /Vote milestones/ })).not.toBeChecked();
  const { emailQueue } = await import("../lib/jobs/queues");
  const job = await emailQueue.add("preference-fixture", { template: "upvote_milestone", to: originalEmail, data: { startupName: "Preference fixture", milestone: 10, slug: "fixture" } });
  await expect.poll(() => job.getState()).toBe("completed");
  const captured = await (await fetch("http://127.0.0.1:3181/messages")).json();
  expect(captured.some((message: { to: { email: string }[]; subject: string }) => message.to.some(recipient => recipient.email === originalEmail) && message.subject.includes("Preference fixture"))).toBe(false);

  await page.getByLabel("New email address", { exact: true }).fill(changedEmail);
  await page.getByRole("button", { name: "Change email", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Check your current email" })).toBeVisible();
  expect((await db.user.findUniqueOrThrow({ where: { id: member.id } })).email).toBe(originalEmail);
  await enter(page, await emailLink(originalEmail, /verify-email/));
  expect((await db.user.findUniqueOrThrow({ where: { id: member.id } })).email).toBe(originalEmail);
  await enter(page, await emailLink(changedEmail, /verify-email/));
  await expect.poll(async () => (await db.user.findUniqueOrThrow({ where: { id: member.id } })).email).toBe(changedEmail);
  await expect(page.getByText(changedEmail, { exact: false }).first()).toBeVisible();

  const otherDevice = await isolatedContext(browser);
  try {
    const otherPage = await otherDevice.newPage();
    await login(otherPage, changedEmail);
    await page.getByLabel("Current password", { exact: true }).fill(password);
    await page.getByLabel("New password", { exact: true }).fill(changedPassword);
    await page.getByLabel("Confirm new password", { exact: true }).fill(changedPassword);
    await page.getByRole("button", { name: "Update password", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Password updated." })).toBeVisible();
    await otherPage.goto("/dashboard");
    await expect(otherPage).toHaveURL(/\/login\?next=%2Fdashboard$/);
    await login(otherPage, changedEmail, changedPassword);
    await page.getByRole("button", { name: "Sign out other sessions", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Other sessions signed out." })).toBeVisible();
    await otherPage.goto("/dashboard");
    await expect(otherPage).toHaveURL(/\/login\?next=%2Fdashboard$/);
    await page.reload();
    await expect(page.getByLabel("Bio", { exact: true })).toHaveValue(saved.bio);
    await expect(page.getByRole("button", { name: "Save profile", exact: true })).toBeEnabled();
    for (const width of [1366, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => window.scrollTo({ top: 0, left: 0, behavior: "instant" }));
      await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: `.impeccable/review/settings-${width}.png`, fullPage: true });
    }
  } finally { await otherDevice.close(); }
});

test("a second reviewer signs in and sees only reviewer controls", { tag: "@accounts" }, async ({ page, request }) => {
  const reviewerEmail = `second-reviewer-${randomUUID()}@example.test`;
  const response = await request.post("/api/auth/sign-up/email", {
    headers: { origin: "http://127.0.0.1:3100" },
    data: { name: "Second Reviewer", email: reviewerEmail, password, founderMode: false, adultConfirmed: true },
  });
  expect(response.ok()).toBe(true);
  await db.user.update({ where: { email: reviewerEmail }, data: { role: "reviewer", emailVerified: true } });
  await login(page, reviewerEmail);
  await enter(page, "/admin/dashboard");
  await expect(page.getByRole("heading", { name: "Dashboard Overview", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Settings", exact: true })).toHaveCount(0);
  await enter(page, "/admin/settings");
  await expect(page).toHaveURL(/\/admin\/dashboard/);
});

test("invite attribution counts a verified new account once", { tag: "@accounts" }, async ({ page, browser, request }) => {
  const inviter = `inviter-${randomUUID()}@example.test`;
  const invited = `invited-${randomUUID()}@example.test`;
  const origin = "http://127.0.0.1:3100";
  const created = await request.post("/api/auth/sign-up/email", { headers: { origin }, data: { name: "Inviter", email: inviter, password, founderMode: false, adultConfirmed: true } });
  expect(created.ok()).toBe(true);
  await db.user.update({ where: { email: inviter }, data: { emailVerified: true } });
  await login(page, inviter);
  await enter(page, "/dashboard/referrals");
  const link = await page.getByLabel("Your invite link").inputValue();
  const context = await browser.newContext({ baseURL: origin, extraHTTPHeaders: clientHeaders() });
  try {
    await context.addCookies([{ name: "anshkosh_analytics", value: "on", url: origin }]);
    await context.request.get(new URL(link).pathname + "?utm_source=browser-test");
    const signup = await context.request.post("/api/auth/sign-up/email", { headers: { origin }, data: { name: "Invited", email: invited, password, founderMode: false, adultConfirmed: true } });
    expect(signup.ok()).toBe(true);
    const user = await db.user.update({ where: { email: invited }, data: { emailVerified: true } });
    expect(await db.referralSignup.findUnique({ where: { userId: user.id } })).toBeTruthy();
    expect(await db.signupSource.findUnique({ where: { userId: user.id } })).toMatchObject({ source: "browser-test", referrerHost: null });
    await page.reload();
    await expect(page.getByText("Verified signups").locator("..")).toContainText("1");
  } finally { await context.close(); }
});

});

test.describe("Authenticated batch 3", () => {
const memberEmail = `batch3-founder-${randomUUID()}@example.test`;
test.beforeAll(async ({ request }) => {
  const response = await request.post("/api/auth/sign-up/email", {
    headers: { origin: "http://127.0.0.1:3100" },
    data: { name: "Test Founder", email: memberEmail, password, founderMode: true, adultConfirmed: true },
  });
  expect(response.ok()).toBe(true);
  await db.user.update({ where: { email: memberEmail }, data: { emailVerified: true } });
});

test("H1 authenticated journal editor fits mobile and saves formatting @batch3-auth", async ({ page }) => {
  await login(page, memberEmail);
  await page.setViewportSize({ width: 390, height: 844 });
  const title = `Editor fixture ${randomUUID()}`;
  try {
    await enter(page, "/dashboard/journal");
    await expect(page.getByRole("heading", { name: "Founder Journal" })).toBeVisible();
    const editor = page.getByRole("textbox", { name: "Your entry" });
    await expect(editor).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole("status", { name: "Loading editor" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const toolbar = page.locator(".ql-toolbar");
    const card = await page.locator("section[aria-labelledby=journal-editor]").boundingBox();
    const bounds = await toolbar.boundingBox();
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(card!.x + card!.width);
    expect(await toolbar.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    await page.locator("#entry-title").fill(title);
    await editor.fill("A private local formatting fixture.");
    await editor.press("ControlOrMeta+A");
    await toolbar.locator(".ql-bold").click();
    await page.getByRole("button", { name: "Save private entry" }).click();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible({ timeout: 30000 });
    const saved = await db.founderJournalEntry.findFirstOrThrow({ where: { title, visibility: "PRIVATE" } });
    expect(JSON.stringify(saved.contentJson)).toContain('"bold":true');
  } finally { await db.founderJournalEntry.deleteMany({ where: { title } }); }
});

test("H2 authenticated staff removal records the story and actor @batch3-auth", async ({ page }) => {
  await login(page, adminEmail, password, true);
  const actor = await db.user.findUniqueOrThrow({ where: { email: adminEmail } });
  const title = `Removal fixture ${randomUUID()}`;
  const entry = await db.founderJournalEntry.create({ data: {
    authorId: actor.id, title, body: "A disposable public story for local moderation.", visibility: "PUBLIC",
    approvedAt: new Date(), publishedAt: new Date(),
  } });
  try {
    await enter(page, "/admin/founder-journal");
    await page.getByRole("button", { name: `Delete ${title}`, exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Reason (at least three words)").fill("Duplicate local test story");
    await dialog.getByRole("button", { name: "Confirm delete" }).click();
    await expect.poll(async () => (await db.founderJournalEntry.findUniqueOrThrow({ where: { id: entry.id } })).visibility).toBe("PRIVATE");
    await expect.poll(async () => db.staffActivity.count({ where: { itemId: entry.id, actorId: actor.id, actorName: actor.name, actorRole: "admin", target: title, subjectKind: "story", detail: "Duplicate local test story" } })).toBe(1);
    await enter(page, `/admin/activity?q=${encodeURIComponent(title)}`);
    await expect(page.getByText("Removed story", { exact: false })).toBeVisible();
    await expect(page.getByText(`${title} (deleted)`, { exact: true })).toBeVisible();
  } finally {
    await db.contentRemoval.deleteMany({ where: { kind: "JOURNAL", targetId: entry.id } });
    await db.staffActivity.deleteMany({ where: { itemId: entry.id } });
    await db.founderJournalEntry.deleteMany({ where: { id: entry.id } });
  }
});

test("L2 authenticated account menu reaches dashboard and private journal @batch3-auth", async ({ page }) => {
  await login(page, memberEmail);
  await enter(page, "/");
  const menu = page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Account menu for Test Founder" });
  await menu.click();
  await expect(page.getByRole("menuitem", { name: "Dashboard", exact: true })).toHaveAttribute("href", "/dashboard");
  await page.getByRole("menuitem", { name: "Founder Journal", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Founder Journal" })).toBeVisible({ timeout: 30000 });
  const guest = await isolatedContext(page.context().browser()!);
  try {
    const other = await guest.newPage(); await enter(other, "/dashboard/journal");
    await expect(other).toHaveURL(/\/login/);
  } finally { await guest.close(); }
});

test("L3 authenticated logout requires confirmation and revokes session @batch3-auth", async ({ page }) => {
  await login(page, adminEmail, password, true);
  await expect(page.getByRole("link", { name: "Log out", exact: true })).toHaveAttribute("title", "Log out");
  await enter(page, "/");
  await page.getByRole("navigation", { name: "Primary navigation" }).getByRole("button", { name: "Account menu for Test Reviewer" }).click();
  await page.getByRole("menuitem", { name: "Logout", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sign out" })).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/dashboard$/);
  await enter(page, "/logout");
  const response = page.waitForResponse(r => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/auth/sign-out");
  await page.getByRole("button", { name: "Log out" }).click();
  expect((await response).ok()).toBe(true);
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard$/);
});

test("L4 authenticated spotlight renders a wrapping name @batch3-auth", async ({ page }) => {
  await login(page, memberEmail);
  const actor = await db.user.findUniqueOrThrow({ where: { email: memberEmail } });
  const name = "A Very Long Local Spotlight Startup Name For Wrapping";
  const startup = await db.startup.create({ data: {
    name, slug: `spotlight-${randomUUID()}`, tagline: "Local spotlight fixture", description: "A disposable local spotlight fixture.",
    websiteUrl: "https://example.test", founderName: actor.name, founderId: actor.id, categoryId,
    status: "LIVE", logoUrl: "/logo.png", wallOptIn: true,
  } });
  try {
    await db.featuredStartup.create({ data: { startupId: startup.id, featuredUntil: new Date(Date.now() + 86400000) } });
    await page.setViewportSize({ width: 390, height: 844 });
    await enter(page, "/startup-wall");
    const tile = page.getByRole("link", { name: `Visit ${name}` });
    await expect(tile).toBeVisible();
    await expect(tile.getByText("Spotlight · 24h")).toBeVisible();
    const style = await tile.getByText(name, { exact: true }).evaluate(el => {
      const css = getComputedStyle(el); return { whiteSpace: css.whiteSpace, clamp: css.webkitLineClamp };
    });
    expect(style).toEqual({ whiteSpace: "normal", clamp: "2" });
    const wrapped = await tile.getByText(name, { exact: true }).evaluate(el =>
      el.getBoundingClientRect().height > parseFloat(getComputedStyle(el).lineHeight) + 1);
    expect(wrapped).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally {
    await db.featuredStartup.deleteMany({ where: { startupId: startup.id } });
    await db.startup.deleteMany({ where: { id: startup.id } });
  }
});

test("L5 authenticated founder forms expose distinct category guidance @batch3-auth", async ({ page }) => {
  await login(page, memberEmail);
  const cats = await Promise.all(["EdTech", "Education & Training", "HealthTech", "Healthcare & Wellness"].map(name =>
    db.category.upsert({ where: { slug: `fixture-${name.toLowerCase().replace(/[^a-z]+/g, "-")}` }, update: {},
      create: { name, slug: `fixture-${name.toLowerCase().replace(/[^a-z]+/g, "-")}` } })));
  const actor = await db.user.findUniqueOrThrow({ where: { email: memberEmail } });
  const startup = await db.startup.create({ data: {
    name: "Category fixture", slug: `category-${randomUUID()}`, tagline: "Local category fixture", description: "A disposable local category fixture.",
    websiteUrl: "https://example.test", founderName: actor.name, founderId: actor.id, categoryId: cats[0].id, status: "DRAFT",
  } });
  try {
    for (const path of [`/startup/new?draft=${startup.id}`, `/startup/${startup.id}/edit`]) {
      await enter(page, path);
      await page.locator("summary").filter({ hasText: /EdTech|Select a category/ }).click();
      await expect(page.getByText("Learning software and apps, including digital learning platforms and educational technology.")).toBeVisible();
      await expect(page.getByText("Classes, coaching, tutoring and vocational training services.")).toBeVisible();
      await expect(page.getByText("Technology for healthcare, including digital health tools, clinical software and medical devices.")).toBeVisible();
      await expect(page.getByText("Healthcare and wellness services, including clinics, care delivery, fitness and wellbeing programmes.")).toBeVisible();
      await page.locator(`input[name="categoryId"][value="${cats[1].id}"]`).check();
      await expect(page.locator("summary").filter({ hasText: "Education & Training" })).toBeVisible();
    }
  } finally { await db.startup.deleteMany({ where: { id: startup.id } }); }
});

});
