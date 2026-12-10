import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.AKEE_NEXT_PUBLIC_URL ?? "http://localhost:3000";
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/vendor", "/account", "/checkout", "/api"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
