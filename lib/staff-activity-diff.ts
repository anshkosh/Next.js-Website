const labels: Record<string, string> = {
  categoryId: "Category", status: "Status", slug: "Slug", website: "Website",
  prototypeStatus: "Build status", problemStatement: "Problem statement",
  solutionStatement: "Solution statement", targetAudience: "Target audience",
  tractionEvidence: "Traction evidence", foundedYear: "Founded year",
};

export function staffActivityDiff(
  changes: Partial<Record<string, { from: string; to: string }>>,
  categories: Map<string, string>,
) {
  return Object.entries(changes).filter((entry): entry is [string, { from: string; to: string }] => !!entry[1] && entry[1].from !== entry[1].to).map(([field, change]) => {
    const display = (value: string) => (field === "categoryId" ? categories.get(value) ?? value : value) || "Empty";
    const label = labels[field] ?? field.charAt(0).toUpperCase() + field.slice(1);
    return `${label}: ${display(change.from)} \u2192 ${display(change.to)}`;
  }).join("; ");
}
