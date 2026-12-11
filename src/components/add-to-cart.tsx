"use client";

import { useState } from "react";
import { Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { addToCartAction } from "@/app/actions/cart";
import { formatPrice } from "@/lib/utils";

type Variant = { id: string; name: string; value: string; price: number | null; stock: number };

const MAX_QTY = 99;

export function AddToCart({ productId, price, stock, tracked, variants, back }: { productId: string; price: number; stock: number; tracked: boolean; variants: Variant[]; back: string }) {
  const [variantId, setVariantId] = useState<string>(variants[0]?.id ?? "");
  const [qty, setQty] = useState(1);
  const selected = variants.find((v) => v.id === variantId);
  const unit = selected?.price ?? price;
  const available = selected ? selected.stock : stock;
  const quantityKnown = Boolean(selected) || tracked;
  const max = quantityKnown ? Math.max(1, available) : MAX_QTY;
  const names = [...new Set(variants.map((v) => v.name))];

  return (
    <form action={addToCartAction} className="space-y-4">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="qty" value={qty} />

      {names.map((n) => (
        <div key={n}>
          <p className="label">{n}</p>
          <div className="flex flex-wrap gap-2">
            {variants
              .filter((v) => v.name === n)
              .map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariantId(v.id)}
                  aria-pressed={variantId === v.id}
                  className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                    variantId === v.id
                      ? "border-brand-600 bg-brand-600 text-white"
                      : "border-slate-300 text-slate-700 hover:border-brand-400 dark:border-slate-700 dark:text-slate-200"
                  }`}
                >
                  {v.value}
                </button>
              ))}
          </div>
        </div>
      ))}

      <div className="flex items-center gap-3">
        <div className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700">
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="p-2.5 text-slate-600 hover:text-brand-600 dark:text-slate-300" aria-label="Diminuer la quantité">
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-9 text-center text-sm font-semibold" aria-live="polite">{qty}</span>
          <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} className="p-2.5 text-slate-600 hover:text-brand-600 dark:text-slate-300" aria-label="Augmenter la quantité">
            <Plus className="h-4 w-4" />
          </button>
        </div>
        {quantityKnown && <p className="text-sm text-slate-500 dark:text-slate-400">{max} disponibles</p>}
        <p className="ml-auto font-heading text-lg font-bold text-brand-700 dark:text-white">{formatPrice(unit * qty)}</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="submit" disabled={stock === 0} className="btn-primary flex-1 py-3">
          <ShoppingBag className="h-4 w-4" /> Ajouter au panier
        </button>
        <button type="submit" name="mode" value="buy" disabled={stock === 0} className="btn-dark flex-1 py-3">
          <Zap className="h-4 w-4" /> Acheter maintenant
        </button>
      </div>
      {stock === 0 && <p className="text-sm font-medium text-red-600">Produit momentanément épuisé.</p>}
    </form>
  );
}
