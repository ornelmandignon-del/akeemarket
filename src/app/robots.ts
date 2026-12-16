import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/site-settings";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = process.env.AKEE_NEXT_PUBLIC_URL ?? "http://localhost:3000";
  const settings = await getSiteSettings();

  // Le réglage « Autoriser l'indexation » de l'admin coupe tout le site.
  if (settings.robotsIndex === "false") {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }

  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/vendor", "/account", "/checkout", "/api"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
