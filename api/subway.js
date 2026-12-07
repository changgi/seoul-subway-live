// 서울시 실시간 지하철 위치정보 프록시 (Vercel 서버리스).
//
// 왜 프록시인가:
//  1) 서울시 API는 HTTP 전용이라 HTTPS 페이지에서 직접 호출하면 브라우저가 혼합 콘텐츠로 차단한다.
//  2) CORS 헤더도 없어 페이지 JS가 응답을 읽을 수 없다.
//  3) 호출 한도(1,000건/일)와 응답 지연을 줄이려고 CDN 캐시를 25초로 고정한다.
//
// 환경변수:
//  SEOUL_API_KEY — 서울 열린데이터광장 인증키(필수, 저장소에 절대 넣지 않는다)
//
// 호출: GET /api/subway?lines=1,2,3
// 응답: { mode: "live", fetchedAt, cached: true, trains: [{line,no,station,direction,status,terminal,receivedAt}] }

const ALLOWED_LINES = new Set(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
const BASE = "http://swopenapi.seoul.go.kr/api/subway";
const CACHE_SECONDS = 25;

function parseLines(raw) {
  if (!raw) return Array.from(ALLOWED_LINES);
  const out = String(raw)
    .split(",")
    .map((v) => v.trim())
    .filter((v) => ALLOWED_LINES.has(v));
  return out.length ? out : Array.from(ALLOWED_LINES);
}

function pick(block, tag) {
  const m = new RegExp("<" + tag + ">([\\s\\S]*?)</" + tag + ">").exec(block);
  return m ? m[1].trim() : "";
}

function parseXml(xml, lineNo) {
  const rows = xml.match(/<row>[\s\S]*?<\/row>/g) || [];
  return rows.map((row) => ({
    line: lineNo,
    no: pick(row, "trainNo"),
    station: pick(row, "statnNm"),
    direction: pick(row, "updnLine"),
    status: pick(row, "trainSttus"),
    terminal: pick(row, "statnTnm"),
    receivedAt: pick(row, "recptnDt"),
  }));
}

async function fetchLine(key, lineNo) {
  const url = `${BASE}/${key}/xml/realtimePosition/0/200/${encodeURIComponent(lineNo + "호선")}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`line ${lineNo}: http ${res.status}`);
    const xml = await res.text();
    if (xml.indexOf("INFO-000") === -1 && xml.indexOf("<row>") === -1) {
      const code = pick(xml, "code") || "unknown";
      throw new Error(`line ${lineNo}: api ${code}`);
    }
    return parseXml(xml, lineNo);
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405;
    res.setHeader("Allow", "GET, HEAD");
    return res.end("Method Not Allowed");
  }

  const key = process.env.SEOUL_API_KEY;
  if (!key) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ mode: "sim", error: "SEOUL_API_KEY 가 설정되지 않았습니다." }));
  }

  const lines = parseLines(req.query && req.query.lines);
  try {
    const results = await Promise.allSettled(lines.map((line) => fetchLine(key, line)));
    const trains = results
      .filter((r) => r.status === "fulfilled")
      .flatMap((r) => r.value);
    const failed = results.length - results.filter((r) => r.status === "fulfilled").length;

    res.statusCode = trains.length ? 200 : 502;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=30`);
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.end(
      JSON.stringify({
        mode: "live",
        fetchedAt: new Date().toISOString(),
        cacheSeconds: CACHE_SECONDS,
        failedLines: failed,
        trains,
      })
    );
  } catch (err) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=10");
    return res.end(JSON.stringify({ mode: "sim", error: err.message }));
  }
};
