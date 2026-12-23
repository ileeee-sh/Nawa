"use client";
import { useState } from "react";
import Dialog from "./Dialog";
import { hubQuery } from "@/lib/places";
import { OPTIONS, RESERVE, cat, fromShare, naver, picks, queries, read, shopQuery, type Shop } from "@/lib/shops";

const HINT = { m: "예: 조용하고 룸이 있는 2만원대 한식집, 매운 건 못 먹어요", c: "예: 4명이 오래 앉아 있을 수 있고 케이크가 맛있는 카페", b: "예: 너무 시끄럽지 않고 안주가 맛있는 이자카야", p: "예: 비 와도 할 수 있는 것" };
export default function ShopSheet({ item, hub, people, shop, onSave, onClose }: { item: string; hub: string; people: number; shop?: Shop; onSave: (s: Shop | undefined) => void; onClose: () => void }) {
  const [q, setQ] = useState(""), [opts, setOpts] = useState<string[]>([]);
  const [share, setShare] = useState(shop?.u ?? ""), [name, setName] = useState(shop?.n ?? ""), [r, setR] = useState<Shop["r"]>(shop?.r ?? "q"), [err, setErr] = useState("");
  const c = cat(item), d = read(item, q, opts), where = hubQuery(hub), groups = Object.entries(OPTIONS[c]), list = picks(item, hub, people);
  const tags = [...d.kinds, ...d.feats.map((f) => f[0]), ...(d.budget ? [d.budget] : [])];
  const chips = (v: string) => <div className="chips">{v.split(" ").map((x) => x.replaceAll("_", " ")).map((x) => <button type="button" className="chip" key={x} aria-pressed={opts.includes(x)} onClick={() => setOpts(opts.includes(x) ? opts.filter((y) => y !== x) : [...opts, x])}>{x}</button>)}</div>;
  const save = () => {
    const n = name.trim(), u = fromShare(share).url;
    if (!n) return setErr("가게 이름을 적어주세요.");
    if (share.trim() && !u) return setErr("네이버 링크만 넣을 수 있어요. 비워두면 이름으로 찾아드려요.");
    onSave({ n, u: u || "", r, h: hub });
  };
  return (
    <Dialog title={`${item} 장소`} onClose={onClose}>
      <label className="field">어떤 곳을 찾아요?<textarea className="in" id="want" rows={3} maxLength={300} value={q} onChange={(e) => setQ(e.target.value)} placeholder={HINT[c]} /></label>
      <div className="chips" style={{ marginTop: 10 }} aria-live="polite">
        {tags.map((t) => <span className="tag" key={t}>{t}</span>)}{d.no.map((t) => <span className="tag wait" key={t}>{t} 제외</span>)}
        {!tags.length && !d.no.length && <span className="s">{q.trim() ? "아는 표현을 찾지 못해서 적은 말 그대로 찾아요." : "적거나 고른 조건이 여기에 보여요."}</span>}
      </div>
      <h3>{groups[0][0]}</h3>{chips(groups[0][1])}
      <details><summary>분위기, 예산, 필요한 것 고르기</summary>{groups.slice(1).map(([k, v]) => <div key={k}><h3>{k}</h3>{chips(v)}</div>)}</details>
      <h3>네이버 지도에서 실제 가게 보기</h3>
      {queries(item, q, opts).map((x, i) => <a className={`btn${i ? " line" : ""}`} style={{ marginTop: 8 }} key={x} href={naver(`${where} ${x}`)} target="_blank" rel="noopener noreferrer">{where} {x}</a>)}
      {(d.budget || d.no.length > 0) && <p className="s" style={{ marginTop: 8 }}>{[d.budget && `예산(${d.budget})`, d.no.length && `제외할 것(${d.no.join(", ")})`].filter(Boolean).join(", ")}은 검색으로 거를 수 없어요. 메뉴를 확인하세요.</p>}
      {list.length > 0 && <><h3>웹에서 찾아둔 가게</h3><p className="s">가기 전에 영업 여부를 확인하세요.</p>{list.map((v) => <div className="box" key={v.name}><b>{v.name}</b> <span className="s">{v.kind}</span><p className="s">{v.about}</p><div className="row" style={{ marginTop: 8 }}><button type="button" className="btn small" onClick={() => onSave({ n: v.name, u: "", r: "q", h: hub })}>일정에 넣기</button><a className="btn line small" href={shopQuery(v.name, hub)} target="_blank" rel="noopener noreferrer">영업시간·예약</a></div></div>)}</>}
      <h3>고른 가게 넣기</h3>
      <label className="s" htmlFor="share">네이버 지도에서 공유한 내용을 붙여 넣으면 이름과 링크가 채워져요.</label>
      <textarea className="in" id="share" rows={2} value={share} placeholder="https://naver.me/..." onChange={(e) => { setShare(e.target.value); const f = fromShare(e.target.value); if (f.name && f.url) setName(f.name); }} />
      <label className="field">가게 이름<input className="in" id="shop" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></label>
      <h3>예약</h3><div className="chips">{(Object.keys(RESERVE) as Shop["r"][]).map((k) => <button type="button" className="chip" key={k} aria-pressed={r === k} onClick={() => setR(k)}>{RESERVE[k]}</button>)}</div>
      {err && <p className="err" role="alert">{err}</p>}
      <button type="button" className="btn" onClick={save}>일정에 넣기</button>
      {shop && <button type="button" className="btn line" onClick={() => onSave(undefined)}>가게 빼기</button>}
    </Dialog>
  );
}
