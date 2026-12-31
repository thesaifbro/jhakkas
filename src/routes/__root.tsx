import { Outlet, createRootRoute, HeadContent, Scripts, Link } from "@tanstack/react-router";
import appCss from "../styles.css?url";
import { ThemeProvider } from "@/hooks/use-theme";
import { ChatWidget } from "@/components/ChatWidget";
import { Toaster } from "@/components/ui/sonner";
import { MetaPixelIntegration } from "@/components/MetaPixelIntegration";
import { BackendConnectionGate } from "@/components/BackendConnectionGate";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Jhakkas — Elevate Your Style" },
      {
        name: "description",
        content:
          "Modern fashion brand delivering luxury clothing for the modern individual. Shop curated collections of refined menswear and womenswear.",
      },
      { name: "author", content: "Jhakkas" },
      { property: "og:title", content: "Jhakkas — Elevate Your Style" },
      {
        property: "og:description",
        content:
          "Modern fashion brand delivering luxury clothing for the modern individual. Shop curated collections of refined menswear and womenswear.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:title", content: "Jhakkas — Elevate Your Style" },
      {
        name: "twitter:description",
        content:
          "Modern fashion brand delivering luxury clothing for the modern individual. Shop curated collections of refined menswear and womenswear.",
      },
      {
        property: "og:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/deab2ca7-3efd-4d96-9a78-e0c4b3e3c647",
      },
      {
        name: "twitter:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/attachments/og-images/deab2ca7-3efd-4d96-9a78-e0c4b3e3c647",
      },
    ],
    links: [
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/favicon.png" },
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Anton&family=Archivo+Black&family=Bagel+Fat+One&family=Bebas+Neue&family=Bowlby+One&family=Bowlby+One+SC&family=Bungee&family=Inter+Tight:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&family=Monoton&family=Rubik+Mono+One&family=Squada+One&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <p className="eyebrow text-orng mb-6">Lost in the city</p>
        <h1 className="display-xl text-foreground">404</h1>
        <p className="mt-6 text-sm text-muted-foreground font-light">
          The page you're looking for doesn't exist anymore.
        </p>
        <div className="mt-10">
          <Link to="/" className="btn-street">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  return (
    <ThemeProvider>
      <Outlet />
      <ChatWidget />
      <MetaPixelIntegration />
      <Toaster position="top-center" richColors closeButton />
      <BackendConnectionGate />
    </ThemeProvider>
  );
}
