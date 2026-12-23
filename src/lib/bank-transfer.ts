import { prisma } from "@/lib/prisma";
import { getSiteSettings } from "@/lib/site-settings";

/** Clés des coordonnées bancaires, modifiables depuis l'admin. */
export const BANK_SETTING_KEYS = [
  "bankAccountHolder",
  "bankName",
  "bankIban",
  "bankBic",
  "bankTransferInstructions",
] as const;

/**
 * Enregistre les coordonnées du virement saisies dans l'admin.
 * Une valeur vide efface la clé ; la case cochée active le virement.
 */
export async function saveBankTransferSettings(formData: FormData): Promise<boolean> {
  for (const key of BANK_SETTING_KEYS) {
    const value = String(formData.get(key) ?? "").trim();
    await prisma.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
  }
  const enabled = String(formData.get("bankTransferEnabled") ?? "") === "on";
  await prisma.setting.upsert({
    where: { key: "bankTransferEnabled" },
    update: { value: enabled ? "true" : "false" },
    create: { key: "bankTransferEnabled", value: enabled ? "true" : "false" },
  });
  return enabled;
}

export type BankTransferPayment = { ok: true; method: "TRANSFER" } | { ok: false; error: "virement" };

/**
 * Moyen de paiement côté serveur : seul le virement bancaire est accepté,
 * et seulement s'il est activé dans l'admin. Le choix envoyé par le client
 * est ignoré.
 */
export async function resolveBankTransferPayment(requestedMethod?: string): Promise<BankTransferPayment> {
  void requestedMethod;
  const settings = await getSiteSettings();
  if (settings.bankTransferEnabled !== "true") return { ok: false, error: "virement" };
  return { ok: true, method: "TRANSFER" };
}
