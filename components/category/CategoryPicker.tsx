"use client";

import { useRef, type ChangeEvent } from "react";
import { categoryLabel } from "@/lib/category-label";
import { categoryDescription } from "@/lib/category-description";

type Category = { id: string; name: string; description?: string | null };

export default function CategoryPicker({ categories, value, onChange, invalid = false }: {
  categories: Category[]; value: string; onChange: (event: ChangeEvent<HTMLInputElement>) => void; invalid?: boolean;
}) {
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const selected = categories.find(category => category.id === value);
  return <details ref={details} className="relative" onKeyDown={event => {
    if (event.key === "Escape" && details.current?.open) {
      event.preventDefault();
      details.current.open = false;
      summary.current?.focus();
    }
  }}>
    <summary ref={summary} className={`cursor-pointer rounded-md border bg-white p-2 ${invalid ? "border-red-500" : "border-gray-300"}`}>
      {selected ? categoryLabel(selected.name) : "Select a category"}
    </summary>
    <div className="mt-1 max-h-72 overflow-y-auto rounded-md border border-gray-300 bg-white p-2">
      <fieldset>
        <legend className="sr-only">Category</legend>
        {categories.map(category => {
          const description = categoryDescription(category.name, category.description);
          return <label key={category.id} className="flex cursor-pointer gap-3 rounded-md p-2 hover:bg-gray-50">
            <input type="radio" name="categoryId" value={category.id} checked={value === category.id} onChange={event => {
              onChange(event);
              if (details.current) details.current.open = false;
              summary.current?.focus();
            }} className="mt-1" />
            <span><span className="block font-medium text-gray-900">{categoryLabel(category.name)}</span>
              {description && <span className="block text-sm text-gray-600">{description}</span>}</span>
          </label>;
        })}
      </fieldset>
    </div>
  </details>;
}
