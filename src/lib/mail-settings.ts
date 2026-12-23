import { setSetting } from "@/lib/site-settings";

/**
 * Enregistre les réglages d'envoi saisis dans l'admin.
 * - Un champ clé vide garde la clé actuelle ; la case « Effacer » la supprime.
 * - L'expéditeur suit le champ du formulaire (vide = valeur par défaut).
 */
export async function saveMailSettings(formData: FormData): Promise<void> {
  if (formData.has("mailFrom")) {
    await setSetting("mailFrom", String(formData.get("mailFrom") ?? "").trim());
  }
  const resendKey = String(formData.get("resendApiKey") ?? "").trim();
  if (resendKey) await setSetting("resendApiKey", resendKey);
  else if (String(formData.get("clearResendApiKey") ?? "") === "on") await setSetting("resendApiKey", "");
}
