import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
const subscribe = vi.hoisted(() => vi.fn());
vi.mock("@/app/actions/newsletter.actions", () => ({ subscribeToNewsletter: subscribe }));
import NewsletterSignup from "@/components/marketing/NewsletterSignup";

let host: HTMLDivElement; let root: Root;
beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  subscribe.mockReset().mockResolvedValue({});
  host = document.body.appendChild(document.createElement("div")); root = createRoot(host);
  await act(async () => root.render(<NewsletterSignup initialEmail="person@example.test" />));
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.unstubAllGlobals(); });
const box = () => host.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
const join = () => act(async () => host.querySelector<HTMLButtonElement>('button[type="submit"]')!.click());

it("explains an unticked box beside it and sends nothing", async () => {
  expect(box().checked).toBe(false);
  await join();
  const alert = host.querySelector('[role="alert"]')!;
  expect(alert.textContent).toBe("Tick this box to join the newsletter.");
  expect(box().getAttribute("aria-describedby")).toBe(alert.id);
  expect(box().getAttribute("aria-invalid")).toBe("true");
  expect(document.activeElement).toBe(box());
  expect(subscribe).not.toHaveBeenCalled();
});

it("clears the message once ticked, then sends", async () => {
  await join(); await act(async () => box().click());
  expect(host.querySelector('[role="alert"]')).toBeNull();
  await join();
  expect(subscribe).toHaveBeenCalledWith({ email: "person@example.test", consent: true });
  // The same words for every address, and true whether or not an email was sent.
  expect(host.querySelector('[role="status"]')!.textContent).toContain("If this address is not subscribed yet");
});
