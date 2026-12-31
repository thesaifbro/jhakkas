import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";

export const Route = createFileRoute("/shipping")({
  head: () => ({
    meta: [
      { title: "Shipping — Jhakkas" },
      {
        name: "description",
        content: "Shipping information, delivery times and rates for Jhakkas orders.",
      },
    ],
  }),
  component: () => (
    <InfoPage
      titleKey="page_shipping_title"
      defaultTitle="Shipping Info"
      eyebrowKey="page_shipping_eyebrow"
      defaultEyebrow="Delivery"
      bodyKey="page_shipping_body"
      defaultBody={`We ship nationwide across Bangladesh.

• Inside Dhaka: 1-2 business days — ৳60
• Outside Dhaka: 3-5 business days — ৳120
• Free shipping on orders over ৳5,000

Orders are processed within 24 hours. You'll receive an SMS with tracking once your parcel ships.

For express delivery or international orders, contact us on WhatsApp.`}
    />
  ),
});
