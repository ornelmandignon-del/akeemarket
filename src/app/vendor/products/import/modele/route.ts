import { requireUser } from "@/lib/auth";
import { IMPORT_TEMPLATE_CSV } from "@/lib/product-import";

export const dynamic = "force-dynamic";

/** Modèle CSV d'import produits (colonnes attendues + une ligne d'exemple). */
export async function GET() {
  await requireUser(["VENDEUR", "ADMIN"], "/vendor");

  return new Response(`\uFEFF${IMPORT_TEMPLATE_CSV}\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="modele-import-produits.csv"',
    },
  });
}
