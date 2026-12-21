#!/usr/bin/env python3
"""Read-only STAC catalogue discovery; candidates are not provenance proof."""
import csv
import datetime
import json
import os
from pathlib import Path
from urllib.parse import urlencode, urlparse, urljoin
from urllib.request import urlopen

BASE = "https://data.geo.admin.ch/api/stac/v0.9/"
COLLECTIONS = ("ch.swisstopo.swissbuildings3d_3_0",
               "ch.swisstopo.swissalti3d", "ch.swisstopo.swisstlm3d")
# Conservative search envelope, not an official canton boundary.
BBOX = "8.35,47.05,8.75,47.30"

def fetch(url):
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname != "data.geo.admin.ch":
        raise ValueError("Unexpected catalogue host")
    with urlopen(url, timeout=60) as response:
        return json.load(response)

def discover(collection):
    url = BASE + "collections/" + collection + "/items?" + urlencode({"bbox": BBOX, "limit": 100})
    seen = set()
    while url:
        if url in seen or len(seen) >= 200:
            raise RuntimeError("Pagination loop or page limit")
        seen.add(url)
        page = fetch(url)
        for item in page["features"]:
            for key, asset in item.get("assets", {}).items():
                yield {"collection": collection, "item": item["id"],
                       "datetime": item.get("properties", {}).get("datetime"),
                       "asset": key, "href": asset["href"],
                       "type": asset.get("type"), "metadata": item.get("properties", {})}
        links = [link for link in page.get("links", []) if link.get("rel") == "next"]
        if links and links[0].get("method", "GET") != "GET":
            raise RuntimeError("Unsupported pagination method")
        url = urljoin(url, links[0]["href"]) if links else None

def main():
    out = Path("artifacts/source-discovery")
    out.mkdir(parents=True, exist_ok=True)
    rows, errors = [], {}
    for collection in COLLECTIONS:
        try:
            items = list(discover(collection))
            if not items:
                raise RuntimeError("No assets returned")
            rows.extend(items)
        except Exception as exc:
            errors[collection] = str(exc)
    report = {"schema": 1, "commit": os.getenv("GITHUB_SHA"),
              "utc": datetime.datetime.now(datetime.timezone.utc).isoformat(),
              "bbox": BBOX, "status": "catalogue candidates only",
              "collections": COLLECTIONS, "assets": rows, "errors": errors}
    (out / "catalogue.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    fields = ["collection", "item", "datetime", "asset", "href", "type"]
    with (out / "catalogue.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)
    print(f"Assets: {len(rows)}; failed collections: {len(errors)}")
    return int(bool(errors))

if __name__ == "__main__":
    raise SystemExit(main())
