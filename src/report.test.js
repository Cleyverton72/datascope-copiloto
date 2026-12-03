import assert from "node:assert/strict";
import test from "node:test";
import { buildSalesReportCsv } from "./report.js";

test("gera um relatório completo com produtos, regiões e meta", () => {
  const csv = buildSalesReportCsv({
    fileName: "vendas.csv",
    periodLabel: "Este mês",
    summary: { revenue: 300, units: 3, products: 2 },
    products: [
      { name: "Fone", category: "Áudio", region: "Sudeste", units: 2, revenue: 200 },
      { name: "Mouse", category: "Acessórios", region: "Sul", units: 1, revenue: 100 },
    ],
    regions: [
      { name: "Sudeste", units: 2, revenue: 200 },
      { name: "Sul", units: 1, revenue: 100 },
    ],
    regionTrends: [{ region: "Sudeste", change_percent: 12 }],
    monthlyForecast: { revenue: 330 },
    monthlyInsight: { message: "Receita em alta" },
    monthlyGoal: { target: 500, progress_percent: 60 },
  });

  assert.match(csv, /PRODUTOS/);
  assert.match(csv, /REGIÕES/);
  assert.match(csv, /COMPARAÇÃO REGIONAL/);
  assert.match(csv, /INTELIGÊNCIA MENSAL/);
  assert.match(csv, /"Fone","Áudio","Sudeste","2","200","67"/);
  assert.match(csv, /"Sudeste","Sul","100","100"/);
});

test("protege aspas dentro de uma célula do CSV", () => {
  const csv = buildSalesReportCsv({
    fileName: 'vendas "dezembro".csv',
    periodLabel: "Este mês",
    summary: { revenue: 10, units: 1, products: 1 },
    products: [{ name: 'Fone "Pro"', category: "Áudio", region: "Sul", units: 1, revenue: 10 }],
    regions: [{ name: "Sul", units: 1, revenue: 10 }],
  });

  assert.match(csv, /"Fone ""Pro"""/);
  assert.match(csv, /"vendas ""dezembro""\.csv"/);
});
