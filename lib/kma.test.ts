import assert from "node:assert/strict";
import { test } from "node:test";
import { ZONES, grid, merge, midBases, parseMid, parseShort, shortBases } from "./kma.ts";
import { AT, advice, meeting } from "./weather.ts";
const row = (d: string, t: string, o: Record<string, string | number>) => Object.entries(o).map(([category, v]) => ({ category, fcstDate: d, fcstTime: t, fcstValue: String(v) }));
test("격자 번호는 기상청 표와 같다", () => {
  assert.deepEqual(grid(37.5714, 126.9658), [60, 127]); assert.deepEqual(grid(35.1770, 129.0770), [98, 76]); assert.deepEqual(grid(33.4857, 126.5003), [52, 38]);
  assert.deepEqual(Object.keys(AT).sort(), Object.keys(ZONES).sort());
});
test("발표 시각", () => {
  assert.deepEqual(shortBases(new Date("2026-12-23T14:10:00Z")), [{ day: "2026-12-23", hour: 20 }, { day: "2026-12-23", hour: 17 }]); // 23:10
  assert.deepEqual(shortBases(new Date("2026-12-22T16:00:00Z")), [{ day: "2026-12-22", hour: 23 }, { day: "2026-12-22", hour: 20 }]); // 01:00
  assert.deepEqual(midBases(new Date("2026-12-23T10:00:00Z")), ["2026-12-23", "2026-12-22"]); assert.deepEqual(midBases(new Date("2026-12-23T03:00:00Z")), ["2026-12-22"]);
});
test("단기예보: 시각별 값, 3시간 간격, 최저·최고", () => {
  const f = parseShort([...row("20261224", "1400", { TMP: 3, POP: 20, PTY: 0, SKY: 1, WSD: 2.4 }), ...row("20261224", "1500", { TMP: 4, POP: 60, PTY: 3, SKY: 4, WSD: 9.5, TMX: 5.0 }), ...row("20261224", "1600", { TMP: 2, POP: 60, PTY: 3, SKY: 4, WSD: 3 }),
    ...row("20261227", "0900", { TMP: -2, POP: 0, PTY: 0, SKY: 3, WSD: 1 }), ...row("20261227", "1200", { TMP: 1, POP: 0, PTY: 0, SKY: 3, WSD: 3 }), ...row("20261227", "1500", { TMP: 2, POP: 0, PTY: 0, SKY: 1, WSD: 1 })]);
  assert.deepEqual(f.days["2026-12-24"], { lo: 2, hi: 5, pop: 60, code: 71 });
  assert.equal(f.hours["2026-12-24T14"].wind, 2.4); assert.equal(f.hours["2026-12-27T13"].temp, 1); assert.equal(f.hours["2026-12-27T14"].wind, 9); assert.equal(f.hours["2026-12-27T17"].temp, 2); assert.equal(f.hours["2026-12-27T18"], undefined);
  assert.equal(advice(meeting(f, "2026-12-24", 840)!).out, -1); assert.equal(f.days["2026-12-27"].code, 2);
});
test("아침보다 밤이 추운 날은 밤 기온을 최저로 보여준다", () => {
  const f = parseShort([...row("20261225", "0700", { TMP: -1, TMN: -1, POP: 0, PTY: 0, SKY: 1, WSD: 1 }), ...row("20261225", "1500", { TMP: 1, TMX: 2, POP: 0, PTY: 0, SKY: 1, WSD: 1 }), ...row("20261225", "2300", { TMP: -9, POP: 0, PTY: 0, SKY: 1, WSD: 1 })]);
  assert.equal(f.days["2026-12-25"].lo, -9); assert.equal(f.days["2026-12-25"].hi, 2);
});
test("중기예보: 없는 날은 건너뛰고 단기예보를 우선한다", () => {
  const land = { rnSt5Am: 10, rnSt5Pm: 70, wf5Am: "맑음", wf5Pm: "흐리고 비", rnSt8: 30, wf8: "구름많음" }, ta = { taMin5: -5, taMax5: 5, taMin8: 0, taMax8: 9 }, m = parseMid("2026-12-23", land, ta);
  assert.deepEqual(Object.keys(m.days), ["2026-12-28", "2026-12-31"]); assert.deepEqual(m.days["2026-12-28"], { lo: -5, hi: 5, pop: 70, code: 61 });
  assert.equal(m.hours["2026-12-28T06"].temp, -5); assert.equal(m.hours["2026-12-28T15"].temp, 5); assert.equal(m.hours["2026-12-28T05"].temp, -5); assert.equal(meeting(m, "2026-12-31", 1140)!.rough, true);
  const s = parseShort([...row("20261228", "0000", { TMP: 1, POP: 0, PTY: 0, SKY: 1, WSD: 1 })]);
  assert.equal(merge(s, m).days["2026-12-28"].pop, 70); const full = parseShort(row("20261228", "1500", { TMP: 1, POP: 0, PTY: 0, SKY: 1, WSD: 1 })); assert.equal(merge(full, m).days["2026-12-28"].pop, 0); assert.equal(merge(full, m).hours["2026-12-28T06"], undefined);
});
