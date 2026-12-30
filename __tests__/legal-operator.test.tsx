import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { OperatorDetails } from "@/components/content/OperatorDetails";
import { GrievanceOfficer } from "@/components/content/GrievanceOfficer";

it("shows the confirmed operator and grievance contact", () => {
  expect(renderToStaticMarkup(<OperatorDetails />)).toContain("Anshkosh · Rinu Jacob Cherian · Hyderabad, India");
  const officer = renderToStaticMarkup(<GrievanceOfficer />);
  expect(officer).toContain("Rinu Jacob Cherian, Founder");
  expect(officer).toContain('href="mailto:hello@anshkosh.com"');
});
