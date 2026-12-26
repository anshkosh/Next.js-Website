"use client";

import { useState } from "react";
import { saveStaffListingEdit } from "@/app/actions/staff-listing.actions";
import { categoryLabel } from "@/lib/category-label";
import { STAFF_LISTING_FIELDS, type StaffListingField, type StaffListingValues } from "@/lib/staff-listing-edit";
import { STARTUP_STAGES } from "@/lib/startup-stages";

const LABELS: Record<StaffListingField, string> = {
  tagline: "Tagline", description: "Overview", categoryId: "Category", prototypeStatus: "Stage",
  problemStatement: "The Problem", solutionStatement: "Solution & Value Proposition",
  targetAudience: "Target Audience", tractionEvidence: "Proof Points & Traction",
  city: "City", foundedYear: "Year founded",
};
const LONG = new Set<StaffListingField>(["description", "problemStatement", "solutionStatement", "targetAudience", "tractionEvidence"]);
const control = "mt-1 block w-full rounded-md border border-gray-300 bg-white p-3 text-base";

export default function StaffListingForm({ id, slug, initial, categories }: {
  id: string; slug: string; initial: StaffListingValues; categories: { id: string; name: string }[];
}) {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const changed = STAFF_LISTING_FIELDS.filter(field => values[field].trim() !== saved[field].trim());
  const stages = [...new Set([saved.prototypeStatus, ...STARTUP_STAGES])];
  const show = (field: StaffListingField, value: string) =>
    (field === "categoryId" ? categoryLabel(categories.find(category => category.id === value)?.name ?? "") : value) || "Empty";

  async function save() {
    setBusy(true); setError("");
    try {
      const result = await saveStaffListingEdit(id, Object.fromEntries(changed.map(field => [field, { from: saved[field], to: values[field] }])));
      if ("error" in result) { setError(result.error); return; }
      setSaved(result.values); setValues(result.values); setDone(true);
    } catch {
      setError("Unable to confirm the result. Reload before trying again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={event => { event.preventDefault(); void save(); }} className="space-y-5">
      <p className="text-sm text-gray-700">Changes go live when you save. The founder is not emailed, so tell them if you change their wording.</p>
      {STAFF_LISTING_FIELDS.map(field => {
        const props = {
          name: field, value: values[field], disabled: busy, className: control,
          onChange: (event: { target: { value: string } }) => { setDone(false); setValues(previous => ({ ...previous, [field]: event.target.value })); },
        };
        return (
          <label key={field} className="block text-sm font-semibold text-gray-900">
            {LABELS[field]}
            {field === "categoryId" ? <select {...props}>{categories.map(category => <option key={category.id} value={category.id}>{categoryLabel(category.name)}</option>)}</select>
              : field === "prototypeStatus" ? <select {...props}>{stages.map(stage => <option key={stage} value={stage}>{stage || "Not provided"}</option>)}</select>
              : LONG.has(field) ? <textarea {...props} rows={5} />
              : <input {...props} inputMode={field === "foundedYear" ? "numeric" : undefined} />}
          </label>
        );
      })}
      {changed.length > 0 && (
        <section aria-labelledby="listing-changes" className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
          <h2 id="listing-changes" className="font-heading text-lg font-bold">Check your changes</h2>
          <dl className="space-y-3 text-sm">
            {changed.map(field => (
              <div key={field}>
                <dt className="font-semibold">{LABELS[field]}</dt>
                <dd className="whitespace-pre-wrap break-words text-gray-600">Now: {show(field, saved[field])}</dd>
                <dd className="whitespace-pre-wrap break-words text-gray-900">New: {show(field, values[field].trim())}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {done && <p role="status" className="text-sm text-green-800">Saved. <a href={`/startups/${slug}`} target="_blank" rel="noreferrer" className="underline">View the public page</a></p>}
      <button type="submit" disabled={busy || !changed.length} className="min-h-11 rounded-md bg-coral-600 px-5 font-semibold text-white hover:bg-coral-700 disabled:opacity-50">
        {busy ? "Saving…" : "Save and publish"}
      </button>
    </form>
  );
}
