import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import LaunchPartnerResources from "@/components/launch/LaunchPartnerResources";
import { PARTNER_LINKS } from "@/lib/partner-links";

describe("launch partner resources", () => {
  it("shows both partner actions with disclosures and safe referral attributes", () => {
    const html = renderToStaticMarkup(<LaunchPartnerResources />);
    expect(html).toContain("Launch resources");
    expect(html).toContain(PARTNER_LINKS.peerpush);
    expect(html).toContain(PARTNER_LINKS.workspace);
    expect(html.match(/rel="sponsored noopener"/g)).toHaveLength(2);
    expect(html.match(/target="_blank"/g)).toHaveLength(2);
    expect(html).toContain("Affiliate link: Anshkosh may earn a commission");
    expect(html).toContain("Referral link: Anshkosh may earn a reward");
  });
});
