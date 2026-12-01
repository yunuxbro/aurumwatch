import { getT } from "@/lib/i18n-server";
import { lkr } from "@/lib/format";

function change(latest, previous) {
  if (!Number.isFinite(latest) || !Number.isFinite(previous) || previous <= 0) return null;
  return (latest - previous) / previous;
}

function Delta({ value }) {
  if (value == null) return null;
  const up = value >= 0;
  return (
    <span className={up ? "ticker-up" : "ticker-down"}>
      {up ? "▲" : "▼"} {Math.abs(value * 100).toFixed(2)}%
    </span>
  );
}

/** Continuously scrolling strip of the latest benchmark prices (server-rendered, CSS-animated). */
export default async function PriceTicker({ market = {}, candles = {}, dealerPrice = null }) {
  const { t } = await getT();
  const rows = candles.rows || [];
  const [previous, latest] = rows.slice(-2);
  const items = [
    { label: "24K · 8 g", value: lkr(market.lkr_per_8g_24k), delta: change(latest?.close_24k, previous?.close_24k) },
    { label: "22K · 8 g", value: lkr(market.lkr_per_8g_22k), delta: change(latest?.close_22k ?? latest?.close, previous?.close_22k ?? previous?.close) },
    { label: "18K · 8 g", value: lkr(market.lkr_per_8g_18k), delta: null },
    { label: t("ticker.gold"), value: Number.isFinite(market.gold_usd_per_oz) ? `US$ ${market.gold_usd_per_oz.toLocaleString("en-US", { maximumFractionDigits: 1 })}` : null, delta: null },
    { label: "USD / LKR", value: Number.isFinite(market.usd_lkr) ? market.usd_lkr.toFixed(2) : null, delta: null },
    { label: t("ticker.dealer"), value: dealerPrice ? lkr(dealerPrice) : null, delta: null },
  ].filter((item) => item.value);

  if (items.length === 0) return null;
  // The list is rendered twice so the CSS loop (-50% translate) is seamless.
  const loop = [...items, ...items];
  return (
    <div className="ticker" role="marquee" aria-label={`Latest benchmark prices as of ${market.gold_date || "the latest refresh"}`}>
      <div className="ticker-track">
        {loop.map((item, index) => (
          <span className="ticker-item" key={`${item.label}-${index}`} aria-hidden={index >= items.length}>
            <span className="ticker-dot" />
            {item.label} <b>{item.value}</b> <Delta value={item.delta} />
          </span>
        ))}
      </div>
    </div>
  );
}
