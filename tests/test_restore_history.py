import csv

import db
import restore_history


def test_restore_rebuilds_dealer_history_into_an_empty_database_without_duplicates(monkeypatch, tmp_path):
    monkeypatch.setattr(db, "DB_PATH", tmp_path / "aurum.db")
    path = tmp_path / "dealer_quotes.csv"
    columns = ["date", "institution", "institution_type", "karat", "side", "unit", "price_lkr", "observed_at", "source_url", "fetched_at"]
    rows = [
        ["2026-11-30", "Vogue Jewellers", "jeweller", "22", "listed", "pawn_8g", "318500", "2026-11-30T05:00:00+00:00", "https://example.com/v", "2026-11-30T05:00:00+00:00"],
        ["2026-12-01", "Sujani Jewellers", "jeweller", "24", "listed", "gram", "43150", "2026-12-01T05:00:00+00:00", "https://example.com/s", "2026-12-01T05:00:00+00:00"],
    ]
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(columns)
        writer.writerows(rows)

    assert restore_history.restore(path) == 2
    assert restore_history.restore(path) == 0  # idempotent: a second run adds nothing
    with db.get_conn() as connection:
        stored = connection.execute("SELECT institution, karat, price_lkr, rate_date FROM dealer_quotes ORDER BY rate_date").fetchall()
    assert stored == [("Vogue Jewellers", 22, 318500.0, "2026-11-30"), ("Sujani Jewellers", 24, 43150.0, "2026-12-01")]
