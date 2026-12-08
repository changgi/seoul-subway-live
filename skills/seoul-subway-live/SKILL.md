---
name: seoul-subway-live-maintain
description: "서울 지하철 실시간 열차 위치 대시보드(seoul-subway-live)를 이어서 손볼 때 쓰는 절차 — 노선 데이터 재생성, 지선(분기) 처리, 실시간 프록시 켜기, 여행 모드·1인칭 검증, 100점 게이트. 노선·역·열차 위치·여행 애니메이션을 고치거나 다른 도시 지하철로 옮길 때 읽는다."
---

# seoul-subway-live 유지보수 스킬

## 언제 쓰나

- 노선·역 데이터를 갱신하거나 다른 도시(부산·대구 등)로 옮길 때
- 열차 마커·여행 애니메이션·1인칭 시점의 동작을 바꿀 때
- 실시간(서울시 API) 모드를 켜거나 프록시를 손볼 때
- 배포 전 품질 게이트(테스트·UI 100점·비밀키)를 돌릴 때

## 절대 지키는 것

1. **서울시 인증키를 코드·커밋·스크린샷에 넣지 않는다.** `SEOUL_API_KEY` 환경변수로만 쓴다.
2. **지선을 직선으로 잇지 않는다.** 원본 GeoJSON은 지선 역을 목록 끝에 붙여 두어, 그대로 이으면
   인천→가산디지털단지 같은 23km 직선이 생긴다. `tools/build_lines.py`가 8km 이상·0km 구간을
   `breaks`로 잘라 `sections`로 나눈다. 이 규칙을 끄면 지도가 망가진다.
3. **실시간이 안 될 때 시뮬레이션이라고 화면에 적는다.** 배지는 `#mode-pill`이며 정적 배포에서는 항상 시뮬레이션이다.
4. **타이포 스케일을 줄이지 않는다.** H1 30px(760px 이하 22px, 430px 이하 20px) · 본문 15px 이상 ·
   H2 19px · H3 15px. `design_17_audit.py` ③은 `p·li·dd·td·blockquote·figcaption`(보임·20자 이상)의
   중간값을 본문으로 보고, 본문 15px 미만이거나 H1/본문 1.8 미만이면 감점한다(12.5px·17px 시절 5/15).
5. **버튼·입력은 44×44px, 전환은 0.3초 이하** — ⑥ 터치와 ⑤ 모션의 감점 조건이다.

## 절차

### 1) 노선 데이터 갱신

```bash
# data/source/seoul-metro-line{1..9}.geojson 을 새 스냅샷으로 교체한 뒤
python3 tools/build_lines.py
python3 tools/build_lines.py --check     # 결과가 같은지(멱등성) 확인
python3 -m unittest discover -s tests -v # 데이터 계약 11건
```

- 새로 개통한 역은 `tools/build_lines.py`의 `EXTENSIONS`에 좌표와 함께 넣는다(공개 자료로 확인한 값만).
- 다른 도시로 옮길 때: `LINE_NAMES`·`LINE_COLORS`·`EXTENSIONS`만 바꾸고 GeoJSON 파일명 규칙을 맞춘다.
  `assets/lines.js` 구조(no/name/color/stations/segmentsKm/breaks/sections)는 그대로 두면 화면 코드는 손대지 않아도 된다.

### 2) 화면 동작 확인 (브라우저 실측)

```bash
python3 -m http.server 8000      # file:// 은 fetch 제약이 있어 서버로 연다
# → http://localhost:8000/
```

확인 목록:
- 9개 호선 칩이 모두 켜져 있고, 하나를 끄면 그 선과 열차가 흐려지는가
- 여행 모드: `서울역` → `강남` → 예상 24분·13.9km·환승 1회가 나오고 마커가 경로를 따라가는가
- 1인칭을 켜면 진행 방향이 화면 위쪽으로 오는가(지도 회전), 라벨이 사라지는가
- `?from=노원&to=사당&speed=60&pov=1` 링크를 새 탭에서 열면 바로 재생되는가
- 390px 폭에서 가로 스크롤이 생기지 않는가

### 3) 실시간 모드 켜기

```bash
export SEOUL_API_KEY=...      # 셸에만, 저장 금지
npx vercel deploy --prod      # 함수 포함 배포(정적만 올리면 함수가 없다)
# https://<주소>/?live=1  → 배지가 '실시간 · 25초 캐시'로 바뀌는지
node scripts/check_proxy.mjs https://<주소>/api/subway?lines=2,9
```

### 4) 배포 전 게이트

```bash
bash scripts/gate.sh            # 테스트 + 비밀키 스캔 (+ UI_CRAFT 지정 시 100점 감사)
UI_CRAFT=/path/to/ui-craft-harness bash scripts/gate.sh
```

## 함정

- 서울시 API는 **HTTP 전용 + CORS 없음**. HTTPS 페이지 직접 호출은 브라우저가 막는다. 프록시가 유일한 정공법이다.
- 역 이름 표기가 데이터마다 다르다(`서울` vs `서울역`). `lookupStation()`이 끝의 `역`을 떼고 비교한다.
- 라벨과 마커는 `1/zoom`으로 줄인다. 안 줄이면 확대할 때 글자가 화면을 덮는다.
- 시뮬레이션 열차는 시간 기반이라 새로고침해도 위치가 이어진다(난수 아님). 디버깅 때 이 점을 이용한다.
- `.train-dot`에 `transition`을 걸지 않는다. `renderTrains()`가 0.9초마다 점을 **새로 만들어** 끼우므로
  전환은 한 번도 재생되지 않고, 감사에는 “0.3초 초과 전환 73개”로 잡혀 ⑤ 모션이 15 → 12점이 된다.
