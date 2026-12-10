import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getCartDetails, applyCouponToTotals } from "@/lib/cart";
import { CheckoutForm } from "@/components/checkout-form";
import { Alert, Breadcrumbs } from "@/components/ui";

export const metadata = { title: "Commande" };

export default async function CheckoutPage({ searchParams }: { searchParams: { error?: string } }) {
  const session = await requireUser(undefined, "/checkout");
  if (!session.verified) redirect("/verify-email?required=1");

  const { lines, totals } = await getCartDetails();
  if (!lines.length) redirect("/cart");
  const t = await applyCouponToTotals(totals, totals.subtotal);
  const addresses = await prisma.address.findMany({ where: { userId: session.id }, orderBy: { isDefault: "desc" } });

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: "Accueil", href: "/" }, { label: "Panier", href: "/cart" }, { label: "Commande" }]} />
      <h1 className="mb-6 font-heading text-2xl font-bold sm:text-3xl">Finaliser ma commande</h1>
      <CheckoutForm
        lines={lines.map((l) => ({ name: l.name, qty: l.qty, price: l.price, image: l.image, vendorName: l.vendorName }))}
        subtotal={t.subtotal}
        shipping={t.shipping}
        tax={t.tax}
        discount={t.discount}
        total={t.total}
        addresses={addresses}
        userName={session.name}
        error={searchParams.error}
      />
      <div className="mt-6"><Alert tone="info">Commande de démonstration : le paiement est simulé, aucune carte n&apos;est débitée.</Alert></div>
    </div>
  );
}
