import Link from "next/link";
import type { StaffRole } from "@/lib/staff-access";

const groups = {
  people: [["Users", "/admin/users", true], ["Bans", "/admin/bans", false]],
  journal: [["Our posts", "/admin/journal", true], ["Founder stories", "/admin/founder-journal", false]],
  categories: [["Startup categories", "/admin/categories", false], ["Journal categories", "/admin/journal/categories", true]],
  staff: [["Admins and reviewers", "/admin/admins", true], ["My two-factor", "/admin/security", false]],
} as const;

export default function AdminTabs({ group, current, role }: { group: keyof typeof groups; current: string; role: StaffRole }) {
  const tabs = groups[group].filter(([, , adminOnly]) => !adminOnly || role === "admin");
  if (tabs.length < 2) return null;
  return <nav aria-label="Sections" className="flex flex-wrap gap-2 border-b border-gray-200 pb-3">
    {tabs.map(([name, href]) => <Link key={href} href={href} aria-current={href === current ? "page" : undefined}
      className={`inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium ${href === current ? "bg-gray-900 text-white" : "border bg-white text-gray-700 hover:bg-gray-50"}`}>{name}</Link>)}
  </nav>;
}
