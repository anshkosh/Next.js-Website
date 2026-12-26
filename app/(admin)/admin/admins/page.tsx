import { db } from "@/lib/db";
import AdminTabs from "@/components/admin/AdminTabs";
import AdminManager from "./AdminManager";
import { requireStaffPage } from "@/lib/staff-session";

export default async function AdminUsersPage() {
  const session = await requireStaffPage({ adminOnly: true });

  const admins = await db.user.findMany({
    where: {
      role: {
        in: ["admin", "reviewer"],
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      twoFactorEnabled: true,
      createdAt: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold font-heading">Staff access</h1>
      <AdminTabs group="staff" current="/admin/admins" role={session.user.role} />

      <section className="rounded-xl border p-4"><h2 className="font-semibold">Role permissions</h2><p>Admins manage startups, accounts, settings and staff access. Reviewers review and remove comments, updates and journal entries. Admins can restore removed content. Staff access requires verified email and the configured two-factor checks.</p></section>
      <AdminManager admins={admins} currentUserId={session.user.id} />
    </div>
  );
}

export const metadata = { title: 'Admins | Anshkosh Admin' };
