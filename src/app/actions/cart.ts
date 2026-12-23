"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { readCart, writeCart, CART_COOKIE, COUPON_COOKIE, getCartDetails, applyCouponToTotals } from "@/lib/cart";
import { getSession } from "@/lib/auth";
import { resolveBankTransferPayment } from "@/lib/bank-transfer";
import { orderNumber } from "@/lib/utils";
import { sendOrderConfirmationEmail } from "@/lib/mail";
import { takeStock, takeVariantStock } from "@/lib/stock";

class OutOfStockError extends Error {}

const MAX_QTY = 20;

export async function addToCartAction(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const variantId = String(formData.get("variantId") ?? "") || undefined;
  const qty = Math.max(1, Math.min(MAX_QTY, Number(formData.get("qty") ?? 1)));
  const back = String(formData.get("back") ?? "/cart");
  if (!productId) redirect(back);

  const product = await prisma.product.findUnique({ where: { id: productId }, include: { variants: true } });
  if (!product || product.status !== "ACTIVE") redirect(`${back}?error=indisponible`);

  const variant = variantId ? product.variants.find((v) => v.id === variantId) : undefined;
  // A product without variants is sold from its own stock, so the check must
  // apply to it too: no line goes in the cart when the stock is zero.
  const stock = variant ? variant.stock : product.stock;
  if (stock <= 0) redirect(`${back}?error=stock`);
  // Quantité inconnue (fiche importée) : la disponibilité suffit, pas de plafond de 25.
  const cap = variant || product.stockTracked ? stock : MAX_QTY;

  const cart = await readCart();
  const line = cart.find((l) => l.productId === productId && (l.variantId ?? "") === (variantId ?? ""));
  if (line) line.qty = Math.min(MAX_QTY, cap, line.qty + qty);
  else cart.push({ productId, variantId, qty: Math.min(cap, qty) });
  await writeCart(cart);
  revalidatePath("/", "layout");
  if (String(formData.get("mode") ?? "") === "buy") redirect("/checkout");
  redirect(`/cart?added=1`);
}

export async function updateQtyAction(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const variantId = String(formData.get("variantId") ?? "") || undefined;
  const qty = Number(formData.get("qty") ?? 1);
  const product = await prisma.product.findUnique({ where: { id: productId }, include: { variants: true } });
  const variant = variantId ? product?.variants.find((v) => v.id === variantId) : undefined;
  const inStock = variant ? variant.stock : (product?.stock ?? 0);
  const cap = variant || product?.stockTracked ? inStock : MAX_QTY;
  let cart = await readCart();
  if (qty <= 0 || inStock <= 0) cart = cart.filter((l) => !(l.productId === productId && (l.variantId ?? "") === (variantId ?? "")));
  else cart = cart.map((l) => (l.productId === productId && (l.variantId ?? "") === (variantId ?? "") ? { ...l, qty: Math.min(MAX_QTY, qty, cap) } : l));
  await writeCart(cart);
  revalidatePath("/cart");
  revalidatePath("/checkout");
  redirect("/cart");
}

export async function removeFromCartAction(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  const variantId = String(formData.get("variantId") ?? "") || undefined;
  await writeCart((await readCart()).filter((l) => !(l.productId === productId && (l.variantId ?? "") === (variantId ?? ""))));
  revalidatePath("/cart");
  revalidatePath("/checkout");
  redirect("/cart");
}

export async function applyCouponAction(formData: FormData) {
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) redirect("/cart");
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active || coupon.usedCount >= coupon.usageLimit || (coupon.expiresAt && coupon.expiresAt < new Date())) {
    redirect("/cart?coupon=invalid");
  }
  (await cookies()).set(COUPON_COOKIE, code, { path: "/", maxAge: 3600, sameSite: "lax" });
  redirect("/cart?coupon=ok");
}

export async function removeCouponAction() {
  (await cookies()).delete(COUPON_COOKIE);
  redirect("/cart");
}

export async function checkoutAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login?next=/checkout");
  if (!session.verified) redirect("/verify-email?required=1");

  const { lines, totals } = await getCartDetails();
  if (!lines.length) redirect("/cart");

  const withCoupon = await applyCouponToTotals(totals, totals.subtotal);
  // Un seul moyen de paiement : le virement bancaire, s'il est activé dans l'admin.
  const payment = await resolveBankTransferPayment(String(formData.get("paymentMethod") ?? ""));
  if (!payment.ok) redirect("/checkout?error=virement");
  const method = payment.method;
  const shippingAddress = {
    fullName: String(formData.get("fullName") ?? session.name),
    phone: String(formData.get("phone") ?? ""),
    line1: String(formData.get("line1") ?? ""),
    line2: String(formData.get("line2") ?? ""),
    city: String(formData.get("city") ?? ""),
    postalCode: String(formData.get("postalCode") ?? ""),
    country: String(formData.get("country") ?? "France"),
  };
  if (!shippingAddress.line1 || !shippingAddress.city || !shippingAddress.postalCode) {
    redirect("/checkout?error=adresse");
  }
  const shippingChoice = String(formData.get("shipping") ?? "standard");
  const expressFee = shippingChoice === "express" ? 6.9 : 0;

  const itemsData = await Promise.all(
    lines.map(async (l) => {
      const vendor = await prisma.vendor.findUnique({ where: { id: l.vendorId } });
      return {
        productId: l.productId,
        variantId: l.variantId ?? null,
        vendorId: l.vendorId,
        productName: l.name,
        productImage: l.image,
        qty: l.qty,
        price: l.price,
        commission: Math.round(l.price * l.qty * ((vendor?.commission ?? 10) / 100)),
      };
    })
  );
  // Take the stock and create the order in one transaction. Each decrement is
  // conditional, so the last unit cannot be sold twice.
  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      for (const l of lines) {
        if (!(await takeStock(tx, l.productId, l.qty))) throw new OutOfStockError();
        if (l.variantId && !(await takeVariantStock(tx, l.variantId, l.qty))) throw new OutOfStockError();
      }
      return tx.order.create({
        data: {
          number: orderNumber(),
          userId: session.id,
          status: "PENDING",
          subtotal: withCoupon.subtotal,
          shipping: Math.round(withCoupon.shipping + expressFee),
          tax: withCoupon.tax,
          discount: withCoupon.discount,
          total: Math.round(withCoupon.total + expressFee),
          currency: "EUR",
          shippingAddress: JSON.stringify(shippingAddress),
          paymentMethod: method,
          paymentStatus: "PENDING",
          couponCode: withCoupon.coupon?.code ?? null,
          items: { create: itemsData },
        },
      });
    });
  } catch (error) {
    if (error instanceof OutOfStockError) redirect("/cart?error=stock");
    throw error;
  }

  // Virement bancaire : la commande reste en attente tant que le paiement n'est pas reçu.
  for (const vendorId of new Set(lines.map((l) => l.vendorId))) {
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId }, include: { user: true } });
    if (!vendor) continue;
    const count = lines.filter((l) => l.vendorId === vendorId).length;
    await prisma.notification.create({
      data: {
        userId: vendor.userId,
        type: "ORDER",
        title: "Nouvelle commande à préparer",
        content: `${order.number} · ${count} article(s) · en attente de virement`,
        link: "/vendor/orders",
      },
    });
  }
  await prisma.notification.create({
    data: { userId: session.id, type: "ORDER", title: `Commande ${order.number} enregistrée`, content: "En attente de virement bancaire.", link: `/account/orders/${order.id}` },
  });
  // Email de confirmation avec les coordonnées bancaires (réglages serveur).
  await sendOrderConfirmationEmail(session.email, session.name, order.number, order.total);
  // 1 point per euro spent: order.total is in cents, so divide by 100 first.
  await prisma.user.update({ where: { id: session.id }, data: { loyaltyPoints: { increment: Math.floor(order.total / 100) } } });

  (await cookies()).delete(CART_COOKIE);
  (await cookies()).delete(COUPON_COOKIE);
  revalidatePath("/", "layout");
  redirect(`/checkout/success?order=${order.number}`);
}

export async function clearCartAction() {
  const c = (await cookies()).get(CART_COOKIE)?.value;
  if (c) (await cookies()).delete(CART_COOKIE);
  redirect("/cart");
}
