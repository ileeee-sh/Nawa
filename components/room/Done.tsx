"use client";
import Link from "next/link";
import type { Draft, Meetup } from "@/lib/api";
import { kakaoMap, locName, point, type Loc } from "@/lib/geo";
import { hubQuery, minutes } from "@/lib/places";
import { shopAt, type Item } from "@/lib/plan";
import { naver, shopQuery } from "@/lib/shops";
import { calendarLink, clock, day, time } from "@/lib/time";
import Change from "./Change";
import Legs from "./Legs";
import { PlanList, WeatherCard, stopsOf } from "./PlanTab";
import { firstRegion } from "./shared";

export default function Done({ m, draft, update, reload }: { m: Meetup; draft: Draft; update: (d: Partial<Draft>) => void; reload: () => Promise<void> }) {
  const ask = !!m.change && !m.change.no_by && !m.change.late, loc: Loc = { hub: m.hub, spot: m.spot }, date = m.confirmed_date!, start = m.confirmed_start!, plan: Item[] = (m.is_host ? draft.plan : m.plan) ?? [], where = [locName(loc), m.place].filter(Boolean).join(" ");
  const details = plan.map((x) => { const s = shopAt(x, m.hub); return `${clock(start + x.d)} ${x.n}${s ? `: ${s.n} ${s.u || shopQuery(s.n, m.hub!)}` : ""}${x.p ? ` (${x.p.n})` : ""}`; }).join("\n");
  const map = m.hub ? hubQuery(m.hub) : m.place;
  return <>
    <div className="done"><p>{m.title} 확정</p><h1>{day(date)} {time(start)}<br />{where || "장소는 아직 안 정했어요"}</h1><p>{m.people.map((p) => p.name).join(", ")}</p></div>
    {ask && <Change m={m} reload={reload} />}
    {m.my_trip && <p style={{ marginTop: 12 }}>내 출발지에서 약 <b>{minutes(m.my_trip)}</b> 걸려요. 늦지 않게 출발하세요.</p>}
    <a className="btn" href={calendarLink(m.title, date, start, where || null, details, Math.max(120, ...plan.map((x) => x.d + 90)))} target="_blank" rel="noopener noreferrer">구글 캘린더에 추가</a>
    {m.spot ? <a className="btn line" href={kakaoMap(m.spot)} target="_blank" rel="noopener noreferrer">카카오맵에서 위치 보기</a> : map && <a className="btn line" href={naver(map)} target="_blank" rel="noopener noreferrer">네이버 지도에서 보기</a>}
    <WeatherCard when={{ date, start }} hub={m.hub} region={firstRegion(m)} plan={plan} />
    {plan.length > 0 && <><h2>당일 일정</h2><PlanList plan={plan} hub={m.hub} start={start} onBooked={m.is_host ? (i) => update({ plan: plan.map((x, j) => j === i && x.s ? { ...x, s: { ...x.s, r: "d" } } : x) }) : undefined} /></>}
    <Legs origin={point({ hub: m.my_origin, spot: m.my_origin_spot })} points={stopsOf(loc, plan)} start={start} />
    <p style={{ marginTop: 14 }}><Link href="/calendar">내 캘린더</Link>에도 자동으로 들어갔어요.</p>
    {!ask && <Change m={m} reload={reload} />}
  </>;
}
