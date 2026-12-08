export function buildProductAttention(products = []) {
  if (!products.length) return null;

  const averageRevenue = products.reduce((sum, product) => sum + product.revenue, 0) / products.length;
  const product = [...products].sort((first, second) => first.revenue - second.revenue)[0];
  const gap = Math.max(averageRevenue - product.revenue, 0);

  return {
    product,
    averageRevenue,
    gap,
    gapPercent: averageRevenue ? Math.round((gap / averageRevenue) * 100) : 0,
  };
}
