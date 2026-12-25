"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Login from "@/components/Login";
import { finishGoogle } from "@/lib/google";
import { takeNext, useSession } from "@/lib/session";

/** 구글에서 로그인을 마치고 돌아오는 곳 */
export default function Google() {
  const { status, refresh } = useSession(), router = useRouter(), [state, set] = useState<"wait" | "ok" | "bad">("wait");
  useEffect(() => { let on = true; finishGoogle().then(refresh).then(() => on && set("ok"), () => on && set("bad")); return () => { on = false; }; }, [refresh]);
  useEffect(() => {
    if (state !== "ok") return;
    if (status === "in") router.replace(takeNext());
    if (status === "new") router.replace("/welcome");
  }, [state, status, router]);
  if (state === "bad" || (state === "ok" && status === "error")) return <main className="card"><h1>로그인을 마치지 못했어요</h1><p className="s">취소했거나 연결이 끊겼을 수 있어요. 다시 해주세요.</p><Login next="/" /></main>;
  return <main className="card" role="status">로그인하고 있어요.</main>;
}
