"use client";
import { useEffect, useRef, useState } from "react";
import { kakaoMaps } from "@/lib/kakao";
import { distance, hubInfo, near, type Hub } from "@/lib/places";

/** 지도에 핀을 찍으면 가까운 역을 보여준다. 핀의 좌표는 이 화면을 벗어나지 않는다. */
export default function MapPick({ value, onPick }: { value: string; onPick: (h: Hub) => void }) {
  const box = useRef<HTMLDivElement>(null), [state, set] = useState<"wait" | "ok" | "bad">("wait"), [found, setFound] = useState<ReturnType<typeof near>>([]);
  useEffect(() => {
    let on = true;
    kakaoMaps().then((K) => {
      if (!on || !box.current) return;
      const c = hubInfo(value), at = new K.LatLng(c?.lat ?? 37.5547, c?.lon ?? 126.9707), map = new K.Map(box.current, { center: at, level: c ? 5 : 8 }), pin = new K.Marker({ position: at });
      map.addControl(new K.ZoomControl(), K.ControlPosition.RIGHT);
      K.event.addListener(map, "click", (e: any) => { pin.setPosition(e.latLng); pin.setMap(map); setFound(near(e.latLng.getLat(), e.latLng.getLng())); });
      set("ok");
    }).catch(() => on && set("bad"));
    return () => { on = false; };
  }, [value]);
  if (state === "bad") return <p className="err" role="alert">지도를 불러오지 못했어요. 역 이름으로 검색해주세요.</p>;
  return <>
    <p className="s" role="status">{state === "wait" ? "지도를 불러오는 중이에요." : found.length ? "가까운 역을 골라주세요. 찍은 위치는 저장하지 않아요." : "지도를 움직여 원하는 곳을 눌러주세요."}</p>
    <div className="map" ref={box} />
    {found.map(({ h, km }) => <button type="button" className="hub" key={h.key} onClick={() => onPick(h)}><span><b>{h.name}</b><span className="s">{h.lines.join(" · ") || `${h.sido} ${h.area}`}</span></span><span className="s">직선거리 {distance(km)}</span></button>)}
  </>;
}
