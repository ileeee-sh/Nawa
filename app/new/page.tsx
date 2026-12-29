"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import Calendar from "@/components/Calendar";
import Gate from "@/components/Gate";
import Scene from "@/components/Scene";
import { api, type People } from "@/lib/api";
import { REGIONS, regionText } from "@/lib/places";
import { PURPOSE } from "@/lib/plan";


function Form() {
  const router = useRouter();
  const [title, setTitle] = useState(""), [purpose, setPurpose] = useState("친구"), [region, setRegion] = useState(""), [regions, setRegions] = useState<string[]>([]), [who, setWho] = useState<string[]>([]), [net, setNet] = useState<People | null>(null), [dates, setDates] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => { api.people().then((p) => { setNet(p); const g = new URLSearchParams(location.search).get("group"); setWho(p.groups.find((x) => x.id === g)?.members ?? []); }, () => {}); }, []);
  const same = (a: string[]) => a.length === who.length && a.every((x) => who.includes(x));
  // "서울"은 서울 전체, "서울 마포구"는 그 구만. 전체와 구를 함께 고를 수는 없다. 시·도는 여러 개를 섞어 고를 수 있다.
  const toggle = (r: string) => setRegions((v) => {
    const [s, a] = r.split(" "), next = v.includes(r) ? v.filter((x) => x !== r) : [...v.filter((x) => (a ? x !== s : !x.startsWith(`${s} `))), r];
    return next.length > 30 ? v : next;
  });
  const openRegion = (r: string) => { setRegion(r === region ? "" : r); if (!REGIONS[r].length) toggle(r); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { router.replace(`/m/${await api.create(title, purpose, regions, dates, who)}`); }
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
      <p className="s">서울과 부산처럼 다른 시·도를 함께 골라도 돼요. {regions.length ? <b>{regionText(regions)}</b> : "안 고르면 전국에서 찾아요."}</p>
      <div className="chips" role="group" aria-label="시·도" style={{ marginTop: 10 }}>
        <button type="button" className="chip" aria-pressed={!regions.length} onClick={() => { setRegions([]); setRegion(""); }}>상관없음</button>
        {Object.keys(REGIONS).map((r) => { const n = regions.filter((x) => x.startsWith(`${r} `)).length, on = n > 0 || regions.includes(r); return <button type="button" className="chip" key={r} aria-pressed={on} aria-expanded={REGIONS[r].length ? r === region : undefined} onClick={() => openRegion(r)}>{r}{n > 0 && ` ${n}`}</button>; })}
      </div>
      {region && REGIONS[region].length > 0 && <div className="sub" role="group" aria-label={`${region} 세부 지역`}>
        <p className="s">{region} 어디가 좋아요? 여러 곳을 골라도 돼요.</p>
        <div className="chips">
          <button type="button" className="chip" aria-pressed={regions.includes(region)} onClick={() => toggle(region)}>{region} 전체</button>
          {REGIONS[region].map((a) => <button type="button" className="chip" key={a} aria-pressed={regions.includes(`${region} ${a}`)} onClick={() => toggle(`${region} ${a}`)}>{a}</button>)}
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
