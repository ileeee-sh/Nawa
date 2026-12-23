"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Login from "@/components/Login";
import { takeNext, useSession } from "@/lib/session";

/** 카카오·구글 로그인을 마치고 돌아오는 곳. 주소의 코드는 supabase-js가 읽어 로그인으로 바꾼다. */
export default function Auth() {
  const { status } = useSession(), router = useRouter();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (status === "in") router.replace(takeNext());
    if (status === "new") router.replace("/welcome");
    if (status === "out") setFailed(true);
  }, [status, router]);
  if (failed || status === "error") return <main className="card"><h1>로그인을 마치지 못했어요</h1><p className="s">취소했거나 연결이 끊겼을 수 있어요. 다시 해주세요.</p><Login next="/" /></main>;
  return <main className="card" role="status">로그인하고 있어요.</main>;
}
