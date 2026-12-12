export type CategoryNode = { id: string; parentId: string | null };

export type BranchCounts = {
  /** Produits rangés directement dans la catégorie. */
  direct: (id: string) => number;
  /** Produits de la catégorie et de toute sa descendance. */
  total: (id: string) => number;
};

/**
 * Compte les produits par branche. Un produit compte pour sa catégorie et pour chacun de ses parents.
 * Sert à la page /categories et à l'admin : un seul calcul pour les deux.
 */
export function branchCounts(
  categories: CategoryNode[],
  grouped: { categoryId: string; _count: { _all: number } }[],
): BranchCounts {
  const directCount = new Map(grouped.map((row) => [row.categoryId, row._count._all]));
  const childrenOf = new Map<string, string[]>();
  for (const category of categories) {
    if (!category.parentId) continue;
    const list = childrenOf.get(category.parentId);
    if (list) list.push(category.id);
    else childrenOf.set(category.parentId, [category.id]);
  }

  const cache = new Map<string, number>();
  const total = (id: string): number => {
    const known = cache.get(id);
    if (known !== undefined) return known;
    const sum = (directCount.get(id) ?? 0) + (childrenOf.get(id) ?? []).reduce((acc, child) => acc + total(child), 0);
    cache.set(id, sum);
    return sum;
  };

  return { direct: (id) => directCount.get(id) ?? 0, total };
}
