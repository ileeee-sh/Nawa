"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { takeNext, useSession } from "@/lib/session";

export default function Welcome() {
  const { status, refresh } = useSession(), router = useRouter();
  const [name, setName] = useState(""), [handle, setHandle] = useState(""), [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => {
    if (status === "out") router.replace("/");
    if (status === "in") router.replace(takeNext());
  }, [status, router]);
  if (status !== "new") return <main className="card" role="status">불러오는 중이에요.</main>;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setErr("");
    try { await api.saveProfile(handle, name, ok); await refresh(); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  return (
    <main className="card"><h1>반가워요!</h1><p className="s">친구들에게 보일 이름을 정해주세요.</p>
      <form onSubmit={submit}>
        <label className="field">이름<input className="in" id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required autoComplete="nickname" /></label>
        <label className="field">아이디<input className="in" id="handle" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())} minLength={3} maxLength={20} required autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="예: sihyeon_04" /></label>
        <p className="s" style={{ marginTop: 6 }}>영어 소문자, 숫자, 밑줄, 마침표로 3~20자</p>
        <label className="check"><input type="checkbox" id="consent" checked={ok} onChange={(e) => setOk(e.target.checked)} />개인정보 수집에 동의해요 (필수)</label>
        <Link className="s" href="/privacy" target="_blank">무엇을 수집하는지 보기</Link>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy || !ok || !name.trim() || handle.length < 3}>시작하기</button>
      </form>
    </main>
  );
}
