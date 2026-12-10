import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { parseSalesCsv } from "./csv.js";
import { buildDataQuality } from "./quality.js";
import { buildSalesReportCsv } from "./report.js";
import { buildProductRanking } from "./ranking.js";
import { buildProductComparison } from "./comparison.js";
import { buildUnitRevenueRanking } from "./unitRevenue.js";
import { buildProductAttention } from "./attention.js";
import {
  ArrowUpRight,
  BarChart3,
  Bot,
  Check,
  ChevronDown,
  CircleDollarSign,
  Clock3,
  Database,
  Download,
  FileSpreadsheet,
  HelpCircle,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Package,
  Plug,
  Search,
  Send,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Upload,
  Users,
  X,
  Zap,
} from "./icons.jsx";
import "./styles.css";

const initialProducts = [
  { name: "Fone Wave Pro", category: "Áudio", region: "Sudeste", units: 412, revenue: 134960, color: "#6c5ce7" },
  { name: "Smartwatch Pulse", category: "Wearables", region: "Sul", units: 356, revenue: 106800, color: "#2f80ed" },
  { name: "Caixa Sound Mini", category: "Áudio", region: "Nordeste", units: 298, revenue: 74500, color: "#1dbb8a" },
  { name: "Teclado Flow", category: "Acessórios", region: "Centro-Oeste", units: 265, revenue: 68900, color: "#f2a93b" },
  { name: "Mouse Move", category: "Acessórios", region: "Norte", units: 221, revenue: 48620, color: "#e96d8c" },
];

const periodDatasets = {
  month: initialProducts,
  quarter: [
    { name: "Fone Wave Pro", category: "Áudio", region: "Sudeste", units: 1128, revenue: 371040, color: "#6c5ce7" },
    { name: "Smartwatch Pulse", category: "Wearables", region: "Sul", units: 974, revenue: 292200, color: "#2f80ed" },
    { name: "Caixa Sound Mini", category: "Áudio", region: "Nordeste", units: 821, revenue: 205250, color: "#1dbb8a" },
    { name: "Teclado Flow", category: "Acessórios", region: "Centro-Oeste", units: 735, revenue: 191100, color: "#f2a93b" },
    { name: "Mouse Move", category: "Acessórios", region: "Norte", units: 612, revenue: 134640, color: "#e96d8c" },
  ],
  year: [
    { name: "Fone Wave Pro", category: "Áudio", region: "Sudeste", units: 4380, revenue: 1436640, color: "#6c5ce7" },
    { name: "Smartwatch Pulse", category: "Wearables", region: "Sul", units: 3740, revenue: 1122000, color: "#2f80ed" },
    { name: "Caixa Sound Mini", category: "Áudio", region: "Nordeste", units: 3160, revenue: 790000, color: "#1dbb8a" },
    { name: "Teclado Flow", category: "Acessórios", region: "Centro-Oeste", units: 2840, revenue: 738400, color: "#f2a93b" },
    { name: "Mouse Move", category: "Acessórios", region: "Norte", units: 2410, revenue: 530200, color: "#e96d8c" },
  ],
};

const periodOptions = [
  { key: "month", label: "Este mês" },
  { key: "quarter", label: "Últimos 3 meses" },
  { key: "year", label: `Ano de ${new Date().getFullYear()}` },
];

const demoYear = new Date().getFullYear();
const monthlyDemo = [
  { month: `${demoYear}-01`, units: 1535, revenue: 427877 },
  { month: `${demoYear}-02`, units: 1534, revenue: 427877 },
  { month: `${demoYear}-03`, units: 1534, revenue: 427876 },
  { month: `${demoYear}-04`, units: 1533, revenue: 427876 },
  { month: `${demoYear}-05`, units: 1532, revenue: 427876 },
  { month: `${demoYear}-06`, units: 1531, revenue: 427876 },
  { month: `${demoYear}-07`, units: 1530, revenue: 427876 },
  { month: `${demoYear}-08`, units: 1531, revenue: 427876 },
  { month: `${demoYear}-09`, units: 1531, revenue: 427876 },
  { month: `${demoYear}-10`, units: 1321, revenue: 370550 },
  { month: `${demoYear}-11`, units: 1397, revenue: 389900 },
  { month: `${demoYear}-12`, units: 1552, revenue: 433780 },
];

const regionalTrendsDemo = rankRegionTrends([
  { region: "Sudeste", current: 134960, previous: 120000 },
  { region: "Sul", current: 106800, previous: 95200 },
  { region: "Nordeste", current: 74500, previous: 67500 },
  { region: "Norte", current: 48620, previous: 44000 },
  { region: "Centro-Oeste", current: 68900, previous: 63200 },
]);

const apiDemoProducts = [
  { name: "Notebook Air 14", category: "Informática", region: "Sudeste", units: 518, revenue: 181300, color: "#6c5ce7" },
  { name: "Monitor View 27", category: "Informática", region: "Sul", units: 402, revenue: 128640, color: "#2f80ed" },
  { name: "Câmera Focus", category: "Imagem", region: "Nordeste", units: 337, revenue: 97730, color: "#1dbb8a" },
  { name: "Hub Connect", category: "Acessórios", region: "Centro-Oeste", units: 291, revenue: 55290, color: "#f2a93b" },
  { name: "Luminária Beam", category: "Casa", region: "Norte", units: 246, revenue: 34440, color: "#e96d8c" },
];

const chartColors = ["#6c5ce7", "#2f80ed", "#1dbb8a", "#f2a93b", "#e96d8c"];
const monthlyRevenueGoal = 500000;
const monthlyGoalStorageKey = "datascope-monthly-goal";

const queryExamples = [
  "Qual produto vendeu mais este mês?",
  "Quais são os 3 produtos líderes?",
  "Compare Fone Wave Pro e Smartwatch Pulse",
  "Qual produto tem maior receita por unidade?",
  "Qual produto precisa de atenção?",
  "Qual a previsão do próximo mês?",
  "As vendas estão crescendo?",
  "Quanto falta para bater a meta?",
  "Quanto preciso vender por dia?",
  "Qual região vendeu mais?",
  "Qual região cresceu mais?",
  "Qual produto lidera no Sudeste?",
  "Compare Sudeste e Sul",
  "Existe risco de concentração nas vendas?",
  "Meus dados têm algum problema?",
];

const chatSuggestions = [
  "Qual produto vendeu mais?",
  "Quais são os 3 produtos líderes?",
  "Compare Fone Wave Pro e Smartwatch Pulse",
  "Qual produto tem maior receita por unidade?",
  "Qual produto precisa de atenção?",
  "Qual produto vendeu menos?",
  "Quantos produtos existem?",
  "Qual categoria lidera a receita?",
  "Qual a previsão do próximo mês?",
  "As vendas estão crescendo?",
  "Quanto falta para bater a meta?",
  "Quanto preciso vender por dia?",
  "Qual região vendeu mais?",
  "Qual região cresceu mais?",
  "Qual produto lidera no Sudeste?",
  "Compare Sudeste e Sul",
  "Existe risco de concentração nas vendas?",
  "Meus dados têm algum problema?",
];

const configuredApiUrl = String(import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
const apiUrl = configuredApiUrl || (import.meta.env.DEV ? "http://localhost:5000" : "");
const apiConfigured = Boolean(apiUrl);

function formatMoney(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatNumber(value) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatCompactMoney(value) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    notation: "compact",
    maximumFractionDigits: 0,
  }).format(value);
}

function mapApiProducts(products) {
  return products.map((product, index) => ({
    name: product.produto,
    category: product.categoria,
    region: product.regiao || "Não informada",
    units: Number(product.unidades),
    revenue: Number(product.receita),
    color: chartColors[index % chartColors.length],
  }));
}

function mapApiRegions(regions = []) {
  return regions.map((region) => ({
    name: region.regiao,
    units: Number(region.unidades),
    revenue: Number(region.receita),
  }));
}

function rankRegionTrends(items = []) {
  return items
    .map((item) => {
      const change = item.previous
        ? Math.round(((item.current - item.previous) / item.previous) * 100)
        : (item.current ? 100 : 0);
      return {
        ...item,
        change_percent: change,
        direction: change > 0 ? "up" : change < 0 ? "down" : "stable",
      };
    })
    .sort((a, b) => b.change_percent - a.change_percent);
}

function mapApiRegionTrends(trends = []) {
  return trends.map((item) => ({
    region: item.region,
    current: Number(item.current),
    previous: Number(item.previous),
    change_percent: Number(item.change_percent),
    direction: item.direction,
  }));
}

function calculateRegionTrends(rows = []) {
  const today = new Date();
  const monthKey = (year, month) => `${year}-${String(month + 1).padStart(2, "0")}`;
  const currentKey = monthKey(today.getFullYear(), today.getMonth());
  const previousDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const previousKey = monthKey(previousDate.getFullYear(), previousDate.getMonth());
  const grouped = new Map();

  rows.forEach((row) => {
    const saleMonth = row.date?.slice(0, 7);
    if (![currentKey, previousKey].includes(saleMonth)) return;
    const region = row.region || "Não informada";
    const item = grouped.get(region) || { region, current: 0, previous: 0 };
    item[saleMonth === currentKey ? "current" : "previous"] += row.revenue;
    grouped.set(region, item);
  });
  return rankRegionTrends([...grouped.values()]);
}

function groupProductsByRegion(products) {
  const grouped = new Map();
  products.forEach((product) => {
    const name = product.region || "Não informada";
    const previous = grouped.get(name) || { name, units: 0, revenue: 0 };
    previous.units += product.units;
    previous.revenue += product.revenue;
    grouped.set(name, previous);
  });
  return [...grouped.values()].sort((a, b) => b.revenue - a.revenue);
}

function findRegionsInQuestion(question, products) {
  const normalize = (value) => value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
  const normalizedQuestion = normalize(question);
  const regions = [...new Set(products.map((product) => product.region).filter(Boolean))];
  return regions.filter((region) => normalizedQuestion.includes(normalize(region)));
}

function findRegionInQuestion(question, products) {
  return findRegionsInQuestion(question, products)[0] || null;
}

function filterProductsByRegion(products, region) {
  return !region || region === "all"
    ? products
    : products.filter((product) => product.region === region);
}

function buildRegionalComparison(regions = []) {
  if (regions.length < 2) return null;
  const [leader, other] = [...regions].sort((a, b) => b.revenue - a.revenue);
  const difference = leader.revenue - other.revenue;
  return {
    leader,
    other,
    difference,
    differencePercent: other.revenue ? Math.round((difference / other.revenue) * 100) : (difference ? 100 : 0),
  };
}

function buildConcentrationAnalysis(products = []) {
  if (!products.length) return null;
  const totalRevenue = products.reduce((total, product) => total + product.revenue, 0);
  const leader = [...products].sort((a, b) => b.revenue - a.revenue)[0];
  const sharePercent = totalRevenue ? Math.round((leader.revenue / totalRevenue) * 100) : 0;

  if (sharePercent > 50) {
    return { level: "high", title: "Concentração alta de receita", message: "Mais da metade da receita depende de um único produto.", leader, sharePercent };
  }
  if (sharePercent > 35) {
    return { level: "attention", title: "Atenção à concentração de receita", message: "O produto líder tem uma participação importante na receita.", leader, sharePercent };
  }
  return { level: "balanced", title: "Receita bem distribuída", message: "Nenhum produto concentra mais de 35% da receita.", leader, sharePercent };
}

function filterRowsByPeriod(rows, period) {
  const today = new Date();
  const starts = {
    month: new Date(today.getFullYear(), today.getMonth(), 1),
    quarter: new Date(today.getFullYear(), today.getMonth() - 2, 1),
    year: new Date(today.getFullYear(), 0, 1),
  };
  const start = starts[period];
  return rows.filter((row) => {
    const saleDate = new Date(`${row.date}T12:00:00`);
    return !start || (saleDate >= start && saleDate <= today);
  });
}

function groupDatedProducts(rows, period) {
  const grouped = new Map();

  filterRowsByPeriod(rows, period).forEach((row) => {
    const previous = grouped.get(row.name) || { name: row.name, category: row.category, region: row.region, units: 0, revenue: 0 };
    previous.units += row.units;
    previous.revenue += row.revenue;
    if (previous.region !== row.region) previous.region = "Várias regiões";
    grouped.set(row.name, previous);
  });

  return [...grouped.values()]
    .sort((a, b) => b.units - a.units)
    .map((product, index) => ({ ...product, color: chartColors[index % chartColors.length] }));
}

function groupDatedRegions(rows, period) {
  return groupProductsByRegion(filterRowsByPeriod(rows, period).map((row) => ({
    region: row.region,
    units: row.units,
    revenue: row.revenue,
  })));
}

function groupMonthlyRows(rows) {
  const currentYear = String(new Date().getFullYear());
  const grouped = new Map();

  rows.forEach((row) => {
    const month = row.date.slice(0, 7);
    if (!month.startsWith(currentYear)) return;
    const previous = grouped.get(month) || { month, units: 0, revenue: 0 };
    previous.units += row.units;
    previous.revenue += row.revenue;
    grouped.set(month, previous);
  });

  return [...grouped.values()].sort((a, b) => a.month.localeCompare(b.month));
}

function calculateMonthlyForecast(months) {
  const recent = months.slice(-3);
  if (!recent.length) return null;
  const [year, month] = recent.at(-1).month.split("-").map(Number);
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;
  return {
    month: `${nextYear}-${String(nextMonth).padStart(2, "0")}`,
    units: Math.round(recent.reduce((total, item) => total + item.units, 0) / recent.length),
    revenue: recent.reduce((total, item) => total + item.revenue, 0) / recent.length,
    based_on_months: recent.length,
    method: "Média dos últimos meses",
  };
}

function calculateMonthlyInsight(months) {
  if (months.length < 2 || !months.at(-2).revenue) return null;
  const current = months.at(-1);
  const previous = months.at(-2);
  const change = Math.round(((current.revenue - previous.revenue) / previous.revenue) * 100);
  const direction = change >= 10 ? "up" : change <= -10 ? "down" : "stable";
  return {
    direction,
    level: direction === "up" ? "positive" : direction === "down" ? "warning" : "neutral",
    title: direction === "up" ? "Receita em alta" : direction === "down" ? "Queda de receita detectada" : "Receita estável",
    change_percent: change,
    message: `O último mês ficou ${Math.abs(change)}% ${change >= 0 ? "acima" : "abaixo"} do mês anterior.`,
  };
}

function calculateMonthlyGoal(months, target = monthlyRevenueGoal) {
  if (!months.length) return null;
  const current = months.at(-1).revenue;
  const today = new Date();
  const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const daysRemaining = lastDay - today.getDate() + 1;
  const remaining = Math.max(target - current, 0);
  return {
    target,
    current,
    remaining,
    progress_percent: Math.round((current / target) * 100),
    achieved: current >= target,
    days_remaining: daysRemaining,
    daily_required: remaining ? remaining / daysRemaining : 0,
  };
}

function readStoredMonthlyGoal() {
  const storedGoal = Number(window.localStorage.getItem(monthlyGoalStorageKey));
  return storedGoal > 0 ? storedGoal : monthlyRevenueGoal;
}

function createAnswer(question, productData = initialProducts, monthData = monthlyDemo, goalTarget = monthlyRevenueGoal, regionData = groupProductsByRegion(productData), regionTrends = regionalTrendsDemo) {
  const normalized = question.toLocaleLowerCase("pt-BR");
  const bestProduct = [...productData].sort((a, b) => b.units - a.units)[0];
  const worstProduct = [...productData].sort((a, b) => a.units - b.units)[0];
  const totalRevenue = productData.reduce((sum, product) => sum + product.revenue, 0);
  const totalUnits = productData.reduce((sum, product) => sum + product.units, 0);
  const categories = productData.reduce((result, product) => {
    result[product.category] = (result[product.category] || 0) + product.revenue;
    return result;
  }, {});
  const [topCategory = "Sem categoria", topCategoryRevenue = 0] = Object.entries(categories)
    .sort((a, b) => b[1] - a[1])[0] || [];
  const categoryShare = totalRevenue ? Math.round((topCategoryRevenue / totalRevenue) * 100) : 0;
  const productShare = totalRevenue ? Math.round((bestProduct.revenue / totalRevenue) * 100) : 0;
  const topRegion = regionData[0];
  const regionShare = totalRevenue && topRegion ? Math.round((topRegion.revenue / totalRevenue) * 100) : 0;
  const forecast = calculateMonthlyForecast(monthData);
  const insight = calculateMonthlyInsight(monthData);
  const goal = calculateMonthlyGoal(monthData, goalTarget);
  const topRegionGrowth = regionTrends[0];
  const productRegions = [...new Set(productData.map((product) => product.region).filter(Boolean))];
  const scopedRegion = productRegions.length === 1 ? productRegions[0] : null;
  const regionalComparison = buildRegionalComparison(regionData);
  const concentration = buildConcentrationAnalysis(productData);
  const productRanking = buildProductRanking(productData);
  const productComparison = buildProductComparison(productData, question);
  const unitRevenueLeader = buildUnitRevenueRanking(productData)[0];
  const productAttention = buildProductAttention(productData);
  const dataQuality = buildDataQuality(productData, monthData.length > 0);
  const wantsRegionalComparison = ["compare", "comparar", "comparação", "versus"].some((word) => normalized.includes(word));

  if (wantsRegionalComparison && productComparison) {
    return {
      eyebrow: "Comparação de produtos",
      title: `${productComparison.leader.name} lidera a comparação`,
      body: `${productComparison.leader.name} gerou ${formatMoney(productComparison.leader.revenue)}, contra ${formatMoney(productComparison.other.revenue)} de ${productComparison.other.name}. A diferença foi de ${formatMoney(productComparison.difference)}.`,
      highlight: `${productComparison.differencePercent}% a mais`,
    };
  }

  if (wantsRegionalComparison && regionalComparison) {
    return {
      eyebrow: "Comparação regional",
      title: `${regionalComparison.leader.name} lidera a comparação`,
      body: `${regionalComparison.leader.name} gerou ${formatMoney(regionalComparison.leader.revenue)}, contra ${formatMoney(regionalComparison.other.revenue)} de ${regionalComparison.other.name}. A diferença foi de ${formatMoney(regionalComparison.difference)}.`,
      highlight: `${regionalComparison.differencePercent}% a mais`,
    };
  }

  if (normalized.includes("concentr") || normalized.includes("dependên") || normalized.includes("dependen") || (normalized.includes("risco") && normalized.includes("venda"))) {
    return {
      eyebrow: "Risco de concentração",
      title: concentration.title,
      body: `${concentration.leader.name} representa ${concentration.sharePercent}% da receita. ${concentration.message}`,
      highlight: `${concentration.sharePercent}% da receita`,
    };
  }

  if (normalized.includes("qualidade") || normalized.includes("problema") || normalized.includes("corrigir")) {
    const warnings = dataQuality.checks.filter((check) => !check.ok).map((check) => check.detail);
    return {
      eyebrow: "Qualidade dos dados",
      title: dataQuality.title,
      body: `A nota da fonte é ${dataQuality.score} de 100. ${warnings.length ? `Encontrei: ${warnings.join("; ")}.` : "Receita, região e datas passaram na verificação."}`,
      highlight: `Nota ${dataQuality.score}/100`,
    };
  }

  if (normalized.includes("por dia") || normalized.includes("diário") || normalized.includes("diario")) {
    return {
      eyebrow: "Ritmo diário",
      title: goal ? `O ritmo necessário é ${formatMoney(goal.daily_required)} por dia` : "Ainda não há dados para calcular o ritmo diário",
      body: goal
        ? (goal.achieved ? "A meta do mês já foi atingida." : `Faltam ${goal.days_remaining} dias no mês e ${formatMoney(goal.remaining)} para atingir a meta.`)
        : "Conecte uma fonte com datas para calcular o ritmo diário.",
      highlight: goal ? `${formatMoney(goal.daily_required)} por dia` : "Histórico necessário",
    };
  }

  if (normalized.includes("meta")) {
    return {
      eyebrow: "Meta mensal",
      title: goal ? `A meta está ${goal.progress_percent}% concluída` : "Ainda não há dados para calcular a meta",
      body: goal
        ? `A receita atual é ${formatMoney(goal.current)}. ${goal.achieved ? "A meta já foi atingida." : `Faltam ${formatMoney(goal.remaining)} para chegar a ${formatMoney(goal.target)}.`}`
        : "Conecte uma fonte com datas para acompanhar o progresso mensal.",
      highlight: goal ? (goal.achieved ? "Meta atingida" : `Faltam ${formatMoney(goal.remaining)}`) : "Histórico necessário",
    };
  }

  if (normalized.includes("previs") || (normalized.includes("próximo") && normalized.includes("mês"))) {
    return {
      eyebrow: "Previsão calculada no navegador",
      title: forecast ? `A estimativa é de ${formatMoney(forecast.revenue)} no próximo mês` : "Ainda não há meses suficientes para prever",
      body: forecast ? `A conta usa a média dos últimos ${forecast.based_on_months} meses e estima ${formatNumber(forecast.units)} unidades. É uma estimativa, não uma garantia.` : "Conecte uma fonte com datas para calcular a média mensal.",
      highlight: forecast ? `${formatNumber(forecast.units)} unidades previstas` : "Histórico necessário",
    };
  }

  if ((normalized.includes("região") || normalized.includes("regiao")) && ["cresceu", "crescimento", "alta", "subiu"].some((word) => normalized.includes(word))) {
    return {
      eyebrow: "Crescimento regional",
      title: topRegionGrowth ? `${topRegionGrowth.region} teve o maior crescimento` : "Ainda não há dois meses para comparar",
      body: topRegionGrowth ? `A receita passou de ${formatMoney(topRegionGrowth.previous)} para ${formatMoney(topRegionGrowth.current)}.` : "Conecte vendas com datas do mês atual e do mês anterior.",
      highlight: topRegionGrowth ? `${topRegionGrowth.change_percent >= 0 ? "+" : ""}${topRegionGrowth.change_percent}% no mês` : "Histórico necessário",
    };
  }

  if (["crescendo", "crescimento", "tendência", "queda", "caiu", "subiu"].some((word) => normalized.includes(word))) {
    return {
      eyebrow: "Tendência mensal",
      title: insight?.title || "Ainda não há meses suficientes para comparar",
      body: insight ? `${insight.message} A comparação usa os dois meses mais recentes.` : "Conecte uma fonte com pelo menos dois meses de vendas.",
      highlight: insight ? `${insight.change_percent >= 0 ? "+" : ""}${insight.change_percent}% no último mês` : "Histórico necessário",
    };
  }

  if (normalized.includes("top 3") || normalized.includes("ranking") || (normalized.includes("3") && normalized.includes("líder"))) {
    return {
      eyebrow: "Ranking calculado no navegador",
      title: `${productRanking[0].name} lidera o top 3`,
      body: productRanking.map((product) => `${product.position}º ${product.name} (${formatMoney(product.revenue)})`).join("; ") + ".",
      highlight: `${formatMoney(productRanking[0].revenue)} do líder`,
    };
  }

  if (normalized.includes("por unidade") || normalized.includes("ticket médio") || normalized.includes("valor médio")) {
    return {
      eyebrow: "Receita por unidade",
      title: unitRevenueLeader ? `${unitRevenueLeader.name} tem o maior valor por unidade` : "Ainda não há unidades para calcular",
      body: unitRevenueLeader ? `A conta divide ${formatMoney(unitRevenueLeader.revenue)} por ${formatNumber(unitRevenueLeader.units)} unidades vendidas.` : "Conecte uma fonte que informe unidades vendidas.",
      highlight: unitRevenueLeader ? `${formatMoney(unitRevenueLeader.revenuePerUnit)} por unidade` : "Unidades necessárias",
    };
  }

  if (normalized.includes("precisa de atenção") || normalized.includes("abaixo da média") || normalized.includes("pior desempenho")) {
    return {
      eyebrow: "Oportunidade de melhoria",
      title: productAttention ? `${productAttention.product.name} precisa de atenção` : "Ainda não há produtos para analisar",
      body: productAttention ? `O produto gerou ${formatMoney(productAttention.product.revenue)}. A média dos produtos foi ${formatMoney(productAttention.averageRevenue)}.` : "Conecte uma fonte de vendas para calcular a média.",
      highlight: productAttention ? `${productAttention.gapPercent}% abaixo da média` : "Dados necessários",
    };
  }

  if (normalized.includes("quantos") && normalized.includes("produto")) {
    return {
      eyebrow: "Contagem de produtos",
      title: `Existem ${formatNumber(productData.length)} produtos nos dados`,
      body: `O DataScope contou todos os produtos presentes na fonte ativa.`,
      highlight: `${formatNumber(productData.length)} produtos`,
    };
  }

  if (normalized.includes("menos") || normalized.includes("menor")) {
    return {
      eyebrow: "Produto com menor volume",
      title: `${worstProduct.name} teve o menor volume de vendas`,
      body: `Foram ${formatNumber(worstProduct.units)} unidades vendidas e ${formatMoney(worstProduct.revenue)} em receita.`,
      highlight: `${formatNumber(worstProduct.units)} unidades`,
    };
  }

  if (normalized.includes("categoria") || normalized.includes("categorias")) {
    return {
      eyebrow: "Comparativo por categoria",
      title: `${topCategory} lidera a receita do período`,
      body: totalRevenue
        ? `A categoria ${topCategory} representa ${categoryShare}% da receita analisada, com ${formatMoney(topCategoryRevenue)}.`
        : `A planilha não possui valores de receita. Ainda posso comparar as categorias pela quantidade vendida.`,
      highlight: totalRevenue ? `${categoryShare}% da receita` : `${formatNumber(totalUnits)} unidades`,
    };
  }

  if (normalized.includes("fatur") || normalized.includes("receita")) {
    return {
      eyebrow: "Resumo financeiro",
      title: totalRevenue ? `A receita total foi de ${formatMoney(totalRevenue)}` : "A planilha não possui uma coluna de receita",
      body: totalRevenue
        ? `${topCategory} foi a categoria com maior participação. Ela gerou ${categoryShare}% de toda a receita carregada.`
        : 'Adicione uma coluna chamada "receita" para receber a análise financeira.',
      highlight: totalRevenue ? `${formatMoney(totalRevenue)}` : "Receita não informada",
    };
  }

  if (normalized.includes("região") || normalized.includes("regiao")) {
    return {
      eyebrow: "Análise regional",
      title: topRegion ? `${topRegion.name} lidera as vendas por região` : "Ainda não encontrei regiões nos dados",
      body: topRegion ? `A região gerou ${formatMoney(topRegion.revenue)}, vendeu ${formatNumber(topRegion.units)} unidades e representa ${regionShare}% da receita.` : 'Adicione uma coluna chamada "região" no arquivo CSV.',
      highlight: topRegion ? formatMoney(topRegion.revenue) : "Coluna região necessária",
    };
  }

  return {
    eyebrow: scopedRegion ? "Análise filtrada por região" : "Produto com melhor desempenho",
    title: `${bestProduct.name} foi o campeão de vendas`,
    body: `Foram ${formatNumber(bestProduct.units)} unidades vendidas${bestProduct.revenue ? ` e ${formatMoney(bestProduct.revenue)} em receita` : ""}${scopedRegion ? ` na região ${scopedRegion}` : ""}. ${totalRevenue ? `Isso representa ${productShare}% da receita analisada.` : ""}`,
    highlight: `${formatNumber(bestProduct.units)} unidades`,
  };
}

function Logo() {
  return (
    <div className="brand" aria-label="DataScope">
      <span className="brand-mark"><BarChart3 size={22} strokeWidth={2.4} /></span>
      <span>Data<span>Scope</span></span>
    </div>
  );
}

function Sidebar({ open, onClose, fileName, apiStatus, salesApiSynced, activeView, onNavigate }) {
  const nav = [
    [LayoutDashboard, "Visão geral", "overview"],
    [MessageSquareText, "Perguntar aos dados", "ask"],
    [BarChart3, "Relatórios", "reports"],
    [Database, "Fontes de dados", "sources"],
  ];

  return (
    <aside className={`sidebar ${open ? "is-open" : ""}`}>
      <div className="sidebar-head">
        <Logo />
        <button className="icon-button sidebar-close" onClick={onClose} aria-label="Fechar menu"><X size={21} /></button>
      </div>

      <nav className="nav-list" aria-label="Navegação principal">
        <p className="nav-label">Workspace</p>
        {nav.map(([Icon, label, view]) => (
          <button
            className={`nav-item ${activeView === view && (label === "Visão geral" || view === "ask" || view === "sources" || view === "reports") ? "active" : ""}`}
            key={label}
            onClick={() => onNavigate(view)}
          >
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="source-panel">
        <div className="source-title">
          <span>Fonte conectada</span>
          <button aria-label="Configurar fonte"><Settings size={16} /></button>
        </div>
        <div className="source-card">
          <span className="source-icon"><FileSpreadsheet size={19} /></span>
          <div>
            <strong>{fileName}</strong>
            <small><i /> Atualizado agora</small>
          </div>
          <ChevronDown size={16} />
        </div>
        <div className="source-card sql-source">
          <span className="source-icon sql"><Database size={19} /></span>
          <div>
            <strong>SQLite</strong>
            <small><i className={apiStatus === "online" ? "" : "waiting"} /> {apiStatus === "online" ? "API Python conectada" : "Servidor local disponível"}</small>
          </div>
          <span className="sql-badge">SQL</span>
        </div>
        <div className="source-card api-source">
          <span className="source-icon api"><Plug size={19} /></span>
          <div>
            <strong>API Vendas</strong>
            <small><i className={salesApiSynced ? "" : "waiting"} /> {salesApiSynced ? "Sincronizada agora" : "Pronta para conectar"}</small>
          </div>
          <span className="api-badge">API</span>
        </div>
      </div>

      <div className="sidebar-bottom">
        <button className="nav-item"><HelpCircle size={19} /><span>Central de ajuda</span></button>
        <div className="user-card">
          <span className="avatar">CB</span>
          <div><strong>Meu workspace</strong><small>Plano de aprendizado</small></div>
          <ChevronDown size={16} />
        </div>
      </div>
    </aside>
  );
}

function MetricCard({ icon: Icon, label, value, change, tone }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon size={20} /></div>
      <div className="metric-copy">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <span className="metric-change"><TrendingUp size={14} /> {change}</span>
    </article>
  );
}

function SourcesView({ fileName, apiStatus, apiInfo, salesApiSynced, productCount, quality, syncing, onFile, onSync, onBack }) {
  return (
    <div className="sources-page">
      <section className="sources-hero">
        <div>
          <span className="eyebrow"><Database size={15} /> Central de conexões</span>
          <h1>Fontes de dados</h1>
          <p>Escolha de onde os números chegam. O DataScope organiza tudo para você consultar no painel.</p>
        </div>
        <div className="connection-summary">
          <span><i /> Estrutura preparada</span>
          <strong>3 fontes disponíveis</strong>
          <small>CSV, banco SQL e API</small>
        </div>
      </section>

      <section className="source-grid" aria-label="Conexões disponíveis">
        <article className="source-detail">
          <div className="source-detail-head">
            <span className="source-detail-icon csv"><FileSpreadsheet size={24} /></span>
            <span className="status-pill connected"><i /> Conectada</span>
          </div>
          <span className="source-type">Arquivo</span>
          <h2>Planilha CSV</h2>
          <p>Importe uma planilha com produto, categoria, unidades e receita.</p>
          <div className="source-data-box">
            <small>Arquivo atual</small>
            <strong>{fileName}</strong>
            <span>{formatNumber(productCount)} produtos no painel</span>
          </div>
          <label className="source-action primary">
            <Upload size={17} /> Trocar arquivo
            <input type="file" accept=".csv,text/csv" onChange={onFile} />
          </label>
        </article>

        <article className="source-detail">
          <div className="source-detail-head">
            <span className="source-detail-icon sql"><Database size={24} /></span>
            <span className={`status-pill ${apiStatus === "online" ? "connected" : "waiting"}`}>
              <i /> {apiStatus === "online" ? "Conectado" : apiConfigured ? "Aguardando Python" : "Pronto para hospedar"}
            </span>
          </div>
          <span className="source-type">Banco de dados</span>
          <h2>SQLite</h2>
          <p>Guarda as vendas e responde às perguntas usando consultas SQL.</p>
          <div className="source-data-box">
            <small>Tabela preparada</small>
            <strong>vendas</strong>
            <span>{apiStatus === "online" ? `API v${apiInfo?.version || "31"} respondendo` : apiConfigured ? "Tentando conectar ao servidor" : "Configure o endereço da API online"}</span>
          </div>
          <button className="source-action secondary" onClick={onBack}>
            <BarChart3 size={17} /> Ver dados no painel
          </button>
        </article>

        <article className="source-detail featured">
          <div className="source-detail-head">
            <span className="source-detail-icon api"><Plug size={24} /></span>
            <span className={`status-pill ${salesApiSynced ? "connected" : "ready"}`}>
              <i /> {salesApiSynced ? "Sincronizada" : "Pronta"}
            </span>
          </div>
          <span className="source-type">Integração</span>
          <h2>API de vendas</h2>
          <p>Recebe vendas de outro sistema e atualiza o SQLite e os gráficos.</p>
          <div className="source-data-box">
            <small>Conexão atual</small>
            <strong>{apiStatus === "online" ? "Conector Python" : apiConfigured ? "Servidor configurado" : "Demonstração protegida"}</strong>
            <span>{salesApiSynced ? "Última sincronização concluída" : "Aguardando sincronização"}</span>
          </div>
          <button className="source-action primary" onClick={onSync} disabled={syncing}>
            <Plug size={17} /> {syncing ? "Sincronizando..." : "Sincronizar agora"}
          </button>
        </article>
      </section>

      <section className={`data-quality-panel ${quality.status}`} aria-label="Qualidade dos dados conectados">
        <div className="data-quality-head">
          <span className="data-quality-icon"><ShieldCheck size={25} /></span>
          <div>
            <span className="source-type">Verificação automática</span>
            <h2>Qualidade dos dados</h2>
            <p>{quality.title}</p>
          </div>
          <div className="data-quality-score"><strong>{quality.score}</strong><small>de 100</small></div>
        </div>
        <div className="data-quality-checks">
          {quality.checks.map((check) => (
            <div className={check.ok ? "ok" : "warning"} key={check.key}>
              <span>{check.ok ? <Check size={17} /> : <HelpCircle size={17} />}</span>
              <div><strong>{check.label}</strong><small>{check.detail}</small></div>
            </div>
          ))}
        </div>
      </section>

      <section className="security-note">
        <span><Check size={18} /></span>
        <div>
          <strong>Credenciais protegidas</strong>
          <p>Senhas e tokens ficam no servidor Python. Eles não aparecem no navegador nem nos gráficos.</p>
        </div>
      </section>
    </div>
  );
}

function MonthlyTrend({ data, forecast, insight, goal, onGoalChange }) {
  const [metric, setMetric] = useState("revenue");
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");

  function startGoalEditing() {
    setGoalDraft(String(goal?.target || monthlyRevenueGoal));
    setEditingGoal(true);
  }

  function saveGoal(event) {
    event.preventDefault();
    const nextGoal = Number(goalDraft);
    if (nextGoal <= 0) return;
    onGoalChange(nextGoal);
    setEditingGoal(false);
  }

  if (!data.length) {
    return (
      <section className="report-panel monthly-panel monthly-empty">
        <BarChart3 size={24} />
        <div><strong>Histórico mensal indisponível</strong><span>Conecte um CSV com a coluna de data para comparar os meses.</span></div>
      </section>
    );
  }

  const isRevenue = metric === "revenue";
  const metricLabel = isRevenue ? "Receita" : "Unidades";
  const metricKey = isRevenue ? "revenue" : "units";
  const formatMetric = isRevenue ? formatMoney : formatNumber;
  const formatCompactMetric = isRevenue ? formatCompactMoney : formatNumber;
  const maxValue = Math.max(...data.map((month) => month[metricKey]), 1);
  const bestMonth = [...data].sort((a, b) => b[metricKey] - a[metricKey])[0];
  const currentMonth = data.at(-1);
  const previousMonth = data.at(-2);
  const change = previousMonth?.[metricKey]
    ? Math.round(((currentMonth[metricKey] - previousMonth[metricKey]) / previousMonth[metricKey]) * 100)
    : 0;
  const monthName = (month) => new Date(`${month}-02T12:00:00`)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");
  const forecastValue = forecast?.[metricKey];

  return (
    <section className="report-panel monthly-panel">
      <div className="report-panel-head monthly-head">
        <div className="monthly-heading">
          <div><span>Evolução</span><h2>{metricLabel} mês a mês</h2></div>
          <div className="metric-toggle" role="group" aria-label="Medida do gráfico">
            <button type="button" className={isRevenue ? "active" : ""} aria-pressed={isRevenue} onClick={() => setMetric("revenue")}>Receita</button>
            <button type="button" className={!isRevenue ? "active" : ""} aria-pressed={!isRevenue} onClick={() => setMetric("units")}>Unidades</button>
          </div>
        </div>
        <div className="monthly-summary">
          <small>Melhor mês</small>
          <strong>{monthName(bestMonth.month)} · {formatMetric(bestMonth[metricKey])}</strong>
          <em className={change < 0 ? "negative" : ""}>{change >= 0 ? "+" : ""}{change}% no último mês</em>
        </div>
      </div>
      <div className="monthly-scroll">
        <div
          className="monthly-chart"
          role="img"
          aria-label={`Gráfico de ${metricLabel.toLowerCase()} por mês`}
          style={{ gridTemplateColumns: `repeat(${data.length}, minmax(48px, 1fr))` }}
        >
          {data.map((month) => (
            <div className="month-column" key={month.month} title={`${monthName(month.month)}: ${formatMoney(month.revenue)} e ${formatNumber(month.units)} unidades`}>
              <span className="month-value">{formatCompactMetric(month[metricKey])}</span>
              <div className="month-track"><i style={{ height: `${Math.max((month[metricKey] / maxValue) * 100, 4)}%` }} /></div>
              <strong>{monthName(month.month)}</strong>
            </div>
          ))}
        </div>
      </div>
      {(forecast || insight || goal) && (
        <div className="monthly-intelligence">
          {forecast && (
            <div className="forecast-strip">
              <span className="forecast-icon"><Sparkles size={18} /></span>
              <div>
                <span>Estimativa para {monthName(forecast.month)}</span>
                <strong>{formatMetric(forecastValue)}</strong>
                <small>{forecast.method} · {forecast.based_on_months} meses analisados</small>
              </div>
            </div>
          )}
          {insight && (
            <div className={`trend-insight ${insight.level} ${insight.direction}`}>
              <span className="forecast-icon"><TrendingUp size={18} /></span>
              <div>
                <span>Análise automática</span>
                <strong>{insight.title}</strong>
                <small>{insight.message}</small>
              </div>
            </div>
          )}
          {goal && (
            <div className={`goal-progress ${goal.achieved ? "achieved" : ""}`}>
              <span className="forecast-icon"><CircleDollarSign size={18} /></span>
              <div className="goal-copy">
                <div className="goal-heading">
                  <span>Meta do mês</span>
                  {!editingGoal && <button type="button" onClick={startGoalEditing}>Alterar</button>}
                </div>
                <strong>{goal.progress_percent}% de {formatMoney(goal.target)}</strong>
                <div className="goal-track" role="progressbar" aria-label="Progresso da meta mensal" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.min(goal.progress_percent, 100)}>
                  <i style={{ width: `${Math.min(Math.max(goal.progress_percent, 2), 100)}%` }} />
                </div>
                <small>{goal.achieved ? "Meta atingida" : `Faltam ${formatMoney(goal.remaining)}`}</small>
                {!goal.achieved && <small className="goal-daily">{formatMoney(goal.daily_required)} por dia · {goal.days_remaining} dias restantes</small>}
                {editingGoal && (
                  <form className="goal-form" onSubmit={saveGoal}>
                    <span>R$</span>
                    <input type="number" min="1" step="1000" value={goalDraft} onChange={(event) => setGoalDraft(event.target.value)} aria-label="Nova meta mensal" autoFocus />
                    <button type="submit">Salvar</button>
                    <button type="button" className="goal-cancel" onClick={() => setEditingGoal(false)}>Cancelar</button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>
      )}
      <footer className="monthly-footer">
        <span><i /> {metricLabel} mensal</span>
        <small>
          {isRevenue
            ? `${formatNumber(data.reduce((total, month) => total + month.units, 0))} unidades no ano`
            : `${formatMoney(data.reduce((total, month) => total + month.revenue, 0))} no ano`}
        </small>
      </footer>
    </section>
  );
}

function BreakdownBars({ items }) {
  const maxRevenue = Math.max(...items.map((item) => item.revenue), 1);
  return (
    <div className="category-bars">
      {items.map((item, index) => (
        <div className="category-row" key={item.name}>
          <div><strong>{item.name}</strong><span>{formatNumber(item.units)} unidades</span></div>
          <div className="category-track"><span style={{ width: `${(item.revenue / maxRevenue) * 100}%`, background: chartColors[index % chartColors.length] }} /></div>
          <strong>{formatMoney(item.revenue)}</strong>
        </div>
      ))}
    </div>
  );
}

function ReportsView({ products, regions, regionTrends, summary, monthlyData, monthlyForecast, monthlyInsight, monthlyGoal, onGoalChange, fileName, periodLabel, pythonReport, onDownload, onBack }) {
  const categories = useMemo(() => {
    const grouped = products.reduce((result, product) => {
      const current = result[product.category] || { name: product.category, units: 0, revenue: 0 };
      current.units += product.units;
      current.revenue += product.revenue;
      result[product.category] = current;
      return result;
    }, {});
    return Object.values(grouped).sort((a, b) => b.revenue - a.revenue);
  }, [products]);

  const bestProduct = [...products].sort((a, b) => b.revenue - a.revenue)[0];
  const regionalComparison = buildRegionalComparison(regions);
  const concentration = buildConcentrationAnalysis(products);
  const productRanking = buildProductRanking(products);
  const productAttention = buildProductAttention(products);

  return (
    <div className="reports-page">
      <section className="report-heading">
        <div>
          <span className="eyebrow"><BarChart3 size={15} /> {periodLabel}</span>
          <h1>Relatório de vendas</h1>
          <p>Veja os resultados organizados e baixe uma cópia para usar fora do DataScope.</p>
        </div>
        <div className="report-heading-actions">
          <span className={`report-engine ${pythonReport ? "online" : ""}`}>
            <Database size={15} /> {pythonReport ? pythonReport.generated_by : "Análise no navegador"}
          </span>
          <div className="report-download">
            <button onClick={onDownload}><Download size={17} /> Baixar relatório completo</button>
            <small>Resumo, produtos, regiões e meta</small>
          </div>
        </div>
      </section>

      <section className="report-kpis" aria-label="Resumo do relatório">
        <div><span>Receita analisada</span><strong>{formatMoney(summary.revenue)}</strong><small>Fonte: {fileName}</small></div>
        <div><span>Unidades vendidas</span><strong>{formatNumber(summary.units)}</strong><small>{periodLabel}</small></div>
        <div><span>Produto líder</span><strong>{bestProduct.name}</strong><small>{formatMoney(bestProduct.revenue)} em receita</small></div>
      </section>

      {concentration && (
        <section className={`concentration-card ${concentration.level}`} aria-label="Saúde da concentração de receita">
          <span className="concentration-icon"><ShieldCheck size={25} /></span>
          <div className="concentration-copy">
            <span>Saúde da receita</span>
            <h2>{concentration.title}</h2>
            <p>{concentration.leader.name} representa {concentration.sharePercent}% da receita. {concentration.message}</p>
          </div>
          <div className="concentration-score">
            <strong>{concentration.sharePercent}%</strong>
            <small>produto líder</small>
          </div>
        </section>
      )}

      {productAttention && (
        <section className="attention-card" aria-label="Produto que precisa de atenção">
          <span className="attention-icon"><Package size={25} /></span>
          <div>
            <span>Oportunidade de melhoria</span>
            <h2>{productAttention.product.name} está abaixo da média</h2>
            <p>Receita de {formatMoney(productAttention.product.revenue)}, enquanto a média dos produtos é {formatMoney(productAttention.averageRevenue)}.</p>
          </div>
          <strong>{productAttention.gapPercent}% abaixo</strong>
        </section>
      )}

      <section className="report-panel product-ranking" aria-label="Ranking dos três produtos com maior receita">
        <div className="report-panel-head">
          <div><span>Top 3</span><h2>Produtos líderes por receita</h2></div>
          <small>{periodLabel}</small>
        </div>
        <div className="ranking-grid">
          {productRanking.map((product) => (
            <article className={`ranking-item position-${product.position}`} key={product.name}>
              <span className="ranking-position">{product.position}º</span>
              <div>
                <strong>{product.name}</strong>
                <small>{product.category} · {formatNumber(product.units)} unidades</small>
              </div>
              <strong>{formatMoney(product.revenue)}</strong>
            </article>
          ))}
        </div>
      </section>

      <MonthlyTrend data={monthlyData} forecast={monthlyForecast} insight={monthlyInsight} goal={monthlyGoal} onGoalChange={onGoalChange} />

      <section className="report-layout">
        <article className="report-panel category-report">
          <div className="report-panel-head">
            <div><span>Comparação</span><h2>Receita por categoria</h2></div>
            <small>{categories.length} categorias</small>
          </div>
          <BreakdownBars items={categories} />
        </article>

        <article className="report-panel report-insight">
          <span className="report-insight-icon"><Sparkles size={22} /></span>
          <span className="source-type">Destaque do relatório</span>
          <h2>{bestProduct.name} lidera a receita</h2>
          <p>O produto gerou {formatMoney(bestProduct.revenue)} e representa {summary.revenue ? Math.round((bestProduct.revenue / summary.revenue) * 100) : 0}% da receita analisada.</p>
          <div><small>Volume vendido</small><strong>{formatNumber(bestProduct.units)} unidades</strong></div>
        </article>
      </section>

      <section className="report-panel region-report">
        <div className="report-panel-head">
          <div><span>Mapa comercial</span><h2>Receita por região</h2></div>
          <small>{regions.length} regiões</small>
        </div>
        <BreakdownBars items={regions} />
        <div className="regional-trends" aria-label="Crescimento por região">
          {regionTrends.map((item) => (
            <div className={`regional-trend ${item.direction}`} key={item.region}>
              <span>{item.region}</span>
              <strong>{item.change_percent >= 0 ? "+" : ""}{item.change_percent}%</strong>
              <small>{formatMoney(item.current)} neste mês</small>
            </div>
          ))}
        </div>
        {regionalComparison && (
          <div className="regional-comparison" aria-label="Comparação das duas regiões com maior receita">
            <div>
              <span>Comparador regional</span>
              <strong>{regionalComparison.leader.name} × {regionalComparison.other.name}</strong>
              <small>As duas maiores receitas do período</small>
            </div>
            <div className="regional-comparison-values">
              <span>{formatMoney(regionalComparison.leader.revenue)} × {formatMoney(regionalComparison.other.revenue)}</span>
              <strong>{regionalComparison.differencePercent}% a mais</strong>
              <small>Diferença de {formatMoney(regionalComparison.difference)}</small>
            </div>
          </div>
        )}
      </section>

      <section className="report-panel product-table-panel">
        <div className="report-panel-head">
          <div><span>Detalhamento</span><h2>Produtos do relatório</h2></div>
          <button onClick={onBack}>Ver painel</button>
        </div>
        <div className="table-scroll">
          <table className="product-table">
            <thead><tr><th>Produto</th><th>Categoria</th><th>Unidades</th><th>Receita</th><th>Receita/unidade</th><th>Participação</th></tr></thead>
            <tbody>
              {[...products].sort((a, b) => b.revenue - a.revenue).map((product) => (
                <tr key={product.name}>
                  <td><i style={{ background: product.color }} /> <strong>{product.name}</strong></td>
                  <td>{product.category}</td>
                  <td>{formatNumber(product.units)}</td>
                  <td>{formatMoney(product.revenue)}</td>
                  <td>{product.units ? formatMoney(product.revenue / product.units) : "—"}</td>
                  <td>{summary.revenue ? Math.round((product.revenue / summary.revenue) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function AskView({ messages, question, setQuestion, onSubmit, loading, apiStatus, fileName, productCount }) {
  return (
    <div className="chat-page">
      <section className="chat-heading">
        <div>
          <span className="eyebrow"><Sparkles size={15} /> Conversa com os dados</span>
          <h1>Pergunte ao DataScope</h1>
          <p>Escreva como você falaria com uma pessoa. O copiloto consulta os números e explica o resultado.</p>
        </div>
        <span className={`chat-engine ${apiStatus === "online" ? "online" : ""}`}>
          <i /> {apiStatus === "online" ? "Python + SQLite conectados" : "Análise no navegador"}
        </span>
      </section>

      <section className="chat-layout">
        <article className="chat-card">
          <div className="chat-card-head">
            <span className="chat-bot-avatar"><Bot size={21} /></span>
            <div><strong>Copiloto DataScope</strong><small>Pronto para analisar</small></div>
          </div>

          <div className="conversation" aria-live="polite">
            {messages.map((message) => message.role === "user" ? (
              <div className="message user-message" key={message.id}><p>{message.text}</p><small>Você</small></div>
            ) : (
              <div className="message assistant-message" key={message.id}>
                <span><Sparkles size={16} /></span>
                <div>
                  <small>{message.answer.eyebrow}</small>
                  <strong>{message.answer.title}</strong>
                  <p>{message.answer.body}</p>
                  <em>{message.answer.highlight}</em>
                </div>
              </div>
            ))}
            {loading && (
              <div className="message assistant-message typing-message">
                <span><Bot size={16} /></span><div><b /><b /><b /><small>Consultando os dados...</small></div>
              </div>
            )}
          </div>

          <div className="chat-suggestions">
            <span>Perguntas sugeridas</span>
            <div>{chatSuggestions.map((suggestion) => <button key={suggestion} onClick={(event) => onSubmit(event, suggestion)}>{suggestion}</button>)}</div>
          </div>

          <form className="chat-composer" onSubmit={onSubmit}>
            <MessageSquareText size={20} />
            <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Digite sua pergunta sobre as vendas..." aria-label="Pergunta para o copiloto" />
            <button type="submit" disabled={loading} aria-label="Enviar pergunta"><Send size={19} /></button>
          </form>
        </article>

        <aside className="chat-context">
          <span className="source-type">Contexto da conversa</span>
          <h2>Dados usados</h2>
          <div><FileSpreadsheet size={19} /><span><small>Fonte ativa</small><strong>{fileName}</strong></span></div>
          <div><Package size={19} /><span><small>Produtos</small><strong>{formatNumber(productCount)} registros</strong></span></div>
          <div><Database size={19} /><span><small>Mecanismo</small><strong>{apiStatus === "online" ? "Consulta SQL" : "Análise local"}</strong></span></div>
          <p><Check size={16} /> A resposta usa apenas os dados conectados ao seu painel.</p>
        </aside>
      </section>
    </div>
  );
}

function App() {
  const [products, setProducts] = useState(initialProducts);
  const [regionData, setRegionData] = useState(() => groupProductsByRegion(initialProducts));
  const [regionTrends, setRegionTrends] = useState(regionalTrendsDemo);
  const [regionFilter, setRegionFilter] = useState("all");
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const [period, setPeriod] = useState("month");
  const [periodMenuOpen, setPeriodMenuOpen] = useState(false);
  const [historyAvailable, setHistoryAvailable] = useState(true);
  const [localDatedRows, setLocalDatedRows] = useState(null);
  const [monthlyData, setMonthlyData] = useState(monthlyDemo);
  const [monthlyForecast, setMonthlyForecast] = useState(() => calculateMonthlyForecast(monthlyDemo));
  const [monthlyInsight, setMonthlyInsight] = useState(() => calculateMonthlyInsight(monthlyDemo));
  const [monthlyGoalTarget, setMonthlyGoalTarget] = useState(readStoredMonthlyGoal);
  const monthlyGoal = useMemo(() => calculateMonthlyGoal(monthlyData, monthlyGoalTarget), [monthlyData, monthlyGoalTarget]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState(() => createAnswer("produto", initialProducts));
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [fileName, setFileName] = useState("vendas_2026.csv");
  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] = useState("success");
  const [apiStatus, setApiStatus] = useState("offline");
  const [apiInfo, setApiInfo] = useState(null);
  const [salesApiSynced, setSalesApiSynced] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [activeView, setActiveView] = useState("overview");
  const [pythonReport, setPythonReport] = useState(null);
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [messages, setMessages] = useState([{
    id: 1,
    role: "assistant",
    answer: {
      eyebrow: "Boas-vindas",
      title: "Olá! O que você quer descobrir?",
      body: "Posso comparar produtos, somar a receita e encontrar destaques nas vendas.",
      highlight: "Dados prontos para consulta",
    },
  }]);
  const inputRef = useRef(null);

  const periodLabel = period === "all"
    ? "Todos os dados"
    : periodOptions.find((option) => option.key === period)?.label || "Este mês";

  const availableRegions = useMemo(() => regionData.map((region) => region.name), [regionData]);
  const visibleProducts = useMemo(() => filterProductsByRegion(products, regionFilter), [products, regionFilter]);
  const visibleRegions = useMemo(
    () => regionFilter === "all" ? regionData : regionData.filter((region) => region.name === regionFilter),
    [regionData, regionFilter],
  );
  const visibleRegionTrends = useMemo(
    () => regionFilter === "all" ? regionTrends : regionTrends.filter((item) => item.region === regionFilter),
    [regionTrends, regionFilter],
  );
  const regionLabel = regionFilter === "all" ? "Todas as regiões" : regionFilter;
  const scopeLabel = regionFilter === "all" ? periodLabel : `${periodLabel} · ${regionFilter}`;

  const maxUnits = useMemo(() => Math.max(...visibleProducts.map((item) => item.units), 1), [visibleProducts]);
  const summary = useMemo(() => {
    const revenue = visibleProducts.reduce((sum, product) => sum + product.revenue, 0);
    const units = visibleProducts.reduce((sum, product) => sum + product.units, 0);
    return {
      revenue,
      units,
      products: visibleProducts.length,
      average: units ? revenue / units : 0,
    };
  }, [visibleProducts]);
  const dataQuality = useMemo(() => buildDataQuality(products, historyAvailable), [products, historyAvailable]);

  useEffect(() => {
    window.localStorage.setItem(monthlyGoalStorageKey, String(monthlyGoalTarget));
  }, [monthlyGoalTarget]);

  useEffect(() => {
    if (!apiUrl) return;
    fetch(`${apiUrl}/api/health`)
      .then(async (response) => {
        if (!response.ok) throw new Error("API indisponível");
        const health = await response.json();
        setApiInfo(health);
        setApiStatus("online");
        const productsResponse = await fetch(`${apiUrl}/api/sql/products?period=month`);
        if (!productsResponse.ok) return;
        let result = await productsResponse.json();
        if (result.history_available && !result.products.length) {
          const fallbackResponse = await fetch(`${apiUrl}/api/sql/products?period=all`);
          if (fallbackResponse.ok) result = await fallbackResponse.json();
        }
        const currentProducts = mapApiProducts(result.products);
        if (!currentProducts.length) return;
        setProducts(currentProducts);
        setRegionData(mapApiRegions(result.regions));
        setRegionTrends(mapApiRegionTrends(result.region_trends));
        setAnswer(createAnswer("produto", currentProducts));
        setFileName("SQLite — dados atuais");
        setHistoryAvailable(Boolean(result.history_available));
        setPeriod(result.period || (result.history_available ? "month" : "all"));
      })
      .catch(() => {
        setApiInfo(null);
        setApiStatus("offline");
      });
  }, []);

  useEffect(() => {
    if (activeView !== "reports" || apiStatus !== "online") {
      setPythonReport(null);
      return;
    }
    fetch(`${apiUrl}/api/reports/summary?period=${period}`)
      .then((response) => {
        if (!response.ok) throw new Error("Relatório Python indisponível");
        return response.json();
      })
      .then((result) => {
        setPythonReport(result);
        setRegionTrends(mapApiRegionTrends(result.region_trends));
      })
      .catch(() => setPythonReport(null));
  }, [activeView, apiStatus, period]);

  useEffect(() => {
    if (apiStatus !== "online") return;
    fetch(`${apiUrl}/api/reports/monthly?goal=${monthlyGoalTarget}`)
      .then((response) => {
        if (!response.ok) throw new Error("Histórico mensal indisponível");
        return response.json();
      })
      .then((result) => {
        setMonthlyData(result.months || []);
        setMonthlyForecast(result.forecast || null);
        setMonthlyInsight(result.insight || null);
      })
      .catch(() => {
        setMonthlyData([]);
        setMonthlyForecast(null);
        setMonthlyInsight(null);
      });
  }, [apiStatus, fileName, monthlyGoalTarget]);

  async function requestAnswer(nextQuestion) {
    const questionRegions = findRegionsInQuestion(nextQuestion, products);
    const wantsComparison = questionRegions.length >= 2 && ["compare", "comparar", "comparação", "versus"].some(
      (word) => nextQuestion.toLocaleLowerCase("pt-BR").includes(word),
    );
    const questionRegion = findRegionInQuestion(nextQuestion, products);
    const activeRegion = wantsComparison ? null : questionRegion || (regionFilter !== "all" ? regionFilter : null);
    const scopedProducts = wantsComparison
      ? products.filter((product) => questionRegions.includes(product.region))
      : filterProductsByRegion(products, activeRegion);
    const scopedRegions = wantsComparison
      ? regionData.filter((region) => questionRegions.includes(region.name))
      : activeRegion
        ? regionData.filter((region) => region.name === activeRegion)
        : regionData;
    const scopedTrends = wantsComparison
      ? regionTrends.filter((item) => questionRegions.includes(item.region))
      : activeRegion
        ? regionTrends.filter((item) => item.region === activeRegion)
        : regionTrends;
    try {
      if (apiStatus === "online") {
        const response = await fetch(`${apiUrl}/api/ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: nextQuestion, period, goal: monthlyGoalTarget, region: activeRegion }),
        });
        if (!response.ok) throw new Error("A consulta SQL falhou.");
        const result = await response.json();
        return result.answer;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      return createAnswer(nextQuestion, scopedProducts, monthlyData, monthlyGoalTarget, scopedRegions, scopedTrends);
    } catch {
      return createAnswer(nextQuestion, scopedProducts, monthlyData, monthlyGoalTarget, scopedRegions, scopedTrends);
    }
  }

  async function submitQuestion(event, example) {
    event?.preventDefault();
    const nextQuestion = example || question.trim();
    if (!nextQuestion) {
      inputRef.current?.focus();
      return;
    }
    setQuestion(nextQuestion);
    setLoading(true);
    setAnswer(await requestAnswer(nextQuestion));
    setLoading(false);
    setQuestion("");
  }

  async function submitChatQuestion(event, suggestion) {
    event?.preventDefault();
    const nextQuestion = suggestion || chatQuestion.trim();
    if (!nextQuestion || chatLoading) return;
    const questionMessage = { id: Date.now(), role: "user", text: nextQuestion };
    setMessages((current) => [...current, questionMessage]);
    setChatQuestion("");
    setChatLoading(true);
    const nextAnswer = await requestAnswer(nextQuestion);
    setMessages((current) => [...current, { id: Date.now() + 1, role: "assistant", answer: nextAnswer }]);
    setChatLoading(false);
  }

  async function handleFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (!file.name.toLowerCase().endsWith(".csv")) {
        throw new Error("Nesta versão, escolha um arquivo CSV.");
      }
      const parsedCsv = parseSalesCsv(await file.text());
      let dashboardProducts = parsedCsv.products;
      let dashboardRegions = parsedCsv.regions;
      let dashboardRegionTrends = calculateRegionTrends(parsedCsv.datedRows);
      let nextHistoryAvailable = apiStatus === "offline" && parsedCsv.historyAvailable;
      let nextPeriod = nextHistoryAvailable ? "month" : "all";
      if (nextHistoryAvailable) {
        const monthProducts = groupDatedProducts(parsedCsv.datedRows, "month");
        const monthRegions = groupDatedRegions(parsedCsv.datedRows, "month");
        dashboardProducts = monthProducts.length ? monthProducts : parsedCsv.products;
        dashboardRegions = monthRegions.length ? monthRegions : parsedCsv.regions;
        if (!monthProducts.length) nextPeriod = "all";
      }
      if (apiStatus === "online") {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch(`${apiUrl}/api/upload`, { method: "POST", body: formData });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "O Python não conseguiu gravar o CSV no banco SQL.");
        dashboardProducts = mapApiProducts(result.products);
        dashboardRegions = mapApiRegions(result.regions);
        dashboardRegionTrends = mapApiRegionTrends(result.region_trends);
        nextHistoryAvailable = Boolean(result.history_available);
        nextPeriod = result.period || (nextHistoryAvailable ? "month" : "all");
      }
      setProducts(dashboardProducts);
      setRegionData(dashboardRegions);
      setRegionTrends(dashboardRegionTrends);
      setRegionFilter("all");
      setFileName(file.name);
      setSalesApiSynced(false);
      setHistoryAvailable(nextHistoryAvailable);
      setPeriod(nextPeriod);
      setLocalDatedRows(apiStatus === "offline" && parsedCsv.historyAvailable ? parsedCsv.datedRows : null);
      if (apiStatus === "offline") {
        const months = parsedCsv.historyAvailable ? groupMonthlyRows(parsedCsv.datedRows) : [];
        setMonthlyData(months);
        setMonthlyForecast(calculateMonthlyForecast(months));
        setMonthlyInsight(calculateMonthlyInsight(months));
      }
      setAnswer(createAnswer("produto", dashboardProducts));
      setNoticeType("success");
      setNotice(`${file.name} foi conectado: ${formatNumber(dashboardProducts.length)} produtos encontrados${apiStatus === "online" ? " e gravados no SQL" : ""}${nextHistoryAvailable ? " com datas" : ""}.`);
    } catch (error) {
      setNoticeType("error");
      setNotice(error.message || "Não consegui ler esse arquivo.");
    }
    event.target.value = "";
    window.setTimeout(() => setNotice(""), 5000);
  }

  async function syncSalesApi() {
    setSyncing(true);
    setNotice("");
    try {
      let syncedProducts;
      let syncedRegions;
      let syncedRegionTrends;
      let sourceLabel;
      let nextHistoryAvailable = false;
      let nextPeriod = "all";

      if (apiStatus === "online") {
        const response = await fetch(`${apiUrl}/api/sources/sales/sync`, { method: "POST" });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "A API de vendas não respondeu.");
        syncedProducts = mapApiProducts(result.products);
        syncedRegions = mapApiRegions(result.regions);
        syncedRegionTrends = mapApiRegionTrends(result.region_trends);
        sourceLabel = result.source === "demo" ? "API Vendas — demonstração" : "API Vendas — externa";
        nextHistoryAvailable = Boolean(result.history_available);
        nextPeriod = result.period || (nextHistoryAvailable ? "month" : "all");
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 700));
        syncedProducts = apiDemoProducts;
        syncedRegions = groupProductsByRegion(apiDemoProducts);
        syncedRegionTrends = [];
        sourceLabel = "API Vendas — demonstração";
      }

      setProducts(syncedProducts);
      setRegionData(syncedRegions);
      setRegionTrends(syncedRegionTrends);
      setRegionFilter("all");
      setFileName(sourceLabel);
      setSalesApiSynced(true);
      setHistoryAvailable(nextHistoryAvailable);
      setPeriod(nextPeriod);
      setLocalDatedRows(null);
      if (apiStatus === "offline") {
        setMonthlyData([]);
        setMonthlyForecast(null);
        setMonthlyInsight(null);
      }
      setAnswer({
        ...createAnswer("produto", syncedProducts),
        eyebrow: "Sincronização da API concluída",
      });
      setNoticeType("success");
      setNotice(`${formatNumber(syncedProducts.length)} produtos recebidos da API e enviados para o painel${apiStatus === "online" ? " e para o SQLite" : ""}.`);
    } catch (error) {
      setNoticeType("error");
      setNotice(error.message || "Não consegui sincronizar a API de vendas.");
    } finally {
      setSyncing(false);
      window.setTimeout(() => setNotice(""), 5000);
    }
  }

  function navigateTo(view) {
    setActiveView(view);
    setMenuOpen(false);
    setPeriodMenuOpen(false);
    setRegionMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function selectPeriod(nextPeriod) {
    setPeriodMenuOpen(false);
    if (!historyAvailable) {
      setNoticeType("error");
      setNotice("A fonte atual não possui uma coluna de data. Por isso, não consigo separar os meses.");
      window.setTimeout(() => setNotice(""), 5000);
      return;
    }
    try {
      let nextProducts = periodDatasets[nextPeriod];
      let nextRegions = groupProductsByRegion(nextProducts);
      let nextRegionTrends = regionTrends;
      if (apiStatus === "online") {
        const response = await fetch(`${apiUrl}/api/sql/products?period=${nextPeriod}`);
        const result = await response.json();
        if (!response.ok) throw new Error("O Python não conseguiu consultar esse período.");
        nextProducts = mapApiProducts(result.products);
        nextRegions = mapApiRegions(result.regions);
        nextRegionTrends = mapApiRegionTrends(result.region_trends);
        if (!nextProducts.length) throw new Error("Não existem vendas nesse período.");
      } else if (localDatedRows) {
        nextProducts = groupDatedProducts(localDatedRows, nextPeriod);
        nextRegions = groupDatedRegions(localDatedRows, nextPeriod);
        nextRegionTrends = calculateRegionTrends(localDatedRows);
        if (!nextProducts.length) throw new Error("Não existem vendas nesse período.");
      }
      const nextLabel = periodOptions.find((option) => option.key === nextPeriod)?.label || "Período escolhido";
      setPeriod(nextPeriod);
      setProducts(nextProducts);
      setRegionData(nextRegions);
      setRegionTrends(nextRegionTrends);
      setAnswer(createAnswer("produto", nextProducts));
      setNoticeType("success");
      setNotice(`Painel atualizado para: ${nextLabel}.`);
      window.setTimeout(() => setNotice(""), 3500);
    } catch (error) {
      setNoticeType("error");
      setNotice(error.message || "Não consegui consultar esse período.");
      window.setTimeout(() => setNotice(""), 5000);
    }
  }

  function selectRegion(nextRegion) {
    const nextProducts = filterProductsByRegion(products, nextRegion);
    setRegionFilter(nextRegion);
    setRegionMenuOpen(false);
    setAnswer(createAnswer("produto", nextProducts, monthlyData, monthlyGoalTarget));
    setNoticeType("success");
    setNotice(`Filtro de região atualizado para: ${nextRegion === "all" ? "Todas as regiões" : nextRegion}.`);
    window.setTimeout(() => setNotice(""), 3500);
  }

  function downloadReport() {
    const csv = buildSalesReportCsv({
      fileName,
      periodLabel: scopeLabel,
      summary,
      products: visibleProducts,
      regions: visibleRegions,
      regionTrends: visibleRegionTrends,
      monthlyForecast,
      monthlyInsight,
      monthlyGoal,
    });
    const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `relatorio-datascope-${period}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setNoticeType("success");
    setNotice("Relatório completo preparado: resumo, produtos, regiões e meta.");
    window.setTimeout(() => setNotice(""), 4000);
  }

  return (
    <div className="app-shell">
      <Sidebar
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        fileName={fileName}
        apiStatus={apiStatus}
        salesApiSynced={salesApiSynced}
        activeView={activeView}
        onNavigate={navigateTo}
      />
      {menuOpen && <button className="backdrop" onClick={() => setMenuOpen(false)} aria-label="Fechar menu" />}

      <main className="main-content">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMenuOpen(true)} aria-label="Abrir menu"><Menu size={22} /></button>
          <div className="breadcrumb"><span>DataScope</span><b>/</b><strong>{activeView === "sources" ? "Fontes de dados" : activeView === "reports" ? "Relatórios" : activeView === "ask" ? "Perguntar aos dados" : "Visão geral"}</strong></div>
          <div className="top-actions">
            <div className="period-control">
              <button
                className="period-button"
                onClick={() => {
                  setPeriodMenuOpen((open) => !open);
                  setRegionMenuOpen(false);
                }}
                aria-expanded={periodMenuOpen}
                aria-haspopup="menu"
                aria-label={`Filtrar por período: ${periodLabel}`}
              >
                <Clock3 size={16} /> <span>{periodLabel}</span> <ChevronDown className="period-chevron" size={15} />
              </button>
              {periodMenuOpen && (
                <div className="period-menu" role="menu" aria-label="Escolher período">
                  <strong>Período dos dados</strong>
                  {periodOptions.map((option) => (
                    <button
                      key={option.key}
                      className={period === option.key ? "active" : ""}
                      onClick={() => selectPeriod(option.key)}
                      role="menuitem"
                      aria-disabled={!historyAvailable}
                    >
                      <span>{option.label}</span>
                      {period === option.key && <Check size={16} />}
                    </button>
                  ))}
                  <small>{historyAvailable ? (apiStatus === "online" ? "Datas consultadas no SQLite" : "Histórico de demonstração") : "A fonte atual não possui datas"}</small>
                </div>
              )}
            </div>
            <div className="region-control">
              <button
                className="region-button"
                onClick={() => {
                  setRegionMenuOpen((open) => !open);
                  setPeriodMenuOpen(false);
                }}
                aria-expanded={regionMenuOpen}
                aria-haspopup="menu"
                aria-label={`Filtrar por região: ${regionLabel}`}
              >
                <Users size={16} /> <span>{regionLabel}</span> <ChevronDown className="region-chevron" size={15} />
              </button>
              {regionMenuOpen && (
                <div className="period-menu region-menu" role="menu" aria-label="Escolher região">
                  <strong>Região dos dados</strong>
                  {["all", ...availableRegions].map((region) => (
                    <button
                      key={region}
                      className={regionFilter === region ? "active" : ""}
                      onClick={() => selectRegion(region)}
                      role="menuitem"
                    >
                      <span>{region === "all" ? "Todas as regiões" : region}</span>
                      {regionFilter === region && <Check size={16} />}
                    </button>
                  ))}
                  <small>O filtro atualiza indicadores, gráficos, relatórios e perguntas.</small>
                </div>
              )}
            </div>
            <button className="sync-button" onClick={syncSalesApi} disabled={syncing}>
              <Plug size={17} /> {syncing ? "Sincronizando..." : "Sincronizar API"}
            </button>
            <label className="upload-button">
              <Upload size={17} /> Conectar arquivo
              <input type="file" accept=".csv,text/csv" onChange={handleFile} />
            </label>
          </div>
        </header>

        {activeView === "sources" ? (
          <div className="page-wrap sources-wrap">
            <SourcesView
              fileName={fileName}
              apiStatus={apiStatus}
              apiInfo={apiInfo}
              salesApiSynced={salesApiSynced}
              productCount={products.length}
              quality={dataQuality}
              syncing={syncing}
              onFile={handleFile}
              onSync={syncSalesApi}
              onBack={() => navigateTo("overview")}
            />
          </div>
        ) : activeView === "reports" ? (
          <div className="page-wrap reports-wrap">
            <ReportsView
              products={visibleProducts}
              regions={visibleRegions}
              regionTrends={visibleRegionTrends}
              summary={summary}
              monthlyData={monthlyData}
              monthlyForecast={monthlyForecast}
              monthlyInsight={monthlyInsight}
              monthlyGoal={monthlyGoal}
              onGoalChange={setMonthlyGoalTarget}
              fileName={fileName}
              periodLabel={scopeLabel}
              pythonReport={pythonReport}
              onDownload={downloadReport}
              onBack={() => navigateTo("overview")}
            />
          </div>
        ) : activeView === "ask" ? (
          <div className="page-wrap chat-wrap">
            <AskView
              messages={messages}
              question={chatQuestion}
              setQuestion={setChatQuestion}
              onSubmit={submitChatQuestion}
              loading={chatLoading}
              apiStatus={apiStatus}
              fileName={fileName}
              productCount={summary.products}
            />
          </div>
        ) : (
        <div className="page-wrap">
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow"><Sparkles size={15} /> Copiloto de dados</span>
              <h1>O que seus dados querem <br />contar <em>hoje?</em></h1>
              <p>Faça uma pergunta em português. O DataScope analisa, compara e transforma seus números em respostas claras.</p>
            </div>
            <div className="hero-orbit" aria-hidden="true">
              <span className="orbit orbit-one" />
              <span className="orbit orbit-two" />
              <span className="ai-core"><Bot size={34} /></span>
              <span className="float-chip chip-one"><Database size={15} /> SQL</span>
              <span className="float-chip chip-two"><FileSpreadsheet size={15} /> Planilhas</span>
              <span className="float-chip chip-three"><Zap size={15} /> API</span>
            </div>
          </section>

          <section className="ask-card">
            <form className="ask-form" onSubmit={submitQuestion}>
              <Search size={21} />
              <input
                ref={inputRef}
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Pergunte algo como: qual produto vendeu mais este mês?"
                aria-label="Pergunte aos seus dados"
              />
              <button type="submit" aria-label="Enviar pergunta"><Send size={19} /></button>
            </form>
            <div className="suggestions">
              <span>Experimente:</span>
              {queryExamples.map((example) => (
                <button key={example} onClick={(event) => submitQuestion(event, example)}>{example}</button>
              ))}
              <a href="/modelo-vendas.csv" download>Baixar modelo CSV</a>
            </div>
          </section>

          <section className="metrics-grid" aria-label={`Indicadores: ${scopeLabel}`}>
            <MetricCard icon={CircleDollarSign} label="Receita total" value={formatMoney(summary.revenue)} change={scopeLabel.toLocaleLowerCase("pt-BR")} tone="violet" />
            <MetricCard icon={ShoppingBag} label="Unidades vendidas" value={formatNumber(summary.units)} change={scopeLabel.toLocaleLowerCase("pt-BR")} tone="blue" />
            <MetricCard icon={Users} label="Produtos" value={formatNumber(summary.products)} change="no arquivo" tone="green" />
            <MetricCard icon={Package} label="Receita por unidade" value={formatMoney(summary.average)} change="média" tone="orange" />
          </section>

          <section className="dashboard-grid">
            <article className="panel chart-panel">
              <div className="panel-head">
                <div><span className="panel-kicker">Desempenho</span><h2>Produtos mais vendidos</h2></div>
                <button onClick={() => navigateTo("reports")}>Ver relatório <ArrowUpRight size={16} /></button>
              </div>
              <div className="chart-area">
                {visibleProducts.map((product) => (
                  <div className="bar-row" key={product.name}>
                    <div className="bar-label"><strong>{product.name}</strong><span>{product.category}</span></div>
                    <div className="bar-track">
                      <span className="bar-fill" style={{ width: `${(product.units / maxUnits) * 100}%`, background: product.color }} />
                    </div>
                    <strong className="bar-value">{product.units}</strong>
                  </div>
                ))}
              </div>
              <div className="chart-note"><span><i /> Unidades vendidas</span><small>{regionLabel} · {fileName}</small></div>
            </article>

            <article className="panel insight-panel">
              <div className="insight-head">
                <span className="insight-icon"><Sparkles size={20} /></span>
                <div><span>Resposta do copiloto</span><small>Analisado em 0,8 segundo</small></div>
                <span className="verified"><Check size={13} /> Verificado</span>
              </div>
              {loading ? (
                <div className="answer-loading"><span /><span /><span /><p>Analisando seus dados...</p></div>
              ) : (
                <div className="answer-content">
                  <span className="answer-eyebrow">{answer.eyebrow}</span>
                  <h2>{answer.title}</h2>
                  <p>{answer.body}</p>
                  <div className="answer-highlight">
                    <span><TrendingUp size={18} /></span>
                    <div><small>Principal descoberta</small><strong>{answer.highlight}</strong></div>
                  </div>
                </div>
              )}
              <div className="insight-foot"><span>Com base em {formatNumber(summary.products)} produto{summary.products === 1 ? "" : "s"}</span><button>Como chegamos nisso?</button></div>
            </article>
          </section>

          <footer className="data-footer">
            <span><i /> Dados sincronizados agora</span>
            <span>Fonte ativa: <strong>{fileName}</strong></span>
          </footer>
        </div>
        )}

        {notice && <div className={`toast ${noticeType === "error" ? "error" : ""}`}>
          {noticeType === "error" ? <X size={18} /> : <Check size={18} />}
          <span>{notice}</span>
        </div>}
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
