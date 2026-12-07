export function buildUnitRevenueRanking(products = []) {
  return products
    .filter((product) => product.units > 0)
    .map((product) => ({
      ...product,
      revenuePerUnit: product.revenue / product.units,
    }))
    .sort((first, second) => second.revenuePerUnit - first.revenuePerUnit);
}
