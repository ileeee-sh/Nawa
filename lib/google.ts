"use client";
import { supabase } from "./api";
/** 구글 로그인을 우리 주소로 바로 돌려받는다. Supabase를 거치지 않아서 구글 화면에 Supabase 주소가 나오지 않는다. */
export const googleId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
const KEY = "nawa_google";
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) => b.toString(16).padStart(2, "0")).join("");

export async function startGoogle() {
  const nonce = random(), state = random();
  // 구글에는 nonce의 해시만 보내고 원래 값은 이 브라우저에만 둔다. Supabase가 둘을 비교한다.
  const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(nonce))), (b) => b.toString(16).padStart(2, "0")).join("");
  sessionStorage.setItem(KEY, JSON.stringify({ nonce, state }));
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: googleId!, redirect_uri: `${location.origin}/auth/google`, response_type: "id_token", scope: "openid email profile", nonce: hash, state, prompt: "select_account" })}`);
}
let once: Promise<void> | null = null;
/** 구글에서 돌아온 주소를 확인하고 로그인한다. 화면이 두 번 그려져도 한 번만 실행한다. */
export const finishGoogle = () => (once ??= finish().finally(() => { once = null; }));
async function finish() {
  const q = new URLSearchParams(location.hash.slice(1)), raw = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  history.replaceState(history.state, "", location.pathname); // 로그인 정보가 주소창과 방문 기록에 남지 않게 한다.
  const saved = raw ? (JSON.parse(raw) as { nonce: string; state: string }) : null, token = q.get("id_token");
  if (!token || !saved || q.get("state") !== saved.state) throw new Error("google");
  const { error } = await supabase().auth.signInWithIdToken({ provider: "google", token, nonce: saved.nonce });
  if (error) throw error;
}
