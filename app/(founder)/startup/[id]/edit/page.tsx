import { loginHref } from "@/lib/login-return";
import { seoMetadata } from "@/lib/seo";
import { sortCategories } from "@/lib/category-label";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect, notFound } from "next/navigation";
import EditStartupForm from "./EditStartupForm";
import { revisionPatch } from "@/lib/startup-revisions";

export const metadata = { ...seoMetadata({ title: "Edit startup — Anshkosh", description: "Manage your startup workspace.", path: "/dashboard" }), robots: { index: false, follow: false } };

export default async function EditStartupPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session || !session.user) {
    redirect(loginHref((await headers()).get("x-anshkosh-path")));
  }

  const startup = await db.startup.findUnique({
    where: { id: params.id },
  });

  if (!startup) {
    notFound();
  }

  if (startup.founderId !== session.user.id) {
    redirect("/dashboard");
  }

  if (startup.status === "PENDING_REVIEW") return <div className="mx-auto max-w-2xl p-8"><h1 className="text-2xl font-bold">Editing opens again after review</h1><p className="mt-3">Your submission is awaiting a decision.</p><a href="/dashboard" className="mt-4 inline-block underline">Go to dashboard</a></div>;
  if (startup.status !== "DRAFT" && startup.status !== "REJECTED" && startup.status !== "LIVE") {
    redirect("/dashboard");
  }

  const [revision, categories] = await Promise.all([
    db.startupRevision.findUnique({ where: { startupId: startup.id } }),
    db.category.findMany({ select: { id: true, name: true, iconName: true, description: true } }).then(sortCategories),
  ]);
  const initialData = revision && startup.status === "LIVE"
    ? { ...startup, ...revisionPatch(revision.data, startup.id), updatedAt: revision.updatedAt, revisionStatus: revision.status, revisionNotes: revision.notes }
    : startup;

  return (
    <div className="max-w-3xl mx-auto py-12 px-4">
      <h1 className="text-3xl font-bold mb-8 font-heading">Edit Startup</h1>
      <EditStartupForm initialData={initialData} userId={session.user.id} categories={categories} />
    </div>
  );
}
