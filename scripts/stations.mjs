// data/network.json(역, 노선, 역 사이 시간)을 고친 뒤 실행한다: node scripts/stations.mjs
// lib/stations.ts와 supabase/005_update.sql의 역 목록을 새로 만든다. 그다음 005_update.sql을 Supabase에서 다시 실행한다.
import { readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(`../${p}`, import.meta.url);
const { stations, platforms, links } = JSON.parse(readFileSync(at("data/network.json"), "utf8"));
const text = stations.map(([n, sido, area, lat, lon, lines, pick]) => [n, sido, area, lat, lon, lines.join(","), pick || ""].join("|")).join("\n");
if (/[`\\$']/.test(text)) throw new Error("쓸 수 없는 글자가 있음");
writeFileSync(at("lib/stations.ts"), `// scripts/stations.mjs가 만든 파일. 직접 고치지 않는다. 수도권 역 자료 © OpenStreetMap contributors (ODbL 1.0)\n// 이름|시·도|구·시|위도|경도|노선|1 추천 장소, 2 많이 만나는 곳\nexport const STATIONS = \`${text}\`;\n`);
const f = at("supabase/005_update.sql"), s = readFileSync(f, "utf8");
// 한 줄이 너무 길면 SQL Editor가 느려져서 여러 줄로 나눈다.
const rows = (l, n) => { const o = []; for (let i = 0; i < l.length; i += n) o.push(l.slice(i, i + n).join(" ")); return o.join("\n"); };
const body = `-- [역 시작]
insert into private.hubs (name, sido, area, popular, pick, lat, lon)
select p[1], p[2], p[3], p[4] = '2', p[4] <> '0', p[5]::float8, p[6]::float8 from (select string_to_array(x, '|') p from regexp_split_to_table('${rows(stations.map(([n, a, b, y, x, , k]) => `${n}|${a}|${b}|${k}|${y}|${x}`), 8)}', '\\s+') x) t;
insert into private.platforms (id, hub)
select n, x from regexp_split_to_table('${rows(platforms.map((p) => p[0]), 16)}', '\\s+') with ordinality t(x, n);
-- 두 승강장 번호와 그 사이 시간(0.1분)
insert into private.links (a, b, m)
select p[1], p[2], p[3] from (select string_to_array(x, ',')::int[] p from regexp_split_to_table('${rows(links.map(([a, b, m]) => `${a + 1},${b + 1},${Math.round(m * 10)}`), 16)}', '\\s+') x) t;
-- [역 끝]`;
const mark = /-- \[역 시작\][\s\S]*-- \[역 끝\]/;
if (!mark.test(s)) throw new Error("표시를 찾을 수 없음");
writeFileSync(f, s.replace(mark, () => body));
