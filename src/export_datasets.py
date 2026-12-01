"""Publish open CSV datasets and a dataset catalogue for the web app's Open data page.

Every file keeps dated source observations only; nothing is interpolated.
"""

import datetime as dt
import json
import math
import pathlib

import pandas as pd

from clean import market_daily
from db import get_conn

PROJECT_ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "web" / "public" / "data"
OUT = DATA_DIR / "downloads"
GRAMS_PER_TROY_OUNCE = 31.1035


def _write_csv(frame, name, title, description, source):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.csv"
    frame.to_csv(path, index=False, float_format="%.4f", lineterminator="\n")
    dates = frame["date"] if "date" in frame else frame.get("rate_date")
    return {
        "file": f"/data/downloads/{name}.csv",
        "name": name,
        "title": title,
        "description": description,
        "source": source,
        "rows": int(len(frame)),
        "columns": list(frame.columns),
        "first_date": str(dates.min()) if dates is not None and len(frame) else None,
        "last_date": str(dates.max()) if dates is not None and len(frame) else None,
        "size_kb": round(path.stat().st_size / 1024, 1),
    }


def benchmark_history():
    market = market_daily()[["date", "usd_oz", "lkr_per_usd"]].copy()
    per_gram_24k = market.usd_oz * market.lkr_per_usd / GRAMS_PER_TROY_OUNCE
    for karat in (24, 22, 18):
        market[f"lkr_per_8g_{karat}k"] = per_gram_24k * 8 * karat / 24
    market["date"] = market["date"].dt.strftime("%Y-%m-%d")
    return market


def table(query, columns):
    with get_conn() as connection:
        return pd.DataFrame(connection.execute(query).fetchall(), columns=columns)


def forecast_log():
    path = DATA_DIR / "forecast_log.json"
    if not path.exists():
        return pd.DataFrame(columns=["made_on", "model", "forecast_lkr_per_8g", "actual_lkr_per_8g"])
    entries = json.loads(path.read_text(encoding="utf-8")).get("entries", [])
    rows = []
    for entry in entries:
        for model, value in entry.get("forecasts_lkr_per_8g", {}).items():
            rows.append({
                "made_on": entry["made_on"],
                "horizon_observations": entry.get("horizon"),
                "base_lkr_per_8g": entry.get("base_lkr_per_8g"),
                "model": model,
                "selected": model == entry.get("champion"),
                "forecast_lkr_per_8g": value,
                "actual_date": entry.get("actual_date"),
                "actual_lkr_per_8g": entry.get("actual_lkr_per_8g"),
            })
    frame = pd.DataFrame(rows)
    return frame.rename(columns={"made_on": "date"}) if len(frame) else frame


def main():
    catalogue = [
        _write_csv(
            benchmark_history(), "gold_benchmark_daily",
            "Daily gold benchmark in LKR",
            "World gold (USD/oz) and USD/LKR joined on common trading days, with 24K, 22K and 18K prices per 8 g.",
            "Yahoo Finance GC=F and LKR=X with reviewed CBSL cross-checks",
        ),
        _write_csv(
            table(
                "SELECT rate_date, institution, institution_type, karat, side, unit, price_lkr, observed_at, source_url, fetched_at "
                "FROM dealer_quotes ORDER BY rate_date, institution, karat, side",
                ["date", "institution", "institution_type", "karat", "side", "unit", "price_lkr", "observed_at", "source_url", "fetched_at"],
            ),
            "dealer_quotes", "Sri Lankan dealer gold rates",
            "Published buying, selling and listed rates by shop, karat and unit, each with its own rate date and source link.",
            "Published dealer websites and the CBSL indicative rate",
        ),
        _write_csv(
            table("SELECT date, karat, lkr_per_8g, outlet, url FROM pettah ORDER BY date", ["date", "karat", "lkr_per_8g", "outlet", "url"]),
            "pettah_quotes", "Pettah market quotes",
            "Sea Street (Pettah) prices reported in dated news articles and manually verified.",
            "Ada Derana and The Morning news archives",
        ),
        _write_csv(
            forecast_log(), "forecast_log",
            "Live forecast log",
            "Every model's 7-observation forecast made at each refresh, scored against the outcome once it arrives.",
            "AurumWatch forecasting pipeline",
        ),
    ]
    payload = {
        "generated_at": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"),
        "license": "CC BY 4.0 for AurumWatch-derived data; source terms apply to the underlying observations.",
        "datasets": catalogue,
    }
    (DATA_DIR / "datasets.json").write_text(
        json.dumps(payload, indent=2, default=lambda value: None if isinstance(value, float) and math.isnan(value) else str(value)),
        encoding="utf-8",
    )
    for item in catalogue:
        print(f"wrote {item['file']} ({item['rows']} rows)")


if __name__ == "__main__":
    main()
