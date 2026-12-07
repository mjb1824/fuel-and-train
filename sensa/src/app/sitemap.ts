import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { hubs } from "@/content/hubs";
import { legalDocs } from "@/content/legal";
import { listLessons } from "@/lib/services/content";
import { listExperts } from "@/lib/services/admin";

/** Public, published pages only. Member, admin and draft content is never listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = brand.siteUrl;
  const staticPaths = ["", "/about", "/how-it-works", "/programs", "/learn", "/experts", "/pricing", "/research", "/journal", "/faq", "/for-professionals", "/partner-resources", "/contact"];
  const [articles, experts] = await Promise.all([listLessons({ channel: "journal" }, { preview: false }), listExperts()]);
  return [
    ...staticPaths.map((p) => ({ url: `${base}${p}`, alternates: { languages: { en: `${base}${p}` } } })),
    ...hubs.map((h) => ({ url: `${base}/learn/${h.slug}` })),
    ...legalDocs.map((d) => ({ url: `${base}/legal/${d.slug}` })),
    ...articles.map((a) => ({ url: `${base}/journal/${a.slug}`, lastModified: a.lastReviewedAt ?? undefined })),
    ...experts.filter((e) => !e.isPlaceholder).map((e) => ({ url: `${base}/experts/${e.slug}` })),
  ];
}
