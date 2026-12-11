import Link from "next/link";
import { Heart } from "lucide-react";
import { StarRating } from "./ui";
import { addToCartAction } from "@/app/actions/cart";
import { toggleWishlistAction } from "@/app/actions/account";
import { formatPrice, parseImages } from "@/lib/utils";

export type CardProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  comparePrice: number | null;
  images: string;
  rating: number;
  reviewCount: number;
  stock: number;
  featured?: boolean;
  vendor?: { shopName: string; slug: string } | null;
};

export function ProductCard({ product, back = "/products", wishlisted = false }: { product: CardProduct; back?: string; wishlisted?: boolean }) {
  const img = parseImages(product.images)[0] ?? "";
  const off = product.comparePrice && product.comparePrice > product.price ? Math.round(((product.comparePrice - product.price) / product.comparePrice) * 100) : 0;

  return (
    <article className="group relative flex flex-col rounded-xl border border-slate-200/90 bg-white p-2.5 transition hover:border-slate-300 hover:shadow-[0_16px_40px_-24px_rgba(15,23,42,.35)] dark:border-slate-800 dark:bg-slate-900">
      <Link href={`/products/${product.slug}`} className="relative block aspect-square overflow-hidden rounded-lg bg-[#f3f4f6] dark:bg-slate-800">
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={product.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        ) : (
          <div className="grid h-full w-full place-items-center text-3xl font-bold text-slate-300">A</div>
        )}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {off > 0 && <span className="rounded bg-action-400 px-1.5 py-0.5 text-[10px] font-bold text-white">-{off}%</span>}
        </div>
      </Link>

      <form action={toggleWishlistAction} className="absolute right-4 top-4">
        <input type="hidden" name="productId" value={product.id} />
        <input type="hidden" name="back" value={back} />
        <button
          type="submit"
          aria-label="Ajouter aux favoris"
          className="grid h-8 w-8 place-items-center rounded-full border border-slate-200/80 bg-white/95 text-slate-500 shadow-sm transition hover:text-action-500 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-300"
        >
          <Heart className={wishlisted ? "h-4 w-4 fill-action-500 text-action-500" : "h-4 w-4"} strokeWidth={1.8} />
        </button>
      </form>

      <div className="flex flex-1 flex-col px-1 pb-0.5 pt-3">
        <Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-[36px] text-[13px] font-semibold leading-snug text-ink hover:text-brand-600 dark:text-slate-100 dark:hover:text-brand-300">
          {product.name}
        </Link>
        <div className="mt-1.5 flex items-center gap-1.5">
          <StarRating value={product.rating} size={11} />
          <span className="text-[11px] text-slate-400">({product.reviewCount})</span>
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <p className="font-heading text-[15px] font-bold text-ink dark:text-white">{formatPrice(product.price)}</p>
          {off > 0 && <p className="text-[11px] text-slate-400 line-through">{formatPrice(product.comparePrice!)}</p>}
        </div>
        <p className={`mt-1 text-[11px] font-medium ${product.stock === 0 ? "text-action-500" : "text-emerald-600 dark:text-emerald-400"}`}>
          {product.stock === 0 ? "Rupture de stock" : "En stock"}
        </p>
        <form action={addToCartAction} className="mt-auto pt-3">
          <input type="hidden" name="productId" value={product.id} />
          <input type="hidden" name="back" value={back} />
          <button
            type="submit"
            disabled={product.stock === 0}
            className="w-full rounded-lg bg-[#121418] py-2 text-[11.5px] font-semibold text-white transition hover:bg-brand-600 disabled:bg-slate-200 disabled:text-slate-400 dark:bg-white dark:text-slate-900 dark:hover:bg-brand-500 dark:hover:text-white"
          >
            Ajouter au panier
          </button>
        </form>
      </div>
    </article>
  );
}
