import { requireStaffPage } from "@/lib/staff-session";
import { inboxCounts } from "@/lib/admin-inbox";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireStaffPage();

  const role = session.user.role;

  const { total: inboxCount } = await inboxCounts();

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden font-sans">
      <AdminSidebar role={role} inboxCount={inboxCount} />
      
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <AdminTopbar user={{ name: session.user.name, role: session.user.role }} />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
