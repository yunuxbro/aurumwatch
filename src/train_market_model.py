import json
import math
import pathlib

from db import get_conn
from market_ml import train_latest_market_forecast
from clean import market_daily

PROJECT_ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = PROJECT_ROOT / "web" / "public" / "data"
OUTPUT_FILE = DATA_DIR / "ml_forecast.json"
LOG_FILE = DATA_DIR / "forecast_log.json"
MAX_LOG_ENTRIES = 500


def _write_json(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".json.tmp")
    temporary.write_text(json.dumps(payload, indent=2, allow_nan=False), encoding="utf-8")
    temporary.replace(path)


def _add_source_metadata(result):
    with get_conn() as connection:
        gold = connection.execute("SELECT source FROM world_gold ORDER BY date DESC LIMIT 1").fetchone()
        fx = connection.execute("SELECT source FROM usdlkr ORDER BY date DESC LIMIT 1").fetchone()
    result["data_sources"] = {"world_gold": gold[0] if gold else None, "usd_lkr": fx[0] if fx else None}
    return result


def benchmark_series(market):
    """Ordered (date, 22K LKR/8g benchmark) pairs from the same cleaning used for training."""
    frame = market.loc[:, ["date", "usd_oz", "lkr_per_usd"]].dropna()
    frame = frame[(frame.usd_oz > 0) & (frame.lkr_per_usd > 0)].drop_duplicates("date", keep="last")
    frame = frame.sort_values("date")
    factor = 8.0 * 22 / 24 / 31.1035
    return [(d.strftime("%Y-%m-%d"), float(g * f * factor)) for d, g, f in zip(frame.date, frame.usd_oz, frame.lkr_per_usd)]


def update_forecast_log(log, result, series):
    """Record today's forecasts and score every logged forecast whose horizon has now passed."""
    entries = [entry for entry in log.get("entries", []) if entry["made_on"] != result["market_as_of_date"]]
    entries.append({
        "made_on": result["market_as_of_date"],
        "base_lkr_per_8g": result["latest_benchmark_lkr_per_8g"],
        "champion": result["champion"],
        "forecasts_lkr_per_8g": {m["model"]: m["forecast_lkr_per_8g"] for m in result["models"]},
        "interval_lkr_per_8g": [
            result["prediction_interval"]["lower_lkr_per_8g"],
            result["prediction_interval"]["upper_lkr_per_8g"],
        ],
        "horizon": result["horizon_market_observations"],
    })
    entries = sorted(entries, key=lambda entry: entry["made_on"])[-MAX_LOG_ENTRIES:]

    position = {date: index for index, (date, _) in enumerate(series)}
    totals = {}
    scored = 0
    inside = 0
    for entry in entries:
        start = position.get(entry["made_on"])
        if start is None or start + entry["horizon"] >= len(series):
            entry.pop("actual_lkr_per_8g", None)
            continue
        target_date, actual = series[start + entry["horizon"]]
        entry["actual_date"] = target_date
        entry["actual_lkr_per_8g"] = actual
        scored += 1
        low, high = entry["interval_lkr_per_8g"]
        inside += low <= actual <= high
        for model, forecast in entry["forecasts_lkr_per_8g"].items():
            totals.setdefault(model, []).append(abs(math.log(actual / forecast)) * 10_000)

    summary = {
        "scored_forecasts": scored,
        "pending_forecasts": len(entries) - scored,
        "interval_hit_rate": inside / scored if scored else None,
        "live_mae_bps": {model: sum(errors) / len(errors) for model, errors in totals.items()},
    }
    return {"summary": summary, "entries": entries}


def main():
    result = _add_source_metadata(train_latest_market_forecast())
    _write_json(OUTPUT_FILE, result)

    log = json.loads(LOG_FILE.read_text(encoding="utf-8")) if LOG_FILE.exists() else {}
    log = update_forecast_log(log, result, benchmark_series(market_daily()))
    _write_json(LOG_FILE, log)

    metrics = result["test_metrics"]
    print(
        f"Champion '{result['champion']}' through {result['market_as_of_date']}; held-out MAE "
        f"{metrics['champion']['mae_bps']:.2f} bps vs {metrics['no_change_baseline']['mae_bps']:.2f} bps "
        f"no-change. Forecast log: {log['summary']['scored_forecasts']} scored, "
        f"{log['summary']['pending_forecasts']} pending."
    )


if __name__ == "__main__":
    main()
