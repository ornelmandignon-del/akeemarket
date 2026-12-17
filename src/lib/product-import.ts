import type { Prisma } from "@prisma/client";
import { normalizeText, buildProductSearchText } from "@/lib/product-search";
import { slugify } from "@/lib/utils";

export const MAX_BYTES = 1024 * 1024; // 1 Mo
export const IMPORT_REPORT_COOKIE = "akee_import_report";
const MAX_ROWS = 500;
export const MAX_ERRORS = 20;

/** Modèle CSV téléchargeable : colonnes attendues et une ligne d'exemple. */
export const IMPORT_TEMPLATE_CSV =
  "name;category;price;comparePrice;stock;brand;status;description;shortDescription;images;seoTitle;seoDescription\n" +
  "Tasse en céramique;Maison;12,50;15,00;10;Ma boutique;draft;Tasse faite main;Tasse artisanale en céramique;https://exemple.com/tasse.jpg;Tasse en céramique — Ma boutique;Tasse artisanale faite main";

export type ImportCookieReport = {
  mode: "import";
  valid: number;
  imported: number;
  failed: number;
  errors: string[];
  truncated: boolean;
  message?: string;
};

export type ImportRowData = Omit<Prisma.ProductUncheckedCreateInput, "vendorId" | "id">;

export type ImportBuildResult = {
  rows: { line: number; data: ImportRowData }[];
  errors: string[];
  error?: string;
};

type CategoryRef = { id: string; name: string };

/** Clés normalisées (minuscules, sans accent ni séparateur) vers le champ produit. */
const HEADER_ALIASES: Record<string, string> = {
  name: "name",
  nom: "name",
  title: "name",
  titre: "name",
  produit: "name",
  product: "name",
  description: "description",
  shortdescription: "shortDescription",
  accroche: "shortDescription",
  category: "category",
  categorie: "category",
  price: "price",
  prix: "price",
  compareprice: "comparePrice",
  prixbarre: "comparePrice",
  stock: "stock",
  quantite: "stock",
  brand: "brand",
  marque: "brand",
  status: "status",
  statut: "status",
  images: "images",
  image: "images",
  photo: "images",
  photos: "images",
  seotitle: "seoTitle",
  seodescription: "seoDescription",
};

/** Découpe un CSV (virgule ou point-virgule) en respectant guillemets et sauts de ligne. */
function parseCsv(text: string, delimiter: string): { line: number; cells: string[] }[] {
  const records: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let inQuotes = false;
  let line = 1;
  let recordLine = 1;

  const endRecord = () => {
    cells.push(cell);
    records.push({ line: recordLine, cells });
    cells = [];
    cell = "";
  };

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === "\n") line += 1;
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      endRecord();
      line += 1;
      recordLine = line;
    } else {
      cell += ch;
    }
  }
  if (cell !== "" || cells.length > 0) endRecord();
  return records;
}

function detectDelimiter(headerLine: string): string {
  let commas = 0;
  let semis = 0;
  let inQuotes = false;
  for (const ch of headerLine) {
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes && ch === ",") commas += 1;
    else if (!inQuotes && ch === ";") semis += 1;
  }
  return semis > commas ? ";" : ",";
}

function parsePriceEuros(raw: string): number | null {
  const clean = raw.trim().replace(/\s/g, "").replace(/€/g, "").replace(",", ".");
  if (clean === "") return null;
  const value = Number(clean);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

function parseStock(raw: string): number | null {
  const clean = raw.trim();
  if (clean === "") return 0;
  const value = Number(clean);
  if (!Number.isInteger(value) || value < 0) return null;
  return value;
}

function parseStatus(raw: string): "DRAFT" | "ACTIVE" | null {
  const key = normalizeText(raw);
  if (key === "" || ["draft", "brouillon"].includes(key)) return "DRAFT";
  if (["active", "publie", "published"].includes(key)) return "ACTIVE";
  return null;
}

/**
 * Lit un CSV de produits pour un vendeur. Chaque ligne valide produit une
 * ligne prête à créer ; chaque ligne refusée revient avec son numéro de ligne.
 * `existing` ne contient que les produits du vendeur (noms) ; `slugs` contient
 * tous les slugs de la base, car le slug est unique pour toute la plateforme.
 */
export function buildImportRows(
  csvText: string,
  ctx: { categories: CategoryRef[]; existing: { name: string }[]; slugs: string[]; vendorName: string },
): ImportBuildResult {
  const text = csvText.replace(/^\uFEFF/, "");
  if (!text.trim()) return { rows: [], errors: [], error: "Le fichier CSV est vide." };

  const delimiter = detectDelimiter(text.split(/\r?\n/, 1)[0] ?? "");
  const records = parseCsv(text, delimiter).filter((r) => r.cells.some((c) => c.trim() !== ""));
  if (records.length === 0) return { rows: [], errors: [], error: "Le fichier CSV est vide." };

  const body = records.slice(1);
  if (body.length > MAX_ROWS) {
    return { rows: [], errors: [], error: `Trop de lignes : ${MAX_ROWS} produits maximum par fichier.` };
  }

  const columns = records[0].cells.map((cell) => {
    const key = normalizeText(cell).replace(/\s+/g, "");
    return HEADER_ALIASES[key] ?? key;
  });
  const col = (name: string) => columns.indexOf(name);
  const missing = [
    { field: "name", label: "nom du produit" },
    { field: "price", label: "prix" },
    { field: "category", label: "catégorie" },
  ].find(({ field }) => col(field) === -1);
  if (missing) return { rows: [], errors: [], error: `Colonne obligatoire manquante (${missing.field}) : ${missing.label}.` };

  const cellAt = (cells: string[], name: string): string => {
    const index = col(name);
    return index === -1 ? "" : (cells[index] ?? "").trim();
  };

  const categoryByName = new Map(ctx.categories.map((c) => [normalizeText(c.name), c]));
  const takenSlugs = new Set(ctx.slugs);
  const takenNames = new Set(ctx.existing.map((p) => normalizeText(p.name)));

  const rows: { line: number; data: ImportRowData }[] = [];
  const errors: string[] = [];

  for (const { line, cells } of body) {
    const reject = (message: string) => errors.push(`Ligne ${line} : ${message}`);

    const name = cellAt(cells, "name");
    if (name.length < 2) {
      reject("nom du produit manquant ou trop court.");
      continue;
    }
    const nameKey = normalizeText(name);
    if (takenNames.has(nameKey)) {
      reject(`le produit « ${name} » existe déjà.`);
      continue;
    }

    const categoryLabel = cellAt(cells, "category");
    const category = categoryByName.get(normalizeText(categoryLabel));
    if (!category) {
      reject(`catégorie inconnue « ${categoryLabel} ».`);
      continue;
    }

    const price = parsePriceEuros(cellAt(cells, "price"));
    if (price === null) {
      reject("prix invalide (nombre positif attendu).");
      continue;
    }

    const compareRaw = cellAt(cells, "comparePrice");
    const comparePrice = compareRaw === "" ? null : parsePriceEuros(compareRaw);
    if (compareRaw !== "" && comparePrice === null) {
      reject("prix barré invalide.");
      continue;
    }

    const stock = parseStock(cellAt(cells, "stock"));
    if (stock === null) {
      reject("stock invalide (entier positif ou nul attendu).");
      continue;
    }

    const status = parseStatus(cellAt(cells, "status"));
    if (status === null) {
      reject("statut invalide (draft ou active attendu).");
      continue;
    }

    const brand = cellAt(cells, "brand") || ctx.vendorName;
    const description = cellAt(cells, "description") || name;
    const shortDescription = cellAt(cells, "shortDescription").slice(0, 200) || null;
    const imagesRaw = cellAt(cells, "images");
    const images = imagesRaw
      ? imagesRaw.split(/[|\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 6)
      : [];

    const base = slugify(name) || "produit";
    let slug = base;
    let suffix = 2;
    while (takenSlugs.has(slug)) {
      slug = `${base}-${suffix}`;
      suffix += 1;
    }
    takenSlugs.add(slug);
    takenNames.add(nameKey);

    rows.push({
      line,
      data: {
        name,
        slug,
        categoryId: category.id,
        description,
        shortDescription,
        price,
        comparePrice,
        stock,
        stockTracked: true,
        images: JSON.stringify(images),
        brand,
        status,
        seoTitle: cellAt(cells, "seoTitle") || `${name} — ${ctx.vendorName}`,
        seoDescription: cellAt(cells, "seoDescription").slice(0, 160) || null,
        searchText: buildProductSearchText({ name, shortDescription, description, brand, category: category.name }),
      },
    });
  }

  return { rows, errors };
}
