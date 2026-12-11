// CLI : lance l'élagage des catégories sur la base courante.
// L'import du catalogue appelle la même règle automatiquement.
import { PrismaClient } from "@prisma/client";
import { pruneCategories } from "./prune-categories";

const prisma = new PrismaClient();

async function main() {
  const { before, after } = await pruneCategories(prisma);
  const roots = await prisma.category.count({ where: { parentId: null } });
  console.log("Catégories avant :", before);
  console.log("Catégories après :", after, `(${roots} racines, ${after - roots} sous-catégories)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
