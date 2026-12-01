/** Subscription plans and which features each one unlocks. Shared by server and browser. */

export const TIERS = ["free", "pro", "business"];
export const TRIAL_DAYS = 14;

export const PLANS = [
  { id: "free", priceLkr: 0, highlight: false },
  { id: "pro", priceLkr: 1990, yearlyLkr: 19900, highlight: true },
  { id: "business", priceLkr: 4990, yearlyLkr: 49900, highlight: false },
];

/** Feature → lowest plan that includes it. Anything not listed is free. */
export const FEATURES = {
  studio: "pro",
  pawn: "pro",
  quotes: "pro",
  embed: "business",
};

/** Rows of the comparison table: [i18n key, free, pro, business]. */
export const COMPARISON = [
  ["plans.f.prices", true, true, true],
  ["plans.f.shops", true, true, true],
  ["plans.f.calculators", true, true, true],
  ["plans.f.rateCard", true, true, true],
  ["plans.f.alerts", true, true, true],
  ["plans.f.studio", false, true, true],
  ["plans.f.quotes", false, true, true],
  ["plans.f.pawn", false, true, true],
  ["plans.f.embed", false, false, true],
  ["plans.f.support", false, false, true],
];

const rank = (tier) => Math.max(TIERS.indexOf(tier), 0);

/** The plan a user actually has right now: paid or trial periods expire by date. */
export function effectiveTier(plan, now = Date.now()) {
  if (!plan || !TIERS.includes(plan.tier) || plan.tier === "free") return "free";
  const until = Date.parse(plan.expires_at || "");
  if (!Number.isFinite(until) || until <= now) return "free";
  return plan.tier;
}

export function hasFeature(tier, feature) {
  const needed = FEATURES[feature];
  return !needed || rank(tier) >= rank(needed);
}

export function requiredTier(feature) {
  return FEATURES[feature] || "free";
}

/** Public view of a stored plan record. */
export function planSummary(plan, now = Date.now()) {
  const tier = effectiveTier(plan, now);
  return {
    tier,
    status: tier === "free" ? (plan?.tier && plan.tier !== "free" ? "expired" : "free") : plan.status || "active",
    expires_at: tier === "free" ? null : plan.expires_at,
    trial_used: Boolean(plan?.trial_used),
  };
}

export function startTrial(plan, now = Date.now()) {
  if (effectiveTier(plan, now) !== "free") throw Object.assign(new Error("This account already has an active plan."), { status: 409 });
  if (plan?.trial_used) throw Object.assign(new Error("The free trial has already been used on this account."), { status: 409 });
  return {
    tier: "pro",
    status: "trial",
    trial_used: true,
    started_at: new Date(now).toISOString(),
    expires_at: new Date(now + TRIAL_DAYS * 864e5).toISOString(),
  };
}
