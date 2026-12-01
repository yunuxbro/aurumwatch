import datetime as dt

import pytest

from ingest_shops import parse_sujani, parse_vogue, to_rows

VOGUE = """<html><body><script>var x = "22K Gold Rs.1";</script>
<p>Gold rate table: 22K and 24K Vogue Jewellers gold rates in Sri Lanka, effective 30.11.2026</p>
<table><tr><td>22K Gold</td><td>916 (91.6% pure)</td><td>Rs.318,500</td></tr>
<tr><td>24K Gold</td><td>999 (99.9% pure)</td><td>&#8211;</td></tr></table></body></html>"""

SUJANI = ('<meta name="description" content="Gold rate in Sri Lanka on 1 December 2026: '
          '22K Rs. 39,562 per gram (pawuma Rs. 316,496), 24K Rs. 43,150 per gram.">')


def test_vogue_parser_reads_effective_date_and_per_8g_prices_ignoring_scripts():
    rate_date, quotes = parse_vogue(VOGUE)
    assert rate_date == "2026-11-30"
    assert quotes == [(22, "pawn_8g", 318500.0)]


def test_sujani_parser_reads_dated_per_gram_prices():
    rate_date, quotes = parse_sujani(SUJANI)
    assert rate_date == "2026-12-01"
    assert (24, "gram", 43150.0) in quotes and (22, "gram", 39562.0) in quotes


def test_parsers_reject_implausible_prices_and_missing_dates():
    with pytest.raises(ValueError, match="sanity range"):
        parse_vogue(VOGUE.replace("318,500", "985,000"))
    with pytest.raises(ValueError, match="no effective date"):
        parse_vogue(VOGUE.replace("effective 30.11.2026", ""))
    with pytest.raises(ValueError):
        parse_sujani(SUJANI.replace("39,562", "39").replace("43,150", "43"))


def test_rows_keep_source_date_and_reject_future_dates():
    shop = {"name": "Vogue Jewellers", "url": "https://example.com/rate"}
    rows = to_rows(shop, "2026-11-30", [(22, "pawn_8g", 318500.0)], "2026-12-01T05:00:00+00:00", today=dt.date(2026, 12, 1))
    assert rows[0]["rate_date"] == "2026-11-30" and rows[0]["side"] == "listed" and rows[0]["source_url"] == shop["url"]
    with pytest.raises(ValueError, match="future"):
        to_rows(shop, "2026-12-09", [(22, "pawn_8g", 318500.0)], "now", today=dt.date(2026, 12, 1))
