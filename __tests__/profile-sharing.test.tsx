import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import ProfileShare from "@/components/startup/ProfileShare";
import { claimVoteNewsletterPrompt } from "@/components/marketing/VoteNewsletterPrompt";

afterEach(() => { document.body.innerHTML = ""; vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("offers encoded sharing links and announces a copied canonical URL", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("navigator", Object.create(navigator, { clipboard: { value: { writeText } } }));
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const url = "https://www.anshkosh.com/startups/example";
  await act(async () => root.render(<ProfileShare url={url} name="Example & Co" tagline="Tools for founders" />));
  await act(async () => host.querySelector("button")!.click());
  const links = Array.from(host.querySelectorAll("a"));
  expect(links).toHaveLength(3);
  expect(new URL(links[0].href).searchParams.get("text")).toContain("Example & Co on Anshkosh");
  expect(new URL(links[1].href).searchParams.get("url")).toBe(url);
  expect(new URL(links[2].href).searchParams.get("url")).toBe(url);
  await act(async () => host.querySelectorAll("button")[1].click());
  expect(writeText).toHaveBeenCalledWith(url);
  expect(host.querySelector('[role="status"]')?.textContent).toBe("Link copied");
  await act(async () => document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true })));
  expect(host.querySelectorAll("a")).toHaveLength(0);
  await act(async () => host.querySelector("button")!.click());
  await act(async () => host.querySelector("button")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
  expect(host.querySelectorAll("a")).toHaveLength(0);
  expect(document.activeElement).toBe(host.querySelector("button"));
  await act(async () => root.unmount());
});

it("claims the newsletter invitation only once per browser", () => {
  localStorage.removeItem("anshkosh-vote-newsletter-prompt");
  expect(claimVoteNewsletterPrompt()).toBe(true);
  expect(claimVoteNewsletterPrompt()).toBe(false);
  expect(localStorage.getItem("anshkosh-vote-newsletter-prompt")).toBe("shown");
});
