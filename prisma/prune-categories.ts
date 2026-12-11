import type { PrismaClient } from "@prisma/client";

type Node = {
  id: string;
  parentId: string | null;
  children: Node[];
  /** Produits rangés directement dans la catégorie. */
  direct: number;
  depth: number;
  /** Produits de la branche entière. */
  total: number;
};

const MIN_PRODUCTS = 2;

/**
 * Garde les catégories racines et les sous-catégories qui portent
 * au moins 2 produits (les leurs ou ceux de leurs enfants).
 * Les produits des sous-catégories supprimées remontent au parent.
 */
export async function pruneCategories(prisma: PrismaClient): Promise<{ before: number; after: number }> {
  const [categories, products] = await Promise.all([
    prisma.category.findMany({ select: { id: true, parentId: true } }),
    prisma.product.findMany({ select: { categoryId: true } }),
  ]);

  const nodes = new Map<string, Node>();
  for (const category of categories) {
    nodes.set(category.id, { ...category, children: [], direct: 0, depth: 0, total: 0 });
  }
  for (const node of nodes.values()) {
    if (node.parentId) nodes.get(node.parentId)?.children.push(node);
  }
  for (const product of products) {
    const node = nodes.get(product.categoryId);
    if (node) node.direct += 1;
  }

  // Un seul parcours donne la profondeur et le total de chaque branche.
  const measure = (node: Node, depth: number): number => {
    node.depth = depth;
    node.total = node.children.reduce((sum, child) => sum + measure(child, depth + 1), node.direct);
    return node.total;
  };
  for (const node of nodes.values()) {
    if (!node.parentId) measure(node, 0);
  }

  // Feuilles d'abord : un parent gardé a toujours un enfant gardé.
  const removable = [...nodes.values()]
    .filter((node): node is Node & { parentId: string } => node.parentId !== null && node.total < MIN_PRODUCTS)
    .sort((a, b) => b.depth - a.depth);

  for (const node of removable) {
    const data = { categoryId: node.parentId };
    await prisma.product.updateMany({ where: { categoryId: node.id }, data });
    await prisma.category.delete({ where: { id: node.id } });
  }

  return { before: categories.length, after: await prisma.category.count() };
}
