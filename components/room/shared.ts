import type { Draft, Meetup } from "@/lib/api";
import { defaultPlan, type Item } from "@/lib/plan";
import { bestSlots } from "@/lib/time";
export type Now = { date: string; start: number };
/** 아직 확정 전이면 만든 사람이 고른 값, 없으면 추천값을 쓴다. */
export function current(m: Meetup, d: Draft) {
  const best = bestSlots(m.dates, m.people)[0], when: Now | null = d.date !== null && d.start !== null ? { date: d.date, start: d.start } : best ? { date: best.day, start: best.from } : null;
  const n = (h: string) => m.people.filter((p) => p.vote === h).length;
  const top = [...m.places].sort((a, b) => n(b.hub) - n(a.hub))[0];
  return { when, hub: d.hub ?? top?.hub ?? null, plan: (d.plan ?? defaultPlan(m.purpose)) as Item[], voters: (h: string) => m.people.filter((p) => p.vote === h) };
}
export type RoomProps = { m: Meetup; draft: Draft; update: (d: Partial<Draft>) => void; reload: () => Promise<void> };
