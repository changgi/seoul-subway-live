#!/usr/bin/env bash
# seoul-subway-live 품질 게이트: 단위 테스트 → 비밀키 스캔 → UI 100점 감사
# 사용: bash scripts/gate.sh   (UI 감사까지: UI_CRAFT=/path/to/ui-craft-harness bash scripts/gate.sh)
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== 1. 데이터·페이지 계약 테스트"
python3 -m unittest discover -s tests -v

echo "== 2. 비밀키·토큰 스캔"
python3 scripts/scan_secrets.py .

echo "== 3. 데이터 재생성 멱등성"
python3 tools/build_lines.py --check

if [ -n "${UI_CRAFT:-}" ]; then
  echo "== 4. UI 크래프트 100점 감사 (core 6 + extended 9)"
  python3 "$UI_CRAFT/tests/verify_ui_craft.py" --file "$PWD/index.html" --strict
else
  echo "== 4. UI 감사 생략 (UI_CRAFT 미지정)"
fi

echo "== 5. 실시간 프록시 코드 정적 검사"
NODE_BIN="${NODE:-$(command -v node || true)}"
if [ -n "$NODE_BIN" ]; then
  "$NODE_BIN" --check api/subway.js && echo "api/subway.js 구문 OK"
else
  echo "node 가 없어 구문 검사를 건너뜁니다 (NODE=/path/to/node 로 지정 가능)"
fi

echo "GATE OK"
