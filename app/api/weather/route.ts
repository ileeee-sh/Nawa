import { LAND, ZONES, grid, merge, midBases, parseMid, parseShort, shortBases } from "@/lib/kma";
import { AT, type Forecast } from "@/lib/weather";

const HOST = "https://apis.data.go.kr/1360000";
// 성공한 응답만 잠시 저장한다. 실패는 저장하지 않아서 키가 승인되면 바로 살아난다.
const saved = new Map<string, { t: number; v: { items: any[]; total: number } }>();
/** 인증키는 서버에만 있고 화면으로 보내지 않는다. 오류에도 주소를 남기지 않는다. */
async function call(path: string, q: Record<string, string>): Promise<{ items: any[]; total: number } | null> {
  const id = `${path}?${new URLSearchParams(q)}`, old = saved.get(id);
  if (old && Date.now() - old.t < 18e5) return old.v;
  const k = process.env.KMA_SERVICE_KEY!.trim(), key = k.includes("%") ? k : encodeURIComponent(k);
  try {
    const r = await fetch(`${HOST}/${path}?serviceKey=${key}&${new URLSearchParams({ numOfRows: "1000", pageNo: "1", dataType: "JSON", ...q })}`, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const t = await r.text();
    let j: any; try { j = JSON.parse(t); } catch { throw new Error(`HTTP ${r.status} ${t.match(/[A-Z_]{8,}(?:ERROR|DENIED|EXCEEDS)[A-Z_]*/)?.[0] ?? "응답 형식 오류"}`); }
    const h = j.response?.header;
    if (h?.resultCode === "03") return null; // 아직 발표 전
    if (h?.resultCode !== "00") throw new Error(`${h?.resultCode} ${h?.resultMsg}`);
    const v = { items: [j.response.body.items.item].flat(), total: Number(j.response.body.totalCount) };
    if (saved.size > 300) saved.clear();
    saved.set(id, { t: Date.now(), v });
    return v;
  } catch (e) { console.warn(`[날씨] ${path}: ${(e as Error).message}`); return null; }
}
async function short(at: string): Promise<Forecast | null> {
  const [nx, ny] = grid(...AT[at]);
  for (const b of shortBases(new Date())) {
    const q = { base_date: b.day.replaceAll("-", ""), base_time: `${String(b.hour).padStart(2, "0")}00`, nx: String(nx), ny: String(ny) }, one = await call("VilageFcstInfoService_2.0/getVilageFcst", q);
    if (!one) continue;
    const rest = one.total > 1000 ? await Promise.all(Array.from({ length: Math.min(3, Math.ceil(one.total / 1000) - 1) }, (_, i) => call("VilageFcstInfoService_2.0/getVilageFcst", { ...q, pageNo: String(i + 2) }))) : [];
    return parseShort([...one.items, ...rest.flatMap((r) => r?.items ?? [])]);
  }
  return null;
}
async function mid(at: string): Promise<Forecast | null> {
  const [land, ta] = ZONES[at];
  for (const b of midBases(new Date())) {
    const tmFc = `${b.replaceAll("-", "")}1800`;
    const [l, t] = await Promise.all([call("MidFcstInfoService/getMidLandFcst", { regId: LAND[land], tmFc }), call("MidFcstInfoService/getMidTa", { regId: ta, tmFc })]);
    if (l?.items[0] && t?.items[0]) return parseMid(b, l.items[0], t.items[0]);
  }
  return null;
}
export async function GET(req: Request) {
  const at = new URL(req.url).searchParams.get("at") ?? "";
  if (!process.env.KMA_SERVICE_KEY) return Response.json({ error: "no_key" }, { status: 501 });
  if (!Object.hasOwn(AT, at)) return Response.json({ error: "bad_place" }, { status: 400 });
  const [s, m] = await Promise.all([short(at), mid(at)]);
  if (!s) return Response.json({ error: "weather" }, { status: 502 });
  return Response.json(m ? merge(s, m) : s, { headers: { "Cache-Control": m ? "public, max-age=600, s-maxage=1800" : "public, max-age=60, s-maxage=300" } });
}
