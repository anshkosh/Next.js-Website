import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import TermsPage from "@/app/(public)/terms/page";

it("includes the policy reminder and links the privacy notice", () => {
  const html = renderToStaticMarkup(<TermsPage />);
  expect(html).toContain("Policy and safety reminders");
  expect(html).toContain("immediately suspend access or remove or disable the content");
  expect(html).toContain("Where the law requires an offence to be reported");
  expect(html).toContain('href="/privacy"');
});
