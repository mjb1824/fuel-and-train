/**
 * Central brand configuration. SENSA is a provisional name: change it here and
 * every page, email template, metadata tag and the PWA manifest follow.
 */
export const brand = {
  name: "SENSA",
  legalEntity: "SENSA (company name to be confirmed)",
  tagline: "Understand your body. Reconnect with yourself.",
  altMessages: [
    "Comfort. Confidence. Connection.",
    "Your body, at your pace.",
    "A better relationship with your body starts here.",
    "Pelvic health, explained differently.",
    "More understanding. More confidence. More connection.",
    "A new approach to intimate wellbeing.",
  ],
  description:
    "Expert-led education and guided experiences to help you understand pelvic pain, explore your body and reconnect with comfort, confidence and pleasure.",
  supportEmail: "support@example.com",
  privacyEmail: "privacy@example.com",
  professionalsEmail: "professionals@example.com",
  /** Used for canonical URLs, sitemap and Open Graph. Override with NEXT_PUBLIC_SITE_URL. */
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Discreet sender name used on every email and notification. */
  discreetSenderName: "SENSA",
  colors: {
    ivory: "#FAF7F2",
    cream: "#F1E9DF",
    lavender: "#C2AFCA",
    plum: "#785E72",
    aubergine: "#49384B",
    terracotta: "#CB9785",
    sage: "#A7B5A0",
    text: "#302A30",
    textMuted: "#746B73",
    white: "#FFFFFF",
  },
  minimumAge: 18,
} as const;

export type Brand = typeof brand;
