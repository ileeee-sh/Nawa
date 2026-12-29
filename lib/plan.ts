import type { Spot } from "./geo.ts";
import type { Shop } from "./shops.ts";
/** d는 만나는 시각부터 센 분. 만나는 시각을 바꾸면 일정도 함께 움직인다. d가 없으면 시각 없이 순서만 정한 일정이다. */
export type Item = { n: string; d?: number; s?: Shop; p?: Spot };
export const PURPOSE = ["친구", "데이트", "가족", "회식", "스터디", "여행", "기타"];
/** 친구 모임, 여행, 모임 */
export const purposeText = (p: string) => (p === "여행" ? "여행" : p === "기타" ? "모임" : `${p} 모임`);
const DEFAULT: Record<string, string[]> = { 친구: ["식사", "카페", "보드게임"], 데이트: ["전시 관람", "식사", "산책"], 가족: ["식사", "카페", "공원 산책"], 회식: ["저녁 식사", "2차", "해산"], 스터디: ["스터디룸", "식사", "정리 모임"], 여행: ["모여서 출발", "관광", "식사", "숙소"], 기타: ["식사", "카페"] };
export const defaultPlan = (purpose: string): Item[] => (DEFAULT[purpose] ?? DEFAULT.친구).map((n, i) => ({ n, d: i * 90 }));
export const QUICK = ["카페", "술집", "노래방", "영화", "전시 관람", "방탈출", "산책", "피크닉", "쇼핑"];
export const isOutdoor = (n: string) => /산책|공원|피크닉|야외|등산|한강|걷기/.test(n);
/** 야외 일정을 겹치지 않는 실내 일정으로 바꾼다. */
export function indoor(p: Item[]): Item[] {
  const out = [...p];
  out.forEach((x, i) => { if (isOutdoor(x.n)) out[i] = { n: ["전시 관람", "카페", "보드게임", "영화"].find((q) => !out.some((y) => y.n === q)) ?? "실내 카페", ...(x.d !== undefined && { d: x.d }) }; });
  return out;
}
const last = (p: Item[]) => Math.max(...p.map((x) => x.d ?? -Infinity));
/** 다음 일정의 시각. 앞의 가장 늦은 일정에서 90분 뒤 */
export const next = (p: Item[]) => (last(p) > -Infinity ? Math.min(1440, last(p) + 90) : 0);
export const timed = (p: Item[]) => p.some((x) => x.d !== undefined);
/** 시각을 바꾸거나 뺀다. */
export const at = (x: Item, d?: number): Item => { const { d: _, ...rest } = x; return d === undefined ? rest : { ...rest, d }; };
/** 순서만 정하던 일정에는 시각 없이 더한다. */
export const add = (p: Item[], n: string): Item[] => [...p, at({ n }, p.length && !timed(p) ? undefined : next(p))];
/** 시각이 있는 일정은 시간 순서에 맞춰, 없는 일정은 맨 뒤에 넣는다. */
export const insert = (p: Item[], x: Item): Item[] => { const i = x.d === undefined ? -1 : p.findIndex((y) => y.d !== undefined && y.d > x.d!); return i < 0 ? [...p, x] : [...p.slice(0, i), x, ...p.slice(i)]; };
/** 순서를 바꿀 때 시각은 자리에 남기고 할 일만 바꾼다. */
export const swap = (p: Item[], i: number, j: number): Item[] => p.map((x, k) => k === i ? at(p[j], x.d) : k === j ? at(p[i], x.d) : x);
/** 앞 일정보다 빠르거나 같은 시각이 있는지 */
export const late = (p: Item[]) => { const t = p.flatMap((x) => x.d ?? []); return t.some((d, i) => i > 0 && d <= t[i - 1]); };
/** 약속이 끝나는 때(분). 캘린더에 쓴다. */
export const length = (p: Item[]) => Math.max(120, last(p) + 90);
/** 다른 기준 시각으로 올린 일정을 지금 만나는 시각에 맞춘다. 시계에 보이는 시각은 그대로다. */
export const rebase = (p: Item[], from: number, to: number): Item[] => p.map((x) => (x.d === undefined ? x : at(x, offset(to, (((from + x.d) % 1440) + 1440) % 1440))));
export const same = (a: Item, b: Item) => a.n.toLowerCase() === b.n.toLowerCase() && a.s?.n === b.s?.n && a.p?.n === b.p?.n;
/** 시각을 직접 고쳤을 때: 만나기 12시간 전보다 이르면 다음 날로 본다. */
export const offset = (start: number, t: number) => { const d = t - start; return d < -720 ? d + 1440 : d; };
