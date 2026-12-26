import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { sortCategories } from "@/lib/category-label";
import { db } from "@/lib/db";
import { requireStaffPage } from "@/lib/staff-session";
import { staffListingValues } from "@/lib/staff-listing-edit";
import { startupIdSchema } from "@/lib/validators/id.schema";
import StaffListingForm from "./StaffListingForm";

export default async function StaffListingEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage({ adminOnly: true, fallback: "/admin/startups" });
  const { id } = await params;
  if (!startupIdSchema.safeParse(id).success) notFound();
  const [startup, categories] = await Promise.all([
    db.startup.findUnique({ where: { id, status: "LIVE" }, include: { revision: { select: { status: true } } } }),
    db.category.findMany({ select: { id: true, name: true } }).then(sortCategories),
  ]);
  if (!startup) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/admin/startups" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-coral-700 hover:underline">
        <ArrowLeft size={16} aria-hidden="true" /> Startups
      </Link>
      <h1 className="break-words font-heading text-3xl font-bold text-gray-900">Edit {startup.name}</h1>
      {startup.revision?.status === "PENDING_REVIEW" ? (
        <p className="text-gray-700">The founder has changes waiting for review. <Link href="/admin/inbox?type=changes" className="font-semibold text-coral-700 underline">Review those first</Link>, then edit the listing here.</p>
      ) : (
        <StaffListingForm id={startup.id} slug={startup.slug} initial={staffListingValues(startup)} categories={categories} />
      )}
    </div>
  );
}

export const metadata = { title: 'Edit listing | Anshkosh Admin' };
