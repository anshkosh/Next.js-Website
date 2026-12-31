import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { faqData } from "@/lib/faqs";

// Native disclosures keep every answer in the server-rendered HTML.
export default function FAQContent() {
  return <div className="w-full space-y-4">
    {faqData.map(({ question, answer, link }) => {
      const at = link ? answer.indexOf(link.text) : -1;
      return <details key={question} name="faq" className="group rounded-xl border border-gray-200 bg-white px-6 py-1 shadow-2xs hover:border-coral-200">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-lg font-medium text-gray-900 hover:text-coral-600 [&::-webkit-details-marker]:hidden">
          <h2>{question}</h2>
          <ChevronDown aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <p className="pb-5 text-base leading-relaxed text-gray-600">
          {link && at >= 0 ? <>{answer.slice(0, at)}<Link href={link.href} className="text-coral-700 underline">{link.text}</Link>{answer.slice(at + link.text.length)}</> : answer}
        </p>
      </details>;
    })}
  </div>;
}
