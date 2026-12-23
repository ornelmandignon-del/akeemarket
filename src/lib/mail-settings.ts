import { prisma } from "@/lib/prisma";

/** Clés d'envoi des emails, modifiables depuis l'admin. */
export const MAIL_SETTING_KEYS = ["resendApiKey", "mailFrom"] as const;

/**
 * Enregistre les réglages d'envoi saisis dans l'admin.
 * - Un champ clé vide garde la clé actuelle ; la case « Effacer » la supprime.
 * - L'expéditeur suit le champ du formulaire (vide = valeur par défaut).
 */
export async function saveMailSettings(formData: FormData): Promise<void> {
  if (formData.has("mailFrom")) {
    const mailFrom = String(formData.get("mailFrom") ?? "").trim();
    await prisma.setting.upsert({ where: { key: "mailFrom" }, update: { value: mailFrom }, create: { key: "mailFrom", value: mailFrom } });
  }
  const resendKey = String(formData.get("resendApiKey") ?? "").trim();
  if (resendKey) {
    await prisma.setting.upsert({ where: { key: "resendApiKey" }, update: { value: resendKey }, create: { key: "resendApiKey", value: resendKey } });
  } else if (String(formData.get("clearResendApiKey") ?? "") === "on") {
    await prisma.setting.upsert({ where: { key: "resendApiKey" }, update: { value: "" }, create: { key: "resendApiKey", value: "" } });
  }
}
