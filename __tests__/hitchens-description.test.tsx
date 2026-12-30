import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import HitchensDescription from "@/components/startup/HitchensDescription";

describe("Hitchens store links", () => {
  it("links only the verified store URLs and preserves surrounding text", () => {
    const apple = "https://apps.apple.com/in/app/hitchens-ai-dating-coach/id6835961158";
    const google = "https://play.google.com/store/apps/details?id=com.hitchens.dating";
    const html = renderToStaticMarkup(<HitchensDescription description={`iPhone: ${apple}\nAndroid: ${google}\nhttps://example.com`} />);
    expect(html).toContain(`href="${apple}"`);
    expect(html).toContain(`href="${google}"`);
    expect(html.match(/<a /g)).toHaveLength(2);
    expect(html).toContain("https://example.com");
  });
});
