// 실시간 프록시 응답 형식 검사 — 배포 후 한 번 돌린다.
//   node scripts/check_proxy.mjs https://seoul-subway-live.vercel.app/api/subway?lines=2,9
const url = process.argv[2];
if (!url) {
  console.error("사용법: node scripts/check_proxy.mjs <프록시 URL>");
  process.exit(2);
}
const res = await fetch(url);
const text = await res.text();
let body;
try {
  body = JSON.parse(text);
} catch {
  console.error("JSON 이 아닙니다:", text.slice(0, 200));
  process.exit(1);
}
const ok = res.ok && body.mode === "live" && Array.isArray(body.trains) && body.trains.length > 0;
console.log(JSON.stringify({ status: res.status, mode: body.mode, trains: body.trains?.length ?? 0, failedLines: body.failedLines }, null, 2));
if (body.trains?.[0]) console.log("첫 열차:", body.trains[0]);
process.exit(ok ? 0 : 1);
