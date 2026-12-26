import { sortCategories } from "@/lib/category-label";
import { db } from "@/lib/db";
import AdminTabs from "@/components/admin/AdminTabs";
import { requireStaffPage } from "@/lib/staff-session";
import CategoryManager from "./CategoryManager";

export default async function AdminCategoriesPage() {
  const session = await requireStaffPage();
  const categories = sortCategories(await db.category.findMany({
    include: {
      _count: {
        select: { startups: true }
      }
    }
  }));

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold font-heading">Categories</h1>
      </div>

      <AdminTabs group="categories" current="/admin/categories" role={session.user.role} />

      <CategoryManager initialCategories={categories} />
    </div>
  );
}

export const metadata = { title: 'Categories | Anshkosh Admin' };
