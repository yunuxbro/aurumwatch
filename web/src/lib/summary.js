import { getData } from "@/lib/data";

const KARATS = [24, 22, 18];

function per8g(row) {
  const price = Number(row.price_lkr);
  if (!Number.isFinite(price) || price <= 0) return null;
  if (row.unit === "pawn_8g") return price;
  if (row.unit === "gram") return price * 8;
  return null;
}

/** Latest normalized rate per shop, karat and side (buying / selling / listed). */
export function latestDealerRates(rows = []) {
  const latest = new Map();
  rows.forEach((row) => {
    const karat = Number(row.karat);
    const price = per8g(row);
    if (!KARATS.includes(karat) || price == null || !row.rate_date) return;
    const key = `${row.institution}|${karat}|${row.side}`;
    const current = latest.get(key);
    if (!current || row.rate_date > current.rate_date || (row.rate_date === current.rate_date && row.unit === "pawn_8g")) {
      latest.set(key, {
        shop: row.institution,
        shop_type: row.institution_type || null,
        karat,
        side: row.side,
        price_lkr_per_8g: Math.round(price),
        price_lkr_per_gram: Math.round(price / 8),
        rate_date: row.rate_date,
        source_url: row.source_url || null,
      });
    }
  });
  return [...latest.values()].sort((a, b) => a.shop.localeCompare(b.shop) || b.karat - a.karat || a.side.localeCompare(b.side));
}

function riskSummary(risk) {
  if (!risk || risk.status !== "ok" || !risk.range_8g) return null;
  return {
    horizon_days: risk.horizon_days,
    start_price_lkr_per_8g: risk.start_price_8g,
    start_source: risk.start_source,
    percentiles_lkr_per_8g: risk.range_8g,
    prob_fall_5pct: risk.prob_fall_5pct,
    prob_fall_10pct: risk.prob_fall_10pct,
  };
}

function forecastSummary(forecast) {
  if (!forecast || forecast.status !== "available") return { status: forecast?.status || "unavailable" };
  return {
    status: "available",
    as_of: forecast.market_as_of_date,
    horizon_market_days: forecast.horizon_market_observations,
    selected_model: forecast.model,
    selected_is_baseline: forecast.champion_is_baseline,
    base_lkr_per_8g: forecast.latest_benchmark_lkr_per_8g,
    forecast_lkr_per_8g: forecast.forecast_lkr_per_8g,
    change_percent: forecast.forecast_change_percent,
    range_80: forecast.prediction_interval,
    models: (forecast.models || []).map((model) => ({
      model: model.model,
      label: model.label,
      forecast_lkr_per_8g: model.forecast_lkr_per_8g,
      change_percent: model.forecast_change_percent,
      holdout_mae_bps: model.holdout?.mae_bps,
      beats_no_change: model.beats_no_change_holdout,
    })),
  };
}

/** One compact payload for the mobile app and third-party clients. */
export function buildSummary({ historyDays = 365 } = {}) {
  const market = getData("market_reference") || {};
  const dealers = getData("dealer_quotes") || {};
  const risk = getData("risk") || {};
  const forecast = getData("ml_forecast") || {};
  const candles = getData("candles") || {};
  const refresh = getData("refresh") || {};
  const pettah = (getData("history") || []).at(-1) || null;
  const rows = (candles.rows || []).slice(-historyDays);

  return {
    api_version: 1,
    updated_at: refresh.finished_at || null,
    refresh_status: refresh.status || "unknown",
    benchmark: {
      basis: "World gold (USD/oz) × USD/LKR; excludes dealer premiums, making charges and taxes",
      gold_usd_per_oz: market.gold_usd_per_oz ?? null,
      gold_date: market.gold_date ?? null,
      gold_source: market.gold_source ?? null,
      usd_lkr: market.usd_lkr ?? null,
      fx_date: market.fx_date ?? null,
      fx_source: market.fx_source ?? null,
      lkr_per_8g: { 24: market.lkr_per_8g_24k ?? null, 22: market.lkr_per_8g_22k ?? null, 18: market.lkr_per_8g_18k ?? null },
      lkr_per_gram: { 24: market.lkr_per_gram_24k ?? null, 22: market.lkr_per_gram_22k ?? null, 18: market.lkr_per_gram_18k ?? null },
    },
    dealer_guide_22k: market.dealer_reference || null,
    dealer_rates: latestDealerRates(dealers.rows),
    pettah_latest: pettah ? { date: pettah.date, lkr_per_8g_22k: pettah.local } : null,
    risk: { h7: riskSummary(risk.h7), h14: riskSummary(risk.h14) },
    forecast: forecastSummary(forecast),
    history_22k: rows.map((row) => ({ date: row.date, close: Math.round(row.close_22k ?? row.close) })),
    disclaimer: "Model estimates and dated observations only. Not financial advice.",
  };
}

/** Lowest current (≤ maxAgeDays) shop selling/listed rate per karat, LKR per 8 g. */
export function bestCurrentShopRates(rates, today, maxAgeDays = 7) {
  const best = {};
  rates.forEach((rate) => {
    if (rate.shop_type === "benchmark_source" || !["selling", "listed"].includes(rate.side)) return;
    const age = (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${rate.rate_date}T00:00:00Z`)) / 864e5;
    if (!(age >= 0 && age <= maxAgeDays)) return;
    if (best[rate.karat] == null || rate.price_lkr_per_8g < best[rate.karat]) best[rate.karat] = rate.price_lkr_per_8g;
  });
  return best;
}
