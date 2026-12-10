import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseImages } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Public REST search endpoint (Meilisearch-compatible response shape).
 * GET /api/products?q=robe&category=mode-textiles&min=10&max=100&page=1&limit=12
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category") ?? "";
  const vendor = searchParams.get("vendor") ?? "";
  const min = Number(searchParams.get("min") ?? 0);
  const max = Number(searchParams.get("max") ?? 0);
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") ?? 12)));
  const sort = searchParams.get("sort") ?? "popular";

  const cat = category ? await prisma.category.findUnique({ where: { slug: category }, include: { children: true } }) : null;
  const shop = vendor ? await prisma.vendor.findUnique({ where: { slug: vendor } }) : null;

  const where = {
    status: "ACTIVE",
    ...(q ? { OR: [{ name: { contains: q } }, { description: { contains: q } }, { brand: { contains: q } }] } : {}),
    ...(cat ? { categoryId: { in: [cat.id, ...cat.children.map((c) => c.id)] } } : {}),
    ...(shop ? { vendorId: shop.id } : {}),
    ...(min > 0 || max > 0 ? { price: { ...(min > 0 ? { gte: min } : {}), ...(max > 0 ? { lte: max } : {}) } } : {}),
  };

  const orderBy =
    sort === "new" ? { createdAt: "desc" as const } : sort === "price-asc" ? { price: "asc" as const } : sort === "price-desc" ? { price: "desc" as const } : { sold: "desc" as const };

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({ where, orderBy, skip: (page - 1) * limit, take: limit, include: { vendor: true, category: true } }),
  ]);

  const res = NextResponse.json({
    hits: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      price: p.price,
      comparePrice: p.comparePrice,
      currency: "EUR",
      stock: p.stock,
      rating: p.rating,
      reviewCount: p.reviewCount,
      images: parseImages(p.images),
      brand: p.brand,
      category: { name: p.category.name, slug: p.category.slug },
      vendor: { name: p.vendor.shopName, slug: p.vendor.slug },
      url: `/products/${p.slug}`,
    })),
    totalHits: total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    engine: "sql-fallback",
  });
  res.headers.set("Cache-Control", "public, s-maxage=30, stale-while-revalidate=120");
  return res;
}
