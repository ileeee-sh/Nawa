import { addDays, key, toDate } from "./time.ts";
import { hubInfo, km } from "./places.ts";
/** 시·도와 날씨가 많이 다른 도시의 좌표. 날씨 서비스에는 이 좌표만 보내고 출발지나 이름은 보내지 않는다. */
export const AT: Record<string, [number, number]> = {
  서울: [37.57, 126.98], 경기: [37.27, 127.01], 인천: [37.46, 126.71], 강원: [37.88, 127.73], 세종: [36.48, 127.29], 대전: [36.35, 127.38], 충북: [36.64, 127.49], 충남: [36.6, 126.67],
  광주: [35.16, 126.85], 전북: [35.82, 127.15], 전남: [34.95, 127.49], 대구: [35.87, 128.6], 경북: [36.57, 128.73], 부산: [35.18, 129.08], 울산: [35.54, 129.31], 경남: [35.23, 128.68], 제주: [33.5, 126.53],
  강릉: [37.75, 128.88], 속초: [38.21, 128.59], 동해: [37.52, 129.11], 삼척: [37.45, 129.17], 태백: [37.16, 128.99], 원주: [37.34, 127.92], 천안: [36.82, 127.11], 목포: [34.81, 126.39], 여수: [34.76, 127.66],
  포항: [36.02, 129.34], 경주: [35.86, 129.22], 구미: [36.12, 128.34], 진주: [35.18, 128.11], 통영: [34.85, 128.43], 서귀포: [33.25, 126.56], 동두천: [37.9, 127.06], 파주: [37.76, 126.78], 이천: [37.27, 127.44], 군산: [35.97, 126.74],
};
/** 군과 섬: 이름:위도:경도:중기예보를 빌려 쓰는 가까운 도시. 5일 안의 예보는 그 자리 좌표로 받는다. */
const COUNTY = "영도:35.09:129.07:부산 방어진:35.5:129.42:울산 강화:37.75:126.49:인천 영흥도:37.26:126.48:인천 홍천:37.7:127.89:강원 횡성:37.49:127.98:원주 영월:37.18:128.46:원주 평창:37.37:128.39:원주 정선:37.38:128.66:원주 철원:38.15:127.31:강원 화천:38.11:127.71:강원 양구:38.11:127.99:강원 인제:38.07:128.17:강원 고성(강원):38.38:128.47:속초 양양:38.08:128.62:속초 보은:36.49:127.73:충북 옥천:36.31:127.57:충북 영동:36.17:127.78:충북 진천(충북):36.86:127.44:충북 괴산:36.82:127.79:충북 음성:36.94:127.69:충북 단양:36.98:128.37:충북 증평:36.79:127.58:충북 금산:36.11:127.49:대전 부여:36.28:126.91:충남 서천:36.08:126.69:충남 청양:36.46:126.8:충남 홍성:36.6:126.66:충남 예산:36.68:126.84:충남 태안:36.75:126.3:충남 완주:35.9:127.16:전북 진안:35.79:127.42:전북 무주:36.01:127.66:전북 장수:35.65:127.52:전북 임실:35.62:127.29:전북 순창:35.37:127.14:전북 고창:35.44:126.7:전북 부안:35.73:126.73:전북 담양:35.32:126.99:광주 곡성:35.28:127.29:전남 구례:35.2:127.46:전남 고흥:34.61:127.28:전남 보성:34.77:127.08:전남 화순:35.06:126.99:광주 장흥:34.68:126.91:목포 강진:34.64:126.77:목포 해남:34.57:126.6:목포 영암:34.8:126.7:목포 무안:34.99:126.48:목포 함평:35.07:126.52:목포 영광:35.28:126.51:목포 장성:35.3:126.78:광주 완도:34.31:126.76:목포 진도:34.49:126.26:목포 신안:34.83:126.35:목포 군위:36.24:128.57:대구 의성:36.35:128.7:경북 청송:36.44:129.06:경북 영양:36.67:129.11:경북 영덕:36.41:129.37:포항 청도:35.65:128.73:경주 고령:35.73:128.26:구미 성주:35.92:128.28:구미 예천:36.66:128.45:경북 봉화:36.89:128.73:경북 울진:36.99:129.4:포항 울릉:37.48:130.91:울릉 의령:35.32:128.26:진주 함안:35.27:128.41:경남 창녕:35.54:128.49:경남 고성(경남):34.97:128.32:통영 남해:34.84:127.89:통영 하동:35.07:127.75:진주 산청:35.42:127.87:진주 함양:35.52:127.73:진주 거창:35.69:127.91:진주 합천:35.57:128.17:진주".split(" ").map((x) => x.split(":"));
for (const [k, y, x] of COUNTY) AT[k] = [+y, +x];
export const PARENT: Record<string, string> = Object.fromEntries(COUNTY.map(([k, , , p]) => [k, p]));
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
