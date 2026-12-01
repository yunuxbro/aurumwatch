import assert from "node:assert/strict";
import test from "node:test";
import { effectiveTier, hasFeature, planSummary, startTrial } from "../src/lib/plans.js";

const NOW = Date.parse("2026-12-01T00:00:00Z");

test("free users only get free features", () => {
  assert.equal(effectiveTier(null, NOW), "free");
  assert.equal(hasFeature("free", "studio"), false);
  assert.equal(hasFeature("free", "prices"), true);
});

test("pro unlocks studio but not the business embed", () => {
  assert.equal(hasFeature("pro", "studio"), true);
  assert.equal(hasFeature("pro", "embed"), false);
  assert.equal(hasFeature("business", "embed"), true);
});

test("plans expire on their end date", () => {
  assert.equal(effectiveTier({ tier: "pro", expires_at: "2026-12-02T00:00:00Z" }, NOW), "pro");
  assert.equal(effectiveTier({ tier: "pro", expires_at: "2026-11-30T00:00:00Z" }, NOW), "free");
  assert.equal(planSummary({ tier: "pro", expires_at: "2026-11-30T00:00:00Z", trial_used: true }, NOW).status, "expired");
});

test("the free trial runs 14 days and only once", () => {
  const trial = startTrial(null, NOW);
  assert.equal(trial.tier, "pro");
  assert.equal(trial.expires_at, "2026-12-15T00:00:00.000Z");
  assert.throws(() => startTrial({ tier: "free", trial_used: true }, NOW), /already been used/);
  assert.throws(() => startTrial(trial, NOW), /already has an active plan/);
});
