const chartColors = ["#6c5ce7", "#2f80ed", "#1dbb8a", "#f2a93b", "#e96d8c", "#25a4a9", "#9b59b6"];

function normalizeHeader(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

function parseCsvLine(line, delimiter) {
  const cells = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === delimiter && !quoted) {
      cells.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }

  cells.push(value.trim());
  return cells;
}

function parseNumericValue(value) {
  let cleaned = String(value ?? "").replace(/[^0-9,.-]/g, "");
  if (cleaned.includes(",") && cleaned.includes(".")) {
    cleaned = cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned.replace(/,/g, "");
  } else if (cleaned.includes(",")) {
    cleaned = cleaned.replace(/\./g, "").replace(",", ".");
  }

  const number = Number(cleaned);
  return Number.isFinite(number) ? number : 0;
}

export function parseSalesCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error("O arquivo precisa ter cabeçalho e pelo menos uma venda.");

  const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const headers = parseCsvLine(lines[0], delimiter).map(normalizeHeader);
  const aliases = {
    product: ["produto", "product", "nome", "item"],
    category: ["categoria", "category", "grupo"],
    units: ["unidades", "quantidade", "vendas", "units", "qtd"],
    revenue: ["receita", "faturamento", "valor", "revenue", "total"],
  };
  const indexes = Object.fromEntries(
    Object.entries(aliases).map(([key, names]) => [key, headers.findIndex((header) => names.includes(header))]),
  );

  if (indexes.product < 0 || indexes.units < 0) {
    throw new Error('Use as colunas "produto" e "unidades" no arquivo CSV.');
  }

  const grouped = new Map();
  lines.slice(1).forEach((line) => {
    const cells = parseCsvLine(line, delimiter);
    const name = cells[indexes.product]?.trim();
    if (!name) return;

    const previous = grouped.get(name) || {
      name,
      category: indexes.category >= 0 ? cells[indexes.category]?.trim() || "Sem categoria" : "Sem categoria",
      units: 0,
      revenue: 0,
    };
    previous.units += parseNumericValue(cells[indexes.units]);
    previous.revenue += indexes.revenue >= 0 ? parseNumericValue(cells[indexes.revenue]) : 0;
    grouped.set(name, previous);
  });

  const parsed = [...grouped.values()]
    .filter((product) => product.units > 0 || product.revenue > 0)
    .sort((a, b) => b.units - a.units)
    .map((product, index) => ({ ...product, color: chartColors[index % chartColors.length] }));

  if (!parsed.length) throw new Error("Não encontrei vendas válidas nesse arquivo.");
  return parsed;
}
