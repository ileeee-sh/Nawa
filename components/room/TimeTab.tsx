"use client";
import { useEffect, useMemo, useState } from "react";
import { Credit, WeatherRow } from "@/components/Weather";
import { api, type MyCalendar } from "@/lib/api";
import { LEN, addDays, bestSlots, clock, covers, day, defaultRange, fromInput, key, time, toDate, toInput, type Range } from "@/lib/time";
import { weatherAt } from "@/lib/weather";
import { current, firstRegion, hostName, ranked, timeKey, type RoomProps } from "./shared";
import Vote, { useRun } from "./Vote";

const options = (a: number, b: number) => ([["오전", 0, 720], ["오후", 720, 1441]] as const).map(([g, x, y]) => {
  const o = [];
  for (let t = Math.max(a, x); t <= b && t < y; t += 30) o.push(<option key={t} value={t}>{time(t)}</option>);
  return o.length ? <optgroup key={g} label={g}>{o}</optgroup> : null;
});
type Busy = { title: string; start: number; end: number };
const planned = (c: MyCalendar | null, k: string, not: string): Busy[] => {
  if (!c) return [];
  const prev = key(addDays(toDate(k), -1));
  return [...c.schedules.map((s) => ({ d: s.day, title: s.title, start: s.start, end: s.end })), ...c.meetups.filter((x) => x.id !== not).map((x) => ({ d: x.day, title: x.title, start: x.start, end: x.start + 180 }))]
    .flatMap((x) => x.d === k ? [x] : x.d === prev && x.end > 1440 ? [{ ...x, start: x.start - 1440, end: x.end - 1440 }] : []).sort((a, b) => a.start - b.start);
};
const said = (l: Busy[]) => l.map((b) => `${clock(b.start)} ~ ${clock(b.end)} ${b.title}`).join(", ");

export default function TimeTab({ m, draft, update, reload }: RoomProps) {
  const mine = m.people.find((p) => p.id === m.me)!;
  const [days, setDays] = useState<Record<string, Range>>({}), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [cal, setCal] = useState<MyCalendar | null>(null);
  useEffect(() => { api.calendar().then(setCal, () => {}); }, []);
  const get = (k: string): Range => (k in days ? days[k] : k in mine.days ? mine.days[k] : defaultRange(k));
  const set = (k: string, r: Range) => setDays({ ...days, [k]: r });
  const save = async () => {
    setBusy(true); setErr("");
    try { await api.answer(m.id, Object.fromEntries(m.dates.map((k) => [k, get(k)]))); await reload(); setDays({}); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  const { busy: voting, err: bad, run } = useRun(reload), [idea, setIdea] = useState<{ day: string; start: number } | null>(null);
  const slots = useMemo(() => bestSlots(m.dates, m.people), [m]), { when } = current(m, draft), answered = m.people.filter((p) => p.answered);
  const cant = when ? answered.filter((p) => !covers(p, when.date, when.start)) : [];
  const clash = when ? planned(cal, when.date, m.id).filter((b) => b.start < when.start + LEN && b.end > when.start) : [];
  const region = firstRegion(m), at = !m.hub && !region && m.my_origin ? weatherAt(m.my_origin) : weatherAt(m.hub, region);
  const all = ranked(m, "time"), top = slots.slice(0, 3), extra = all.filter((p) => !top.some((s) => timeKey(s.day, s.from) === p.key)), my = idea ?? { day: when?.date ?? m.dates[0], start: when?.start ?? 1140 };
  const vote = (d: string, s: number) => { const p = all.find((x) => x.key === timeKey(d, s)), t = `${day(d)} ${time(s)}`; return <Vote m={m} p={p} what={t} busy={voting} on={when?.date === d && when.start === s} choose="이 시간으로 정하기" chosen="고른 시간" onChoose={() => update({ date: d, start: s })} onVote={() => run(() => p ? api.vote(m.id, p.id, !p.votes.includes(m.me)) : api.propose(m.id, "time", { day: d, start: s }))} onRemove={p?.by ? () => run(() => api.removeProposal(m.id, p.id)) : undefined} />; };
  return <>
    <section><h2>내가 되는 시간</h2>
      {m.dates.map((k) => {
        const r = get(k), l = planned(cal, k, m.id);
        return (
          <div className="dayrow" key={k}>
            <div><b>{day(k)}</b><button className="chip" aria-pressed={!r} onClick={() => set(k, r ? null : defaultRange(k))}>안 돼요</button></div>
            {r && <div className="range">
              <select className="in" aria-label={`${day(k)} 시작`} value={r[0]} onChange={(e) => { const s = +e.target.value; set(k, [s, Math.max(r[1], s + LEN)]); }}>{options(0, 1440 - LEN)}</select><span>~</span>
              <select className="in" aria-label={`${day(k)} 끝`} value={r[1]} onChange={(e) => set(k, [r[0], +e.target.value])}>{options(r[0] + LEN, 1440)}</select>
            </div>}
            <WeatherRow at={at} date={k} />
            {l.length > 0 && <p className="s" style={{ marginTop: 4 }}>이날 내 일정: {said(l)}</p>}
          </div>
        );
      })}
      {m.dates.length > 1 && get(m.dates[0]) && <button className="link" onClick={() => setDays(Object.fromEntries(m.dates.map((k) => [k, get(m.dates[0])])))}>첫 날짜 시간을 모두에 적용</button>}
      {err && <p className="err" role="alert">{err}</p>}
      {mine.answered && Object.keys(days).length > 0 && <p className="warn" role="status" style={{ marginTop: 10 }}>바꾼 시간이 아직 저장되지 않았어요.</p>}
      <button className="btn" disabled={busy} onClick={save}>{mine.answered ? "바꾼 시간 저장" : "이대로 알려주기"}</button><Credit at={at} />
    </section>
    <section><h2>추천 시간</h2>
      {slots.length ? top.map((s) => {
        const on = when?.date === s.day && when.start >= s.from && when.start <= s.last;
        return (
          <div className={`pick${on ? " on" : ""}`} key={s.day}>
            <b>{day(s.day)}</b><span className="s">{time(s.from)} ~ {time(s.last + LEN)}</span><span className="s">{s.no.length ? `${s.yes.length}명 가능 · 어려운 사람: ${s.no.map((p) => p.name).join(", ")}` : `답한 ${s.yes.length}명 모두 가능`}</span>
            {on && answered.map((p) => { const r = p.days[s.day]; return <span className="rng" key={p.id}><span>{p.name}</span><span>{r && <i style={{ left: `${r[0] / 14.4}%`, width: `${(r[1] - r[0]) / 14.4}%` }} />}</span></span>; })}
            {vote(s.day, s.from)}
          </div>
        );
      }) : <p className="s">{answered.length < 2 ? "두 명 이상 답하면 모두 되는 시간을 찾아드려요." : "2시간 이상 겹치는 시간이 없어요. 날짜를 더해보세요."}</p>}
      <h2>함께 제안한 시간</h2><p className="s">누구나 원하는 시간을 올리고 투표할 수 있어요.</p>
      {extra.map((p) => { const no = answered.filter((x) => !covers(x, p.day!, p.start!)); return <div className={`pick${when?.date === p.day && when.start === p.start ? " on" : ""}`} key={p.id}><b>{day(p.day!)} {time(p.start!)}</b>{no.length > 0 && <span className="s">어려운 사람: {no.map((x) => x.name).join(", ")}</span>}{vote(p.day!, p.start!)}</div>; })}
      <div className="two" style={{ marginTop: 10 }}>
        <input className="in" type="date" id="date" aria-label="날짜" min={key(new Date())} value={my.day} onChange={(e) => e.target.value && setIdea({ ...my, day: e.target.value })} />
        <input className="in" type="time" id="start" aria-label="시각" value={toInput(my.start)} onChange={(e) => e.target.value && setIdea({ ...my, start: fromInput(e.target.value) })} />
      </div>
      <div className="row" style={{ marginTop: 8 }}><button className="btn line small" disabled={voting} onClick={() => run(() => api.propose(m.id, "time", { day: my.day, start: my.start }))}>이 시간 제안하기</button>{m.is_host && <button className="btn line small" onClick={() => update({ date: my.day, start: my.start })}>투표 없이 바로 정하기</button>}</div>
      {bad && <p className="err" role="alert">{bad}</p>}
      {when && <p style={{ marginTop: 12 }}>지금 고른 시간: <b>{day(when.date)} {time(when.start)}</b></p>}
      {cant.length > 0 && <p className="s">이 시간이 어려운 사람: {cant.map((p) => p.name).join(", ")}</p>}
      {!m.is_host && <p className="s" style={{ marginTop: 10 }}>투표 결과를 보고 {hostName(m)} 님이 최종 시간을 정해요.</p>}
      {clash.length > 0 && <p className="warn" style={{ marginTop: 8 }}>내 일정과 겹쳐요: {said(clash)}</p>}
    </section>
  </>;
}
