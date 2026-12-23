import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { configured } from "@/lib/env";
import { SessionProvider } from "@/lib/session";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nawa - 약속 잡을 땐, 나와!",
  description: "만날 시간, 장소, 당일 일정까지 함께 정하는 약속 서비스",
  openGraph: { title: "Nawa - 지금 나와!", description: "가능한 시간만 알려주면 약속이 정해져요.", siteName: "Nawa", locale: "ko_KR", type: "website" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffd23f" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Do+Hyeon&family=Noto+Sans+KR:wght@400;700&display=swap" />
      </head>
      <body>
        <div className="wrap">
          <header className="top"><Link href="/" className="logo">Nawa</Link><nav><Link href="/calendar">캘린더</Link><Link href="/me">마이홈</Link></nav></header>
          {configured ? <SessionProvider>{children}</SessionProvider> : (
            <main className="card"><h1>설정이 아직 안 됐어요</h1><p style={{ marginTop: 8 }}><code>.env.example</code>을 <code>.env.local</code>로 복사하고 Supabase 주소와 키를 넣은 뒤, 서버를 다시 켜주세요.</p></main>
          )}
        </div>
      </body>
    </html>
  );
}
