import { getData } from "@/lib/data";
import { todayInSriLanka } from "@/lib/date";
import { bestCurrentShopRates, latestDealerRates } from "@/lib/summary";

export const dynamic = "force-dynamic";

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
const money = (value) => `Rs ${Math.round(value).toLocaleString("en-US")}`;

/** Embeddable rate widget: a tiny standalone HTML page jewellers can put in an iframe. */
export function GET(request) {
  const { searchParams } = new URL(request.url);
  const light = searchParams.get("theme") === "light";
  const today = todayInSriLanka();
  const market = getData("market_reference") || {};
  const best = bestCurrentShopRates(latestDealerRates((getData("dealer_quotes") || {}).rows), today);
  const fallback = { 24: market.lkr_per_8g_24k, 22: market.lkr_per_8g_22k, 18: market.lkr_per_8g_18k };
  const usingShops = Object.keys(best).length > 0;
  const rates = usingShops ? best : fallback;

  const rows = [24, 22, 18]
    .filter((karat) => rates[karat])
    .map((karat) => `<div class="row"><span class="k">${karat}K</span><b>${escape(money(rates[karat]))}</b><small>${escape(money(rates[karat] / 8))}/g</small></div>`)
    .join("");

  const colors = light
    ? { bg: "#fffaf0", text: "#2b2112", muted: "#7a6a4d", line: "rgba(160,120,40,.25)", chip: "rgba(214,160,50,.14)" }
    : { bg: "#12100c", text: "#f6ecd6", muted: "#a8987a", line: "rgba(228,185,91,.22)", chip: "rgba(228,185,91,.12)" };

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Gold rates · AurumWatch LK</title>
<style>
*{box-sizing:border-box;margin:0}
body{font:14px/1.35 system-ui,-apple-system,"Segoe UI",sans-serif;background:${colors.bg};color:${colors.text};padding:14px 16px;border:1px solid ${colors.line};border-radius:16px;min-height:100vh}
h1{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#d6a032;display:flex;justify-content:space-between;align-items:baseline}
h1 span{font-size:11px;letter-spacing:0;text-transform:none;color:${colors.muted}}
.row{display:grid;grid-template-columns:44px 1fr auto;align-items:center;gap:8px;padding:9px 0;border-bottom:1px dashed ${colors.line}}
.k{font-weight:700;text-align:center;border-radius:8px;padding:2px 0;background:${colors.chip};color:#d6a032}
b{font-size:17px;font-variant-numeric:tabular-nums}
small{color:${colors.muted};font-variant-numeric:tabular-nums}
p{margin-top:8px;font-size:11px;color:${colors.muted}}
a{color:#d6a032;text-decoration:none}
</style></head><body>
<h1>Gold today <span>${escape(today)} · per 8 g</span></h1>
${rows || `<p>Rates are being refreshed.</p>`}
<p>${usingShops ? "Lowest current Sri Lankan shop rate" : "World price in rupees, before dealer premium"} · <a href="https://aurumwatchlk.vercel.app" target="_blank" rel="noopener">AurumWatch LK</a></p>
</body></html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors *",
    },
  });
}
