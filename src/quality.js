export function buildDataQuality(products = [], historyAvailable = false) {
  const zeroRevenue = products.filter((product) => Number(product.revenue) <= 0).length;
  const missingRegion = products.filter((product) => !product.region || product.region === "Não informada").length;
  let score = products.length ? 100 : 0;

  if (zeroRevenue) score -= 30;
  if (missingRegion) score -= 25;
  if (!historyAvailable) score -= 20;
  score = Math.max(score, 0);

  const status = score >= 90 ? "great" : score >= 60 ? "attention" : "critical";
  const title = status === "great"
    ? "Dados prontos para análise"
    : status === "attention"
      ? "Alguns dados precisam de atenção"
      : "A fonte precisa de correções";

  return {
    score,
    status,
    title,
    checks: [
      { key: "revenue", label: "Receita preenchida", ok: zeroRevenue === 0, detail: zeroRevenue ? `${zeroRevenue} produto(s) com receita zerada` : "Todos os produtos possuem receita" },
      { key: "region", label: "Região informada", ok: missingRegion === 0, detail: missingRegion ? `${missingRegion} produto(s) sem região` : "Todos os produtos possuem região" },
      { key: "dates", label: "Histórico com datas", ok: historyAvailable, detail: historyAvailable ? "Comparações por período disponíveis" : "Adicione a coluna data para comparar períodos" },
    ],
  };
}
