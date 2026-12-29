"use client";
import Link from "next/link";
import HubSelect from "@/components/HubSelect";
import { Credit, WeatherRow } from "@/components/Weather";
import { api } from "@/lib/api";
import { locKey, locName, locWhere, sameLoc, type Loc } from "@/lib/geo";
import { minutes, regionText } from "@/lib/places";
import { useSession } from "@/lib/session";
import { weatherAt } from "@/lib/weather";
import { current, hostName, ranked, type RoomProps } from "./shared";
import Vote, { useRun } from "./Vote";

export default function PlaceTab({ m, draft, update, reload }: RoomProps) {
  const { profile } = useSession(), { busy, err, run } = useRun(reload), { when, loc } = current(m, draft), ready = m.people.filter((p) => p.has_origin).length;
  const mine: Loc = { hub: m.my_origin, spot: m.my_origin_spot }, quick = ([["집", { hub: profile?.home ?? null, spot: profile?.home_spot ?? null }], ["직장", { hub: profile?.work ?? null, spot: profile?.work_spot ?? null }]] as [string, Loc][]).filter((x) => x[1].hub);
  const all = ranked(m, "place"), extra = all.filter((p) => !m.places.some((x) => x.hub === p.key));
  const longest = Math.max(1, ...m.places.map((p) => p.max), ...extra.flatMap((p) => Object.values(p.trips ?? {})));
  const card = (l: Loc, trips: Record<string, number> | null) => {
    const p = all.find((x) => x.key === locKey(l)), on = sameLoc(loc, l), name = locName(l), t = Object.values(trips ?? {});
    return (
      <div className={`pick${on ? " on" : ""}`} key={locKey(l)}>
        <b>{name}</b> <span className="s" style={{ display: "inline" }}>{locWhere(l)}</span>{t.length > 0 && <span className="s">가장 먼 사람 {minutes(Math.max(...t))}</span>}
        {trips && m.people.filter((x) => x.id in trips).map((x) => <span className="trip" key={x.id}><span>{x.name}</span><i style={{ width: `${(trips[x.id] / longest) * 100}%` }} /><span>{minutes(trips[x.id])}</span></span>)}
        {when && <WeatherRow at={weatherAt(l.hub)} date={when.date} start={when.start} />}
        <Vote m={m} p={p} what={name} busy={busy} on={on} choose="이곳으로 정하기" chosen="고른 장소" onChoose={() => update(l)} onVote={() => run(() => p ? api.vote(m.id, p.id, !p.votes.includes(m.me)) : api.propose(m.id, "place", { loc: l }))} onRemove={p?.by ? () => run(() => api.removeProposal(m.id, p.id)) : undefined} />
      </div>
    );
  };
  return <>
    <section><h2>어디서 출발해요?</h2><p className="s">역, 버스정류장, 정확한 위치를 고를 수 있어요. 다른 사람에게는 출발지 대신 이동 시간만 보여요.</p>
      {quick.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{quick.map(([n, h]) => <button className="chip" key={n} disabled={busy} aria-pressed={sameLoc(mine, h)} onClick={() => run(() => api.setOrigin(m.id, h))}>{locName(h) === n ? n : `${n} · ${locName(h)}`}</button>)}</div>}
      <div style={{ marginTop: 10 }}><HubSelect id="origin" title="출발지" name="내 출발지" value={mine} disabled={busy} empty="출발지를 골라주세요" onChange={(v) => run(() => api.setOrigin(m.id, v))} /></div>
      {!quick.length && <p className="s" style={{ marginTop: 6 }}><Link href="/me">마이홈</Link>에 집과 직장을 저장해두면 다음부터 바로 고를 수 있어요.</p>}
    </section>
    <section><h2>추천 장소 {m.regions.length > 0 && <span className="s">({regionText(m.regions)})</span>}</h2>
      {m.places.length ? <><p className="s">가장 오래 걸리는 사람의 시간이 짧은 순서예요. 출발지를 넣은 {ready}명 기준이에요.</p>
        {m.places.map((p) => card({ hub: p.hub, spot: null }, p.trips))}
        {m.places[0].max >= 90 && <p style={{ marginTop: 10 }}>멀리서 오는 사람이 있어요. 막차 시간을 확인하세요.</p>}
        <p className="s" style={{ marginTop: 10 }}>이동 시간은 대중교통 어림값이에요. 출발 전에 지도에서 확인하세요.</p><Credit at={weatherAt(m.places[0].hub)} />
      </> : <p className="s">{!m.my_origin ? "내 출발지를 고르면 모두에게 공평한 곳을 찾아드려요." : `두 명 이상 출발지를 넣으면 추천해드려요. 지금 ${ready}명이 넣었어요.`}</p>}
      <h2>함께 제안한 장소</h2><p className="s">누구나 가고 싶은 곳을 올리고 투표할 수 있어요.</p>
      {extra.map((p) => card({ hub: p.hub, spot: p.spot }, p.trips))}
      <div style={{ marginTop: 10 }}><HubSelect id="suggest" title="장소 제안하기" value={{ hub: null, spot: null }} disabled={busy} empty="장소 제안하기" around={loc} onChange={(v) => run(() => api.propose(m.id, "place", { loc: v }))} /></div>
      {m.is_host && <HubSelect id="hub" label="투표 없이 바로 정하기" value={{ hub: draft.hub, spot: draft.spot }} empty="아직 안 정했어요" around={loc} onChange={(v) => update(v)} />}
      {!m.is_host && <p className="s" style={{ marginTop: 10 }}>투표 결과를 보고 {hostName(m)} 님이 최종 장소를 정해요.</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  </>;
}
