"use client";
export default function LocalDateInput({ value, onChange, withTime = false, name, className, label }: {
  value: string; onChange: (value: string) => void; withTime?: boolean; name?: string; className?: string; label?: string;
}) {
  const [date = "", time = ""] = value.split("T");
  const parts = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split("-") : null;
  const shown = parts ? `${parts[2]}/${parts[1]}/${parts[0]}` : date;
  function changeDate(raw: string) {
    const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
    const next = match ? `${match[3]}-${match[2]}-${match[1]}` : raw;
    onChange(next + (withTime && next && time ? "T" + time : ""));
  }
  return <span className="block">
    <input name={name} aria-label={label || "Date, day/month/year"} type="text" inputMode="numeric" placeholder="DD/MM/YYYY" value={shown} onChange={e => changeDate(e.target.value)} className={className} />
    {withTime && <input type="time" aria-label="Time (IST)" value={time} onChange={e => onChange(date ? date + (e.target.value ? "T" + e.target.value : "") : "")} className={className} />}
  </span>;
}
