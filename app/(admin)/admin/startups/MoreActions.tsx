"use client";
import type { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export default function MoreActions({ name, children }: { name: string; children: ReactNode }) {
  return <Dialog>
    <DialogTrigger aria-label={`More actions for ${name}`} className="min-h-10 rounded-lg border border-gray-300 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-50">More</DialogTrigger>
    <DialogContent><DialogTitle className="break-words pr-8">{name}</DialogTitle><div className="flex flex-col items-start gap-4">{children}</div></DialogContent>
  </Dialog>;
}
