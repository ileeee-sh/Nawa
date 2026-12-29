"use client";
import { useState } from "react";
import HubSelect from "@/components/HubSelect";
import ShopSheet from "@/components/ShopSheet";
import { point, type Loc } from "@/lib/geo";
import { hubName } from "@/lib/places";
import { QUICK, add, at, late, next, offset, swap, timed, type Item } from "@/lib/plan";
import { RESERVE, type Shop } from "@/lib/shops";
import { fromInput, toInput } from "@/lib/time";

export const ShopName = ({ s, hub }: { s: Shop; hub?: string | null }) => <><b>{s.n}</b>{hub !== undefined && s.h && s.h !== hub && <span className="s">({hubName(s.h)})</span>}<span className={`tag${s.r === "q" || s.r === "y" ? " wait" : ""}`}>{RESERVE[s.r]}</span></>;
/** 일정 목록을 고치는 칸. 내 추천 일정과 최종 일정이 함께 쓴다. */
export default function PlanEditor({ id, plan, set, start, hub, loc, people }: { id: string; plan: Item[]; set: (p: Item[]) => void; start: number; hub: string | null; loc: Loc; people: number }) {
  const [text, setText] = useState(""), [open, setOpen] = useState<number | null>(null), on = timed(plan), put = (i: number, x: Item) => set(plan.map((y, j) => (j === i ? x : y)));
  const shopOf = (x: Item, s?: Shop): Item => { const { s: _, ...rest } = x; return s ? { ...rest, s } : rest; };
  return <>
    {plan.length > 0 && <div className="two" role="group" aria-label="시간 정하기" style={{ marginTop: 12 }}><button type="button" className="chip" aria-pressed={on} onClick={() => !on && set(plan.map((x, i) => at(x, i * 90)))}>시간까지 정하기</button><button type="button" className="chip" aria-pressed={!on} onClick={() => set(plan.map((x) => at(x)))}>순서만 정하기</button></div>}
    {plan.map((x, i) => (
      <div key={i}><div className="plan">
        {x.d === undefined ? <span className="s">{i + 1}번째</span> : <input className="in" type="time" aria-label={`${x.n} 시각`} value={toInput((((start + x.d) % 1440) + 1440) % 1440)} onChange={(e) => e.target.value && put(i, at(x, offset(start, fromInput(e.target.value))))} />}
        <b style={{ paddingLeft: 6, wordBreak: "keep-all" }}>{x.n}</b>
        <button type="button" aria-label={`${x.n} 위로`} disabled={!i} onClick={() => set(swap(plan, i, i - 1))}>↑</button><button type="button" aria-label={`${x.n} 아래로`} disabled={i === plan.length - 1} onClick={() => set(swap(plan, i, i + 1))}>↓</button><button type="button" aria-label={`${x.n} 삭제`} onClick={() => set(plan.filter((_, j) => j !== i))}>×</button>
      </div><div className="shop row">
        {!/해산|출발/.test(x.n) && <>{x.s && <ShopName s={x.s} hub={hub} />}
          {hub ? <button type="button" className="btn line small" aria-label={`${x.n} 가게 ${x.s ? "변경" : "찾기"}`} onClick={() => setOpen(i)}>{x.s ? "변경" : "가게 찾기"}</button> : !x.s && <span className="s">장소를 정하면 가게를 찾을 수 있어요.</span>}
          <HubSelect id={`${id}${i}`} title={`${x.n} 위치`} small="위치 넣기" name={x.s?.n ?? ""} around={loc} value={{ hub: null, spot: x.p ?? null }} onChange={(v) => { const { p: _, ...rest } = x, p = point(v); put(i, p ? { ...rest, p } : rest); }} /></>}
        {on && <button type="button" className="btn line small" aria-label={`${x.n} ${x.d === undefined ? "시간 넣기" : "시간 없음"}`} onClick={() => put(i, at(x, x.d === undefined ? next(plan.slice(0, i)) : undefined))}>{x.d === undefined ? "시간 넣기" : "시간 없음"}</button>}
      </div></div>
    ))}
    {late(plan) && <p className="warn" role="status" style={{ marginTop: 10 }}>앞 일정보다 빠른 시각이 있어요. 확인해주세요.</p>}
    {plan.length < 10 && <><form className="row" style={{ marginTop: 14, flexWrap: "nowrap" }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { set(add(plan, text.trim())); setText(""); } }}><input className="in" id={`${id}add`} maxLength={20} value={text} onChange={(e) => setText(e.target.value)} placeholder="예: 인생네컷" aria-label="추가할 일정" /><button className="btn small" style={{ flex: "none" }}>추가</button></form>
      <div className="chips" style={{ marginTop: 10 }}>{["식사", ...QUICK].filter((q) => !plan.some((x) => x.n === q)).map((q) => <button type="button" className="chip" key={q} onClick={() => set(add(plan, q))}>+ {q}</button>)}</div></>}
    {open !== null && hub && plan[open] && <ShopSheet item={plan[open].n} hub={hub} people={people} shop={plan[open].s} onClose={() => setOpen(null)} onSave={(s) => { put(open, shopOf(plan[open], s)); setOpen(null); }} />}
  </>;
}
