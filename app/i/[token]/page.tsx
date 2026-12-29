"use client";
import { purposeText } from "@/lib/plan";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Login from "@/components/Login";
import Scene from "@/components/Scene";
import { api, type Preview } from "@/lib/api";
import { saveNext, useSession } from "@/lib/session";
import { day } from "@/lib/time";

export default function Invite() {
  const { token } = useParams<{ token: string }>(), { status } = useSession(), router = useRouter();
  const [p, setP] = useState<Preview | null | undefined>(), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => {
    if (status === "loading") return;
    api.preview(token).then((v) => { if (v?.meetup_id) router.replace(`/m/${v.meetup_id}`); else setP(v); }, (e) => setErr(e.message));
  }, [token, status, router]);
  useEffect(() => { api.visit("invite_open"); }, [token]);
  const join = async () => {
    if (status === "new") { saveNext(`/i/${token}`); return router.push("/welcome"); }
    setBusy(true); setErr("");
    try { router.replace(`/m/${await api.join(token)}`); } catch (e) { setErr((e as Error).message); setBusy(false); }
  };
  if (p === null) return <main className="card"><h1>약속을 찾을 수 없어요</h1><p style={{ marginTop: 8 }}>삭제됐거나 링크가 잘못됐을 수 있어요. 보낸 친구에게 다시 물어봐 주세요.</p></main>;
  if (!p) return <main className="card" role="status">{err || "초대장을 여는 중이에요."}</main>;
  return (
    <main><Scene steps={["초대", "시간", "장소", "일정", "확정"]} at={0} friends={p.people} />
      <div className="card">
        <div className="done"><p>{p.host} 님이 초대했어요</p><h1>{p.title}</h1><p>{purposeText(p.purpose)} · 지금 {p.people}명</p><p>{p.confirmed ? "약속이 정해졌어요." : `후보 날짜: ${p.dates.map(day).join(", ")}`}</p></div>
        <p style={{ marginTop: 14 }}>{p.confirmed ? "참여하면 시간과 장소를 볼 수 있어요." : "되는 시간과 출발지만 알려주면 돼요. 1분이면 끝나요."}</p>
        {status === "out" ? <Login next={`/i/${token}`} verb="참여하기" /> : <button className="btn" disabled={busy} onClick={join}>참여하기</button>}
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    </main>
  );
}
