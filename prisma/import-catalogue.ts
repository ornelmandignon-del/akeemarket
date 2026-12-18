// Importe le catalogue depuis ../abt-export/products.csv.
// Copie les images vers public/img/catalogue, remplace le catalogue
// (produits, catégories, avis, favoris, commandes) et écrit le réglage
// catalogueImported qui bloque le seed.
import { PrismaClient } from "@prisma/client";
import { buildProductSearchText } from "../src/lib/product-search";
import { slugify } from "../src/lib/utils";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const prisma = new PrismaClient();

const ROOT = process.cwd();
const CSV_PATH = path.resolve(ROOT, "../abt-export/products.csv");
const IMAGES_SRC = path.resolve(ROOT, "../abt-export/images");
const IMAGES_DEST = path.resolve(ROOT, "public/img/catalogue");
const VENDOR_SLUG = "akeemarket-store";
const VENDOR_NAME = "Akeemarket Store";

type CsvRecord = { line: number; cells: string[] };

function parseCsv(text: string, delimiter: string): CsvRecord[] {
  const records: CsvRecord[] = [];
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

function parsePriceEuros(raw: string): number | null {
  const clean = raw.trim().replace(/\s/g, "").replace(/€/g, "").replace(",", ".");
  if (clean === "") return null;
  const value = Number(clean);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

function parseStock(raw: string): number {
  const value = Number(raw.trim());
  return Number.isInteger(value) && value > 0 ? value : 0;
}

async function main() {
  if (!fs.existsSync(CSV_PATH)) {
    console.error(`Fichier introuvable : ${CSV_PATH}`);
    process.exit(1);
  }

  const text = fs.readFileSync(CSV_PATH, "utf8").replace(/^\uFEFF/, "");
  const records = parseCsv(text, ",").filter((r) => r.cells.some((c) => c.trim() !== ""));
  if (records.length < 2) {
    console.error("Le fichier CSV ne contient aucun produit.");
    process.exit(1);
  }

  const header = records[0].cells.map((c) => c.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  for (const required of ["category", "name", "price"]) {
    if (col(required) === -1) {
      console.error(`Colonne obligatoire manquante : ${required}`);
      process.exit(1);
    }
  }
  const cellAt = (cells: string[], name: string) => {
    const index = col(name);
    return index === -1 ? "" : (cells[index] ?? "").trim();
  };

  console.log(`Lecture de ${records.length - 1} lignes…`);

  // 1. Images
  fs.mkdirSync(IMAGES_DEST, { recursive: true });
  const copied = new Set<string>();
  let copiedCount = 0;
  let missingImages = 0;
  const imageCache: Record<string, boolean> = {};
  const sourceFiles = fs.existsSync(IMAGES_SRC) ? fs.readdirSync(IMAGES_SRC) : [];
  const fallbackExts = new Set([".jpg", ".jpeg", ".webp"]);
  let replacedGifs = 0;

  // Images .jpg/.jpeg/.webp de remplacement pour un produit (préfixe du slug).
  const productFallbacks = (productSlug: string): string[] => {
    const lower = productSlug.toLowerCase();
    return sourceFiles
      .filter((fileName) => {
        const ext = path.extname(fileName).toLowerCase();
        if (!fallbackExts.has(ext)) return false;
        const base = fileName.slice(0, -ext.length).toLowerCase();
        return base === lower || base.startsWith(`${lower}-`);
      })
      .sort((a, b) => a.length - b.length || a.localeCompare(b));
  };

  const localImage = (raw: string): string | null => {
    const rel = raw.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!rel) return null;
    const fileName = path.basename(rel);
    if (!(fileName in imageCache)) {
      const src = path.join(IMAGES_SRC, path.basename(rel));
      const dest = path.join(IMAGES_DEST, fileName);
      if (!fs.existsSync(src)) {
        imageCache[fileName] = false;
      } else {
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(src, dest);
          copiedCount += 1;
        }
        copied.add(fileName);
        imageCache[fileName] = true;
      }
    }
    if (!imageCache[fileName]) {
      missingImages += 1;
      return null;
    }
    return `/img/catalogue/${fileName}`;
  };

  // 2. Nettoyage de l'ancien catalogue (ordre des dépendances)
  await prisma.transaction.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlist.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  // 3. Boutique « Akeemarket Store »
  let vendor = await prisma.vendor.findUnique({ where: { slug: VENDOR_SLUG } });
  if (!vendor) {
    const email = "store@akeemarket.com";
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          password: crypto.randomBytes(24).toString("hex"),
          name: VENDOR_NAME,
          role: "VENDEUR",
          verified: true,
          referralCode: crypto.randomBytes(4).toString("hex").toUpperCase(),
        },
      });
    }
    vendor = await prisma.vendor.create({
      data: {
        userId: user.id,
        shopName: VENDOR_NAME,
        slug: VENDOR_SLUG,
        description: "Catalogue Akeemarket",
        status: "APPROVED",
        kycStatus: "VERIFIED",
        commission: 0,
        city: "Paris",
        country: "France",
      },
    });
    await prisma.wallet.create({ data: { vendorId: vendor.id, balance: 0, currency: "EUR" } });
  }

  // 4. Catégories + produits
  const categoryIds = new Map<string, string>();
  let categoryCount = 0;

  const ensureCategory = async (name: string, parentId: string | null): Promise<string> => {
    const key = `${parentId ?? "root"}::${name}`;
    const cached = categoryIds.get(key);
    if (cached) return cached;

    let base = slugify(name) || "categorie";
    if (parentId) {
      const parent = await prisma.category.findUnique({ where: { id: parentId }, select: { slug: true } });
      if (parent) base = `${parent.slug}-${base}`;
    }
    let unique = base;
    for (let n = 2; await prisma.category.findUnique({ where: { slug: unique } }); n += 1) {
      unique = `${base}-${n}`;
    }
    const created = await prisma.category.create({
      data: { name, slug: unique, parentId, position: categoryCount },
    });
    categoryCount += 1;
    categoryIds.set(key, created.id);
    return created.id;
  };

  const slugs = new Set<string>();
  const products: {
    vendorId: string;
    categoryId: string;
    name: string;
    slug: string;
    description: string;
    shortDescription: string | null;
    price: number;
    comparePrice: number | null;
    stock: number;
    stockTracked: boolean;
    images: string;
    brand: string;
    status: string;
    seoTitle: string;
    seoDescription: string | null;
    searchText: string;
  }[] = [];

  for (const { line, cells } of records.slice(1)) {
    const name = cellAt(cells, "name");
    if (name.length < 2) {
      console.warn(`Ligne ${line} ignorée : nom manquant.`);
      continue;
    }

    const categoryName = cellAt(cells, "category") || "Divers";
    const subName = cellAt(cells, "subcategory");
    const rootId = await ensureCategory(categoryName, null);
    const categoryId = subName ? await ensureCategory(subName, rootId) : rootId;
    const categoryLabel = subName || categoryName;

    const priceValue = parsePriceEuros(cellAt(cells, "price"));
    const price = priceValue ?? 0;
    const compareValue = parsePriceEuros(cellAt(cells, "compare_price"));
    const comparePrice = compareValue !== null && compareValue > price ? compareValue : null;

    const description = cellAt(cells, "description") || name;
    const brand = cellAt(cells, "brand") || VENDOR_NAME;

    const base = slugify(name) || "produit";
    let slug = base;
    for (let n = 2; slugs.has(slug); n += 1) slug = `${base}-${n}`;
    slugs.add(slug);

    const imagesRaw = cellAt(cells, "images");
    const fallbacks = productFallbacks(slug);
    const usedImages = new Set<string>();
    const images: string[] = [];
    for (const raw of imagesRaw.split("|").map((s) => s.trim()).filter(Boolean)) {
      let image = localImage(raw);
      // .gif absent de la source : prendre un .jpg/.webp existant du même produit.
      if (image === null && raw.toLowerCase().endsWith(".gif") && fallbacks.length > 0) {
        const fileName = fallbacks.find((f) => !usedImages.has(f)) ?? fallbacks[0];
        const dest = path.join(IMAGES_DEST, fileName);
        if (!fs.existsSync(dest)) {
          fs.copyFileSync(path.join(IMAGES_SRC, fileName), dest);
          copiedCount += 1;
        }
        copied.add(fileName);
        image = `/img/catalogue/${fileName}`;
        missingImages -= 1;
        replacedGifs += 1;
      }
      if (image !== null) {
        const fileName = path.basename(image);
        if (!usedImages.has(fileName)) {
          usedImages.add(fileName);
          images.push(image);
        }
      }
    }

    products.push({
      vendorId: vendor.id,
      categoryId,
      name,
      slug,
      description,
      shortDescription: description.slice(0, 200) || null,
      price,
      comparePrice,
      stock: parseStock(cellAt(cells, "stock")),
      stockTracked: true,
      images: JSON.stringify(images),
      brand,
      status: price > 0 ? "ACTIVE" : "DRAFT",
      seoTitle: `${name} — Akeemarket`,
      seoDescription: description.slice(0, 160) || null,
      searchText: buildProductSearchText({
        name,
        shortDescription: description.slice(0, 200),
        description,
        brand,
        category: categoryLabel,
      }),
    });
  }

  const CHUNK = 100;
  for (let i = 0; i < products.length; i += CHUNK) {
    await prisma.product.createMany({ data: products.slice(i, i + CHUNK) });
  }

  // 5. Élagage des catégories trop fines
  const { pruneCategories } = await import("./prune-categories");
  const pruned = await pruneCategories(prisma);

  // 6. Réglage qui bloque le seed
  const now = new Date().toISOString();
  await prisma.setting.upsert({
    where: { key: "catalogueImported" },
    create: { key: "catalogueImported", value: now },
    update: { value: now },
  });

  const active = products.filter((p) => p.status === "ACTIVE").length;
  const draft = products.length - active;
  console.log(`Images déjà présentes : ${copied.size} (copiées : ${copiedCount}, manquantes : ${missingImages}, .gif remplacés : ${replacedGifs})`);
  console.log(`Catégories : ${pruned.after} (avant élagage : ${pruned.before})`);
  console.log(`Produits : ${products.length} (${active} ACTIVE, ${draft} DRAFT sans prix)`);
  console.log(`Réglage catalogueImported écrit : ${now}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
