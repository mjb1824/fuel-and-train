import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "./globals.css";
import { brand } from "@/config/brand";
import { env } from "@/lib/env";
import { DemoBanner } from "@/components/site/DemoBanner";

// Every page reads the session or the database at request time.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(brand.siteUrl),
  title: { default: `${brand.name} — ${brand.tagline}`, template: `%s · ${brand.name}` },
  description: brand.description,
  applicationName: brand.name,
  openGraph: { siteName: brand.name, type: "website", locale: "en" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/", languages: { en: "/", "x-default": "/" } },
  robots: env.demoMode ? { index: false, follow: false } : undefined,
  formatDetection: { telephone: false, email: false },
};

export const viewport: Viewport = {
  themeColor: brand.colors.ivory,
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-dvh">
        <a href="#main" className="sr-only z-50 rounded-full bg-aubergine px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        {env.demoMode && <DemoBanner />}
        {children}
      </body>
    </html>
  );
}
