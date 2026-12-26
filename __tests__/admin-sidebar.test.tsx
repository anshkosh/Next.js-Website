// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
const path = vi.hoisted(() => ({ current: "" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.current }));
import AdminSidebar from "@/app/(admin)/AdminSidebar";
import AdminTabs from "@/components/admin/AdminTabs";
function links(node: React.ReactElement) {
  const host = document.createElement("div"); host.innerHTML = renderToStaticMarkup(node);
  return [...host.querySelectorAll("nav a")].map(link => ({ name: link.querySelector(".truncate")?.textContent ?? link.textContent, href: link.getAttribute("href"), active: link.getAttribute("aria-current") === "page" }));
}
beforeEach(() => { path.current = "/admin/inbox"; });

it("gives admins ten entries and reviewers only the pages they can open", () => {
  expect(links(<AdminSidebar role="admin" inboxCount={2} />).map(link => link.name)).toEqual(["Inbox", "Startups", "Comments", "People", "Journal", "Startup Wall", "Categories", "Settings", "Staff access", "Activity log"]);
  expect(links(<AdminSidebar role="reviewer" inboxCount={0} />).map(link => link.href)).toEqual(["/admin/inbox", "/admin/startups", "/admin/comments", "/admin/bans", "/admin/founder-journal", "/admin/categories", "/admin/security"]);
});
it.each([["/admin/bans", "People"], ["/admin/journal/categories", "Categories"], ["/admin/journal/abc/edit", "Journal"], ["/admin/founder-journal", "Journal"], ["/admin/security", "Staff access"], ["/admin/removals", "Inbox"]])("highlights one entry on %s", (pathname, name) => {
  path.current = pathname;
  expect(links(<AdminSidebar role="admin" inboxCount={0} />).filter(link => link.active).map(link => link.name)).toEqual([name]);
});
it("hides admin tabs from reviewers", () => {
  expect(links(<AdminTabs group="people" current="/admin/bans" role="admin" />).map(link => link.name)).toEqual(["Users", "Bans"]);
  expect(renderToStaticMarkup(<AdminTabs group="people" current="/admin/bans" role="reviewer" />)).toBe("");
});
