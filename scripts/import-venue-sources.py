"""Import selected records from the registered government open-data resources.

python scripts/import-venue-sources.py --museum-dir PATH --tourism-file PATH
The museum directory must contain the five JSON filenames in datasets.json.
Large downloaded catalogs remain outside the repository and frontend bundle.
"""
import argparse
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "src/data/venue"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--museum-dir", type=Path, required=True)
    parser.add_argument("--tourism-file", type=Path, required=True)
    args = parser.parse_args()
    registry = read_json(DATA / "datasets.json")
    snapshot = read_json(DATA / "sources.json")
    museum = {}
    for dataset in registry:
        if dataset["provider"] != "國立故宮博物院":
            continue
        for record in read_json(args.museum_dir / dataset["filename"]):
            museum[record["identifier"]] = (record, dataset)
    tourism = {
        record["AttractionID"]: record
        for record in read_json(args.tourism_file)["Attractions"]
    }
    attraction_dataset = next(d for d in registry if d["id"] == "7777")
    for selected in snapshot["records"]:
        if selected["id"].startswith("Attraction_"):
            raw = tourism[selected["id"]]
            dataset = attraction_dataset
            selected.update(name=raw["AttractionName"], description=raw["Description"],
                            recordUpdatedAt=raw["UpdateTime"])
        else:
            raw, dataset = museum[selected["id"]]
            selected.update(name=raw["name"], category=raw["category"], era=raw["era"],
                            description=raw["desc"], url=raw["url"])
        selected.update(datasetId=dataset["id"], datasetName=dataset["name"],
                        datasetProvider=dataset["provider"], datasetUrl=dataset["url"],
                        resourceUrl=dataset["resourceUrl"], license=dataset["license"])
    (DATA / "sources.json").write_text(
        json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f'Imported {len(snapshot["records"])} selected records from {len(registry)} datasets')


if __name__ == "__main__":
    main()
