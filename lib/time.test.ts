import test from "node:test";
import assert from "node:assert/strict";
import { bestSlots, calendarLink, time, type Person } from "./time.ts";

const P = (name: string, days: Person["days"], answered = true): Person => ({ id: name, name, is_host: false, answered, days });
const D = "2026-12-26", E = "2026-12-27";

test("모두 겹치는 시간을 찾는다", () => {
  const [s] = bestSlots([D], [P("a", { [D]: [780, 1320] }), P("b", { [D]: [840, 1140] })]);
  assert.deepEqual([s.from, s.last, s.yes.length, s.no.length], [840, 1020, 2, 0]);
});
test("가능한 사람이 많은 날이 먼저 온다", () => {
  const r = bestSlots([D, E], [P("a", { [D]: [600, 900], [E]: [600, 900] }), P("b", { [D]: [600, 900], [E]: [600, 900] }), P("c", { [D]: null, [E]: [600, 900] })]);
  assert.deepEqual(r.map((s) => [s.day, s.yes.length]), [[E, 3], [D, 2]]);
  assert.equal(r[1].no[0].name, "c");
});
test("2시간보다 짧게 겹치거나 혼자만 되는 날은 빼고, 답하지 않은 사람은 세지 않는다", () => {
  assert.equal(bestSlots([D], [P("a", { [D]: [600, 780] }), P("b", { [D]: [690, 900] })]).length, 0);
  assert.equal(bestSlots([D], [P("a", { [D]: [600, 900] }), P("b", {}, false)]).length, 0);
});
test("자정과 정오를 바르게 쓰고, 자정을 넘는 약속도 캘린더에 맞게 넣는다", () => {
  assert.deepEqual([time(0), time(720), time(1440)], ["오전 12:00", "오후 12:00", "밤 12:00"]);
  assert.match(decodeURIComponent(calendarLink("모임", D, 1380, null)), /20261226T230000\/20261227T020000/);
});
