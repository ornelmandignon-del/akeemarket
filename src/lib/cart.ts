import "server-only";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import { parseImages } from "./utils";

export type CartItem = { productId: string; variantId?: string; qty: number };
export type CartLine = {
  productId: string;
  variantId?: string;
  qty: number;
  name: string;
  slug: string;
  price: number;
  image: string;
  stock: number;
  stockTracked: boolean;
  vendorId: string;
  vendorName: string;
  vendorSlug: string;
};

export type CartTotals = {
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  coupon?: { code: string; amount: number } | null;
};

export const CART_COOKIE = "akee_cart";
export const COUPON_COOKIE = "akee_coupon";
const SHIPPING_PER_VENDOR = 490;
const FREE_SHIPPING_FROM = 8000;
const TAX_RATE = 0.2;

export async function readCart(): Promise<CartItem[]> {
  const raw = (await cookies()).get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const items = JSON.parse(decodeURIComponent(raw));
    if (!Array.isArray(items)) return [];
    return items
      .filter((i) => i && typeof i.productId === "string")
      .map((i) => ({ productId: i.productId, variantId: i.variantId || undefined, qty: Math.max(1, Math.min(99, Number(i.qty) || 1)) }));
  } catch {
    return [];
  }
}

export async function writeCart(items: CartItem[]) {
  (await cookies()).set(CART_COOKIE, encodeURIComponent(JSON.stringify(items)), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function cartCount() {
  const items = await readCart();
  return items.reduce((s, i) => s + i.qty, 0);
}

export async function getCartDetails() {
  const items = await readCart();
  if (!items.length) return { lines: [] as CartLine[], totals: computeTotals([]), items };

  const products = await prisma.product.findMany({
    where: { id: { in: items.map((i) => i.productId) } },
    include: { vendor: true, variants: true },
  });

  const lines: CartLine[] = [];
  for (const item of items) {
    const p = products.find((x) => x.id === item.productId);
    if (!p) continue;
    const variant = item.variantId ? p.variants.find((v) => v.id === item.variantId) : undefined;
    lines.push({
      productId: p.id,
      variantId: item.variantId,
      qty: item.qty,
      name: p.name + (variant ? ` — ${variant.name}: ${variant.value}` : ""),
      slug: p.slug,
      price: variant?.price ?? p.price,
      image: parseImages(p.images)[0] ?? "",
      stock: variant?.stock ?? p.stock,
      stockTracked: variant ? true : p.stockTracked,
      vendorId: p.vendorId,
      vendorName: p.vendor.shopName,
      vendorSlug: p.vendor.slug,
    });
  }
  return { lines, totals: computeTotals(lines), items };
}

function computeTotals(lines: { price: number; qty: number; vendorId: string }[]): CartTotals {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const vendors = new Set(lines.map((l) => l.vendorId));
  const shipping = subtotal === 0 ? 0 : [...vendors].reduce((s, v) => {
    const vendorTotal = lines.filter((l) => l.vendorId === v).reduce((x, l) => x + l.price * l.qty, 0);
    return s + (vendorTotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_PER_VENDOR);
  }, 0);
  // Prices are TTC (see the sales terms): the tax is already inside the goods
  // amount, so the total is goods plus shipping, and the tax is only shown.
  const tax = Math.round((subtotal * TAX_RATE) / (1 + TAX_RATE));
  return {
    subtotal: round(subtotal),
    shipping: round(shipping),
    tax,
    discount: 0,
    total: round(subtotal + shipping),
    coupon: null,
  };
}

export async function applyCouponToTotals(totals: CartTotals, subtotal: number): Promise<CartTotals> {
  const code = (await cookies()).get(COUPON_COOKIE)?.value;
  if (!code) return totals;
  const coupon = await prisma.coupon.findUnique({ where: { code } });
  if (!coupon || !coupon.active || coupon.usedCount >= coupon.usageLimit) return totals;
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return totals;
  if (subtotal < coupon.minAmount) return { ...totals, coupon: { code, amount: 0 } };
  const amount = coupon.type === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
  return withDiscount(totals, amount, code);
}

/**
 * The discount comes off the goods before VAT: the tax drops with the discount,
 * so cart, checkout and invoice all show the same taxable base. Prices are TTC,
 * so the reduced goods amount drives both the tax part and the total.
 */
function withDiscount(totals: CartTotals, amount: number, code: string): CartTotals {
  const taxable = Math.max(0, totals.subtotal - amount);
  const tax = Math.round((taxable * TAX_RATE) / (1 + TAX_RATE));
  return {
    ...totals,
    tax,
    discount: amount,
    total: round(taxable + totals.shipping),
    coupon: { code, amount },
  };
}

function round(n: number) {
  return Math.round(n);
}

export const SHIPPING_INFO = { SHIPPING_PER_VENDOR, FREE_SHIPPING_FROM, TAX_RATE };
