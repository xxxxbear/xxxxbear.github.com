#!/usr/bin/env python3
"""Fetch running activities from Garmin Personal API → data/recent-runs.json (stdlib only)."""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
OUT_PATHS = [
    os.path.join(ROOT, "assets", "recent-runs.json"),
    os.path.join(ROOT, "data", "recent-runs.json"),
]
PAGE_SIZE = 20
ACTIVITY_TYPE = os.environ.get("GARMIN_ACTIVITY_TYPE", "running")
RUN_DAYS = int(os.environ.get("GARMIN_RUN_DAYS", "365"))
RUN_MAX = int(os.environ.get("GARMIN_RUN_MAX", "200"))
FETCH_DETAIL = os.environ.get("GARMIN_FETCH_DETAIL", "1").strip() not in ("0", "false", "False")
DETAIL_SLEEP = float(os.environ.get("GARMIN_DETAIL_SLEEP", "0.15"))


def resolve_base() -> str:
    override = os.environ.get("GARMIN_API_BASE", "").strip().rstrip("/")
    if override:
        return override
    region = os.environ.get("GARMIN_REGION", "com").strip().lower()
    if region in ("cn", "china", "zh", "chinese"):
        return "https://personal.connectapi.garmin.cn"
    return "https://personal.connectapi.garmin.com"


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


def parse_start_parts(start_local) -> tuple[str | None, str | None, int | None, int | None, int | None]:
    date_str = time_str = None
    y = mo = d = None
    if isinstance(start_local, str) and len(start_local) >= 10:
        date_str = start_local[:10]
        try:
            parts = date_str.split("-")
            y, mo, d = int(parts[0]), int(parts[1]), int(parts[2])
        except (ValueError, IndexError):
            pass
        if len(start_local) >= 19:
            time_str = start_local[11:19]
    return date_str, time_str, y, mo, d


def duration_seconds(duration) -> float | None:
    if duration is None:
        return None
    sec = float(duration)
    if sec > 86400:
        sec /= 1000.0
    return sec


class Client:
    def __init__(self, base: str, token: str):
        self.base = base
        self.token = token

    def request(self, method: str, path: str, query: dict | None = None) -> bytes:
        url = self.base + path
        if query:
            url += "?" + urllib.parse.urlencode(query)
        headers = {
            "Authorization": f"Bearer {self.token}",
            "Accept": "application/json",
        }
        req = urllib.request.Request(url, method=method, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=60) as resp:
                return resp.read()
        except urllib.error.HTTPError:
            raise
        except urllib.error.URLError as e:
            raise RuntimeError(f"Network error for {url}: {e}") from e

    def search_activities(self, start: int, limit: int, start_date: str, end_date: str) -> list[dict]:
        raw = self.request(
            "GET",
            "/activitylist-service/activities/search/activities",
            {
                "start": start,
                "limit": limit,
                "startDate": start_date,
                "endDate": end_date,
                "activityType": ACTIVITY_TYPE,
            },
        )
        parsed = json.loads(raw.decode("utf-8"))
        if isinstance(parsed, list):
            return [x for x in parsed if isinstance(x, dict)]
        items = parsed.get("activities") if isinstance(parsed, dict) else None
        return [x for x in (items or []) if isinstance(x, dict)]

    def activity_detail(self, activity_id: int) -> dict | None:
        try:
            raw = self.request("GET", f"/activity-service/activity/{activity_id}")
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else None
        except urllib.error.HTTPError as e:
            print(f"Detail HTTP {e.code} for activity {activity_id}", file=sys.stderr)
            return None


def obtain_token(base: str, api_key: str) -> str:
    token_url = f"{base}/personalapitoken-service/personal-api/personal-api-key/token"
    req = urllib.request.Request(
        token_url,
        method="POST",
        headers={"Authorization": f"ApiKey {api_key}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            token = resp.read().decode("utf-8", errors="replace").strip()
    except urllib.error.HTTPError as e:
        body = e.read()[:500].decode("utf-8", errors="replace")
        print(f"Token HTTP {e.code} from {token_url}: {body}", file=sys.stderr)
        if ".garmin.com" in base and e.code in (401, 403, 404, 526):
            print(
                "Hint: Key region must match GARMIN_REGION (cn vs com).",
                file=sys.stderr,
            )
        raise SystemExit(1) from e
    if not token.startswith("eyJ"):
        print(f"Unexpected token response: {token[:80]!r}", file=sys.stderr)
        raise SystemExit(1)
    return token


def collect_activities(client: Client, start_date: date, end_date: date) -> list[dict]:
    start_s = start_date.isoformat()
    end_s = end_date.isoformat()
    all_items: list[dict] = []
    offset = 0
    while len(all_items) < RUN_MAX:
        page_limit = min(PAGE_SIZE, RUN_MAX - len(all_items))
        batch = client.search_activities(offset, page_limit, start_s, end_s)
        print(f"Fetched {len(batch)} activities (offset={offset})", file=sys.stderr)
        if not batch:
            break
        all_items.extend(batch)
        if len(batch) < page_limit:
            break
        offset += len(batch)
    return all_items


def build_run_record(a: dict, detail: dict | None) -> dict:
    start_local = pick(a, ["startTimeLocal", "beginTimestamp", "startTime"])
    date_str, time_str, y, mo, d = parse_start_parts(start_local)
    distance_m = pick(a, ["distance", "sumDistance"])
    if detail:
        distance_m = distance_m or pick(detail, ["distance", "sumDistance"])
    duration = pick(a, ["duration", "movingDuration", "elapsedDuration"])
    if detail:
        duration = duration or pick(detail, ["duration", "movingDuration", "elapsedDuration"])
    duration_sec = duration_seconds(duration)
    avg_hr = pick(a, ["averageHR", "avgHr", "averageHeartRate"])
    if detail:
        avg_hr = avg_hr or pick(detail, ["averageHR", "avgHr", "averageHeartRate"])
    act_id = pick(a, ["activityId", "activityID", "id"])

    return {
        "id": act_id,
        "name": str(pick(a, ["activityName", "name"]) or (detail or {}).get("activityName") or "跑步"),
        "date": date_str,
        "timeLocal": time_str,
        "year": y,
        "month": mo,
        "day": d,
        "distanceKm": km_from_m(distance_m),
        "durationMin": round(duration_sec / 60.0, 1) if duration_sec else None,
        "pace": pace_str(distance_m, duration_sec),
        "avgHr": int(avg_hr) if avg_hr is not None else None,
        "list": a,
        "detail": detail,
    }


def main() -> int:
    base = resolve_base()
    print(f"Garmin API base: {base}", file=sys.stderr)

    api_key = os.environ.get("GARMIN_PERSONAL_API_KEY", "").strip()
    if not api_key:
        print("GARMIN_PERSONAL_API_KEY is not set.", file=sys.stderr)
        return 1

    token = obtain_token(base, api_key)
    client = Client(base, token)

    end_date = date.today()
    start_date = end_date - timedelta(days=max(1, RUN_DAYS))
    print(
        f"Range {start_date} .. {end_date}, max {RUN_MAX}, detail={FETCH_DETAIL}",
        file=sys.stderr,
    )

    try:
        items = collect_activities(client, start_date, end_date)
    except urllib.error.HTTPError as e:
        body = e.read()[:500].decode("utf-8", errors="replace")
        print(f"Activities HTTP {e.code}: {body}", file=sys.stderr)
        return 1
    except RuntimeError as e:
        print(str(e), file=sys.stderr)
        return 1

    runs = []
    for i, a in enumerate(items):
        act_id = pick(a, ["activityId", "activityID", "id"])
        detail = None
        if FETCH_DETAIL and act_id is not None:
            try:
                detail = client.activity_detail(int(act_id))
            except (ValueError, TypeError):
                detail = None
            if DETAIL_SLEEP > 0 and i + 1 < len(items):
                time.sleep(DETAIL_SLEEP)

        runs.append(build_run_record(a, detail))

    runs.sort(key=lambda r: (r.get("date") or "", r.get("timeLocal") or ""), reverse=True)

    payload = {
        "updatedAt": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "garmin-connect-personal-api",
        "apiBase": base,
        "activityFilter": ACTIVITY_TYPE,
        "rangeStart": start_date.isoformat(),
        "rangeEnd": end_date.isoformat(),
        "total": len(runs),
        "runs": runs,
    }

    text = json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    for out_path in OUT_PATHS:
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"Wrote {len(runs)} run(s) to {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())