import { readFile } from "node:fs/promises";
import path from "node:path";
import { findStops, nearStops, readStops } from "@/lib/stops";
export const runtime = "nodejs";
let data: Promise<ReturnType<typeof readStops>> | null = null;
const load = () => (data ??= readFile(path.join(process.cwd(), "data", "stops.txt.gz")).then(readStops).catch((e) => { data = null; throw e; }));
/** 버스정류장 찾기. 위치가 주소창이나 접속 기록에 남지 않게 POST로 받고, 받은 값은 저장하지 않는다. */
export async function POST(req: Request) {
  const no = { "cache-control": "no-store" };
  try {
    const b = await req.json(), n = (v: unknown, a: number, z: number) => typeof v === "number" && v >= a && v <= z, at = n(b?.y, 33, 39) && n(b?.x, 124, 132) ? { y: b.y as number, x: b.x as number } : undefined;
    if (typeof b?.q === "string" && b.q.length <= 40) return Response.json(findStops(await load(), b.q, at), { headers: no });
    if (at) return Response.json(nearStops(await load(), at.y, at.x), { headers: no });
  } catch (e) { if (!(e instanceof SyntaxError)) return Response.json({ error: "stops" }, { status: 500, headers: no }); }
  return Response.json({ error: "bad_request" }, { status: 400, headers: no });
}
