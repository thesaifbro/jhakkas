import { createFileRoute } from "@tanstack/react-router";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import lookbook1 from "@/assets/lookbook-1.jpg";
import lookbook2 from "@/assets/lookbook-2.jpg";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Jhakkas Fashion" },
      {
        name: "description",
        content:
          "Discover the story behind Jhakkas — a modern luxury fashion brand committed to exceptional craftsmanship.",
      },
      { property: "og:title", content: "About — Jhakkas" },
      { property: "og:description", content: "Discover the story behind Jhakkas." },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { settings } = useSiteSettings();

  const eyebrow = getSetting(settings, "about_eyebrow", "Our Story");
  const title = getSetting(settings, "about_title", "About Jhakkas");
  const subtitle = getSetting(
    settings,
    "about_subtitle",
    "Where timeless craftsmanship meets modern luxury.",
  );
  const story1Title = getSetting(settings, "about_story1_title", "Crafted with Purpose");
  const story1Body = getSetting(
    settings,
    "about_story1_body",
    "Born from a vision to make fashion accessible without compromise, Jhakkas represents the new standard of modern luxury. Every stitch, every fabric, every detail is chosen with intention. We source the finest materials from around the world and work with master artisans who share our obsession with quality. The result is clothing that doesn't just look exceptional — it feels it.",
  );
  const stat1 = getSetting(settings, "about_stat1_value", "100%");
  const stat1Label = getSetting(settings, "about_stat1_label", "Quality Fabrics");
  const stat2 = getSetting(settings, "about_stat2_value", "50K+");
  const stat2Label = getSetting(settings, "about_stat2_label", "Happy Customers");
  const stat3 = getSetting(settings, "about_stat3_value", "2023");
  const stat3Label = getSetting(settings, "about_stat3_label", "Founded");
  const promiseTitle = getSetting(settings, "about_promise_title", "Our Promise");
  const aboutImg1 = getSetting(settings, "about_image_1", "") || lookbook1;
  const aboutImg2 = getSetting(settings, "about_image_2", "") || lookbook2;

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          <div className="img-zoom aspect-[4/5]">
            <img
              src={aboutImg1}
              alt="Jhakkas craftsmanship"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="display-lg text-foreground mb-6">{story1Title}</h2>
            <p className="text-sm text-muted-foreground leading-[1.9] font-light whitespace-pre-line">
              {story1Body}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-6 py-20 md:py-28">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-center">
            <div>
              <p className="font-display text-5xl md:text-6xl text-gold mb-3">{stat1}</p>
              <p className="eyebrow text-primary-foreground/60">{stat1Label}</p>
            </div>
            <div>
              <p className="font-display text-5xl md:text-6xl text-gold mb-3">{stat2}</p>
              <p className="eyebrow text-primary-foreground/60">{stat2Label}</p>
            </div>
            <div>
              <p className="font-display text-5xl md:text-6xl text-gold mb-3">{stat3}</p>
              <p className="eyebrow text-primary-foreground/60">{stat3Label}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-20 md:py-28">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center">
          <div className="md:order-2 img-zoom aspect-[4/5]">
            <img
              src={aboutImg2}
              alt="Quality materials"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:order-1">
            <h2 className="display-lg text-foreground mb-8">{promiseTitle}</h2>
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-medium text-foreground mb-2 font-display">
                  Uncompromising Quality
                </h3>
                <p className="text-sm text-muted-foreground leading-[1.9] font-light">
                  Every garment undergoes rigorous quality checks before earning the Jhakkas label.
                </p>
              </div>
              <div>
                <h3 className="text-base font-medium text-foreground mb-2 font-display">
                  Sustainable Luxury
                </h3>
                <p className="text-sm text-muted-foreground leading-[1.9] font-light">
                  We believe luxury and sustainability go hand in hand. Our practices reflect that
                  commitment.
                </p>
              </div>
              <div>
                <h3 className="text-base font-medium text-foreground mb-2 font-display">
                  Made for You
                </h3>
                <p className="text-sm text-muted-foreground leading-[1.9] font-light">
                  Our designs are created for real life — versatile, comfortable, and effortlessly
                  stylish.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
