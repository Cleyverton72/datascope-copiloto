export function buildProductRanking(products = [], limit = 3) {
  return [...products]
    .sort((first, second) => second.revenue - first.revenue)
    .slice(0, limit)
    .map((product, index) => ({ ...product, position: index + 1 }));
}
