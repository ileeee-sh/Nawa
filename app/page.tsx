"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Login from "@/components/Login";
import Scene from "@/components/Scene";
import { api, type MeetupRow } from "@/lib/api";
import { locName } from "@/lib/geo";
import { useSession } from "@/lib/session";
import { day, time } from "@/lib/time";

export default function Home() {
  const { status, profile, refresh } = useSession(), router = useRouter();
  const [rows, setRows] = useState<MeetupRow[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    try { if (!sessionStorage.getItem("nawa_visit")) { sessionStorage.setItem("nawa_visit", "1"); api.visit("visit"); } } catch {}
  }, []);
  useEffect(() => {
    if (status === "new") router.replace("/welcome");
    if (status === "in") api.list().then(setRows, (e) => setErr(e.message));
  }, [status, router]);

  if (status === "out") return (
    <main><Scene steps={["만들기", "시간", "장소", "일정", "확정"]} at={0} />
      <div className="card"><h1>나와 함께, 지금 나와!</h1><p style={{ marginTop: 8 }}>모두 되는 시간, 모두에게 공평한 장소, 당일 일정까지 함께 정해요.</p><Login next="/" /></div></main>
  );
  if (status === "error") return <main className="card"><h1>연결하지 못했어요</h1><button className="btn" onClick={refresh}>다시 시도</button></main>;
  if (status !== "in") return <main className="card" role="status">불러오는 중이에요.</main>;
  return (
    <main className="card">
      <h1>{profile?.name} 님의 약속</h1>
      <Link className="btn" href="/new">새 약속 만들기</Link>
      {!!profile?.requests && <Link className="btn line" href="/people">받은 인맥 요청 {profile.requests}개 보기</Link>}
      {err && <p className="err" role="alert">{err}</p>}
      {rows?.length === 0 && <p style={{ marginTop: 18 }}>아직 약속이 없어요. 첫 약속을 만들어 친구에게 링크를 보내보세요.</p>}
      {rows?.map((m) => (
        <Link className="item" key={m.id} href={`/m/${m.id}`}>
          <b>{m.title}</b> <span className={`tag${!m.ask && (m.confirmed_date || m.answered) ? "" : " wait"}`}>{m.ask ? "변경 동의가 필요해요" : m.confirmed_date ? "확정" : m.answered ? "답을 모으는 중" : "내 답이 필요해요"}</span>
          <span className="s">{m.confirmed_date ? `${day(m.confirmed_date)} ${time(m.confirmed_start!)}${m.hub || m.place ? ` · ${m.hub ? locName(m) : m.place}` : ""}` : `${m.is_host ? "" : `${m.host} 님의 초대 · `}후보 ${m.dates.length}일`} · {m.people}명</span>
        </Link>
      ))}
    </main>
  );
}
