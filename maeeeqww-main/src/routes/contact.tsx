import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Mail, Phone, Clock, Check } from "lucide-react";
import { useState } from "react";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Jhakkas Fashion" },
      { name: "description", content: "Get in touch with Jhakkas. We'd love to hear from you." },
      { property: "og:title", content: "Contact — Jhakkas" },
      { property: "og:description", content: "Get in touch with Jhakkas." },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const { settings } = useSiteSettings();

  const email = getSetting(settings, "contact_email", "hello@jhakkas.com");
  const phone = getSetting(settings, "contact_phone", "+880 1700-000-000");
  const hours = getSetting(settings, "contact_hours", "Sat - Thu: 10AM - 9PM");
  const whatsapp = getSetting(settings, "contact_whatsapp", "8801700000000");
  const eyebrow = getSetting(settings, "contact_eyebrow", "Get in Touch");
  const title = getSetting(settings, "contact_title", "Contact Us");
  const subtitle = getSetting(
    settings,
    "contact_subtitle",
    "We'd love to hear from you. Reach out for any questions or feedback.",
  );
  const sectionTitle = getSetting(settings, "contact_section_title", "Reach Out");
  const emailLabel = getSetting(settings, "contact_email_label", "Email");
  const phoneLabel = getSetting(settings, "contact_phone_label", "Phone");
  const hoursLabel = getSetting(settings, "contact_hours_label", "Hours");
  const formTitle = getSetting(settings, "contact_form_title", "Send a Message");
  const formNote = getSetting(
    settings,
    "contact_form_note",
    "Your message opens in WhatsApp for instant delivery.",
  );
  const submitLabel = getSetting(settings, "contact_submit_label", "Send Message");

  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formMessage.trim()) return;

    // Compose a message and open WhatsApp / mail fallback so the customer's
    // message reliably reaches the store.
    const text =
      `New enquiry from ${formName}\n` +
      (formEmail ? `Email: ${formEmail}\n` : "") +
      (formPhone ? `Phone: ${formPhone}\n` : "") +
      `\n${formMessage}`;

    const wa = `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(wa, "_blank", "noopener,noreferrer");

    setSent(true);
    setFormName("");
    setFormEmail("");
    setFormPhone("");
    setFormMessage("");
    setTimeout(() => setSent(false), 4000);
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <section className="pt-24 md:pt-28 pb-12 bg-cream">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="eyebrow text-gold mb-3">{eyebrow}</p>
          <h1 className="display-xl text-foreground mb-4">{title}</h1>
          <p className="text-sm text-muted-foreground max-w-lg mx-auto font-light">{subtitle}</p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20 md:py-28">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
          {/* Contact Info */}
          <div>
            <h2 className="display-md text-foreground mb-8">{sectionTitle}</h2>
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-beige flex items-center justify-center flex-shrink-0">
                  <Mail size={16} className="text-gold" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">{emailLabel}</p>
                  <a
                    href={`mailto:${email}`}
                    className="text-sm text-muted-foreground hover:text-gold transition-colors"
                  >
                    {email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-beige flex items-center justify-center flex-shrink-0">
                  <Phone size={16} className="text-gold" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">{phoneLabel}</p>
                  <a
                    href={`tel:${phone.replace(/\s/g, "")}`}
                    className="text-sm text-muted-foreground hover:text-gold transition-colors"
                  >
                    {phone}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-beige flex items-center justify-center flex-shrink-0">
                  <Clock size={16} className="text-gold" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground mb-1">{hoursLabel}</p>
                  <p className="text-sm text-muted-foreground">{hours}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div>
            <h2 className="display-md text-foreground mb-8">{formTitle}</h2>
            {sent && (
              <div className="mb-5 p-4 bg-gold/10 border border-gold/30 flex items-center gap-3">
                <Check size={16} className="text-gold flex-shrink-0" />
                <p className="text-sm text-foreground font-light">
                  Your message is being sent via WhatsApp. We'll reply soon.
                </p>
              </div>
            )}
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">Name *</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">Email</label>
                <input
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  placeholder="your@email.com"
                />
              </div>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">Phone</label>
                <input
                  type="tel"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors"
                  placeholder="+880 1XXX-XXX-XXX"
                />
              </div>
              <div>
                <label className="eyebrow text-muted-foreground mb-2 block">Message *</label>
                <textarea
                  rows={5}
                  value={formMessage}
                  onChange={(e) => setFormMessage(e.target.value)}
                  required
                  className="w-full px-4 py-3 bg-transparent border border-border text-sm focus:outline-none focus:border-gold transition-colors resize-none"
                  placeholder="How can we help?"
                />
              </div>
              <button type="submit" className="btn-luxury w-full">
                {submitLabel}
              </button>
              <p className="text-[11px] text-muted-foreground text-center">{formNote}</p>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
