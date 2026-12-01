import { getData } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Open data and API | AurumWatch LK" };

const ENDPOINTS = [
  ["/api/v1/summary", "Everything in one call: benchmarks, every shop's latest rates, 7/14-day risk, the forecast and 22K history. Add ?days=90 to shorten the history (7–1500)."],
  ["/data/market_reference.json", "Latest world gold, USD/LKR and 24K/22K/18K benchmarks with dates and sources."],
  ["/data/dealer_quotes.json", "Every published dealer rate with its rate date, unit and source link."],
  ["/data/ml_forecast.json", "Full model comparison: walk-forward and holdout errors, forecasts and the prediction range."],
  ["/data/forecast_log.json", "Every logged forecast and its outcome once it arrives."],
  ["/data/risk.json", "7- and 14-day stock risk percentiles and fall probabilities."],
  ["/data/candles.json", "Daily OHLC candles for the 24K and 22K benchmarks."],
  ["/data/refresh.json", "Status and timing of the latest pipeline run."],
];

export default function DataPage() {
  const catalogue = getData("datasets") || { datasets: [] };
  const refresh = getData("refresh") || {};

  return (
    <div className="page">
      <header className="page-head">
        <p className="page-kicker">Open data</p>
        <h1>Datasets and API</h1>
        <p>Download the dated datasets behind every chart and model, or read them programmatically. Data refreshes automatically three times a day.</p>
      </header>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">Download datasets (CSV)</h2>
            <p className="section-sub">Last generated {catalogue.generated_at ? new Date(catalogue.generated_at).toLocaleString("en-GB", { timeZone: "Asia/Colombo" }) : "—"} Colombo time. {catalogue.license}</p>
          </div>
          <span className={`badge ${refresh.status === "success" ? "badge-success" : "badge-warning"}`}>{refresh.status === "success" ? "Pipeline healthy" : "Check data health"}</span>
        </div>
        <div className="dataset-grid">
          {catalogue.datasets.map((dataset) => (
            <article className="source-card dataset-card" key={dataset.name}>
              <strong>{dataset.title}</strong>
              <p>{dataset.description}</p>
              <p className="section-sub">{dataset.rows.toLocaleString("en-US")} rows · {dataset.first_date || "—"} to {dataset.last_date || "—"} · {dataset.size_kb} KB</p>
              <p className="section-sub">Source: {dataset.source}</p>
              <p className="dataset-columns">{dataset.columns.join(" · ")}</p>
              <a className="btn btn-secondary" href={dataset.file} download>Download CSV</a>
            </article>
          ))}
          {catalogue.datasets.length === 0 && <p className="section-sub">Datasets appear after the next pipeline run.</p>}
        </div>
      </section>

      <section className="card panel">
        <div className="section-header">
          <div>
            <h2 className="section-title">Public API</h2>
            <p className="section-sub">Read-only JSON over HTTPS, no key required, CORS enabled. Base URL: https://aurumwatchlk.vercel.app</p>
          </div>
        </div>
        <div className="scroll-x">
          <table className="data-table">
            <thead><tr><th scope="col">Endpoint</th><th scope="col">Returns</th></tr></thead>
            <tbody>
              {ENDPOINTS.map(([path, text]) => (
                <tr key={path}><td><a href={path} target="_blank" rel="noreferrer"><code>{path}</code></a></td><td>{text}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <pre className="code-sample">{`fetch("https://aurumwatchlk.vercel.app/api/v1/summary?days=30")
  .then((response) => response.json())
  .then((data) => console.log(data.benchmark.lkr_per_8g[22]));`}</pre>
        <p className="section-sub">Values are dated observations and model estimates, not financial advice. Please cite AurumWatch LK and the original sources.</p>
      </section>
    </div>
  );
}
