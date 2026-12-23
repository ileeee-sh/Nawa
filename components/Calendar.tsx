"use client";
import { useState } from "react";
import { addDays, day, key } from "@/lib/time";

export default function Calendar({ value, onChange, max = 10 }: { value: string[]; onChange: (v: string[]) => void; max?: number }) {
  const [offset, setOffset] = useState(0);
  const now = new Date(), today = key(now);
  const m = new Date(now.getFullYear(), now.getMonth() + offset, 1);
  const count = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const toggle = (k: string) => onChange((value.includes(k) ? value.filter((x) => x !== k) : [...value, k]).sort());
  return (
    <div>
      <div className="mon">
        <button type="button" aria-label="이전 달" disabled={!offset} onClick={() => setOffset(offset - 1)}>‹</button>
        <b aria-live="polite">{m.getFullYear()}년 {m.getMonth() + 1}월</b>
        <button type="button" aria-label="다음 달" disabled={offset > 10} onClick={() => setOffset(offset + 1)}>›</button>
      </div>
      <div className="cal">
        {[..."일월화수목금토"].map((d) => <span key={d} className="s">{d}</span>)}
        {Array.from({ length: m.getDay() }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const k = key(addDays(m, i)), on = value.includes(k);
          return <button type="button" key={k} aria-label={day(k)} aria-pressed={on} disabled={(k < today && !on) || (!on && value.length >= max)} onClick={() => toggle(k)}>{i + 1}</button>;
        })}
      </div>
    </div>
  );
}
