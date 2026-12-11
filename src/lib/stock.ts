import type { Prisma } from "@prisma/client";

/**
 * Take units from the shelf only if enough are left.
 * The test and the decrement are one SQL statement, so two buyers cannot take
 * the same last unit. Returns false when the stock is too low.
 */
export async function takeStock(tx: Prisma.TransactionClient, productId: string, qty: number) {
  // Quantité inconnue : seule la disponibilité compte, le nombre ne bouge pas.
  const untracked = await tx.product.updateMany({
    where: { id: productId, stockTracked: false, stock: { gt: 0 } },
    data: { sold: { increment: qty } },
  });
  if (untracked.count === 1) return true;

  const result = await tx.product.updateMany({
    where: { id: productId, stock: { gte: qty } },
    data: { stock: { decrement: qty }, sold: { increment: qty } },
  });
  return result.count === 1;
}

/** Same rule for a variant (a size, a colour): take only what is left. */
export async function takeVariantStock(tx: Prisma.TransactionClient, variantId: string, qty: number) {
  const result = await tx.variant.updateMany({
    where: { id: variantId, stock: { gte: qty } },
    data: { stock: { decrement: qty } },
  });
  return result.count === 1;
}
