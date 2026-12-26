import type { ReactNode } from "react";

export function headingId(title: string) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function LegalMeta({ children }: { children: ReactNode }) {
  return <div className="mb-8 space-y-1 text-sm text-gray-600">{children}</div>;
}

export function LegalContents({ titles }: { titles: string[] }) {
  return <nav aria-labelledby="legal-contents" className="mb-10 rounded-xl border border-gray-200 bg-gray-50 p-5">
    <p id="legal-contents" className="mb-2 text-sm font-semibold text-gray-900">On this page</p>
    <ul className="grid gap-x-6 sm:grid-cols-2">
      {titles.map(title => <li key={title}><a href={`#${headingId(title)}`} className="inline-flex min-h-9 items-center text-sm font-medium text-coral-700 underline-offset-4 hover:underline">{title}</a></li>)}
    </ul>
  </nav>;
}
