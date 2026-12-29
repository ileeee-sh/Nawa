import { gunzipSync } from "node:zlib";
import { km } from "./places.ts";
export type Stop = { n: string; y: number; x: number; c: string };
/** data/stops.txt.gz를 읽는다. 이름|위도|경도|도시 */
export function readStops(gz: Uint8Array): { list: Stop[]; keys: string[] } {
  const list = gunzipSync(gz).toString("utf8").split("\n").map((r) => { const [n, y, x, c] = r.split("|"); return { n, y: +y, x: +x, c }; });
  return { list, keys: list.map((s) => plain(s.n)) };
}
const plain = (s: string) => s.toLowerCase().replace(/[\s.·,()\-]/g, "").replace(/(버스)?정류[장소]$/, "");
/** 띄어 쓴 낱말은 도시 이름으로도 찾는다: "청주 터미널" */
export function findStops({ list, keys }: ReturnType<typeof readStops>, q: string, at?: { y: number; x: number }): Stop[] {
  const whole = plain(q), words = q.trim().split(/\s+/).map(plain).filter(Boolean);
  if (whole.length < 2) return [];
  const found: [number, number, Stop][] = [];
  for (let i = 0; i < list.length; i++) {
    const k = keys[i], s = list[i], r = k === whole ? 0 : k.startsWith(whole) ? 1 : k.includes(whole) ? 2 : words.length > 1 && words.some((w) => k.includes(w)) && words.every((w) => k.includes(w) || s.c.includes(w)) ? 1 : 9;
    if (r < 9) found.push([r, at ? km(at.y, at.x, s.y, s.x) : k.length, s]);
  }
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 30).map((f) => f[2]);
}
export const nearStops = ({ list }: ReturnType<typeof readStops>, y: number, x: number): (Stop & { d: number })[] =>
  list.filter((s) => Math.abs(s.y - y) < 0.01 && Math.abs(s.x - x) < 0.012).map((s) => ({ ...s, d: km(y, x, s.y, s.x) })).filter((s) => s.d <= 1).sort((a, b) => a.d - b.d).slice(0, 5);
