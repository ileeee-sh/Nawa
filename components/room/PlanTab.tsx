"use client";
import { useState } from "react";
import { Credit, WeatherRow, useAdvice } from "@/components/Weather";
import { api, type Proposal } from "@/lib/api";
import { kakaoMap, locName, point, type Loc, type Spot } from "@/lib/geo";
import { hubQuery } from "@/lib/places";
import { add, defaultPlan, indoor, insert, isOutdoor, rebase, same, type Item } from "@/lib/plan";
import { naver, shopQuery } from "@/lib/shops";
import { clock } from "@/lib/time";
import { weatherAt } from "@/lib/weather";
import Legs from "./Legs";
import PlanEditor, { ShopName } from "./PlanEditor";
import { current, firstRegion, hostName, ranked, type Now, type RoomProps } from "./shared";
import Vote, { useRun } from "./Vote";

/** 만나는 곳과 위치를 넣은 일정을 순서대로 */
export const stopsOf = (loc: Loc, plan: Item[]): Spot[] => [point(loc), ...plan.map((x) => x.p ?? null)].filter((p): p is Spot => !!p);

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
/** 시각이 있으면 시각, 없으면 순서 */
const when = (x: Item, i: number, start?: number) => (x.d === undefined || start === undefined ? `${i + 1}.` : clock(start + x.d));
/** 일정과 가게를 보여주기만 하는 목록 */
export function PlanList({ plan, start, onBooked }: { plan: Item[]; start?: number; onBooked?: (i: number) => void }) {
  return <>{plan.map((x, i) => (
    <div className="shop" style={{ paddingTop: 10 }} key={i}><p><span className="s">{when(x, i, start)} </span><b>{x.n}</b>{x.p && <> · <a href={kakaoMap(x.p)} target="_blank" rel="noopener noreferrer">{x.p.n}</a></>}</p>
      {x.s && <div className="row" style={{ marginTop: 6 }}><ShopName s={x.s} /><a className="btn line small" href={x.s.u || shopQuery(x.s.n, x.s.h)} target="_blank" rel="noopener noreferrer">{x.s.r === "y" ? "예약하러 가기" : "영업시간·정보"}</a>{onBooked && x.s.r === "y" && <button className="btn line small" onClick={() => onBooked(i)}>예약했어요</button>}</div>}</div>
  ))}</>;
}
// 아직 올리지 않은 내 추천 일정. 다른 단계를 보고 와도 남아 있다.
const kept = new Map<string, Item[]>();
export default function PlanTab({ m, draft, update, reload }: RoomProps) {
  const { busy, err, run } = useRun(reload), { when: now, loc, hub, plan } = current(m, draft), start = now?.start ?? 1140, people = m.people.length;
  const all = ranked(m, "plan"), sent = all.find((p) => p.mine);
  const [mine, setMine] = useState<Item[] | null>(() => kept.get(m.id) ?? (sent || m.is_host ? null : defaultPlan(m.purpose))), [undo, setUndo] = useState<Item[] | null>(null);
  const edit = (p: Item[] | null) => { if (p) kept.set(m.id, p); else kept.delete(m.id); setMine(p); };
  const set = (p: Item[]) => { setUndo(null); update({ plan: p }); }, full = plan.length >= 10, has = (x: Item) => plan.some((y) => same(x, y));
  const send = async () => { if (mine?.length && await run(() => api.propose(m.id, "plan", { start, plan: mine }))) edit(null); };
  const card = (p: Proposal) => {
    const name = `${p.by ?? "탈퇴한 사람"} 님의 추천 일정`, items = rebase(p.plan!, p.start!, start), on = items.length === plan.length && items.every((x, i) => same(x, plan[i]) && x.d === plan[i].d);
    return <div className={`pick${on ? " on" : ""}`} key={p.id} role="group" aria-label={name}><b>{name}</b>
      {items.map((x, i) => <div className="course" key={i}><div><p><span className="s">{when(x, i, start)} </span><b>{x.n}</b></p>
        {x.s && <p className="row"><a href={x.s.u || shopQuery(x.s.n, x.s.h)} target="_blank" rel="noopener noreferrer">{x.s.n}</a>{x.s.r === "y" && <span className="tag wait">예약 필요</span>}</p>}
        {x.p && <p>위치: <a href={kakaoMap(x.p)} target="_blank" rel="noopener noreferrer">{x.p.n}</a></p>}
        {!x.s && !x.p && hub && !/해산|출발/.test(x.n) && <p><a className="s" href={naver(`${hubQuery(hub)} ${x.n}`)} target="_blank" rel="noopener noreferrer">네이버 지도에서 찾아보기</a></p>}</div>
        {m.is_host && (has(x) ? <span className="tag">담았어요</span> : <button type="button" className="btn line small" disabled={full} aria-label={`${name}의 ${x.n} 담기`} onClick={() => set(insert(plan, x))}>담기</button>)}</div>)}
      <Vote m={m} p={{ ...p, by: null }} what={name} busy={busy} on={on} choose="이 일정 그대로 쓰기" chosen="최종 일정과 같아요" onChoose={() => { const old = plan; set(items); if (old.length) setUndo(old); }} onVote={() => run(() => api.vote(m.id, p.id, !p.votes.includes(m.me)))} onRemove={() => run(() => api.removeProposal(m.id, p.id))} />
      {p.mine && !mine && <button type="button" className="btn line small" style={{ marginTop: 8 }} onClick={() => edit(items)}>내 추천 고치기</button>}</div>;
  };
  return <>
    <section><h2>{hub ? `${locName(loc)} 일정` : "당일 일정"}</h2><p className="s">각자 원하는 일정을 올리고 투표하면, {hostName(m)} 님이 골라서 확정해요.</p>
      {now && <WeatherCard when={now} hub={hub} region={firstRegion(m)} plan={plan} onPlan={m.is_host && plan.length ? set : undefined} />}
      <h2>모두의 추천 일정</h2>{all.length ? all.map(card) : <p className="s">아직 올라온 추천이 없어요.</p>}
      {mine ? <div className="box"><b>{sent ? "내 추천 일정 고치기" : "내 추천 일정 만들기"}</b><p className="s">일정마다 시간, 가게, 위치를 넣을 수 있어요. 시간 없이 순서만 정해도 돼요.</p>
        <PlanEditor id="my" plan={mine} set={edit} start={start} hub={hub} loc={loc} people={people} />
        <button type="button" className="btn" disabled={busy || !mine.length} onClick={send}>{sent ? "바꾼 추천 올리기" : "내 추천 올리기"}</button>{(sent || m.is_host) && <button type="button" className="btn line" onClick={() => edit(null)}>취소</button>}</div>
        : !sent && <button type="button" className="btn line" onClick={() => edit(defaultPlan(m.purpose))}>내 추천 일정 만들기</button>}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
    <section><h2>최종 일정</h2>
      {m.is_host ? <><p className="s">위에서 담거나 직접 추가해서 완성하세요. 확정하면 모두에게 보여요.</p>
        {undo && <p role="status" style={{ marginTop: 8 }}>추천 일정으로 바꿨어요. <button type="button" className="link" onClick={() => set(undo)}>되돌리기</button></p>}
        {!plan.length && !all.length && <button type="button" className="btn line" onClick={() => set(defaultPlan(m.purpose))}>기본 일정으로 시작하기</button>}
        <PlanEditor id="at" plan={plan} set={set} start={start} hub={hub} loc={loc} people={people} /></>
        : plan.length ? <><p className="s">{hostName(m)} 님이 고르고 있는 일정이에요. 확정 전까지 바뀔 수 있어요.</p><PlanList plan={plan} start={now?.start} /></> : <p className="s">{hostName(m)} 님이 아직 고르지 않았어요.</p>}
      <Legs origin={point({ hub: m.my_origin, spot: m.my_origin_spot })} points={stopsOf(loc, plan)} start={now?.start} />
    </section>
  </>;
}
