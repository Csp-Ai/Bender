"""Summarize archive coverage without extrapolating missing contract history."""
from __future__ import annotations

import argparse
import json
from collections import Counter, defaultdict
from pathlib import Path
from datetime import date, timedelta

from .history import utc_time


def audit(root, *, from_date=None, to_date=None):
    root = Path(root)
    inventory = defaultdict(list)
    completed_days = defaultdict(dict)
    if (from_date is None) != (to_date is None):
        raise ValueError('Both UTC date bounds are required')
    if from_date is not None:
        start, end = date.fromisoformat(from_date), date.fromisoformat(to_date)
        if end < start or (end-start).days > 365:
            raise ValueError('Date range must be 0 to 365 days')
        expected = [(start+timedelta(days=i)).isoformat() for i in range((end-start).days+1)]
    else:
        expected = None
    for path in sorted(root.glob("*/????-??-??/manifest.json")):
        from .integrity import verify_day_archive
        manifest = verify_day_archive(path.parent)
        venue = manifest.get("venue")
        if venue not in ("us", "international"):
            continue
        data_path = path.parent / "markets.jsonl"
        if not data_path.exists():
            raise ValueError("Manifest missing normalized file: " + str(path))
        records = [json.loads(x) for x in data_path.read_text(encoding="utf-8").splitlines() if x.strip()]
        if len(records) != manifest.get("matching_contracts"):
            raise ValueError("Manifest count mismatch: " + str(path))
        day = manifest["utc_day"]
        if expected is not None and day not in expected:
            continue
        completed_days[venue][day] = len(records)
        inventory[venue].extend(records)
    output = {}
    for venue, items in sorted(inventory.items()):
        by_horizon = {}
        for horizon in (5, 15):
            rows = [r for r in items if r.get("interval_minutes") == horizon]
            ids = {(r.get("venue"), r.get("market_id")) for r in rows}
            if len(ids) != len(rows):
                raise ValueError("Duplicate market IDs across daily files")
            valid = [utc_time(r.get("starts_at")) for r in rows]
            end_times = [utc_time(r.get("ends_at")) for r in rows]
            by_horizon[str(horizon)] = {
                "observed_market_records": len(rows),
                "verified_start_timestamp_count": sum(x is not None for x in valid),
                "verified_resolutions": sum(r.get("outcome_status") == "verified" and r.get("verified_outcome") in ("UP", "DOWN") for r in rows),
                "first_observed_end": min((x.isoformat() for x in end_times if x), default=None),
                "last_observed_end": max((x.isoformat() for x in end_times if x), default=None),
                "completeness": "not_verified",
                "executable_quote_coverage": "not_collected",
            }
        output[venue] = by_horizon
    day_coverage = {}
    for venue in ("us", "international"):
        days = completed_days[venue]
        checkpoints = sorted(p.name for p in (root / venue).glob("????-??-??")
                             if p.is_dir() and (p / "checkpoints").is_dir() and not (p / "manifest.json").exists()
                             and (expected is None or p.name in expected))
        day_coverage[venue] = {
            "verified_manifest_days": sorted(days),
            "zero_matching_record_days": sorted(d for d, count in days.items() if count == 0),
            "incomplete_checkpoint_days": checkpoints,
            "missing_manifest_days": [d for d in expected if d not in days] if expected is not None else None,
            "query_completeness": "not_verified",
        }
    return {
        "requested_utc_range": {"from": from_date, "to": to_date} if expected is not None else None,
        "day_coverage": day_coverage,
        "venue_coverage": output,
        "warning": "This counts only records successfully downloaded through configured source filters. Missing records, undiscovered dates, and source publication gaps are not resolved."
    }


def main():
    parser = argparse.ArgumentParser(description="Audit Bender contract metadata coverage")
    parser.add_argument("--input", default="research-data")
    parser.add_argument("--from-date", help="Inclusive UTC YYYY-MM-DD")
    parser.add_argument("--to-date", help="Inclusive UTC YYYY-MM-DD")
    args = parser.parse_args()
    print(json.dumps(audit(args.input, from_date=args.from_date, to_date=args.to_date), sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
