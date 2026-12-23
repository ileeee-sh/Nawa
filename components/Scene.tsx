"use client";
import { useEffect, useRef, useState } from "react";

type Look = { top: string; pants: string; skin: string; hair: string; style: number };
const ME: Look = { top: "#2b4bff", pants: "#2f2d52", skin: "#f3bf98", hair: "#1d1a33", style: 0 };
const FRIENDS: Look[] = [
  { top: "#ff6b4a", pants: "#33557a", skin: "#f6caa6", hair: "#3a2418", style: 1 },
  { top: "#fff", pants: "#4a4a63", skin: "#e0a57c", hair: "#1d1a33", style: 2 },
  { top: "#8a5cf0", pants: "#2f2d52", skin: "#f3bf98", hair: "#5a3420", style: 1 },
];
const HAIR = [
  "M20.500 18Q18 5 31 5Q41 5 41 12Q35 13.500 30 11.500Q29 17 26 17Q26 23 23.500 24Q20.500 23 20.500 18Z",
  "M20 30Q17 5 31 5Q42 5 41 13Q34 13 30.500 11Q30 18 27 19Q28 27 25 32Q21 33 20 30Z",
  "M20.500 15Q20 4.500 31 4.500Q41.500 4.500 41.500 13.500H27Q26.500 19 24 21Q21 20 20.500 15Z",
];
const dark = (c: string) => `color-mix(in srgb, ${c} 78%, #000)`;

function Leg({ side, color }: { side: "n" | "b"; color: string }) {
  return <g className={`th ${side}`}><path d="M30 58V74" stroke={color} strokeWidth="8" /><g className="sh"><path d="M30 74V88" stroke={color} strokeWidth="7" /><path d="M29.500 92H36" stroke="#fff" strokeWidth="6" /></g></g>;
}
function Arm({ side, color, skin }: { side: "n" | "b"; color: string; skin: string }) {
  return <g className={`ua ${side}`}><path d="M30 35V47" stroke={color} strokeWidth="7" /><g className="fa"><path d="M30 47V56" stroke={color} strokeWidth="6" /><circle cx="30" cy="59.500" r="3.600" fill={skin} /></g></g>;
}
function Walker({ look: l }: { look: Look }) {
  return (
    <svg className="ps" viewBox="0 0 60 100"><g className="bd">
      <Arm side="b" color={dark(l.top)} skin={l.skin} /><Leg side="b" color={dark(l.pants)} /><Leg side="n" color={l.pants} />
      <path className="f" d="M21.500 38Q21.500 28 30 28T38.500 38V58Q38.500 61 35.500 61H24.500Q21.500 61 21.500 58Z" fill={l.top} />
      <path d="M30 24V29" stroke={l.skin} strokeWidth="6" /><circle cx="31" cy="16" r="9.500" fill={l.skin} /><path className="f" d={HAIR[l.style]} fill={l.hair} />
      <Arm side="n" color={l.top} skin={l.skin} />
    </g></svg>
  );
}

/** 내가 단계를 따라 걸어가 친구들과 만나는 그림 */
export default function Scene({ steps, at, friends = 3, met = false, onStep, from = 0 }: { steps: string[]; at: number; friends?: number; met?: boolean; onStep?: (i: number) => void; from?: number }) {
  const [walking, setWalking] = useState(false);
  const prev = useRef(at);
  useEffect(() => {
    if (prev.current === at) return;
    prev.current = at;
    setWalking(true);
    const t = setTimeout(() => setWalking(false), 1400);
    return () => clearTimeout(t);
  }, [at]);
  const n = Math.min(3, met ? Math.max(1, friends) : friends), last = at === steps.length - 1;
  return (
    <div className={`scene${met ? " met" : ""}`}>
      <div className="view" aria-hidden="true">
        <svg className="bg" viewBox="0 0 560 70" preserveAspectRatio="xMidYMax slice">
          <g fill="light-dark(#ffe28a,#2c2660)"><rect x="60" y="16" width="34" height="60" rx="4" /><rect x="236" y="22" width="42" height="60" rx="4" /><rect x="286" y="6" width="28" height="70" rx="4" /><rect x="470" y="18" width="34" height="60" rx="4" /></g>
          <path d="M0 70V46Q90 22 190 44T392 42T560 36V70Z" fill="light-dark(#8fd3a8,#2b5a5e)" />
          <g fill="light-dark(#4fae7d,#3d7f78)" stroke="light-dark(#7a5a3c,#1b1740)" strokeWidth="4"><path d="M150 66V52M372 66V54" /><g stroke="none"><ellipse cx="150" cy="38" rx="13" ry="17" /><ellipse cx="372" cy="42" rx="11" ry="14" /></g></g>
        </svg>
        <div className={`me${walking ? " walk" : ""}`} style={{ left: last ? `calc(100% - ${25 + n * 13}px)` : `${((at + 0.5) / steps.length) * 100}%` }}><Walker look={ME} /></div>
        {met && <svg className="clap" viewBox="0 0 24 24" style={{ right: 5 + n * 13 }}><path d="M12 1v6M3 5l4 4M21 5l-4 4M1 14h5M23 14h-5" /></svg>}
        <div className="fr">{FRIENDS.slice(0, n).map((l) => <Walker key={l.top} look={l} />)}</div>
      </div>
      <ol className="stops">{steps.map((s, i) => <li key={s} className={i < at ? "past" : ""} aria-current={i === at ? "step" : undefined}>{onStep && i >= from ? <button type="button" onClick={() => onStep(i)}><i />{s}</button> : <><i />{s}</>}</li>)}</ol>
    </div>
  );
}
