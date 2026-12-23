"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { signIn } from "@/lib/session";

export default function Login({ next, verb = "시작하기" }: { next: string; verb?: string }) {
  const [err, setErr] = useState("");
  const [kakaoApp, setKakaoApp] = useState(false);
  useEffect(() => setKakaoApp(/KAKAOTALK/i.test(navigator.userAgent)), []);
  const go = (p: "kakao" | "google") => signIn(p, next).catch(() => setErr("로그인 화면을 열지 못했어요. 잠시 뒤에 다시 눌러주세요."));
  return (
    <div>
      <button className="btn kakao" onClick={() => go("kakao")}>카카오로 {verb}</button>
      {/* 구글은 카카오톡 안의 브라우저에서 로그인을 막는다. */}
      {kakaoApp ? <p className="s" style={{ marginTop: 10 }}>구글로 로그인하려면 오른쪽 아래 메뉴에서 다른 브라우저로 열어주세요.</p>
        : <button className="btn line" onClick={() => go("google")}>구글로 {verb}</button>}
      {err && <p className="err" role="alert">{err}</p>}
      <p className="s" style={{ marginTop: 12 }}>가입할 때 <Link href="/privacy">개인정보처리방침</Link> 동의를 받아요.</p>
    </div>
  );
}
