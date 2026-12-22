import { Landmark } from "lucide-react";
import { getSiteSettings } from "@/lib/site-settings";
import { formatPrice } from "@/lib/utils";

/**
 * Affiche les coordonnées bancaires (stockées côté serveur, modifiables dans
 * l'admin) pour régler une commande par virement.
 */
export async function BankTransferDetails({ amount, reference }: { amount: number; reference: string }) {
  const settings = await getSiteSettings();
  const rows: { label: string; value: string; mono?: boolean }[] = [
    { label: "Titulaire du compte", value: settings.bankAccountHolder },
    { label: "Banque", value: settings.bankName },
    { label: "IBAN", value: settings.bankIban, mono: true },
    { label: "BIC", value: settings.bankBic, mono: true },
    { label: "Montant", value: formatPrice(amount) },
    { label: "Référence", value: reference, mono: true },
  ].filter((r) => r.value);

  return (
    <section className="card mt-4 p-5 text-left text-sm">
      <h2 className="flex items-center gap-2 font-heading text-base font-bold">
        <Landmark className="h-4 w-4" /> Paiement par virement bancaire
      </h2>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Effectuez le virement avec ces coordonnées. Votre commande sera préparée dès réception du paiement.
      </p>
      {rows.length > 0 ? (
        <dl className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((r) => (
            <div key={r.label} className="flex flex-wrap justify-between gap-2 py-2">
              <dt className="text-slate-500">{r.label}</dt>
              <dd className={r.mono ? "break-all font-mono font-semibold" : "font-semibold"}>{r.value}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-slate-500">Les coordonnées bancaires seront envoyées par email.</p>
      )}
      {settings.bankTransferInstructions && (
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{settings.bankTransferInstructions}</p>
      )}
    </section>
  );
}
