import { PLACES } from "./hubs.ts";
export const REGIONS: Record<string, string[]> = Object.fromEntries(Object.entries(PLACES).map(([k, v]) => [k, Object.keys(v).filter(Boolean).sort((a, b) => a.localeCompare(b, "ko"))]));
/** 예: "서울 강남구·마포구", 고른 구가 없으면 "서울" */
export const regionText = (region: string | null, areas: string[] = []) => (region ? [region, areas.join("·")].filter(Boolean).join(" ") : "");

const INFO: Record<string, { sido: string; area: string }> = {};
for (const [sido, a] of Object.entries(PLACES)) for (const [area, l] of Object.entries(a)) for (const h of l) INFO[h] = { sido, area };
export const hubSido = (h: string) => INFO[h]?.sido ?? "서울";
export const hubsOf = (sido: string) => Object.values(PLACES[sido]).flat().sort((a, b) => a.localeCompare(b, "ko"));
const NAMES: Record<string, string> = { "광주(경기)": "광주", 봉선동: "봉선동", 전남대: "전남대", 울산성남동: "성남동" };
const isCity = (h: string) => { const i = INFO[h]; return !i || i.area === "" || i.area === h + "시" || h in NAMES; };
/** 화면에 보이는 이름: 성수 → 성수역, 수원 → 수원 */
export const hubName = (h: string) => NAMES[h] ?? (isCity(h) || h.endsWith("역") ? h : h + "역");
/** 어디에 있는지: 성수 → 서울 성동구, 수원 → 경기 */
export const hubWhere = (h: string) => { const i = INFO[h]; if (!i || i.sido === h) return ""; return isCity(h) && !(h in NAMES) ? i.sido : `${i.sido} ${i.area}`; };
/** 지도에서 찾을 때 쓰는 이름 */
export const hubQuery = (h: string) => { const s = hubSido(h), n = hubName(h); return s === "서울" || s === h || n.startsWith(s) ? n : `${s} ${n}`; };
export const minutes = (m: number) => m <= 10 ? "10분 이내" : m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ""}`;
export const ro = (w: string) => { const c = (w.charCodeAt(w.length - 1) - 44032) % 28; return w + (!c || c === 8 ? "로" : "으로"); };
