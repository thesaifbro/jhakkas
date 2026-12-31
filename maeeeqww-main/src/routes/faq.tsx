import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQ — Jhakkas" },
      {
        name: "description",
        content: "Frequently asked questions about Jhakkas products, orders, and shipping.",
      },
    ],
  }),
  component: () => (
    <InfoPage
      titleKey="page_faq_title"
      defaultTitle="Frequently Asked Questions"
      eyebrowKey="page_faq_eyebrow"
      defaultEyebrow="Help Center"
      bodyKey="page_faq_body"
      boldFirstLine
      defaultBody={`How long does shipping take?
1-2 days inside Dhaka, 3-5 days outside Dhaka.

How do I track my order?
You'll get an SMS with the tracking link once your order ships.

What payment methods do you accept?
bKash, Nagad, and cash on delivery.

Are your products true to size?
Yes. Check our size guide for exact measurements.

Can I change my order after placing it?
Yes — message us on WhatsApp within 1 hour of placing the order.

Do you ship internationally?
Not yet — but contact us on WhatsApp and we'll figure something out.`}
    />
  ),
});
