"use client";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import Calendar from "@/components/Calendar";
import Gate from "@/components/Gate";
import Scene from "@/components/Scene";
import ConfirmTab from "@/components/room/ConfirmTab";
import Done from "@/components/room/Done";
import Members from "@/components/room/Members";
import PlaceTab from "@/components/room/PlaceTab";
import PlanTab from "@/components/room/PlanTab";
import TimeTab from "@/components/room/TimeTab";
import { api, type ApiError, type Draft, type Meetup } from "@/lib/api";
import { locName } from "@/lib/geo";
import { regionText } from "@/lib/places";
import { purposeText } from "@/lib/plan";
import { day, time } from "@/lib/time";

const STEPS = ["만들기", "시간", "장소", "일정", "확정"], NEXT = ["장소 정하기", "일정 보기", "확정하러 가기"];
const fromServer = (m: Meetup): Draft => ({ date: m.draft_date, start: m.draft_start, hub: m.hub, spot: m.spot, plan: m.plan });

function Share({ m, main }: { m: Meetup; main: boolean }) {
  const [msg, setMsg] = useState(""), url = `${location.origin}/i/${m.invite_token}`;
  const share = async () => {
    const text = m.confirmed_date ? `${m.title} 확정! ${day(m.confirmed_date)} ${time(m.confirmed_start!)}${m.hub ? ` ${locName(m)}` : ""}에서 만나. 지금 나와!` : `${m.title}, 언제 되는지 알려줘! 지금 나와!`;
    try {
      if (navigator.share) await navigator.share({ title: "Nawa", text, url });
      else { await navigator.clipboard.writeText(`${text}\n${url}`); setMsg("링크를 복사했어요. 단톡방에 붙여넣으세요."); }
    } catch (e) { if ((e as Error).name !== "AbortError") setMsg("아래 링크를 길게 눌러 복사해주세요."); }
  };
  return <div style={{ marginTop: 6 }}><button className={`btn${main ? "" : " line"}`} onClick={share}>{m.confirmed_date ? "확정된 약속 알리기" : "초대 링크 보내기"}</button><p className="s" style={{ marginTop: 8 }} role="status">{msg}</p><input className="in s" readOnly value={url} aria-label="초대 링크" onFocus={(e) => e.target.select()} /></div>;
}

function Room() {
  const { id } = useParams<{ id: string }>(), router = useRouter();
  const [m, setM] = useState<Meetup | null>(null), [err, setErr] = useState(""), [edit, setEdit] = useState<string[] | null>(null), [ask, setAsk] = useState(false), [tab, setTab] = useState(0);
  // 만든 사람이 고르는 값. 화면은 바로 바꾸고 서버에는 바꾼 것만 차례대로 저장한다.
  const [draft, setDraft] = useState<Draft | null>(null), [note, setNote] = useState(""), top = useRef<HTMLDivElement>(null);
  const latest = useRef<Draft | null>(null), todo = useRef<Partial<Draft>>({}), sending = useRef(false), seq = useRef(0), rev = useRef(0), failed = useRef<Error | null>(null), queue = useRef<Promise<void>>(Promise.resolve());
  const load = useCallback(async () => {
    const at = seq.current;
    try {
      const v = await api.get(id); setM(v); setErr("");
      // 불러오는 사이에 내가 고친 것이 있으면 내 화면을 지킨다.
      if (at === seq.current && !sending.current && !Object.keys(todo.current).length) { rev.current = v.rev; latest.current = fromServer(v); setDraft(latest.current); }
    } catch (e) { setErr((e as Error).message); }
  }, [id]);
  useEffect(() => {
    load();
    // 화면을 보고 있을 때만 친구들의 답을 새로 가져온다.
    const t = setInterval(() => { if (document.visibilityState === "visible") load(); }, 10000);
    const f = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", f);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
  }, [load]);
  const update = (d: Partial<Draft>) => {
    seq.current++; failed.current = null; todo.current = { ...todo.current, ...d }; latest.current = { ...latest.current!, ...d }; setDraft(latest.current);
    queue.current = queue.current.then(async () => {
      const x = todo.current; if (!Object.keys(x).length) return;
      todo.current = {}; sending.current = true;
      try { const r = await api.editDraft(id, x, rev.current); if ("plan" in x) rev.current = r; setNote(""); sending.current = false; }
      catch (e) { failed.current = e as Error; todo.current = {}; sending.current = false; seq.current++; await load(); setNote((e as ApiError).code === "plan_moved" ? (e as Error).message : `방금 바꾼 내용을 저장하지 못했어요. ${(e as Error).message}`); }
    });
  };
  const save = async () => { await queue.current; if (failed.current) { const e = failed.current; setNote(""); throw e; } };
  if (!m || !draft) return <div className="card" role="status">{err || "불러오는 중이에요."}</div>;
  const run = async (f: () => Promise<unknown>, then: () => unknown = load) => { try { await f(); await then(); } catch (e) { setErr((e as Error).message); } };
  const go = (t: number) => { setTab(t); top.current?.scrollIntoView({ block: "start" }); };
  const done = !!m.confirmed_date, props = { m, draft: m.is_host ? draft : fromServer(m), update, reload: load };
  return (
    <div ref={top}><Scene steps={STEPS} at={done ? 4 : tab + 1} from={1} onStep={done ? undefined : (i) => go(i - 1)} friends={m.people.length - 1} met={done} />
      <div className="card">
        {done ? <Done m={m} draft={draft} update={update} reload={load} />
          : <><h1>{m.title}</h1><p className="s">{purposeText(m.purpose)}{m.regions.length ? ` · ${regionText(m.regions)}` : ""} · {m.people.length}명</p></>}
        {err && <p className="err" role="alert">{err}</p>}{note && <p className="warn box" role="alert" style={{ position: "sticky", top: 8, zIndex: 5, background: "#fff" }}>{note}</p>}
        {(done || tab === 0) && <Share m={m} main={!done && m.people.length < 2} />}
        {!done && <>
          {tab === 0 && <TimeTab {...props} />}{tab === 1 && <PlaceTab {...props} />}{tab === 2 && <PlanTab {...props} />}
          {tab === 3 && <ConfirmTab {...props} save={save} goTo={go} />}
          {tab < 3 && <button className="btn" style={{ marginTop: 24 }} onClick={() => go(tab + 1)}>{NEXT[tab]}</button>}
        </>}
        {(done || tab === 0 || tab === 3) && <Members m={m} done={done} />}
        {m.is_host && !done && tab === 0 && (edit ? <section><h2>후보 날짜 바꾸기</h2><Calendar value={edit} onChange={setEdit} /><button className="btn" disabled={!edit.length} onClick={() => run(() => api.setDates(m.id, edit), async () => { setEdit(null); await load(); })}>날짜 저장</button><button className="btn line" onClick={() => setEdit(null)}>취소</button></section>
          : <button className="btn line" onClick={() => setEdit(m.dates)}>후보 날짜 바꾸기</button>)}
        {(done || tab === 0) && (ask ? <div style={{ marginTop: 14 }}><p><b>{m.is_host ? "약속을 삭제할까요? 모두에게서 사라지고 되돌릴 수 없어요." : "이 약속에서 나갈까요? 링크로 다시 참여할 수 있어요."}</b></p><button className="btn line" onClick={() => run(() => m.is_host ? api.remove(m.id) : api.decline(m.id), () => router.replace("/"))}>{m.is_host ? "삭제하기" : "나가기"}</button><button className="btn" onClick={() => setAsk(false)}>취소</button></div>
          : <button className="link" onClick={() => setAsk(true)}>{m.is_host ? "약속 삭제" : "이번에는 참여하지 않을게요"}</button>)}
      </div>
    </div>
  );
}
export default function Page() { return <main><Gate><Room /></Gate></main>; }
