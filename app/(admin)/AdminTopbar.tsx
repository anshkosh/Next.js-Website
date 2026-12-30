"use client";

import Link from "next/link";
import AdminCommandPalette from "@/components/admin/AdminCommandPalette";
import { LogOut } from "lucide-react";

export default function AdminTopbar({ user }: { user: { name?: string | null; role?: string | null } }) {

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-8 shadow-sm shrink-0">
      <div className="flex items-center gap-4">
        {/* Left padding leaves room for the menu button from AdminSidebar. */}
        <h1 className="pl-10 font-semibold text-gray-800 md:hidden">Admin</h1>
      </div>
      
      <div className="flex items-center gap-4">
        <AdminCommandPalette role={user.role || ""} />
        <span className="text-sm font-medium text-gray-700 hidden sm:inline-block">
          {user.name} ({user.role})
        </span>
        <Link href="/admin/security" className="inline-flex min-h-11 items-center text-sm font-medium text-gray-700 hover:text-coral-700">Two-factor</Link>
        <Link href="/settings" className="inline-flex min-h-11 items-center text-sm font-medium text-gray-700 hover:text-coral-700">Profile settings</Link>
        <Link href="/logout" prefetch={false} aria-label="Log out" title="Log out" className="flex min-h-11 items-center gap-2 text-sm text-gray-600 hover:text-gray-900">
          <LogOut size={16} aria-hidden="true" /><span className="hidden sm:inline-block">Logout</span>
        </Link>
      </div>
    </header>
  );
}
