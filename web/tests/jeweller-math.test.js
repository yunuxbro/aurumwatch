import assert from "node:assert/strict";
import test from "node:test";
import { pawnEstimate, piecePrice, rateCardText } from "../src/lib/jeweller-math.js";

test("pawn estimate: advance, interest and safety price", () => {
  const result = pawnEstimate({ weight: 24, karat: 22, gramPrice24: 40000, ltv: 75, annualRate: 18, months: 6 });
  assert.equal(result.pure, 22);
  assert.equal(result.value, 880000);
  assert.equal(result.advance, 660000);
  assert.equal(Math.round(result.interest), 59400);
  assert.equal(Math.round(result.redeem), 719400);
  assert.equal(Math.round(result.safetyPrice), 32700);
  assert.ok(Math.abs(result.cushion - 0.1825) < 1e-9);
});

test("pawn estimate copes with empty input", () => {
  const result = pawnEstimate({ weight: "", karat: "22", gramPrice24: "", ltv: "75", annualRate: "18", months: "0" });
  assert.equal(result.advance, 0);
  assert.equal(result.safetyPrice, 0);
  assert.equal(result.monthly, 0);
});

test("piece price adds wastage, making, margin and tax", () => {
  const result = piecePrice({ weight: 8, karat: 24, gramPrice24: 10000, wastage: 10, making: 1000, makingMode: "gram", stones: 2000, margin: 10, tax: 0 });
  assert.equal(result.metal, 80000);
  assert.equal(result.wastage, 8000);
  assert.equal(result.making, 8000);
  assert.equal(result.cost, 98000);
  assert.equal(result.total, 107800);
});

test("rate card lists available karats and the shop details", () => {
  const text = rateCardText({
    rates: { 24: 340000, 22: 316000 },
    date: "2026-12-01",
    business: { name: "Lanka Gold", phone: "077 123 4567" },
    labels: { title: "Today's gold rates", sov: "sovereign", footer: "via AurumWatch LK" },
  });
  assert.match(text, /\*Lanka Gold\*/);
  assert.match(text, /24K: Rs 340,000 \/ sovereign · Rs 42,500 \/ g/);
  assert.match(text, /22K: Rs 316,000/);
  assert.doesNotMatch(text, /18K/);
  assert.match(text, /077 123 4567/);
});
