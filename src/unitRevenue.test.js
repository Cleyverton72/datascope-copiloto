import test from "node:test";
import assert from "node:assert/strict";
import { buildUnitRevenueRanking } from "./unitRevenue.js";

test("organiza os produtos pela maior receita por unidade", () => {
  const ranking = buildUnitRevenueRanking([
    { name: "Fone", units: 10, revenue: 3000 },
    { name: "Mouse", units: 20, revenue: 2000 },
  ]);

  assert.equal(ranking[0].name, "Fone");
  assert.equal(ranking[0].revenuePerUnit, 300);
});

test("ignora produtos sem unidades para evitar divisão por zero", () => {
  const ranking = buildUnitRevenueRanking([{ name: "Cabo", units: 0, revenue: 100 }]);
  assert.deepEqual(ranking, []);
});
