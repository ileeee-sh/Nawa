"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Gate from "@/components/Gate";
import { api, type MyCalendar } from "@/lib/api";
import { locName } from "@/lib/geo";
import { shopAt, type Item } from "@/lib/plan";
import { addDays, clock, day, fromInput, key, toDate, toInput } from "@/lib/time";

type Ev = { id: string; title: string; day: string; start: number; end: number; kind: string; own: boolean; where: string; hub: string | null; people: string[]; plan: Item[] };
type View = "year" | "month" | "day";
const KINDS = ["약속", "업무", "학교", "개인"];
const events = (c: MyCalendar): Ev[] => [
  ...c.schedules.map((s) => ({ ...s, own: true, where: "", hub: null, people: [], plan: [] })),
  ...c.meetups.map((m) => ({ id: m.id, title: m.title, day: m.day, start: m.start, end: m.start + Math.max(120, ...(m.plan ?? []).map((x) => x.d + 90)), kind: "약속", own: false, where: [locName(m), m.place].filter(Boolean).join(" "), hub: m.hub, people: m.people, plan: m.plan ?? [] })),
].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.start - b.start));
type Form = { id: string | null; title: string; start: string; end: string; kind: string };

function Cal() {
  const today = key(new Date());
  const [c, setC] = useState<MyCalendar | null>(null), [view, setView] = useState<View>("month"), [sel, setSel] = useState(today), [open, setOpen] = useState(""), [f, setF] = useState<Form | null>(null), [err, setErr] = useState("");
  const load = useCallback(async () => { try { setC(await api.calendar()); setErr(""); } catch (e) { setErr((e as Error).message); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!c) return <div className="card" role="status">{err || "불러오는 중이에요."}</div>;
  const all = events(c), on = (k: string) => all.filter((e) => e.day === k), d = toDate(sel), y = d.getFullYear(), mo = d.getMonth();
  const pick = (k: string) => { setSel(k); setOpen(""); setF(null); setErr(""); };
  const move = (n: number) => pick(key(view === "day" ? addDays(d, n) : view === "month" ? new Date(y, mo + n, 1) : new Date(y + n, mo, 1)));
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); if (!f) return;
    const a = fromInput(f.start), b = fromInput(f.end);
    if (a === b) return setErr("끝나는 시각을 시작과 다르게 정해주세요.");
    try { const id = await api.saveSchedule(f.id, { title: f.title, day: sel, start: a, end: b < a ? b + 1440 : b, kind: f.kind }); await load(); setF(null); setOpen(id); } catch (x) { setErr((x as Error).message); }
  };
  const len = f && f.start && f.end ? ((fromInput(f.end) - fromInput(f.start)) + 1440) % 1440 : 0;
  return (
    <div className="card"><h1>캘린더</h1>
      <div className="chips" style={{ marginTop: 12 }}>{([["year", "연"], ["month", "월"], ["day", "일"]] as const).map(([k, t]) => <button className="chip" key={k} aria-pressed={view === k} onClick={() => { setView(k); setF(null); }}>{t}</button>)}<button className="chip" onClick={() => { pick(today); if (view === "year") setView("month"); }}>오늘</button></div>
      <label className="field">날짜로 이동<input className="in" type="date" id="jump" min="2000-01-01" max="2100-12-31" value={sel} onChange={(e) => { if (/^(20\d\d|2100)-/.test(e.target.value)) { pick(e.target.value); if (view === "year") setView("month"); } }} /></label>
      <div className="mon" style={{ marginTop: 10 }}><button aria-label="이전" onClick={() => move(-1)}>‹</button><b aria-live="polite">{view === "year" ? `${y}년` : view === "month" ? `${y}년 ${mo + 1}월` : `${y}년 ${day(sel)}`}</b><button aria-label="다음" onClick={() => move(1)}>›</button></div>
      {view === "year" && <div className="year">{Array.from({ length: 12 }, (_, i) => { const p = `${y}-${String(i + 1).padStart(2, "0")}`, l = all.filter((e) => e.day.startsWith(p)); return <button key={p} className={l.length ? "has" : ""} onClick={() => { pick(l[0]?.day ?? `${p}-01`); setView("month"); }}>{i + 1}월<small>{l.length ? `일정 ${l.length}개` : "없음"}</small></button>; })}</div>}
      {view === "month" && <div className="cal">{[..."일월화수목금토"].map((x) => <span key={x} className="s">{x}</span>)}{Array.from({ length: new Date(y, mo, 1).getDay() }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: new Date(y, mo + 1, 0).getDate() }, (_, i) => { const k = key(new Date(y, mo, i + 1)), n = on(k).length; return <button key={k} className={`${n ? "has " : ""}${k === today ? "today" : ""}`} aria-pressed={k === sel} aria-label={`${day(k)}${n ? `, 일정 ${n}개` : ""}`} onClick={() => pick(k)}>{i + 1}</button>; })}</div>}
      {view !== "year" && <><h2>{day(sel)}{sel === today && " 오늘"}</h2>
        {!on(sel).length && <p className="s">일정이 없어요.</p>}
        {on(sel).map((e) => <div key={e.id}>
          <button className="pick" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? "" : e.id)}><b>{e.title}</b> <span className="tag" style={{ display: "inline-block" }}>{e.kind}</span><span className="s">{clock(e.start)}{e.own && ` ~ ${clock(e.end)}`}{e.where && ` · ${e.where}`}{sel < today && " · 지난 일정"}</span></button>
          {open === e.id && <div style={{ padding: "8px 14px 4px" }}>
            {e.people.length > 0 && <p><span className="s">함께하는 사람</span> {e.people.join(", ")}</p>}
            {e.plan.map((x, i) => <p key={i}><span className="s">{clock(e.start + x.d)}</span> {x.n}{shopAt(x, e.hub) && ` · ${shopAt(x, e.hub)!.n}`}{x.p && ` · ${x.p.n}`}</p>)}
            <div className="row" style={{ marginTop: 8 }}>{e.own ? <><button className="btn line small" onClick={() => { setErr(""); setF({ id: e.id, title: e.title, start: toInput(e.start), end: toInput(e.end % 1440), kind: e.kind }); }}>수정</button><button className="btn line small" onClick={async () => { try { await api.deleteSchedule(e.id); await load(); } catch (x) { setErr((x as Error).message); } }}>삭제</button></> : <Link className="btn line small" href={`/m/${e.id}`}>약속 열기</Link>}</div></div>}
        </div>)}
        {f ? <form className="box" onSubmit={save}><b>{day(sel)}{f.id ? " 일정 수정" : "에 일정 추가"}</b>
          <label className="field">일정 이름<input className="in" id="etitle" value={f.title} maxLength={30} required onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
          <div className="two"><label className="field">시작<input className="in" type="time" id="estart" required value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></label><label className="field">끝<input className="in" type="time" id="eend" required value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></label></div>
          {len > 0 && <p className="s" style={{ marginTop: 6 }}>{len >= 60 && `${Math.floor(len / 60)}시간`}{len % 60 > 0 && ` ${len % 60}분`}{f.end < f.start && " · 다음 날 끝나요"}</p>}
          <div className="chips" style={{ marginTop: 10 }}>{KINDS.map((k) => <button type="button" className="chip" key={k} aria-pressed={f.kind === k} onClick={() => setF({ ...f, kind: k })}>{k}</button>)}</div>
          {err && <p className="err" role="alert">{err}</p>}<button className="btn">저장</button><button type="button" className="btn line" onClick={() => { setF(null); setErr(""); }}>취소</button></form>
          : <>{err && <p className="err" role="alert">{err}</p>}<button className="btn" onClick={() => { setErr(""); setOpen(""); setF({ id: null, title: "", start: "19:00", end: "20:00", kind: "개인" }); }}>이 날에 일정 추가</button></>}
      </>}
    </div>
  );
}
export default function Page() { return <main><Gate><Cal /></Gate></main>; }
