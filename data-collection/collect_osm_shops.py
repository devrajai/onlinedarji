#!/usr/bin/env python3
"""
collect_osm_shops.py
--------------------
Pull tailor + cobbler shops for a city from OpenStreetMap via the Overpass API.

WHY THIS SOURCE
  OpenStreetMap data is open (ODbL licence): free to use, free to store, free to
  publish, no scraping problem. It is a good FREE SEED list. Coverage in Indian
  cities is patchy, so expect a few dozen to a few hundred rows per big city, not
  thousands. Treat it as a starting skeleton, then verify on the ground.

REQUIREMENTS
  Python 3.8+. No pip installs needed (uses only the standard library).

USAGE
  python3 collect_osm_shops.py --city delhi
  python3 collect_osm_shops.py --bbox 28.40 76.84 28.88 77.35 --out my_area.csv
  python3 collect_osm_shops.py --city mumbai --tags craft=tailor shop=tailor

LICENCE NOTE
  Output is derived from OpenStreetMap contributors, ODbL. If you publish it,
  credit "© OpenStreetMap contributors" and keep it share-alike.

NOTE
  Run this from a normal machine / cloud VM. Some corporate or sandbox networks
  block overpass-api.de; the script tries several mirrors automatically.
"""

import argparse
import csv
import json
import sys
import time
import urllib.parse
import urllib.request

# Rough bounding boxes (south, west, north, east) — widen if you need the suburbs.
CITY_BBOX = {
    "delhi":     (28.40, 76.84, 28.88, 77.35),
    "mumbai":    (18.89, 72.77, 19.28, 72.99),
    "bengaluru": (12.83, 77.46, 13.14, 77.78),
    "hyderabad": (17.25, 78.28, 17.55, 78.60),
    "chennai":   (12.90, 80.15, 13.20, 80.32),
    "kolkata":   (22.45, 88.24, 22.65, 88.45),
    "pune":      (18.42, 73.75, 18.63, 73.98),
    "jaipur":    (26.75, 75.70, 26.99, 75.90),
    "lucknow":   (26.75, 80.82, 26.95, 81.05),
    "indore":    (22.63, 75.78, 22.80, 75.95),
    "ahmedabad": (22.94, 72.50, 23.10, 72.68),
    "surat":     (21.12, 72.74, 21.28, 72.92),
}

# OSM tags that describe tailoring / shoe repair.
DEFAULT_TAGS = [
    ("craft", "tailor"),      # clothes made / altered
    ("shop", "tailor"),
    ("craft", "dressmaker"),
    ("craft", "shoemaker"),   # shoes made / repaired
    ("shop", "shoe_repair"),
]

# Public Overpass mirrors, tried in order.
MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.osm.jp/api/interpreter",
]


def build_query(bbox, tags):
    s, w, n, e = bbox
    parts = []
    for k, v in tags:
        parts.append(f'  nwr["{k}"="{v}"]({s},{w},{n},{e});')
    body = "\n".join(parts)
    return f"[out:json][timeout:120];\n(\n{body}\n);\nout center tags;"


def run_overpass(query):
    data = urllib.parse.urlencode({"data": query}).encode()
    last_err = None
    for url in MIRRORS:
        try:
            req = urllib.request.Request(
                url, data=data,
                headers={"User-Agent": "mohalla-shop-map/0.1 (local data collection)"},
            )
            raw = urllib.request.urlopen(req, timeout=150).read().decode()
            return json.loads(raw)
        except Exception as exc:  # noqa: BLE001 - report and try next mirror
            last_err = f"{url}: {type(exc).__name__}: {exc}"
            print(f"  mirror failed -> {last_err}", file=sys.stderr)
            time.sleep(2)
    raise SystemExit(
        "All Overpass mirrors failed. Last error:\n  " + str(last_err) +
        "\n\nIf your network blocks Overpass, run this on a different machine, or "
        "use the free web tool at https://overpass-turbo.eu and export CSV."
    )


def row_from(element):
    t = element.get("tags", {})
    lat = element.get("lat") or (element.get("center") or {}).get("lat")
    lon = element.get("lon") or (element.get("center") or {}).get("lon")
    kind = t.get("craft") or t.get("shop") or ""
    addr = " ".join(filter(None, [
        t.get("addr:housenumber", ""),
        t.get("addr:street", ""),
        t.get("addr:suburb", ""),
        t.get("addr:city", ""),
    ]))
    return {
        "osm_id": f'{element.get("type","")}/{element.get("id","")}',
        "name": t.get("name", ""),
        "type": kind,
        "phone": t.get("phone") or t.get("contact:phone", ""),
        "website": t.get("website") or t.get("contact:website", ""),
        "opening_hours": t.get("opening_hours", ""),
        "address": addr,
        "lat": lat,
        "lon": lon,
        "source": "openstreetmap",
    }


def main():
    ap = argparse.ArgumentParser(description="Collect tailor/cobbler shops from OSM.")
    ap.add_argument("--city", choices=sorted(CITY_BBOX), help="predefined city bbox")
    ap.add_argument("--bbox", nargs=4, type=float, metavar=("S", "W", "N", "E"),
                    help="custom bounding box")
    ap.add_argument("--out", default=None, help="output CSV path")
    ap.add_argument("--tags", nargs="*", default=None,
                    help="override tags as key=value pairs, e.g. craft=tailor shop=tailor")
    args = ap.parse_args()

    if args.bbox:
        bbox = tuple(args.bbox)
        label = "custom"
    elif args.city:
        bbox = CITY_BBOX[args.city]
        label = args.city
    else:
        ap.error("give --city or --bbox")

    tags = DEFAULT_TAGS
    if args.tags:
        tags = []
        for kv in args.tags:
            k, _, v = kv.partition("=")
            tags.append((k, v))

    out = args.out or f"osm_shops_{label}.csv"

    print(f"Querying Overpass for {label} {bbox} ...")
    payload = run_overpass(build_query(bbox, tags))
    elements = payload.get("elements", [])
    rows = [row_from(e) for e in elements]

    # de-duplicate by osm id
    seen, deduped = set(), []
    for r in rows:
        if r["osm_id"] not in seen:
            seen.add(r["osm_id"])
            deduped.append(r)

    fields = ["osm_id", "name", "type", "phone", "website", "opening_hours",
              "address", "lat", "lon", "source"]
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(deduped)

    named = sum(1 for r in deduped if r["name"])
    withphone = sum(1 for r in deduped if r["phone"])
    print(f"\nDone. {len(deduped)} rows written to {out}")
    print(f"  with a name : {named}")
    print(f"  with a phone: {withphone}")
    print("\nReminder: © OpenStreetMap contributors (ODbL). Verify on the ground "
          "before publishing — many rows lack a phone number.")


if __name__ == "__main__":
    main()
