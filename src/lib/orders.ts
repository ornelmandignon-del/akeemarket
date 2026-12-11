import type { Order, OrderItem, Prisma, User } from "@prisma/client";
import { prisma } from "./prisma";
import { sendOrderPaidEmail, sendOrderRefundedEmail } from "./mail";
import { ORDER_STATUS_LABELS } from "./utils";

function round(n: number) {
  return Math.round(n);
}

/** Net owed to each vendor: goods minus commission. */
function vendorNets(items: OrderItem[]) {
  const nets = new Map<string, number>();
  for (const item of items) {
    nets.set(item.vendorId, (nets.get(item.vendorId) ?? 0) + item.price * item.qty - item.commission);
  }
  return nets;
}

/**
 * Mark an order as paid, credit each vendor wallet once and notify everyone.
 * The status change and the money move run in one transaction, so a second
 * call, or two calls at the same time, never credit twice.
 */
export async function settleOrderPayment(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, user: true } });
  if (!order) return false;

  const settled = await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: "PENDING" },
      data: { paymentStatus: "PAID", ...(order.status === "PENDING" ? { status: "PAID" } : {}) },
    });
    if (claim.count === 0) return false;

    await tx.orderItem.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "PAID" } });

    for (const [vendorId, rawNet] of vendorNets(order.items)) {
      const net = round(rawNet);
      const vendor = await tx.vendor.findUnique({ where: { id: vendorId }, include: { user: true, wallet: true } });
      if (!vendor) continue;

      if (vendor.wallet) {
        await tx.transaction.create({
          data: { walletId: vendor.wallet.id, orderId, type: "SALE", amount: net, label: `Vente ${order.number}` },
        });
        await tx.wallet.update({ where: { id: vendor.wallet.id }, data: { balance: { increment: net } } });
      }

      await tx.notification.create({
        data: {
          userId: vendor.userId,
          type: "ORDER",
          title: `Paiement reçu · ${order.number}`,
          content:
            order.status === "DELIVERED"
              ? `Commande livrée et encaissée : ${(net / 100).toFixed(2)} € nets.`
              : `Commande payée : ${(net / 100).toFixed(2)} € nets. Préparez l'expédition.`,
          link: "/vendor/orders",
        },
      });
    }

    if (order.couponCode) {
      await tx.coupon.updateMany({ where: { code: order.couponCode }, data: { usedCount: { increment: 1 } } });
    }

    await tx.notification.create({
      data: {
        userId: order.userId,
        type: "ORDER",
        title: `Paiement confirmé · ${order.number}`,
        content: "Votre paiement est confirmé. Suivez votre livraison.",
        link: `/account/orders/${order.id}`,
      },
    });

    return true;
  });

  if (settled && order.user?.email) {
    await sendOrderPaidEmail(order.user.email, order.user.name, order.number, `${(order.total / 100).toFixed(2)} €`);
  }
  return settled;
}

export const VENDOR_STATUSES = ["PREPARING", "SHIPPED", "DELIVERED", "CANCELLED"] as const;
export type VendorStatus = (typeof VENDOR_STATUSES)[number];

/** Put sold goods back in the catalogue. Must run inside the closing transaction. */
async function restockItems(tx: Prisma.TransactionClient, items: OrderItem[]) {
  const quantities = new Map<string, number>();
  const variantQuantities = new Map<string, number>();
  for (const item of items) {
    quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.qty);
    if (item.variantId) variantQuantities.set(item.variantId, (variantQuantities.get(item.variantId) ?? 0) + item.qty);
  }
  for (const [productId, qty] of quantities) {
    const product = await tx.product.findUnique({ where: { id: productId }, select: { sold: true, stockTracked: true } });
    if (!product) continue;
    await tx.product.update({
      where: { id: productId },
      data: product.stockTracked
        ? { stock: { increment: qty }, sold: { decrement: Math.min(qty, product.sold) } }
        : { sold: { decrement: Math.min(qty, product.sold) } },
    });
  }
  for (const [variantId, qty] of variantQuantities) {
    await tx.variant.updateMany({ where: { id: variantId }, data: { stock: { increment: qty } } });
  }
}

const STATUS_RANK: Record<string, number> = { PENDING: 0, PAID: 1, PREPARING: 2, SHIPPED: 3, DELIVERED: 4 };

/**
 * Status of a whole order, read from its items: the least advanced item that is
 * not cancelled decides. A shared order therefore stays "payée" while one
 * vendor has not started, and never jumps to "expédiée" for a single parcel.
 */
export function orderStatusFromItems(items: { status: string }[], paymentStatus: string) {
  const active = items.filter((item) => item.status !== "CANCELLED");
  if (active.length === 0) return "CANCELLED";
  let lowest = STATUS_RANK.DELIVERED;
  for (const item of active) {
    const rank = STATUS_RANK[item.status];
    if (rank === undefined) return paymentStatus === "PAID" ? "PAID" : "PENDING";
    lowest = Math.min(lowest, rank);
  }
  return Object.keys(STATUS_RANK).find((key) => STATUS_RANK[key] === lowest) ?? "PENDING";
}

export type VendorStatusResult =
  | { ok: true; order: Order & { user: User } }
  | { ok: false; reason: "statut" | "droit" | "partage" | "clos" };

/**
 * Change the status of an order as a vendor.
 * Refused when the order has no item of this vendor ("droit").
 * Refused when the order mixes vendors and the status moves money ("partage"),
 * because a full refund or a cash-on-delivery payout must not touch the other
 * vendors' wallets.
 */
export async function changeOrderStatusAsVendor(input: {
  vendorId: string;
  orderId: string;
  status: string;
  tracking?: string;
  carrier?: string;
}): Promise<VendorStatusResult> {
  const { vendorId, orderId, status } = input;
  if (!VENDOR_STATUSES.includes(status as VendorStatus)) return { ok: false, reason: "statut" };
  if (!vendorId || !orderId) return { ok: false, reason: "droit" };

  const current = await prisma.order.findUnique({ where: { id: orderId }, select: { status: true, paymentStatus: true, paymentMethod: true } });
  if (!current) return { ok: false, reason: "droit" };
  if (current.status === "CANCELLED" || current.status === "REFUNDED") return { ok: false, reason: "clos" };

  const [ownItems, otherItems] = await Promise.all([
    prisma.orderItem.count({ where: { orderId, vendorId } }),
    prisma.orderItem.count({ where: { orderId, vendorId: { not: vendorId } } }),
  ]);
  if (ownItems === 0) return { ok: false, reason: "droit" };
  // A shared order may be shipped per vendor, but a full refund or a cash
  // payout would touch the other vendors' money.
  const movesOtherMoney = status === "CANCELLED" || (status === "DELIVERED" && current.paymentMethod === "COD");
  if (otherItems > 0 && movesOtherMoney) return { ok: false, reason: "partage" };

  // The write repeats the ownership test in its own WHERE clause, so no later
  // change can move a status before the check runs. Nothing is written when
  // the vendor has no item in this order.
  const claimed = await prisma.orderItem.updateMany({ where: { orderId, vendorId }, data: { status } });
  if (claimed.count === 0) return { ok: false, reason: "droit" };

  const tracking = input.tracking?.trim();
  if (tracking) {
    await prisma.order.update({ where: { id: orderId }, data: { trackingNumber: tracking, carrier: input.carrier ?? "Colissimo" } });
  }

  // Cancelling a paid order gives the money back. An unpaid order only needs
  // its stock back. Both paths restore the stock inside their transaction.
  if (status === "CANCELLED") {
    const refunded = await refundOrderPayment(orderId);
    if (!refunded) await closeUnpaidOrder(orderId, "CANCELLED");
  }

  // The order follows its own items: in a shared order, the vendor that is the
  // least advanced keeps the order where it is.
  const items = await prisma.orderItem.findMany({ where: { orderId }, select: { status: true } });
  const nextStatus = orderStatusFromItems(items, current.paymentStatus);
  const order = await prisma.order.update({ where: { id: orderId }, data: { status: nextStatus }, include: { user: true } });

  // Cash on delivery: delivering the parcel means the money is collected.
  let paymentHandled = false;
  if (status === "DELIVERED" && order.paymentMethod === "COD") paymentHandled = await settleOrderPayment(order.id);
  if (!paymentHandled && status !== "CANCELLED") {
    await prisma.notification.create({
      data: {
        userId: order.userId,
        type: "ORDER",
        title: `Commande ${order.number} : ${(ORDER_STATUS_LABELS[status] ?? status).toLowerCase()}`,
        content: "Votre commande a été mise à jour.",
        link: `/account/orders/${order.id}`,
      },
    });
  }
  return { ok: true, order };
}

/**
 * Close an order that was never paid: the goods go back on sale once, then the
 * customer is told. Returns false when the order is already closed or paid
 * (a paid order goes through refundOrderPayment).
 */
export async function closeUnpaidOrder(orderId: string, status: "CANCELLED" | "REFUNDED" = "CANCELLED") {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return false;

  return prisma.$transaction(async (tx) => {
    // `stockRestored` is the guard: it also repairs an order that was cancelled
    // before the stock came back, and it never restores twice.
    const claim = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: { not: "PAID" }, stockRestored: false },
      data: { status, stockRestored: true },
    });
    if (claim.count === 0) return false;

    await tx.orderItem.updateMany({ where: { orderId }, data: { status } });
    await restockItems(tx, order.items);

    await tx.notification.create({
      data: {
        userId: order.userId,
        type: "ORDER",
        title: `${status === "REFUNDED" ? "Commande remboursée" : "Commande annulée"} · ${order.number}`,
        content: "La commande n'a pas été payée. Les articles sont remis en vente.",
        link: `/account/orders/${order.id}`,
      },
    });

    return true;
  });
}

/**
 * Give the money back on a paid order: debit each vendor wallet once, record a
 * REFUND line and notify the vendors and the customer.
 * Safe to call several times: the paid -> refunded change happens only once.
 */
/**
 * Cancel orders that were never paid after a delay (48 h by default). Each one
 * goes through closeUnpaidOrder, so the stock comes back once and the customer
 * is told. Safe to run as often as you like.
 */
export async function expireUnpaidOrders(olderThanHours = 48) {
  const cutoff = new Date(Date.now() - olderThanHours * 3600_000);
  const stale = await prisma.order.findMany({
    where: { status: "PENDING", paymentStatus: "PENDING", stockRestored: false, createdAt: { lt: cutoff } },
    select: { id: true },
    take: 200,
  });

  let cancelled = 0;
  for (const order of stale) {
    if (await closeUnpaidOrder(order.id)) cancelled += 1;
  }
  return { checked: stale.length, cancelled };
}

export async function refundOrderPayment(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, user: true } });
  if (!order) return false;

  const refunded = await prisma.$transaction(async (tx) => {
    const claim = await tx.order.updateMany({
      where: { id: orderId, paymentStatus: "PAID" },
      data: { paymentStatus: "REFUNDED", status: "REFUNDED", stockRestored: true },
    });
    if (claim.count === 0) return false;

    // Only debit a wallet that received the sale.
    const credited = await tx.transaction.findMany({ where: { orderId, type: "SALE" }, select: { walletId: true } });
    const creditedWallets = new Set(credited.map((line) => line.walletId));

    for (const [vendorId, rawNet] of vendorNets(order.items)) {
      const net = round(rawNet);
      const vendor = await tx.vendor.findUnique({ where: { id: vendorId }, include: { user: true, wallet: true } });
      if (!vendor || !vendor.wallet || !creditedWallets.has(vendor.wallet.id)) continue;

      await tx.transaction.create({
        data: { walletId: vendor.wallet.id, orderId, type: "REFUND", amount: -net, label: `Remboursement ${order.number}` },
      });
      await tx.wallet.update({ where: { id: vendor.wallet.id }, data: { balance: { decrement: net } } });

      await tx.notification.create({
        data: {
          userId: vendor.userId,
          type: "ORDER",
          title: `Commande remboursée · ${order.number}`,
          content: `Le montant de ${(net / 100).toFixed(2)} € a été retiré de votre portefeuille.`,
          link: "/vendor/wallet",
        },
      });
    }

    // Put the goods back in the catalogue.
    await restockItems(tx, order.items);

    if (order.couponCode) {
      await tx.coupon.updateMany({ where: { code: order.couponCode, usedCount: { gt: 0 } }, data: { usedCount: { decrement: 1 } } });
    }

    // The refund answers any open return request on this order.
    await tx.ticket.updateMany({
      where: { userId: order.userId, subject: `Retour ${order.number}`, status: { not: "CLOSED" } },
      data: { status: "CLOSED", reply: "Retour accepté, commande remboursée." },
    });

    await tx.notification.create({
      data: {
        userId: order.userId,
        type: "ORDER",
        title: `Remboursement confirmé · ${order.number}`,
        content: `Votre commande est remboursée : ${(order.total / 100).toFixed(2)} € vous seront rendus.`,
        link: `/account/orders/${order.id}`,
      },
    });

    return true;
  });

  if (refunded && order.user?.email) {
    await sendOrderRefundedEmail(order.user.email, order.user.name, order.number, `${(order.total / 100).toFixed(2)} €`);
  }
  return refunded;
}
