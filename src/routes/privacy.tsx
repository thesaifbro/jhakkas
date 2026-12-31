import { createFileRoute } from "@tanstack/react-router";
import { InfoPage } from "@/components/InfoPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Jhakkas" },
      {
        name: "description",
        content: "How Jhakkas collects, uses and protects your personal information.",
      },
      { property: "og:title", content: "Privacy Policy — Jhakkas" },
      {
        property: "og:description",
        content: "How Jhakkas collects, uses and protects your personal information.",
      },
    ],
  }),
  component: () => (
    <InfoPage
      titleKey="page_privacy_title"
      defaultTitle="Privacy Policy"
      eyebrowKey="page_privacy_eyebrow"
      defaultEyebrow="Your Privacy"
      bodyKey="page_privacy_body"
      defaultBody={`Last updated: 2026

At Jhakkas, your privacy matters. This policy explains what we collect, how we use it, and the choices you have.

1. Information we collect
• Account info — name, email, phone, shipping address you provide at signup or checkout.
• Order info — items purchased, payment method (we never store full card numbers), delivery details.
• Device info — browser, IP address, and basic analytics so the site works smoothly.

2. How we use your information
• To process and deliver your orders
• To send order confirmations, shipping updates and (only if you opt in) marketing
• To improve our products, the website experience, and customer support
• To prevent fraud and keep your account secure

3. Sharing
We never sell your personal data. We share only with trusted partners that help us run the store — payment processors (bKash, Nagad), delivery couriers, and email providers — and only the minimum needed to complete the service.

4. Your rights
You can request a copy of your data, ask us to correct it, or delete your account at any time. Just message us on WhatsApp or email and we'll handle it within 7 business days.

5. Cookies and advertising measurement
We use essential storage to keep you logged in and remember your cart. If enabled by the store and you allow advertising cookies, Meta Pixel may measure page views, product views, cart activity, checkout starts, and completed purchases to evaluate ads. You can decline or change your choice using Privacy choices on the site. We do not send your name, email, or phone number through these Pixel events.

6. Contact
Questions about privacy? Reach out via the Contact page or WhatsApp — we're happy to help.`}
    />
  ),
});
