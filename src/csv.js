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

function parseDateValue(value) {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const isoMatch = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const brMatch = text.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  const normalized = isoMatch
    ? `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`
    : brMatch
      ? `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`
      : null;
  if (!normalized) return null;
  const date = new Date(`${normalized}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : normalized;
}

export function parseSalesCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error("O arquivo precisa ter cabeçalho e pelo menos uma venda.");

  const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const headers = parseCsvLine(lines[0], delimiter).map(normalizeHeader);
  const aliases = {
    product: ["produto", "product", "nome", "item"],
    category: ["categoria", "category", "grupo"],
    region: ["regiao", "region", "estado", "area"],
    units: ["unidades", "quantidade", "vendas", "units", "qtd"],
    revenue: ["receita", "faturamento", "valor", "revenue", "total"],
    date: ["data", "date", "data_venda", "sale_date", "dt_venda"],
  };
  const indexes = Object.fromEntries(
    Object.entries(aliases).map(([key, names]) => [key, headers.findIndex((header) => names.includes(header))]),
  );

  if (indexes.product < 0 || indexes.units < 0) {
    throw new Error('Use as colunas "produto" e "unidades" no arquivo CSV.');
  }

  const grouped = new Map();
  const groupedRegions = new Map();
  const datedRows = [];
  let validRows = 0;
  lines.slice(1).forEach((line) => {
    const cells = parseCsvLine(line, delimiter);
    const name = cells[indexes.product]?.trim();
    if (!name) return;
    validRows += 1;

    const category = indexes.category >= 0 ? cells[indexes.category]?.trim() || "Sem categoria" : "Sem categoria";
    const region = indexes.region >= 0 ? cells[indexes.region]?.trim() || "Não informada" : "Não informada";
    const units = parseNumericValue(cells[indexes.units]);
    const revenue = indexes.revenue >= 0 ? parseNumericValue(cells[indexes.revenue]) : 0;
    const date = indexes.date >= 0 ? parseDateValue(cells[indexes.date]) : null;
    if (date) datedRows.push({ name, category, region, units, revenue, date });

    const previous = grouped.get(name) || {
      name,
      category,
      region,
      units: 0,
      revenue: 0,
    };
    previous.units += units;
    previous.revenue += revenue;
    if (previous.region !== region) previous.region = "Várias regiões";
    grouped.set(name, previous);

    const previousRegion = groupedRegions.get(region) || { name: region, units: 0, revenue: 0 };
    previousRegion.units += units;
    previousRegion.revenue += revenue;
    groupedRegions.set(region, previousRegion);
  });

  const parsed = [...grouped.values()]
    .filter((product) => product.units > 0 || product.revenue > 0)
    .sort((a, b) => b.units - a.units)
    .map((product, index) => ({ ...product, color: chartColors[index % chartColors.length] }));

  if (!parsed.length) throw new Error("Não encontrei vendas válidas nesse arquivo.");
  return {
    products: parsed,
    regions: [...groupedRegions.values()].sort((a, b) => b.revenue - a.revenue),
    datedRows,
    historyAvailable: indexes.date >= 0 && datedRows.length === validRows,
  };
}
