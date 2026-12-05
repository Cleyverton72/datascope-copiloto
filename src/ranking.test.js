import test from "node:test";
import assert from "node:assert/strict";
import { buildProductRanking } from "./ranking.js";

test("organiza os três produtos com maior receita", () => {
  const ranking = buildProductRanking([
    { name: "Mouse", revenue: 50 },
    { name: "Fone", revenue: 300 },
    { name: "Teclado", revenue: 200 },
    { name: "Cabo", revenue: 20 },
  ]);

  assert.deepEqual(ranking.map((item) => item.name), ["Fone", "Teclado", "Mouse"]);
  assert.deepEqual(ranking.map((item) => item.position), [1, 2, 3]);
});

test("não muda a ordem da lista original", () => {
  const products = [{ name: "A", revenue: 10 }, { name: "B", revenue: 20 }];
  buildProductRanking(products);
  assert.deepEqual(products.map((item) => item.name), ["A", "B"]);
});
