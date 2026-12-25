"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, supabase, type Profile } from "./api";
import { googleId, startGoogle } from "./google";

type State = { status: "loading" | "out" | "new" | "in" | "error"; profile: Profile | null };
const Ctx = createContext<State & { refresh: () => Promise<void> }>({ status: "loading", profile: null, refresh: async () => {} });
export const useSession = () => useContext(Ctx);

/** out: 로그인 전, new: 로그인했지만 가입이나 새 동의서 동의를 아직 안 함, in: 이용 가능 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [s, set] = useState<State>({ status: "loading", profile: null });
  const refresh = useCallback(async () => {
    try {
      const { data } = await supabase().auth.getSession();
      if (!data.session) return set({ status: "out", profile: null });
      const profile = await api.me();
      set({ status: profile?.consent ? "in" : "new", profile });
    } catch { set({ status: "error", profile: null }); }
  }, []);
  useEffect(() => {
    // 콜백 안에서 바로 다른 요청을 보내면 supabase-js가 멈출 수 있어 다음 순서로 미룬다.
    const { data } = supabase().auth.onAuthStateChange((e) => { if (e !== "TOKEN_REFRESHED") setTimeout(refresh, 0); });
    return () => data.subscription.unsubscribe();
  }, [refresh]);
  return <Ctx.Provider value={{ ...s, refresh }}>{children}</Ctx.Provider>;
}

const NEXT = "nawa_next";
/** 우리 사이트 안의 주소만 허용한다. */
export const safePath = (p: string | null) => (p && /^\/(?![/\\])/.test(p) ? p : "/");
export const saveNext = (p: string) => { try { sessionStorage.setItem(NEXT, p); } catch {} };
export const takeNext = () => { try { const p = sessionStorage.getItem(NEXT); sessionStorage.removeItem(NEXT); return safePath(p); } catch { return "/"; } };

export async function signIn(provider: "kakao" | "google", next: string) {
  saveNext(next);
  if (provider === "google" && googleId) return startGoogle();
  const { error } = await supabase().auth.signInWithOAuth({ provider, options: {
    redirectTo: `${location.origin}/auth`,
    // Supabase는 카카오 이메일을 기본으로 요청하는데, 비즈 앱이 아니면 KOE205 오류가 난다. 필요한 항목만 요청한다.
    ...(provider === "kakao" && { queryParams: { scope: "profile_nickname profile_image" } }),
  } });
  if (error) throw error;
}
