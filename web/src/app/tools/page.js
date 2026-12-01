import { getT } from "@/lib/i18n-server";
import { getData } from "@/lib/data";
import { todayInSriLanka } from "@/lib/date";
import { bestCurrentShopRates, latestDealerRates } from "@/lib/summary";
import BusinessTools from "@/components/BusinessTools";

export const dynamic = "force-dynamic";
export const metadata = { title: "Business tools | AurumWatch LK" };

export default async function ToolsPage() {
  const { t } = await getT();
  const market = getData("market_reference") || {};
  const rates = latestDealerRates((getData("dealer_quotes") || {}).rows);
  const today = todayInSriLanka();
  const best = bestCurrentShopRates(rates, today);
  // 24K per gram: the cheapest current shop 24K rate, else the world benchmark.
  const pureGramPrice = best[24] ? best[24] / 8 : market.lkr_per_gram_24k || null;

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">{t("toolsPage.kicker")}</p>
        <h1>{t("toolsPage.title")}</h1>
        <p>{t("toolsPage.sub")}</p>
      </header>
      <BusinessTools pureGramPrice={pureGramPrice} dealerRates={best} today={today} />
    </div>
  );
}
