import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { ProductForm } from "@/components/product-form";

export default async function EditProductPage(
  props: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string; error?: string }> }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { vendor } = await getVendorContext();
  const product = await prisma.product.findFirst({ where: { id: params.id, vendorId: vendor.id } });
  if (!product) notFound();
  const categories = await prisma.category.findMany({ where: { parentId: null }, include: { children: true }, orderBy: { position: "asc" } });

  return (
    <VendorShell title="Modifier le produit" subtitle={product.name}>
      <Link href={`/products/${product.slug}`} className="mb-4 inline-block text-sm text-brand-600 hover:underline dark:text-brand-300">Voir la fiche publique →</Link>
      <ProductForm categories={categories} product={product} saved={!!searchParams.saved} error={searchParams.error} />
    </VendorShell>
  );
}
