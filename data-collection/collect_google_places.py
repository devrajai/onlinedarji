#!/usr/bin/env python3
"""
collect_google_places.py
------------------------
Pull tailor / cobbler shops for a set of localities from Google Maps, using the
OFFICIAL Places API (New). This is the compliant way to use Google data.

WHY THE OFFICIAL API AND NOT A SCRAPER
  Google's Terms prohibit scraping/exporting Maps content (Service Terms 3.2.3
  "No Scraping"), and Justdial's terms prohibit the same. Scraping risks an
  account/IP ban and a legal notice (IT Act s.43/66, contract, DPDP 2023).
  The Places API is the allowed route — but it comes with its own storage rules:
    * you may cache lat/lng for at most 30 consecutive days
    * you may store place_id indefinitely
    * you must NOT store/reshare the rest as your own permanent listings database
  So: use Google as a DISCOVERY SEED (find shops, get place_id, verify on the
  ground), then build your durable database from your own field work + consent.

REQUIREMENTS
  Python 3.8+. Standard library only.
  A Google Cloud project with "Places API (New)" enabled and billing on.
  Export your key as an environment variable — NEVER hardcode it:
      export GOOGLE_MAPS_API_KEY="your-key-here"

COST (list price, USD per 1000 calls; India pricing is lower; free monthly caps)
  Text Search Pro ............... $32   (5,000 free / month)
  Text Search Enterprise ........ $35   (1,000 free / month)
  Place Details Pro ............. $17   (5,000 free / month)
  Place Details Enterprise ...... $20   (1,000 free / month)
  You are billed at the HIGHEST tier among the fields you request, so keep the
  FIELD MASK tight. Rating/review count = Pro. Phone/website = Enterprise.
  A typical seed of a few thousand shops costs a few dollars.

USAGE
  export GOOGLE_MAPS_API_KEY="..."
  python3 collect_google_places.py --queries "tailor in Karol Bagh Delhi" "darzi in Sadar Bazar Delhi"
  python3 collect_google_places.py --queries-file queries.txt --tier pro
"""

import argparse
import csv
import json
import os
import sys
import time
import urllib.error
import urllib.request

SEARCH_URL = "https://places.googleapis.com/v1/places:searchText"

# Field masks by tier. Keep it as tight as the data you actually need.
FIELD_MASKS = {
    "essentials": "places.id,places.displayName,places.formattedAddress,"
                  "places.location,places.businessStatus,nextPageToken",
    "pro": "places.id,places.displayName,places.formattedAddress,places.location,"
           "places.businessStatus,places.rating,places.userRatingCount,"
           "places.primaryType,places.types,nextPageToken",
    "enterprise": "places.id,places.displayName,places.formattedAddress,places.location,"
                  "places.businessStatus,places.rating,places.userRatingCount,"
                  "places.primaryType,places.types,places.nationalPhoneNumber,"
                  "places.internationalPhoneNumber,places.websiteUri,nextPageToken",
}


def api_key():
    key = os.environ.get("GOOGLE_MAPS_API_KEY", "").strip()
    if not key:
        sys.exit('Missing key. Run:  export GOOGLE_MAPS_API_KEY="your-key-here"')
    return key


def search(query, key, field_mask, page_token=None):
    body = {"textQuery": query, "pageSize": 20}
    if page_token:
        body["pageToken"] = page_token
    req = urllib.request.Request(
        SEARCH_URL,
        data=json.dumps(body).encode(),
        headers={
            "Content-Type": "application/json",
            "X-Goog-Api-Key": key,
            "X-Goog-FieldMask": field_mask,
        },
        method="POST",
    )
    try:
        return json.loads(urllib.request.urlopen(req, timeout=60).read().decode())
    except urllib.error.HTTPError as e:
        detail = e.read().decode(errors="replace")
        raise SystemExit(f"Places API error {e.code}: {detail}")


def to_row(p):
    return {
        "place_id": p.get("id", ""),
        "name": (p.get("displayName") or {}).get("text", ""),
        "address": p.get("formattedAddress", ""),
        "phone": p.get("nationalPhoneNumber", ""),
        "intl_phone": p.get("internationalPhoneNumber", ""),
        "website": p.get("websiteUri", ""),
        "rating": p.get("rating", ""),
        "reviews": p.get("userRatingCount", ""),
        "primary_type": p.get("primaryType", ""),
        "business_status": p.get("businessStatus", ""),
        "lat": (p.get("location") or {}).get("latitude", ""),
        "lon": (p.get("location") or {}).get("longitude", ""),
        "source": "google_places",
    }


def main():
    ap = argparse.ArgumentParser(description="Seed a shop list from Google Places API.")
    ap.add_argument("--queries", nargs="*", default=[])
    ap.add_argument("--queries-file", help="text file, one query per line")
    ap.add_argument("--tier", choices=sorted(FIELD_MASKS), default="pro",
                    help="field mask tier: essentials / pro / enterprise")
    ap.add_argument("--out", default="google_places_shops.csv")
    ap.add_argument("--max-pages", type=int, default=3,
                    help="max result pages per query (20 each)")
    args = ap.parse_args()

    queries = list(args.queries)
    if args.queries_file:
        with open(args.queries_file, encoding="utf-8") as f:
            queries += [ln.strip() for ln in f if ln.strip()]
    if not queries:
        ap.error("give --queries or --queries-file")

    key = api_key()
    mask = FIELD_MASKS[args.tier]
    seen, rows = set(), []

    for q in queries:
        print(f"Searching: {q}")
        token, page = None, 0
        while page < args.max_pages:
            res = search(q, key, mask, token)
            for p in res.get("places", []):
                r = to_row(p)
                if r["place_id"] and r["place_id"] not in seen:
                    seen.add(r["place_id"])
                    rows.append(r)
            token = res.get("nextPageToken")
            page += 1
            if not token:
                break
            time.sleep(1)  # be gentle + let the token settle
        print(f"  running total: {len(rows)} unique places")

    fields = ["place_id", "name", "address", "phone", "intl_phone", "website",
              "rating", "reviews", "primary_type", "business_status",
              "lat", "lon", "source"]
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)

    print(f"\nDone. {len(rows)} unique places written to {args.out}")
    print("Reminder: this is a DISCOVERY SEED. Google terms limit how long you may "
          "store lat/lng (30 days) and forbid building a permanent listings DB from "
          "it. Keep place_id, verify shops on the ground, and get owner consent "
          "before publishing their details.")


if __name__ == "__main__":
    main()
