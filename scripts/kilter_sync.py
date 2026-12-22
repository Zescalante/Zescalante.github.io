"""Build data/kilter.json for the climbing section (assets/js/kilter.js).

Sends up to 2026-03-13 come from data/kilter_history.json (the old Aurora app's export,
fixed). Sends from 2026-03-14 on are pulled from the new Kilter app with BoardLib.

Each send is {"date": "YYYY-MM-DD", "grade": "V5"}: your own grade where you rated
the climb, otherwise the community grade. Climb names, comments and tries are not
written, since this repo is public.

Usage:
  KILTER_EMAIL=... KILTER_PASSWORD=... python scripts/kilter_sync.py
  python scripts/kilter_sync.py --from-csv kilter_new.csv   # offline, from a BoardLib CSV
"""
import argparse
import csv
import datetime
import json
import os
import pathlib
import sys
from zoneinfo import ZoneInfo

ROOT = pathlib.Path(__file__).resolve().parent.parent
HISTORY = ROOT / "data" / "kilter_history.json"
OUT = ROOT / "data" / "kilter.json"
CUTOFF = datetime.date(2026, 3, 14)
TZ = ZoneInfo("America/New_York")


def v_grade(entry):
    grade = entry.get("logged_grade") or entry.get("displayed_grade")
    if not grade:
        return None
    v = str(grade).split("/")[-1].strip().upper()  # "7A+/V7" -> "V7"
    return v if v.startswith("V") else None


def is_true(value):
    return value is True or str(value).strip().lower() == "true"


def as_date(value):
    if isinstance(value, datetime.datetime):
        return value.date()
    return datetime.date.fromisoformat(str(value)[:10])


def pull_entries():
    email = os.environ.get("KILTER_EMAIL")
    password = os.environ.get("KILTER_PASSWORD")
    if not email or not password:
        sys.exit("Set KILTER_EMAIL and KILTER_PASSWORD.")
    import boardlib.api.kilter as kilter
    return list(kilter.logbook_entries("kilter", email, password, tz=TZ))


def read_csv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--from-csv", help="use a BoardLib logbook CSV instead of logging in")
    args = parser.parse_args()

    entries = read_csv(args.from_csv) if args.from_csv else pull_entries()
    new = []
    for e in entries:
        if not is_true(e.get("is_ascent")):
            continue
        day = as_date(e["date"])
        grade = v_grade(e)
        if day >= CUTOFF and grade:
            new.append({"date": day.isoformat(), "grade": grade})
    if not new:
        # An empty pull most likely means the API changed: fail rather than erase sends.
        sys.exit("No sends since 2026-03-14 came back from Kilter; leaving data/kilter.json as it is.")

    history = json.loads(HISTORY.read_text())["sends"]
    sends = sorted(history + new, key=lambda s: s["date"])
    data = {"updated": datetime.datetime.now(TZ).date().isoformat(), "sends": sends}

    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    if old.get("sends") == sends:
        print(f"No new sends ({len(sends)} total); nothing to write.")
        return
    OUT.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"Wrote {len(sends)} sends ({len(new)} from the new app) to {OUT.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
