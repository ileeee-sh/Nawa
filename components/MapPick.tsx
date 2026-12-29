"use client";
import { useEffect, useRef, useState } from "react";
import { NONE, point, type Loc } from "@/lib/geo";
import { kakaoMaps } from "@/lib/kakao";
import { distance, near } from "@/lib/places";
import type { Stop } from "@/lib/stops";
import { HubRow, StopRow, stops } from "./HubSelect";

type Found = { n: string; a: string; y: number; x: number };
/**
 * 주소나 가게를 검색해 지도를 옮기고, 지도를 눌러 핀을 찍는다.
 * 카카오 검색 결과(이름, 주소, 좌표)는 저장할 수 없어서 화면에만 보여주고, 유저가 직접 찍은 핀과 직접 적은 이름만 저장한다.
 */
export default function MapPick({ value, around, name, onPick }: { value: Loc; around?: Loc; name: string; onPick: (l: Loc) => void }) {
  const box = useRef<HTMLDivElement>(null), kit = useRef<{ K: any; map: any } | null>(null);
  const [state, set] = useState<"wait" | "ok" | "bad">("wait"), [q, setQ] = useState(""), [found, setFound] = useState<Found[] | null>(null), [moved, setMoved] = useState(false);
  const [pin, setPin] = useState<{ y: number; x: number } | null>(null), [n, setN] = useState(value.spot?.n ?? name), [bus, setBus] = useState<(Stop & { d?: number })[]>([]);
  const typed = useRef("");
  useEffect(() => {
    let on = true;
    kakaoMaps().then((K) => {
      if (!on || !box.current) return;
      const c = point(value) ?? point(around ?? NONE), at = new K.LatLng(c?.y ?? 37.5547, c?.x ?? 126.9707), map = new K.Map(box.current, { center: at, level: c ? 4 : 8 }), mark = new K.Marker({ position: at });
      map.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
      if (value.spot) { mark.setMap(map); setPin({ y: value.spot.y, x: value.spot.x }); }
      K.event.addListener(map, "click", (e: any) => {
        const p = { y: +e.latLng.getLat().toFixed(5), x: +e.latLng.getLng().toFixed(5) };
        mark.setPosition(e.latLng); mark.setMap(map); setPin(p); setFound(null); setN((v) => v || typed.current);
        setBus([]); stops(p).then((r) => on && setBus(r), () => {});
      });
      kit.current = { K, map }; set("ok");
    }).catch(() => on && set("bad"));
    return () => { on = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const find = () => {
    const w = q.trim(), S = kit.current?.K.services; if (!w || !S) return;
    typed.current = w.slice(0, 40);
    let left = 2, a: Found[] = [], p: Found[] = [];
    const end = () => { if (!--left) setFound([...a, ...p].slice(0, 8)); };
    new S.Geocoder().addressSearch(w, (r: any[], s: string) => { if (s === S.Status.OK) a = r.slice(0, 3).map((v) => ({ n: v.address_name, a: "주소", y: +v.y, x: +v.x })); end(); });
    new S.Places().keywordSearch(w, (r: any[], s: string) => { if (s === S.Status.OK) p = r.map((v) => ({ n: v.place_name, a: v.road_address_name || v.address_name, y: +v.y, x: +v.x })); end(); });
  };
  const go = (f: Found) => { const { K, map } = kit.current!; map.setLevel(2); map.setCenter(new K.LatLng(f.y, f.x)); setFound(null); setMoved(true); };
  if (state === "bad") return <p className="err" role="alert">지도를 불러오지 못했어요. 역이나 정류장 이름으로 찾아주세요.</p>;
  return <>
    <div className="row" style={{ flexWrap: "nowrap" }}><input className="in" type="search" aria-label="주소나 장소 이름" placeholder="예: 이문로 107, 회기 카페" value={q} maxLength={60} autoComplete="off" enterKeyHint="search" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); find(); } }} /><button type="button" className="btn small" style={{ flex: "none" }} disabled={state !== "ok"} onClick={find}>검색</button></div>
    {found && (found.length ? found.map((f, i) => <button type="button" className="hub" key={i} onClick={() => go(f)}><span><b>{f.n}</b><span className="s">{f.a}</span></span><span className="s">지도에서 보기</span></button>) : <p className="s" role="status" style={{ marginTop: 8 }}>찾지 못했어요. 도로명 주소나 다른 이름으로 검색해주세요.</p>)}
    <p className="s" role="status" style={{ marginTop: 10 }}>{state === "wait" ? "지도를 불러오는 중이에요." : pin ? "핀을 옮기려면 지도를 다시 눌러주세요." : moved ? "지도를 옮겼어요. 정확한 위치를 눌러 핀을 찍어주세요." : "주소를 검색하거나 지도를 움직인 뒤, 원하는 곳을 눌러 핀을 찍어주세요."}</p>
    <div className="map" ref={box} />
    {pin && <>
      <label className="field">이 위치의 이름<input className="in" id="spot" value={n} maxLength={40} placeholder="예: 우리 집, 회기 카페" onChange={(e) => setN(e.target.value)} /></label>
      <button type="button" className="btn" disabled={!n.trim()} onClick={() => onPick({ hub: near(pin.y, pin.x, 1)[0].h.key, spot: { n: n.trim(), ...pin } })}>이 위치로 정하기</button>
      <h3>근처 역과 정류장으로 정하기</h3>
      {near(pin.y, pin.x, 3).map(({ h, km }) => <HubRow key={h.key} h={h} right={`직선거리 ${distance(km)}`} onPick={onPick} />)}
      {bus.map((s, i) => <StopRow key={i} s={s} right={s.d === undefined ? s.c : `직선거리 ${distance(s.d)}`} onPick={onPick} />)}
    </>}
  </>;
}
