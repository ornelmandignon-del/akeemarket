import Link from "next/link";
import { cookies } from "next/headers";
import { Download, Upload } from "lucide-react";
import { VendorShell, getVendorContext } from "@/components/vendor-shell";
import { Alert } from "@/components/ui";
import { importProductsAction } from "@/app/actions/vendor";
import { IMPORT_REPORT_COOKIE, MAX_ERRORS, type ImportCookieReport } from "@/lib/product-import";

export const metadata = { title: "Importer des produits" };

function readReport(): ImportCookieReport | null {
  const raw = cookies().get(IMPORT_REPORT_COOKIE)?.value;
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(raw)) as ImportCookieReport;
  } catch {
    return null;
  }
}

export default async function ImportProductsPage() {
  await getVendorContext();
  const report = readReport();

  return (
    <VendorShell
      title="Importer des produits"
      subtitle="Ajoutez plusieurs produits depuis un fichier CSV."
      action={
        <Link href="/vendor/products" className="btn-outline !py-2 !text-xs">
          Retour aux produits
        </Link>
      }
    >
      {report?.message && (
        <div className="mb-4">
          <Alert tone="error">{report.message}</Alert>
        </div>
      )}

      {report && !report.message && (
        <div className="mb-4 space-y-3">
          {report.imported > 0 && (
            <Alert tone="success">
              {report.imported} produit(s) importé(s) sur {report.valid} ligne(s) valide(s).
            </Alert>
          )}
          {report.imported === 0 && report.failed > 0 && (
            <Alert tone="error">Aucun produit importé.</Alert>
          )}
          {report.imported === 0 && report.failed === 0 && (
            <Alert tone="info">Le fichier ne contient aucun produit.</Alert>
          )}
          {report.errors.length > 0 && (
            <Alert tone="error">
              <p className="font-semibold">{report.failed} ligne(s) refusée(s) :</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs">
                {report.errors.slice(0, MAX_ERRORS).map((error, index) => (
                  <li key={index}>{error}</li>
                ))}
              </ul>
            </Alert>
          )}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <form action={importProductsAction} className="card space-y-3 p-5">
          <label className="label" htmlFor="file">
            Fichier CSV (1 Mo max, {500} lignes max)
          </label>
          <input
            id="file"
            name="file"
            type="file"
            accept=".csv,text/csv"
            required
            className="input !py-2"
          />
          <button className="btn-primary !py-2 !text-xs">
            <Upload className="h-3.5 w-3.5" /> Importer
          </button>
        </form>

        <div className="card space-y-2 p-5 text-xs text-slate-600 dark:text-slate-300">
          <div className="flex items-center justify-between gap-2">
            <p className="font-semibold text-ink dark:text-white">Format attendu</p>
            <Link
              href="/vendor/products/import/modele"
              download="modele-import-produits.csv"
              className="btn-outline !py-1.5 !text-[11px]"
            >
              <Download className="h-3.5 w-3.5" /> Télécharger le modèle CSV
            </Link>
          </div>
          <p>
            La première ligne contient les colonnes : <code>name</code>, <code>category</code> et{" "}
            <code>price</code> sont obligatoires. Colonnes facultatives : <code>description</code>,{" "}
            <code>shortDescription</code>, <code>comparePrice</code>, <code>stock</code>,{" "}
            <code>brand</code>, <code>status</code> (draft ou active), <code>images</code> (URLs
            séparées par |), <code>seoTitle</code>, <code>seoDescription</code>.
          </p>
          <p>
            Les noms français (<code>nom</code>, <code>categorie</code>, <code>prix</code>…) sont
            aussi acceptés. Séparateur virgule ou point-virgule.
          </p>
          <pre className="overflow-x-auto rounded-lg bg-slate-100 p-3 text-[11px] dark:bg-slate-800">
            {"name;category;price;stock;description\nTasse en céramique;Maison;12,50;10;Tasse faite main"}
          </pre>
        </div>
      </div>
    </VendorShell>
  );
}
