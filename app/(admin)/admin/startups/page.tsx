import { Prisma, StartupStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { suspendStartup, unsuspendStartup } from "@/app/actions/admin.actions";
import Link from "next/link";
import BulkSelection, { BulkCheck } from "@/components/admin/BulkSelection";
import RemovalButton from "@/components/admin/RemovalButton";
import Image from "next/image";
import { ExternalLink, ShieldAlert, ShieldCheck } from "lucide-react";
import { FeatureControls } from "@/components/admin/PaidPlacementControls";
import PaidPlacementBadge from "@/components/startup/PaidPlacementBadge";
import { paidFeaturedWhere } from "@/lib/founder-services";
import StartupsClientFilters from "./StartupsClientFilters";
import { requireStaffPage } from "@/lib/staff-session";
import { pageNumber, pageHref, searchText } from "@/lib/pagination";

export default async function AdminStartupsPage(props: {
  searchParams: Promise<{ q?: string; status?: string; categoryId?: string; sort?: string; page?: string }>
}) {
  const searchParams = await props.searchParams;
  const q = searchText(searchParams.q);
  const status = searchText(searchParams.status, 30);
  const categoryId = searchText(searchParams.categoryId, 100);
  const sort = searchText(searchParams.sort, 30) || "date_desc";
  const page = pageNumber(searchParams.page);
  const take = 20;
  const skip = (page - 1) * take;

  const session = await requireStaffPage();
  const isAdmin = session.user.role === "admin";

  const where: Prisma.StartupWhereInput = {};
  if (q) {
    where.name = { contains: q, mode: "insensitive" };
  }
  if (Object.values(StartupStatus).includes(status as StartupStatus)) {
    where.status = status as StartupStatus;
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }

  let orderBy: Prisma.StartupOrderByWithRelationInput = {};
  switch (sort) {
    case "name_asc": orderBy = { name: "asc" }; break;
    case "name_desc": orderBy = { name: "desc" }; break;
    case "signals_desc": orderBy = { signalCount: "desc" }; break;
    case "signals_asc": orderBy = { signalCount: "asc" }; break;
    case "upvotes_desc": orderBy = { upvoteCount: "desc" }; break;
    case "upvotes_asc": orderBy = { upvoteCount: "asc" }; break;
    case "date_asc": orderBy = { createdAt: "asc" }; break;
    case "date_desc": default: orderBy = { createdAt: "desc" }; break;
  }

  const [startups, totalCount, categories] = await Promise.all([
    db.startup.findMany({
      where,
      orderBy,
      take,
      skip,
      include: { category: true, founder: { select: { name: true } } },
    }),
    db.startup.count({ where }),
    db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
  ]);

  const featuredCount = await db.startup.count({ where: { status: "LIVE", ...paidFeaturedWhere() } });
  const totalPages = Math.ceil(totalCount / take);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DRAFT": return <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs font-semibold">DRAFT</span>;
      case "PENDING_REVIEW": return <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs font-semibold">PENDING</span>;
      case "LIVE": return <span className="bg-green-100 text-green-700 px-2 py-1 rounded-full text-xs font-semibold">LIVE</span>;
      case "REJECTED": return <span className="bg-red-100 text-red-700 px-2 py-1 rounded-full text-xs font-semibold">REJECTED</span>;
      case "SUSPENDED": return <span className="bg-red-900 text-white px-2 py-1 rounded-full text-xs font-semibold">SUSPENDED</span>;
      default: return null;
    }
  };

  return (
    <BulkSelection kind="startups"><div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold font-heading">Startups</h1>
        <span className="text-sm text-gray-500">{totalCount} startups found</span>
      </div>

      <p className="text-sm text-gray-600">Currently featured for paid placement: {featuredCount} / 3</p>
      <StartupsClientFilters categories={categories} />

      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">Logo</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Upvotes</TableHead>
              <TableHead>Downvotes</TableHead>
              <TableHead>Net votes</TableHead>
              <TableHead>Founder</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {startups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-gray-500">
                  No startups found matching your filters.
                </TableCell>
              </TableRow>
            ) : (
              startups.map(startup => (
                <TableRow key={startup.id}>
                  <TableCell>
                    {startup.logoUrl ? (
                      <div className="w-8 h-8 rounded-md bg-gray-100 flex overflow-hidden">
                        <Image src={startup.logoUrl} alt={startup.name} width={32} height={32} className="object-cover" />
                      </div>
                    ) : (
                      <div className="w-8 h-8 rounded-md bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500">
                        {startup.name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="font-medium"><BulkCheck id={startup.id} name={startup.name} />
                    <Link
                      href={startup.status === "PENDING_REVIEW" ? `/admin/moderation/${startup.id}` : `/startups/${startup.slug}`}
                      prefetch={startup.status === "PENDING_REVIEW" ? false : undefined}
                      className="hover:underline"
                    >
                      {startup.name}
                    </Link>
                  </TableCell>
                  <TableCell>{startup.category.name}</TableCell>
                  <TableCell>{getStatusBadge(startup.status)}<PaidPlacementBadge startup={startup} />{startup.priorityReview && <span className="block text-xs font-semibold text-amber-800">Priority review</span>}</TableCell>
                  <TableCell>{startup.upvoteCount}</TableCell>
                  <TableCell>{startup.downvoteCount}</TableCell>
                  <TableCell>{startup.signalCount}</TableCell>
                  <TableCell>{startup.founder?.name || "Unknown"}</TableCell>
                  <TableCell>{startup.createdAt.toLocaleDateString()}</TableCell>
                  <TableCell className="text-right">
                    {isAdmin && <RemovalButton kind="STARTUP" id={startup.id} name={startup.name} />}
                    {isAdmin && startup.status === "LIVE" && <details className="mb-2 text-left">
                      <summary className="cursor-pointer text-sm font-medium">Paid placement</summary>
                      <FeatureControls id={startup.id} active={Boolean(startup.featuredUntil && startup.featuredUntil > new Date())} />
                    </details>}
                    <div className="flex justify-end gap-2">
                      {isAdmin && startup.status === "LIVE" && (
                        <Link href={`/admin/startups/${startup.id}/edit`} prefetch={false} aria-label={`Edit listing for ${startup.name}`} className="rounded-md bg-gray-100 px-2.5 py-1.5 font-medium text-gray-800 hover:bg-gray-200">
                          Edit
                        </Link>
                      )}
                      {startup.status === "PENDING_REVIEW" ? (
                        <Link href={`/admin/moderation/${startup.id}`} prefetch={false} aria-label={`Review full submission for ${startup.name}`} className="rounded-md bg-coral-50 px-2.5 py-1.5 font-medium text-coral-800 hover:bg-coral-100">
                          Review submission
                        </Link>
                      ) : (
                        <a href={`/startups/${startup.slug}`} target="_blank" rel="noreferrer" className="p-1.5 text-gray-500 hover:text-gray-900 bg-gray-100 rounded" aria-label={`View public page for ${startup.name}`}>
                          <ExternalLink size={16} aria-hidden="true" />
                        </a>
                      )}
                      {isAdmin && startup.status !== "SUSPENDED" && (
                        <form action={async () => {
                          "use server";
                          await suspendStartup(startup.id);
                        }}>
                          <button type="submit" className="p-1.5 text-red-500 hover:text-red-700 bg-red-50 rounded" title="Suspend Startup">
                            <ShieldAlert size={16} />
                          </button>
                        </form>
                      )}
                      {isAdmin && startup.status === "SUSPENDED" && (
                        <form action={async () => {
                          "use server";
                          await unsuspendStartup(startup.id);
                        }}>
                          <button type="submit" className="p-1.5 text-green-600 hover:text-green-700 bg-green-50 rounded" title="Unsuspend Startup">
                            <ShieldCheck size={16} />
                          </button>
                        </form>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-6">
          {Array.from({ length: Math.min(7, totalPages) }, (_, i) => Math.max(1, Math.min(page - 3, totalPages - 6)) + i).map(number => (
            <Link 
              key={number}
              href={pageHref("/admin/startups", number, { q, status, categoryId, sort })}
              className={`px-3 py-1 rounded-md text-sm font-medium ${page === number ? "bg-coral-600 text-white" : "bg-white border text-gray-700 hover:bg-gray-50"}`}
            >
              {number}
            </Link>
          ))}
        </div>
      )}
    </div></BulkSelection>
  );
}

export const metadata = { title: 'Startups | Anshkosh Admin' };
