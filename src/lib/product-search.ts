import type { Prisma } from "@prisma/client";

export function normalizeText(value: string | null | undefined): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function tokenizeQuery(q: string): string[] {
  return Array.from(new Set(normalizeText(q).split(" ").filter(Boolean)));
}

export function buildProductSearchText(input: {
  name?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  brand?: string | null;
  category?: string | null;
}): string {
  return normalizeText(
    [input.name, input.shortDescription, input.description, input.brand, input.category]
      .filter(Boolean)
      .join(" ")
  );
}

export type ProductSearchFilters = {
  q?: string;
  categoryIds?: string[];
  vendorId?: string;
  minPrice?: number; // euros
  maxPrice?: number; // euros
  rating?: number;
  inStockOnly?: boolean;
  promoOnly?: boolean;
};

export function buildProductWhere(filters: ProductSearchFilters): Prisma.ProductWhereInput {
  const tokens = tokenizeQuery(filters.q ?? "");
  const where: Prisma.ProductWhereInput = { status: "ACTIVE" };

  if (tokens.length) {
    where.AND = tokens.map((token) => ({
      OR: [
        { searchText: { contains: token } },
        { name: { contains: token } },
        { description: { contains: token } },
        { brand: { contains: token } },
      ],
    }));
  }

  if (filters.categoryIds?.length) where.categoryId = { in: filters.categoryIds };
  if (filters.vendorId) where.vendorId = filters.vendorId;
  if (filters.promoOnly) where.comparePrice = { not: null };
  if (filters.inStockOnly) where.stock = { gt: 0 };
  if (filters.rating) where.rating = { gte: filters.rating };
  if (filters.minPrice != null || filters.maxPrice != null) {
    where.price = {
      ...(filters.minPrice != null ? { gte: Math.round(filters.minPrice * 100) } : {}),
      ...(filters.maxPrice != null ? { lte: Math.round(filters.maxPrice * 100) } : {}),
    };
  }

  return where;
}
