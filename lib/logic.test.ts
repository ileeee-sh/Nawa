import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { HUBS, REGIONS, hubName, hubQuery, hubWhere, minutes, near, ro, search } from "./places.ts";
import { add, defaultPlan, indoor, offset, swap } from "./plan.ts";
import { fromShare, queries, read } from "./shops.ts";
import { advice, meeting, parse, weatherAt } from "./weather.ts";

const { stations, platforms, links } = JSON.parse(readFileSync(new URL("../data/network.json", import.meta.url), "utf8"));
test("모든 역이 이동 시간으로 이어져 있다", () => {
  const near = new Map<number, number[]>(), seen = new Set([0]), q = [0];
  for (const [a, b, m] of links) { assert.ok(m > 0 && m < 180); near.set(a, [...(near.get(a) ?? []), b]); near.set(b, [...(near.get(b) ?? []), a]); }
  while (q.length) for (const x of near.get(q.pop()!) ?? []) if (!seen.has(x)) { seen.add(x); q.push(x); }
  assert.equal(seen.size, platforms.length);
  const on = new Set(platforms.map((p: string[]) => p[0]));
  assert.deepEqual(HUBS.filter((h) => !on.has(h.key)).map((h) => h.key), []);
  assert.equal(HUBS.length, stations.length); assert.equal(new Set(HUBS.map((h) => h.key)).size, HUBS.length); assert.equal(new Set(HUBS.map((h) => h.name)).size, HUBS.length);
  for (const h of HUBS) assert.ok(h.lat > 33 && h.lat < 38.7 && h.lon > 126 && h.lon < 130 && h.sido in REGIONS, h.key);
});
test("노선마다 역이 다 있다", () => {
  const n = (l: string) => HUBS.filter((h) => h.lines.includes(l)).length;
  assert.deepEqual(["2호선", "3호선", "4호선", "5호선", "7호선", "8호선", "9호선", "신분당선", "GTX-A", "부산1호선", "대구3호선", "대전1호선", "광주1호선", "양산선"].map(n), [51, 44, 51, 56, 53, 24, 38, 16, 9, 40, 30, 22, 20, 7]);
});
test("역 검색", () => {
  const top = (q: string) => search(q)[0]?.name;
  assert.equal(top("회기"), "회기역"); assert.equal(top("회기역"), "회기역"); assert.equal(top("ㅎㄱ"), "회기역"); assert.equal(top("서울역"), "서울역"); assert.equal(top("경기광주"), "경기광주역"); assert.equal(top("한국외대"), undefined);
  assert.equal(search("2호선").filter((h) => h.lines.includes("2호선")).length, 51); assert.ok(search("2호선").slice(0, 51).every((h) => h.lines.includes("2호선")));
  assert.ok(search("시청").some((h) => h.key === "시청(부산)")); assert.ok(search("강남구").length > 10); assert.deepEqual(search("없는역이름"), []); assert.deepEqual(search(" "), []);
  assert.equal(near(37.5894, 127.0578)[0].h.key, "회기"); assert.equal(near(37.5089, 127.0631)[0].h.key, "삼성");
});
test("장소 이름", () => {
  assert.equal(hubName("성수"), "성수역"); assert.equal(hubName("서울역"), "서울역"); assert.equal(hubName("수원"), "수원역"); assert.equal(hubName("강릉"), "강릉"); assert.equal(hubQuery("광주(경기)"), "경기광주역"); assert.equal(hubName("시청(부산)"), "시청역(부산)"); assert.equal(hubQuery("시청(부산)"), "부산 연제구 시청역"); assert.equal(hubWhere("강릉"), "강원");
  assert.equal(hubQuery("서면"), "부산 서면역"); assert.equal(hubQuery("부산역"), "부산역"); assert.equal(hubWhere("성수"), "서울 성동구"); assert.equal(hubQuery("세종"), "세종"); assert.equal(ro("성수역"), "성수역으로"); assert.equal(minutes(95), "1시간 35분");
});
test("원하는 가게를 문장에서 알아듣는다", () => {
  const d = read("식사", "조용하고 룸이 있는 2만원대 한식집, 매운 건 못 먹어요");
  assert.deepEqual(d.kinds, ["한식"]); assert.deepEqual(d.no, ["매운 음식"]); assert.equal(d.budget, "2만원대"); assert.ok(d.feats.some((f) => f[0] === "룸 있음"));
  assert.deepEqual(read("식사", "회는 못 먹고 고기 좋아해").kinds, ["고기"]);
  assert.ok(queries("카페", "", ["빙수"]).includes("빙수 카페")); assert.deepEqual(queries("식사", "아무말대잔치"), ["아무말대잔치"]);
});
test("네이버 공유 내용", () => {
  assert.deepEqual(fromShare("[네이버 지도]\n어니언 성수\n서울 성동구\nhttps://naver.me/abc"), { url: "https://naver.me/abc", name: "어니언 성수" });
  assert.equal(fromShare("https://evil.com/naver.me").url, ""); assert.equal(fromShare("https://naver.me.evil.com/x").url, "");
});
test("날씨 안내 기준", () => {
  const w = { temp: 20, pop: 0, wind: 1, code: 0 };
  assert.equal(advice(w).out, 1); assert.equal(advice({ ...w, pop: 60, code: 61 }).out, -1); assert.equal(advice({ ...w, temp: 0 }).out, -1); assert.equal(advice({ ...w, temp: 31 }).out, -1); assert.equal(advice({ ...w, wind: 9 }).out, -1); assert.equal(advice({ ...w, temp: 8 }).out, 0);
  const f = parse({ daily: { time: ["2026-12-26"], temperature_2m_min: [-5.4], temperature_2m_max: [2.6], precipitation_probability_max: [70], weather_code: [71] }, hourly: { time: ["2026-12-26T23:00", "2026-12-27T01:00"], temperature_2m: [1, -1], precipitation_probability: [10, 70], weather_code: [3, 71], wind_speed_10m: [2, 4] } });
  assert.deepEqual(meeting(f, "2026-12-26", 1410), { temp: 1, pop: 70, wind: 4, code: 71 });
  assert.equal(weatherAt("성수"), "서울"); assert.equal(weatherAt("강릉"), "강릉"); assert.equal(weatherAt("운정"), "파주"); assert.equal(weatherAt("서면"), "부산"); assert.equal(weatherAt(null, "부산"), "부산");
});
test("일정 바꾸기", () => {
  const p = defaultPlan("데이트");
  assert.deepEqual(indoor(p).map((x) => x.n), ["전시 관람", "식사", "카페"]); assert.deepEqual(swap(p, 0, 1).map((x) => [x.n, x.d]), [["식사", 0], ["전시 관람", 90], ["산책", 180]]);
  assert.equal(add(p, "카페")[3].d, 270); assert.equal(offset(1380, 60), 120); assert.equal(offset(1140, 1080), -60);
});
