import { STATIONS } from "./stations.ts";
export type Hub = { key: string; name: string; sido: string; area: string; lat: number; lon: number; lines: string[]; pick: number };
/** 저장할 때 쓰는 이름(key)과 다르게 보여줄 곳 */
const NAMES: Record<string, string> = { "광주(경기)": "경기광주역", 경성대부경대: "경성대·부경대역", 울산성남동: "성남동", 봉선동: "봉선동", 전남대: "전남대" };
/** 성수 → 성수역, 시청(부산) → 시청역(부산), 지하철이 없는 도시는 그대로 */
const label = (key: string, lines: string[]) => {
  if (NAMES[key]) return NAMES[key];
  const [, base, tail = ""] = key.match(/^(.+?)(\(.+\))?$/)!;
  return lines.length && !base.endsWith("역") ? `${base}역${tail}` : key;
};
export const HUBS: Hub[] = STATIONS.split("\n").map((r) => {
  const [key, sido, area, lat, lon, l, pick] = r.split("|"), lines = l ? l.split(",") : [];
  return { key, name: label(key, lines), sido, area, lat: +lat, lon: +lon, lines, pick: +pick };
});
const INFO = new Map(HUBS.map((h) => [h.key, h]));
export const hubInfo = (h: string) => INFO.get(h);
const ORDER = ["서울", "경기", "인천", "강원", "세종", "대전", "충북", "충남", "광주", "전북", "전남", "대구", "경북", "부산", "울산", "경남", "제주"];
const ko = (a: string, b: string) => a.localeCompare(b, "ko");
/** 시·도 → 추천 장소가 있는 구·시 */
export const REGIONS: Record<string, string[]> = Object.fromEntries(ORDER.map((s) => [s, [...new Set(HUBS.filter((h) => h.pick && h.sido === s && h.area).map((h) => h.area))].sort(ko)]));
/** ["서울 강남구", "서울 마포구", "부산"] → "서울 강남구·마포구, 부산" */
export function regionText(regions: string[]) {
  const by = new Map<string, string[]>();
  for (const r of regions) { const [s, a] = r.split(" "); by.set(s, [...(by.get(s) ?? []), ...(a ? [a] : [])]); }
  return [...by].map(([s, a]) => [s, a.join("·")].filter(Boolean).join(" ")).join(", ");
}
export const hubSido = (h: string) => INFO.get(h)?.sido ?? "서울";
export const hubsOf = (sido: string) => HUBS.filter((h) => h.sido === sido).sort((a, b) => ko(a.name, b.name));
export const hubName = (h: string) => INFO.get(h)?.name ?? NAMES[h] ?? h;
/** 어디에 있는지: 성수 → 서울 성동구, 강릉 → 강원 */
export const hubWhere = (h: string) => { const i = INFO.get(h); if (!i || i.sido === h) return ""; return [`${h}시`, `${h}군`].includes(i.area) && !i.lines.length ? i.sido : `${i.sido} ${i.area}`.trim(); };
/** 네이버 지도에서 찾을 때 쓰는 이름 */
export const hubQuery = (h: string) => {
  const i = INFO.get(h), s = hubSido(h), n = hubName(h).replace(/\(.+\)$/, "");
  if (i && /\(/.test(h) && !i.lines.length) return `${s} ${i.area}`;
  if (i && /\(/.test(h) && !NAMES[h]) return `${s} ${i.area} ${n}`;
  return s === "서울" || s === h || n.startsWith(s) ? n : `${s} ${n}`;
};
export const minutes = (m: number) => m <= 10 ? "10분 이내" : m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
export const ro = (w: string) => { const c = (w.charCodeAt(w.length - 1) - 44032) % 28; return w + (!c || c === 8 ? "로" : "으로"); };

const CHO = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const cho = (s: string) => [...s].map((c) => { const n = c.charCodeAt(0) - 44032; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join("");
const plain = (s: string) => s.toLowerCase().replace(/[\s·.()\-]/g, "");
const KEYS = HUBS.map((h) => { const n = plain(h.name), b = n.replace(/역$/, ""); return { h, n, b, k: plain(h.key), c: cho(b), lines: h.lines.map(plain), where: plain(h.sido + h.area) }; });
/** 역 이름, 초성(ㅎㄱ), 노선(2호선), 구·시 이름으로 찾는다. 이름이 비슷한 순서로 돌려준다. */
export function search(text: string): Hub[] {
  const q = plain(text);
  if (!q) return [];
  const b = q.length > 1 ? q.replace(/역$/, "") : q, initials = /^[ㄱ-ㅎ]+$/.test(q);
  const rank = (x: (typeof KEYS)[number]) => {
    if (initials) return x.c === q ? 0 : x.c.startsWith(q) ? 2 : x.c.includes(q) ? 3 : 9;
    if (x.n === q || x.b === b || x.k === b) return 0;
    if (x.lines.includes(q)) return 1;
    if (x.b.startsWith(b)) return 2;
    if (x.n.includes(b) || x.k.includes(b)) return 3;
    if (q.length > 1 && (x.where.includes(q) || x.lines.some((l) => l.includes(q)))) return 4;
    return 9;
  };
  return KEYS.map((x) => [rank(x), x.h] as const).filter(([r]) => r < 9).sort(([a, x], [c, y]) => a - c || y.pick - x.pick || ko(x.name, y.name)).map(([, h]) => h);
}
/** 두 점 사이의 직선거리(km) */
export function km(aLat: number, aLon: number, bLat: number, bLon: number) {
  const r = Math.PI / 180, x = (bLon - aLon) * r * Math.cos(((aLat + bLat) / 2) * r), y = (bLat - aLat) * r;
  return 6371 * Math.hypot(x, y);
}
/** 지도에서 찍은 곳과 가까운 순서. 찍은 위치는 이 계산에만 쓰고 저장하거나 보내지 않는다. */
export const near = (lat: number, lon: number, n = 4) => HUBS.map((h) => ({ h, km: km(lat, lon, h.lat, h.lon) })).sort((a, b) => a.km - b.km).slice(0, n);
export const distance = (d: number) => (d < 1 ? `${Math.max(10, Math.round(d * 100) * 10)}m` : `${d.toFixed(1)}km`);
