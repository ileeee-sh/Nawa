import { parse } from "@/lib/transit";
export const runtime = "nodejs";
const send = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const spot = (v: unknown): v is [number, number] => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] >= 124 && v[0] <= 132 && v[1] >= 33 && v[1] <= 39;
/** 로그인한 유저인지 Supabase에 확인한다. 아무나 불러서 하루 무료 횟수를 다 쓰지 못하게 한다. */
async function member(auth: string | null) {
  if (!auth?.startsWith("Bearer ")) return false;
  const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()}/auth/v1/user`, { headers: { authorization: auth, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "" }, cache: "no-store", signal: AbortSignal.timeout(5000) });
  return r.ok;
}
export async function POST(req: Request) {
  const key = process.env.KAKAO_REST_KEY?.trim();
  if (!key) return send({ error: "no_key" }, 501);
  const b = await req.json().catch(() => null);
  if (!spot(b?.from) || !spot(b?.to)) return send({ error: "bad_request" }, 400);
  try {
    if (!(await member(req.headers.get("authorization")))) return send({ error: "login_required" }, 401);
    const q = new URLSearchParams({ start_x: `${b.from[0]}`, start_y: `${b.from[1]}`, end_x: `${b.to[0]}`, end_y: `${b.to[1]}` });
    const r = await fetch(`https://dapi.kakao.com/v2/routing/publictraffic?${q}`, { headers: { authorization: `KakaoAK ${key}` }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    const d = await r.json().catch(() => null);
    if (r.status === 429 || d?.code === -10) return send({ error: "limit" }, 429);
    if (!r.ok) { console.error("kakao transit", r.status, d?.code, d?.msg); return send({ error: "transit" }, 502); }
    return send(parse(d));
  } catch { return send({ error: "transit" }, 502); }
}
