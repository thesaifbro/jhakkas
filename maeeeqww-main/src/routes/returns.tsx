import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";

export const Route = createFileRoute("/returns")({
  head: () => ({
    meta: [
      { title: "Returns & Exchange — Jhakkas" },
      { name: "description", content: "Our 30-day return and exchange policy." },
    ],
  }),
  component: () => (
    <InfoPage
      titleKey="page_returns_title"
      defaultTitle="Returns & Exchange"
      eyebrowKey="page_returns_eyebrow"
      defaultEyebrow="Easy Returns"
      bodyKey="page_returns_body"
      defaultBody={`Not happy with your fit? We've got you.

• 30-day return window from delivery
• Items must be unworn, unwashed, with original tags
• Free exchange for size or colour swap (one swap per order)
• Refund processed within 7 business days after we receive the item

To start a return, message us on WhatsApp with your order number.`}
    />
  ),
});
