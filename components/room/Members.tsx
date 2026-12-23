"use client";
import { useEffect, useState } from "react";
import { api, type Meetup, type People } from "@/lib/api";

/** 함께하는 사람. 초대 링크로 만난 사람에게 인맥을 요청하고, 멤버를 그룹으로 저장할 수 있다. */
export default function Members({ m, done }: { m: Meetup; done: boolean }) {
  const [p, setP] = useState<People | null>(null), [msg, setMsg] = useState("");
  const load = () => api.people().then(setP, () => {});
  useEffect(() => { load(); }, [m.people.length]);
  const known = m.people.filter((x) => p?.contacts.some((c) => c.id === x.id)), saved = p?.groups.some((g) => g.members.length === known.length && known.every((k) => g.members.includes(k.id)));
  const run = async (f: () => Promise<unknown>, ok: string) => { try { await f(); setMsg(ok); await load(); } catch (e) { setMsg((e as Error).message); } };
  return <>
    <h2>함께하는 사람 {m.people.length}명</h2>
    {m.people.map((x) => {
      const me = x.id === m.me, ask = p && !me && !p.contacts.some((c) => c.id === x.id) && !p.blocked.some((c) => c.id === x.id);
      return <div className="person" key={x.id}><span>{x.name}{x.is_host && <span className="s"> · 만든 사람</span>}</span><span className="row">
        {ask && (p.sent.some((c) => c.id === x.id) ? <span className="s">수락 대기</span> : <button className="btn line small" onClick={() => run(() => api.request(x.id, "친구"), `${x.name} 님에게 인맥을 요청했어요.`)}>인맥 요청</button>)}
        {!done && <span className={`tag${x.answered && x.has_origin ? "" : " wait"}`}>{!x.answered ? "시간 기다리는 중" : !x.has_origin ? "출발지 기다리는 중" : "답했어요"}</span>}</span></div>;
    })}
    {done && known.length > 0 && !saved && <button className="btn line" onClick={() => run(() => api.saveGroup(null, m.title.slice(0, 20), known.map((k) => k.id)), `인맥에 있는 ${known.length}명을 그룹으로 저장했어요.`)}>이 멤버로 그룹 저장</button>}
    <p className="s" role="status" style={{ marginTop: 8 }}>{msg}</p>
  </>;
}
