"use client";
import { useState } from "react";
import { createPortal } from "react-dom";
import { mapKey } from "@/lib/kakao";
import { REGIONS, hubName, hubWhere, hubsOf, search, type Hub } from "@/lib/places";
import Dialog from "./Dialog";
import MapPick from "./MapPick";

const POPULAR = Object.keys(REGIONS).flatMap((r) => hubsOf(r).filter((h) => h.pick === 2));
const MAX = 60;
/** 전국의 역과 도시에서 하나를 고른다. 이름으로 찾거나, 시·도를 누르거나, 지도에 핀을 찍는다. */
export default function HubSelect({ id, label, title, value, onChange, empty = "역을 골라주세요", disabled }: { id: string; label?: string; title?: string; value: string; onChange: (v: string) => void; empty?: string; disabled?: boolean }) {
  const [open, setOpen] = useState(false), name = title ?? label ?? "역 고르기";
  const pick = (v: string) => { setOpen(false); if (v !== value) onChange(v); };
  return (
    <div className={label ? "field" : undefined}>{label}
      <button type="button" id={id} className="in choose" disabled={disabled} aria-haspopup="dialog" aria-label={`${name}: ${value ? hubName(value) : empty}`} onClick={() => setOpen(true)}>
        <span className={value ? undefined : "s"}>{value ? hubName(value) : empty}</span><span className="s">{value ? hubWhere(value) : "검색"}</span>
      </button>
      {open && createPortal(<Dialog title={name} onClose={() => setOpen(false)}><Finder value={value} empty={empty} onPick={pick} /></Dialog>, document.body)}
    </div>
  );
}
function Finder({ value, empty, onPick }: { value: string; empty: string; onPick: (v: string) => void }) {
  const [map, setMap] = useState(false), [q, setQ] = useState(""), [sido, setSido] = useState("");
  const list: Hub[] = q.trim() ? search(q) : sido ? hubsOf(sido) : POPULAR, cut = q.trim() ? list.slice(0, MAX) : list;
  return <>
    {mapKey && <div className="two" role="group" aria-label="찾는 방법" style={{ marginTop: 10 }}>{[false, true].map((m) => <button type="button" className="chip" key={String(m)} aria-pressed={map === m} onClick={() => setMap(m)}>{m ? "지도에 핀 찍기" : "역 검색"}</button>)}</div>}
    {value && <button type="button" className="link" onClick={() => onPick("")}>{hubName(value)} {empty === "저장하지 않음" ? "저장하지 않기" : "선택 지우기"}</button>}
    {map ? <div style={{ marginTop: 12 }}><MapPick value={value} onPick={(h) => onPick(h.key)} /></div> : <>
      <input className="in" type="search" style={{ marginTop: 12 }} aria-label="역 이름" placeholder="역 이름이나 노선 (예: 회기, ㅎㄱ, 2호선)" value={q} maxLength={30} autoComplete="off" enterKeyHint="search"
        onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); if (q.trim() && list[0]) onPick(list[0].key); } }} />
      {!q.trim() && <div className="chips side" role="group" aria-label="시·도">{["", ...Object.keys(REGIONS)].map((r) => <button type="button" className="chip" key={r} aria-pressed={sido === r} onClick={() => setSido(r)}>{r || "많이 만나는 곳"}</button>)}</div>}
      <p className="s" role="status" style={{ marginTop: 10 }}>{q.trim() ? (list.length ? `${list.length}곳을 찾았어요.${list.length > MAX ? " 더 자세히 적으면 좁혀져요." : ""}` : "찾는 역이 없어요. 가까운 다른 역을 검색해주세요.") : sido ? `${sido} ${list.length}곳` : "이름을 검색하거나 지역을 눌러주세요."}</p>
      {cut.map((h) => <button type="button" className="hub" key={h.key} aria-pressed={h.key === value} onClick={() => onPick(h.key)}><span><b>{h.name}</b><span className="s">{h.lines.join(" · ") || "도시"}</span></span><span className="s">{h.sido === h.key ? "" : `${h.sido} ${h.area}`}</span></button>)}
    </>}
    <p className="s" style={{ marginTop: 14 }}>수도권 역 자료 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a></p>
  </>;
}
