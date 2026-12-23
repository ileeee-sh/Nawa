"use client";
import Link from "next/link";
import { useState } from "react";
import HubSelect from "@/components/HubSelect";
import { Credit, WeatherRow } from "@/components/Weather";
import { api } from "@/lib/api";
import { hubName, hubWhere, minutes, regionText } from "@/lib/places";
import { useSession } from "@/lib/session";
import { weatherAt } from "@/lib/weather";
import { current, type RoomProps } from "./shared";

export default function PlaceTab({ m, draft, update, reload }: RoomProps) {
  const { profile } = useSession(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setErr(""); try { await f(); await reload(); } catch (e) { setErr((e as Error).message); } setBusy(false); };
  const { when, hub, voters } = current(m, draft), my = m.people.find((p) => p.id === m.me)!, ready = m.people.filter((p) => p.has_origin).length;
  const quick = [["집", profile?.home], ["직장", profile?.work]].filter((x): x is [string, string] => !!x[1]);
  return <>
    <section><h2><label htmlFor="origin">어디서 출발해요?</label></h2><p className="s">가장 가까운 역이나 도시를 골라주세요. 다른 사람에게는 출발지 대신 이동 시간만 보여요.</p>
      {quick.length > 0 && <div className="chips" style={{ marginTop: 10 }}>{quick.map(([n, h]) => <button className="chip" key={n} disabled={busy} aria-pressed={m.my_origin === h} onClick={() => run(() => api.setOrigin(m.id, h))}>{n} · {hubName(h)}</button>)}</div>}
      <div style={{ marginTop: 10 }}><HubSelect id="origin" value={m.my_origin ?? ""} disabled={busy} onChange={(v) => run(() => api.setOrigin(m.id, v || null))} /></div>
      {!quick.length && <p className="s" style={{ marginTop: 6 }}><Link href="/me">마이홈</Link>에 집과 직장을 저장해두면 다음부터 바로 고를 수 있어요.</p>}
    </section>
    <section><h2>추천 장소 {m.region && <span className="s">({regionText(m.region, m.areas)})</span>}</h2>
      {m.places.length ? <><p className="s">가장 오래 걸리는 사람의 시간이 짧은 순서예요. 출발지를 넣은 {ready}명 기준이에요.</p>
        {m.places.map((p) => {
          const v = voters(p.hub), on = hub === p.hub;
          return (
            <div className={`pick${on ? " on" : ""}`} key={p.hub}>
              <b>{hubName(p.hub)}</b> <span className="s" style={{ display: "inline" }}>{hubWhere(p.hub)}</span><span className="s">가장 먼 사람 {minutes(p.max)}</span>
              {m.people.filter((x) => x.id in p.trips).map((x) => <span className="trip" key={x.id}><span>{x.name}</span><i style={{ width: `${(p.trips[x.id] / m.places[m.places.length - 1].max) * 100}%` }} /><span>{minutes(p.trips[x.id])}</span></span>)}
              {when && <WeatherRow at={weatherAt(p.hub)} date={when.date} start={when.start} />}
              <p className="s" style={{ marginTop: 8 }}>{v.length ? `${v.length}표 · ${v.map((x) => x.name).join(", ")}` : "아직 표가 없어요"}</p>
              <div className="row" style={{ marginTop: 8 }}>
                <button className={`btn small${my.vote === p.hub ? "" : " line"}`} disabled={busy} aria-pressed={my.vote === p.hub} onClick={() => run(() => api.vote(m.id, my.vote === p.hub ? null : p.hub))}>{my.vote === p.hub ? "투표했어요" : "투표하기"}</button>
                {m.is_host && (on ? <span className="tag">고른 장소</span> : <button className="btn line small" onClick={() => update({ hub: p.hub })}>이곳으로 정하기</button>)}
              </div>
            </div>
          );
        })}
        {m.places[0].max >= 90 && <p style={{ marginTop: 10 }}>멀리서 오는 사람이 있어요. 막차 시간을 확인하세요.</p>}
        <p className="s" style={{ marginTop: 10 }}>이동 시간은 대중교통 어림값이에요. 출발 전에 지도에서 확인하세요.</p><Credit at={weatherAt(m.places[0].hub)} />
      </> : <p className="s">{!m.my_origin ? "내 출발지를 고르면 모두에게 공평한 곳을 찾아드려요." : `두 명 이상 출발지를 넣으면 추천해드려요. 지금 ${ready}명이 넣었어요.`}</p>}
      {m.is_host && <label className="field">다른 곳으로 정하기<HubSelect id="hub" value={hub ?? ""} empty="아직 안 정했어요" onChange={(v) => update({ hub: v || null })} /></label>}
      {!m.is_host && <p className="s" style={{ marginTop: 10 }}>최종 장소는 {m.people.find((p) => p.is_host)?.name} 님이 정해요.</p>}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  </>;
}
