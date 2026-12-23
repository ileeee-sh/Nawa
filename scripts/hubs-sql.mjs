// lib/hubs.ts를 고친 뒤 실행하면 supabase/003_full.sql의 장소 목록을 새로 만든다: node scripts/hubs-sql.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { EDGES, PLACES, POPULAR } from "../lib/hubs.ts";
const q = (s) => `'${s.replaceAll("'", "''")}'`;
const hubs = Object.entries(PLACES).flatMap(([sido, a]) => Object.entries(a).flatMap(([area, l]) => l.map((h) => `(${q(h)},${q(sido)},${q(area)},${POPULAR.includes(h)})`)));
const edges = EDGES.split(" ").map((e) => { const [, a, b, m] = e.match(/^(.+)-(.+)-(\d+)$/); return `(${q(a)},${q(b)},${m})`; });
const wrap = (l) => { const o = []; for (let i = 0; i < l.length; i += 8) o.push("  " + l.slice(i, i + 8).join(",")); return o.join(",\n"); };
const f = new URL("../supabase/003_full.sql", import.meta.url), s = readFileSync(f, "utf8");
const body = `-- [장소 시작]\ninsert into private.hubs (name, sido, area, popular) values\n${wrap(hubs)};\ninsert into private.edges (a, b, minutes) values\n${wrap(edges)};\n-- [장소 끝]`;
if (!/-- \[장소 시작\][\s\S]*-- \[장소 끝\]/.test(s)) throw new Error("표시를 찾을 수 없음");
writeFileSync(f, s.replace(/-- \[장소 시작\][\s\S]*-- \[장소 끝\]/, () => body));
