import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getCartDetails, applyCouponToTotals } from "@/lib/cart";
import { getSiteSettings } from "@/lib/site-settings";
import { CheckoutForm } from "@/components/checkout-form";
import { Breadcrumbs } from "@/components/ui";

export const metadata = { title: "Commande" };

export default async function CheckoutPage(props: { searchParams: Promise<{ error?: string }> }) {
  const searchParams = await props.searchParams;
  const { tr } = await getT();
  const session = await requireUser(undefined, "/checkout");
  if (!session.verified) redirect("/verify-email?required=1");

  const { lines, totals } = await getCartDetails();
  if (!lines.length) redirect("/cart");
  const t = await applyCouponToTotals(totals, totals.subtotal);
  const addresses = await prisma.address.findMany({ where: { userId: session.id }, orderBy: { isDefault: "desc" } });
  const settings = await getSiteSettings();

  return (
    <div className="container-page py-8">
      <Breadcrumbs items={[{ label: tr("nav.home"), href: "/" }, { label: tr("cart.title"), href: "/cart" }, { label: tr("checkout.orderTitle") }]} />
      <h1 className="mb-6 font-heading text-2xl font-bold sm:text-3xl">{tr("checkout.finalize")}</h1>
      <CheckoutForm
        lines={lines.map((l) => ({ name: l.name, qty: l.qty, price: l.price, image: l.image, vendorName: l.vendorName }))}
        subtotal={t.subtotal}
        shipping={t.shipping}
        tax={t.tax}
        discount={t.discount}
        total={t.total}
        addresses={addresses}
        userName={session.name}
        bank={{
          enabled: settings.bankTransferEnabled === "true",
          accountHolder: settings.bankAccountHolder,
          bankName: settings.bankName,
          iban: settings.bankIban,
          bic: settings.bankBic,
          instructions: settings.bankTransferInstructions,
        }}
        error={searchParams.error}
      />
    </div>
  );
}
