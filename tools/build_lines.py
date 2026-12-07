#!/usr/bin/env python3
"""노선 데이터 생성 — 9개 호선의 역 순서·좌표·구간 길이를 한 파일로 만든다.

입력: `data/source/seoul-metro-line{1..9}.geojson` (공개 GeoJSON 스냅샷, 2015 기준)
      + `data/extensions.json` (원본 스냅샷 이후 개통한 역 — 수기 검증분만)
출력: `assets/lines.js`  (window.SUBWAY_LINES)
      `data/lines.csv`   (사람이 읽는 확인용 목록)

원 세션(2026-07-15)은 서울시 노선도 SVG의 414개 역 좌표를 손으로 매핑해 쓰고 있었고,
그 SVG는 백업에 남아 있지 않았다. 그래서 같은 역할을 하는 좌표·순서 데이터를 공개
GeoJSON 으로 다시 세우고, 구간 길이를 직접 계산해 여행 시간 추정에 쓴다.

사용법:
    python3 tools/build_lines.py           # 재생성
    python3 tools/build_lines.py --check   # 현재 assets/lines.js 와 같은지 확인
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "source"
ASSETS = ROOT / "assets"
DATA = ROOT / "data"

LINE_NAMES = {
    1: "1호선",
    2: "2호선",
    3: "3호선",
    4: "4호선",
    5: "5호선",
    6: "6호선",
    7: "7호선",
    8: "8호선",
    9: "9호선",
}

# 서울교통공사 노선 색(공식 표기와 가까운 값). 접근성 대비를 위해 화면에서는 명도를 조정한다.
LINE_COLORS = {
    1: "#0052A4",
    2: "#00A84D",
    3: "#EF7C1C",
    4: "#00A5DE",
    5: "#996CAC",
    6: "#CD7C2F",
    7: "#747F00",
    8: "#E6186C",
    9: "#BDB092",
}

# 역 간 평균 소요(분) — 정차 시간 포함 추정치. 실제 시각표가 아니라 이동 애니메이션의 속도 기준이다.
MINUTES_PER_SEGMENT = 2.1

# 원본 스냅샷(2015) 이후 개통분. 좌표는 공개 자료에서 확인한 값만 넣는다.
EXTENSIONS = {
    "9": [
        {"name": "삼전", "lat": 37.504738, "lng": 127.088025},
        {"name": "석촌고분", "lat": 37.502558, "lng": 127.097033},
        {"name": "송파나루", "lat": 37.510372, "lng": 127.112216},
        {"name": "한성백제", "lat": 37.516404, "lng": 127.116503},
        {"name": "올림픽공원", "lat": 37.516201, "lng": 127.130923},
        {"name": "둔촌오륜", "lat": 37.519405, "lng": 127.138674},
        {"name": "중앙보훈병원", "lat": 37.52919, "lng": 127.14874},
    ]
}


def haversine_km(a: dict, b: dict) -> float:
    r = 6371.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lng"] - a["lng"])
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def load_line(num: int) -> list[dict]:
    path = SOURCE / f"seoul-metro-line{num}.geojson"
    payload = json.loads(path.read_text(encoding="utf-8"))
    stations = []
    for feature in payload["features"]:
        lng, lat = feature["geometry"]["coordinates"][:2]
        props = feature["properties"]
        stations.append(
            {
                "name": props["station_name"],
                "code": props.get("station_fr_code", ""),
                "lat": round(lat, 6),
                "lng": round(lng, 6),
            }
        )
    for extra in EXTENSIONS.get(str(num), []):
        if not any(s["name"] == extra["name"] for s in stations):
            stations.append(dict(extra, code=""))
    return stations


def build() -> dict:
    lines = []
    for num in range(1, 10):
        stations = load_line(num)
        segments = []
        for i in range(len(stations) - 1):
            segments.append(round(haversine_km(stations[i], stations[i + 1]), 3))
        # 분기(지선)로 끊기는 지점: 좌표가 같거나(0km) 실제보다 크게 벌어지는 구간
        breaks = [i for i, km in enumerate(segments) if km == 0 or km >= 8]
        sections = []
        start = 0
        for b in breaks:
            if b >= start:
                sections.append({"start": start, "end": b})
            start = b + 1
        if start <= len(stations) - 1:
            sections.append({"start": start, "end": len(stations) - 1})
        valid_km = [km for i, km in enumerate(segments) if i not in breaks]
        lines.append(
            {
                "no": num,
                "name": LINE_NAMES[num],
                "color": LINE_COLORS[num],
                "stations": stations,
                "segmentsKm": segments,
                "breaks": breaks,
                "sections": sections,
                "lengthKm": round(sum(valid_km), 2),
                "minutes": round(len(valid_km) * MINUTES_PER_SEGMENT),
            }
        )
    stations_total = sum(len(line["stations"]) for line in lines)
    return {
        "meta": {
            "generatedBy": "tools/build_lines.py",
            "sourceVintage": "2015 GeoJSON + 수기 검증 개통분(9호선 3단계)",
            "lineCount": len(lines),
            "stationCount": stations_total,
            "minutesPerSegment": MINUTES_PER_SEGMENT,
        },
        "lines": lines,
    }


def write_outputs(payload: dict) -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    text = (
        "/* 자동 생성 — tools/build_lines.py. 직접 고치지 마세요. */\n"
        "window.SUBWAY_LINES = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    (ASSETS / "lines.js").write_text(text, encoding="utf-8")

    DATA.mkdir(parents=True, exist_ok=True)
    with (DATA / "lines.csv").open("w", encoding="utf-8-sig", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(["호선", "순번", "역명", "역코드", "위도", "경도", "다음역까지_km", "분기"])
        for line in payload["lines"]:
            for i, st in enumerate(line["stations"]):
                nxt = line["segmentsKm"][i] if i < len(line["segmentsKm"]) else ""
                writer.writerow(
                    [line["name"], i + 1, st["name"], st["code"], st["lat"], st["lng"], nxt, "예" if i in line["breaks"] else ""]
                )


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    payload = build()
    path = ASSETS / "lines.js"
    before = path.read_text(encoding="utf-8") if path.exists() else ""
    write_outputs(payload)
    after = path.read_text(encoding="utf-8")
    meta = payload["meta"]
    print(f"노선 {meta['lineCount']}개 · 역 {meta['stationCount']}개")
    if args.check:
        print("lines.js 변화:", "없음(동일)" if before == after else "있음(재생성됨)")
    for line in payload["lines"]:
        print(f"  {line['name']}: {len(line['stations'])}역 · {line['lengthKm']}km · 약 {line['minutes']}분")
    return 0


if __name__ == "__main__":
    sys.exit(main())
