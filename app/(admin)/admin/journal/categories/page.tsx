import { db } from "@/lib/db";
import AdminTabs from "@/components/admin/AdminTabs";
import JournalCategoryManager from "./JournalCategoryManager";
import { requireStaffPage } from "@/lib/staff-session";

export const metadata = { title: "Journal Categories — Admin" };

export default async function JournalCategoriesPage() {
  const session = await requireStaffPage({ adminOnly: true });

  const categories = await db.journalCategory.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      _count: { select: { posts: true } },
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold font-heading">Categories</h1>
      <AdminTabs group="categories" current="/admin/journal/categories" role={session.user.role} />

      <JournalCategoryManager initialCategories={categories.map(c => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        description: c.description ?? "",
        sortOrder: c.sortOrder,
        postCount: c._count.posts,
      }))} />
    </div>
  );
}
