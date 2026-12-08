import test from "node:test";
import assert from "node:assert/strict";
import { buildProductAttention } from "./attention.js";

test("encontra o produto mais abaixo da média de receita", () => {
  const result = buildProductAttention([
    { name: "Fone", revenue: 300 },
    { name: "Mouse", revenue: 100 },
    { name: "Teclado", revenue: 200 },
  ]);

  assert.equal(result.product.name, "Mouse");
  assert.equal(result.averageRevenue, 200);
  assert.equal(result.gap, 100);
  assert.equal(result.gapPercent, 50);
});

test("devolve vazio quando não existem produtos", () => {
  assert.equal(buildProductAttention([]), null);
});
