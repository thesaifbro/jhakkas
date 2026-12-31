import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useSiteSettings, getSetting } from "@/hooks/use-site-settings";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export function InfoPage({
  titleKey,
  defaultTitle,
  eyebrowKey,
  defaultEyebrow,
  bodyKey,
  defaultBody,
  boldFirstLine = false,
}: {
  titleKey: string;
  defaultTitle: string;
  eyebrowKey: string;
  defaultEyebrow: string;
  bodyKey: string;
  defaultBody: string;
  boldFirstLine?: boolean;
}) {
  const { settings } = useSiteSettings();
  const title = getSetting(settings, titleKey, defaultTitle);
  const eyebrow = getSetting(settings, eyebrowKey, defaultEyebrow);
  const body = getSetting(settings, bodyKey, defaultBody);

  // For Q&A style: split body into blocks separated by blank lines.
  // First line of each block is rendered bold (the question), the rest as the answer.
  const blocks = boldFirstLine
    ? body
        .split(/\n\s*\n/)
        .map((b) => b.trim())
        .filter(Boolean)
    : [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      <main className="flex-1 pt-32 md:pt-40 pb-20">
        <div className="max-w-3xl mx-auto px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-foreground/60 hover:text-blu transition-colors font-mono-street text-[11px] tracking-[0.18em] uppercase mb-8"
          >
            <ArrowLeft size={14} /> Back home
          </Link>
          <p className="eyebrow text-blu mb-4">{eyebrow}</p>
          <h1 className="display-lg text-foreground mb-10">{title}</h1>
          {boldFirstLine ? (
            <div className="text-foreground/85 leading-relaxed text-[16px] md:text-[17px] tracking-wide font-sans-tight space-y-8">
              {blocks.map((block, idx) => {
                const lines = block.split(/\r?\n/);
                const question = lines[0];
                const answer = lines.slice(1).join("\n").trim();
                return (
                  <div key={idx}>
                    <h3
                      style={{ fontFamily: "var(--font-family-base)" }}
                      className="font-semibold uppercase text-foreground text-[14px] md:text-[15px] mb-3 tracking-[0.12em] leading-snug"
                    >
                      {question}
                    </h3>
                    {answer && <p className="whitespace-pre-line text-foreground/75">{answer}</p>}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="prose-invert text-foreground/85 leading-relaxed text-[16px] md:text-[17px] tracking-wide whitespace-pre-line font-sans-tight">
              {body}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
