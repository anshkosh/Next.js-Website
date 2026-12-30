import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import PricingPage from "@/app/(public)/pricing/page";

it("explains each Launch Bundle component and preserves the purchase link", () => {
  const html = renderToStaticMarkup(<PricingPage />);
  expect(html).toContain("Founder Kit helps you interview customers");
  expect(html).toContain("seven editable templates and a cost estimator");
  expect(html).toContain("Featured Week gives your published profile 7 days");
  expect(html).toContain('href="https://payhip.com/b/g5MGy"');
  expect(html).toContain("Rs 799");
});
