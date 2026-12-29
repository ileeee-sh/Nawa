"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { locKey, locName } from "@/lib/geo";
import { covers, day, time } from "@/lib/time";
import { PlanList } from "./PlanTab";
import { current, timeKey, type RoomProps } from "./shared";

export default function ConfirmTab({ m, draft, update, reload, save, goTo }: RoomProps & { save: () => Promise<void>; goTo: (t: number) => void }) {
  const { when, loc, hub, plan, voted } = current(m, draft), [place, setPlace] = useState(m.place ?? ""), [busy, setBusy] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState("");
  const host = m.people.find((p) => p.is_host)?.name, wait = m.people.filter((p) => !p.answered), cant = when ? m.people.filter((p) => p.answered && !covers(p, when.date, when.start)) : [];
  const votes = (k: "time" | "place", key: string) => (voted(k, key) ? ` · ${voted(k, key)}표` : "");
  const doubt = cant.length > 0 || wait.length > 0;
  const ok = async () => {
    if (!when) return;
    setBusy(true); setErr("");
    // 화면에 보이는 추천 일정까지 저장한 뒤 확정한다.
    try { update({ date: when.date, start: when.start, ...loc, plan }); await save(); await api.confirm(m.id, when.date, when.start, place, loc); await reload(); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  const row = (k: string, v: React.ReactNode, t: number) => <div className="person"><div><span className="s">{k}</span><br />{v}</div>{m.is_host && <button className="btn line small" aria-label={`${k} 수정`} onClick={() => goTo(t)}>수정</button>}</div>;
  return (
    <section><h2>{m.is_host ? "이대로 확정할까요?" : "거의 다 정해졌어요"}</h2>
      {row("시간", when ? `${day(when.date)} ${time(when.start)}${votes("time", timeKey(when.date, when.start))}` : "아직 안 정했어요", 0)}
      {row("장소", hub ? `${locName(loc)}${votes("place", locKey(loc))}` : "아직 안 정했어요", 1)}
      {row("일정", plan.length ? plan.map((x) => x.n).join(" → ") : m.proposals.some((p) => p.kind === "plan") ? "추천 일정에서 아직 안 골랐어요" : "없어요", 2)}
      <PlanList plan={plan} start={when?.start} />
      {cant.length > 0 && <p className="warn" style={{ marginTop: 12 }}>이 시간이 어려운 사람: {cant.map((p) => p.name).join(", ")}</p>}
      {wait.length > 0 && <p style={{ marginTop: 12 }}>아직 답하지 않은 사람: {wait.map((p) => p.name).join(", ")}</p>}
      {m.is_host ? <>
        <label className="field">자세한 장소 (선택)<input className="in" id="place" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={60} placeholder="예: 3번 출구 앞" /></label>
        {err && <p className="err" role="alert">{err}</p>}
        {ask && when && doubt ? <div className="box" role="alert">
          <p><b>{cant.length ? `${cant.map((p) => p.name).join(", ")} 님은 ${day(when.date)} ${time(when.start)}에 어려워요.` : `${wait.map((p) => p.name).join(", ")} 님이 아직 답하지 않았어요.`}</b></p><p>그래도 확정할까요?</p>
          <button className="btn" disabled={busy} onClick={() => goTo(0)}>{cant.length ? "시간 다시 정하기" : "시간 화면으로 가기"}</button><button className="btn line" disabled={busy} onClick={ok}>그래도 확정</button>
        </div> : <button className="btn" disabled={busy || !when} onClick={() => (doubt ? setAsk(true) : ok())}>이대로 확정</button>}
        {!when && <p className="s" style={{ marginTop: 8 }}>시간을 먼저 정해주세요.</p>}
      </> : <p className="s" style={{ marginTop: 12 }}>{host} 님이 확정하면 여기에 최종 약속이 보여요.</p>}
    </section>
  );
}
