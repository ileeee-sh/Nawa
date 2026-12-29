import type { Spot } from "./geo.ts";
import type { Route, Step } from "./route.ts";
/** 버스 번호까지 나오는 실제 경로(카카오맵 대중교통 경로 조회, 하루 1,000건 무료). 결과는 저장하지 않고 화면에 보여주기만 한다. */
export const transitOn = process.env.NEXT_PUBLIC_TRANSIT === "1";
type KStep = { properties?: { type?: string; time?: number; stops?: { name?: string }[]; vehicles?: { name?: string }[] } };
/** 카카오 응답에서 화면에 필요한 것만 남긴다. 경로가 없으면 빈 목록 */
export function parse(data: any): Route[] {
  if (!data || typeof data.status !== "string") throw new Error("transit");
  if (data.status !== "OK") return [];
  return ((data.routes ?? []) as { properties?: { totalTime?: number; fare?: { value?: number; min?: number } }; steps?: KStep[] }[]).slice(0, 3).map((r) => {
    const steps = (r.steps ?? []).flatMap((s): Step[] => {
      const p = s.properties ?? {}, t = Math.max(1, Math.round((p.time ?? 0) / 60)), at = p.stops ?? [], names = [...new Set((p.vehicles ?? []).map((v) => (v.name ?? "").replace(/^수도권\s*/, "")).filter(Boolean))];
      if (!p.time) return [];
      if (p.type !== "BUS" && p.type !== "SUBWAY") return [{ k: "walk", t, name: "걷기" }];
      const bus = p.type === "BUS", station = (n?: string) => (n && !bus && !n.endsWith("역") ? `${n}역` : n), more = names.length > 5 ? ` 외 ${names.length - 5}개` : "";
      return [{ k: bus ? "bus" : "sub", t, name: bus ? `${names.slice(0, 5).join("·")}${more} 버스`.trim() : names.join("·") || "지하철", from: station(at[0]?.name), to: station(at.at(-1)?.name), stops: at.length > 1 ? at.length - 1 : undefined }];
    });
    const f = r.properties?.fare;
    return { t: Math.max(1, Math.round((r.properties?.totalTime ?? 0) / 60)) || steps.reduce((n, s) => n + s.t, 0), steps, fare: f?.value || f?.min || undefined };
  }).filter((r) => r.steps.length);
}
/** 우리 서버를 거쳐 부른다. 키가 브라우저에 나오지 않고, 로그인한 유저만 쓸 수 있다. */
export async function exact(a: Spot, b: Spot, token: string): Promise<Route[]> {
  const r = await fetch("/api/transit", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify({ from: [a.x, a.y], to: [b.x, b.y] }) });
  if (!r.ok) throw new Error(r.status === 429 ? "limit" : "transit");
  return r.json();
}
