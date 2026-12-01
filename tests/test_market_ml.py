import numpy as np
import pandas as pd
import pytest

from market_ml import (
    build_supervised_data,
    chronological_splits,
    fit_ridge,
    predict_ridge,
    train_market_forecast,
    walk_forward_predictions,
    _random_forest,
    ConstantModel,
)
from train_market_model import update_forecast_log


def synthetic_market(rows=900, seed=12):
    rng = np.random.default_rng(seed)
    gold_returns = rng.normal(0.0002, 0.008, rows)
    fx_returns = rng.normal(0.00005, 0.001, rows)
    gold = 1900 * np.exp(np.cumsum(gold_returns))
    fx = 300 * np.exp(np.cumsum(fx_returns))
    return pd.DataFrame({
        "date": pd.date_range("2020-01-01", periods=rows, freq="B"),
        "usd_oz": gold,
        "lkr_per_usd": fx,
    })


def test_supervised_features_are_causal_and_future_targets_have_fixed_horizon():
    market = synthetic_market(500)
    horizon = 7
    data = build_supervised_data(market, horizon)

    assert data["features"].shape[0] == len(data["targets"])
    assert data["features"].shape[1] == len(data["feature_names"])
    assert np.isfinite(data["features"]).all()
    assert np.isfinite(data["targets"]).all()
    assert data["latest_date"] == market.date.iloc[-1].strftime("%Y-%m-%d")
    assert data["dates"][-1] < data["latest_date"]
    assert data["source_rows"] == len(market)


def test_invalid_and_duplicate_source_rows_are_excluded_without_imputation():
    market = synthetic_market(500)
    market.loc[5, "usd_oz"] = np.nan
    market.loc[6, "lkr_per_usd"] = 0
    market = pd.concat([market, market.iloc[[20]]], ignore_index=True)

    data = build_supervised_data(market)

    assert data["source_rows"] == 498
    assert data["excluded_rows"] == 3
    assert np.isfinite(data["features"]).all()


def test_chronological_splits_purge_horizon_labels_at_boundaries():
    horizon = 7
    splits = chronological_splits(1000, horizon)

    assert splits["train"][-1] + horizon < splits["validation"][0]
    assert splits["validation"][-1] + horizon < splits["test"][0]
    assert splits["train"][0] < splits["train"][-1]
    assert splits["validation"][0] < splits["validation"][-1]
    assert splits["test"][0] < splits["test"][-1]


def test_ridge_fits_scaling_on_training_features_and_predicts():
    features = np.array([[0.0], [1.0], [2.0], [3.0]])
    targets = np.array([0.0, 2.0, 4.0, 6.0])
    model = fit_ridge(features[:3], targets[:3], alpha=0)

    prediction = predict_ridge(model, np.array([[3.0]]))

    assert model["mean"][0] == pytest.approx(1.0)
    assert prediction[0] == pytest.approx(6.0)


def test_model_training_compares_models_and_reports_holdout_and_forecast():
    result = train_market_forecast(synthetic_market(1200), alphas=(0.1, 10.0))

    assert result["status"] == "available"
    assert result["horizon_market_observations"] == 7
    families = {item["model"] for item in result["models"]}
    assert {"no_change", "historical_drift", "ridge", "random_forest", "gradient_boosting", "ensemble"} <= families
    assert result["champion"] in families
    assert result["evaluation"]["development_end_date"] < result["evaluation"]["test_start_date"]
    assert result["evaluation"]["test_samples"] > 0
    assert result["test_metrics"]["champion"]["mae_bps"] >= 0
    assert np.isfinite(result["forecast_lkr_per_8g"])
    interval = result["prediction_interval"]
    assert interval["lower_lkr_per_8g"] < interval["upper_lkr_per_8g"]
    assert 0 <= interval["holdout_coverage"] <= 1
    assert result["feature_importance"]
    scores = [item["walk_forward_mae_bps"] for item in result["models"]]
    assert scores == sorted(scores)
    assert result["models"][0]["model"] == result["champion"]


def test_walk_forward_training_never_sees_future_rows():
    seen = []

    class Spy:
        def fit(self, x, y):
            seen.append(len(x))
            self.last_train = len(x)
            return self

        def predict(self, x):
            return np.zeros(len(x))

    x = np.arange(200, dtype=float).reshape(-1, 1)
    indices, _, folds = walk_forward_predictions(x, np.zeros(200), Spy, horizon=7)
    assert len(folds) == 5
    assert seen == sorted(seen)
    assert len(set(indices)) == len(indices)


def test_random_forest_learns_a_real_nonlinear_signal():
    rng = np.random.default_rng(0)
    x = rng.normal(size=(1500, 3))
    y = np.where(x[:, 0] > 0, 0.02, -0.02) + rng.normal(0, 0.002, 1500)
    _, prediction, _ = walk_forward_predictions(x, y, lambda: _random_forest(4, 25), horizon=1)
    _, baseline, _ = walk_forward_predictions(x, y, lambda: ConstantModel(False), horizon=1)
    assert np.mean(np.abs(prediction - y[-len(prediction):])) < 0.5 * np.mean(np.abs(baseline - y[-len(baseline):]))


def test_forecast_log_scores_matured_forecasts_only():
    series = [(f"2026-01-{day:02d}", 100.0 + day) for day in range(1, 21)]
    result = {
        "market_as_of_date": "2026-01-02", "latest_benchmark_lkr_per_8g": 102.0, "champion": "no_change",
        "models": [{"model": "no_change", "forecast_lkr_per_8g": 102.0}],
        "prediction_interval": {"lower_lkr_per_8g": 95.0, "upper_lkr_per_8g": 110.0},
        "horizon_market_observations": 7,
    }
    log = update_forecast_log({}, result, series)
    assert log["summary"]["scored_forecasts"] == 1
    assert log["entries"][0]["actual_lkr_per_8g"] == 109.0
    assert log["summary"]["interval_hit_rate"] == 1.0

    later = dict(result, market_as_of_date="2026-01-18")
    log = update_forecast_log(log, later, series)
    assert log["summary"]["scored_forecasts"] == 1
    assert log["summary"]["pending_forecasts"] == 1


def test_model_rejects_insufficient_labeled_history():
    with pytest.raises(ValueError, match="Need at least"):
        train_market_forecast(synthetic_market(250))
