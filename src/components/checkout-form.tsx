"use client";

import { useState } from "react";
import { Check, Landmark, Truck, Zap } from "lucide-react";
import { checkoutAction } from "@/app/actions/cart";
import { formatPrice, PAYMENT_LABELS } from "@/lib/utils";
import { Alert } from "./ui";

type Line = { name: string; qty: number; price: number; image: string; vendorName: string };
type Address = { id: string; label: string; fullName: string; phone: string; line1: string; line2: string | null; city: string; postalCode: string; country: string; isDefault: boolean };

const steps = ["Adresse", "Livraison", "Paiement"];

export function CheckoutForm({
  lines,
  subtotal,
  shipping,
  tax,
  discount,
  total,
  addresses,
  userName,
  bank,
  error,
}: {
  lines: Line[];
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  addresses: Address[];
  userName: string;
  bank: { enabled: boolean; accountHolder: string; bankName: string; iban: string; bic: string; instructions: string };
  error?: string;
}) {
  const [step, setStep] = useState(1);
  const [shippingMode, setShippingMode] = useState("standard");
  const def = addresses.find((a) => a.isDefault) ?? addresses[0];
  const [form, setForm] = useState({
    fullName: def?.fullName ?? userName,
    phone: def?.phone ?? "",
    line1: def?.line1 ?? "",
    line2: def?.line2 ?? "",
    city: def?.city ?? "",
    postalCode: def?.postalCode ?? "",
    country: def?.country ?? "France",
  });

  const express = shippingMode === "express" ? 6.9 : 0;
  const grandTotal = total + express;

  function pickAddress(a: Address) {
    setForm({ fullName: a.fullName, phone: a.phone, line1: a.line1, line2: a.line2 ?? "", city: a.city, postalCode: a.postalCode, country: a.country });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div>
        {/* stepper */}
        <ol className="mb-6 flex items-center gap-2">
          {steps.map((s, i) => {
            const n = i + 1;
            return (
              <li key={s} className="flex flex-1 items-center gap-2">
                <span
                  className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    step > n ? "bg-success-400 text-white" : step === n ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                  aria-current={step === n ? "step" : undefined}
                >
                  {step > n ? <Check className="h-4 w-4" /> : n}
                </span>
                <span className={`hidden text-sm font-medium sm:block ${step === n ? "text-ink dark:text-white" : "text-slate-500"}`}>{s}</span>
                {i < steps.length - 1 && <span className="mx-1 h-px flex-1 bg-slate-200 dark:bg-slate-800" />}
              </li>
            );
          })}
        </ol>

        {error && (
          <div className="mb-4">
            <Alert>
              {error === "virement"
                ? "Le paiement par virement est momentanément indisponible. Réessayez plus tard."
                : "Adresse incomplète : renseignez la rue, la ville et le code postal."}
            </Alert>
          </div>
        )}

        <form action={checkoutAction} className="space-y-5">
          {/* STEP 1 */}
          <section className={step === 1 ? "block" : "hidden"} aria-labelledby="step1">
            <h2 id="step1" className="font-heading text-lg font-bold">Adresse de livraison</h2>
            {addresses.length > 0 && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {addresses.map((a) => (
                  <button key={a.id} type="button" onClick={() => pickAddress(a)} className="rounded-xl border border-slate-200 p-3 text-left text-sm hover:border-brand-400 dark:border-slate-800">
                    <span className="font-semibold">{a.label}</span>
                    <span className="block text-xs text-slate-500 dark:text-slate-400">{a.fullName} · {a.line1}, {a.postalCode} {a.city}</span>
                  </button>
                ))}
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="fullName">Nom complet</label>
                <input id="fullName" name="fullName" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="input" autoComplete="name" />
              </div>
              <div>
                <label className="label" htmlFor="phone">Téléphone</label>
                <input id="phone" name="phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input" autoComplete="tel" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="line1">Adresse</label>
                <input id="line1" name="line1" required value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="input" autoComplete="address-line1" placeholder="12 rue de la Paix" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="line2">Complément (facultatif)</label>
                <input id="line2" name="line2" value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className="input" autoComplete="address-line2" />
              </div>
              <div>
                <label className="label" htmlFor="postalCode">Code postal</label>
                <input id="postalCode" name="postalCode" required value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="input" autoComplete="postal-code" />
              </div>
              <div>
                <label className="label" htmlFor="city">Ville</label>
                <input id="city" name="city" required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input" autoComplete="address-level2" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="country">Pays</label>
                <select id="country" name="country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} className="input">
                  {["France", "Belgique", "Suisse", "Italie", "Espagne", "Côte d'Ivoire", "Sénégal", "Maroc", "Burkina Faso"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <button type="button" onClick={() => setStep(2)} className="btn-dark mt-5">Continuer vers la livraison</button>
          </section>

          {/* STEP 2 */}
          <section className={step === 2 ? "block" : "hidden"} aria-labelledby="step2">
            <h2 id="step2" className="font-heading text-lg font-bold">Mode de livraison</h2>
            <div className="mt-3 space-y-2">
              {[
                { id: "standard", icon: Truck, title: "Standard — 3 à 5 jours", price: shipping },
                { id: "express", icon: Zap, title: "Express — 24 à 48 h", price: 6.9 },
              ].map((o) => (
                <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${shippingMode === o.id ? "border-brand-600 bg-brand-50/60 dark:bg-brand-500/10" : "border-slate-200 dark:border-slate-800"}`}>
                  <input type="radio" name="shipping" value={o.id} checked={shippingMode === o.id} onChange={() => setShippingMode(o.id)} className="h-4 w-4 text-brand-600" />
                  <o.icon className="h-5 w-5 text-brand-600 dark:text-brand-300" />
                  <span className="text-sm font-medium">{o.title}</span>
                  <span className="ml-auto text-sm font-semibold">{o.price === 0 ? "Offerte" : formatPrice(o.price)}</span>
                </label>
              ))}
            </div>
            <div className="mt-4 rounded-xl border border-slate-200 p-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
              <p className="font-semibold text-ink dark:text-white">Livraison suivie</p>
              <p className="mt-1">Vous recevez un numéro de suivi par email dès l&apos;expédition. Livraison groupée par vendeur.</p>
            </div>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setStep(1)} className="btn-outline">← Retour</button>
              <button type="button" onClick={() => setStep(3)} className="btn-dark">Continuer vers le paiement</button>
            </div>
          </section>

          {/* STEP 3 */}
          <section className={step === 3 ? "block" : "hidden"} aria-labelledby="step3">
            <h2 id="step3" className="font-heading text-lg font-bold">Paiement par virement bancaire</h2>
            <input type="hidden" name="paymentMethod" value="TRANSFER" />
            <div className="mt-3 rounded-xl border border-brand-600 bg-brand-50/60 p-4 dark:bg-brand-500/10">
              <div className="flex items-center gap-3">
                <Landmark className="h-5 w-5 text-brand-600 dark:text-brand-300" />
                <span className="text-sm font-medium">{PAYMENT_LABELS.TRANSFER}</span>
              </div>
              {bank.iban ? (
                <dl className="mt-3 space-y-1.5 text-sm">
                  {bank.accountHolder && <div className="flex justify-between gap-2"><dt className="text-slate-500">Titulaire du compte</dt><dd className="text-right font-semibold">{bank.accountHolder}</dd></div>}
                  {bank.bankName && <div className="flex justify-between gap-2"><dt className="text-slate-500">Banque</dt><dd className="text-right font-semibold">{bank.bankName}</dd></div>}
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">IBAN</dt><dd className="break-all text-right font-mono font-semibold">{bank.iban}</dd></div>
                  {bank.bic && <div className="flex justify-between gap-2"><dt className="text-slate-500">BIC</dt><dd className="text-right font-mono font-semibold">{bank.bic}</dd></div>}
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">Montant</dt><dd className="font-semibold">{formatPrice(grandTotal)}</dd></div>
                  <div className="flex justify-between gap-2"><dt className="text-slate-500">Référence</dt><dd className="text-right text-xs text-slate-600 dark:text-slate-400">Votre numéro de commande</dd></div>
                </dl>
              ) : (
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Les coordonnées bancaires s&apos;affichent après la commande et sont envoyées par email.</p>
              )}
              {bank.instructions && <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{bank.instructions}</p>}
            </div>
            {!bank.enabled && (
              <div className="mt-3"><Alert>Le paiement par virement est momentanément indisponible.</Alert></div>
            )}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setStep(2)} className="btn-outline">← Retour</button>
              <button type="submit" disabled={!bank.enabled} className="btn-primary flex-1 py-3 disabled:cursor-not-allowed disabled:opacity-50">Confirmer ma commande — {formatPrice(grandTotal)}</button>
            </div>
          </section>

          <input type="hidden" name="_step" value={step} />
        </form>
      </div>

      {/* summary */}
      <aside>
        <div className="card sticky top-28 p-5">
          <h2 className="font-heading text-base font-bold">Votre commande</h2>
          <ul className="mt-3 max-h-64 space-y-3 overflow-y-auto pr-1">
            {lines.map((l, i) => (
              <li key={i} className="flex gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={l.image} alt="" className="h-12 w-12 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-medium">{l.name}</p>
                  <p className="text-[11px] text-slate-500">{l.vendorName} · ×{l.qty}</p>
                </div>
                <p className="text-xs font-semibold">{formatPrice(l.price * l.qty)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-1.5 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
            <div className="flex justify-between"><dt className="text-slate-500">Sous-total</dt><dd>{formatPrice(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">Livraison</dt><dd>{shipping + express === 0 ? "Offerte" : formatPrice(shipping + express)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-500">dont TVA</dt><dd>{formatPrice(tax)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-emerald-600"><dt>Remise</dt><dd>-{formatPrice(discount)}</dd></div>}
            <div className="flex justify-between border-t border-slate-200 pt-2 font-bold dark:border-slate-800"><dt>Total</dt><dd>{formatPrice(grandTotal)}</dd></div>
          </dl>
        </div>
      </aside>
    </div>
  );
}
