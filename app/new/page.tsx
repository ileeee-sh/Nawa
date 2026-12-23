"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import Calendar from "@/components/Calendar";
import Gate from "@/components/Gate";
import Scene from "@/components/Scene";
import { api, type People } from "@/lib/api";
import { REGIONS } from "@/lib/places";

const PURPOSE = ["친구", "데이트", "가족", "회식", "스터디"];

function Form() {
  const router = useRouter();
  const [title, setTitle] = useState(""), [purpose, setPurpose] = useState("친구"), [region, setRegion] = useState(""), [areas, setAreas] = useState<string[]>([]), [who, setWho] = useState<string[]>([]), [net, setNet] = useState<People | null>(null), [dates, setDates] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { api.people().then((p) => { setNet(p); const g = new URLSearchParams(location.search).get("group"); setWho(p.groups.find((x) => x.id === g)?.members ?? []); }, () => {}); }, []);
  const same = (a: string[]) => a.length === who.length && a.every((x) => who.includes(x));
  const pickRegion = (r: string) => { setRegion(r); setAreas([]); };
  const toggle = (a: string) => setAreas((v) => REGIONS[region].filter((x) => (x === a ? !v.includes(a) : v.includes(x))));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { router.replace(`/m/${await api.create(title, purpose, region || null, areas, dates, who)}`); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return (
    <form className="card" onSubmit={submit}>
      <h1>약속 만들기</h1>
      <label className="field">약속 이름<input className="in" id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={30} required placeholder="예: 연말 모임" /></label>
      <h2>모임 목적</h2>
      <div className="chips">{PURPOSE.map((p) => <button type="button" className="chip" key={p} aria-pressed={p === purpose} onClick={() => setPurpose(p)}>{p}</button>)}</div>
      <h2>함께할 사람 <span className="s">(선택)</span></h2>
      {net && net.groups.length > 0 && <div className="chips" style={{ marginBottom: 10 }}>{net.groups.map((g) => <button type="button" className="chip" key={g.id} aria-pressed={same(g.members)} onClick={() => setWho(same(g.members) ? [] : g.members)}>{g.name} {g.members.length + 1}명</button>)}</div>}
      {net && net.contacts.length > 0 && <div className="chips">{net.contacts.map((c) => <button type="button" className="chip" key={c.id} aria-pressed={who.includes(c.id)} onClick={() => setWho(who.includes(c.id) ? who.filter((x) => x !== c.id) : [...who, c.id])}>{c.name}</button>)}</div>}
      <p className="s" style={{ marginTop: 8 }}>고르지 않아도 만든 다음 초대 링크를 보낼 수 있어요. <Link href="/people">사람 찾기·그룹 만들기</Link></p>
      <h2>후보 날짜</h2><p className="s">10일까지 고를 수 있어요. {dates.length > 0 && `${dates.length}일 골랐어요.`}</p>
      <Calendar value={dates} onChange={setDates} />
      <h2>희망 지역 <span className="s">(선택)</span></h2>
      <div className="chips" role="group" aria-label="시·도">
        <button type="button" className="chip" aria-pressed={!region} onClick={() => pickRegion("")}>상관없음</button>
        {Object.keys(REGIONS).map((r) => <button type="button" className="chip" key={r} aria-pressed={r === region} onClick={() => pickRegion(r)}>{r}</button>)}
      </div>
      {region && REGIONS[region].length > 0 && <div className="sub" role="group" aria-label={`${region} 세부 지역`}>
        <p className="s">{region} 어디가 좋아요? 여러 곳을 골라도 돼요.</p>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={!areas.length} onClick={() => setAreas([])}>전체</button>
          {REGIONS[region].map((a) => <button type="button" className="chip" key={a} aria-pressed={areas.includes(a)} onClick={() => toggle(a)}>{a}</button>)}
        </div>
      </div>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy || !title.trim() || !dates.length}>약속 만들기</button>
    </form>
  );
}
export default function New() {
  return <main><Scene steps={["만들기", "시간", "장소", "일정", "확정"]} at={0} /><Gate><Form /></Gate></main>;
}
