import { addDays, key, toDate } from "./time.ts";
import { PARENT, type Forecast, type Hour } from "./weather.ts";
/** 기상청 단기예보(가까운 5일)와 중기예보(그 뒤 10일까지)를 하나로 합친다. 서버에서만 쓴다. */
const LAND = { 수도권: "11B00000", 영서: "11D10000", 영동: "11D20000", 충남: "11C20000", 충북: "11C10000", 전남: "11F20000", 전북: "11F10000", 경북: "11H10000", 경남: "11H20000", 제주: "11G00000", 울릉: "11E00000" } as const;
/** 지역 → [중기육상 구역, 중기기온 구역]. 삼척은 가장 가까운 동해의 값을 쓴다. */
export const ZONES: Record<string, [keyof typeof LAND, string]> = {
  서울: ["수도권", "11B10101"], 경기: ["수도권", "11B20601"], 인천: ["수도권", "11B20201"], 동두천: ["수도권", "11B20401"], 파주: ["수도권", "11B20305"], 이천: ["수도권", "11B20701"],
  강원: ["영서", "11D10301"], 원주: ["영서", "11D10401"], 강릉: ["영동", "11D20501"], 속초: ["영동", "11D20401"], 동해: ["영동", "11D20601"], 삼척: ["영동", "11D20601"], 태백: ["영동", "11D20301"],
  세종: ["충남", "11C20404"], 대전: ["충남", "11C20401"], 충남: ["충남", "11C20104"], 천안: ["충남", "11C20301"], 충북: ["충북", "11C10301"],
  광주: ["전남", "11F20501"], 전남: ["전남", "11F20603"], 목포: ["전남", "21F20801"], 여수: ["전남", "11F20401"], 전북: ["전북", "11F10201"], 군산: ["전북", "21F10501"],
  대구: ["경북", "11H10701"], 경북: ["경북", "11H10501"], 포항: ["경북", "11H10201"], 경주: ["경북", "11H10202"], 구미: ["경북", "11H10602"],
  부산: ["경남", "11H20201"], 울산: ["경남", "11H20101"], 경남: ["경남", "11H20301"], 진주: ["경남", "11H20701"], 통영: ["경남", "11H20401"], 제주: ["제주", "11G00201"], 서귀포: ["제주", "11G00401"], 울릉: ["울릉", "11E00101"],
};
for (const [k, p] of Object.entries(PARENT)) ZONES[k] ??= ZONES[p];
/** 위도·경도를 기상청 5km 격자 번호로 바꾼다(기상청이 공개한 람베르트 투영식). */
export function grid(lat: number, lon: number): [number, number] {
  const R = Math.PI / 180, re = 6371.00877 / 5, a = 30 * R, b = 60 * R, t = (x: number) => Math.tan(Math.PI / 4 + x / 2);
  const sn = Math.log(Math.cos(a) / Math.cos(b)) / Math.log(t(b) / t(a)), sf = (t(a) ** sn * Math.cos(a)) / sn, ro = (re * sf) / t(38 * R) ** sn;
  const ra = (re * sf) / t(lat * R) ** sn, th = (lon - 126) * R * sn;
  return [Math.floor(ra * Math.sin(th) + 43 + 0.5), Math.floor(ro - ra * Math.cos(th) + 136 + 0.5)];
}
const p2 = (n: number) => String(n).padStart(2, "0");
/** UTC 시각을 한국 날짜와 시각으로 (서버의 시간대와 상관없이) */
export const korea = (now: Date) => { const d = new Date(now.getTime() + 9 * 36e5); return { day: `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`, min: d.getUTCHours() * 60 + d.getUTCMinutes() }; };
const shift = (k: string, n: number) => key(addDays(toDate(k), n));
/** 가장 최근 발표부터: 단기예보는 02시부터 3시간마다, 발표 15분 뒤부터 부른다. */
export function shortBases(now: Date): { day: string; hour: number }[] {
  const { day, min } = korea(now), o = [];
  for (let d = 0; d > -2; d--) for (const h of [23, 20, 17, 14, 11, 8, 5, 2]) if (d < 0 || h * 60 + 15 <= min) o.push({ day: shift(day, d), hour: h });
  return o.slice(0, 2);
}
/** 중기예보는 18시에 하루 한 번 발표된다. 오늘 발표가 없으면 어제 것을 쓴다. */
export function midBases(now: Date): string[] { const { day, min } = korea(now); return min >= 1090 ? [day, shift(day, -1)] : [shift(day, -1)]; }

type Row = { category: string; fcstDate: string; fcstTime: string; fcstValue: string };
const dash = (s: string) => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
const rainy = (c: number) => c >= 51;
export function parseShort(rows: Row[]): Forecast {
  const raw: Record<string, Record<string, string>> = {}, hours: Record<string, Hour> = {}, days: Forecast["days"] = {}, edge: Record<string, { lo?: number; hi?: number }> = {};
  for (const r of rows) {
    const k = `${dash(r.fcstDate)}T${r.fcstTime.slice(0, 2)}`, v = Math.round(Number(r.fcstValue));
    if (r.category === "TMN") (edge[dash(r.fcstDate)] ??= {}).lo = v; else if (r.category === "TMX") (edge[dash(r.fcstDate)] ??= {}).hi = v; else (raw[k] ??= {})[r.category] = r.fcstValue;
  }
  const times = Object.keys(raw).filter((k) => raw[k].TMP !== undefined).sort();
  const at = (k: string) => Date.parse(`${k}:00Z`) / 36e5;
  times.forEach((k, i) => {
    const r = raw[k], pty = Number(r.PTY ?? 0), sky = Number(r.SKY ?? 1), gap = i + 1 < times.length ? at(times[i + 1]) - at(k) : i ? at(k) - at(times[i - 1]) : 1;
    // 5일째는 3시간 간격이고 바람이 숫자 대신 단계(1 약함, 2 조금 강함, 3 강함)로 온다.
    const wind = gap >= 3 ? [0, 2, 5, 9][Number(r.WSD)] ?? 0 : Number(r.WSD ?? 0);
    const h: Hour = { temp: Math.round(Number(r.TMP)), pop: Number(r.POP ?? 0), wind, code: pty === 2 || pty === 3 ? 71 : pty ? 61 : sky >= 4 ? 3 : sky === 3 ? 2 : 0 };
    if (Number.isNaN(h.temp + h.pop + h.wind)) return;
    for (let j = 0; j < Math.min(gap, 3); j++) hours[new Date((at(k) + j) * 36e5).toISOString().slice(0, 13)] = h;
  });
  for (const k of Object.keys(hours)) {
    const d = k.slice(0, 10), h = hours[k], x = days[d], e = edge[d] ?? {};
    // 기상청의 일 최저기온(TMN)은 아침 값이라, 밤에 더 추워지는 날은 시각별 기온까지 비교해야 한다.
    if (!x) days[d] = { lo: Math.min(e.lo ?? h.temp, h.temp), hi: Math.max(e.hi ?? h.temp, h.temp), pop: h.pop, code: h.code };
    else { x.lo = Math.min(x.lo, h.temp); x.hi = Math.max(x.hi, h.temp); x.pop = Math.max(x.pop, h.pop); if (h.code > x.code) x.code = h.code; }
  }
  // 하루 종일 맑다가 새벽만 흐린 날을 흐림으로 보이지 않게, 비·눈이 없으면 낮 하늘을 쓴다.
  for (const d of Object.keys(days)) if (!rainy(days[d].code)) { const l = [9, 12, 15, 18].map((h) => hours[`${d}T${p2(h)}`]?.code).filter((c) => c !== undefined).sort((a, b) => a - b); if (l.length) days[d].code = l[Math.floor(l.length / 2)]; }
  return { days, hours, source: "kma" };
}
const word = (s: string) => /눈/.test(s) ? 71 : /비|소나기/.test(s) ? 61 : /흐/.test(s) ? 3 : /구름/.test(s) ? 2 : 0;
/** 중기예보에는 시각별 기온이 없어서, 최저(새벽 6시)와 최고(오후 3시) 사이를 이어 어림한다. */
export function parseMid(base: string, land: Record<string, unknown>, ta: Record<string, unknown>): Forecast {
  const f: Forecast = { days: {}, hours: {}, source: "kma" }, num = (v: unknown) => v === null || v === undefined || v === "" ? NaN : Number(v);
  for (let n = 3; n <= 10; n++) {
    const d = shift(base, n), lo = num(ta[`taMin${n}`]), hi = num(ta[`taMax${n}`]);
    const am = { pop: num(land[`rnSt${n}Am`] ?? land[`rnSt${n}`]), wf: land[`wf${n}Am`] ?? land[`wf${n}`] }, pm = { pop: num(land[`rnSt${n}Pm`] ?? land[`rnSt${n}`]), wf: land[`wf${n}Pm`] ?? land[`wf${n}`] };
    if ([lo, hi, am.pop, pm.pop].some(Number.isNaN) || !am.wf || !pm.wf) continue;
    const a = word(String(am.wf)), b = word(String(pm.wf));
    f.days[d] = { lo, hi, pop: Math.max(am.pop, pm.pop), code: Math.max(a, b) };
    for (let h = 0; h < 24; h++) {
      const x = h >= 6 && h <= 15 ? (h - 6) / 9 : (((h - 15) + 24) % 24) / 15, up = (1 - Math.cos(Math.PI * x)) / 2;
      f.hours[`${d}T${p2(h)}`] = { temp: Math.round(h >= 6 && h <= 15 ? lo + (hi - lo) * up : hi - (hi - lo) * up), pop: h < 12 ? am.pop : pm.pop, wind: 0, code: h < 12 ? a : b, rough: true };
    }
  }
  return f;
}
export function merge(s: Forecast, m: Forecast): Forecast {
  const days = { ...m.days }, hours = { ...m.hours };
  // 단기예보의 마지막 날은 새벽 몇 시간만 있을 수 있어서, 낮이 있는 날만 단기예보로 바꾼다.
  for (const d of Object.keys(s.days)) if (s.hours[`${d}T15`] || !m.days[d]) { days[d] = s.days[d]; for (const k of Object.keys(hours)) if (k.startsWith(d)) delete hours[k]; }
  for (const [k, v] of Object.entries(s.hours)) if (days[k.slice(0, 10)] === s.days[k.slice(0, 10)]) hours[k] = v;
  return { days, hours, source: "kma" };
}
export { LAND };
