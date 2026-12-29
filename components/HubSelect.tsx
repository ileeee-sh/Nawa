"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { NONE, locKey, locName, locWhere, picked, point, type Loc } from "@/lib/geo";
import { mapKey } from "@/lib/kakao";
import { REGIONS, hubsOf, search, type Hub } from "@/lib/places";
import type { Stop } from "@/lib/stops";
import Dialog from "./Dialog";
import MapPick from "./MapPick";

const POPULAR = Object.keys(REGIONS).flatMap((r) => hubsOf(r).filter((h) => h.pick === 2));
const MAX = 40;
/** 버스정류장 찾기. 위치가 주소창에 남지 않게 POST로 보낸다. */
export const stops = async (body: object): Promise<(Stop & { d?: number })[]> => {
  const r = await fetch("/api/stops", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("stops");
  return r.json();
};
export const HubRow = ({ h, on, right, onPick }: { h: Hub; on?: boolean; right?: string; onPick: (l: Loc) => void }) =>
  <button type="button" className="hub" aria-pressed={on} onClick={() => onPick({ hub: h.key, spot: null })}><span><b>{h.name}</b><span className="s">{h.lines.join(" · ") || "도시"}</span></span><span className="s">{right ?? (h.sido === h.key ? "" : `${h.sido} ${h.area}`)}</span></button>;
export const StopRow = ({ s, right, onPick }: { s: Stop; right?: string; onPick: (l: Loc) => void }) =>
  <button type="button" className="hub" onClick={() => onPick({ hub: null, spot: { n: `${s.n} 정류장`.slice(0, 40), y: s.y, x: s.x } })}><span><b>{s.n}</b><span className="s">버스정류장</span></span><span className="s">{right ?? s.c}</span></button>;

type Props = { id: string; label?: string; title?: string; value: Loc; onChange: (v: Loc) => void; empty?: string; disabled?: boolean; name?: string; around?: Loc; small?: string };
/** 전국의 역, 버스정류장, 지도에 찍은 위치 가운데 하나를 고른다. */
export default function HubSelect({ id, label, title, value, onChange, empty = "장소를 골라주세요", disabled, name = "", around, small }: Props) {
  const [open, setOpen] = useState(false), t = title ?? label ?? "장소 고르기", has = picked(value);
  const pick = (v: Loc) => { setOpen(false); if (locKey(v) !== locKey(value)) onChange(v); };
  const dialog = open && createPortal(<Dialog title={t} onClose={() => setOpen(false)}><Finder value={value} empty={empty} name={name} around={around} onPick={pick} /></Dialog>, document.body);
  if (small) return <><button type="button" id={id} className="btn line small" disabled={disabled} aria-haspopup="dialog" aria-label={`${t}: ${has ? locName(value) : small}`} onClick={() => setOpen(true)}>{has ? locName(value) : small}</button>{dialog}</>;
  return (
    <div className={label ? "field" : undefined}>{label}
      <button type="button" id={id} className="in choose" disabled={disabled} aria-haspopup="dialog" aria-label={`${t}: ${has ? locName(value) : empty}`} onClick={() => setOpen(true)}>
        <span className={has ? undefined : "s"}>{has ? locName(value) : empty}</span><span className="s">{has ? locWhere(value) : "찾기"}</span>
      </button>{dialog}
    </div>
  );
}
function Finder({ value, empty, name, around, onPick }: { value: Loc; empty: string; name: string; around?: Loc; onPick: (v: Loc) => void }) {
  const [map, setMap] = useState(!!value.spot && !!mapKey), [q, setQ] = useState(""), [sido, setSido] = useState(""), [bus, setBus] = useState<Stop[] | null>(null), [bad, setBad] = useState(false);
  const word = q.trim(), list: Hub[] = word ? search(word) : sido ? hubsOf(sido) : POPULAR, cut = word ? list.slice(0, MAX) : list, at = point(around ?? NONE);
  useEffect(() => {
    setBus(null); setBad(false);
    if (word.length < 2) return;
    let on = true;
    const t = setTimeout(() => stops({ q: word, ...(at && { y: at.y, x: at.x }) }).then((r) => on && setBus(r), () => on && setBad(true)), 300);
    return () => { on = false; clearTimeout(t); };
  }, [word, at?.y, at?.x]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    {mapKey && <div className="two" role="group" aria-label="찾는 방법" style={{ marginTop: 10 }}>{[false, true].map((m) => <button type="button" className="chip" key={String(m)} aria-pressed={map === m} onClick={() => setMap(m)}>{m ? "주소·지도 핀" : "역·정류장"}</button>)}</div>}
    {picked(value) && <button type="button" className="link" onClick={() => onPick(NONE)}>{locName(value)} {empty === "저장하지 않음" ? "저장하지 않기" : "선택 지우기"}</button>}
    {map ? <div style={{ marginTop: 12 }}><MapPick value={value} around={around} name={name} onPick={onPick} /></div> : <>
      <input className="in" type="search" style={{ marginTop: 12 }} aria-label="역이나 정류장 이름" placeholder="예: 회기, ㅎㄱ, 2호선, 경희대정문" value={q} maxLength={30} autoComplete="off" enterKeyHint="search"
        onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); if (word && list[0]) onPick({ hub: list[0].key, spot: null }); } }} />
      {!word && <div className="chips side" role="group" aria-label="시·도">{["", ...Object.keys(REGIONS)].map((r) => <button type="button" className="chip" key={r} aria-pressed={sido === r} onClick={() => setSido(r)}>{r || "많이 만나는 곳"}</button>)}</div>}
      <p className="s" role="status" style={{ marginTop: 10 }}>{!word ? (sido ? `${sido} ${list.length}곳` : "이름을 검색하거나 지역을 눌러주세요.") : word.length < 2 || bus || bad ? `역 ${list.length}곳${bus ? `, 버스정류장 ${bus.length}${bus.length === 30 ? "곳 이상" : "곳"}` : ""}을 찾았어요.${bad ? " 버스정류장은 불러오지 못했어요." : ""}` : `역 ${list.length}곳을 찾았어요. 버스정류장을 찾는 중이에요.`}</p>
      {cut.map((h) => <HubRow key={h.key} h={h} on={!value.spot && h.key === value.hub} onPick={onPick} />)}
      {bus?.map((s, i) => <StopRow key={i} s={s} onPick={onPick} />)}
    </>}
    <p className="s" style={{ marginTop: 14 }}>수도권 역 자료 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a> · 버스정류장 자료 국토교통부</p>
  </>;
}
