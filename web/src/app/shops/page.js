import { getData } from "@/lib/data";
import { lkr } from "@/lib/format";
import { daysSinceDate, todayInSriLanka } from "@/lib/date";
import { latestDealerRates } from "@/lib/summary";

export const dynamic = "force-dynamic";
export const metadata = { title: "Gold shops | AurumWatch LK" };

const TYPE_LABEL = { gold_dealer: "Gold dealer", jeweller: "Jeweller", benchmark_source: "Official reference" };
const SUBMIT_URL = "https://github.com/yunuxbro/aurumwatch/issues/new?title=Add%20my%20gold%20shop&body=Shop%20name%3A%0ATown%2Fdistrict%3A%0AWebsite%20or%20page%20where%20you%20publish%20daily%20rates%3A%0A";

function freshness(date, today) {
  const age = daysSinceDate(date, today);
  if (age == null) return ["badge-neutral", "No date"];
  if (age <= 1) return ["badge-success", age === 0 ? "Today" : "Yesterday"];
  if (age <= 7) return ["badge-info", `${age} days old`];
  return ["badge-warning", `${age} days old`];
}

export default function ShopsPage() {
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
        <p className="page-kicker">Sri Lankan gold sellers</p>
        <h1>Gold shops</h1>
        <p>Every seller AurumWatch tracks, with its latest published rates, how fresh they are and a link to the source. Prices are per 8 g (one sovereign).</p>
      </header>

      <section className="metric-grid shops-stats">
        <div className="metric-tile"><p className="stat-label">Sellers tracked</p><p className="stat-value">{list.length}</p></div>
        <div className="metric-tile"><p className="stat-label">Updated in the last 7 days</p><p className="stat-value">{current}</p></div>
        <div className="metric-tile"><p className="stat-label">Published rates on file</p><p className="stat-value">{rates.length}</p></div>
      </section>

      <div className="shop-grid">
        {list.map((shop) => {
          const [badge, label] = freshness(shop.latest, today);
          return (
            <article className="card panel shop-card" key={shop.name}>
              <div className="section-header">
                <div>
                  <h2 className="section-title">{shop.name}</h2>
                  <p className="section-sub">{TYPE_LABEL[shop.type] || "Seller"} · rates dated {shop.latest}</p>
                </div>
                <span className={`badge ${badge}`}>{label}</span>
              </div>
              <table className="data-table shop-rate-table">
                <thead><tr><th scope="col">Purity</th><th scope="col">Sells / lists</th><th scope="col">Buys</th></tr></thead>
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
              {shop.url && <a className="shop-source" href={shop.url} target="_blank" rel="noreferrer">View published rates ↗</a>}
            </article>
          );
        })}
      </div>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">Is your shop missing?</h2>
            <p className="section-sub">
              AurumWatch can only read shops that publish their daily rate online. If your shop posts rates on a website or page,
              send the link and it will be added to the daily scan. Signed-in users can also upload dated quotes as a private CSV from their account.
            </p>
          </div>
          <a className="btn btn-primary" href={SUBMIT_URL} target="_blank" rel="noreferrer">Submit a shop</a>
        </div>
      </section>
    </div>
  );
}
