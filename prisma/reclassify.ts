// Reclasse les fiches produit d'après leur nom.
// Sans argument : affiche les changements prévus. Avec --apply : applique, puis nettoie les catégories vides.
import { PrismaClient } from "@prisma/client";
import { pruneCategories } from "./prune-categories";
import { RULES } from "./rules";

const prisma = new PrismaClient();
const APPLY = process.argv.includes("--apply");

type Move = { id: string; name: string; from: string; to: string; sub?: string };

function slug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true, parentId: true } }),
    prisma.product.findMany({ select: { id: true, name: true, categoryId: true } }),
  ]);

  const byId = new Map(categories.map((c) => [c.id, c]));
  // Remonte la hiérarchie pour connaître la racine d'un produit.
  const rootOf = (categoryId: string | null) => {
    let current = categoryId ? byId.get(categoryId) : undefined;
    while (current?.parentId) current = byId.get(current.parentId);
    return current?.name ?? "";
  };
  const categoryNameOf = (categoryId: string | null) => (categoryId ? byId.get(categoryId)?.name : undefined);

  const moves: Move[] = [];
  for (const product of products) {
    const rule = RULES.find((r) => r.pattern.test(product.name));
    if (!rule) continue;
    const current = rootOf(product.categoryId);
    // Déjà bien rangé : bonne racine et, si la règle impose une sous-catégorie, la bonne sous-catégorie.
    if (current === rule.root && (!rule.sub || categoryNameOf(product.categoryId) === rule.sub)) continue;
    moves.push({ id: product.id, name: product.name, from: current, to: rule.root, sub: rule.sub });
  }

  const summary: Record<string, number> = {};
  for (const m of moves) summary[`${m.from} -> ${m.to}${m.sub ? ` / ${m.sub}` : ""}`] = (summary[`${m.from} -> ${m.to}${m.sub ? ` / ${m.sub}` : ""}`] ?? 0) + 1;
  console.log("Déplacements prévus:", moves.length, summary);
  for (const m of moves) console.log(`${m.from} -> ${m.to}${m.sub ? ` / ${m.sub}` : ""} | ${m.name}`);
  if (!APPLY) {
    console.log("\nAucune écriture. Relance avec --apply.");
    return;
  }

  // Une sous-catégorie reprend le slug de sa racine : « gadgets-soins-rasage ».
  const ensureCategory = async (name: string, parentId: string | null) => {
    const existing = await prisma.category.findFirst({ where: { name, parentId } });
    if (existing) return existing.id;
    const parent = parentId
      ? await prisma.category.findUnique({ where: { id: parentId }, select: { slug: true } })
      : null;
    const base = parent ? `${parent.slug}-${slug(name)}` : slug(name);
    let unique = base;
    for (let n = 2; await prisma.category.findUnique({ where: { slug: unique } }); n++) unique = `${base}-${n}`;
    return (await prisma.category.create({ data: { name, slug: unique, parentId, position: 90 } })).id;
  };

  for (const m of moves) {
    const rootId = await ensureCategory(m.to, null);
    const categoryId = m.sub ? await ensureCategory(m.sub, rootId) : rootId;
    await prisma.product.update({ where: { id: m.id }, data: { categoryId } });
  }

  // Les catégories devenues vides sont supprimées après les déplacements.
  await pruneCategories(prisma);
  console.log(`${moves.length} produit(s) déplacé(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
