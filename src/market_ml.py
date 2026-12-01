"""Multi-model time-series forecaster for the synthetic 22K LKR/8g gold benchmark.

Ridge regression, random forest, gradient boosting and an ensemble are tuned with
expanding-window walk-forward validation and compared against no-change and drift
baselines. The champion is chosen on the development period only and is then scored
once on an untouched chronological holdout. Every refresh refits on the newest data.
"""

import math

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor, RandomForestRegressor
from sklearn.model_selection import TimeSeriesSplit

from clean import market_daily

GRAMS_PER_TROY_OUNCE = 31.1035
GRAMS_PER_SOVEREIGN = 8.0
KARAT = 22
DEFAULT_HORIZON = 7
MINIMUM_SAMPLES = 300
ALPHAS = (0.01, 0.1, 1.0, 10.0, 100.0)
FEATURE_LAGS = (0, 1, 2, 4, 9)
ROLLING_WINDOWS = (5, 20, 60)
TREND_WINDOWS = (20, 60, 120)
WALK_FORWARD_FOLDS = 5
INTERVAL_QUANTILES = (0.10, 0.90)
RANDOM_STATE = 42
VOLATILITY_FEATURE = "benchmark_return_volatility_20"


def build_supervised_data(market, horizon=DEFAULT_HORIZON):
    """Build causal features and future log-return targets from aligned market rows."""
    required = {"date", "usd_oz", "lkr_per_usd"}
    if not required.issubset(market.columns):
        raise ValueError(f"Market data is missing columns: {sorted(required - set(market.columns))}")
    if horizon < 1:
        raise ValueError("Forecast horizon must be at least one market observation")

    frame = market.loc[:, ["date", "usd_oz", "lkr_per_usd"]].copy()
    frame["date"] = pd.to_datetime(frame["date"], errors="coerce")
    frame["usd_oz"] = pd.to_numeric(frame["usd_oz"], errors="coerce")
    frame["lkr_per_usd"] = pd.to_numeric(frame["lkr_per_usd"], errors="coerce")
    frame = (
        frame.dropna(subset=["date", "usd_oz", "lkr_per_usd"])
        .loc[lambda data: (data["usd_oz"] > 0) & (data["lkr_per_usd"] > 0)]
        .drop_duplicates("date", keep="last")
        .sort_values("date")
        .reset_index(drop=True)
    )
    if len(frame) <= horizon:
        raise ValueError("Not enough valid market observations for the forecast horizon")

    gold_log = np.log(frame["usd_oz"])
    fx_log = np.log(frame["lkr_per_usd"])
    benchmark_log = (
        gold_log
        + fx_log
        + math.log(GRAMS_PER_SOVEREIGN * KARAT / 24 / GRAMS_PER_TROY_OUNCE)
    )
    returns = {
        "gold": gold_log.diff(),
        "fx": fx_log.diff(),
        "benchmark": benchmark_log.diff(),
    }

    features = {}
    for series_name in ("gold", "fx", "benchmark"):
        series = returns[series_name]
        for lag in FEATURE_LAGS:
            features[f"{series_name}_return_lag_{lag}"] = series.shift(lag)
        for window in ROLLING_WINDOWS:
            rolling = series.rolling(window, min_periods=window)
            features[f"{series_name}_return_mean_{window}"] = rolling.mean()
            features[f"{series_name}_return_volatility_{window}"] = rolling.std(ddof=0)
    for window in TREND_WINDOWS:
        # Distance of today's log benchmark from its trailing mean: a causal trend / mean-reversion signal.
        trailing = benchmark_log.rolling(window, min_periods=window).mean()
        features[f"benchmark_trend_{window}"] = benchmark_log - trailing
    features["gold_fx_correlation_60"] = (
        returns["gold"].rolling(60, min_periods=60).corr(returns["fx"]).fillna(0.0)
        .where(returns["gold"].rolling(60, min_periods=60).count() >= 60)
    )

    feature_frame = pd.DataFrame(features)
    target = benchmark_log.shift(-horizon) - benchmark_log
    valid = feature_frame.notna().all(axis=1)
    samples = feature_frame.loc[valid].copy()
    samples["target"] = target.loc[valid]
    samples["date"] = frame.loc[valid, "date"]
    samples = samples.dropna(subset=["target"]).reset_index(drop=True)

    latest_features = feature_frame.iloc[-1].to_numpy(dtype=float)
    if not np.isfinite(latest_features).all():
        raise ValueError("Latest market observations do not cover the feature lookback window")

    return {
        "features": samples[feature_frame.columns].to_numpy(dtype=float),
        "targets": samples["target"].to_numpy(dtype=float),
        "dates": samples["date"].dt.strftime("%Y-%m-%d").to_numpy(),
        "feature_names": list(feature_frame.columns),
        "latest_features": latest_features,
        "latest_date": frame["date"].iloc[-1].strftime("%Y-%m-%d"),
        "latest_benchmark_lkr_per_8g": float(np.exp(benchmark_log.iloc[-1])),
        "source_rows": len(frame),
        "excluded_rows": int(len(market) - len(frame)),
    }


def chronological_splits(sample_count, horizon=DEFAULT_HORIZON):
    """Create chronological 70/15/15 splits with a horizon-sized label embargo."""
    if sample_count <= horizon * 3:
        raise ValueError("Not enough samples to create purged chronological splits")
    train_boundary = int(sample_count * 0.70)
    validation_boundary = int(sample_count * 0.85)
    train = np.arange(0, max(0, train_boundary - horizon))
    validation = np.arange(train_boundary, max(train_boundary, validation_boundary - horizon))
    test = np.arange(validation_boundary, sample_count)
    if min(len(train), len(validation), len(test)) == 0:
        raise ValueError("Chronological split produced an empty partition")
    return {
        "train": train,
        "validation": validation,
        "test": test,
        "train_boundary": train_boundary,
        "validation_boundary": validation_boundary,
    }


def fit_ridge(features, targets, alpha):
    """Fit standardized ridge regression, fitting scaling only on supplied rows."""
    x = np.asarray(features, dtype=float)
    y = np.asarray(targets, dtype=float)
    if x.ndim != 2 or y.ndim != 1 or len(x) != len(y) or len(y) == 0:
        raise ValueError("Ridge training data must be a non-empty feature matrix and target vector")
    if alpha < 0 or not np.isfinite(x).all() or not np.isfinite(y).all():
        raise ValueError("Ridge training data and alpha must be finite and valid")

    mean = x.mean(axis=0)
    scale = x.std(axis=0)
    scale[scale < 1e-12] = 1.0
    standardized = (x - mean) / scale
    target_mean = float(y.mean())
    regularized = standardized.T @ standardized + alpha * np.eye(x.shape[1])
    coefficients = np.linalg.solve(regularized, standardized.T @ (y - target_mean))
    return {"mean": mean, "scale": scale, "coefficients": coefficients, "intercept": target_mean}


def predict_ridge(model, features):
    x = np.asarray(features, dtype=float)
    standardized = (x - model["mean"]) / model["scale"]
    return model["intercept"] + standardized @ model["coefficients"]


class RidgeModel:
    def __init__(self, alpha=1.0):
        self.alpha = alpha

    def fit(self, x, y):
        self.model_ = fit_ridge(x, y, self.alpha)
        return self

    def predict(self, x):
        return predict_ridge(self.model_, np.atleast_2d(x))


class ConstantModel:
    """Baseline: no change (zero return) or the training-period mean drift."""

    def __init__(self, use_mean=False):
        self.use_mean = use_mean

    def fit(self, x, y):
        self.value_ = float(np.mean(y)) if self.use_mean else 0.0
        return self

    def predict(self, x):
        return np.full(len(np.atleast_2d(x)), self.value_)


class EnsembleModel:
    """Equal-weight average of independently fitted member models."""

    def __init__(self, factories):
        self.factories = factories

    def fit(self, x, y):
        self.models_ = [factory().fit(x, y) for factory in self.factories]
        return self

    def predict(self, x):
        return np.mean([model.predict(x) for model in self.models_], axis=0)


def _random_forest(max_depth, min_samples_leaf):
    return RandomForestRegressor(
        n_estimators=300,
        max_depth=max_depth,
        min_samples_leaf=min_samples_leaf,
        max_features=0.5,
        n_jobs=-1,
        random_state=RANDOM_STATE,
    )


def _gradient_boosting(learning_rate, max_depth):
    return HistGradientBoostingRegressor(
        loss="absolute_error",
        learning_rate=learning_rate,
        max_depth=max_depth,
        max_iter=200,
        min_samples_leaf=40,
        l2_regularization=1.0,
        random_state=RANDOM_STATE,
    )


MODEL_LABELS = {
    "no_change": "No-change baseline",
    "historical_drift": "Historical drift baseline",
    "ridge": "Ridge regression",
    "random_forest": "Random forest",
    "gradient_boosting": "Gradient boosting",
    "ensemble": "Ensemble (ridge + forest + boosting)",
}
BASELINES = ("no_change", "historical_drift")
LEARNED = ("ridge", "random_forest", "gradient_boosting")


def default_candidates(alphas=ALPHAS):
    """Model families with small, regularized hyperparameter grids."""
    return {
        "no_change": [({}, lambda: ConstantModel(False))],
        "historical_drift": [({}, lambda: ConstantModel(True))],
        "ridge": [({"alpha": float(a)}, lambda a=a: RidgeModel(a)) for a in alphas],
        "random_forest": [
            ({"max_depth": d, "min_samples_leaf": leaf}, lambda d=d, leaf=leaf: _random_forest(d, leaf))
            for d in (4, 8)
            for leaf in (25, 75)
        ],
        "gradient_boosting": [
            ({"learning_rate": lr, "max_depth": d}, lambda lr=lr, d=d: _gradient_boosting(lr, d))
            for lr in (0.02, 0.05)
            for d in (2, 3)
        ],
    }


def _metrics(actual, predicted):
    actual = np.asarray(actual, dtype=float)
    predicted = np.asarray(predicted, dtype=float)
    moving = predicted != 0
    direction = (
        float(np.mean(np.sign(actual[moving]) == np.sign(predicted[moving]))) if moving.any() else None
    )
    return {
        "mae_bps": float(np.mean(np.abs(actual - predicted)) * 10_000),
        "rmse_bps": float(np.sqrt(np.mean(np.square(actual - predicted))) * 10_000),
        "directional_accuracy": direction,
        "price_mape_percent": float(np.mean(np.abs(np.exp(actual - predicted) - 1)) * 100),
    }


def _block_bootstrap_mae_difference(actual, model_prediction, baseline_prediction, horizon, seed=42):
    """Paired moving-block bootstrap of model-minus-baseline absolute error."""
    actual = np.asarray(actual, dtype=float)
    differences = np.abs(actual - model_prediction) - np.abs(actual - baseline_prediction)
    n = len(differences)
    if n < horizon:
        difference = float(np.mean(differences) * 10_000)
        return [difference, difference]
    rng = np.random.default_rng(seed)
    blocks_per_sample = math.ceil(n / horizon)
    starts = np.arange(n - horizon + 1)
    estimates = np.empty(1000)
    for index in range(len(estimates)):
        selected = rng.choice(starts, size=blocks_per_sample, replace=True)
        sample = np.concatenate([differences[start:start + horizon] for start in selected])[:n]
        estimates[index] = sample.mean() * 10_000
    lower, upper = np.quantile(estimates, [0.025, 0.975])
    return [float(lower), float(upper)]


def walk_forward_predictions(features, targets, factory, horizon, folds=WALK_FORWARD_FOLDS):
    """Expanding-window walk-forward CV with a horizon-sized gap; returns out-of-fold predictions."""
    splitter = TimeSeriesSplit(n_splits=folds, gap=horizon)
    indices, predictions, fold_mae = [], [], []
    for train_idx, test_idx in splitter.split(features):
        model = factory().fit(features[train_idx], targets[train_idx])
        prediction = model.predict(features[test_idx])
        indices.append(test_idx)
        predictions.append(prediction)
        fold_mae.append(float(np.mean(np.abs(targets[test_idx] - prediction)) * 10_000))
    return np.concatenate(indices), np.concatenate(predictions), fold_mae


def _feature_importance(model, names):
    if hasattr(model, "feature_importances_"):
        values = np.asarray(model.feature_importances_, dtype=float)
        method = "random-forest impurity importance"
    elif isinstance(model, RidgeModel):
        values = np.abs(model.model_["coefficients"])
        method = "absolute standardized ridge coefficient"
    else:
        return None, []
    total = values.sum() or 1.0
    ranked = sorted(zip(names, values / total), key=lambda item: item[1], reverse=True)
    return method, [{"feature": name, "importance": float(value)} for name, value in ranked[:12]]


def _tune(family_grid, x_dev, y_dev, horizon):
    best = None
    for params, factory in family_grid:
        oof_idx, oof_pred, fold_mae = walk_forward_predictions(x_dev, y_dev, factory, horizon)
        score = float(np.mean(fold_mae))
        if best is None or score < best["score"]:
            best = {
                "params": params, "factory": factory, "score": score,
                "fold_mae": fold_mae, "oof_idx": oof_idx, "oof_pred": oof_pred,
            }
    return best


def train_market_forecast(market, horizon=DEFAULT_HORIZON, alphas=ALPHAS, candidates=None):
    """Tune each model family by walk-forward CV, select a champion, score it on a purged holdout, refit on all data."""
    data = build_supervised_data(market, horizon)
    features, targets, dates = data["features"], data["targets"], data["dates"]
    if len(targets) < MINIMUM_SAMPLES:
        raise ValueError(f"Need at least {MINIMUM_SAMPLES} labeled market samples; found {len(targets)}")

    splits = chronological_splits(len(targets), horizon)
    test_idx = splits["test"]
    development_idx = np.arange(0, splits["validation_boundary"] - horizon)
    x_dev, y_dev = features[development_idx], targets[development_idx]
    candidates = candidates or default_candidates(alphas)

    # 1. Tune each family using the development period only.
    tuned = {family: _tune(grid, x_dev, y_dev, horizon) for family, grid in candidates.items()}
    members = [family for family in LEARNED if family in tuned]
    if len(members) >= 2:
        member_factories = [tuned[family]["factory"] for family in members]
        tuned["ensemble"] = _tune(
            [({"members": members}, lambda: EnsembleModel(member_factories))], x_dev, y_dev, horizon
        )

    champion = min(tuned, key=lambda family: tuned[family]["score"])
    learned_families = [family for family in tuned if family not in BASELINES]
    best_learned = min(learned_families, key=lambda f: tuned[f]["score"]) if learned_families else None

    # 2. Untouched holdout: refit on the development period, score once on the test period.
    holdout, test_predictions = {}, {}
    for family, info in tuned.items():
        model = info["factory"]().fit(x_dev, y_dev)
        test_predictions[family] = model.predict(features[test_idx])
        holdout[family] = _metrics(targets[test_idx], test_predictions[family])

    # 3. Volatility-scaled empirical interval: out-of-fold residuals are divided by the
    #    20-observation volatility known at forecast time, so the band widens in turbulent regimes.
    vol_col = data["feature_names"].index(VOLATILITY_FEATURE)
    volatility = np.maximum(features[:, vol_col], 1e-6)
    oof_idx = tuned[champion]["oof_idx"]
    scaled = (y_dev[oof_idx] - tuned[champion]["oof_pred"]) / volatility[development_idx][oof_idx]
    lower_z, upper_z = (float(v) for v in np.quantile(scaled, INTERVAL_QUANTILES))
    test_scaled = (targets[test_idx] - test_predictions[champion]) / volatility[test_idx]
    coverage = float(np.mean((test_scaled >= lower_z) & (test_scaled <= upper_z)))
    current_volatility = max(float(data["latest_features"][vol_col]), 1e-6)
    lower_q, upper_q = lower_z * current_volatility, upper_z * current_volatility

    # 4. Production refit on every labeled sample so each refresh uses the newest data.
    current_price = data["latest_benchmark_lkr_per_8g"]
    latest = data["latest_features"].reshape(1, -1)
    production, model_forecasts = {}, []
    for family, info in tuned.items():
        model = info["factory"]().fit(features, targets)
        production[family] = model
        log_return = float(model.predict(latest)[0])
        model_forecasts.append({
            "model": family,
            "label": MODEL_LABELS.get(family, family),
            "params": info["params"],
            "walk_forward_mae_bps": info["score"],
            "walk_forward_fold_mae_bps": info["fold_mae"],
            "holdout": holdout[family],
            "beats_no_change_holdout": holdout[family]["mae_bps"] < holdout["no_change"]["mae_bps"],
            "forecast_log_return": log_return,
            "forecast_change_percent": (math.exp(log_return) - 1) * 100,
            "forecast_lkr_per_8g": current_price * math.exp(log_return),
        })
    model_forecasts.sort(key=lambda item: item["walk_forward_mae_bps"])
    champion_entry = next(item for item in model_forecasts if item["model"] == champion)
    live_prediction = champion_entry["forecast_log_return"]

    importance_family = next(
        (f for f in (champion, best_learned, "random_forest", "ridge")
         if f in production and _feature_importance(production[f], [])[0]),
        None,
    )
    importance_method, importance = (
        _feature_importance(production[importance_family], data["feature_names"])
        if importance_family else (None, [])
    )

    champion_metrics, baseline_metrics = holdout[champion], holdout["no_change"]
    return {
        "status": "available",
        "model": MODEL_LABELS.get(champion, champion),
        "champion": champion,
        "champion_is_baseline": champion in BASELINES,
        "best_learned_model": best_learned,
        "selection_method": (
            f"lowest mean MAE across {WALK_FORWARD_FOLDS} expanding-window walk-forward folds "
            f"(gap = {horizon} observations) on the development period"
        ),
        "target": f"forward {horizon}-market-observation log return of the synthetic 22K LKR/8g gold-and-FX benchmark",
        "horizon_market_observations": horizon,
        "market_as_of_date": data["latest_date"],
        "latest_benchmark_lkr_per_8g": current_price,
        "forecast_log_return": live_prediction,
        "forecast_change_percent": champion_entry["forecast_change_percent"],
        "forecast_lkr_per_8g": champion_entry["forecast_lkr_per_8g"],
        "prediction_interval": {
            "nominal_coverage": round(INTERVAL_QUANTILES[1] - INTERVAL_QUANTILES[0], 4),
            "holdout_coverage": coverage,
            "lower_lkr_per_8g": current_price * math.exp(live_prediction + lower_q),
            "upper_lkr_per_8g": current_price * math.exp(live_prediction + upper_q),
            "lower_change_percent": (math.exp(live_prediction + lower_q) - 1) * 100,
            "upper_change_percent": (math.exp(live_prediction + upper_q) - 1) * 100,
            "method": "10th-90th percentile of walk-forward out-of-fold residuals, scaled by current 20-observation volatility",
        },
        "models": model_forecasts,
        "test_metrics": {
            "champion": champion_metrics,
            "no_change_baseline": baseline_metrics,
            "mae_difference_champion_minus_baseline_bps": champion_metrics["mae_bps"] - baseline_metrics["mae_bps"],
            "paired_block_bootstrap_95ci_mae_difference_bps": _block_bootstrap_mae_difference(
                targets[test_idx], test_predictions[champion], test_predictions["no_change"], horizon
            ),
            "champion_beats_baseline_mae": champion_metrics["mae_bps"] < baseline_metrics["mae_bps"],
        },
        "evaluation": {
            "source_rows": data["source_rows"],
            "excluded_invalid_or_duplicate_rows": data["excluded_rows"],
            "labeled_samples": len(targets),
            "development_samples": len(development_idx),
            "test_samples": len(test_idx),
            "walk_forward_folds": WALK_FORWARD_FOLDS,
            "development_start_date": dates[development_idx[0]],
            "development_end_date": dates[development_idx[-1]],
            "test_start_date": dates[test_idx[0]],
            "test_end_date": dates[test_idx[-1]],
            "target_embargo_market_observations": horizon,
        },
        "feature_count": len(data["feature_names"]),
        "feature_importance_model": importance_family,
        "feature_importance_method": importance_method,
        "feature_importance": importance,
        "assumptions": [
            "This model forecasts the synthetic world-gold and USD/LKR benchmark, not Pettah retail prices.",
            "The horizon is measured in joined market observations, not calendar days.",
            "Every model is retrained on the newest data at each refresh; past accuracy does not guarantee future accuracy.",
            "Historical time-series returns do not establish a buy/sell signal.",
        ],
    }


def train_latest_market_forecast():
    return train_market_forecast(market_daily())
