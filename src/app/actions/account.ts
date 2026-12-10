"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function updateProfileAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login?next=/account/profile");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const avatar = String(formData.get("avatar") ?? "").trim();
  if (name.length < 2) redirect("/account/profile?error=nom");
  await prisma.user.update({ where: { id: session.id }, data: { name, phone, avatar: avatar || null } });
  revalidatePath("/account/profile");
  redirect("/account/profile?saved=1");
}

export async function addAddressAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const data = {
    label: String(formData.get("label") ?? "Domicile"),
    fullName: String(formData.get("fullName") ?? session.name),
    phone: String(formData.get("phone") ?? ""),
    line1: String(formData.get("line1") ?? ""),
    line2: String(formData.get("line2") ?? "") || null,
    city: String(formData.get("city") ?? ""),
    postalCode: String(formData.get("postalCode") ?? ""),
    country: String(formData.get("country") ?? "France"),
  };
  if (!data.line1 || !data.city) redirect("/account/addresses?error=champs");
  const count = await prisma.address.count({ where: { userId: session.id } });
  await prisma.address.create({ data: { ...data, userId: session.id, isDefault: count === 0 } });
  revalidatePath("/account/addresses");
  redirect("/account/addresses?saved=1");
}

export async function deleteAddressAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const id = String(formData.get("id") ?? "");
  await prisma.address.deleteMany({ where: { id, userId: session.id } });
  revalidatePath("/account/addresses");
  redirect("/account/addresses");
}

export async function setDefaultAddressAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login");
  const id = String(formData.get("id") ?? "");
  await prisma.address.updateMany({ where: { userId: session.id }, data: { isDefault: false } });
  await prisma.address.updateMany({ where: { id, userId: session.id }, data: { isDefault: true } });
  revalidatePath("/account/addresses");
  redirect("/account/addresses");
}

export async function toggleWishlistAction(formData: FormData) {
  const session = await getSession();
  const back = String(formData.get("back") ?? "/products");
  if (!session) redirect(`/login?next=${encodeURIComponent(back)}`);
  const productId = String(formData.get("productId") ?? "");
  const existing = await prisma.wishlist.findUnique({ where: { userId_productId: { userId: session.id, productId } } });
  if (existing) await prisma.wishlist.delete({ where: { id: existing.id } });
  else await prisma.wishlist.create({ data: { userId: session.id, productId } });
  revalidatePath(back);
  revalidatePath("/account/wishlist");
  redirect(back);
}

export async function addReviewAction(formData: FormData) {
  const session = await getSession();
  const productId = String(formData.get("productId") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!session) redirect(`/login?next=/products/${slug}`);
  const rating = Math.max(1, Math.min(5, Number(formData.get("rating") ?? 5)));
  const comment = String(formData.get("comment") ?? "").trim();
  if (comment.length < 5) redirect(`/products/${slug}?error=avis`);

  const bought = await prisma.orderItem.findFirst({ where: { productId, order: { userId: session.id, paymentStatus: "PAID" } } });
  const existing = await prisma.review.findFirst({ where: { productId, userId: session.id } });
  if (existing) {
    await prisma.review.update({ where: { id: existing.id }, data: { rating, comment, verified: !!bought } });
  } else {
    await prisma.review.create({ data: { productId, userId: session.id, rating, comment, verified: !!bought } });
  }
  const agg = await prisma.review.aggregate({ where: { productId }, _avg: { rating: true }, _count: true });
  await prisma.product.update({
    where: { id: productId },
    data: { rating: Math.round((agg._avg.rating ?? 0) * 10) / 10, reviewCount: agg._count },
  });
  revalidatePath(`/products/${slug}`);
  redirect(`/products/${slug}?review=ok#avis`);
}

export async function sendMessageAction(formData: FormData) {
  const session = await getSession();
  const back = String(formData.get("back") ?? "/account/messages");
  if (!session) redirect(`/login?next=${encodeURIComponent(back)}`);
  const receiverId = String(formData.get("receiverId") ?? "");
  const content = String(formData.get("content") ?? "").trim();
  if (!receiverId || content.length < 1) redirect(back);
  await prisma.message.create({ data: { senderId: session.id, receiverId, content: content.slice(0, 2000) } });
  await prisma.notification.create({
    data: { userId: receiverId, type: "MESSAGE", title: "Nouveau message", content: content.slice(0, 80), link: receiverId === session.id ? "/account/messages" : "/account/messages" },
  });
  revalidatePath(back);
  redirect(back);
}

export async function markNotificationsReadAction() {
  const session = await getSession();
  if (!session) redirect("/login");
  await prisma.notification.updateMany({ where: { userId: session.id, read: false }, data: { read: true } });
  revalidatePath("/account/notifications");
  redirect("/account/notifications");
}

export async function createTicketAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/login?next=/account/support");
  await prisma.ticket.create({
    data: {
      userId: session.id,
      subject: String(formData.get("subject") ?? "Demande support"),
      content: String(formData.get("content") ?? ""),
      priority: String(formData.get("priority") ?? "NORMAL"),
    },
  });
  redirect("/account/support?sent=1");
}

export async function requestReturnAction(formData: FormData) {
  const session = await getSession();
  const orderId = String(formData.get("orderId") ?? "");
  if (!session) redirect("/login");
  const order = await prisma.order.findFirst({ where: { id: orderId, userId: session.id }, include: { items: true } });
  if (!order) redirect("/account/orders");
  if (order.status === "CANCELLED" || order.status === "REFUNDED") redirect(`/account/orders/${order.id}`);
  // One open request per order is enough.
  const open = await prisma.ticket.findFirst({
    where: { userId: session.id, subject: `Retour ${order.number}`, status: { not: "CLOSED" } },
  });
  if (open) redirect(`/account/orders/${order.id}?return=ok`);
  await prisma.ticket.create({
    data: { userId: session.id, subject: `Retour ${order.number}`, content: "Demande de retour / remboursement depuis l'espace client.", priority: "HIGH" },
  });
  // The refund is decided by the vendor or the admin, not by the request itself.
  for (const vendorId of new Set(order.items.map((i) => i.vendorId))) {
    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) continue;
    await prisma.notification.create({
      data: { userId: vendor.userId, type: "ORDER", title: `Demande de retour · ${order.number}`, content: "Le client demande un retour. Répondez sous 5 jours.", link: "/vendor/orders" },
    });
  }
  await prisma.notification.create({
    data: { userId: session.id, type: "ORDER", title: `Demande de retour enregistrée · ${order.number}`, content: "Nous revenons vers vous sous 5 jours.", link: `/account/orders/${order.id}` },
  });
  revalidatePath("/account/orders");
  redirect(`/account/orders/${order.id}?return=ok`);
}
