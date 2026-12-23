export type Range = [number, number] | null; // 분 단위. null은 "안 돼요"
export type Person = { id: string; name: string; is_host: boolean; answered: boolean; days: Record<string, Range> };
export type Slot = { day: string; from: number; last: number; yes: Person[]; no: Person[] };

export const LEN = 120; // 최소 만남 시간
const DN = "일월화수목금토";
const p2 = (n: number) => String(n).padStart(2, "0");

export const key = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const toDate = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d); };
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const day = (k: string) => { const d = toDate(k); return `${d.getMonth() + 1}/${d.getDate()} (${DN[d.getDay()]})`; };
export const time = (m: number) => {
  if (m === 1440) return "밤 12:00";
  const h = Math.floor(m / 60);
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${p2(m % 60)}`;
};
export const toInput = (m: number) => `${p2(Math.floor(m / 60))}:${p2(m % 60)}`;
export const fromInput = (v: string) => { const [h, m] = v.split(":").map(Number); return h * 60 + m; };
export const defaultRange = (k: string): Range => [0, 6].includes(toDate(k).getDay()) ? [780, 1320] : [1140, 1380];
/** 자정을 넘긴 시각도 보여준다: 1500 → 다음 날 오전 1:00 */
export const clock = (m: number) => (m >= 1440 ? "다음 날 " : m < 0 ? "전날 " : "") + time(((m % 1440) + 1440) % 1440);
export const covers = (p: Person, k: string, start: number) => {
  const r = p.days[k];
  return !!r && r[0] <= start && r[1] >= start + LEN;
};

/** 답한 사람들이 가장 많이 겹치는 시간을 날짜마다 하나씩 찾아, 인원이 많은 순서로 돌려준다. */
export function bestSlots(dates: string[], people: Person[]): Slot[] {
  const answered = people.filter((p) => p.answered);
  const out: Slot[] = [];
  for (const k of dates) {
    let best: Slot | null = null;
    for (let t = 0; t <= 1440 - LEN; t += 30) {
      const yes = answered.filter((p) => covers(p, k, t));
      if (!best || yes.length > best.yes.length) {
        best = { day: k, from: t, last: t, yes, no: answered.filter((p) => !yes.includes(p)) };
      } else if (best.last === t - 30 && yes.length === best.yes.length && yes.every((p) => best!.yes.includes(p))) {
        best.last = t;
      }
    }
    if (best && best.yes.length > 1) out.push(best);
  }
  return out.sort((a, b) => b.yes.length - a.yes.length || (a.day < b.day ? -1 : 1));
}

export function calendarLink(title: string, k: string, start: number, place: string | null, details = "", length = 180) {
  const at = (m: number) => {
    const d = toDate(k);
    d.setMinutes(m);
    return `${key(d).replaceAll("-", "")}T${p2(d.getHours())}${p2(d.getMinutes())}00`;
  };
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${at(start)}/${at(start + length)}`, ctz: "Asia/Seoul" });
  if (place) q.set("location", place);
  if (details) q.set("details", details);
  return `https://calendar.google.com/calendar/render?${q}`;
}
