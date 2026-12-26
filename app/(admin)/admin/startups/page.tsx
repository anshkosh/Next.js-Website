import { Prisma, StartupStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import BulkSelection, { BulkBar, BulkCheck } from "@/components/admin/BulkSelection";
import RemovalButton from "@/components/admin/RemovalButton";
import SuspensionButton from "@/components/admin/SuspensionButton";
import { removedStartupIds } from "@/lib/removed-startups";
import Image from "next/image";
import { FeatureControls } from "@/components/admin/PaidPlacementControls";
import PaidPlacementBadge from "@/components/startup/PaidPlacementBadge";
import { paidFeaturedWhere } from "@/lib/founder-services";
import StartupsClientFilters from "./StartupsClientFilters";
import MoreActions from "./MoreActions";
import RemovedStartups from "./RemovedStartups";
import { requireStaffPage } from "@/lib/staff-session";
import { sortCategories } from "@/lib/category-label";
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

  const where: Prisma.StartupWhereInput = { id: { notIn: await removedStartupIds() } };
  if (q) {
    where.name = { contains: q, mode: "insensitive" };
  }
  if (Object.values(StartupStatus).includes(status as StartupStatus)) {
    where.status = status as StartupStatus;
  }
  if (categoryId) {
    where.categoryId = categoryId;
  }
  const showRemoved = isAdmin && status === "REMOVED";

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

  const [startups, totalCount, categories, removedCount] = await Promise.all([
    db.startup.findMany({
      where,
      orderBy,
      take,
      skip,
      include: { category: true, founder: { select: { name: true } } },
    }),
    db.startup.count({ where }),
    db.category.findMany({ select: { id: true, name: true } }).then(sortCategories),
    db.contentRemoval.count({ where: { kind: "STARTUP", restoredAt: null } }),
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

  const tabs = [["", "All"], ["LIVE", "Live"], ["PENDING_REVIEW", "Pending"], ["DRAFT", "Draft"], ["REJECTED", "Rejected"], ["SUSPENDED", "Suspended"], ...(isAdmin ? [["REMOVED", `Removed (${removedCount})`]] : [])];
  const header = <>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h1 className="text-2xl font-bold font-heading">Startups</h1>
      {!showRemoved && <span className="text-sm text-gray-600">{totalCount} startups found · {featuredCount} of 3 paid places in use</span>}
    </div>
    <nav aria-label="Startup status" className="flex flex-wrap gap-2">
      {tabs.map(([value, label]) => <Link key={value} href={pageHref("/admin/startups", 1, { q, status: value, categoryId, sort })} aria-current={status === value ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold ${status === value ? "border-coral-700 bg-coral-700 text-white" : "bg-white text-gray-700 hover:bg-gray-100"}`}>{label}</Link>)}
    </nav>
    <StartupsClientFilters categories={categories} />
  </>;
  if (showRemoved) return <div className="space-y-6">{header}<RemovedStartups q={q} /></div>;

  return (
    <div className="space-y-6">{header}<BulkSelection kind="startups"><div className="space-y-6">
      <BulkBar empty={!startups.length} />
      <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Startup</TableHead>
              <TableHead className="hidden sm:table-cell">Founder</TableHead>
              <TableHead className="hidden sm:table-cell">Votes</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {startups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-gray-500">
                  No startups found matching your filters.
                </TableCell>
              </TableRow>
            ) : (
              startups.map(startup => (
                <TableRow key={startup.id}>
                  <TableCell className="whitespace-normal">
                    <div className="flex min-w-48 items-center gap-3">
                      <BulkCheck id={startup.id} name={startup.name} />
                      {startup.logoUrl ? (
                        <Image src={startup.logoUrl} alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-md bg-gray-100 object-cover" />
                      ) : (
                        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-gray-100 text-xs font-bold text-gray-500">{startup.name.substring(0, 2).toUpperCase()}</span>
                      )}
                      <div className="min-w-0">
                        <p className="break-words font-medium">{startup.status === "LIVE" ? <Link href={`/startups/${startup.slug}`} className="hover:underline">{startup.name}</Link> : startup.name}</p>
                        <p className="text-xs text-gray-600">{startup.category.name} · added {startup.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" })}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">{getStatusBadge(startup.status)}<PaidPlacementBadge startup={startup} />{startup.priorityReview && <span className="text-xs font-semibold text-amber-800">Priority review</span>}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden whitespace-normal sm:table-cell">{startup.founder?.name || "Unknown"}</TableCell>
                  <TableCell className="hidden sm:table-cell"><span className="font-medium">{startup.signalCount}</span><span className="block text-xs text-gray-600">{startup.upvoteCount} up, {startup.downvoteCount} down</span></TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      {isAdmin && startup.status === "LIVE" && (
                        <Link href={`/admin/startups/${startup.id}/edit`} prefetch={false} aria-label={`Edit listing for ${startup.name}`} className="inline-flex min-h-10 items-center rounded-lg bg-gray-100 px-3 text-sm font-semibold text-gray-800 hover:bg-gray-200">
                          Edit
                        </Link>
                      )}
                      {startup.status === "PENDING_REVIEW" && (
                        <Link href={`/admin/moderation/${startup.id}`} prefetch={false} aria-label={`Review full submission for ${startup.name}`} className="inline-flex min-h-10 items-center rounded-lg bg-coral-50 px-3 text-sm font-semibold text-coral-800 hover:bg-coral-100">
                          Review
                        </Link>
                      )}
                      {isAdmin && <MoreActions name={startup.name}>
                        {startup.status === "LIVE" && <details className="w-full">
                          <summary className="cursor-pointer text-sm font-semibold">Paid placement</summary>
                          <FeatureControls id={startup.id} active={Boolean(startup.featuredUntil && startup.featuredUntil > new Date())} />
                        </details>}
                        <SuspensionButton id={startup.id} name={startup.name} suspended={startup.status === "SUSPENDED"} />
                        <RemovalButton kind="STARTUP" id={startup.id} name={startup.name} />
                      </MoreActions>}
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
    </div></BulkSelection></div>
  );
}

export const metadata = { title: 'Startups | Anshkosh Admin' };
