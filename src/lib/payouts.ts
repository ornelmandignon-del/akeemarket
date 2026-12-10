import { prisma } from "./prisma";

const TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ["VALIDATED", "REJECTED"],
  VALIDATED: ["PAID", "REJECTED"],
  PAID: [],
  REJECTED: [],
};

export async function updatePayoutStatus(txId: string, status: string): Promise<boolean> {
  const allowed = ["REQUESTED", "VALIDATED", "PAID", "REJECTED"];
  if (!allowed.includes(status)) return false;

  const tx = await prisma.transaction.findUnique({ where: { id: txId } });
  if (!tx || tx.type !== "PAYOUT") return false;

  const current = tx.status;
  if (current === status) return true; // idempotent no-op

  if (!(TRANSITIONS[current] ?? []).includes(status)) return false;

  const amount = Math.abs(tx.amount);

  if (status === "PAID") {
    await prisma.wallet.update({ where: { id: tx.walletId }, data: { pending: { decrement: amount } } });
  } else if (status === "REJECTED") {
    await prisma.wallet.update({ where: { id: tx.walletId }, data: { balance: { increment: amount }, pending: { decrement: amount } } });
  }

  await prisma.transaction.update({ where: { id: txId }, data: { status } });
  return true;
}