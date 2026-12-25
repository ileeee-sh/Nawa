import { addDays, key, toDate } from "./time.ts";
import { hubInfo, km } from "./places.ts";
/** 시·도와 날씨가 많이 다른 도시의 좌표. 날씨 서비스에는 이 좌표만 보내고 출발지나 이름은 보내지 않는다. */
export const AT: Record<string, [number, number]> = {
  서울: [37.57, 126.98], 경기: [37.27, 127.01], 인천: [37.46, 126.71], 강원: [37.88, 127.73], 세종: [36.48, 127.29], 대전: [36.35, 127.38], 충북: [36.64, 127.49], 충남: [36.6, 126.67],
  광주: [35.16, 126.85], 전북: [35.82, 127.15], 전남: [34.95, 127.49], 대구: [35.87, 128.6], 경북: [36.57, 128.73], 부산: [35.18, 129.08], 울산: [35.54, 129.31], 경남: [35.23, 128.68], 제주: [33.5, 126.53],
  강릉: [37.75, 128.88], 속초: [38.21, 128.59], 동해: [37.52, 129.11], 삼척: [37.45, 129.17], 태백: [37.16, 128.99], 원주: [37.34, 127.92], 천안: [36.82, 127.11], 목포: [34.81, 126.39], 여수: [34.76, 127.66],
  포항: [36.02, 129.34], 경주: [35.86, 129.22], 구미: [36.12, 128.34], 진주: [35.18, 128.11], 통영: [34.85, 128.43], 서귀포: [33.25, 126.56], 동두천: [37.9, 127.06], 파주: [37.76, 126.78], 이천: [37.27, 127.44], 군산: [35.97, 126.74],
};
/** 같은 시·도 안에서 가장 가까운 날씨 지점 */
export function weatherAt(hub: string | null, region?: string | null): string {
  if (!hub) return region || "서울";
  if (hub in AT) return hub;
  const h = hubInfo(hub);
  if (!h) return region || "서울";
  return Object.keys(AT).filter((k) => k === h.sido || hubInfo(k)?.sido === h.sido).map((k) => [km(h.lat, h.lon, ...AT[k]), k] as const).sort((a, b) => a[0] - b[0])[0]?.[1] ?? h.sido;
}
export type Hour = { temp: number; pop: number; wind: number; code: number; rough?: boolean };
export type Forecast = { days: Record<string, { lo: number; hi: number; pop: number; code: number }>; hours: Record<string, Hour>; source?: "kma" };
export type Sky = "맑음" | "구름 많음" | "흐림" | "비" | "눈";
export const sky = (c: number): Sky => (c >= 71 && c <= 77) || c === 85 || c === 86 ? "눈" : c >= 51 ? "비" : c >= 3 ? "흐림" : c === 2 ? "구름 많음" : "맑음";
export const DAYS = 10;
export const ahead = (k: string, now = new Date()) => Math.round((toDate(k).getTime() - toDate(key(now)).getTime()) / 864e5);
export const opensOn = (k: string) => key(addDays(toDate(k), -DAYS));

// 응답을 그대로 믿지 않고 필요한 값만 숫자로 옮긴다.
export function parse(j: any): Forecast {
  const days: Forecast["days"] = {}, hours: Forecast["hours"] = {}, d = j.daily, h = j.hourly, n = (v: unknown) => { if (typeof v !== "number") throw new Error("weather"); return v; };
  d.time.forEach((t: string, i: number) => { try { days[t] = { lo: Math.round(n(d.temperature_2m_min[i])), hi: Math.round(n(d.temperature_2m_max[i])), pop: d.precipitation_probability_max[i] ?? 0, code: n(d.weather_code[i]) }; } catch {} });
  h.time.forEach((t: string, i: number) => { try { hours[t.slice(0, 13)] = { temp: Math.round(n(h.temperature_2m[i])), pop: h.precipitation_probability[i] ?? 0, wind: n(h.wind_speed_10m[i]), code: n(h.weather_code[i]) }; } catch {} });
  return { days, hours };
}
const cache = new Map<string, { t: number; p: Promise<Forecast> }>();
export function forecast(at: string): Promise<Forecast> {
  const c = cache.get(at);
  if (c && Date.now() - c.t < 36e5) return c.p;
  const p = kma(at).catch(() => openMeteo(at));
  p.catch(() => cache.delete(at));
  cache.set(at, { t: Date.now(), p });
  return p;
}
/** 기상청 예보. 우리 서버가 인증키를 붙여 대신 불러온다. */
async function kma(at: string): Promise<Forecast> {
  const r = await fetch(`/api/weather?at=${encodeURIComponent(at)}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error("weather");
  return r.json();
}
/** 기상청 인증키가 없거나 기상청이 답하지 않을 때 대신 쓴다. */
function openMeteo(at: string): Promise<Forecast> {
  const [lat, lon] = AT[at] ?? AT.서울;
  const q = new URLSearchParams({ latitude: String(lat), longitude: String(lon), timezone: "Asia/Seoul", forecast_days: String(DAYS + 2), wind_speed_unit: "ms",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max", hourly: "temperature_2m,precipitation_probability,weather_code,wind_speed_10m" });
  return fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: AbortSignal.timeout(10000) }).then((r) => { if (!r.ok) throw new Error("weather"); return r.json(); }).then(parse);
}
/** 만나는 시각의 기온과 바람, 그때부터 3시간 동안의 강수확률 */
export function meeting(f: Forecast, k: string, start: number): Hour | null {
  const l: Hour[] = [];
  for (let i = 0; i <= 3; i++) { const h = Math.floor(start / 60) + i, d = key(addDays(toDate(k), Math.floor(h / 24))), v = f.hours[`${d}T${String(h % 24).padStart(2, "0")}`]; if (v) l.push(v); }
  if (!l.length) return null;
  const worst = l.reduce((a, b) => (b.pop > a.pop ? b : a));
  return { temp: l[0].temp, pop: worst.pop, wind: Math.max(...l.map((v) => v.wind)), code: worst.pop >= 60 ? worst.code : l[0].code, ...(l[0].rough && { rough: true }) };
}
export type Advice = { out: -1 | 0 | 1; title: string; text: string };
export function advice(w: Hour): Advice {
  const indoor = (text: string): Advice => ({ out: -1, title: "실내 일정 추천", text });
  if (w.pop >= 60) { const s = sky(w.code) === "눈" || w.temp <= 0; return indoor(`${s ? "눈" : "비"} 올 확률이 ${w.pop}%예요. ${s ? "길이 미끄러울 수 있어요." : "우산을 챙기세요."}`); }
  if (w.temp >= 31) return indoor("무더워서 오래 걷기 힘들어요. 물을 챙기세요.");
  if (w.temp <= 0) return indoor("만나는 때 0도 이하예요. 장갑과 목도리를 챙기세요.");
  if (w.wind >= 9) return indoor("바람이 강해요. 야외에 오래 있기는 힘들어요.");
  if (w.temp >= 14 && w.temp <= 28 && w.pop < 30) return { out: 1, title: "피크닉하기 좋은 날", text: "야외에서 오래 있기에도 좋은 기온이에요." };
  return { out: 0, title: "짧은 산책은 괜찮아요", text: w.temp < 10 ? "쌀쌀해요. 겉옷을 챙기고 야외는 짧게 잡으세요." : "얇은 겉옷을 챙기세요." };
}
