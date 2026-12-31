import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import PrivacyPage from "../app/(public)/privacy/page";

it("discloses booking and security-check data in the live notice", () => {
  const notice = renderToStaticMarkup(<PrivacyPage />);
  expect(notice).toContain("Calendly receives your name, email and booking answers");
  expect(notice).toContain("Cloudflare Turnstile receives browser and request information, including your IP address");
  expect(notice).toContain("Updated 31 December 2026");
});
