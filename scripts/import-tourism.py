"""Extract the reviewed 24-record POC from dataset 7777 (stdlib only).

Usage: python scripts/import-tourism.py ../tmp/tourism/raw/AttractionList.json --downloaded-at 2026-10-02
Download/extract the official ZIP separately; raw data is not bundled or committed.
"""
import argparse
import hashlib
import json
import re
from pathlib import Path

SELECTION = [
    ("379000000A_000019", {"culture": "中華藝術寶藏"}),
    ("379000000A_000023", {"culture": "國家音樂廳"}),
    ("379000000A_000068", {"culture": "古典三進四合院"}),
    ("379000000A_000010", {"nature": "後火山活動"}),
    ("379000000A_000185", {"nature": "天然生態樂園"}),
    ("379000000A_000190", {"nature": "自然水池", "leisure": "露天音樂舞台"}),
    ("379000000A_000211", {"leisure": "動物種類"}),
    ("379000000A_000422", {"leisure": "纜車系統"}),
    ("382000000A_109607", {"culture": "考古博物館"}),
    ("382000000A_109616", {"culture": "陶瓷專業博物館"}),
    ("382000000A_109672", {"culture": "古老的建築"}),
    ("382000000A_109735", {"nature": "海蝕"}),
    ("382000000A_109612", {"nature": "瀑布與地質奇觀"}),
    ("382000000A_109613", {"nature": "湖光山色", "leisure": "風景區"}),
    ("382000000A_109658", {"leisure": "熱鬧商店"}),
    ("382000000A_403100", {"leisure": "兒童共融式遊戲場"}),
    ("387000000A_000942", {"culture": "專業劇場"}),
    ("387000000A_000028", {"culture": "1903年", "leisure": "遊樂設施"}),
    ("387000000A_000130", {"culture": "廢棄鐵道", "leisure": "自行車專用道"}),
    ("387000000A_000054", {"nature": "生態保育區"}),
    ("387000000A_000158", {"nature": "植物生態展示區"}),
    ("387000000A_001998", {"nature": "動植物"}),
    ("387000000A_000089", {"leisure": "自行車道"}),
    ("387000000A_000418", {"leisure": "動手操作學習"}),
]

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("--downloaded-at", required=True)
args = parser.parse_args()
raw = args.source.read_bytes()
source = json.loads(raw.decode("utf-8-sig"))
assert isinstance(source.get("Attractions"), list), "Unexpected official schema"
by_id = {row["AttractionID"]: row for row in source["Attractions"]}
records = []
for suffix, evidence in SELECTION:
    row = by_id["Attraction_" + suffix]
    desc = re.sub(r"\s+", " ", row.get("Description") or "").strip()
    for word in evidence.values():
        assert word in desc or word in row["AttractionName"], (suffix, word)
    assert row["PostalAddress"]["City"] in ["臺北市", "新北市", "臺中市"]
    assert "封閉" not in row["AttractionName"]
    summary = re.split(r"(?<=[。！])", desc)[0]
    if suffix == "379000000A_000068":
        summary = next(s for s in re.split(r"(?<=[。！])", desc) if "古典三進四合院" in s)
    records.append(dict(
        id=row["AttractionID"], name=row["AttractionName"],
        city=row["PostalAddress"]["City"], summary=summary,
        description=desc, latitude=row.get("PositionLat"), longitude=row.get("PositionLon"),
        officialClasses=row.get("AttractionClasses", []), tags=list(evidence), tagEvidence=evidence,
        websiteUrl=row.get("WebsiteURL") or None, mapUrls=row.get("MapURLs", []),
        updatedAt=row.get("UpdateTime") or None,
    ))
output = dict(metadata=dict(
    dataset="景點－觀光資訊資料庫", datasetId="7777", provider="交通部觀光署",
    sourceUrl="https://data.gov.tw/dataset/7777",
    resourceUrl="https://media.taiwan.net.tw/XMLReleaseAll_public/v2.0/Zh_tw/Attraction-json.zip",
    license="政府資料開放授權條款第1版", downloadedAt=args.downloaded_at,
    officialFeedUpdatedAt=source.get("UpdateTime"), sourceSha256=hashlib.sha256(raw).hexdigest(),
    sourceRecordCount=len(source["Attractions"]), language=source.get("Language"),
    tagging="團隊依官方描述／名稱整理的衍生標籤；分類代碼保留原值，不推測其語意。",
), attractions=records)
target = Path(__file__).resolve().parents[1] / "src/data/tourism/snapshot.json"
target.parent.mkdir(parents=True, exist_ok=True)
target.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"Generated {len(records)} attractions: {target}")
