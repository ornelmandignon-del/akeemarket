import test, { before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { PrismaClient } from "@prisma/client";

// Same test database as the money tests, prepared by `npm run pretest`.
let prisma: PrismaClient;
let settleOrderPayment: (orderId: string) => Promise<boolean>;
let orderStatusFromItems: (items: { status: string }[], paymentStatus: string) => string;
let changeOrderStatusAsVendor: (input: {
  vendorId: string;
  orderId: string;
  status: string;
  tracking?: string;
  carrier?: string;
}) => Promise<{ ok: true; order: { id: string; status: string; carrier: string | null; trackingNumber: string | null } } | { ok: false; reason: string }>;

type Shop = Awaited<ReturnType<typeof makeShop>>;
let categoryId = "";
let seq = 0;
const userIds: string[] = [];
const vendorIds: string[] = [];
const orderIds: string[] = [];

async function makeShop(label: string) {
  seq += 1;
  const user = await prisma.user.create({
    data: { email: `vs-${seq}@test.local`, password: "hash", name: label, role: "VENDEUR", verified: true, referralCode: `VS${seq}` },
  });
  const vendor = await prisma.vendor.create({
    data: { userId: user.id, shopName: `Boutique ${label}`, slug: `vs-shop-${seq}`, status: "APPROVED", commission: 10 },
  });
  const wallet = await prisma.wallet.create({ data: { vendorId: vendor.id, balance: 0 } });
  const product = await prisma.product.create({
    data: {
      vendorId: vendor.id,
      categoryId,
      name: `Produit ${label}`,
      slug: `vs-product-${seq}`,
      description: "Pour les tests.",
      price: 100,
      stock: 5,
      sold: 0,
      status: "ACTIVE",
    },
  });
  userIds.push(user.id);
  vendorIds.push(vendor.id);
  return { user, vendor, wallet, product };
}

async function makeClient() {
  seq += 1;
  const user = await prisma.user.create({
    data: { email: `vs-client-${seq}@test.local`, password: "hash", name: "Client Test", role: "CLIENT", verified: true, referralCode: `VC${seq}` },
  });
  userIds.push(user.id);
  return user;
}

async function makeOrder(clientId: string, lines: { shop: Shop; qty?: number }[], paymentStatus = "PENDING", paymentMethod = "CARD") {
  seq += 1;
  const total = lines.reduce((sum, line) => sum + 100 * (line.qty ?? 1), 0);
  const order = await prisma.order.create({
    data: {
      number: `AK-VS-${seq}`,
      userId: clientId,
      status: "PENDING",
      subtotal: total,
      shipping: 0,
      tax: 0,
      discount: 0,
      total,
      paymentMethod,
      paymentStatus,
      shippingAddress: JSON.stringify({ fullName: "Client Test", line1: "1 rue", city: "Paris", postalCode: "75001", country: "France" }),
      items: {
        create: lines.map((line) => ({
          productId: line.shop.product.id,
          vendorId: line.shop.vendor.id,
          productName: line.shop.product.name,
          qty: line.qty ?? 1,
          price: 100,
          commission: 10 * (line.qty ?? 1),
        })),
      },
    },
  });
  // Same stock move as the checkout.
  for (const line of lines) {
    const qty = line.qty ?? 1;
    await prisma.product.update({ where: { id: line.shop.product.id }, data: { stock: { decrement: qty }, sold: { increment: qty } } });
  }
  orderIds.push(order.id);
  return order;
}

async function orderState(orderId: string, walletId: string) {
  const [order, wallet, transactions, notifications] = await Promise.all([
    prisma.order.findUnique({ where: { id: orderId }, include: { items: { orderBy: { id: "asc" } } } }),
    prisma.wallet.findUnique({ where: { id: walletId } }),
    prisma.transaction.findMany({ where: { orderId } }),
    prisma.notification.count({ where: { userId: { in: userIds } } }),
  ]);
  return { order, wallet, transactions, notifications };
}

before(async () => {
  process.env.AKEE_DATABASE_URL =
    process.env.AKEE_TEST_DATABASE_URL ?? "postgresql://akee:akee@localhost:5432/akeemarket_test?schema=public";
  process.env.AKEE_RESEND_API_KEY = "";
  const db = await import("../src/lib/prisma");
  prisma = db.prisma;
  const orders = await import("../src/lib/orders");
  settleOrderPayment = orders.settleOrderPayment;
  changeOrderStatusAsVendor = orders.changeOrderStatusAsVendor as typeof changeOrderStatusAsVendor;
  orderStatusFromItems = orders.orderStatusFromItems;

  const category = await prisma.category.create({ data: { name: "Test vendeur", slug: `vs-category-${Date.now()}`, position: 0 } });
  categoryId = category.id;
});

afterEach(async () => {
  for (const orderId of orderIds.splice(0)) {
    await prisma.transaction.deleteMany({ where: { orderId } });
    await prisma.order.delete({ where: { id: orderId } });
  }
  await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.ticket.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.vendor.deleteMany({ where: { id: { in: vendorIds.splice(0) } } });
  await prisma.user.deleteMany({ where: { id: { in: userIds.splice(0) } } });
});

beforeEach(() => {
  userIds.length = 0;
  vendorIds.length = 0;
  orderIds.length = 0;
});

after(async () => {
  await prisma.product.deleteMany({ where: { categoryId } });
  await prisma.category.delete({ where: { id: categoryId } }).catch(() => null);
  await prisma.$disconnect();
});

test("un vendeur ne peut pas changer une commande sans article à lui", async () => {
  const awa = await makeShop("Awa");
  const karite = await makeShop("Karite");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: karite }]);

  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "CANCELLED" });
  assert.deepEqual(result, { ok: false, reason: "droit" });

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "PENDING");
  assert.equal(s.order?.paymentStatus, "PENDING");
  assert.equal(s.order?.items[0].status, "PENDING");
  assert.equal(s.wallet?.balance, 0);
  assert.equal(s.transactions.length, 0);
});

test("un identifiant de commande inconnu est refusé sans rien casser", async () => {
  const awa = await makeShop("Awa");
  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: "commande-inexistante", status: "SHIPPED" });
  assert.deepEqual(result, { ok: false, reason: "droit" });
});

test("un vendeur d'une commande payée étrangère ne déclenche aucun remboursement", async () => {
  const awa = await makeShop("Awa");
  const karite = await makeShop("Karite");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: karite, qty: 2 }]);
  await settleOrderPayment(order.id);
  const paid = await prisma.wallet.findUnique({ where: { id: karite.wallet.id } });
  assert.equal(paid?.balance, 180);

  for (const status of ["SHIPPED", "DELIVERED", "CANCELLED"]) {
    assert.deepEqual(await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status }), {
      ok: false,
      reason: "droit",
    });
  }

  const s = await orderState(order.id, karite.wallet.id);
  assert.equal(s.order?.status, "PAID");
  assert.equal(s.order?.paymentStatus, "PAID");
  assert.equal(s.wallet?.balance, 180);
  assert.equal(s.transactions.length, 1);
  assert.equal(s.order?.items[0].status, "PAID");
});

test("un vendeur peut expédier une commande qui contient son article", async () => {
  const awa = await makeShop("Awa");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa }]);

  const result = await changeOrderStatusAsVendor({
    vendorId: awa.vendor.id,
    orderId: order.id,
    status: "SHIPPED",
    tracking: "AKEE-FR-1",
    carrier: "DHL",
  });
  assert.equal(result.ok, true);
  if (!result.ok) return;

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "SHIPPED");
  assert.equal(s.order?.items[0].status, "SHIPPED");
  assert.equal(s.order?.trackingNumber, "AKEE-FR-1");
  assert.equal(s.order?.carrier, "DHL");
});

test("le statut de la commande suit l'article le moins avancé", () => {
  assert.equal(orderStatusFromItems([{ status: "SHIPPED" }, { status: "PAID" }], "PAID"), "PAID");
  assert.equal(orderStatusFromItems([{ status: "SHIPPED" }, { status: "DELIVERED" }], "PAID"), "SHIPPED");
  assert.equal(orderStatusFromItems([{ status: "DELIVERED" }], "PAID"), "DELIVERED");
  assert.equal(orderStatusFromItems([{ status: "CANCELLED" }, { status: "DELIVERED" }], "REFUNDED"), "DELIVERED");
  assert.equal(orderStatusFromItems([{ status: "CANCELLED" }], "REFUNDED"), "CANCELLED");
  assert.equal(orderStatusFromItems([{ status: "PREPARING" }, { status: "CANCELLED" }], "PAID"), "PREPARING");
});

test("un vendeur ne peut pas annuler une commande partagée", async () => {
  const awa = await makeShop("Awa");
  const karite = await makeShop("Karite");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa }, { shop: karite }], "PAID");
  await prisma.wallet.update({ where: { id: awa.wallet.id }, data: { balance: 90 } });
  await prisma.wallet.update({ where: { id: karite.wallet.id }, data: { balance: 90 } });

  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "CANCELLED" });
  assert.deepEqual(result, { ok: false, reason: "partage" });

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "PENDING");
  assert.equal(s.order?.paymentStatus, "PAID");
  assert.equal(s.wallet?.balance, 90);
  const other = await prisma.wallet.findUnique({ where: { id: karite.wallet.id } });
  assert.equal(other?.balance, 90);
  assert.equal(s.transactions.length, 0);
});

test("un vendeur ne peut pas livrer une commande partagée en paiement à la livraison", async () => {
  const awa = await makeShop("Awa");
  const karite = await makeShop("Karite");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa }, { shop: karite }], "PENDING", "COD");

  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "DELIVERED" });
  assert.deepEqual(result, { ok: false, reason: "partage" });

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.paymentStatus, "PENDING");
  assert.equal(s.order?.items[0].status, "PENDING");
});

test("une commande partagée reste au statut du vendeur qui n'a pas expédié", async () => {
  const awa = await makeShop("Awa");
  const karite = await makeShop("Karite");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa }, { shop: karite }], "PAID");
  await prisma.orderItem.updateMany({ where: { orderId: order.id }, data: { status: "PAID" } });
  await prisma.order.update({ where: { id: order.id }, data: { status: "PAID" } });

  // Awa ships alone: the order must not look shipped for the whole order.
  assert.equal((await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "SHIPPED" })).ok, true);
  let s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "PAID");
  assert.deepEqual(s.order?.items.map((i) => [i.vendorId, i.status]), [
    [awa.vendor.id, "SHIPPED"],
    [karite.vendor.id, "PAID"],
  ]);

  // Karité ships too: now the whole order is shipped.
  assert.equal((await changeOrderStatusAsVendor({ vendorId: karite.vendor.id, orderId: order.id, status: "SHIPPED" })).ok, true);
  s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "SHIPPED");

  // Awa delivers its parcel: the order stays shipped until Karité does too.
  assert.equal((await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "DELIVERED" })).ok, true);
  s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "SHIPPED");

  assert.equal((await changeOrderStatusAsVendor({ vendorId: karite.vendor.id, orderId: order.id, status: "DELIVERED" })).ok, true);
  s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "DELIVERED");
  assert.equal(s.order?.paymentStatus, "PAID");
});

test("un vendeur peut expédier une commande partagée non payée, sans toucher à l'argent", async () => {
  const awa = await makeShop("Awa");
  const karite = await makeShop("Karite");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa }, { shop: karite }]);

  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "SHIPPED" });
  assert.equal(result.ok, true);

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "PENDING");
  const statuses = s.order?.items.map((i) => [i.vendorId, i.status]);
  assert.deepEqual(statuses, [
    [awa.vendor.id, "SHIPPED"],
    [karite.vendor.id, "PENDING"],
  ]);
});

test("annuler sa propre commande payée rembourse le client", async () => {
  const awa = await makeShop("Awa");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa, qty: 2 }]);
  await settleOrderPayment(order.id);

  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "CANCELLED" });
  assert.equal(result.ok, true);

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "CANCELLED");
  assert.equal(s.order?.paymentStatus, "REFUNDED");
  assert.equal(s.wallet?.balance, 0);
  assert.deepEqual(s.transactions.map((t: { type: string }) => t.type).sort(), ["REFUND", "SALE"]);
  const product = await prisma.product.findUnique({ where: { id: awa.product.id } });
  assert.equal(product?.stock, 5);
  assert.equal(product?.sold, 0);
});

test("annuler sa propre commande non payée remet le stock en vente", async () => {
  const awa = await makeShop("Awa");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa, qty: 2 }]);

  const result = await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "CANCELLED" });
  assert.equal(result.ok, true);

  const s = await orderState(order.id, awa.wallet.id);
  assert.equal(s.order?.status, "CANCELLED");
  assert.equal(s.order?.paymentStatus, "PENDING");
  assert.equal(s.wallet?.balance, 0);
  assert.equal(s.transactions.length, 0);
  const product = await prisma.product.findUnique({ where: { id: awa.product.id } });
  assert.equal(product?.stock, 5);
  assert.equal(product?.sold, 0);
});

test("une commande clôturée ou un statut inconnu sont refusés", async () => {
  const awa = await makeShop("Awa");
  const client = await makeClient();
  const order = await makeOrder(client.id, [{ shop: awa }]);
  await prisma.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } });

  assert.deepEqual(await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "SHIPPED" }), {
    ok: false,
    reason: "clos",
  });
  assert.deepEqual(await changeOrderStatusAsVendor({ vendorId: awa.vendor.id, orderId: order.id, status: "PAID" }), {
    ok: false,
    reason: "statut",
  });
});
