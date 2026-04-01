import { stripNulls } from "../field-access.js";
import { formatPhoneE164 } from "../../utils/phone-format.js";

export function buildContactPageSchema(
  pageUrl: string,
  businessName: string | null,
  metaDescription: string | null,
  phone: string | null,
): Record<string, unknown> | null {
  const formattedPhone = formatPhoneE164(phone);

  return stripNulls({
    "@type": "ContactPage",
    "@id": `${pageUrl}#contact`,
    url: pageUrl,
    name: businessName ? `Contact ${businessName}` : undefined,
    description: metaDescription ?? undefined,
    mentions: formattedPhone ? {
      "@type": "ContactPoint",
      contactType: "Customer support",
      telephone: formattedPhone,
    } : undefined,
    potentialAction: {
      "@type": "ScheduleAction",
      name: "Schedule a Free Consultation",
      description: "Submit our online contact form to schedule an appointment.",
      target: {
        "@type": "EntryPoint",
        url: `${pageUrl}#ContactForm`,
      },
    },
  });
}
