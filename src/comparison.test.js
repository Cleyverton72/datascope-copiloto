import test from "node:test";
import assert from "node:assert/strict";
import { buildProductComparison } from "./comparison.js";

const products = [
  { name: "Fone Wave Pro", units: 412, revenue: 134960 },
  { name: "Smartwatch Pulse", units: 356, revenue: 106800 },
  { name: "Mouse Move", units: 221, revenue: 48620 },
];

test("compara os dois produtos escritos na pergunta", () => {
  const result = buildProductComparison(products, "Compare Fone Wave Pro e Smartwatch Pulse");

  assert.equal(result.leader.name, "Fone Wave Pro");
  assert.equal(result.other.name, "Smartwatch Pulse");
  assert.equal(result.difference, 28160);
  assert.equal(result.differencePercent, 26);
});

test("não compara quando a pergunta informa apenas um produto", () => {
  assert.equal(buildProductComparison(products, "Fale sobre Mouse Move"), null);
});
