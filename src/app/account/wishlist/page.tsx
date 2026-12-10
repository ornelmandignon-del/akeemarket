import Link from "next/link";
import { Heart } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { AccountShell } from "@/components/account-shell";
import { ProductCard } from "@/components/product-card";
import { EmptyState } from "@/components/ui";

export const metadata = { title: "Ma wishlist" };

export default async function WishlistPage() {
  const session = await requireUser(undefined, "/account/wishlist");
  const items = await prisma.wishlist.findMany({ where: { userId: session.id }, include: { product: { include: { vendor: true } } }, orderBy: { createdAt: "desc" } });
  const available = items.filter((i) => i.product.status === "ACTIVE");

  return (
    <AccountShell title="Ma wishlist" subtitle={`${available.length} produit(s) sauvegardé(s)`}>
      {available.length === 0 ? (
        <EmptyState icon={<Heart className="h-6 w-6" />} title="Votre wishlist est vide" description="Cliquez sur le cœur d'un produit pour le retrouver ici." action={<Link href="/products" className="btn-primary">Explorer le catalogue</Link>} />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {available.map((w) => (
            <ProductCard key={w.id} product={w.product} back="/account/wishlist" wishlisted />
          ))}
        </div>
      )}
    </AccountShell>
  );
}
