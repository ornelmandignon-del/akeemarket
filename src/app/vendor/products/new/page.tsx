import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { ProductForm } from "@/components/product-form";

export const metadata = { title: "Nouveau produit" };

export default async function NewProductPage({ searchParams }: { searchParams: { error?: string } }) {
  await getVendorContext();
  const categories = await prisma.category.findMany({ where: { parentId: null }, include: { children: true }, orderBy: { position: "asc" } });

  return (
    <VendorShell title="Nouveau produit" subtitle="Publiez un article dans votre boutique.">
      <ProductForm categories={categories} error={searchParams.error} />
    </VendorShell>
  );
}
