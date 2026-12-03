function escapeCsvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function encodeRows(rows) {
  return rows.map((row) => row.map(escapeCsvCell).join(",")).join("\n");
}

function percentage(part, total) {
  return total ? Math.round((part / total) * 100) : 0;
}

export function buildSalesReportCsv({
  fileName,
  periodLabel,
  summary,
  products,
  regions,
  regionTrends = [],
  monthlyForecast,
  monthlyInsight,
  monthlyGoal,
}) {
  const orderedProducts = [...products].sort((a, b) => b.revenue - a.revenue);
  const orderedRegions = [...regions].sort((a, b) => b.revenue - a.revenue);
  const bestProduct = orderedProducts[0];
  const [leader, other] = orderedRegions;
  const trendByRegion = new Map(regionTrends.map((item) => [item.region, item.change_percent]));

  const rows = [
    ["DataScope - Relatório completo de vendas"],
    ["Período", periodLabel],
    ["Fonte", fileName],
    ["Receita total", summary.revenue],
    ["Unidades vendidas", summary.units],
    ["Produtos analisados", summary.products],
    ["Produto líder", bestProduct?.name || "Não disponível"],
    [],
    ["PRODUTOS"],
    ["produto", "categoria", "região", "unidades", "receita", "participação na receita (%)"],
    ...orderedProducts.map((product) => [
      product.name,
      product.category,
      product.region || "Não informada",
      product.units,
      product.revenue,
      percentage(product.revenue, summary.revenue),
    ]),
    [],
    ["REGIÕES"],
    ["região", "unidades", "receita", "participação na receita (%)", "crescimento (%)"],
    ...orderedRegions.map((region) => [
      region.name,
      region.units,
      region.revenue,
      percentage(region.revenue, summary.revenue),
      trendByRegion.get(region.name) ?? "Não disponível",
    ]),
  ];

  if (leader && other) {
    const difference = leader.revenue - other.revenue;
    rows.push(
      [],
      ["COMPARAÇÃO REGIONAL"],
      ["líder", "segunda região", "diferença de receita", "vantagem (%)"],
      [leader.name, other.name, difference, percentage(difference, other.revenue)],
    );
  }

  rows.push(
    [],
    ["INTELIGÊNCIA MENSAL"],
    ["previsão de receita", monthlyForecast?.revenue ?? "Não disponível"],
    ["tendência", monthlyInsight?.message ?? "Não disponível"],
    ["meta", monthlyGoal?.target ?? "Não disponível"],
    ["progresso da meta (%)", monthlyGoal?.progress_percent ?? "Não disponível"],
  );

  return encodeRows(rows);
}
