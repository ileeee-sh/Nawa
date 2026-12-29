"use client";
import { useState } from "react";
import HubSelect from "@/components/HubSelect";
import { api, type Meetup } from "@/lib/api";
import { locName, type Loc } from "@/lib/geo";
import { day, fromInput, key, time, toInput } from "@/lib/time";
import { useRun } from "./Vote";

/** 확정한 뒤 시간이나 장소를 바꾸기. 누구나 요청할 수 있고, 모두가 동의해야 바뀐다. */
export default function Change({ m, reload }: { m: Meetup; reload: () => Promise<void> }) {
  const c = m.change, { busy, err, run } = useRun(reload), now: Loc = { hub: m.hub, spot: m.spot };
  const [open, setOpen] = useState(false), [date, setDate] = useState(m.confirmed_date!), [start, setStart] = useState(m.confirmed_start!), [loc, setLoc] = useState<Loc>(now), [place, setPlace] = useState(m.place ?? "");
  const show = (d: string, s: number, l: Loc, p: string | null) => `${day(d)} ${time(s)} · ${[locName(l), p].filter(Boolean).join(" ") || "장소 미정"}`;
  if (c && !c.no_by && !c.late) {
    const yes = m.people.filter((p) => c.yes.includes(p.id)), wait = m.people.filter((p) => !c.yes.includes(p.id)), mine = c.yes.includes(m.me);
    return <div className="box" role="status"><b>{c.by} 님이 약속을 바꾸자고 했어요</b>
      <p style={{ marginTop: 6 }}><span className="s">지금</span> {show(m.confirmed_date!, m.confirmed_start!, now, m.place)}</p><p><span className="s">변경</span> <b>{show(c.day, c.start, { hub: c.hub, spot: c.spot }, c.place)}</b></p>
      <p className="s" style={{ marginTop: 6 }}>동의: {yes.map((p) => p.name).join(", ")}{wait.length > 0 && ` · 기다리는 중: ${wait.map((p) => p.name).join(", ")}`}</p><p className="s">모두 동의하면 바로 바뀌고, 한 명이라도 어렵다고 하면 지금 약속이 유지돼요.</p>
      {!mine && <><button className="btn" disabled={busy} onClick={() => run(() => api.answerChange(m.id, true, c))}>동의하기</button><button className="btn line" disabled={busy} onClick={() => run(() => api.answerChange(m.id, false, c))}>어려워요</button></>}
      {(c.mine || m.is_host) && <button className="link" disabled={busy} onClick={() => run(() => api.cancelChange(m.id))}>변경 요청 취소</button>}
      {err && <p className="err" role="alert">{err}</p>}</div>;
  }
  return <>
    {c && <p className="warn" role="status" style={{ marginTop: 12 }}>{c.no_by ? `${c.no_by} 님이 어렵다고 해서 지금 약속이 유지돼요.` : "모두 동의하기 전에 시간이 지나서 지금 약속이 유지돼요."} <span className="s">요청: {show(c.day, c.start, { hub: c.hub, spot: c.spot }, c.place)}</span></p>}
    {!open ? <button className="btn line" onClick={() => { setDate(m.confirmed_date!); setStart(m.confirmed_start!); setLoc(now); setPlace(m.place ?? ""); setOpen(true); }}>시간이나 장소 바꾸기</button>
      : <form className="box" onSubmit={async (e) => { e.preventDefault(); if (await run(() => api.requestChange(m.id, date, start, place, loc))) setOpen(false); }}><b>시간이나 장소 바꾸기</b><p className="s">{m.people.length > 1 ? "함께하는 모두가 동의하면 바뀌어요." : "혼자 있는 약속이라 바로 바뀌어요."}</p>
        <div className="two" style={{ marginTop: 8 }}><input className="in" type="date" id="cdate" aria-label="바꿀 날짜" required min={key(new Date())} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /><input className="in" type="time" id="cstart" aria-label="바꿀 시각" required value={toInput(start)} onChange={(e) => e.target.value && setStart(fromInput(e.target.value))} /></div>
        <HubSelect id="cplace" label="장소" value={loc} onChange={setLoc} empty="아직 안 정했어요" around={now} />
        <label className="field">자세한 장소 (선택)<input className="in" id="cdetail" value={place} maxLength={60} onChange={(e) => setPlace(e.target.value)} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy}>{m.people.length > 1 ? "변경 요청 보내기" : "바꾸기"}</button><button type="button" className="btn line" onClick={() => setOpen(false)}>취소</button></form>}
  </>;
}
