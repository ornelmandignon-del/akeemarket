import test, { before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";

// The money tests use their own PostgreSQL database (`AKEE_TEST_DATABASE_URL`),
// prepared by `npm run pretest`. The modules are imported in `before` so the
// database URL is set first.
let prisma: PrismaClient;
let settleOrderPayment: (orderId: string) => Promise<boolean>;
let refundOrderPayment: (orderId: string) => Promise<boolean>;
let closeUnpaidOrder: (orderId: string, status?: "CANCELLED" | "REFUNDED") => Promise<boolean>;
let takeStock: (tx: any, productId: string, qty: number) => Promise<boolean>;
let takeVariantStock: (tx: any, variantId: string, qty: number) => Promise<boolean>;
let expireUnpaidOrders: (olderThanHours?: number) => Promise<{ checked: number; cancelled: number }>;
let updatePayoutStatus: (txId: string, status: string) => Promise<boolean>;

type Fixture = Awaited<ReturnType<typeof makeOrder>>;
let categoryId = "";
let seq = 0;

async function makeOrder(options: { withCoupon?: boolean; withTicket?: boolean } = {}) {
  seq += 1;
  const user = await prisma.user.create({
    data: {
      email: `money-${seq}@test.local`,
      password: "hash",
      name: "Client Test",
      role: "CLIENT",
      verified: true,
      referralCode: `REF${seq}`,
    },
  });
  const vendor = await prisma.vendor.create({
    data: { userId: user.id, shopName: "Boutique Test", slug: `boutique-test-${seq}`, status: "APPROVED", commission: 10 },
  });
  const wallet = await prisma.wallet.create({ data: { vendorId: vendor.id, balance: 0 } });
  const product = await prisma.product.create({
    data: {
      vendorId: vendor.id,
      categoryId,
      name: "Produit Test",
      slug: `produit-test-${seq}`,
      description: "Pour les tests.",
      price: 10000,
      stock: 8,
      sold: 5,
      status: "ACTIVE",
    },
  });
  const coupon = options.withCoupon
    ? await prisma.coupon.create({ data: { code: `TEST${seq}`, type: "PERCENT", value: 10, usedCount: 0, usageLimit: 100 } })
    : null;
  const order = await prisma.order.create({
    data: {
      number: `AK-TEST-${seq}`,
      userId: user.id,
      status: "PENDING",
      subtotal: 20000,
      shipping: 0,
      tax: 0,
      discount: 0,
      total: 20000,
      paymentMethod: "CARD",
      paymentStatus: "PENDING",
      couponCode: coupon?.code ?? null,
      shippingAddress: JSON.stringify({ fullName: "Client Test", line1: "1 rue", city: "Paris", postalCode: "75001", country: "France" }),
      items: {
        create: [{ productId: product.id, vendorId: vendor.id, productName: product.name, qty: 2, price: 10000, commission: 2000 }],
      },
    },
  });
  // Same stock move as the checkout: goods leave the catalogue at purchase.
  await prisma.product.update({ where: { id: product.id }, data: { stock: { decrement: 2 }, sold: { increment: 2 } } });
  if (options.withTicket) {
    await prisma.ticket.create({ data: { userId: user.id, subject: `Retour ${order.number}`, content: "Demande de retour", priority: "HIGH" } });
  }
  return { user, vendor, wallet, product, coupon, order };
}

async function cleanup(fixture: Fixture) {
  await prisma.transaction.deleteMany({ where: { orderId: fixture.order.id } });
  await prisma.order.delete({ where: { id: fixture.order.id } });
  await prisma.notification.deleteMany({ where: { userId: fixture.user.id } });
  await prisma.ticket.deleteMany({ where: { userId: fixture.user.id } });
  await prisma.vendor.delete({ where: { id: fixture.vendor.id } });
  await prisma.user.delete({ where: { id: fixture.user.id } });
  if (fixture.coupon) await prisma.coupon.delete({ where: { id: fixture.coupon.id } }).catch(() => null);
}

let current: Fixture | null = null;
beforeEach(() => {
  current = null;
});
afterEach(async () => {
  if (current) await cleanup(current);
});

async function state(fixture: Fixture) {
  const [wallet, order, transactions, notifications, product, coupon, tickets] = await Promise.all([
    prisma.wallet.findUnique({ where: { id: fixture.wallet.id } }),
    prisma.order.findUnique({ where: { id: fixture.order.id }, include: { items: true } }),
    prisma.transaction.findMany({ where: { orderId: fixture.order.id }, orderBy: { createdAt: "asc" } }),
    prisma.notification.findMany({ where: { userId: fixture.user.id }, orderBy: { createdAt: "asc" } }),
    prisma.product.findUnique({ where: { id: fixture.product.id } }),
    fixture.coupon ? prisma.coupon.findUnique({ where: { id: fixture.coupon.id } }) : Promise.resolve(null),
    prisma.ticket.findMany({ where: { userId: fixture.user.id } }),
  ]);
  return { wallet, order, transactions, notifications, product, coupon, tickets };
}

before(async () => {
  process.env.AKEE_DATABASE_URL =
    process.env.AKEE_TEST_DATABASE_URL ?? "postgresql://akee:akee@localhost:5432/akeemarket_test?schema=public";
  process.env.AKEE_RESEND_API_KEY = "";
  const db = await import("../src/lib/prisma");
  prisma = db.prisma;
  const orders = await import("../src/lib/orders");
  settleOrderPayment = orders.settleOrderPayment;
  refundOrderPayment = orders.refundOrderPayment;
  closeUnpaidOrder = orders.closeUnpaidOrder;
  const stock = await import("../src/lib/stock");
  takeStock = stock.takeStock;
  takeVariantStock = stock.takeVariantStock;
  expireUnpaidOrders = orders.expireUnpaidOrders;
  const payouts = await import("../src/lib/payouts");
  updatePayoutStatus = payouts.updatePayoutStatus;

  const category = await prisma.category.create({ data: { name: "Test", slug: `test-category-${Date.now()}`, position: 0 } });
  categoryId = category.id;
});

after(async () => {
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } }).catch(() => null);
  await prisma.$disconnect();
});

test("le paiement crédite le portefeuille une seule fois, même en cas de double clic", async () => {
  const fixture = await makeOrder();
  current = fixture;

  assert.equal(await settleOrderPayment(fixture.order.id), true);
  assert.equal(await settleOrderPayment(fixture.order.id), false);

  const s = await state(fixture);
  assert.equal(s.wallet?.balance, 18000);
  assert.equal(s.order?.paymentStatus, "PAID");
  assert.equal(s.order?.status, "PAID");
  assert.equal(s.order?.items[0].status, "PAID");
  assert.equal(s.transactions.length, 1);
  assert.equal(s.transactions[0].type, "SALE");
  assert.equal(s.transactions[0].amount, 18000);
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Paiement confirmé")).length, 1);
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Paiement reçu")).length, 1);
});

test("le paiement ajoute une seule utilisation du coupon", async () => {
  const fixture = await makeOrder({ withCoupon: true });
  current = fixture;

  await settleOrderPayment(fixture.order.id);
  await settleOrderPayment(fixture.order.id);

  const s = await state(fixture);
  assert.equal(s.coupon?.usedCount, 1);
});

test("le remboursement débite le portefeuille, remet le stock et ferme la demande de retour", async () => {
  const fixture = await makeOrder({ withCoupon: true, withTicket: true });
  current = fixture;

  await settleOrderPayment(fixture.order.id);
  assert.equal(await refundOrderPayment(fixture.order.id), true);

  const s = await state(fixture);
  assert.equal(s.order?.paymentStatus, "REFUNDED");
  assert.equal(s.order?.status, "REFUNDED");
  assert.equal(s.wallet?.balance, 0);
  assert.deepEqual(s.transactions.map((t) => [t.type, t.amount]), [["SALE", 18000], ["REFUND", -18000]]);
  assert.equal(s.product?.stock, 8);
  assert.equal(s.product?.sold, 5);
  assert.equal(s.coupon?.usedCount, 0);
  assert.equal(s.tickets[0].status, "CLOSED");
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Remboursement confirmé")).length, 1);
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Commande remboursée")).length, 1);
});

test("un second remboursement ne débite pas deux fois", async () => {
  const fixture = await makeOrder();
  current = fixture;

  await settleOrderPayment(fixture.order.id);
  assert.equal(await refundOrderPayment(fixture.order.id), true);
  assert.equal(await refundOrderPayment(fixture.order.id), false);

  const s = await state(fixture);
  assert.equal(s.wallet?.balance, 0);
  assert.deepEqual(s.transactions.map((t) => t.type), ["SALE", "REFUND"]);
  assert.equal(s.product?.stock, 8);
  assert.equal(s.product?.sold, 5);
});

test("annuler une commande payée rembourse le client", async () => {
  const fixture = await makeOrder();
  current = fixture;

  await settleOrderPayment(fixture.order.id);
  await prisma.order.update({ where: { id: fixture.order.id }, data: { status: "CANCELLED" } });

  assert.equal(await refundOrderPayment(fixture.order.id), true);

  const s = await state(fixture);
  assert.equal(s.wallet?.balance, 0);
  assert.equal(s.order?.paymentStatus, "REFUNDED");
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Remboursement confirmé")).length, 1);
});

test("annuler une commande non payée remet le stock et les ventes d'aplomb, une seule fois", async () => {
  const fixture = await makeOrder();
  current = fixture;

  assert.equal(await closeUnpaidOrder(fixture.order.id), true);
  assert.equal(await closeUnpaidOrder(fixture.order.id), false);

  const s = await state(fixture);
  assert.equal(s.order?.status, "CANCELLED");
  assert.equal(s.order?.paymentStatus, "PENDING");
  assert.equal(s.order?.items[0].status, "CANCELLED");
  assert.equal(s.product?.stock, 8);
  assert.equal(s.product?.sold, 5);
  assert.equal(s.wallet?.balance, 0);
  assert.equal(s.transactions.length, 0);
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Commande annulée")).length, 1);
});

test("chaque vendeur est crédité de son net, selon sa commission", async () => {
  const stamp = Date.now();
  const client = await prisma.user.create({
    data: { email: `split-client-${stamp}@test.local`, password: "hash", name: "Client Split", role: "CLIENT", verified: true, referralCode: `SC${stamp}` },
  });
  const shops = [
    { name: "A", commission: 10, itemCommission: 1000 },
    { name: "B", commission: 25, itemCommission: 2500 },
  ];
  const created: { vendorId: string; walletId: string; productId: string; userId: string }[] = [];

  try {
    const lines = [];
    for (const shop of shops) {
      const user = await prisma.user.create({
        data: { email: `split-${shop.name}-${stamp}@test.local`, password: "hash", name: `Vendeur ${shop.name}`, role: "VENDEUR", verified: true, referralCode: `SV${shop.name}${stamp}` },
      });
      const vendor = await prisma.vendor.create({
        data: { userId: user.id, shopName: `Boutique ${shop.name}`, slug: `split-${shop.name}-${stamp}`, status: "APPROVED", commission: shop.commission },
      });
      const wallet = await prisma.wallet.create({ data: { vendorId: vendor.id, balance: 0 } });
      const product = await prisma.product.create({
        data: { vendorId: vendor.id, categoryId, name: `Produit ${shop.name}`, slug: `split-product-${shop.name}-${stamp}`, description: "x", price: 10000, stock: 5, sold: 0, status: "ACTIVE" },
      });
      created.push({ vendorId: vendor.id, walletId: wallet.id, productId: product.id, userId: user.id });
      lines.push({ productId: product.id, vendorId: vendor.id, productName: product.name, qty: 1, price: 10000, commission: shop.itemCommission });
    }

    const order = await prisma.order.create({
      data: {
        number: `AK-SPLIT-${stamp}`,
        userId: client.id,
        status: "PENDING",
        subtotal: 20000,
        shipping: 0,
        tax: 0,
        discount: 0,
        total: 20000,
        paymentMethod: "CARD",
        paymentStatus: "PENDING",
        shippingAddress: JSON.stringify({ fullName: "Client Split", line1: "1 rue", city: "Paris", postalCode: "75001", country: "France" }),
        items: { create: lines },
      },
    });

    assert.equal(await settleOrderPayment(order.id), true);
    const wallets = await Promise.all(created.map((shop) => prisma.wallet.findUnique({ where: { id: shop.walletId } })));
    assert.deepEqual(wallets.map((wallet) => wallet?.balance), [9000, 7500]);

    assert.equal(await refundOrderPayment(order.id), true);
    const after = await Promise.all(created.map((shop) => prisma.wallet.findUnique({ where: { id: shop.walletId } })));
    assert.deepEqual(after.map((wallet) => wallet?.balance), [0, 0]);

    const notifications = await prisma.notification.findMany({ where: { userId: { in: [...created.map((shop) => shop.userId), client.id] } } });
    assert.equal(notifications.filter((n) => n.title.startsWith("Paiement reçu")).length, 2);
    assert.equal(notifications.filter((n) => n.title.startsWith("Commande remboursée")).length, 2);
    assert.equal(notifications.filter((n) => n.title.startsWith("Paiement confirmé")).length, 1);
    assert.equal(notifications.filter((n) => n.title.startsWith("Remboursement confirmé")).length, 1);
  } finally {
    const order = await prisma.order.findFirst({ where: { number: `AK-SPLIT-${stamp}` } });
    if (order) {
      await prisma.transaction.deleteMany({ where: { orderId: order.id } });
      await prisma.order.delete({ where: { id: order.id } });
    }
    await prisma.notification.deleteMany({ where: { userId: { in: [...created.map((shop) => shop.userId), client.id] } } });
    for (const shop of created) await prisma.product.delete({ where: { id: shop.productId } });
    for (const shop of created) await prisma.vendor.delete({ where: { id: shop.vendorId } });
    for (const shop of created) await prisma.user.delete({ where: { id: shop.userId } });
    await prisma.user.delete({ where: { id: client.id } });
  }
});

test("un paiement après remboursement ne recrédite pas le vendeur", async () => {
  const fixture = await makeOrder();
  current = fixture;

  assert.equal(await settleOrderPayment(fixture.order.id), true);
  assert.equal(await refundOrderPayment(fixture.order.id), true);
  assert.equal(await settleOrderPayment(fixture.order.id), false);

  const s = await state(fixture);
  assert.equal(s.wallet?.balance, 0);
  assert.deepEqual(s.transactions.map((t) => [t.type, t.amount]), [["SALE", 18000], ["REFUND", -18000]]);
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Paiement confirmé")).length, 1);
  assert.equal(s.notifications.filter((n) => n.title.startsWith("Remboursement confirmé")).length, 1);
});

test("un coupon n'est consommé qu'au paiement, pas à l'annulation", async () => {
  const fixture = await makeOrder({ withCoupon: true });
  current = fixture;

  await closeUnpaidOrder(fixture.order.id);
  let s = await state(fixture);
  assert.equal(s.coupon?.usedCount, 0);

  const second = await makeOrder({ withCoupon: true });
  await settleOrderPayment(second.order.id);
  s = await state(second);
  assert.equal(s.coupon?.usedCount, 1);
  await cleanup(second);
});

test("une taille prise au checkout sort du stock de la variante, et y revient au remboursement", async () => {
  const fixture = await makeOrder();
  current = fixture;
  const variant = await prisma.variant.create({
    data: { productId: fixture.product.id, name: "Taille", value: "M", price: 10000, stock: 3 },
  });
  await prisma.orderItem.updateMany({ where: { orderId: fixture.order.id }, data: { variantId: variant.id } });

  // The checkout takes 2 units of this size, then a third buyer is refused.
  assert.equal(await prisma.$transaction((tx) => takeVariantStock(tx, variant.id, 2)), true);
  assert.equal(await prisma.$transaction((tx) => takeVariantStock(tx, variant.id, 2)), false);
  assert.equal((await prisma.variant.findUnique({ where: { id: variant.id } }))?.stock, 1);

  await settleOrderPayment(fixture.order.id);
  assert.equal(await refundOrderPayment(fixture.order.id), true);
  assert.equal((await prisma.variant.findUnique({ where: { id: variant.id } }))?.stock, 3);

  await prisma.variant.delete({ where: { id: variant.id } });
});

test("une commande non payée est annulée après 48 h, pas avant", async () => {
  const old = await makeOrder();
  const recent = await makeOrder();
  await prisma.order.update({ where: { id: old.order.id }, data: { createdAt: new Date(Date.now() - 49 * 3600_000) } });
  current = old;

  const result = await expireUnpaidOrders(48);
  assert.equal(result.cancelled, 1);
  assert.equal(result.checked, 1);

  const oldState = await state(old);
  assert.equal(oldState.order?.status, "CANCELLED");
  assert.equal(oldState.product?.stock, 8);
  assert.equal(oldState.product?.sold, 5);

  const recentState = await state(recent);
  assert.equal(recentState.order?.status, "PENDING");
  assert.equal(recentState.product?.stock, 6);

  // The customer is told, once.
  const notices = (await prisma.notification.findMany({ where: { userId: old.user.id } })).filter(
    (n) => n.title === `Commande annulée · ${old.order.number}`
  );
  assert.equal(notices.length, 1);
  assert.match(notices[0].content ?? "", /remis en vente/);

  // A second run finds nothing: the stock is not given back twice.
  assert.deepEqual(await expireUnpaidOrders(48), { checked: 0, cancelled: 0 });
  assert.equal((await state(old)).product?.stock, 8);

  await cleanup(recent);
});

test("l'annulation automatique libère aussi le stock de la taille", async () => {
  const fixture = await makeOrder();
  current = fixture;
  const variant = await prisma.variant.create({ data: { productId: fixture.product.id, name: "Taille", value: "L", stock: 3 } });
  await prisma.orderItem.updateMany({ where: { orderId: fixture.order.id }, data: { variantId: variant.id } });
  // What the checkout does: the size leaves the shelf.
  await prisma.variant.update({ where: { id: variant.id }, data: { stock: { decrement: 2 } } });
  await prisma.order.update({ where: { id: fixture.order.id }, data: { createdAt: new Date(Date.now() - 50 * 3600_000) } });

  assert.equal((await expireUnpaidOrders(48)).cancelled, 1);
  assert.equal((await prisma.variant.findUnique({ where: { id: variant.id } }))?.stock, 3);

  await prisma.variant.delete({ where: { id: variant.id } });
});

test("le dernier exemplaire ne part qu'une fois, même avec deux acheteurs en même temps", async () => {
  const stamp = Date.now();
  const user = await prisma.user.create({
    data: { email: `stock-${stamp}@test.local`, password: "hash", name: "Vendeur Stock", role: "VENDEUR", verified: true, referralCode: `ST${stamp}` },
  });
  const vendor = await prisma.vendor.create({
    data: { userId: user.id, shopName: "Stock", slug: `stock-${stamp}`, status: "APPROVED", commission: 10 },
  });
  const product = await prisma.product.create({
    data: { vendorId: vendor.id, categoryId, name: "Dernier", slug: `dernier-${stamp}`, description: "x", price: 10, stock: 1, sold: 0, status: "ACTIVE" },
  });

  try {
    const results = await Promise.all([
      prisma.$transaction((tx) => takeStock(tx, product.id, 1)),
      prisma.$transaction((tx) => takeStock(tx, product.id, 1)),
    ]);
    assert.equal(results.filter(Boolean).length, 1);
    const after = await prisma.product.findUnique({ where: { id: product.id } });
    assert.equal(after?.stock, 0);
    assert.equal(after?.sold, 1);
  } finally {
    await prisma.product.delete({ where: { id: product.id } });
    await prisma.vendor.delete({ where: { id: vendor.id } });
    await prisma.user.delete({ where: { id: user.id } });
  }
});

test("une commande déjà annulée sans remise en stock est réparée une seule fois", async () => {
  const fixture = await makeOrder();
  current = fixture;
  // Ancienne donnée : le statut a changé, mais le stock est resté sorti.
  await prisma.order.update({ where: { id: fixture.order.id }, data: { status: "CANCELLED" } });

  assert.equal(await closeUnpaidOrder(fixture.order.id), true);
  assert.equal(await closeUnpaidOrder(fixture.order.id), false);

  const s = await state(fixture);
  assert.equal(s.product?.stock, 8);
  assert.equal(s.product?.sold, 5);
  assert.equal(s.order?.status, "CANCELLED");
});

test("clore en remboursé une commande non payée remet aussi le stock", async () => {
  const fixture = await makeOrder();
  current = fixture;

  assert.equal(await closeUnpaidOrder(fixture.order.id, "REFUNDED"), true);

  const s = await state(fixture);
  assert.equal(s.order?.status, "REFUNDED");
  assert.equal(s.product?.stock, 8);
  assert.equal(s.product?.sold, 5);
});

test("une commande non payée n'est pas remboursée et ne touche à rien", async () => {
  const fixture = await makeOrder();
  current = fixture;

  assert.equal(await refundOrderPayment(fixture.order.id), false);

  const s = await state(fixture);
  assert.equal(s.wallet?.balance, 0);
  assert.equal(s.order?.paymentStatus, "PENDING");
  assert.equal(s.transactions.length, 0);
  assert.equal(s.product?.stock, 6);
  assert.equal(s.notifications.length, 0);
});

test("cycle de vie d'un retrait : demandé, validé, payé, rejeté", async () => {
  const stamp = Date.now();
  const user = await prisma.user.create({
    data: { email: `payout-${stamp}@test.local`, password: "hash", name: "Vendeur Payout", role: "VENDEUR", verified: true, referralCode: `PO${stamp}` },
  });
  const vendor = await prisma.vendor.create({
    data: { userId: user.id, shopName: `Boutique Payout ${stamp}`, slug: `boutique-payout-${stamp}`, status: "APPROVED", commission: 10 },
  });
  const wallet = await prisma.wallet.create({ data: { vendorId: vendor.id, balance: 0, pending: 1000 } });
  const tx = await prisma.transaction.create({
    data: { walletId: wallet.id, type: "PAYOUT", amount: -1000, status: "REQUESTED", label: "Demande de retrait — test" },
  });

  // REQUESTED -> VALIDATED : le pending reste, le solde ne change pas.
  assert.equal(await updatePayoutStatus(tx.id, "VALIDATED"), true);
  let w = await prisma.wallet.findUnique({ where: { id: wallet.id } });
  assert.equal(w?.balance, 0);
  assert.equal(w?.pending, 1000);
  let t = await prisma.transaction.findUnique({ where: { id: tx.id } });
  assert.equal(t?.status, "VALIDATED");

  // VALIDATED -> PAID : le pending est décrémenté.
  assert.equal(await updatePayoutStatus(tx.id, "PAID"), true);
  w = await prisma.wallet.findUnique({ where: { id: wallet.id } });
  assert.equal(w?.balance, 0);
  assert.equal(w?.pending, 0);
  t = await prisma.transaction.findUnique({ where: { id: tx.id } });
  assert.equal(t?.status, "PAID");

  // Idempotence : repayer ne change rien.
  assert.equal(await updatePayoutStatus(tx.id, "PAID"), true);
  w = await prisma.wallet.findUnique({ where: { id: wallet.id } });
  assert.equal(w?.pending, 0);

  // Transition arrière refusée.
  assert.equal(await updatePayoutStatus(tx.id, "VALIDATED"), false);

  // Cas rejeté : une nouvelle demande rembourse le solde.
  const tx2 = await prisma.transaction.create({
    data: { walletId: wallet.id, type: "PAYOUT", amount: -500, status: "REQUESTED", label: "Demande de retrait — test2" },
  });
  // simule le débit initial comme requestPayout (solde suffisant)
  await prisma.wallet.update({ where: { id: wallet.id }, data: { balance: { increment: 500 } } });
  await prisma.wallet.update({ where: { id: wallet.id }, data: { balance: { decrement: 500 }, pending: { increment: 500 } } });

  assert.equal(await updatePayoutStatus(tx2.id, "REJECTED"), true);
  w = await prisma.wallet.findUnique({ where: { id: wallet.id } });
  assert.equal(w?.balance, 500);
  assert.equal(w?.pending, 0);
  t = await prisma.transaction.findUnique({ where: { id: tx2.id } });
  assert.equal(t?.status, "REJECTED");

  // Nettoyage.
  await prisma.transaction.deleteMany({ where: { walletId: wallet.id } });
  await prisma.wallet.delete({ where: { id: wallet.id } });
  await prisma.vendor.delete({ where: { id: vendor.id } });
  await prisma.user.delete({ where: { id: user.id } });
});
