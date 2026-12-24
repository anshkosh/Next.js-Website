"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Rocket,
  ShieldCheck,
  Tags,
  Settings,
  Users,
  Menu,
  Star,
  BookOpen,
  MessageSquare,
  ShieldAlert,
  KeyRound,
} from "lucide-react";
import { useState } from "react";

export default function AdminSidebar({ role, pendingReviewCount, pendingCommentCount, contentReviewCount }: { role: string, pendingReviewCount: number, pendingCommentCount: number, contentReviewCount: number }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { name: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard, roles: ["admin", "reviewer"] },
    { name: "Startups", href: "/admin/startups", icon: Rocket, roles: ["admin", "reviewer"] },
    { name: "Startup Wall", href: "/admin/featured", icon: Star, roles: ["admin"] },
    { name: "Moderation", href: "/admin/moderation", icon: ShieldCheck, roles: ["admin", "reviewer"], badge: pendingReviewCount },
    { name: "Comments", href: "/admin/comments", icon: MessageSquare, roles: ["admin", "reviewer"], badge: pendingCommentCount },
    { name: "Content review", href: "/admin/content-review", icon: ShieldCheck, roles: ["admin", "reviewer"], badge: contentReviewCount },
    { name: "Bans", href: "/admin/bans", icon: ShieldAlert, roles: ["admin", "reviewer"] },
    { name: "Categories", href: "/admin/categories", icon: Tags, roles: ["admin", "reviewer"] },
    { name: "Journal", href: "/admin/journal", icon: BookOpen, roles: ["admin"] },
    { name: "Founder Journal review", href: "/admin/founder-journal", icon: BookOpen, roles: ["admin", "reviewer"] },
    { name: "Settings", href: "/admin/settings", icon: Settings, roles: ["admin"] },
    { name: "Users", href: "/admin/users", icon: Users, roles: ["admin"] },
    { name: "Removed content", href: "/admin/removals", icon: ShieldAlert, roles: ["admin"] },
    { name: "Admins", href: "/admin/admins", icon: Users, roles: ["admin"] },
    { name: "Security", href: "/admin/security", icon: KeyRound, roles: ["admin", "reviewer"] },
  ];

  return (
    <><button className="fixed bottom-4 left-4 z-40 rounded bg-gray-900 p-3 text-white md:hidden" aria-label="Toggle admin menu" onClick={() => setMobileOpen(v => !v)}><Menu size={20} /></button>
    {mobileOpen && <button aria-label="Close menu" className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setMobileOpen(false)} />}
    <div className={`bg-gray-900 text-white transition-[width] duration-300 flex flex-col ${collapsed ? "md:w-16" : "md:w-64"} ${mobileOpen ? "fixed inset-y-0 left-0 z-40 w-64" : "hidden"} md:static md:flex`}>
      <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
        {!collapsed && <span className="font-bold text-lg">Admin Panel</span>}
        <button onClick={() => setCollapsed(!collapsed)} className="p-1 hover:bg-gray-800 rounded">
          <Menu size={20} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <ul className="space-y-1 px-2">
          {navItems.filter(item => item.roles.includes(role)).map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                    isActive ? "bg-coral-600 text-white" : "text-gray-300 hover:bg-gray-800 hover:text-white"
                  }`}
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
      </nav>
    </div></>
  );
}
