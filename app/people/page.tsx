"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Dialog from "@/components/Dialog";
import Gate from "@/components/Gate";
import { RELATIONS, api, type Contact, type Group, type Human, type People } from "@/lib/api";
import { useSession } from "@/lib/session";

const Row = ({ p, children }: { p: Human; children: React.ReactNode }) => <div className="person"><span><b>{p.name}</b><br /><span className="s">@{p.handle}</span></span><span className="row" style={{ justifyContent: "flex-end" }}>{children}</span></div>;
const Rel = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => <select className="in" style={{ flex: "none", width: 92, minHeight: 44 }} aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{RELATIONS.map((r) => <option key={r}>{r}</option>)}</select>;

function GroupForm({ g, contacts, onDone, onClose }: { g: Partial<Group>; contacts: Contact[]; onDone: () => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(g.name ?? ""), [who, setWho] = useState(g.members ?? []), [err, setErr] = useState("");
  const save = async (e: React.FormEvent) => { e.preventDefault(); if (!who.length) return setErr("멤버를 한 명 이상 골라주세요."); try { await api.saveGroup(g.id ?? null, name, who); await onDone(); onClose(); } catch (x) { setErr((x as Error).message); } };
  return (
    <Dialog title={g.id ? "그룹 수정" : "새 그룹"} onClose={onClose}><form onSubmit={save}>
      <label className="field">그룹 이름<input className="in" id="gname" value={name} maxLength={20} required placeholder="예: 대학 동기" onChange={(e) => setName(e.target.value)} /></label>
      <h3>멤버</h3><div className="chips">{contacts.map((c) => <button type="button" className="chip" key={c.id} aria-pressed={who.includes(c.id)} onClick={() => setWho(who.includes(c.id) ? who.filter((x) => x !== c.id) : [...who, c.id])}>{c.name}</button>)}</div>
      <p className="s" style={{ marginTop: 8 }}>인맥에 있는 사람만 넣을 수 있어요. 나는 자동으로 포함돼요.</p>
      {err && <p className="err" role="alert">{err}</p>}<button className="btn">저장</button>
    </form></Dialog>
  );
}
function Net() {
  const { profile, refresh } = useSession();
  const [p, setP] = useState<People | null>(null), [q, setQ] = useState(""), [found, setFound] = useState<Human | null | undefined>(), [rel, setRel] = useState("친구"), [err, setErr] = useState(""), [open, setOpen] = useState(""), [g, setG] = useState<Partial<Group> | null>(null), [sure, setSure] = useState("");
  const load = useCallback(async () => { try { setP(await api.people()); setErr(""); } catch (e) { setErr((e as Error).message); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!p) return <div className="card" role="status">{err || "불러오는 중이에요."}</div>;
  const run = async (f: () => Promise<unknown>) => { try { await f(); await load(); setOpen(""); setSure(""); } catch (e) { setErr((e as Error).message); } };
  const search = async (e: React.FormEvent) => { e.preventDefault(); const h = q.trim().replace(/^@/, "").toLowerCase(); if (!h) return; try { setFound(await api.find(h)); setErr(""); } catch (x) { setErr((x as Error).message); } };
  const has = (l: Human[]) => !!found && l.some((x) => x.id === found.id), name = (id: string) => p.contacts.find((c) => c.id === id)?.name ?? "";
  return <>
    <div className="card"><h1>사람 찾기</h1><p className="s">상대가 수락하면 인맥에 추가되고 약속에 바로 초대할 수 있어요.</p>
      <form className="row" style={{ marginTop: 12 }} onSubmit={search}><input className="in" id="pid" aria-label="아이디" placeholder="@아이디" value={q} maxLength={21} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(e) => { setQ(e.target.value); setFound(undefined); }} /><button className="btn small">검색</button></form>
      <div aria-live="polite">{found === null && <p className="s" style={{ marginTop: 8 }}>이 아이디를 쓰는 사람이 없어요. 전체 아이디가 정확한지 확인해주세요.</p>}
        {found && <Row p={found}>{found.id === profile?.id ? <span className="tag">내 아이디</span> : has(p.contacts) ? <span className="tag">인맥</span> : has(p.received) ? <span className="tag wait">받은 요청 있음</span> : has(p.sent) ? <span className="tag wait">수락 대기</span>
          : <><Rel label={`${found.name} 관계`} value={rel} onChange={setRel} /><button className="btn small" onClick={() => run(() => api.request(found.id, rel))}>요청</button></>}</Row>}</div>
      <p className="s" style={{ marginTop: 10 }}>내 아이디는 <b>@{profile?.handle}</b>예요. 친구에게 알려주세요.</p>
      {err && <p className="err" role="alert">{err}</p>}
      {p.received.length > 0 && <><h2>받은 요청</h2>{p.received.map((x) => <Row key={x.id} p={x}><button className="btn small" onClick={() => run(async () => { await api.answerRequest(x.id, true); await refresh(); })}>수락</button><button className="btn line small" onClick={() => run(async () => { await api.answerRequest(x.id, false); await refresh(); })}>거절</button><button className="link" onClick={() => run(async () => { await api.block(x.id); await refresh(); })}>차단</button></Row>)}</>}
      {p.sent.length > 0 && <><h2>보낸 요청</h2>{p.sent.map((x) => <Row key={x.id} p={x}><button className="btn line small" onClick={() => run(() => api.cancelRequest(x.id))}>취소</button></Row>)}</>}
    </div>
    <div className="card"><h2 style={{ marginTop: 0 }}>나의 그룹</h2><p className="s">그룹을 만들어두면 약속마다 한 명씩 고르지 않아도 돼요. 그룹은 나에게만 보여요.</p>
      {p.groups.map((x) => <div className="box" key={x.id}><b>{x.name}</b> <span className="s">{x.members.length + 1}명</span><p className="s">나, {x.members.map(name).filter(Boolean).join(", ")}</p>
        {sure === x.id ? <div className="row" style={{ marginTop: 8 }}><b>이 그룹을 삭제할까요?</b><button className="btn line small" onClick={() => run(() => api.deleteGroup(x.id))}>삭제하기</button><button className="btn small" onClick={() => setSure("")}>취소</button></div>
          : <div className="row" style={{ marginTop: 8 }}><Link className="btn small" href={`/new?group=${x.id}`}>약속 만들기</Link><button className="btn line small" onClick={() => setG(x)}>수정</button><button className="link" aria-label={`${x.name} 삭제`} onClick={() => setSure(x.id)}>삭제</button></div>}</div>)}
      {p.contacts.length ? <button className="btn line" onClick={() => setG({})}>새 그룹 만들기</button> : <p style={{ marginTop: 10 }}>인맥이 생기면 그룹을 만들 수 있어요.</p>}
    </div>
    <div className="card"><h2 style={{ marginTop: 0 }}>나의 인맥 {p.contacts.length}명</h2><p className="s">관계 분류는 나에게만 보여요.</p>
      {p.contacts.map((x) => <div key={x.id}><Row p={x}><Rel label={`${x.name} 관계`} value={x.rel} onChange={(v) => run(() => api.setRel(x.id, v))} /><button className="x" style={{ margin: 0 }} aria-label={`${x.name} 더보기`} aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? "" : x.id)}>⋮</button></Row>
        {open === x.id && <div className="row" style={{ justifyContent: "flex-end", paddingTop: 8 }}><button className="btn line small" onClick={() => run(() => api.removePerson(x.id))}>인맥에서 삭제</button><button className="btn line small" onClick={() => run(() => api.block(x.id))}>차단</button></div>}</div>)}
      {p.blocked.length > 0 && <><h2>차단한 사람</h2><p className="s">서로 검색되지 않고 인맥 요청을 보낼 수 없어요.</p>{p.blocked.map((x) => <Row key={x.id} p={x}><button className="btn line small" onClick={() => run(() => api.unblock(x.id))}>차단 해제</button></Row>)}</>}
    </div>
    {g && <GroupForm g={g} contacts={p.contacts} onDone={load} onClose={() => setG(null)} />}
  </>;
}
export default function Page() { return <main><Gate><Net /></Gate></main>; }
