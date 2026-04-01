import { describe, it, expect } from "vitest";
import { SocialLinksHandler } from "../../handlers/social-links.js";

function makeAnchor(href: string) {
  return {
    getAttribute: (name: string) => name === "href" ? href : null,
  } as unknown as Element;
}

describe("SocialLinksHandler", () => {
  it("extracts Facebook and LinkedIn links", () => {
    const handler = new SocialLinksHandler();
    handler.onAElement(makeAnchor("https://www.facebook.com/acme"));
    handler.onAElement(makeAnchor("https://www.linkedin.com/company/acme"));

    const links = handler.getLinks();
    expect(links).toHaveLength(2);
    expect(links).toContain("https://www.facebook.com/acme");
    expect(links).toContain("https://www.linkedin.com/company/acme");
  });

  it("deduplicates same-domain links", () => {
    const handler = new SocialLinksHandler();
    handler.onAElement(makeAnchor("https://www.facebook.com/acme"));
    handler.onAElement(makeAnchor("https://www.facebook.com/acme/about"));

    const links = handler.getLinks();
    expect(links).toHaveLength(1);
  });

  it("ignores non-social links", () => {
    const handler = new SocialLinksHandler();
    handler.onAElement(makeAnchor("https://example.com/services"));
    handler.onAElement(makeAnchor("/about"));
    handler.onAElement(makeAnchor("https://www.yelp.com/biz/acme"));

    const links = handler.getLinks();
    expect(links).toHaveLength(1);
    expect(links[0]).toContain("yelp.com");
  });

  it("returns null ExtractedField when no social links found", () => {
    const handler = new SocialLinksHandler();
    const result = handler.getResult();
    expect(result.value).toBeNull();
  });

  it("returns JSON-stringified array as ExtractedField", () => {
    const handler = new SocialLinksHandler();
    handler.onAElement(makeAnchor("https://www.facebook.com/acme"));

    const result = handler.getResult();
    expect(result.value).not.toBeNull();
    const parsed = JSON.parse(result.value!);
    expect(parsed).toHaveLength(1);
  });
});
