"""Build the compact venue snapshot from attributed sources and reviewed summaries.

Run: python scripts/build-venue.py
Raw, full museum catalogs stay outside the repository; only selected records are retained.
"""
import json
from pathlib import Path
from urllib.parse import urlparse

DATA = Path(__file__).resolve().parents[1] / "src/data/venue"


def build():
    venue = json.loads((DATA / "palace.json").read_text(encoding="utf-8"))
    raw = json.loads((DATA / "sources.json").read_text(encoding="utf-8"))
    registry = {d["id"]: d for d in json.loads((DATA / "datasets.json").read_text(encoding="utf-8"))}
    records = {record["id"]: record for record in raw["records"]}
    assert len(records) == len(raw["records"]), "Duplicate source IDs"
    reviewed = json.loads((DATA / "curation.json").read_text(encoding="utf-8"))
    assert len({item["id"] for item in reviewed}) == len(reviewed), "Duplicate summary IDs"
    snippets = []
    for item in reviewed:
        record = records[item["recordId"]]
        dataset = registry[record["datasetId"]]
        assert record["datasetUrl"] == dataset["url"], item["id"]
        assert record["resourceUrl"] == dataset["resourceUrl"], item["id"]
        assert record["license"] == dataset["license"], item["id"]
        assert len(item["lines"]) == 2 and all(len(line) < 45 for line in item["lines"]), item["id"]
        assert item["evidence"] and all(term in record["description"] for term in item["evidence"]), item["id"]
        assert urlparse(record["url"]).scheme == "https", item["id"]
        attribution = f'{record["name"]}。{record["provider"]}；{record["license"]}；文字經團隊摘要改寫。'
        snippets.append(item | {
            "sourceUrl": record["url"], "attribution": attribution,
            "provider": record["provider"], "datasetUrl": record["datasetUrl"],
            "datasetId": record["datasetId"], "datasetName": record["datasetName"],
            "datasetProvider": record["datasetProvider"], "resourceUrl": record["resourceUrl"],
            "downloadedAt": record["downloadedAt"],
            **({"recordUpdatedAt": record["recordUpdatedAt"]} if record.get("recordUpdatedAt") else {}),
        })
    assert len([item for item in snippets if item["kind"] == "artifact"]) >= 30
    assert len([item for item in snippets if item["kind"] == "fact"]) >= 30
    venue["snippets"] = snippets
    venue["checkedAt"] = raw["checkedAt"]
    (DATA / "palace.json").write_text(json.dumps(venue, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f'Built {len(snippets)} attributed snippets from {len(records)} selected records')


if __name__ == "__main__":
    build()
