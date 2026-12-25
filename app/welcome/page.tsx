"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import PolicyTable from "@/components/PolicyTable";
import { api, supabase } from "@/lib/api";
import { REQUIRED } from "@/lib/policy";
import { takeNext, useSession } from "@/lib/session";

/** 가입. 이미 가입한 유저는 새 동의서에만 동의하면 된다. */
export default function Welcome() {
  const { status, profile, refresh } = useSession(), router = useRouter(), old = !!profile;
  const [name, setName] = useState(""), [handle, setHandle] = useState(""), [agree, setAgree] = useState(false), [age, setAge] = useState(false), [signer, setSigner] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  useEffect(() => {
    if (status === "out") router.replace("/");
    if (status === "in") router.replace(takeNext());
  }, [status, router]);
  if (status !== "new") return <main className="card" role="status">불러오는 중이에요.</main>;
  const signed = agree && age && signer.trim().length >= 2, ready = signed && (old || (!!name.trim() && handle.length >= 3));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (!ready) return; setBusy(true); setErr("");
    try { if (old) await api.agree(agree, age, signer); else await api.signUp(handle, name, agree, age, signer); await refresh(); }
    catch (x) { setErr((x as Error).message); setBusy(false); }
  };
  const out = async () => { await supabase().auth.signOut({ scope: "local" }); await refresh(); };
  return (
    <main className="card"><h1>{old ? "동의서가 바뀌었어요" : "반가워요!"}</h1><p className="s">{old ? `${profile.name} 님, 계속 쓰려면 새 동의서를 확인해주세요. 약속과 일정은 그대로 있어요.` : "친구들에게 보일 이름을 정해주세요."}</p>
      <form onSubmit={submit}>
        {!old && <><label className="field">이름<input className="in" id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} required autoComplete="nickname" /></label>
        <label className="field">아이디<input className="in" id="handle" value={handle} onChange={(e) => setHandle(e.target.value.toLowerCase())} minLength={3} maxLength={20} required autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="예: sihyeon_04" /></label>
        <p className="s" style={{ marginTop: 6 }}>영어 소문자, 숫자, 밑줄, 마침표로 3~20자</p></>}
        <section className="legal" aria-labelledby="consent-title"><h2 id="consent-title">개인정보 수집·이용 동의서</h2>
          <p>Nawa는 회원 가입을 위해 다음 항목을 수집합니다.</p>
          <div className="scroll" tabIndex={0} role="region" aria-label="수집 항목"><PolicyTable rows={REQUIRED} label="필수 수집 항목" /></div>
          <p>동의를 거부할 수 있습니다. 거부하는 경우 회원 가입과 서비스 이용이 제한됩니다.</p>
          <p><Link href="/privacy" target="_blank">개인정보처리방침 전문</Link></p>
          <label className="check"><input type="checkbox" id="consent" checked={agree} onChange={(e) => setAgree(e.target.checked)} />개인정보 수집·이용에 동의합니다. (필수)</label>
          <label className="check"><input type="checkbox" id="age" checked={age} onChange={(e) => setAge(e.target.checked)} />만 14세 이상입니다. (필수)</label>
          <label className="field">동의자 성명 (필수)<input className="in" id="signer" value={signer} onChange={(e) => setSigner(e.target.value)} minLength={2} maxLength={20} required autoComplete="name" placeholder="예: 홍길동" /></label>
        </section>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" disabled={busy || !ready}>{old ? "동의하고 계속하기" : "동의하고 가입하기"}</button>
        {!ready && !busy && <p className="s" style={{ marginTop: 8 }}>{signed ? "이름과 아이디를 적으면 가입할 수 있어요." : "두 항목에 체크하고 성명을 적어야 진행할 수 있어요."}</p>}
        <button type="button" className="link" onClick={out}>동의하지 않고 로그아웃</button>
      </form>
    </main>
  );
}
