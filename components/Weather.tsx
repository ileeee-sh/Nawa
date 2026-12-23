"use client";
import { useEffect, useState } from "react";
import { hubName } from "@/lib/places";
import { day, time } from "@/lib/time";
import { DAYS, advice, ahead, forecast, meeting, opensOn, sky, type Advice, type Forecast, type Sky } from "@/lib/weather";

export function useForecast(at: string) {
  const [s, set] = useState<{ at: string; f: Forecast | null; bad: boolean }>({ at: "", f: null, bad: false });
  useEffect(() => { let on = true; forecast(at).then((f) => on && set({ at, f, bad: false }), () => on && set({ at, f: null, bad: true })); return () => { on = false; }; }, [at]);
  return s.at === at ? s : { at, f: null, bad: false };
}
const CLOUD = <path d="M13 33h22a8 8 0 0 0 1-15.900A12 12 0 0 0 13.500 17 8 8 0 0 0 13 33Z" fill="light-dark(#8d9bb8,#aeb9d6)" />;
function Icon({ s }: { s: Sky }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {s === "맑음" && <><circle cx="24" cy="24" r="10" fill="#ffb300" /><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.600 10.600l3.500 3.500M33.900 33.900l3.500 3.500M37.400 10.600l-3.500 3.500M14.100 33.900l-3.500 3.500" stroke="#ffb300" strokeWidth="3.500" strokeLinecap="round" /></>}
      {s === "구름 많음" && <circle cx="33" cy="15" r="8" fill="#ffb300" />}{s !== "맑음" && CLOUD}
      {s === "비" && <path d="M16 38l-2 5M25 38l-2 5M34 38l-2 5" stroke="#2b7bff" strokeWidth="3.500" strokeLinecap="round" />}
      {s === "눈" && <g fill="#5aa9ff"><circle cx="15" cy="40" r="2.500" /><circle cx="24" cy="43" r="2.500" /><circle cx="33" cy="40" r="2.500" /></g>}
    </svg>
  );
}
/** 하루 날씨 한 줄. start가 있으면 만나는 시각의 기온도 보여준다. */
export function WeatherRow({ at, date, start }: { at: string; date: string; start?: number }) {
  const { f, bad } = useForecast(at), n = ahead(date);
  if (n < 0) return null;
  if (n > DAYS) return <p className="s" style={{ marginTop: 6 }}>날씨는 약속 {DAYS}일 전({day(opensOn(date))})부터 볼 수 있어요.</p>;
  if (bad) return <p className="s" style={{ marginTop: 6 }}>지금은 날씨를 불러오지 못했어요.</p>;
  const d = f?.days[date], m = f && start !== undefined ? meeting(f, date, start) : null;
  if (!d) return <p className="s" style={{ marginTop: 6 }}>{f ? "이 날의 날씨가 아직 없어요." : "날씨를 불러오는 중이에요."}</p>;
  const s = sky(d.code);
  return <div className="wx"><Icon s={s} /><div><b>{s}</b> {d.lo}° / {d.hi}° · 비·눈 {d.pop}%<span className="s">{hubName(at).replace(/역$/, "")}{m ? ` · ${time(start!)} ${m.rough ? "약 " : ""}${m.temp}°` : ""}</span></div></div>;
}
export function useAdvice(at: string, date?: string, start?: number): Advice | null {
  const { f } = useForecast(at);
  if (!f || !date || start === undefined || ahead(date) < 0 || ahead(date) > DAYS) return null;
  const m = meeting(f, date, start);
  return m && advice(m);
}
/** 날씨 출처 표시 */
export function Credit({ at }: { at: string }) {
  const { f } = useForecast(at);
  if (!f) return null;
  return <p className="s" style={{ marginTop: 8 }}>{f.source === "kma" ? "날씨 자료: 기상청" : <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather data by Open-Meteo.com</a>}</p>;
}
