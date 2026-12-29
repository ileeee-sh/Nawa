import { hubInfo, hubName, hubSido, hubWhere } from "./places.ts";
/** 구체적인 위치. n은 유저가 적은 이름이나 정류장 이름, y는 위도, x는 경도 */
export type Spot = { n: string; y: number; x: number };
/** 고른 곳. hub는 역이나 도시, spot이 있으면 그 역 근처의 구체적인 위치 */
export type Loc = { hub: string | null; spot: Spot | null };
export const NONE: Loc = { hub: null, spot: null };
export const picked = (l: Loc) => !!(l.hub || l.spot);
export const locName = (l: Loc) => (l.spot ? l.spot.n : l.hub ? hubName(l.hub) : "");
export const locWhere = (l: Loc) => (l.spot ? (l.hub ? `${hubName(l.hub)} 근처` : "핀으로 정한 곳") : l.hub ? hubWhere(l.hub) : "");
export const locKey = (l: Loc) => (l.spot ? `${l.spot.n}@${l.spot.y},${l.spot.x}` : l.hub ?? "");
export const sameLoc = (a: Loc, b: Loc) => locKey(a) === locKey(b);
export const locSido = (l: Loc) => (l.hub ? hubSido(l.hub) : "서울");
/** 지도와 길찾기에 쓰는 점 */
export function point(l: Loc): Spot | null {
  if (l.spot) return l.spot;
  const h = l.hub ? hubInfo(l.hub) : undefined;
  return h ? { n: h.name, y: h.lat, x: h.lon } : null;
}
const enc = (p: Spot) => `${encodeURIComponent(p.n.replace(/[,/]/g, " "))},${p.y},${p.x}`;
export const kakaoRoute = (a: Spot, b: Spot, by: "traffic" | "walk" = "traffic") => `https://map.kakao.com/link/by/${by}/${enc(a)}/${enc(b)}`;
export const kakaoMap = (p: Spot) => `https://map.kakao.com/link/map/${enc(p)}`;
