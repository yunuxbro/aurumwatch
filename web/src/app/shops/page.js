import { getT } from "@/lib/i18n-server";
import { getData } from "@/lib/data";
import { lkr } from "@/lib/format";
import { daysSinceDate, todayInSriLanka } from "@/lib/date";
import { latestDealerRates } from "@/lib/summary";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gold shops | AurumWatch LK" };

const TYPE_LABEL = { gold_dealer: "shops.dealer", jeweller: "shops.jeweller", benchmark_source: "shops.official" };
const SUBMIT_URL = "https://github.com/yunuxbro/aurumwatch/issues/new?title=Add%20my%20gold%20shop&body=Shop%20name%3A%0ATown%2Fdistrict%3A%0AWebsite%20or%20page%20where%20you%20publish%20daily%20rates%3A%0A";

function freshness(date, today, t) {
  const age = daysSinceDate(date, today);
  if (age == null) return ["badge-neutral", t("shopsPage.noDate")];
  if (age <= 1) return ["badge-success", age === 0 ? t("shops.today") : t("shops.yesterday")];
  if (age <= 7) return ["badge-info", t("shops.daysOld", { n: age })];
  return ["badge-warning", t("shops.daysOld", { n: age })];
}

export default async function ShopsPage() {
  const { t } = await getT();
  const today = todayInSriLanka();
  const rates = latestDealerRates((getData("dealer_quotes") || {}).rows);
  const shops = new Map();
  rates.forEach((rate) => {
    if (!shops.has(rate.shop)) shops.set(rate.shop, { name: rate.shop, type: rate.shop_type, rates: [], latest: rate.rate_date, url: rate.source_url });
    const shop = shops.get(rate.shop);
    shop.rates.push(rate);
    if (rate.rate_date > shop.latest) { shop.latest = rate.rate_date; shop.url = rate.source_url || shop.url; }
  });
  const list = [...shops.values()].sort((a, b) => b.latest.localeCompare(a.latest) || a.name.localeCompare(b.name));
  const current = list.filter((shop) => (daysSinceDate(shop.latest, today) ?? 99) <= 7).length;
  const cell = (shop, karat, side) => shop.rates.find((rate) => rate.karat === karat && rate.side === side);

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">{t("shopsPage.kicker")}</p>
        <h1>{t("shopsPage.title")}</h1>
        <p>{t("shopsPage.sub")}</p>
      </header>

      <section className="metric-grid shops-stats">
        <div className="metric-tile"><p className="stat-label">{t("shopsPage.tracked")}</p><p className="stat-value">{list.length}</p></div>
        <div className="metric-tile"><p className="stat-label">{t("shopsPage.recent")}</p><p className="stat-value">{current}</p></div>
        <div className="metric-tile"><p className="stat-label">{t("shopsPage.onFile")}</p><p className="stat-value">{rates.length}</p></div>
      </section>

      <div className="shop-grid">
        {list.map((shop) => {
          const [badge, label] = freshness(shop.latest, today, t);
          return (
            <article className="card panel shop-card" key={shop.name}>
              <div className="section-header">
                <div>
                  <h2 className="section-title">{shop.name}</h2>
                  <p className="section-sub">{t(TYPE_LABEL[shop.type] || "shops.jeweller")} · {t("shopsPage.ratesDated", { date: shop.latest })}</p>
                </div>
                <span className={`badge ${badge}`}>{label}</span>
              </div>
              <table className="data-table shop-rate-table">
                <thead><tr><th scope="col">{t("shops.purity")}</th><th scope="col">{t("shopsPage.sellsLists")}</th><th scope="col">{t("shops.buys")}</th></tr></thead>
                <tbody>
                  {[24, 22, 18].map((karat) => {
                    const sell = cell(shop, karat, "selling") || cell(shop, karat, "listed") || cell(shop, karat, "benchmark");
                    const buy = cell(shop, karat, "buying");
                    return (
                      <tr key={karat}>
                        <th scope="row">{karat}K</th>
                        <td>{sell ? lkr(sell.price_lkr_per_8g) : <span className="text-muted">—</span>}</td>
                        <td>{buy ? lkr(buy.price_lkr_per_8g) : <span className="text-muted">—</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {shop.url && <a className="shop-source" href={shop.url} target="_blank" rel="noreferrer">{t("shops.viewRates")}</a>}
            </article>
          );
        })}
      </div>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">{t("shopsPage.submitTitle")}</h2>
            <p className="section-sub">{t("shopsPage.submitSub")}</p>
          </div>
          <a className="btn btn-primary" href={SUBMIT_URL} target="_blank" rel="noreferrer">{t("shopsPage.submit")}</a>
        </div>
      </section>
    </div>
  );
}
