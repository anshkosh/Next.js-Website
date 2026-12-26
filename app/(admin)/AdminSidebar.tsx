"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Rocket,
  Inbox,
  Tags,
  Settings,
  Users,
  Menu,
  Star,
  BookOpen,
  MessageSquare,
  KeyRound,
  History,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

export default function AdminSidebar({ role, inboxCount }: { role: string, inboxCount: number }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const admin = role === "admin";
  // Pages that share tabs have one entry; `also` keeps it highlighted on the other tabs.
  const groups: { title: string; items: { name: string; href: string; icon: LucideIcon; badge?: number; also?: string[]; adminOnly?: boolean }[] }[] = [
    { title: "Daily work", items: [
      { name: "Inbox", href: "/admin/inbox", icon: Inbox, badge: inboxCount, also: ["/admin/moderation", "/admin/content-review", "/admin/removals"] },
      { name: "Startups", href: "/admin/startups", icon: Rocket },
      { name: "Comments", href: "/admin/comments", icon: MessageSquare },
      { name: "People", href: admin ? "/admin/users" : "/admin/bans", icon: Users, also: ["/admin/bans"] },
    ] },
    { title: "Publishing", items: [
      { name: "Journal", href: admin ? "/admin/journal" : "/admin/founder-journal", icon: BookOpen, also: ["/admin/founder-journal"] },
      { name: "Startup Wall", href: "/admin/featured", icon: Star, adminOnly: true },
      { name: "Categories", href: "/admin/categories", icon: Tags, also: ["/admin/journal/categories"] },
    ] },
    { title: "Site", items: [
      { name: "Settings", href: "/admin/settings", icon: Settings, adminOnly: true },
      { name: "Staff access", href: admin ? "/admin/admins" : "/admin/security", icon: KeyRound, also: ["/admin/security"] },
      { name: "Activity log", href: "/admin/activity", icon: History, adminOnly: true },
    ] },
  ];
  const under = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>{/* Sits in the space AdminTopbar leaves at its left edge. */}
    <button className="fixed left-2 top-2.5 z-30 inline-flex h-11 w-11 items-center justify-center rounded-lg text-gray-800 hover:bg-gray-100 md:hidden" aria-label="Toggle admin menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(v => !v)}><Menu size={20} /></button>
    {mobileOpen && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMobileOpen(false)} />}
    <div className={`bg-gray-900 text-white transition-[width] duration-300 flex flex-col ${collapsed ? "md:w-16" : "md:w-64"} ${mobileOpen ? "fixed inset-y-0 left-0 z-40 w-64" : "hidden"} md:static md:flex`}>
      <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
        {!collapsed && <Link href="/admin/dashboard" onClick={() => setMobileOpen(false)} className="font-bold text-lg hover:text-coral-300">Dashboard</Link>}
        <button aria-label={mobileOpen ? "Close admin menu" : "Collapse admin menu"} onClick={() => mobileOpen ? setMobileOpen(false) : setCollapsed(!collapsed)} className="p-1 hover:bg-gray-800 rounded">
          <Menu size={20} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        {groups.map(group => <div key={group.title} className="mb-4">
        {!collapsed && <p className="px-5 pb-1 text-xs font-semibold text-gray-400">{group.title}</p>}
        <ul className="space-y-1 px-2">
          {group.items.filter(item => admin || !item.adminOnly).map((item) => {
            // Journal categories sit under /admin/journal but belong to Categories.
            const isActive = item.also?.some(under) || (under(item.href) && !(item.name === "Journal" && under("/admin/journal/categories")));
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                    isActive ? "bg-coral-600 text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  }`}
                  aria-current={isActive ? "page" : undefined}
                  title={collapsed ? item.name : undefined}
                >
                  <item.icon size={20} className="shrink-0" />
                  {!collapsed && (
                    <span className="flex-1 truncate">{item.name}</span>
                  )}
                  {!collapsed && item.badge !== undefined && item.badge > 0 && (
                    <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      {item.badge}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        </div>)}
      </nav>
    </div></>
  );
}
