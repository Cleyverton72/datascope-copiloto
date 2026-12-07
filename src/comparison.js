function normalizeText(value = "") {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("pt-BR");
}

export function buildProductComparison(products = [], question = "") {
  const normalizedQuestion = normalizeText(question);
  const mentioned = products.filter((product) =>
    normalizedQuestion.includes(normalizeText(product.name)),
  );

  if (mentioned.length < 2) return null;

  const [leader, other] = [...mentioned]
    .sort((first, second) => second.revenue - first.revenue)
    .slice(0, 2);
  const difference = leader.revenue - other.revenue;

  return {
    leader,
    other,
    difference,
    differencePercent: other.revenue ? Math.round((difference / other.revenue) * 100) : 0,
  };
}
