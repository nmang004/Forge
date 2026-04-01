import { describe, it, expect } from "vitest";
import { BusinessInfoHandler } from "../../handlers/business-info.js";

describe("BusinessInfoHandler", () => {
  it("extracts business name from h1", () => {
    const handler = new BusinessInfoHandler();
    handler.onH1Element({} as Element);
    handler.onH1Text({ text: "Acme Pest Control" } as unknown as Text);
    handler.finalizeH1();

    const results = handler.getResults();
    expect(results["businessName"]?.value).toBe("Acme Pest Control");
    expect(results["businessName"]?.confidence).toBe(0.85);
  });

  it("captures h1 text across multiple text nodes (inline elements)", () => {
    const handler = new BusinessInfoHandler();
    handler.onH1Element({} as Element);
    handler.onH1Text({ text: "Smith " } as unknown as Text);
    handler.onH1Text({ text: "& Associates" } as unknown as Text);
    handler.finalizeH1();

    const results = handler.getResults();
    expect(results["businessName"]?.value).toBe("Smith & Associates");
  });

  it("extracts phone from tel: link", () => {
    const handler = new BusinessInfoHandler();
    handler.onTelLink({
      getAttribute: (name: string) => name === "href" ? "tel:+15551234567" : null,
    } as unknown as Element);

    const results = handler.getResults();
    expect(results["phone"]?.value).toBe("+15551234567");
    expect(results["phone"]?.confidence).toBe(0.85);
  });

  it("extracts address from <address> tag", () => {
    const handler = new BusinessInfoHandler();
    handler.onAddressElement({} as Element);
    handler.onAddressText({ text: "123 Main St, Phoenix, AZ 85001" } as unknown as Text);
    handler.finalizeAddress();

    const results = handler.getResults();
    expect(results["streetAddress"]?.value).toBe("123 Main St, Phoenix, AZ 85001");
    expect(results["streetAddress"]?.confidence).toBe(0.85);
  });

  it("extracts phone from footer text pattern", () => {
    const handler = new BusinessInfoHandler();
    handler.onFooterElement({} as Element);
    handler.onFooterText({ text: "Call us: (555) 987-6543 | Open Mon-Fri" } as unknown as Text);
    handler.finalizeFooter();

    const results = handler.getResults();
    expect(results["phone"]?.value).toBe("(555) 987-6543");
    expect(results["phone"]?.confidence).toBe(0.55);
  });

  it("tel: link takes priority over footer text pattern", () => {
    const handler = new BusinessInfoHandler();
    handler.onTelLink({
      getAttribute: (name: string) => name === "href" ? "tel:5551111111" : null,
    } as unknown as Element);
    handler.onFooterElement({} as Element);
    handler.onFooterText({ text: "Call (555) 222-2222" } as unknown as Text);
    handler.finalizeFooter();

    const results = handler.getResults();
    expect(results["phone"]?.value).toBe("5551111111");
  });

  it("extracts og:site_name as fallback business name", () => {
    const handler = new BusinessInfoHandler();
    handler.onOgSiteName({
      getAttribute: (name: string) => name === "content" ? "Acme Corp" : null,
    } as unknown as Element);

    const results = handler.getResults();
    expect(results["businessName"]?.value).toBe("Acme Corp");
    expect(results["businessName"]?.confidence).toBe(0.70);
  });

  it("h1 takes priority over og:site_name", () => {
    const handler = new BusinessInfoHandler();
    handler.onH1Element({} as Element);
    handler.onH1Text({ text: "H1 Name" } as unknown as Text);
    handler.finalizeH1();
    handler.onOgSiteName({
      getAttribute: (name: string) => name === "content" ? "OG Name" : null,
    } as unknown as Element);

    const results = handler.getResults();
    expect(results["businessName"]?.value).toBe("H1 Name");
  });
});
