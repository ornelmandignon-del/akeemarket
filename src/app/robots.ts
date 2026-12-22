import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/lib/site-settings";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // Use the configured public URL only when it is not a local address.
  const configured = (process.env.AKEE_NEXT_PUBLIC_URL ?? "").trim().replace(/\/$/, "");
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  const base = configured && !/^https?:\/\/(localhost|127\.)/.test(configured) ? configured : vercelHost ? `https://${vercelHost}` : configured || "http://localhost:3000";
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
