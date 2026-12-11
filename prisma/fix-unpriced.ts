// Complète les fiches sans prix (celles que l'import laisse en DRAFT).
// Sans argument : liste les fiches à compléter.
// Avec --slug et --price : enregistre le prix (en euros) et publie la fiche.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const args = new Map(
  process.argv
    .slice(2)
    .filter((arg) => arg.startsWith("--"))
    .map((arg) => {
      const [key, ...rest] = arg.slice(2).split("=");
      return [key, rest.join("=")];
    }),
);

const eurosToCents = (value: string) => {
  const cents = Math.round(Number(value.replace(",", ".")) * 100);
  return Number.isFinite(cents) && cents > 0 ? cents : null;
};

async function list() {
  const rows = await prisma.product.findMany({
    where: { OR: [{ price: 0 }, { status: "DRAFT" }] },
    select: { slug: true, name: true, price: true, status: true },
    orderBy: { name: "asc" },
  });
  if (!rows.length) {
    console.log("Aucune fiche à compléter.");
    return;
  }
  console.log(`${rows.length} fiche(s) à compléter :`);
  for (const row of rows) {
    console.log(`  ${row.slug} | ${(row.price / 100).toFixed(2)} € | ${row.status} | ${row.name}`);
  }
  console.log("\nExemple : npm run catalogue:unpriced -- --slug=<slug> --price=1299 [--compare=1499]");
}

async function setPrice(slug: string, price: number, compare: number | null) {
  const product = await prisma.product.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!product) {
    console.error(`Aucun produit avec le slug « ${slug} ».`);
    process.exitCode = 1;
    return;
  }
  await prisma.product.update({
    where: { id: product.id },
    data: {
      price,
      comparePrice: compare && compare > price ? compare : null,
      status: "ACTIVE",
    },
  });
  console.log(`Mis à jour : ${product.name} -> ${(price / 100).toFixed(2)} €, ACTIVE`);
}

async function main() {
  const slug = args.get("slug");
  const priceArg = args.get("price");
  if (!slug && !priceArg) return list();

  if (!slug || !priceArg) {
    console.error("Il faut --slug et --price. Sans argument, la commande liste les fiches.");
    process.exitCode = 1;
    return;
  }

  const price = eurosToCents(priceArg);
  if (price === null) {
    console.error(`Prix invalide : « ${priceArg} » (exemple : 1299 ou 1299,00).`);
    process.exitCode = 1;
    return;
  }

  const compareArg = args.get("compare");
  const compare = compareArg ? eurosToCents(compareArg) : null;
  if (compareArg && compare === null) {
    console.error(`Prix barré invalide : « ${compareArg} ».`);
    process.exitCode = 1;
    return;
  }

  await setPrice(slug, price, compare);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
