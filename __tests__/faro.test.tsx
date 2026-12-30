import { act, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const m = vi.hoisted(() => ({ init: vi.fn(), instrumentations: vi.fn(() => []) }));
vi.mock("@grafana/faro-web-sdk", () => ({ initializeFaro: m.init, getWebInstrumentations: m.instrumentations }));
import { contentSecurityPolicy } from "@/lib/content-security-policy";
import { cleanReport, faroUrl } from "@/lib/faro";

async function render(node: ReactNode) {
  const root = createRoot(document.createElement("div"));
  await act(async () => { root.render(node); await new Promise(resolve => setTimeout(resolve, 20)); });
}

const COLLECTOR = "https://faro-collector-prod-ap-south-1.grafana.net/collect/example";
beforeEach(() => { vi.resetModules(); m.init.mockClear(); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it("removes tokens, query strings, private ids and email addresses from a report", () => {
  const id = "c" + "a1b2c3d4e5f6g7h8i9j0k1l2";
  const report = cleanReport({ meta: { page: { url: "https://www.anshkosh.com/reset-password?token=secret-value#top" }, view: { name: `/startup/${id}/launch-kit/pitch` } },
    payload: { value: `Failed for person@example.com at /invite/${"ab12".repeat(12)}`, stack: ["https://www.anshkosh.com/_next/static/chunks/0a1b2c3d4e5f6a7b.js:1:20"], count: 3 } });
  expect(report).toEqual({ meta: { page: { url: "https://www.anshkosh.com/reset-password" }, view: { name: "/startup/:id/launch-kit/pitch" } },
    payload: { value: "Failed for [email] at /invite/:id", stack: ["https://www.anshkosh.com/_next/static/chunks/0a1b2c3d4e5f6a7b.js:1:20"], count: 3 } });
});

it("is off outside production, without an address, or for an address that is not Grafana's", () => {
  vi.stubEnv("NEXT_PUBLIC_FARO_URL", COLLECTOR);
  expect(faroUrl()).toBeNull();
  expect(contentSecurityPolicy("nonce")).not.toContain("grafana");
  vi.stubEnv("NODE_ENV", "production");
  expect(faroUrl()?.href).toBe(COLLECTOR);
  expect(contentSecurityPolicy("nonce")).toContain("connect-src 'self' https://challenges.cloudflare.com https://faro-collector-prod-ap-south-1.grafana.net;");
  vi.stubEnv("NEXT_PUBLIC_FARO_URL", "https://example.com/collect");
  expect(faroUrl()).toBeNull();
  vi.stubEnv("NEXT_PUBLIC_FARO_URL", "");
  expect(faroUrl()).toBeNull();
});

it("starts once in production, without console text, replay or a user, and respects Do Not Track", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_FARO_URL", COLLECTOR);
  vi.stubGlobal("navigator", { ...navigator, doNotTrack: "1" });
  let { BrowserMonitoring } = await import("@/components/site/BrowserMonitoring");
  await render(<BrowserMonitoring allowed />);
  expect(m.init).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.resetModules();
  ({ BrowserMonitoring } = await import("@/components/site/BrowserMonitoring"));
  await render(<><BrowserMonitoring allowed /><BrowserMonitoring allowed /></>);
  expect(m.init).toHaveBeenCalledTimes(1);
  const config = m.init.mock.calls[0][0];
  expect(config.app.name).toBe("anshkosh-web");
  expect(config.sessionTracking.persistent).toBe(false);
  expect(m.instrumentations).toHaveBeenCalledWith({ captureConsole: false, enablePerformanceInstrumentation: false });
  expect(config.beforeSend({ type: "event", payload: {}, meta: { user: { email: "a@b.co" }, page: { url: "https://www.anshkosh.com/?q=x" } } }))
    .toEqual({ type: "event", payload: {}, meta: { page: { url: "https://www.anshkosh.com/" } } });
});
