import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
const mock = vi.hoisted(() => ({ push: vi.fn(), params: new URLSearchParams(), save: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mock.push }), usePathname: () => "/admin/startups", useSearchParams: () => mock.params }));
vi.mock("@/app/actions/settings.actions", () => ({ updateSetting: mock.save }));
import StartupsClientFilters from "@/app/(admin)/admin/startups/StartupsClientFilters";
import SettingsEditor from "@/app/(admin)/admin/settings/SettingsEditor";
let host: HTMLDivElement, root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true); vi.resetAllMocks(); mock.params = new URLSearchParams("status=LIVE&page=2");
  host = document.createElement("div"); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

it("keeps the page that was opened and returns to page one only for a new search", async () => {
  vi.useFakeTimers();
  await act(async () => root.render(<StartupsClientFilters categories={[]} />));
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(mock.push).not.toHaveBeenCalled();
  const input = host.querySelector<HTMLInputElement>('[aria-label="Search startups by name"]')!;
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "drone"); input.dispatchEvent(new Event("input", { bubbles: true })); });
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(mock.push.mock.calls).toEqual([["/admin/startups?status=LIVE&q=drone"]]);
});
it("the maintenance switch saves the state it shows, and stays put when saving fails", async () => {
  await act(async () => root.render(<SettingsEditor initialSettings={{ maintenance_mode: "false", upvote_milestones: "[10]", max_startups_per_user: "1" }} />));
  const control = host.querySelector<HTMLButtonElement>('[role="switch"]')!;
  mock.save.mockResolvedValueOnce({ error: "Failed" });
  await act(async () => control.click());
  expect(host.textContent).toContain("Failed");
  expect(control.getAttribute("aria-checked")).toBe("false");
  mock.save.mockResolvedValueOnce({ success: true });
  await act(async () => control.click());
  expect(control.getAttribute("aria-checked")).toBe("true");
  expect(mock.save.mock.calls).toEqual([["maintenance_mode", "true"], ["maintenance_mode", "true"]]);
});
