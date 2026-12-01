import { getData } from "@/lib/data";
import { todayInSriLanka } from "@/lib/date";
import { bestCurrentShopRates, latestDealerRates } from "@/lib/summary";
import BusinessTools from "@/components/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata = { title: "Business tools | AurumWatch LK" };

export default function ToolsPage() {
  const market = getData("market_reference") || {};
  const rates = latestDealerRates((getData("dealer_quotes") || {}).rows);
  const best = bestCurrentShopRates(rates, todayInSriLanka());
  // 24K per gram: the cheapest current shop 24K rate, else the world benchmark.
  const pureGramPrice = best[24] ? best[24] / 8 : market.lkr_per_gram_24k || null;

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">For jewellery businesses</p>
        <h1>Business tools</h1>
        <p>Price a piece, value old gold, convert weights and plan purchases with today&rsquo;s rates. Everything runs in your browser; nothing you type is stored.</p>
      </header>
      <BusinessTools pureGramPrice={pureGramPrice} dealerRates={best} />
    </div>
  );
}
