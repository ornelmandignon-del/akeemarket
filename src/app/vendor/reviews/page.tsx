import Link from "next/link";
import { Star } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { Alert, EmptyState, StarRating } from "@/components/ui";
import { replyReviewAction } from "@/app/actions/vendor";
import { dateLabel } from "@/lib/utils";

export const metadata = { title: "Avis clients" };

export default async function VendorReviewsPage(props: { searchParams: Promise<{ saved?: string }> }) {
  const searchParams = await props.searchParams;
  const { vendor } = await getVendorContext();
  const reviews = await prisma.review.findMany({
    where: { product: { vendorId: vendor.id } },
    include: { user: true, product: true },
    orderBy: { createdAt: "desc" },
  });
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;

  return (
    <VendorShell title="Avis clients" subtitle={`${reviews.length} avis · moyenne ${avg.toFixed(1)}/5`}>
      {searchParams.saved && <div className="mb-4"><Alert tone="success">Réponse publiée.</Alert></div>}

      {reviews.length === 0 ? (
        <EmptyState icon={<Star className="h-6 w-6" />} title="Aucun avis" description="Les avis de vos clients apparaîtront ici." />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <article key={r.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{r.user.name} {r.verified && <span className="pill ml-1 bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-300">Achat vérifié</span>}</p>
                  <Link href={`/products/${r.product.slug}`} className="text-[11px] text-brand-600 hover:underline dark:text-brand-300">{r.product.name}</Link>
                </div>
                <div className="text-right">
                  <StarRating value={r.rating} size={13} />
                  <p className="text-[11px] text-slate-400">{dateLabel(r.createdAt)}</p>
                </div>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{r.comment}</p>
              {r.reply && <div className="mt-2 rounded-lg bg-mist p-2 text-xs dark:bg-slate-950"><span className="font-semibold text-brand-700 dark:text-brand-300">Votre réponse : </span>{r.reply}</div>}
              <form action={replyReviewAction} className="mt-3 flex items-end gap-2">
                <input type="hidden" name="id" value={r.id} />
                <div className="flex-1">
                  <label className="label !mb-1 !text-[11px]" htmlFor={`reply-${r.id}`}>Répondre publiquement</label>
                  <input id={`reply-${r.id}`} name="reply" className="input !py-2 !text-xs" defaultValue={r.reply ?? ""} placeholder="Merci pour votre retour…" />
                </div>
                <button className="btn-outline !py-2 !text-xs">Publier</button>
              </form>
            </article>
          ))}
        </div>
      )}
    </VendorShell>
  );
}
