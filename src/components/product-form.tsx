import Link from "next/link";
import { saveProductAction } from "@/app/actions/vendor";
import { Alert } from "@/components/ui";

type Category = { id: string; name: string; children?: { id: string; name: string }[] };
type Product = {
  id: string; name: string; description: string; shortDescription: string | null; price: number; comparePrice: number | null;
  stock: number; categoryId: string; brand: string | null; status: string; images: string; seoTitle: string | null; seoDescription: string | null;
};

export function ProductForm({ categories, product, saved, error }: { categories: Category[]; product?: Product | null; saved?: boolean; error?: string }) {
  const images = product ? (JSON.parse(product.images || "[]") as string[]).join("\n") : "";

  return (
    <form action={saveProductAction} className="space-y-5">
      {product && <input type="hidden" name="id" value={product.id} />}
      {saved && <Alert tone="success">Produit enregistré.</Alert>}
      {error && <Alert>Nom du produit trop court.</Alert>}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Informations</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="name">Nom du produit *</label>
                <input id="name" name="name" required className="input" defaultValue={product?.name} placeholder="Robe Wax Élégance" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="categoryId">Catégorie *</label>
                  <select id="categoryId" name="categoryId" required className="input" defaultValue={product?.categoryId}>
                    {categories.map((c) => (
                      <optgroup key={c.id} label={c.name}>
                        <option value={c.id}>{c.name}</option>
                        {c.children?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="brand">Marque / atelier</label>
                  <input id="brand" name="brand" className="input" defaultValue={product?.brand ?? ""} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="shortDescription">Accroche courte</label>
                <input id="shortDescription" name="shortDescription" className="input" maxLength={200} defaultValue={product?.shortDescription ?? ""} placeholder="Robe longue en wax véritable…" />
              </div>
              <div>
                <label className="label" htmlFor="description">Description complète *</label>
                <textarea id="description" name="description" rows={6} required className="input" defaultValue={product?.description} placeholder="Matières, coupe, entretien, dimensions…" />
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Images</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Une URL par ligne (Cloudinary, S3 ou Unsplash). La première image sert de vignette.</p>
            <textarea name="images" rows={4} className="input mt-2 font-mono !text-xs" defaultValue={images} placeholder={"https://…/image-1.jpg\nhttps://…/image-2.jpg"} />
          </section>

          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">SEO</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="seoTitle">Titre SEO</label>
                <input id="seoTitle" name="seoTitle" className="input" defaultValue={product?.seoTitle ?? ""} placeholder="Robe Wax Élégance — Awa Créations" />
              </div>
              <div>
                <label className="label" htmlFor="seoDescription">Meta description</label>
                <textarea id="seoDescription" name="seoDescription" rows={2} maxLength={160} className="input" defaultValue={product?.seoDescription ?? ""} />
              </div>
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="font-heading text-sm font-bold">Prix & stock</h2>
            <div className="mt-3 space-y-3">
              <div>
                <label className="label" htmlFor="price">Prix (€) *</label>
                <input id="price" name="price" type="number" step="0.01" min="0" required className="input" defaultValue={product?.price ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="comparePrice">Prix barré (€)</label>
                <input id="comparePrice" name="comparePrice" type="number" step="0.01" min="0" className="input" defaultValue={product?.comparePrice ?? ""} />
              </div>
              <div>
                <label className="label" htmlFor="stock">Stock</label>
                <input id="stock" name="stock" type="number" min="0" className="input" defaultValue={product?.stock ?? 0} />
              </div>
              <div>
                <label className="label" htmlFor="status">Statut</label>
                <select id="status" name="status" className="input" defaultValue={product?.status ?? "DRAFT"}>
                  <option value="DRAFT">Brouillon</option>
                  <option value="ACTIVE">Publié</option>
                </select>
              </div>
            </div>
          </section>

          <div className="flex flex-col gap-2">
            <button className="btn-primary w-full py-3">Enregistrer le produit</button>
            <Link href="/vendor/products" className="btn-outline w-full">Annuler</Link>
          </div>
        </div>
      </div>
    </form>
  );
}
