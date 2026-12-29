import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { HUBS, REGIONS, regionText, hubName, hubQuery, hubWhere, minutes, near, ro, search } from "./places.ts";
import { point, sameLoc } from "./geo.ts";
import { parse as transit } from "./transit.ts";
import { estimate, summary } from "./route.ts";
import { findStops, nearStops, readStops } from "./stops.ts";
import { add, at as timeAt, defaultPlan, indoor, insert, late, length, offset, rebase, swap } from "./plan.ts";
import { fromShare, queries, read } from "./shops.ts";
import { advice, meeting, parse, weatherAt } from "./weather.ts";

const { stations, platforms, links } = JSON.parse(readFileSync(new URL("../data/network.json", import.meta.url), "utf8"));
test("모든 역이 이동 시간으로 이어져 있다", () => {
  const near = new Map<number, number[]>(), seen = new Set([0]), q = [0];
  for (const [a, b, m] of links) { assert.ok(m > 0 && m < 320); near.set(a, [...(near.get(a) ?? []), b]); near.set(b, [...(near.get(b) ?? []), a]); }
  while (q.length) for (const x of near.get(q.pop()!) ?? []) if (!seen.has(x)) { seen.add(x); q.push(x); }
  assert.equal(seen.size, platforms.length);
  const on = new Set(platforms.map((p: string[]) => p[0]));
  assert.deepEqual(HUBS.filter((h) => !on.has(h.key)).map((h) => h.key), []);
  assert.equal(HUBS.length, stations.length); assert.equal(new Set(HUBS.map((h) => h.key)).size, HUBS.length); assert.equal(new Set(HUBS.map((h) => h.name)).size, HUBS.length);
  for (const h of HUBS) assert.ok(h.lat > 33 && h.lat < 38.7 && h.lon > 126 && h.lon < 131 && h.sido in REGIONS, h.key);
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
  const o = p.map((x) => timeAt(x)); assert.deepEqual(o, [{ n: "전시 관람" }, { n: "식사" }, { n: "산책" }]); assert.deepEqual(add(o, "카페")[3], { n: "카페" }); assert.equal(add([], "카페")[0].d, 0); assert.deepEqual(swap(o, 0, 1)[0], { n: "식사" });
  assert.equal(length(o), 120); assert.equal(length(p), 270); assert.equal(length([]), 120); assert.equal(late(o), false); assert.equal(late(p), false); assert.equal(late([{ n: "a", d: 90 }, { n: "b" }, { n: "c", d: 30 }]), true);
  assert.deepEqual(insert(p, { n: "차", d: 100 }).map((x) => x.n), ["전시 관람", "식사", "차", "산책"]); assert.equal(insert(p, { n: "차" })[3].n, "차"); assert.deepEqual(rebase([{ n: "a", d: 60 }, { n: "b" }], 1140, 1230), [{ n: "a", d: -30 }, { n: "b" }]);
});

const at = (hub: string) => point({ hub, spot: null })!;
test("이동 방법: 가까우면 걷고, 멀면 지하철 노선을 찾는다", () => {
  const net = { platforms, links }, r = estimate(net, at("회기"), at("성수"));
  assert.ok(r.steps.some((s) => s.name === "2호선" && s.to === "성수역")); assert.ok(r.t >= 12 && r.t <= 30, `${r.t}`);
  for (const s of r.steps) assert.ok(s.t > 0 && s.name);
  const w = estimate(net, at("회기"), { n: "근처", y: 37.592, x: 127.061 }); assert.equal(summary(w), "걷기"); assert.equal(w.steps.length, 1);
  const door = estimate(net, { n: "집", y: 37.5963, x: 127.0588 }, at("강남")); assert.equal(door.steps[0].from, "집"); assert.equal(door.steps[0].k, "walk"); assert.equal(door.steps.at(-1)!.to, "강남역");
  const far = estimate(net, at("서울역"), at("강릉")); assert.ok(far.steps.some((s) => s.k === "train") && far.t < 240, JSON.stringify(far));
  const none = estimate(net, { n: "산골", y: 37.9, x: 128.5 }, at("춘천")); assert.ok(none.steps.length > 0 && none.t > 30);
  for (const [a, b] of [["제주", "서귀포"], ["서면", "해운대"], ["신기(양산)", "부산역"], ["인천역", "수원"]]) assert.ok(estimate(net, at(a), at(b)).t < 180, a + b);
});
test("상세 경로 응답을 읽는다", () => {
  const st = (type: string, time: number, stops: string[] = [], v: string[] = []) => ({ properties: { type, time, stops: stops.map((name) => ({ name })), vehicles: v.map((name) => ({ name, type: "간선" })) }, path: { points: [] } });
  const [r] = transit({ status: "OK", properties: { total: 1 }, routes: [{ properties: { type: "BUS_AND_SUBWAY", totalTime: 2460, transfers: 1, fare: { value: 1550 } }, steps: [st("WALKING", 240), st("BUS", 720, ["경희대정문", "청량리역"], ["273", "720"]), st("WALKING", 0), st("SUBWAY", 1200, ["청량리", "제기동", "종각"], ["수도권 1호선"])] }] });
  assert.equal(r.t, 41); assert.equal(r.fare, 1550); assert.equal(summary(r), "273·720 버스 → 1호선"); assert.equal(r.steps.length, 3); assert.equal(r.steps[2].to, "종각역"); assert.equal(r.steps[2].stops, 2);
  assert.deepEqual(transit({ status: "NO_RESULTS" }), []); assert.throws(() => transit(null)); assert.throws(() => transit({ code: -10 }));
});
test("버스정류장 자료와 검색", () => {
  const s = readStops(readFileSync(new URL("../data/stops.txt.gz", import.meta.url)));
  assert.ok(s.list.length > 120000 && s.list.every((x) => x.n && x.y >= 33 && x.y <= 39 && x.x >= 124 && x.x <= 132));
  assert.ok(findStops(s, "경희대정문").length > 0); assert.equal(findStops(s, "회기역", { y: 37.5894, x: 127.0578 })[0].c, "서울"); assert.ok(findStops(s, "청주 터미널").every((x) => /터미널/.test(x.n + x.c) )); assert.deepEqual(findStops(s, "없는정류장이름입니다"), []); assert.deepEqual(findStops(s, "역"), []);
  const n = nearStops(s, 37.5894, 127.0578); assert.ok(n.length === 5 && n[0].d < 0.3); assert.deepEqual(nearStops(s, 34, 125), []);
});
test("위치와 지역 표시", () => {
  assert.ok(sameLoc({ hub: "성수", spot: null }, { hub: "성수", spot: null })); assert.ok(!sameLoc({ hub: "성수", spot: null }, { hub: "성수", spot: { n: "카페", y: 37.5, x: 127 } })); assert.equal(point({ hub: null, spot: null }), null);
  assert.equal(regionText(["서울 강남구", "부산", "서울 마포구"]), "서울 강남구·마포구, 부산"); assert.equal(regionText([]), "");
});

test("전국 시·군·구가 빠짐없이 있다", () => {
  const n = { 서울: 25, 경기: 31, 인천: 11, 강원: 18, 세종: 0, 대전: 5, 충북: 11, 충남: 15, 광주: 5, 전북: 14, 전남: 22, 대구: 9, 경북: 22, 부산: 16, 울산: 5, 경남: 18, 제주: 2 };
  assert.deepEqual(Object.fromEntries(Object.entries(REGIONS).map(([k, v]) => [k, v.length])), n);
  assert.ok(REGIONS.강원.includes("고성군") && REGIONS.경남.includes("고성군")); assert.deepEqual(search("고성").slice(0, 2).map((h) => hubWhere(h.key)).sort(), ["강원 고성군", "경남 고성군"]);
  assert.equal(hubQuery("고성(강원)"), "강원 고성군"); assert.equal(hubWhere("홍천"), "강원"); assert.equal(hubQuery("홍천"), "강원 홍천");
});
