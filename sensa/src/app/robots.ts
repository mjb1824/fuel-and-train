import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (env.demoMode) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/app", "/admin", "/expert", "/partner", "/onboarding", "/invite", "/api", "/signin", "/register"] }],
    sitemap: `${brand.siteUrl}/sitemap.xml`,
  };
}
