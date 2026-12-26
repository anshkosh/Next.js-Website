type Row = { id: string; status: string; scheduledAt: Date | null; publishedAt: Date | null; createdAt: Date };

// Scheduled posts first, then everything by the date the table shows, newest first.
export function journalAdminOrder(rows: Row[]) {
  const scheduled = (row: Row) => row.status === "DRAFT" && row.scheduledAt !== null;
  const date = (row: Row) => (scheduled(row) ? row.scheduledAt! : row.publishedAt ?? row.createdAt).getTime();
  return [...rows].sort((a, b) => Number(scheduled(b)) - Number(scheduled(a)) || date(b) - date(a) || a.id.localeCompare(b.id)).map(row => row.id);
}
