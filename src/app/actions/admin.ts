"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, audit } from "@/lib/auth";
import { ORDER_STATUS_LABELS, slugify } from "@/lib/utils";
import { closeUnpaidOrder, refundOrderPayment, settleOrderPayment } from "@/lib/orders";
import { updatePayoutStatus } from "@/lib/payouts";
import { sendOrderShippedEmail } from "@/lib/mail";
import { saveUploadedImage } from "@/lib/upload";
import { safeColor, safeGoogleId } from "@/lib/site-settings";

async function admin() {
  return requireUser(["ADMIN"], "/admin");
}

/** Écrit une série de paramètres. Une valeur vide efface la clé. */
async function putSettings(entries: Record<string, string>) {
  for (const [key, value] of Object.entries(entries)) {
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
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
  // Une photo téléversée passe avant l'URL, qui passe avant l'image actuelle.
  const existing = id ? await prisma.category.findUnique({ where: { id } }) : null;
  const uploaded = await saveUploadedImage(formData.get("imageFile"), "categories");
  const imageUrl = String(formData.get("image") ?? "").trim();
  const data = {
    name,
    description: String(formData.get("description") ?? "") || null,
    parentId: String(formData.get("parentId") ?? "") || null,
    image: uploaded || imageUrl || existing?.image || `https://picsum.photos/seed/${slugify(name)}/600/400`,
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
  // Coordonnées du virement bancaire : une valeur vide efface la clé.
  const bankKeys = ["bankAccountHolder", "bankName", "bankIban", "bankBic", "bankTransferInstructions"];
  if (bankKeys.some((key) => formData.has(key))) {
    for (const key of bankKeys) {
      const value = String(formData.get(key) ?? "").trim();
      await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
    }
    await putSettings({ bankTransferEnabled: String(formData.get("bankTransferEnabled") ?? "") === "on" ? "true" : "false" });
  }
  const commission = Number(formData.get("defaultCommission") ?? 10);
  if (commission > 0) {
    await prisma.vendor.updateMany({ where: { commission: 10 }, data: { commission } });
  }
  await audit("SETTINGS_UPDATED", "Setting", me.id, null, `commission=${commission}`);
  revalidatePath("/admin/settings");
  redirect("/admin/settings?saved=1");
}

export async function saveAppearanceAction(formData: FormData) {
  const me = await admin();
  const uploaded = await saveUploadedImage(formData.get("faviconFile"), "brand");
  const entries: Record<string, string> = {
    themeColor: safeColor(String(formData.get("themeColor") ?? "")),
    pwaName: String(formData.get("pwaName") ?? "").trim(),
    pwaShortName: String(formData.get("pwaShortName") ?? "").trim().slice(0, 12),
    pwaDescription: String(formData.get("pwaDescription") ?? "").trim(),
    adminPwaName: String(formData.get("adminPwaName") ?? "").trim(),
    adminPwaShortName: String(formData.get("adminPwaShortName") ?? "").trim().slice(0, 12),
  };
  if (uploaded) entries.favicon = uploaded;
  else {
    const faviconUrl = String(formData.get("favicon") ?? "").trim();
    if (faviconUrl) entries.favicon = faviconUrl;
  }
  await putSettings(entries);
  await audit("SETTINGS_UPDATED", "Setting", me.id, null, "apparence");
  revalidatePath("/", "layout");
  redirect("/admin/appearance?saved=1");
}

export async function saveSeoAction(formData: FormData) {
  const me = await admin();
  const uploaded = await saveUploadedImage(formData.get("ogImageFile"), "brand");
  const entries: Record<string, string> = {
    seoTitle: String(formData.get("seoTitle") ?? "").trim(),
    seoDescription: String(formData.get("seoDescription") ?? "").trim(),
    seoKeywords: String(formData.get("seoKeywords") ?? "").trim(),
    robotsIndex: String(formData.get("robotsIndex") ?? "") === "on" ? "true" : "false",
  };
  const ogUrl = String(formData.get("ogImage") ?? "").trim();
  if (uploaded) entries.ogImage = uploaded;
  else if (ogUrl) entries.ogImage = ogUrl;
  else if (String(formData.get("clearOgImage") ?? "") === "on") entries.ogImage = "";
  await putSettings(entries);
  await audit("SETTINGS_UPDATED", "Setting", me.id, null, "seo");
  revalidatePath("/", "layout");
  redirect("/admin/seo?saved=1");
}

export async function saveGoogleAction(formData: FormData) {
  const me = await admin();
  await putSettings({
    googleAnalyticsId: safeGoogleId(String(formData.get("googleAnalyticsId") ?? "")),
    googleTagManagerId: safeGoogleId(String(formData.get("googleTagManagerId") ?? "")),
    googleSiteVerification: safeGoogleId(String(formData.get("googleSiteVerification") ?? "")),
    googleAdsId: safeGoogleId(String(formData.get("googleAdsId") ?? "")),
    googleMapsKey: safeGoogleId(String(formData.get("googleMapsKey") ?? "")).slice(0, 64),
  });
  await audit("SETTINGS_UPDATED", "Setting", me.id, null, "google");
  revalidatePath("/", "layout");
  redirect("/admin/google?saved=1");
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
