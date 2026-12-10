import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { ProductForm } from "@/components/product-form";

export const metadata = { title: "Nouveau produit" };

export default async function NewProductPage(props: { searchParams: Promise<{ error?: string }> }) {
  const searchParams = await props.searchParams;
  await getVendorContext();
  const categories = await prisma.category.findMany({ where: { parentId: null }, include: { children: true }, orderBy: { position: "asc" } });

  return (
    <VendorShell title="Nouveau produit" subtitle="Publiez un article dans votre boutique.">
      <ProductForm categories={categories} error={searchParams.error} />
    </VendorShell>
  );
}
