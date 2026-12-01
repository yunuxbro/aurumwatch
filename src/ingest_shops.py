"""Collect published daily gold rates directly from Sri Lankan jewellers' websites.

Only shops that set and publish their own rate are included. Sites that compute a
"rate" in the browser from an exchange-rate API are deliberately excluded, because
those numbers are not dealer quotes. Each shop is fetched and parsed independently,
so one site changing its layout never blocks the others.
"""

import datetime as dt
import hashlib
import html
import re
import sys

import requests

from ingest_lankabizz import save_quotes

USER_AGENT = "AurumWatchLK/1.0 (+https://aurumwatchlk.vercel.app)"
MIN_PER_8G, MAX_PER_8G = 120_000, 900_000  # sanity bounds for any karat, LKR per 8 g
MONTHS = {name: index for index, name in enumerate(
    ["january", "february", "march", "april", "may", "june", "july",
     "august", "september", "october", "november", "december"], start=1)}


def _text(raw_html):
    without_scripts = re.sub(r"<(script|style)\b.*?</\1>", " ", raw_html, flags=re.S | re.I)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", without_scripts)))


def _amount(text):
    return float(text.replace(",", ""))


def _check(price_per_8g, label):
    if not MIN_PER_8G <= price_per_8g <= MAX_PER_8G:
        raise ValueError(f"{label} price {price_per_8g:,.0f} LKR/8 g is outside the sanity range")


def parse_vogue(raw_html):
    """Vogue Jewellers: 'effective DD.MM.YYYY' and 'NNK Gold ... Rs.318,500' per 8 g."""
    text = _text(raw_html)
    date_match = re.search(r"effective (\d{1,2})\.(\d{1,2})\.(\d{4})", text)
    if not date_match:
        raise ValueError("Vogue page has no effective date")
    day, month, year = (int(part) for part in date_match.groups())
    rate_date = dt.date(year, month, day).isoformat()
    quotes = []
    for karat in (24, 22, 18):
        match = re.search(rf"{karat}K Gold [^R]{{0,60}}Rs\.?\s?([\d,]{{6,9}})", text)
        if match:
            price = _amount(match.group(1))
            _check(price, f"Vogue {karat}K")
            quotes.append((karat, "pawn_8g", price))
    if not quotes:
        raise ValueError("Vogue page has no karat prices")
    return rate_date, quotes


def parse_sujani(raw_html):
    """Sujani Jewellers: meta description 'on 1 December 2026: 22K Rs. 39,562 per gram ... 24K Rs. 43,150 per gram'."""
    meta = re.search(r'<meta[^>]+name="description"[^>]+content="([^"]+)"', raw_html) or \
        re.search(r'content="(Gold rate in Sri Lanka on [^"]+)"', raw_html)
    if not meta:
        raise ValueError("Sujani page has no rate description")
    text = html.unescape(meta.group(1))
    date_match = re.search(r"on (\d{1,2}) ([A-Za-z]+) (\d{4})", text)
    if not date_match or date_match.group(2).lower() not in MONTHS:
        raise ValueError("Sujani description has no date")
    rate_date = dt.date(int(date_match.group(3)), MONTHS[date_match.group(2).lower()], int(date_match.group(1))).isoformat()
    quotes = []
    for karat in (24, 22, 18):
        match = re.search(rf"{karat}K Rs\.?\s?([\d,]{{5,7}}) per gram", text)
        if match:
            per_gram = _amount(match.group(1))
            _check(per_gram * 8, f"Sujani {karat}K")
            quotes.append((karat, "gram", per_gram))
    if not quotes:
        raise ValueError("Sujani description has no karat prices")
    return rate_date, quotes


SHOPS = [
    {"name": "Vogue Jewellers", "url": "https://www.voguejewellers.com/today-gold-rate/", "parse": parse_vogue},
    {"name": "Sujani Jewellers", "url": "https://www.sujanijewellers.com/daily-gold-rate-sri-lanka/", "parse": parse_sujani},
]


def to_rows(shop, rate_date, quotes, observed_at, today=None):
    today = today or dt.date.today()
    if dt.date.fromisoformat(rate_date) > today + dt.timedelta(days=1):
        raise ValueError(f"{shop['name']} rate date {rate_date} is in the future")
    return [{
        "institution": shop["name"],
        "institution_type": "jeweller",
        "commodity": "gold",
        "karat": karat,
        "side": "listed",
        "unit": unit,
        "unit_label": "per 8 g" if unit == "pawn_8g" else "per gram",
        "price_lkr": price,
        "currency": "LKR",
        "rate_date": rate_date,
        "observed_at": observed_at,
        "source_url": shop["url"],
    } for karat, unit, price in quotes]


def main():
    observed_at = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
    saved, failures = 0, []
    for shop in SHOPS:
        try:
            response = requests.get(shop["url"], headers={"User-Agent": USER_AGENT}, timeout=30)
            response.raise_for_status()
            rate_date, quotes = shop["parse"](response.text)
            rows = to_rows(shop, rate_date, quotes, observed_at)
            save_quotes(rows, response.content)
            saved += len(rows)
            digest = hashlib.sha256(response.content).hexdigest()[:10]
            print(f"{shop['name']}: {len(rows)} rates dated {rate_date} (page {digest})")
        except Exception as error:  # noqa: BLE001 - one shop must not block the others
            failures.append(f"{shop['name']}: {error}")
            print(f"{shop['name']}: skipped ({error})", file=sys.stderr)
    if saved == 0:
        raise SystemExit("No shop rates could be collected: " + "; ".join(failures))
    print(f"Saved {saved} shop rates from {len(SHOPS) - len(failures)} of {len(SHOPS)} shops.")


if __name__ == "__main__":
    main()
