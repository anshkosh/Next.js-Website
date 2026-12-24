"use client";
export default function MilestoneInputs({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  let values: (number | null)[] = [];
  try { const parsed = JSON.parse(value); if (Array.isArray(parsed)) values = parsed; } catch { /* Empty until corrected. */ }
  return <div className="space-y-2">{values.map((n,i) => <div key={i} className="flex gap-2">
    <label>Milestone {i+1} <input type="number" min={1} max={1000000} value={n ?? ""} className="ml-2 w-28 rounded border p-2" onChange={e => { const next=[...values]; next[i]=e.target.value ? Number(e.target.value) : null; onChange(JSON.stringify(next)); }} /></label>
    <button type="button" className="underline" onClick={() => onChange(JSON.stringify(values.filter((_,j) => i!==j)))}>Remove</button>
  </div>)}<button type="button" className="underline" onClick={() => onChange(JSON.stringify([...values,null]))}>Add milestone</button></div>;
}
