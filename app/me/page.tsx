"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Gate from "@/components/Gate";
import HubSelect from "@/components/HubSelect";
import { api, supabase } from "@/lib/api";
import type { Loc } from "@/lib/geo";
import { useSession } from "@/lib/session";

function Home() {
  const { profile, refresh } = useSession(), router = useRouter(), p = profile!;
  const [name, setName] = useState(p.name), [handle, setHandle] = useState(p.handle), [home, setHome] = useState<Loc>({ hub: p.home, spot: p.home_spot }), [work, setWork] = useState<Loc>({ hub: p.work, spot: p.work_spot });
  const [msg, setMsg] = useState(""), [err, setErr] = useState(""), [leaving, setLeaving] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(""); setMsg("");
    try { await api.saveProfile(handle, name); await api.addresses(home, work); await refresh(); setMsg("저장했어요."); } catch (x) { setErr((x as Error).message); }
  };
  const out = async () => { await supabase().auth.signOut({ scope: "local" }); await refresh(); router.replace("/"); };
  const leave = async () => { try { await api.deleteMe(); await out(); } catch (x) { setErr((x as Error).message); } };
  return <>
    <div className="card"><h1>{p.name} 님의 마이홈</h1><p className="s">@{p.handle}</p>
      <Link className="item" href="/people"><b>나의 인맥·그룹</b>{p.requests > 0 && <> <span className="tag wait">요청 {p.requests}</span></>}<span className="s">아이디로 사람을 찾고, 자주 만나는 사람을 묶어요.</span></Link>
      <Link className="item" href="/calendar"><b>나의 일정·캘린더</b><span className="s">확정된 약속과 내 일정을 함께 봐요.</span></Link>
      {p.admin && <Link className="item" href="/admin"><b>관리자 대시보드</b><span className="s">이용 현황을 합계로 봐요.</span></Link>}
    </div>
    <form className="card" onSubmit={save}><h2 style={{ marginTop: 0 }}>프로필</h2>
      <label className="field">이름<input className="in" id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required /></label>
      <label className="field">아이디<input className="in" id="handle" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())} minLength={3} maxLength={20} required autoCapitalize="none" spellCheck={false} /></label>
      <h2>나의 주소 <span className="s">(선택)</span></h2><p className="s">역, 버스정류장, 정확한 위치를 저장할 수 있어요. 나만 볼 수 있고, 약속마다 출발지로 불러올 수 있어요.</p>
      <HubSelect id="home" label="집" name="집" value={home} onChange={setHome} empty="저장하지 않음" />
      <HubSelect id="work" label="직장·학교" name="직장" value={work} onChange={setWork} empty="저장하지 않음" />
      {err && <p className="err" role="alert">{err}</p>}{msg && <p role="status" style={{ marginTop: 10 }}>{msg}</p>}
      <button className="btn">저장</button><button type="button" className="btn line" onClick={out}>로그아웃</button>
      <p style={{ marginTop: 14 }}><Link className="s" href="/privacy">개인정보처리방침</Link></p>
      {leaving ? <div style={{ marginTop: 10 }}><p><b>정말 탈퇴할까요?</b> 내가 만든 약속, 인맥, 일정과 모든 답변이 지워지고 되돌릴 수 없어요.</p><button type="button" className="btn line" onClick={leave}>탈퇴하고 모두 지우기</button><button type="button" className="btn" onClick={() => setLeaving(false)}>취소</button></div>
        : <button type="button" className="link" onClick={() => setLeaving(true)}>탈퇴하기</button>}
    </form>
  </>;
}
export default function Me() { return <main><Gate><Home /></Gate></main>; }
