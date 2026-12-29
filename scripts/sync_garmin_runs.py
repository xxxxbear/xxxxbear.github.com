#!/usr/bin/env python3
"""Fetch recent runs from Garmin Personal API and write data/recent-runs.json (stdlib only)."""
from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

BASE = "https://personal.connectapi.garmin.com"
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "recent-runs.json")
LIMIT = int(os.environ.get("GARMIN_RUN_LIMIT", "5"))
ACTIVITY_TYPE = os.environ.get("GARMIN_ACTIVITY_TYPE", "running")


def pick(row: dict, keys: list[str]):
    for k in keys:
        if k in row and row[k] not in (None, ""):
            return row[k]
    return None


def km_from_m(m) -> float | None:
    if m is None:
        return None
    v = float(m)
    if v <= 0:
        return None
    return round(v / 1000.0, 2)


def pace_str(distance_m, duration_sec) -> str | None:
    if distance_m is None or duration_sec is None:
        return None
    d, s = float(distance_m), float(duration_sec)
    if d <= 0 or s <= 0:
        return None
    pace = s / (d / 1000.0)
    mins = int(pace // 60)
    secs = int(round(pace % 60))
    if secs == 60:
        mins += 1
        secs = 0
    return f"{mins}:{secs:02d}"


def http(method: str, url: str, headers: dict, body: bytes | None = None) -> bytes:
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=60) as resp:
        return resp.read()


def main() -> int:
    api_key = os.environ.get("GARMIN_PERSONAL_API_KEY", "").strip()
    if not api_key:
        print("GARMIN_PERSONAL_API_KEY is not set", file=sys.stderr)
        return 1

    try:
        token = http(
            "POST",
            f"{BASE}/personalapitoken-service/personal-api/personal-api-key/token",
            {"Authorization": f"ApiKey {api_key}"},
        ).decode("utf-8", errors="replace").strip()
    except urllib.error.HTTPError as e:
        print(f"Token HTTP {e.code}: {e.read()[:300]!r}", file=sys.stderr)
        return 1

    if not token.startswith("eyJ"):
        print("Unexpected token response", file=sys.stderr)
        return 1

    q = urllib.parse.urlencode(
        {"start": 0, "limit": max(1, min(LIMIT, 20)), "activityType": ACTIVITY_TYPE}
    )
    try:
        raw = http(
            "GET",
            f"{BASE}/activitylist-service/activities/search/activities?{q}",
            {
                "Authorization": f"Bearer {token}",
                "Accept": "application/json",
            },
        )
    except urllib.error.HTTPError as e:
        print(f"Activities HTTP {e.code}: {e.read()[:300]!r}", file=sys.stderr)
        return 1

    parsed = json.loads(raw.decode("utf-8"))
    items = parsed if isinstance(parsed, list) else parsed.get("activities") or []

    runs = []
    for a in items:
        if not isinstance(a, dict):
            continue
        start_local = pick(a, ["startTimeLocal", "beginTimestamp", "startTime"])
        date_str = time_str = None
        if isinstance(start_local, str) and len(start_local) >= 10:
            date_str = start_local[:10]
            if len(start_local) >= 19:
                time_str = start_local[11:19]

        distance_m = pick(a, ["distance", "sumDistance"])
        duration = pick(a, ["duration", "movingDuration", "elapsedDuration"])
        duration_sec = float(duration) if duration is not None else None
        if duration_sec is not None and duration_sec > 86400:
            duration_sec /= 1000.0

        avg_hr = pick(a, ["averageHR", "avgHr", "averageHeartRate"])

        runs.append(
            {
                "id": pick(a, ["activityId", "activityID", "id"]),
                "name": str(pick(a, ["activityName", "name"]) or "跑步"),
                "date": date_str,
                "timeLocal": time_str,
                "distanceKm": km_from_m(distance_m),
                "durationMin": round(duration_sec / 60.0, 1) if duration_sec else None,
                "pace": pace_str(distance_m, duration_sec),
                "avgHr": int(avg_hr) if avg_hr is not None else None,
            }
        )

    payload = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "garmin-connect-personal-api",
        "activityFilter": ACTIVITY_TYPE,
        "runs": runs,
    }

    out_path = os.path.normpath(OUT)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, ensure_ascii=False, indent=2)
        f.write("\n")

    print(f"Wrote {len(runs)} run(s) to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())