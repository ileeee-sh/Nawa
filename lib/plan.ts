import type { Spot } from "./geo.ts";
import type { Shop } from "./shops.ts";
/** d는 만나는 시각부터 센 분. 만나는 시각을 바꾸면 일정도 함께 움직인다. */
export type Item = { n: string; d: number; s?: Shop; p?: Spot };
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
  out.forEach((x, i) => { if (isOutdoor(x.n)) out[i] = { n: ["전시 관람", "카페", "보드게임", "영화"].find((q) => !out.some((y) => y.n === q)) ?? "실내 카페", d: x.d }; });
  return out;
}
export const add = (p: Item[], n: string): Item[] => [...p, { n, d: p.length ? Math.min(1440, Math.max(...p.map((x) => x.d)) + 90) : 0 }];
/** 순서를 바꿀 때 시각은 자리에 남기고 할 일만 바꾼다. */
export const swap = (p: Item[], i: number, j: number): Item[] => p.map((x, k) => k === i ? { ...p[j], d: x.d } : k === j ? { ...p[i], d: x.d } : x);
/** 시각을 직접 고쳤을 때: 만나기 12시간 전보다 이르면 다음 날로 본다. */
export const offset = (start: number, t: number) => { const d = t - start; return d < -720 ? d + 1440 : d; };
export const shopAt = (x: Item, hub: string | null) => (x.s && x.s.h === (hub ?? "") ? x.s : undefined);
