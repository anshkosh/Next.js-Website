"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const discover = [
  { label: "All startups", href: "/discover" },
  { label: "Startup Wall", href: "/startup-wall" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Categories", href: "/categories" },
];
const links = [
  { label: "Launch Support", href: "/launch-support" },
  { label: "Pricing", href: "/pricing" },
  { label: "Journal", href: "/journal" },
  { label: "FAQ", href: "/faq" },
  { label: "Contact", href: "/contact" },
];

export default function NavigationLinks({ mobile = false, authenticated = false, onNavigate }: { mobile?: boolean; authenticated?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const matches = (href: string) => pathname === href || pathname?.startsWith(href + "/") ||
    (href === "/categories" && pathname?.startsWith("/category/")) ||
    (href === "/discover" && pathname?.startsWith("/startups/"));
  const discovering = discover.some(({ href }) => matches(href)) || matches("/category") || matches("/startups");
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const desktopClass = (current: boolean) => `inline-flex min-h-11 shrink-0 items-center whitespace-nowrap border-b-2 font-medium transition-colors ${current ? "border-coral-600 text-coral-700" : "border-transparent text-gray-600 hover:border-gray-300 hover:text-gray-900"}`;
  const mobileClass = (current: boolean) => `rounded-xl px-3 py-3 font-medium transition-colors ${current ? "bg-coral-50 text-coral-700" : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"}`;
  return <>
    {authenticated && [{ label: "Dashboard", href: "/dashboard" }, { label: "Founder Journal", href: "/dashboard/journal" }].map(({ label, href }) => <Link key={href} href={href} onClick={onNavigate} className={mobile ? mobileClass(Boolean(matches(href))) : desktopClass(Boolean(matches(href)))}>{label}</Link>)}
    {mobile ? <div className="flex flex-col">
      <span className="px-3 py-3 font-medium text-gray-700">Discover</span>
      {discover.map(({ label, href }) => <Link key={href} href={href} onClick={onNavigate} aria-current={matches(href) ? "page" : undefined} className={`ml-4 ${mobileClass(Boolean(matches(href)))}`}>{label}</Link>)}
    </div> : <div ref={container} className="relative" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={event => {
      if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); toggle.current?.focus(); }
    }}>
      <button ref={toggle} type="button" aria-expanded={open} aria-controls="discover-navigation" onClick={() => setOpen(value => !value)} className={desktopClass(Boolean(discovering))}>
        Discover <ChevronDown size={16} aria-hidden="true" className="ml-1" />
      </button>
      {open && <div id="discover-navigation" className="absolute left-0 top-full z-50 min-w-48 rounded-xl border border-gray-200 bg-white p-2 shadow-soft">
        {discover.map(({ label, href }) => <Link key={href} href={href} aria-current={matches(href) ? "page" : undefined} onClick={() => { setOpen(false); onNavigate?.(); }} className={`block min-h-11 ${mobileClass(Boolean(matches(href)))}`}>{label}</Link>)}
      </div>}
    </div>}
    {links.map(({ label, href }) => <Link key={href} href={href} aria-current={matches(href) ? "page" : undefined} onClick={onNavigate} className={mobile ? mobileClass(Boolean(matches(href))) : desktopClass(Boolean(matches(href)))}>{label}</Link>)}
  </>;
}
