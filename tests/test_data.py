#!/usr/bin/env python3
"""노선 데이터 계약 검사 (표준 라이브러리만).

    python3 -m unittest discover -s tests -v
"""

import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINES_JS = (ROOT / "assets" / "lines.js").read_text(encoding="utf-8")
HTML = (ROOT / "index.html").read_text(encoding="utf-8")


def load_lines():
    start = LINES_JS.index("{")
    end = LINES_JS.rindex(";")
    return json.loads(LINES_JS[start:end])


class LineDataTest(unittest.TestCase):
    def setUp(self):
        self.payload = load_lines()
        self.lines = self.payload["lines"]

    def test_nine_lines(self):
        self.assertEqual([l["no"] for l in self.lines], list(range(1, 10)))
        self.assertEqual(len({l["name"] for l in self.lines}), 9)

  # 역 수는 데이터 스냅샷이 바뀌면 함께 바뀐다. 하한만 지킨다.
    def test_station_counts_sane(self):
        total = sum(len(l["stations"]) for l in self.lines)
        self.assertGreaterEqual(total, 420)
        self.assertEqual(total, self.payload["meta"]["stationCount"])

    def test_coordinates_inside_korea(self):
        for line in self.lines:
            for st in line["stations"]:
                self.assertTrue(36.7 <= st["lat"] <= 38.1, (line["name"], st["name"], st["lat"]))
                self.assertTrue(126.5 <= st["lng"] <= 127.5, (line["name"], st["name"], st["lng"]))

    def test_segments_positive_and_consistent(self):
        for line in self.lines:
            self.assertEqual(len(line["segmentsKm"]), len(line["stations"]) - 1)
            breaks = set(line.get("breaks", []))
            normal = [km for i, km in enumerate(line["segmentsKm"]) if i not in breaks]
            self.assertTrue(all(0 < km < 8 for km in normal), line["name"])
            # 분기 지점은 실제로 끊겨 있어야 한다(0km 또는 8km 이상)
            for b in breaks:
                self.assertTrue(line["segmentsKm"][b] == 0 or line["segmentsKm"][b] >= 8, (line["name"], b))
            self.assertAlmostEqual(sum(normal), line["lengthKm"], places=1)

    def test_no_duplicate_station_within_line(self):
        for line in self.lines:
            names = [s["name"] for s in line["stations"]]
            self.assertEqual(len(names), len(set(names)), line["name"])

    def test_line9_extension_present(self):
        names = {s["name"] for s in self.lines[8]["stations"]}
        for expected in ("삼전", "석촌고분", "송파나루", "한성백제", "올림픽공원", "중앙보훈병원"):
            self.assertIn(expected, names)

    def test_meta_fields(self):
        meta = self.payload["meta"]
        self.assertEqual(meta["lineCount"], 9)
        self.assertIn("sourceVintage", meta)


class PageContractTest(unittest.TestCase):
    def test_single_h1_and_footer(self):
        self.assertEqual(HTML.count("<h1"), 1)
        self.assertIn("<footer", HTML)
        self.assertIn('lang="ko"', HTML)

    def test_unique_ids(self):
        ids = re.findall(r'\sid="([^"]+)"', HTML)
        dupes = {i for i in ids if ids.count(i) > 1}
        self.assertEqual(dupes, set(), dupes)

    def test_scripts_deferred(self):
        for tag in re.findall(r"<script[^>]*>", HTML):
            if "src=" in tag:
                self.assertIn("defer", tag, tag)

    def test_no_secret_in_repo_text(self):
        blob = LINES_JS + HTML
        proxy = (ROOT / "api" / "subway.js").read_text(encoding="utf-8")
        for text in (blob, proxy):
            # 서울시 인증키 형태(32자리 hex/영숫자)가 코드에 박혀 있으면 실패
            self.assertIsNone(re.search(r"/api/subway/[0-9a-f]{24,}/", text))
            self.assertNotIn("SEOUL_API_KEY=", text)


if __name__ == "__main__":
    unittest.main()
