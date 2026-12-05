import assert from "node:assert/strict";
import test from "node:test";
import { buildDataQuality } from "./quality.js";

test("aprova uma fonte completa", () => {
  const quality = buildDataQuality([{ name: "Fone", region: "Sul", revenue: 1000 }], true);

  assert.equal(quality.score, 100);
  assert.equal(quality.status, "great");
  assert.ok(quality.checks.every((check) => check.ok));
});

test("reduz a nota quando faltam receita, região e datas", () => {
  const quality = buildDataQuality([{ name: "Fone", region: "Não informada", revenue: 0 }], false);

  assert.equal(quality.score, 25);
  assert.equal(quality.status, "critical");
  assert.equal(quality.checks.filter((check) => !check.ok).length, 3);
});
