import type { Spot } from "./geo.ts";
import { HUBS, hubName, km } from "./places.ts";
/** 이동 방법. 키가 없어도 도보와 지하철 노선을 직접 계산해서 보여준다. 시간은 어림값이다. */
export type Step = { k: "walk" | "sub" | "bus" | "train" | "move"; t: number; name: string; from?: string; to?: string; stops?: number };
export type Route = { t: number; steps: Step[]; fare?: number };
type Net = { platforms: [string, string][]; links: [number, number, number][] };
const CITY = "시외", base = (l: string) => l.replace(" 급행", "");
export const walkMin = (d: number) => Math.max(1, Math.round(d * 17.3));
/** 걸어서 갈 거리인지 (직선 1.2km) */
export const near = (a: Spot, b: Spot) => km(a.y, a.x, b.y, b.x) <= 1.2;

const graphs = new WeakMap<Net, [number, number][][]>();
const graph = (n: Net) => {
  let g = graphs.get(n);
  if (!g) { g = n.platforms.map(() => []); for (const [a, b, m] of n.links) { g[a].push([b, m]); g[b].push([a, m]); } graphs.set(n, g); }
  return g;
};
export function estimate(net: Net, a: Spot, b: Spot): Route {
  const d = km(a.y, a.x, b.y, b.x), walk: Route = { t: walkMin(d), steps: [{ k: "walk", t: walkMin(d), name: "걷기", from: a.n, to: b.n }] };
  if (d <= 1.2) return walk;
  // 걸어갈 수 있는 역 여섯 곳까지, 없으면 가장 가까운 곳 하나
  const doors = (p: Spot) => {
    const l = HUBS.map((h) => ({ h, d: km(p.y, p.x, h.lat, h.lon) })).sort((x, y) => x.d - y.d), ok = l.filter((x) => x.d <= 1.8 && x.h.lines.length).slice(0, 6);
    return (ok.length ? [...ok, ...l.filter((x) => !x.h.lines.length && x.d <= 5).slice(0, 1)] : l.slice(0, 1)).map((x) => ({ key: x.h.key, d: x.d, t: x.d <= 1.8 ? x.d * 17.3 : 10 + x.d * 3.5 }));
  };
  const from = new Map(doors(a).map((x) => [x.key, x])), to = new Map(doors(b).map((x) => [x.key, x])), g = graph(net);
  const dist = net.platforms.map(([h]) => (from.has(h) ? from.get(h)!.t + 4 : Infinity)), prev = dist.map(() => -1), done = new Set<number>();
  // 승강장이 1,500개쯤이라 간단한 최단 경로 계산으로 충분하다.
  const queue = new Set(dist.map((t, i) => (t < Infinity ? i : -1)).filter((i) => i >= 0));
  while (queue.size) {
    let u = -1;
    for (const i of queue) if (u < 0 || dist[i] < dist[u]) u = i;
    queue.delete(u); done.add(u);
    for (const [v, m] of g[u]) if (!done.has(v) && dist[u] + m < dist[v]) { dist[v] = dist[u] + m; prev[v] = u; queue.add(v); }
  }
  let end = -1, best = Infinity;
  net.platforms.forEach(([h], i) => { const e = to.get(h); if (e && dist[i] + e.t < best) { best = dist[i] + e.t; end = i; } });
  if (end < 0) return { t: Math.round(17 + (d - 1.2) * 3.5), steps: [{ k: "move", t: Math.round(17 + (d - 1.2) * 3.5), name: "버스나 택시", from: a.n, to: b.n }] };
  const path = [end]; while (prev[path[0]] >= 0) path.unshift(prev[path[0]]);
  const steps: Step[] = [], first = net.platforms[path[0]][0], last = net.platforms[end][0];
  const door = (x: { d: number; t: number }, f: string, t: string) => { if (x.d > 0.03) steps.push(x.d <= 1.8 ? { k: "walk", t: Math.max(1, Math.round(x.t)), name: "걷기", from: f, to: t } : { k: "move", t: Math.round(x.t), name: "버스나 택시", from: f, to: t }); };
  door(from.get(first)!, a.n, hubName(first));
  let ride: (Step & { raw: number }) | null = null, on = "";
  const close = () => { if (ride) { const { raw, ...s } = ride; steps.push({ ...s, t: Math.max(1, Math.round(raw)) }); } ride = null; };
  for (let i = 1; i < path.length; i++) {
    const [h, l] = net.platforms[path[i - 1]], [h2, l2] = net.platforms[path[i]], m = dist[path[i]] - dist[path[i - 1]];
    if (h === h2) { if (base(l) !== base(l2) || l !== l2) close(); continue; }
    if (l !== l2 && l !== CITY && l2 !== CITY) { close(); steps.push({ k: "walk", t: Math.max(1, Math.round(m)), name: "걸어서 갈아타기", from: hubName(h), to: hubName(h2) }); continue; }
    const line = l === CITY || l2 === CITY ? CITY : l;
    if (!ride || on !== line) { close(); on = line; ride = { k: line === CITY ? "train" : "sub", t: 0, raw: 0, name: line === CITY ? "기차나 시외버스" : line, from: hubName(h), to: "", stops: 0 }; }
    if (line === CITY && [h, h2].includes("울릉")) ride.name = "버스와 배"; else if (line === CITY && (h === "제주" || h2 === "제주") && h !== "서귀포" && h2 !== "서귀포") ride.name = "비행기나 배";
    ride.raw += m; ride.stops!++; ride.to = hubName(h2);
  }
  close();
  door(to.get(last)!, hubName(last), b.n);
  const t = Math.round(best);
  return walk.t <= t ? walk : { t, steps };
}
/** 한 줄 요약: 1호선 → 2호선 */
export const summary = (r: Route) => r.steps.filter((s) => s.k !== "walk").map((s) => s.name).join(" → ") || "걷기";
