import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseImages } from "@/lib/utils";

export const dynamic = "force-dynamic";

function csvCell(v: string | number | null | undefined) {
  const s = String(v ?? "");
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Export comptable : inventaire produits du vendeur (CSV). */
export async function GET() {
  const session = await requireUser(["VENDEUR", "ADMIN"], "/vendor");
  const vendorId = session.vendorId ?? (await prisma.vendor.findFirst({ orderBy: { createdAt: "asc" } }))?.id;
  if (!vendorId) return new Response("Aucune boutique", { status: 400 });

  const products = await prisma.product.findMany({ where: { vendorId }, include: { category: true }, orderBy: { createdAt: "desc" } });
  const header = ["id", "name", "sku_slug", "category", "price", "compare_price", "stock", "sold", "status", "image"];
  const lines = products.map((p) =>
    [p.id, p.name, p.slug, p.category.name, p.price, p.comparePrice, p.stock, p.sold, p.status, parseImages(p.images)[0]].map(csvCell).join(",")
  );
  const csv = [header.join(","), ...lines].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="akeemarket-produits-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
