"""Rebuild dealer-rate history in a fresh database from the published CSV.

The cloud pipeline starts each run with an empty SQLite file (the database is not
committed). World gold and FX history are re-downloaded in full, but dealer and shop
rates are only available for the day they are crawled, so their history is restored
here from the dataset the previous run committed. Existing rows are never overwritten.
"""

import csv
import pathlib

from db import get_conn, init_db

CSV_PATH = pathlib.Path(__file__).resolve().parent.parent / "web" / "public" / "data" / "downloads" / "dealer_quotes.csv"
UNIT_LABEL = {"gram": "per gram", "pawn_8g": "per 8 g"}


def restore(path=CSV_PATH):
    init_db()
    if not path.exists():
        print("No published dealer history to restore yet.")
        return 0
    with path.open(newline="", encoding="utf-8") as handle:
        rows = [{
            "institution": row["institution"],
            "institution_type": row["institution_type"] or None,
            "commodity": "gold",
            "karat": int(float(row["karat"])),
            "side": row["side"],
            "unit": row["unit"],
            "unit_label": UNIT_LABEL.get(row["unit"], row["unit"]),
            "price_lkr": float(row["price_lkr"]),
            "currency": "LKR",
            "rate_date": row["date"],
            "observed_at": row["observed_at"] or None,
            "source_url": row["source_url"],
            "fetched_at": row.get("fetched_at") or row["observed_at"] or row["date"],
        } for row in csv.DictReader(handle) if row.get("price_lkr")]
    with get_conn() as connection:
        before = connection.execute("SELECT COUNT(*) FROM dealer_quotes").fetchone()[0]
        connection.executemany(
            """
            INSERT OR IGNORE INTO dealer_quotes (
                institution, institution_type, commodity, karat, side, unit, unit_label,
                price_lkr, currency, rate_date, observed_at, source_url, fetched_at
            ) VALUES (
                :institution, :institution_type, :commodity, :karat, :side, :unit, :unit_label,
                :price_lkr, :currency, :rate_date, :observed_at, :source_url, :fetched_at
            )
            """,
            rows,
        )
        after = connection.execute("SELECT COUNT(*) FROM dealer_quotes").fetchone()[0]
    print(f"Restored {after - before} of {len(rows)} published dealer rates.")
    return after - before


if __name__ == "__main__":
    restore()
