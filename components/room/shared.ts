import type { Draft, Meetup, Proposal } from "@/lib/api";
import type { Loc } from "@/lib/geo";
import { defaultPlan, type Item } from "@/lib/plan";
import { bestSlots } from "@/lib/time";
export type Now = { date: string; start: number };
export const timeKey = (day: string, start: number) => `${day} ${start}`;
/** 표가 많은 순서. 같으면 먼저 올린 제안이 앞에 온다. */
export const ranked = (m: Meetup, kind: Proposal["kind"]) => m.proposals.filter((p) => p.kind === kind).sort((a, b) => b.votes.length - a.votes.length);
/** 아직 확정 전이면 만든 사람이 고른 값, 없으면 표를 가장 많이 받은 제안, 그것도 없으면 추천값을 쓴다. */
export function current(m: Meetup, d: Draft) {
  const best = bestSlots(m.dates, m.people)[0], time = ranked(m, "time").find((p) => p.votes.length), place = ranked(m, "place").find((p) => p.votes.length);
  const when: Now | null = d.date !== null && d.start !== null ? { date: d.date, start: d.start } : time ? { date: time.day!, start: time.start! } : best ? { date: best.day, start: best.from } : null;
  const loc: Loc = d.hub || d.spot ? { hub: d.hub, spot: d.spot } : place ? { hub: place.hub, spot: place.spot } : { hub: m.places[0]?.hub ?? null, spot: null };
  return { when, loc, hub: loc.hub, plan: (d.plan ?? defaultPlan(m.purpose)) as Item[], voted: (kind: Proposal["kind"], key: string) => m.proposals.find((p) => p.kind === kind && p.key === key)?.votes.length ?? 0 };
}
export const hostName = (m: Meetup) => m.people.find((p) => p.is_host)?.name;
export const firstRegion = (m: Meetup) => m.regions[0]?.split(" ")[0] ?? null;
export type RoomProps = { m: Meetup; draft: Draft; update: (d: Partial<Draft>) => void; reload: () => Promise<void> };
