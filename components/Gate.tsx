"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { saveNext, useSession } from "@/lib/session";
import Login from "./Login";

/** 로그인과 가입을 마친 유저에게만 화면을 보여준다. */
export default function Gate({ children }: { children: React.ReactNode }) {
  const { status, refresh } = useSession(), path = usePathname(), router = useRouter();
  useEffect(() => { if (status === "new") { saveNext(path); router.replace("/welcome"); } }, [status, path, router]);
  if (status === "in") return children;
  if (status === "out") return <div className="card"><h1>로그인이 필요해요</h1><p className="s">로그인하면 보던 화면으로 돌아와요.</p><Login next={path} verb="계속하기" /></div>;
  if (status === "error") return <div className="card"><h1>연결하지 못했어요</h1><p className="s">인터넷 연결을 확인해주세요.</p><button className="btn" onClick={refresh}>다시 시도</button></div>;
  return <div className="card" role="status">불러오는 중이에요.</div>;
}
