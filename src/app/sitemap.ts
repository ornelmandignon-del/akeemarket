import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Use the configured public URL only when it is not a local address.
  const configured = (process.env.AKEE_NEXT_PUBLIC_URL ?? "").trim().replace(/\/$/, "");
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  const base = configured && !/^https?:\/\/(localhost|127\.)/.test(configured) ? configured : vercelHost ? `https://${vercelHost}` : configured || "http://localhost:3000";
  const [products, vendors, categories] = await Promise.all([
    prisma.product.findMany({ where: { status: "ACTIVE" }, select: { slug: true, updatedAt: true } }),
    prisma.vendor.findMany({ where: { status: "APPROVED" }, select: { slug: true } }),
    prisma.category.findMany({ select: { slug: true } }),
  ]);

  const staticRoutes = ["", "/products", "/categories", "/vendors", "/blog", "/faq", "/about", "/contact", "/help", "/become-a-seller", "/legal/cgu", "/legal/cgv", "/legal/confidentialite", "/legal/mentions"];

  return [
    ...staticRoutes.map((r) => ({ url: `${base}${r}`, lastModified: new Date(), changeFrequency: "weekly" as const, priority: r === "" ? 1 : 0.7 })),
    ...categories.map((c) => ({ url: `${base}/products?category=${c.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...vendors.map((v) => ({ url: `${base}/vendors/${v.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "daily" as const, priority: 0.8 })),
  ];
}
