"use client";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/api";
import { kakaoRoute, type Spot } from "@/lib/geo";
import { km, minutes } from "@/lib/places";
import { estimate, near, summary, type Route, type Step } from "@/lib/route";
import { clock } from "@/lib/time";
import { exact, transitOn } from "@/lib/transit";

const ICON: Record<Step["k"], string> = { walk: "도보", sub: "지하철", bus: "버스", train: "기차·시외", move: "버스·택시" };
const took = (t: number) => (t < 60 ? `${t}분` : minutes(t));
const Steps = ({ r }: { r: Route }) => <ol className="steps">{r.steps.map((s, i) => <li key={i}><span className={`tag${s.k === "walk" ? " wait" : ""}`}>{ICON[s.k]}</span><span><b>{s.k === "walk" || s.k === "move" ? `${s.name} ${took(s.t)}` : `${s.name} ${took(s.t)}`}</b>{(s.from || s.to) && <span className="s">{s.from} → {s.to}{s.stops ? ` · ${s.stops}개 역·정류장` : ""}</span>}</span></li>)}</ol>;

function Leg({ a, b, arrive }: { a: Spot; b: Spot; arrive?: number }) {
  const [r, setR] = useState<Route | null>(null), [real, setReal] = useState<Route[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), walk = near(a, b);
  useEffect(() => {
    let on = true; setR(null); setReal(null); setErr("");
    import("@/data/network.json").then((n) => on && setR(estimate(n.default as unknown as Parameters<typeof estimate>[0], a, b)), () => on && setErr("이동 방법을 계산하지 못했어요."));
    return () => { on = false; };
  }, [a.n, a.y, a.x, b.n, b.y, b.x]); // eslint-disable-line react-hooks/exhaustive-deps
  // 구간을 펼칠 때 한 번만 부른다. 하루 횟수가 정해져 있고, 받은 결과는 저장하지 않는다.
  const more = async () => {
    if (!transitOn || walk || real || busy) return;
    setBusy(true); setErr("");
    try {
      const t = (await supabase().auth.getSession()).data.session?.access_token; if (!t) throw new Error("transit");
      const found = await exact(a, b, t);
      if (found.length) setReal(found); else setErr("이 구간은 버스 번호까지 나오는 경로가 없어서 어림값을 보여드려요.");
    } catch (e) { setErr((e as Error).message === "limit" ? "오늘 볼 수 있는 상세 경로 횟수를 다 써서 어림값을 보여드려요." : "상세 경로를 불러오지 못해서 어림값을 보여드려요."); }
    setBusy(false);
  };
  const best = real?.[0] ?? r;
  const wait = r ? r.t - r.steps.reduce((n, x) => n + x.t, 0) : 0;
  return (
    <details className="leg" onToggle={(e) => { if (e.currentTarget.open) more(); }}><summary><span><b>{a.n} → {b.n}</b><span className="s">{best ? `${real ? "" : "약 "}${took(best.t)} · ${summary(best)}` : err || "이동 방법을 찾는 중이에요."}</span></span></summary>
      {arrive !== undefined && best && <p style={{ marginTop: 6 }}>늦어도 <b>{clock(Math.floor((arrive - best.t) / 5) * 5)}</b>에는 출발하세요.</p>}
      {real ? real.map((x, i) => <div className="box" key={i}><b>{i + 1}. {took(x.t)}</b>{x.fare ? <span className="s"> {x.fare.toLocaleString()}원</span> : null}<Steps r={x} /></div>) : r && <Steps r={r} />}
      {!real && wait > 1 && <p className="s" style={{ marginTop: 6 }}>기다리고 갈아타는 시간 약 {wait}분이 들어 있어요.</p>}
      {busy ? <p className="s" role="status" style={{ marginTop: 8 }}>버스 번호까지 찾는 중이에요.</p> : real ? <p className="s" style={{ marginTop: 8 }}>카카오맵이 지금 출발 기준으로 알려준 경로예요.</p> : r && <p className="s" style={{ marginTop: 8 }}>{walk ? "직선거리로 계산한 어림값이에요." : "역 사이 거리로 계산한 어림값이에요. 버스 번호는 카카오맵에서 확인하세요."}</p>}
      {err && <p className="s" role="alert" style={{ marginTop: 6 }}>{err}</p>}
      <div className="row" style={{ marginTop: 8 }}>
        <a className="btn line small" href={kakaoRoute(a, b, walk ? "walk" : "traffic")} target="_blank" rel="noopener noreferrer">카카오맵 길찾기</a>
      </div>
    </details>
  );
}
/** 출발지 → 만나는 곳 → 일정 장소까지 구간마다 이동 방법. 내 출발지는 내 화면에서만 쓴다. */
export default function Legs({ origin, points, start }: { origin: Spot | null; points: Spot[]; start?: number }) {
  const path = [...(origin ? [origin] : []), ...points].filter((p, i, l) => !i || km(p.y, p.x, l[i - 1].y, l[i - 1].x) > 0.03);
  if (path.length < 2) return null;
  return <section><h2>이동 방법</h2>{path.slice(1).map((b, i) => <Leg key={`${i}${path[i].n}${b.n}`} a={path[i]} b={b} arrive={origin && !i ? start : undefined} />)}</section>;
}
