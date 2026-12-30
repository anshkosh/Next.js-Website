import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import FAQPage from "@/app/(public)/faq/page";
import { faqData } from "@/lib/faqs";

it("renders every answer and matching FAQ structured data in the server HTML", () => {
  const html = renderToStaticMarkup(<FAQPage />);
  const match = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
  expect(match).not.toBeNull();
  const data = JSON.parse(match![1]);
  expect(data["@type"]).toBe("FAQPage");
  expect(data.mainEntity).toHaveLength(faqData.length);
  for (const [index, item] of faqData.entries()) {
    expect(data.mainEntity[index].acceptedAnswer.text).toBe(item.answer);
    const visibleHtml = html.replace(match![0], "");
    expect(visibleHtml).toContain(item.answer.slice(0, 24));
  }
});
