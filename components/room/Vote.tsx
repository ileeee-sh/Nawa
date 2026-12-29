"use client";
import { useState } from "react";
import type { Meetup, Proposal } from "@/lib/api";
/** 서버에 보내고 새로 불러온다. 실패하면 이유를 보여준다. */
export function useRun(reload: () => Promise<void>) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setErr(""); try { await f(); await reload(); return true; } catch (e) { setErr((e as Error).message); return false; } finally { setBusy(false); } };
  return { busy, err, run };
}
/** 표를 준 사람과 투표 버튼. 만든 사람에게는 고르기 버튼도 보인다. */
export default function Vote({ m, p, what, busy, on, onVote, onChoose, choose, chosen, onRemove }: { m: Meetup; p?: Proposal; what: string; busy: boolean; on?: boolean; onVote: () => void; onChoose?: () => void; choose?: string; chosen?: string; onRemove?: () => void }) {
  const names = m.people.filter((x) => p?.votes.includes(x.id)).map((x) => x.name), mine = !!p?.votes.includes(m.me);
  return <>
    <p className="s" style={{ marginTop: 8 }}>{names.length ? `${names.length}표 · ${names.join(", ")}` : "아직 표가 없어요"}{p?.by && ` · ${p.by} 님이 올림`}</p>
    <div className="row" style={{ marginTop: 8 }}>
      <button type="button" className={`btn small${mine ? "" : " line"}`} disabled={busy} aria-pressed={mine} aria-label={`${what} ${mine ? "투표 취소" : "투표하기"}`} onClick={onVote}>{mine ? "투표했어요" : "투표하기"}</button>
      {m.is_host && onChoose && (on ? <span className="tag">{chosen}</span> : <button type="button" className="btn line small" aria-label={`${what} ${choose}`} onClick={onChoose}>{choose}</button>)}
      {p && onRemove && (p.mine || m.is_host) && <button type="button" className="btn line small" disabled={busy} aria-label={`${what} 제안 지우기`} onClick={onRemove}>지우기</button>}
    </div>
  </>;
}
