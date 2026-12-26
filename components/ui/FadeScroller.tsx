"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { preferredScrollBehavior } from "@/lib/scroll-behavior";

// One row of links that scrolls sideways when it does not fit. A fade on the right
// shows there is more, and the current item (aria-current) is kept in view.
export default function FadeScroller({ active, className, children }: { active: string; className?: string; children: ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const placed = useRef(false);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const update = () => setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 2);
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { el.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);

  useEffect(() => {
    const el = scroller.current;
    const current = el?.querySelector<HTMLElement>("[aria-current]");
    if (!el || !current || el.scrollWidth <= el.clientWidth) return;
    // Only this row moves; scrollIntoView could also move the page.
    const offset = current.getBoundingClientRect().left - el.getBoundingClientRect().left;
    el.scrollTo?.({ left: el.scrollLeft + offset - (el.clientWidth - current.clientWidth) / 2, behavior: placed.current ? preferredScrollBehavior() : "auto" });
    placed.current = true;
  }, [active]);

  return <div className="relative">
    <div ref={scroller} className={cn("relative flex snap-x snap-proximity scroll-px-8 overflow-x-auto scrollbar-hide [&>*]:snap-start", className)}>{children}</div>
    <span aria-hidden="true" data-more={more} className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent opacity-0 transition-opacity data-[more=true]:opacity-100" />
  </div>;
}
