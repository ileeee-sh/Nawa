"use client";
import { useEffect, useState } from "react";
import Gate from "@/components/Gate";
import { api, type Stats } from "@/lib/api";
import { day } from "@/lib/time";

const STEPS = ["약속 만듦", "친구 참여", "2명 이상 답함", "2명 출발지", "장소 투표", "확정"], TREND = [["visit", "방문"], ["signup", "가입"], ["create", "약속 생성"], ["confirm", "확정"]] as const;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "-");
const Bars = ({ rows, of }: { rows: { name: string; n: number }[]; of?: number }) => { const max = Math.max(1, ...rows.map((r) => r.n)); return <div className="bars">{rows.map((r) => <div className="bar" key={r.name}><span>{r.name}</span><i style={{ width: `${(r.n / max) * 100}%` }} /><span>{r.n.toLocaleString()}{of !== undefined && ` (${pct(r.n, of)})`}</span></div>)}</div>; };

/** 한 지표의 날짜별 막대그래프. 막대를 누르거나 가리키면 그날 값을 보여준다. */
function Trend({ s, k }: { s: Stats; k: (typeof TREND)[number][0] }) {
  const [on, setOn] = useState<number | null>(null), d = s.daily, max = Math.max(1, ...d.map((x) => x[k])), w = 520 / d.length, i = on ?? d.length - 1;
  return <div><p style={{ margin: "12px 0 4px" }}><b>{day(d[i].day)}</b> {d[i][k].toLocaleString()}건 <span className="s">· 하루 최대 {max.toLocaleString()}건</span></p>
    <svg viewBox="0 0 520 130" role="img" aria-label={`날짜별 추이, 하루 최대 ${max}건`} style={{ width: "100%", display: "block" }}>
      <path d="M0 5H520M0 65H520M0 125H520" stroke="var(--line)" />
      {d.map((x, j) => { const h = (x[k] / max) * 120; return <g key={x.day} onPointerEnter={() => setOn(j)} onClick={() => setOn(j)}><rect x={j * w} y={0} width={w} height={130} fill="transparent" />{h > 0 && <rect x={j * w + 1} y={125 - h} width={Math.min(24, Math.max(1, w - 2))} height={h} rx={Math.min(4, h / 2, w / 4)} fill="var(--blue)" opacity={on === null || on === j ? 1 : 0.45} />}</g>; })}
    </svg><p className="s" style={{ display: "flex", justifyContent: "space-between" }}><span>{day(d[0].day)}</span><span>{day(d[d.length - 1].day)}</span></p></div>;
}
function Dash() {
  const [n, setN] = useState(30), [s, setS] = useState<Stats | null>(null), [err, setErr] = useState(""), [k, setK] = useState<(typeof TREND)[number][0]>("visit");
  useEffect(() => { let on = true; api.stats(n).then((v) => on && (setS(v), setErr("")), (e) => on && setErr(e.message)); return () => { on = false; }; }, [n]);
  if (err) return <div className="card"><h1>대시보드</h1><p style={{ marginTop: 8 }}>{err}</p></div>;
  if (!s) return <div className="card" role="status">불러오는 중이에요.</div>;
  return (
    <div className="card"><h1>대시보드</h1><p className="s">개인을 알아볼 수 있는 정보 없이 합계만 보여요.</p>
      <div className="chips" style={{ marginTop: 12 }}>{[7, 30, 90].map((x) => <button className="chip" key={x} aria-pressed={n === x} onClick={() => setN(x)}>최근 {x}일</button>)}</div>
      <div className="kpis">
        <div><span className="s">초대받은 사람의 참여 완료</span><b>{pct(s.finished, s.invited)}</b><span className="s">{s.invited}명 중 {s.finished}명</span></div>
        <div><span className="s">만든 약속의 확정</span><b>{pct(s.funnel[5], s.funnel[0])}</b><span className="s">{s.funnel[0]}개 중 {s.funnel[5]}개</span></div>
        <div><span className="s">약속을 다시 만든 사람</span><b>{pct(s.repeat_hosts, s.hosts)}</b><span className="s">{s.hosts}명 중 {s.repeat_hosts}명</span></div>
        <div><span className="s">다른 날 다시 온 사람</span><b>{pct(s.returning, s.active)}</b><span className="s">{s.active}명 중 {s.returning}명</span></div>
      </div>
      <p className="s" style={{ marginTop: 10 }}>전체 기간: 가입 {s.users.toLocaleString()}명, 약속 {s.meetups.toLocaleString()}개</p>
      <h2>단계별 진행</h2><p className="s">기간 안에 만든 약속이 어디까지 갔는지 보여요.</p><div style={{ marginTop: 10 }}><Bars rows={STEPS.map((x, i) => ({ name: x, n: s.funnel[i] }))} of={s.funnel[0]} /></div>
      <h2>날짜별 추이</h2><div className="chips">{TREND.map(([x, t]) => <button className="chip" key={x} aria-pressed={k === x} onClick={() => setK(x)}>{t}</button>)}</div><Trend key={`${k}${s.daily.length}`} s={s} k={k} />
      <details><summary>표로 보기</summary><table style={{ width: "100%", textAlign: "right", fontSize: 14 }}><thead><tr><th style={{ textAlign: "left" }}>날짜</th>{TREND.map(([x, t]) => <th key={x}>{t}</th>)}</tr></thead><tbody>{[...s.daily].reverse().map((x) => <tr key={x.day}><td style={{ textAlign: "left" }}>{day(x.day)}</td>{TREND.map(([y]) => <td key={y}>{x[y]}</td>)}</tr>)}</tbody></table></details>
      <h2>어디서 들어왔나요</h2>{s.sources.length ? <Bars rows={s.sources} /> : <p className="s">아직 기록이 없어요.</p>}
    </div>
  );
}
export default function Page() { return <main><Gate><Dash /></Gate></main>; }
