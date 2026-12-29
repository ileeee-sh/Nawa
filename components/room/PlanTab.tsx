"use client";
import { useState } from "react";
import HubSelect from "@/components/HubSelect";
import ShopSheet from "@/components/ShopSheet";
import { Credit, WeatherRow, useAdvice } from "@/components/Weather";
import { api } from "@/lib/api";
import { kakaoMap, locName, point, type Loc, type Spot } from "@/lib/geo";
import { QUICK, add, indoor, isOutdoor, offset, purposeText, shopAt, swap, type Item } from "@/lib/plan";
import { RESERVE, shopQuery } from "@/lib/shops";
import { clock, fromInput, toInput } from "@/lib/time";
import { weatherAt } from "@/lib/weather";
import Legs from "./Legs";
import { current, firstRegion, hostName, ranked, type Now, type RoomProps } from "./shared";
import Vote, { useRun } from "./Vote";

/** 만나는 곳과 위치를 넣은 일정을 순서대로 */
export const stopsOf = (loc: Loc, plan: Item[]): Spot[] => [point(loc), ...[...plan].sort((a, b) => a.d - b.d).map((x) => x.p ?? null)].filter((p): p is Spot => !!p);

/** 만나는 때의 날씨와 야외 일정이 괜찮은지 */
export function WeatherCard({ when, hub, region, plan, onPlan }: { when: Now; hub: string | null; region: string | null; plan: Item[]; onPlan?: (p: Item[]) => void }) {
  const at = weatherAt(hub, region), a = useAdvice(at, when.date, when.start), out = plan.filter((x) => isOutdoor(x.n));
  return (
    <div className="box"><WeatherRow at={at} date={when.date} start={when.start} />
      {a && <><p style={{ marginTop: 8 }}><b>{a.title}</b></p><p>{a.text}</p>
        {onPlan && a.out < 0 && out.length > 0 && <><p style={{ marginTop: 6 }}>{out.map((x) => x.n).join(", ")} 일정이 야외예요.</p><button className="btn small" style={{ marginTop: 8 }} onClick={() => onPlan(indoor(plan))}>실내 일정으로 바꾸기</button></>}
        {onPlan && a.out > 0 && !out.length && plan.length < 10 && <button className="btn small" style={{ marginTop: 8 }} onClick={() => onPlan(add(plan, "피크닉"))}>+ 피크닉 추가</button>}</>}
      <Credit at={at} />
    </div>
  );
}
/** 일정과 가게를 보여주기만 하는 목록 */
export function PlanList({ plan, hub, start, onBooked }: { plan: Item[]; hub: string | null; start?: number; onBooked?: (i: number) => void }) {
  return <>{plan.map((x, i) => {
    const s = shopAt(x, hub);
    return <div className="shop" style={{ paddingTop: 10 }} key={i}><p>{start !== undefined && <span className="s">{clock(start + x.d)} </span>}<b>{x.n}</b>{s && ` · ${s.n}`}{x.p && <> · <a href={kakaoMap(x.p)} target="_blank" rel="noopener noreferrer">{x.p.n}</a></>}</p>
      {s && <div className="row" style={{ marginTop: 6 }}><span className={`tag${s.r === "q" || s.r === "y" ? " wait" : ""}`}>{RESERVE[s.r]}</span><a className="btn line small" href={s.u || shopQuery(s.n, hub!)} target="_blank" rel="noopener noreferrer">{s.r === "y" ? "예약하러 가기" : "영업시간·정보"}</a>{onBooked && s.r === "y" && <button className="btn line small" onClick={() => onBooked(i)}>예약했어요</button>}</div>}</div>;
  })}</>;
}
export default function PlanTab({ m, draft, update, reload }: RoomProps) {
  const { busy, err, run } = useRun(reload), [idea, setIdea] = useState("");
  const { when, loc, hub, plan } = current(m, draft), [text, setText] = useState(""), [open, setOpen] = useState<number | null>(null);
  const set = (p: Item[]) => update({ plan: p }), start = when?.start ?? 1140, late = plan.some((x, i) => i > 0 && x.d <= plan[i - 1].d);
  return (
    <section><h2>{hub ? `${locName(loc)} 일정` : "당일 일정"}</h2><p className="s">{m.is_host ? `${purposeText(m.purpose)}에 맞춘 추천이에요. 일정마다 가게와 위치를 넣어보세요.` : `${hostName(m)} 님이 짜고 있는 일정이에요. 아래에서 하고 싶은 일정을 제안할 수 있어요.`}</p>
      {when && <WeatherCard when={when} hub={hub} region={firstRegion(m)} plan={plan} onPlan={m.is_host ? set : undefined} />}
      {!m.is_host ? <PlanList plan={plan} hub={hub} start={when?.start} /> : <>
        {plan.map((x, i) => {
          const s = shopAt(x, hub);
          return (
            <div key={i}><div className="plan">
              <input className="in" type="time" aria-label={`${x.n} 시각`} value={toInput((((start + x.d) % 1440) + 1440) % 1440)} onChange={(e) => e.target.value && set(plan.map((y, j) => j === i ? { ...y, d: offset(start, fromInput(e.target.value)) } : y))} />
              <b style={{ paddingLeft: 6 }}>{x.n}</b>
              <button aria-label={`${x.n} 위로`} disabled={!i} onClick={() => set(swap(plan, i, i - 1))}>↑</button><button aria-label={`${x.n} 아래로`} disabled={i === plan.length - 1} onClick={() => set(swap(plan, i, i + 1))}>↓</button><button aria-label={`${x.n} 삭제`} onClick={() => set(plan.filter((_, j) => j !== i))}>×</button>
            </div><div className="shop row">{x.n === "해산" ? null : !hub ? <span className="s">장소를 정하면 가게를 찾을 수 있어요.</span> : s ? <><b>{s.n}</b><span className={`tag${s.r === "q" || s.r === "y" ? " wait" : ""}`}>{RESERVE[s.r]}</span><button className="btn line small" onClick={() => setOpen(i)}>변경</button></> : <button className="btn line small" onClick={() => setOpen(i)}>원하는 가게 찾기</button>}<HubSelect id={`at${i}`} title={`${x.n} 위치`} small="위치 넣기" name={s?.n ?? ""} around={loc} value={{ hub: null, spot: x.p ?? null }} onChange={(v) => set(plan.map((y, j) => { if (j !== i) return y; const { p: _, ...rest } = y, at = point(v); return at ? { ...rest, p: at } : rest; }))} /></div></div>
          );
        })}
        {late && <p className="warn" role="status" style={{ marginTop: 10 }}>앞 일정보다 빠른 시각이 있어요. 확인해주세요.</p>}
        {plan.length < 10 && <><form className="row" style={{ marginTop: 14 }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { set(add(plan, text.trim())); setText(""); } }}><input className="in" id="add" maxLength={20} value={text} onChange={(e) => setText(e.target.value)} placeholder="예: 인생네컷" aria-label="추가할 일정" /><button className="btn small">추가</button></form>
          <div className="chips" style={{ marginTop: 10 }}>{QUICK.filter((q) => !plan.some((x) => x.n === q)).map((q) => <button className="chip" key={q} onClick={() => set(add(plan, q))}>+ {q}</button>)}</div></>}
        {open !== null && hub && plan[open] && <ShopSheet item={plan[open].n} hub={hub} people={m.people.length} shop={shopAt(plan[open], hub)} onClose={() => setOpen(null)} onSave={(s) => { set(plan.map((y, j) => j === open ? { n: y.n, d: y.d, ...(y.p && { p: y.p }), ...(s && { s }) } : y)); setOpen(null); }} />}
      </>}
      <h2>함께 제안한 일정</h2><p className="s">누구나 하고 싶은 것을 올리고 투표할 수 있어요.</p>
      {ranked(m, "plan").map((p) => { const on = plan.some((x) => x.n.toLowerCase() === p.key); return <div className={`pick${on ? " on" : ""}`} key={p.id}><b>{p.label}</b><Vote m={m} p={p} what={p.label!} busy={busy} on={on} choose="일정에 넣기" chosen="일정에 있음" onChoose={plan.length < 10 ? () => set(add(plan, p.label!)) : undefined} onVote={() => run(() => api.vote(m.id, p.id, !p.votes.includes(m.me)))} onRemove={() => run(() => api.removeProposal(m.id, p.id))} /></div>; })}
      <form className="row" style={{ marginTop: 10, flexWrap: "nowrap" }} onSubmit={async (e) => { e.preventDefault(); if (idea.trim() && await run(() => api.propose(m.id, "plan", { label: idea }))) setIdea(""); }}><input className="in" id="idea" maxLength={20} value={idea} onChange={(e) => setIdea(e.target.value)} placeholder="예: 아이스 스케이트" aria-label="제안할 일정" /><button className="btn line small" style={{ flex: "none" }} disabled={busy || !idea.trim()}>제안하기</button></form>
      {err && <p className="err" role="alert">{err}</p>}
      <Legs origin={point({ hub: m.my_origin, spot: m.my_origin_spot })} points={stopsOf(loc, plan)} start={when?.start} />
    </section>
  );
}
