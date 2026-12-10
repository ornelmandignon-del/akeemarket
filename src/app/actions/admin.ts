"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, audit } from "@/lib/auth";
import { ORDER_STATUS_LABELS, slugify } from "@/lib/utils";
import { closeUnpaidOrder, refundOrderPayment, settleOrderPayment } from "@/lib/orders";
import { updatePayoutStatus } from "@/lib/payouts";
import { sendOrderShippedEmail } from "@/lib/mail";

async function admin() {
  return requireUser(["ADMIN"], "/admin");
}

export async function setUserStatusAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "ACTIVE");
  if (!["ACTIVE", "SUSPENDED", "BANNED"].includes(status) || id === me.id) redirect("/admin/users?error=action");
  await prisma.user.update({ where: { id }, data: { status } });
  await audit(`USER_${status}`, "User", me.id, id);
  revalidatePath("/admin/users");
  redirect("/admin/users?saved=1");
}

export async function setVendorStatusAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "APPROVED");
  const kycStatus = String(formData.get("kycStatus") ?? "VERIFIED");
  const vendor = await prisma.vendor.update({ where: { id }, data: { status, kycStatus } });
  await prisma.notification.create({
    data: {
      userId: vendor.userId,
      type: "SYSTEM",
      title: status === "APPROVED" ? "Boutique validée 🎉" : "Statut boutique mis à jour",
      content: status === "APPROVED" ? "Vous pouvez publier vos produits." : `Nouveau statut : ${status}`,
      link: "/vendor",
    },
  });
  await audit("VENDOR_STATUS", "Vendor", me.id, id, `${status}/${kycStatus}`);
  revalidatePath("/admin/vendors");
  redirect("/admin/vendors?saved=1");
}

export async function saveCategoryAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (!name) redirect("/admin/categories?error=nom");
  const data = {
    name,
    description: String(formData.get("description") ?? "") || null,
    parentId: String(formData.get("parentId") ?? "") || null,
    image: String(formData.get("image") ?? "") || `https://picsum.photos/seed/${slugify(name)}/600/400`,
    position: Number(formData.get("position") ?? 0),
  };
  if (id) await prisma.category.update({ where: { id }, data });
  else {
    let slug = slugify(name);
    if (await prisma.category.findUnique({ where: { slug } })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    await prisma.category.create({ data: { ...data, slug } });
  }
  await audit(id ? "CATEGORY_UPDATED" : "CATEGORY_CREATED", "Category", me.id, id || null);
  revalidatePath("/admin/categories");
  redirect("/admin/categories?saved=1");
}

export async function deleteCategoryAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const products = await prisma.product.count({ where: { categoryId: id } });
  if (products > 0) redirect("/admin/categories?error=produits");
  await prisma.category.delete({ where: { id } });
  await audit("CATEGORY_DELETED", "Category", me.id, id);
  revalidatePath("/admin/categories");
  redirect("/admin/categories?saved=1");
}

export async function moderateProductAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "ACTIVE");
  await prisma.product.update({ where: { id }, data: { status } });
  await audit("PRODUCT_MODERATED", "Product", me.id, id, status);
  revalidatePath("/admin/products");
  redirect("/admin/products?saved=1");
}

export async function updateOrderStatusAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "PENDING");
  const current = await prisma.order.findUnique({ where: { id }, select: { id: true } });
  if (!current) redirect("/admin/orders?error=droit");

  // Cancelling or refunding moves money and stock first: a paid order is
  // refunded, an unpaid one only gets its stock back. Both are safe to repeat.
  let paymentHandled = false;
  if (status === "CANCELLED" || status === "REFUNDED") {
    paymentHandled = await refundOrderPayment(id);
    if (!paymentHandled) paymentHandled = await closeUnpaidOrder(id, status === "REFUNDED" ? "REFUNDED" : "CANCELLED");
  }

  const order = await prisma.order.update({ where: { id }, data: { status }, include: { user: true } });
  await prisma.orderItem.updateMany({ where: { orderId: id }, data: { status } });
  // Payment follows the new status: paid, or cash collected on delivery.
  const codDelivered = status === "DELIVERED" && order.paymentMethod === "COD";
  if (status === "PAID" || codDelivered) paymentHandled = await settleOrderPayment(id);
  // Settlement and refund already send their own message to the customer.
  if (!paymentHandled) {
    await prisma.notification.create({
      data: { userId: order.userId, type: "ORDER", title: `Commande ${order.number} mise à jour`, content: `Statut : ${ORDER_STATUS_LABELS[status] ?? status}`, link: `/account/orders/${id}` },
    });
  }
  if (status === "SHIPPED") {
    await sendOrderShippedEmail(order.user.email, order.user.name, order.number, order.carrier, order.trackingNumber);
  }
  await audit("ORDER_STATUS", "Order", me.id, id, status);
  // A refund or a cancellation puts goods back on sale: refresh the shopfront.
  revalidatePath("/products");
  revalidatePath("/");
  revalidatePath("/admin/orders");
  redirect("/admin/orders?saved=1");
}

export async function saveCouponAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (code.length < 3) redirect("/admin/coupons?error=code");
  const expires = String(formData.get("expiresAt") ?? "");
  const data = {
    code,
    type: String(formData.get("type") ?? "PERCENT") === "FIXED" ? "FIXED" : "PERCENT",
    value: Number(formData.get("value") ?? 0),
    minAmount: Number(formData.get("minAmount") ?? 0),
    usageLimit: Number(formData.get("usageLimit") ?? 100),
    active: String(formData.get("active") ?? "on") === "on",
    expiresAt: expires ? new Date(expires) : null,
  };
  if (id) await prisma.coupon.update({ where: { id }, data });
  else await prisma.coupon.create({ data });
  await audit(id ? "COUPON_UPDATED" : "COUPON_CREATED", "Coupon", me.id, id || code);
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=1");
}

export async function deleteCouponAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  await prisma.coupon.delete({ where: { id } });
  await audit("COUPON_DELETED", "Coupon", me.id, id);
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons?saved=1");
}

export async function saveSettingsAction(formData: FormData) {
  const me = await admin();
  const keys = ["siteName", "tagline", "defaultCommission", "defaultCurrency", "taxRate", "supportEmail"];
  for (const key of keys) {
    const value = String(formData.get(key) ?? "");
    if (value === "") continue;
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  const commission = Number(formData.get("defaultCommission") ?? 10);
  if (commission > 0) {
    await prisma.vendor.updateMany({ where: { commission: 10 }, data: { commission } });
  }
  await audit("SETTINGS_UPDATED", "Setting", me.id, null, `commission=${commission}`);
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function closeTicketAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  await prisma.ticket.update({ where: { id }, data: { status: "CLOSED", reply: String(formData.get("reply") ?? "") || null } });
  await audit("TICKET_CLOSED", "Ticket", me.id, id);
  revalidatePath("/admin/support");
  redirect("/admin/support?saved=1");
}
export async function updatePayoutStatusAction(formData: FormData) {
  const me = await admin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "REQUESTED");
  const ok = await updatePayoutStatus(id, status);
  if (!ok) redirect("/admin/payouts?error=statut");
  await audit("PAYOUT_STATUS", "Transaction", me.id, id, status);
  revalidatePath("/admin/payouts");
  revalidatePath("/vendor/wallet");
  redirect("/admin/payouts?saved=1");
}
